# ZTP项目编码规则

## 文档信息

- **项目名称**: ZTP (Zero Trust Platform)
- **文档版本**: v1.0
- **创建日期**: 2025-08-15
- **依据文档**: 基于[`requirements.md`](.costrict/scan/requirements.md)和[`design.md`](.costrict/scan/design.md)

## 目录

1. [功能新增需遵循的业务逻辑原则](#功能新增需遵循的业务逻辑原则)
2. [模块边界与调用限制](#模块边界与调用限制)
3. [代码结构与命名规范](#代码结构与命名规范)
4. [安全与异常处理要求](#安全与异常处理要求)
5. [可测试性与可维护性要求](#可测试性与可维护性要求)

## 功能新增需遵循的业务逻辑原则

### 1. 领域驱动设计原则

#### 1.1 分层架构约束
```go
// ✅ 正确的分层调用
// Handler层 -> Logic层 -> DAO层 -> 数据库
func (h *UserHandler) CreateUser(ctx context.Context, req *CreateUserRequest) (*CreateUserResponse, error) {
    // Handler层：参数校验和通用检查
    if err := req.Validate(); err != nil {
        return nil, err
    }
    
    // 调用Logic层处理业务逻辑
    return h.logic.CreateUser(ctx, req)
}

func (l *UserLogic) CreateUser(ctx context.Context, req *CreateUserRequest) (*CreateUserResponse, error) {
    // Logic层：业务逻辑校验和处理
    if err := l.checkUserExists(ctx, req.Username); err != nil {
        return nil, err
    }
    
    // 调用DAO层进行数据持久化
    user, err := l.dao.CreateUser(ctx, req.ToModel())
    if err != nil {
        return nil, err
    }
    
    return user.ToResponse(), nil
}

// ❌ 错误的跨层调用
// 禁止Logic层直接调用Handler层或其他Logic层
func (l *UserLogic) WrongExample() {
    // 禁止：Logic层调用Handler层
    h.handler.SomeMethod()
    
    // 禁止：Logic层调用其他Logic层
    l.otherLogic.SomeMethod()
}
```

#### 1.2 业务逻辑封装原则
```go
// ✅ 正确的业务逻辑封装
type UserLogic struct {
    dao   *UserDAO
    cache *UserCache
}

func (l *UserLogic) CreateUser(ctx context.Context, user *User) error {
    // 业务逻辑封装在Logic层
    if err := l.validateUser(user); err != nil {
        return err
    }
    
    if err := l.checkDuplicateUser(user); err != nil {
        return err
    }
    
    // 事务处理
    return l.dao.Transaction(ctx, func(tx *gorm.DB) error {
        if err := l.dao.CreateUser(ctx, tx, user); err != nil {
            return err
        }
        
        // 更新缓存
        return l.cache.SetUser(ctx, user)
    })
}

// ❌ 错误的业务逻辑分散
func (h *UserHandler) WrongCreateUser(user *User) error {
    // 禁止：Handler层包含业务逻辑
    if user.Age < 18 {
        return errors.New("user must be adult")
    }
    
    // 禁止：直接操作数据库
    return h.db.Create(user).Error
}
```

### 2. 数据一致性原则

#### 2.1 事务管理规范
```go
// ✅ 正确的事务管理
func (l *OrderLogic) CreateOrder(ctx context.Context, req *CreateOrderRequest) error {
    return l.dao.Transaction(ctx, func(tx *gorm.DB) error {
        // 创建订单
        order, err := l.dao.CreateOrder(ctx, tx, req.ToOrder())
        if err != nil {
            return err
        }
        
        // 扣减库存
        if err := l.dao.DecreaseInventory(ctx, tx, req.ProductID, req.Quantity); err != nil {
            return err
        }
        
        // 创建支付记录
        payment := &Payment{
            OrderID: order.ID,
            Amount:  req.Amount,
        }
        return l.dao.CreatePayment(ctx, tx, payment)
    })
}

// ❌ 错误的事务管理
func (l *OrderLogic) WrongCreateOrder(req *CreateOrderRequest) error {
    // 禁止：分散的事务处理
    order, err := l.dao.CreateOrder(ctx, nil, req.ToOrder())
    if err != nil {
        return err
    }
    
    // 禁止：没有事务保障的数据一致性
    return l.dao.DecreaseInventory(ctx, nil, req.ProductID, req.Quantity)
}
```

#### 2.2 缓存一致性原则
```go
// ✅ 正确的缓存一致性处理
func (l *UserLogic) UpdateUser(ctx context.Context, user *User) error {
    // 先更新数据库
    if err := l.dao.UpdateUser(ctx, user); err != nil {
        return err
    }
    
    // 再更新缓存
    if err := l.cache.SetUser(ctx, user); err != nil {
        // 缓存更新失败，记录日志但不影响主流程
        logger.Errorw("failed to update user cache", "error", err)
    }
    
    return nil
}

func (l *UserLogic) GetUser(ctx context.Context, userID string) (*User, error) {
    // 先查缓存
    user, err := l.cache.GetUser(ctx, userID)
    if err == nil {
        return user, nil
    }
    
    // 缓存未命中，查数据库
    user, err = l.dao.GetUser(ctx, userID)
    if err != nil {
        return nil, err
    }
    
    // 回填缓存
    if err := l.cache.SetUser(ctx, user); err != nil {
        logger.Errorw("failed to set user cache", "error", err)
    }
    
    return user, nil
}
```

### 3. 权限控制原则

#### 3.1 权限检查规范
```go
// ✅ 正确的权限检查
func (h *PermissionHandler) GrantPermission(ctx context.Context, req *GrantPermissionRequest) error {
    // 检查操作者权限
    operator := h.getCurrentUser(ctx)
    if !operator.HasRole(roles.Admin) {
        return errors.New("only admin can grant permissions")
    }
    
    // 检查目标用户存在
    targetUser, err := h.dao.GetUser(ctx, req.UserID)
    if err != nil {
        return err
    }
    
    // 检查权限有效性
    if !req.Permission.IsValid() {
        return errors.New("invalid permission")
    }
    
    return h.logic.GrantPermission(ctx, targetUser, req.Permission)
}

// ❌ 错误的权限检查
func (h *PermissionHandler) WrongGrantPermission(req *GrantPermissionRequest) error {
    // 禁止：缺少权限检查
    // 禁止：直接操作数据库
    return h.db.Model(&User{}).Where("id = ?", req.UserID).
        Update("permissions", req.Permissions).Error
}
```

#### 3.2 数据访问控制
```go
// ✅ 正确的数据访问控制
func (l *DataLogic) GetUserData(ctx context.Context, userID string) (*UserData, error) {
    currentUser := l.getCurrentUser(ctx)
    
    // 检查数据访问权限
    if !currentUser.CanAccessUserData(userID) {
        return nil, errors.New("access denied")
    }
    
    // 数据脱敏处理
    data, err := l.dao.GetUserData(ctx, userID)
    if err != nil {
        return nil, err
    }
    
    // 根据权限级别进行数据脱敏
    if !currentUser.HasFullAccess() {
        data.SensitiveInfo = "***"
    }
    
    return data, nil
}
```

## 模块边界与调用限制

### 1. 服务间通信规范

#### 1.1 同步通信规范
```go
// ✅ 正确的gRPC调用
type UserService struct {
    client userpb.UserServiceClient
}

func (s *UserService) GetUser(ctx context.Context, userID string) (*User, error) {
    req := &userpb.GetUserRequest{
        UserId: userID,
    }
    
    resp, err := s.client.GetUser(ctx, req)
    if err != nil {
        return nil, err
    }
    
    return &User{
        ID:       resp.Id,
        Username: resp.Username,
        Email:    resp.Email,
    }, nil
}

// ❌ 错误的服务调用
func (s *UserService) WrongGetUser(userID string) (*User, error) {
    // 禁止：同步调用耗时操作
    resp, err := http.Get("http://user-service/users/" + userID)
    if err != nil {
        return nil, err
    }
    defer resp.Body.Close()
    
    // 禁止：直接解析HTTP响应
    var user User
    return &user, json.NewDecoder(resp.Body).Decode(&user)
}
```

#### 1.2 异步通信规范
```go
// ✅ 正确的消息队列使用
type EventProducer struct {
    producer pulsar.Producer
}

func (p *EventProducer) PublishUserCreatedEvent(ctx context.Context, user *User) error {
    event := &UserCreatedEvent{
        UserID:   user.ID,
        Username: user.Username,
        Email:    user.Email,
        CreatedAt: time.Now(),
    }
    
    data, err := json.Marshal(event)
    if err != nil {
        return err
    }
    
    msg := &pulsar.ProducerMessage{
        Topic: "user-events",
        Payload: data,
        Properties: map[string]string{
            "event_type": "user_created",
            "user_id":   user.ID,
        },
    }
    
    _, err = p.producer.Send(ctx, msg)
    return err
}

// ❌ 错误的消息处理
func (p *EventProducer) WrongPublishUserCreated(user *User) error {
    // 禁止：消息格式不统一
    data, err := json.Marshal(map[string]interface{}{
        "data": user, // 缺少事件类型和时间戳
    })
    if err != nil {
        return err
    }
    
    // 禁止：缺少错误处理和重试机制
    _, err = p.producer.Send(context.Background(), &pulsar.ProducerMessage{
        Topic:   "user-events",
        Payload: data,
    })
    return err
}
```

### 2. 数据库访问规范

#### 2.1 DAO层封装规范
```go
// ✅ 正确的DAO层封装
type UserDAO struct {
    db *gorm.DB
}

func (d *UserDAO) GetUser(ctx context.Context, userID string) (*User, error) {
    var user User
    result := d.db.WithContext(ctx).
        Where("id = ?", userID).
        First(&user)
    
    if result.Error != nil {
        if errors.Is(result.Error, gorm.ErrRecordNotFound) {
            return nil, fmt.Errorf("user not found: %s", userID)
        }
        return nil, result.Error
    }
    
    return &user, nil
}

func (d *UserDAO) CreateUser(ctx context.Context, user *User) error {
    return d.db.WithContext(ctx).Create(user).Error
}

// ❌ 错误的DAO层实现
type WrongUserDAO struct {
    db *gorm.DB
}

func (d *WrongUserDAO) WrongGetUser(userID string) (*User, error) {
    // 禁止：缺少上下文参数
    // 禁止：直接返回原始错误
    var user User
    err := d.db.Where("id = ?", userID).First(&user).Error
    return &user, err
}
```

#### 2.2 查询优化规范
```go
// ✅ 正确的查询优化
func (d *UserDAO) GetUserList(ctx context.Context, req *GetUserListRequest) ([]*User, int64, error) {
    query := d.db.WithContext(ctx).Model(&User{})
    
    // 条件查询
    if req.Username != "" {
        query = query.Where("username LIKE ?", "%"+req.Username+"%")
    }
    
    if req.Status != "" {
        query = query.Where("status = ?", req.Status)
    }
    
    // 获取总数
    var total int64
    if err := query.Count(&total).Error; err != nil {
        return nil, 0, err
    }
    
    // 分页查询
    var users []*User
    if err := query.Offset(req.Offset).
        Limit(req.Limit).
        Order("created_at DESC").
        Find(&users).Error; err != nil {
        return nil, 0, err
    }
    
    return users, total, nil
}

// ❌ 错误的查询实现
func (d *UserDAO) WrongGetUserList(req *GetUserListRequest) ([]*User, error) {
    // 禁止：N+1查询问题
    var users []*User
    query := d.db.Model(&User{})
    
    // 禁止：无条件分页可能导致性能问题
    if req.Limit > 0 {
        query = query.Limit(req.Limit)
    }
    
    // 禁止：缺少总数统计
    if err := query.Find(&users).Error; err != nil {
        return nil, err
    }
    
    return users, nil
}
```

### 3. 缓存使用规范

#### 3.1 缓存键命名规范
```go
// ✅ 正确的缓存键命名
const (
    CacheKeyUserPrefix       = "user:"
    CacheKeyUserPermission   = "user:permission:"
    CacheKeyUserSession      = "user:session:"
    CacheKeyAppConfig        = "app:config:"
)

func GetUserCacheKey(userID string) string {
    return fmt.Sprintf("%s%s", CacheKeyUserPrefix, userID)
}

func GetUserPermissionCacheKey(userID string) string {
    return fmt.Sprintf("%s%s", CacheKeyUserPermission, userID)
}

// ❌ 错误的缓存键命名
func WrongGetUserCacheKey(userID string) string {
    // 禁止：使用不明确的键名
    return fmt.Sprintf("u_%s", userID)
}
```

#### 3.2 缓存操作规范
```go
// ✅ 正确的缓存操作
type UserCache struct {
    client *redis.Client
}

func (c *UserCache) GetUser(ctx context.Context, userID string) (*User, error) {
    key := GetUserCacheKey(userID)
    
    data, err := c.client.Get(ctx, key).Bytes()
    if err != nil {
        if err == redis.Nil {
            return nil, nil // 缓存未命中
        }
        return nil, err
    }
    
    var user User
    if err := json.Unmarshal(data, &user); err != nil {
        return nil, err
    }
    
    return &user, nil
}

func (c *UserCache) SetUser(ctx context.Context, user *User) error {
    key := GetUserCacheKey(user.ID)
    data, err := json.Marshal(user)
    if err != nil {
        return err
    }
    
    return c.client.Set(ctx, key, data, 30*time.Minute).Err()
}

// ❌ 错误的缓存操作
func (c *UserCache) WrongSetUser(user *User) error {
    // 禁止：缺少上下文参数
    // 禁止：硬编码过期时间
    key := fmt.Sprintf("user:%s", user.ID)
    data, err := json.Marshal(user)
    if err != nil {
        return err
    }
    
    return c.client.Set(context.Background(), key, data, 3600).Err()
}
```

## 代码结构与命名规范

### 1. 文件组织规范

#### 1.1 目录结构规范
```
internal/app/{service_name}/
├── handler/          # HTTP请求处理层
│   ├── user.go       # 用户相关处理器
│   ├── permission.go # 权限相关处理器
│   └── health.go     # 健康检查处理器
├── logic/            # 业务逻辑层
│   ├── user/         # 用户相关逻辑
│   │   ├── user.go   # 用户核心逻辑
│   │   └── validator.go # 用户验证逻辑
│   └── permission/   # 权限相关逻辑
├── dao/              # 数据访问层
│   ├── user.go       # 用户数据访问
│   └── permission.go # 权限数据访问
├── model/            # 数据模型层
│   ├── user.go       # 用户模型
│   └── permission.go # 权限模型
├── types/            # 请求响应类型
│   ├── user.go       # 用户相关类型
│   └── permission.go # 权限相关类型
├── config/           # 配置定义
│   └── config.go     # 配置结构
├── middleware/       # 中间件
│   └── auth.go       # 认证中间件
├── router/           # 路由定义
│   └── router.go     # 路由配置
└── svc/              # 服务上下文
    └── servicectx.go # 服务上下文管理
```

#### 1.2 文件命名规范
```go
// ✅ 正确的文件命名
// handler层：{module}.go
// logic层：{module}/{feature}.go
// dao层：{module}.go
// model层：{module}.go
// types层：{module}.go

// 示例文件
internal/app/management/handler/user.go
internal/app/management/logic/user/user.go
internal/app/management/dao/user.go
internal/app/management/model/user.go
internal/app/management/types/user.go

// ❌ 错误的文件命名
// 禁止：使用不明确的文件名
internal/app/management/handler/u.go
internal/app/management/logic/user_operations.go
internal/app/management/dao/user_data.go
```

### 2. 命名规范

#### 2.1 包命名规范
```go
// ✅ 正确的包命名
package handler    // 处理器包
package logic      // 业务逻辑包
package dao        // 数据访问包
package model      // 模型包
package types      // 类型定义包
package config     // 配置包
package middleware // 中间件包
package router     // 路由包
package svc        // 服务上下文包

// ❌ 错误的包命名
package handlers   // 禁止使用复数
package business   // 名称不明确
package data       // 名称太通用
package common     // 避免使用common
```

#### 2.2 函数命名规范
```go
// ✅ 正确的函数命名
// Handler层：HTTP动词 + 资源名
func (h *UserHandler) CreateUser(ctx context.Context, req *CreateUserRequest) (*CreateUserResponse, error)
func (h *UserHandler) GetUser(ctx context.Context, req *GetUserRequest) (*GetUserResponse, error)
func (h *UserHandler) UpdateUser(ctx context.Context, req *UpdateUserRequest) (*UpdateUserResponse, error)
func (h *UserHandler) DeleteUser(ctx context.Context, req *DeleteUserRequest) (*DeleteUserResponse, error)

// Logic层：动词 + 名词
func (l *UserLogic) ValidateUser(user *User) error
func (l *UserLogic) CheckUserExists(ctx context.Context, username string) error
func (l *UserLogic) HashPassword(password string) (string, error)

// DAO层：CRUD操作
func (d *UserDAO) GetUser(ctx context.Context, userID string) (*User, error)
func (d *UserDAO) CreateUser(ctx context.Context, user *User) error
func (d *UserDAO) UpdateUser(ctx context.Context, user *User) error
func (d *UserDAO) DeleteUser(ctx context.Context, userID string) error

// ❌ 错误的函数命名
func (h *UserHandler) userCreate(req *CreateUserRequest) (*CreateUserResponse, error) // 禁止：小写开头
func (l *UserLogic) ProcessUserData(user *User) error // 禁止：名称不明确
func (d *UserDAO) FindUserInDB(userID string) (*User, error) // 禁止：包含实现细节
```

#### 2.3 变量命名规范
```go
// ✅ 正确的变量命名
// 使用驼峰命名法
var userID string
var userName string
var userEmail string
var createdAt time.Time
var isActive bool

// 错误变量命名
var err error
var validationErr error
var dbErr error

// 常量命名
const (
    MaxUsernameLength = 50
    MinPasswordLength = 8
    DefaultUserStatus = "active"
    UserSessionTTL    = 30 * time.Minute
)

// ❌ 错误的变量命名
var user_id string      // 禁止：使用下划线
var UserName string     // 禁止：首字母大写
var email string        // 禁止：名称不明确
var data interface{}    // 禁止：类型过于通用
var tempUser User       // 禁止：使用缩写
```

#### 2.4 结构体命名规范
```go
// ✅ 正确的结构体命名
// 使用大驼峰命名法
type User struct {
    ID        string    `json:"id"`
    Username  string    `json:"username"`
    Email     string    `json:"email"`
    CreatedAt time.Time `json:"created_at"`
    UpdatedAt time.Time `json:"updated_at"`
}

type CreateUserRequest struct {
    Username string `json:"username" validate:"required,min=3,max=50"`
    Email    string `json:"email" validate:"required,email"`
    Password string `json:"password" validate:"required,min=8"`
}

type CreateUserResponse struct {
    User *User `json:"user"`
}

// 接口命名
type UserRepository interface {
    GetUser(ctx context.Context, userID string) (*User, error)
    CreateUser(ctx context.Context, user *User) error
    UpdateUser(ctx context.Context, user *User) error
    DeleteUser(ctx context.Context, userID string) error
}

// ❌ 错误的结构体命名
type user struct { // 禁止：小写开头
    ID string `json:"id"`
}

type UserData struct { // 禁止：后缀不明确
    Username string `json:"username"`
}

type Request struct { // 禁止：名称太通用
    Username string `json:"username"`
}
```

### 3. 代码格式化规范

#### 3.1 Go代码格式化
```go
// ✅ 正确的代码格式化
package main

import (
    "context"
    "fmt"
    "time"
)

type UserService struct {
    dao   *UserDAO
    cache *UserCache
}

func NewUserService(dao *UserDAO, cache *UserCache) *UserService {
    return &UserService{
        dao:   dao,
        cache: cache,
    }
}

func (s *UserService) CreateUser(ctx context.Context, req *CreateUserRequest) (*User, error) {
    // 参数验证
    if err := req.Validate(); err != nil {
        return nil, fmt.Errorf("invalid request: %w", err)
    }
    
    // 创建用户
    user := &User{
        Username:  req.Username,
        Email:     req.Email,
        Password:  req.Password,
        CreatedAt: time.Now(),
        UpdatedAt: time.Now(),
    }
    
    if err := s.dao.CreateUser(ctx, user); err != nil {
        return nil, fmt.Errorf("failed to create user: %w", err)
    }
    
    // 缓存用户信息
    if err := s.cache.SetUser(ctx, user); err != nil {
        // 缓存失败不影响主流程
        fmt.Printf("failed to cache user: %v\n", err)
    }
    
    return user, nil
}

// ❌ 错误的代码格式化
package main
import (
"context"
"fmt"
"time"
)
type UserService struct{
dao *UserDAO
cache *UserCache
}
func (s *UserService)CreateUser(ctx context.Context,req *CreateUserRequest)(*User,error){
if err:=req.Validate();err!=nil{
return nil,fmt.Errorf("invalid request: %w",err)
}
user:=&User{
Username:req.Username,
Email:req.Email,
Password:req.Password,
CreatedAt:time.Now(),
UpdatedAt:time.Now(),
}
if err:=s.dao.CreateUser(ctx,user);err!=nil{
return nil,fmt.Errorf("failed to create user: %w",err)
}
if err:=s.cache.SetUser(ctx,user);err!=nil{
fmt.Printf("failed to cache user: %v\n",err)
}
return user,nil
}
```

#### 3.2 注释规范
```go
// ✅ 正确的注释规范
package user

import (
    "context"
    "time"
)

// UserService 提供用户相关的业务逻辑服务
// 负责用户的创建、查询、更新和删除操作
type UserService struct {
    dao   *UserDAO   // 用户数据访问对象
    cache *UserCache // 用户缓存对象
}

// NewUserService 创建UserService实例
// 参数:
//   - dao: 用户数据访问对象
//   - cache: 用户缓存对象
// 返回值:
//   - *UserService: UserService实例
func NewUserService(dao *UserDAO, cache *UserCache) *UserService {
    return &UserService{
        dao:   dao,
        cache: cache,
    }
}

// CreateUser 创建新用户
// 参数:
//   - ctx: 上下文
//   - req: 创建用户请求
// 返回值:
//   - *User: 创建的用户信息
//   - error: 错误信息
func (s *UserService) CreateUser(ctx context.Context, req *CreateUserRequest) (*User, error) {
    // 验证请求参数
    if err := req.Validate(); err != nil {
        return nil, fmt.Errorf("invalid request: %w", err)
    }
    
    // 创建用户实体
    user := &User{
        Username:  req.Username,
        Email:     req.Email,
        Password:  req.Password,
        CreatedAt: time.Now(),
        UpdatedAt: time.Now(),
    }
    
    // 持久化用户数据
    if err := s.dao.CreateUser(ctx, user); err != nil {
        return nil, fmt.Errorf("failed to create user: %w", err)
    }
    
    // 更新用户缓存
    if err := s.cache.SetUser(ctx, user); err != nil {
        // 缓存更新失败不影响主流程，只记录日志
        fmt.Printf("failed to cache user: %v\n", err)
    }
    
    return user, nil
}

// ❌ 错误的注释规范
package user

import (
    "context"
    "time"
)

// 用户服务
type UserService struct {
    dao   *UserDAO   // dao
    cache *UserCache // cache
}

// 新建用户服务
func NewUserService(dao *UserDAO, cache *UserCache) *UserService {
    return &UserService{
        dao:   dao,
        cache: cache,
    }
}

// 创建用户
func (s *UserService) CreateUser(ctx context.Context, req *CreateUserRequest) (*User, error) {
    // 验证
    if err := req.Validate(); err != nil {
        return nil, fmt.Errorf("invalid request: %w", err)
    }
    
    // 创建
    user := &User{
        Username:  req.Username,
        Email:     req.Email,
        Password:  req.Password,
        CreatedAt: time.Now(),
        UpdatedAt: time.Now(),
    }
    
    // 保存
    if err := s.dao.CreateUser(ctx, user); err != nil {
        return nil, fmt.Errorf("failed to create user: %w", err)
    }
    
    // 缓存
    if err := s.cache.SetUser(ctx, user); err != nil {
        fmt.Printf("failed to cache user: %v\n", err)
    }
    
    return user, nil
}
```

## 安全与异常处理要求

### 1. 输入验证规范

#### 1.1 参数验证规范
```go
// ✅ 正确的参数验证
type CreateUserRequest struct {
    Username string `json:"username" validate:"required,min=3,max=50,alphanum"`
    Email    string `json:"email" validate:"required,email"`
    Password string `json:"password" validate:"required,min=8,max=100"`
    Age      int    `json:"age" validate:"required,min=18,max=120"`
}

func (r *CreateUserRequest) Validate() error {
    // 使用validator进行结构体验证
    validate := validator.New()
    if err := validate.Struct(r); err != nil {
        return fmt.Errorf("validation failed: %w", err)
    }
    
    // 自定义验证逻辑
    if strings.Contains(r.Username, "admin") {
        return errors.New("username cannot contain 'admin'")
    }
    
    if !isValidPassword(r.Password) {
        return errors.New("password must contain at least one uppercase letter, one lowercase letter, one number, and one special character")
    }
    
    return nil
}

func isValidPassword(password string) bool {
    var (
        hasUpperCase   bool
        hasLowerCase   bool
        hasNumber      bool
        hasSpecialChar bool
    )
    
    for _, char := range password {
        switch {
        case unicode.IsUpper(char):
            hasUpperCase = true
        case unicode.IsLower(char):
            hasLowerCase = true
        case unicode.IsNumber(char):
            hasNumber = true
        case unicode.IsPunct(char) || unicode.IsSymbol(char):
            hasSpecialChar = true
        }
    }
    
    return hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar
}

// ❌ 错误的参数验证
type WrongCreateUserRequest struct {
    Username string `json:"username"`
    Email    string `json:"email"`
    Password string `json:"password"`
    Age      int    `json:"age"`
}

func (r *WrongCreateUserRequest) WrongValidate() error {
    // 禁止：不完整的验证逻辑
    if r.Username == "" {
        return errors.New("username is required")
    }
    
    if r.Email == "" {
        return errors.New("email is required")
    }
    
    // 禁止：缺少密码强度验证
    if r.Password == "" {
        return errors.New("password is required")
    }
    
    // 禁止：缺少年龄范围验证
    if r.Age <= 0 {
        return errors.New("age must be positive")
    }
    
    return nil
}
```

#### 1.2 SQL注入防护
```go
// ✅ 正确的SQL注入防护
func (d *UserDAO) GetUserByUsername(ctx context.Context, username string) (*User, error) {
    // 使用参数化查询，防止SQL注入
    var user User
    result := d.db.WithContext(ctx).
        Where("username = ?", username).
        First(&user)
    
    if result.Error != nil {
        if errors.Is(result.Error, gorm.ErrRecordNotFound) {
            return nil, fmt.Errorf("user not found: %s", username)
        }
        return nil, result.Error
    }
    
    return &user, nil
}

func (d *UserDAO) GetUsersByStatus(ctx context.Context, status string, limit int) ([]*User, error) {
    // 使用参数化查询
    var users []*User
    result := d.db.WithContext(ctx).
        Where("status = ?", status).
        Limit(limit).
        Find(&users)
    
    if result.Error != nil {
        return nil, result.Error
    }
    
    return users, nil
}

// ❌ 错误的SQL注入防护
func (d *UserDAO) WrongGetUserByUsername(ctx context.Context, username string) (*User, error) {
    // 禁止：字符串拼接SQL，存在SQL注入风险
    query := fmt.Sprintf("SELECT * FROM users WHERE username = '%s'", username)
    
    var user User
    result := d.db.WithContext(ctx).Raw(query).First(&user)
    if result.Error != nil {
        return nil, result.Error
    }
    
    return &user, nil
}
```

### 2. 错误处理规范

#### 2.1 错误定义规范
```go
// ✅ 正确的错误定义
package errors

import (
    "fmt"
    "net/http"
)

// 错误类型定义
type ErrorType int

const (
    ErrorTypeValidation ErrorType = iota
    ErrorTypeAuthorization
    ErrorTypeNotFound
    ErrorTypeConflict
    ErrorTypeInternal
    ErrorTypeExternal
)

// 自定义错误结构
type AppError struct {
    Type    ErrorType
    Code    string
    Message string
    Details map[string]interface{}
    Cause   error
    Stack   string
}

// 实现error接口
func (e *AppError) Error() string {
    return e.Message
}

// 创建各种类型错误的辅助函数
func NewValidationError(message string, details map[string]interface{}) *AppError {
    return &AppError{
        Type:    ErrorTypeValidation,
        Code:    "VALIDATION_ERROR",
        Message: message,
        Details: details,
    }
}

func NewAuthorizationError(message string) *AppError {
    return &AppError{
        Type:    ErrorTypeAuthorization,
        Code:    "AUTHORIZATION_ERROR",
        Message: message,
    }
}

func NewNotFoundError(resource string) *AppError {
    return &AppError{
        Type:    ErrorTypeNotFound,
        Code:    "NOT_FOUND",
        Message: fmt.Sprintf("%s not found", resource),
    }
}

func NewConflictError(message string) *AppError {
    return &AppError{
        Type:    ErrorTypeConflict,
        Code:    "CONFLICT_ERROR",
        Message: message,
    }
}

func NewInternalError(message string, cause error) *AppError {
    return &AppError{
        Type:    ErrorTypeInternal,
        Code:    "INTERNAL_ERROR",
        Message: message,
        Cause:   cause,
    }
}

func NewExternalError(message string, cause error) *AppError {
    return &AppError{
        Type:    ErrorTypeExternal,
        Code:    "EXTERNAL_ERROR",
        Message: message,
        Cause:   cause,
    }
}

// 获取HTTP状态码
func (e *AppError) HTTPStatusCode() int {
    switch e.Type {
    case ErrorTypeValidation:
        return http.StatusBadRequest
    case ErrorTypeAuthorization:
        return http.StatusUnauthorized
    case ErrorTypeNotFound:
        return http.StatusNotFound
    case ErrorTypeConflict:
        return http.StatusConflict
    case ErrorTypeInternal:
        return http.StatusInternalServerError
    case ErrorTypeExternal:
        return http.StatusBadGateway
    default:
        return http.StatusInternalServerError
    }
}

// ❌ 错误的错误定义
package errors

// 禁止：使用简单的字符串错误
func WrongCreateUserError(message string) error {
    return errors.New(message)
}

// 禁止：错误类型不明确
type WrongUserError struct {
    message string
}

func (e *WrongUserError) Error() string {
    return e.message
}
```

#### 2.2 错误处理规范
```go
// ✅ 正确的错误处理
func (h *UserHandler) CreateUser(ctx context.Context, req *CreateUserRequest) (*CreateUserResponse, error) {
    // 参数验证
    if err := req.Validate(); err != nil {
        return nil, errors.NewValidationError("invalid request", map[string]interface{}{
            "details": err.Error(),
        })
    }
    
    // 业务逻辑处理
    user, err := h.logic.CreateUser(ctx, req.ToModel())
    if err != nil {
        // 根据错误类型进行不同的处理
        switch e := err.(type) {
        case *errors.AppError:
            return nil, e // 直接返回自定义错误
        default:
            return nil, errors.NewInternalError("failed to create user", err)
        }
    }
    
    return &CreateUserResponse{
        User: user.ToResponse(),
    }, nil
}

func (l *UserLogic) CreateUser(ctx context.Context, user *User) (*User, error) {
    // 检查用户是否存在
    exists, err := l.dao.CheckUserExists(ctx, user.Username)
    if err != nil {
        return nil, errors.NewInternalError("failed to check user existence", err)
    }
    
    if exists {
        return nil, errors.NewConflictError("username already exists")
    }
    
    // 创建用户
    if err := l.dao.CreateUser(ctx, user); err != nil {
        return nil, errors.NewInternalError("failed to create user", err)
    }
    
    // 缓存用户信息
    if err := l.cache.SetUser(ctx, user); err != nil {
        // 缓存失败不影响主流程，只记录日志
        logger.Errorw("failed to cache user", "error", err, "user_id", user.ID)
    }
    
    return user, nil
}

// ❌ 错误的错误处理
func (h *UserHandler) WrongCreateUser(ctx context.Context, req *CreateUserRequest) (*CreateUserResponse, error) {
    // 禁止：不处理验证错误
    req.Validate()
    
    // 禁止：直接返回原始错误
    user, err := h.logic.CreateUser(ctx, req.ToModel())
    if err != nil {
        return nil, err
    }
    
    return &CreateUserResponse{
        User: user.ToResponse(),
    }, nil
}

func (l *UserLogic) WrongCreateUser(ctx context.Context, user *User) (*User, error) {
    // 禁止：忽略错误
    exists, _ := l.dao.CheckUserExists(ctx, user.Username)
    if exists {
        return nil, errors.New("username already exists")
    }
    
    // 禁止：不处理数据库错误
    l.dao.CreateUser(ctx, user)
    
    // 禁止：忽略缓存错误
    l.cache.SetUser(ctx, user)
    
    return user, nil
}
```

### 3. 安全日志规范

#### 3.1 日志记录规范
```go
// ✅ 正确的日志记录
func (h *AuthHandler) Login(ctx context.Context, req *LoginRequest) (*LoginResponse, error) {
    // 记录登录请求
    logger.Infow("login request received",
        "username", req.Username,
        "client_ip", GetClientIP(ctx),
        "user_agent", GetUserAgent(ctx),
    )
    
    // 验证用户
    user, err := h.auth.Authenticate(ctx, req.Username, req.Password)
    if err != nil {
        // 记录登录失败
        logger.Warnw("login failed",
            "username", req.Username,
            "error", err.Error(),
            "client_ip", GetClientIP(ctx),
        )
        return nil, errors.NewAuthorizationError("invalid credentials")
    }
    
    // 生成令牌
    token, err := h.auth.GenerateToken(user)
    if err != nil {
        logger.Errorw("failed to generate token",
            "user_id", user.ID,
            "error", err.Error(),
        )
        return nil, errors.NewInternalError("failed to generate token", err)
    }
    
    // 记录登录成功
    logger.Infow("login successful",
        "user_id", user.ID,
        "username", user.Username,
        "client_ip", GetClientIP(ctx),
    )
    
    return &LoginResponse{
        Token: token,
        User:  user.ToResponse(),
    }, nil
}

// ❌ 错误的日志记录
func (h *AuthHandler) WrongLogin(ctx context.Context, req *LoginRequest) (*LoginResponse, error) {
    // 禁止：记录敏感信息
    logger.Infof("login request: username=%s, password=%s", req.Username, req.Password)
    
    user, err := h.auth.Authenticate(ctx, req.Username, req.Password)
    if err != nil {
        // 禁止：使用不合适的日志级别
        fmt.Printf("login failed: %v\n", err)
        return nil, err
    }
    
    // 禁止：缺少关键信息
    logger.Info("login successful")
    
    token, err := h.auth.GenerateToken(user)
    if err != nil {
        // 禁止：不记录错误
        return nil, err
    }
    
    return &LoginResponse{
        Token: token,
        User:  user.ToResponse(),
    }, nil
}
```

#### 3.2 审计日志规范
```go
// ✅ 正确的审计日志
type AuditLogger struct {
    logger *zap.Logger
}

func (a *AuditLogger) LogUserAction(ctx context.Context, action string, userID string, details map[string]interface{}) {
    event := map[string]interface{}{
        "timestamp":    time.Now(),
        "action":       action,
        "user_id":      userID,
        "client_ip":    GetClientIP(ctx),
        "user_agent":   GetUserAgent(ctx),
        "details":      details,
        "trace_id":     GetTraceID(ctx),
    }
    
    a.logger.Info("user action", event)
}

func (h *UserHandler) DeleteUser(ctx context.Context, req *DeleteUserRequest) (*DeleteUserResponse, error) {
    // 记录删除操作审计日志
    h.auditLogger.LogUserAction(ctx, "delete_user", req.UserID, map[string]interface{}{
        "target_user_id": req.UserID,
        "reason":         req.Reason,
    })
    
    // 执行删除操作
    if err := h.logic.DeleteUser(ctx, req.UserID); err != nil {
        return nil, err
    }
    
    return &DeleteUserResponse{
        Success: true,
    }, nil
}

// ❌ 错误的审计日志
type WrongAuditLogger struct{}

func (a *WrongAuditLogger) LogUserAction(action string, userID string) {
    // 禁止：缺少上下文信息
    fmt.Printf("user action: %s, user_id: %s\n", action, userID)
}

func (h *UserHandler) WrongDeleteUser(ctx context.Context, req *DeleteUserRequest) (*DeleteUserResponse, error) {
    // 禁止：缺少审计日志
    if err := h.logic.DeleteUser(ctx, req.UserID); err != nil {
        return nil, err
    }
    
    return &DeleteUserResponse{
        Success: true,
    }, nil
}
```

## 可测试性与可维护性要求

### 1. 可测试性设计

#### 1.1 依赖注入规范
```go
// ✅ 正确的依赖注入
type UserService struct {
    dao   UserRepository
    cache UserCache
    auth  AuthProvider
    audit AuditLogger
}

// 使用接口定义依赖
type UserRepository interface {
    GetUser(ctx context.Context, userID string) (*User, error)
    CreateUser(ctx context.Context, user *User) error
    UpdateUser(ctx context.Context, user *User) error
    DeleteUser(ctx context.Context, userID string) error
}

type UserCache interface {
    GetUser(ctx context.Context, userID string) (*User, error)
    SetUser(ctx context.Context, user *User) error
    DeleteUser(ctx context.Context, userID string) error
}

type AuthProvider interface {
    Authenticate(ctx context.Context, username, password string) (*User, error)
    GenerateToken(user *User) (string, error)
}

type AuditLogger interface {
    LogUserAction(ctx context.Context, action string, userID string, details map[string]interface{})
}

// 构造函数注入依赖
func NewUserService(
    dao UserRepository,
    cache UserCache,
    auth AuthProvider,
    audit AuditLogger,
) *UserService {
    return &UserService{
        dao:   dao,
        cache: cache,
        auth:  auth,
        audit: audit,
    }
}

// ❌ 错误的依赖注入
type WrongUserService struct {
    dao   *UserDAO // 直接依赖具体实现
    cache *UserCache
    auth  *AuthProvider
}

func NewWrongUserService(db *gorm.DB, redis *redis.Client) *WrongUserService {
    // 禁止：在构造函数中创建依赖
    return &WrongUserService{
        dao:   NewUserDAO(db),
        cache: NewUserCache(redis),
        auth:  NewAuthProvider(),
    }
}
```

#### 1.2 测试友好设计
```go
// ✅ 正确的测试友好设计
package user

import (
    "context"
    "testing"
    "time"
    
    "github.com/stretchr/testify/assert"
    "github.com/stretchr/testify/mock"
)

// Mock定义
type MockUserRepository struct {
    mock.Mock
}

func (m *MockUserRepository) GetUser(ctx context.Context, userID string) (*User, error) {
    args := m.Called(ctx, userID)
    return args.Get(0).(*User), args.Error(1)
}

func (m *MockUserRepository) CreateUser(ctx context.Context, user *User) error {
    args := m.Called(ctx, user)
    return args.Error(0)
}

// 测试用例
func TestUserService_GetUser(t *testing.T) {
    tests := []struct {
        name     string
        setup    func(*MockUserRepository)
        userID   string
        expected *User
        wantErr  bool
    }{
        {
            name: "success",
            setup: func(m *MockUserRepository) {
                m.On("GetUser", mock.Anything, "user123").Return(&User{
                    ID:       "user123",
                    Username: "testuser",
                    Email:    "test@example.com",
                }, nil)
            },
            userID: "user123",
            expected: &User{
                ID:       "user123",
                Username: "testuser",
                Email:    "test@example.com",
            },
            wantErr: false,
        },
        {
            name: "user not found",
            setup: func(m *MockUserRepository) {
                m.On("GetUser", mock.Anything, "notfound").Return(nil, errors.New("user not found"))
            },
            userID:   "notfound",
            expected: nil,
            wantErr:  true,
        },
    }
    
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            mockRepo := &MockUserRepository{}
            tt.setup(mockRepo)
            
            service := NewUserService(mockRepo, nil, nil, nil)
            
            got, err := service.GetUser(context.Background(), tt.userID)
            
            if tt.wantErr {
                assert.Error(t, err)
                assert.Nil(t, got)
            } else {
                assert.NoError(t, err)
                assert.Equal(t, tt.expected, got)
            }
            
            mockRepo.AssertExpectations(t)
        })
    }
}

// ❌ 错误的测试设计
func TestWrongUserService_GetUser(t *testing.T) {
    // 禁止：直接依赖真实数据库
    db, err := gorm.Open(postgres.Open("test-dsn"), &gorm.Config{})
    if err != nil {
        t.Fatal(err)
    }
    
    service := NewWrongUserService(db, nil)
    
    // 禁止：测试依赖外部资源
    user, err := service.GetUser("user123")
    if err != nil {
        t.Fatal(err)
    }
    
    if user == nil {
        t.Fatal("user should not be nil")
    }
}
```

### 2. 可维护性设计

#### 2.1 配置管理规范
```go
// ✅ 正确的配置管理
package config

import (
    "time"
    
    "github.com/spf13/viper"
)

type Config struct {
    Server      ServerConfig      `mapstructure:"server"`
    Database    DatabaseConfig    `mapstructure:"database"`
    Redis       RedisConfig       `mapstructure:"redis"`
    JWT         JWTConfig         `mapstructure:"jwt"`
    Logging     LoggingConfig     `mapstructure:"logging"`
}

type ServerConfig struct {
    Host         string        `mapstructure:"host"`
    Port         int           `mapstructure:"port"`
    ReadTimeout  time.Duration `mapstructure:"read_timeout"`
    WriteTimeout time.Duration `mapstructure:"write_timeout"`
    IdleTimeout  time.Duration `mapstructure:"idle_timeout"`
}

type DatabaseConfig struct {
    Driver          string        `mapstructure:"driver"`
    Host           string        `mapstructure:"host"`
    Port           int           `mapstructure:"port"`
    Database       string        `mapstructure:"database"`
    Username       string        `mapstructure:"username"`
    Password       string        `mapstructure:"password"`
    MaxOpenConns   int           `mapstructure:"max_open_conns"`
    MaxIdleConns   int           `mapstructure:"max_idle_conns"`
    ConnMaxLifetime time.Duration `mapstructure:"conn_max_lifetime"`
}

type RedisConfig struct {
    Host     string        `mapstructure:"host"`
    Port     int           `mapstructure:"port"`
    Password string        `mapstructure:"password"`
    DB       int           `mapstructure:"db"`
    PoolSize int           `mapstructure:"pool_size"`
    Timeout  time.Duration `mapstructure:"timeout"`
}

type JWTConfig struct {
    Secret     string        `mapstructure:"secret"`
    ExpiresIn  time.Duration `mapstructure:"expires_in"`
    RefreshExp time.Duration `mapstructure:"refresh_exp"`
}

type LoggingConfig struct {
    Level  string `mapstructure:"level"`
    Format string `mapstructure:"format"`
    Output string `mapstructure:"output"`
}

func LoadConfig(configPath string) (*Config, error) {
    viper.SetConfigFile(configPath)
    viper.AutomaticEnv()
    
    if err := viper.ReadInConfig(); err != nil {
        return nil, fmt.Errorf("failed to read config file: %w", err)
    }
    
    var config Config
    if err := viper.Unmarshal(&config); err != nil {
        return nil, fmt.Errorf("failed to unmarshal config: %w", err)
    }
    
    // 验证配置
    if err := validateConfig(&config); err != nil {
        return nil, fmt.Errorf("invalid config: %w", err)
    }
    
    return &config, nil
}

func validateConfig(config *Config) error {
    if config.Server.Port <= 0 || config.Server.Port > 65535 {
        return errors.New("invalid server port")
    }
    
    if config.Database.Host == "" {
        return errors.New("database host is required")
    }
    
    if config.JWT.Secret == "" {
        return errors.New("JWT secret is required")
    }
    
    return nil
}

// ❌ 错误的配置管理
type WrongConfig struct {
    ServerHost string
    ServerPort int
    DBHost     string
    DBPort     int
    DBName     string
    DBUser     string
    DBPassword string
}

func LoadWrongConfig() (*WrongConfig, error) {
    // 禁止：硬编码配置
    return &WrongConfig{
        ServerHost: "localhost",
        ServerPort: 8080,
        DBHost:     "localhost",
        DBPort:     5432,
        DBName:     "testdb",
        DBUser:     "testuser",
        DBPassword: "testpass",
    }, nil
}
```

#### 2.2 健康检查规范
```go
// ✅ 正确的健康检查
package health

import (
    "context"
    "database/sql"
    "fmt"
    "net/http"
    "time"
    
    "github.com/gin-gonic/gin"
    "github.com/redis/go-redis/v9"
)

type HealthChecker struct {
    db    *sql.DB
    redis *redis.Client
}

type HealthStatus struct {
    Status   string            `json:"status"`
    Version  string            `json:"version"`
    Checks   map[string]string `json:"checks"`
    Duration time.Duration     `json:"duration"`
}

func NewHealthChecker(db *sql.DB, redis *redis.Client) *HealthChecker {
    return &HealthChecker{
        db:    db,
        redis: redis,
    }
}

func (h *HealthChecker) CheckHealth(ctx context.Context) *HealthStatus {
    start := time.Now()
    checks := make(map[string]string)
    overallStatus := "healthy"
    
    // 检查数据库连接
    if err := h.checkDatabase(ctx); err != nil {
        checks["database"] = fmt.Sprintf("unhealthy: %v", err)
        overallStatus = "unhealthy"
    } else {
        checks["database"] = "healthy"
    }
    
    // 检查Redis连接
    if err := h.checkRedis(ctx); err != nil {
        checks["redis"] = fmt.Sprintf("unhealthy: %v", err)
        overallStatus = "unhealthy"
    } else {
        checks["redis"] = "healthy"
    }
    
    return &HealthStatus{
        Status:   overallStatus,
        Version:  "1.0.0",
        Checks:   checks,
        Duration: time.Since(start),
    }
}

func (h *HealthChecker) checkDatabase(ctx context.Context) error {
    ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
    defer cancel()
    
    if err := h.db.PingContext(ctx); err != nil {
        return fmt.Errorf("database ping failed: %w", err)
    }
    
    return nil
}

func (h *HealthChecker) checkRedis(ctx context.Context) error {
    ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
    defer cancel()
    
    if err := h.redis.Ping(ctx).Err(); err != nil {
        return fmt.Errorf("redis ping failed: %w", err)
    }
    
    return nil
}

func (h *HealthChecker) RegisterRoutes(router *gin.Engine) {
    router.GET("/health", func(c *gin.Context) {
        health := h.CheckHealth(c.Request.Context())
        
        status := http.StatusOK
        if health.Status == "unhealthy" {
            status = http.StatusServiceUnavailable
        }
        
        c.JSON(status, health)
    })
    
    router.GET("/ready", func(c *gin.Context) {
        health := h.CheckHealth(c.Request.Context())
        
        if health.Status == "unhealthy" {
            c.JSON(http.StatusServiceUnavailable, health)
            return
        }
        
        c.JSON(http.StatusOK, health)
    })
}

// ❌ 错误的健康检查
func WrongHealthCheck() gin.HandlerFunc {
    return func(c *gin.Context) {
        // 禁止：简单的状态返回
        c.JSON(http.StatusOK, gin.H{
            "status": "ok",
        })
    }
}
```

### 3. 文档化要求

#### 3.1 API文档规范
```go
// ✅ 正确的API文档
// @Summary Create a new user
// @Description Create a new user with the provided information
// @Tags users
// @Accept json
// @Produce json
// @Param user body CreateUserRequest true "User information"
// @Success 201 {object} CreateUserResponse
// @Failure 400 {object} ErrorResponse
// @Failure 409 {object} ErrorResponse
// @Failure 500 {object} ErrorResponse
// @Router /users [post]
func (h *UserHandler) CreateUser(c *gin.Context) {
    var req CreateUserRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, ErrorResponse{
            Code:    "INVALID_REQUEST",
            Message: err.Error(),
        })
        return
    }
    
    resp, err := h.userService.CreateUser(c.Request.Context(), &req)
    if err != nil {
        var appErr *errors.AppError
        if errors.As(err, &appErr) {
            c.JSON(appErr.HTTPStatusCode(), ErrorResponse{
                Code:    appErr.Code,
                Message: appErr.Message,
                Details: appErr.Details,
            })
            return
        }
        
        c.JSON(http.StatusInternalServerError, ErrorResponse{
            Code:    "INTERNAL_ERROR",
            Message: "Internal server error",
        })
        return
    }
    
    c.JSON(http.StatusCreated, resp)
}

// ❌ 错误的API文档
func (h *UserHandler) WrongCreateUser(c *gin.Context) {
    // 禁止：缺少API文档注释
    var req CreateUserRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
    
    resp, err := h.userService.CreateUser(c.Request.Context(), &req)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }
    
    c.JSON(http.StatusCreated, resp)
}
```

#### 3.2 代码注释规范
```go
// ✅ 正确的代码注释
// UserService provides business logic for user management.
// It handles user creation, retrieval, update, and deletion operations
// with proper validation, caching, and audit logging.
type UserService struct {
    dao   UserRepository   // Repository for user data access
    cache UserCache       // Cache layer for user data
    auth  AuthProvider    // Authentication provider
    audit AuditLogger     // Audit logger for user actions
}

// NewUserService creates a new instance of UserService.
// Parameters:
//   - dao: Repository for user data access
//   - cache: Cache layer for user data
//   - auth: Authentication provider
//   - audit: Audit logger for user actions
// Returns:
//   - *UserService: A new instance of UserService
func NewUserService(
    dao UserRepository,
    cache UserCache,
    auth AuthProvider,
    audit AuditLogger,
) *UserService {
    return &UserService{
        dao:   dao,
        cache: cache,
        auth:  auth,
        audit: audit,
    }
}

// CreateUser creates a new user with the provided information.
// It performs validation, checks for duplicate users, creates the user in the database,
// caches the user information, and logs the action.
//
// Parameters:
//   - ctx: The context for the request
//   - user: The user information to create
//
// Returns:
//   - *User: The created user information
//   - error: An error if the user creation fails
//
// Error cases:
//   - ValidationError: If the user data is invalid
//   - ConflictError: If a user with the same username already exists
//   - InternalError: If there's an internal server error
func (s *UserService) CreateUser(ctx context.Context, user *User) (*User, error) {
    // Validate user data
    if err := s.validateUser(user); err != nil {
        return nil, errors.NewValidationError("invalid user data", map[string]interface{}{
            "validation_error": err.Error(),
        })
    }
    
    // Check for duplicate user
    exists, err := s.dao.CheckUserExists(ctx, user.Username)
    if err != nil {
        return nil, errors.NewInternalError("failed to check user existence", err)
    }
    
    if exists {
        return nil, errors.NewConflictError("username already exists")
    }
    
    // Create user in database
    if err := s.dao.CreateUser(ctx, user); err != nil {
        return nil, errors.NewInternalError("failed to create user", err)
    }
    
    // Cache user information
    if err := s.cache.SetUser(ctx, user); err != nil {
        // Log cache error but don't fail the operation
        logger.Errorw("failed to cache user", "error", err, "user_id", user.ID)
    }
    
    // Log user creation
    s.audit.LogUserAction(ctx, "create_user", user.ID, map[string]interface{}{
        "username": user.Username,
        "email":    user.Email,
    })
    
    return user, nil
}

// ❌ 错误的代码注释
type WrongUserService struct {
    dao   UserRepository
    cache UserCache
    auth  AuthProvider
    audit AuditLogger
}

// 创建用户服务
func NewWrongUserService(dao UserRepository, cache UserCache, auth AuthProvider, audit AuditLogger) *WrongUserService {
    return &WrongUserService{
        dao:   dao,
        cache: cache,
        auth:  auth,
        audit: audit,
    }
}

// 创建用户
func (s *WrongUserService) CreateUser(ctx context.Context, user *User) (*User, error) {
    // 验证
    if err := s.validateUser(user); err != nil {
        return nil, err
    }
    
    // 检查是否存在
    exists, err := s.dao.CheckUserExists(ctx, user.Username)
    if err != nil {
        return nil, err
    }
    
    if exists {
        return nil, errors.New("username already exists")
    }
    
    // 创建
    if err := s.dao.CreateUser(ctx, user); err != nil {
        return nil, err
    }
    
    // 缓存
    if err := s.cache.SetUser(ctx, user); err != nil {
        logger.Errorw("failed to cache user", "error", err, "user_id", user.ID)
    }
    
    // 记录
    s.audit.LogUserAction(ctx, "create_user", user.ID, map[string]interface{}{
        "username": user.Username,
        "email":    user.Email,
    })
    
    return user, nil
}
```

---

## 附录

### A. 编码检查清单

#### A.1 功能开发检查清单
```markdown
- [ ] 遵循分层架构原则
  - [ ] Handler层只处理HTTP请求和响应
  - [ ] Logic层只包含业务逻辑
  - [ ] DAO层只负责数据访问
  - [ ] 禁止跨层调用

- [ ] 业务逻辑封装
  - [ ] 业务逻辑在Logic层实现
  - [ ] 使用事务保证数据一致性
  - [ ] 实现缓存一致性策略
  - [ ] 正确处理错误和异常

- [ ] 权限控制
  - [ ] 实现身份验证
  - [ ] 实现权限检查
  - [ ] 实现数据访问控制
  - [ ] 记录权限相关日志

- [ ] 数据处理
  - [ ] 使用参数化查询
  - [ ] 实现数据验证
  - [ ] 实现数据脱敏
  - [ ] 优化查询性能
```

#### A.2 代码质量检查清单
```markdown
- [ ] 命名规范
  - [ ] 包名使用小写字母
  - [ ] 函数名使用驼峰命名法
  - [ ] 变量名使用驼峰命名法
  - [ ] 常量使用大写字母和下划线

- [ ] 代码结构
  - [ ] 文件命名符合规范
  - [ ] 目录结构清晰
  - [ ] 代码行数合理
  - [ ] 函数职责单一

- [ ] 错误处理
  - [ ] 定义清晰的错误类型
  - [ ] 正确处理错误
  - [ ] 记录错误日志
  - [ ] 提供友好的错误信息

- [ ] 测试覆盖
  - [ ] 编写单元测试
  - [ ] 使用Mock对象
  - [ ] 测试边界条件
  - [ ] 测试错误场景
```

### B. 最佳实践示例

#### B.1 完整的Service实现示例
```go
package user

import (
    "context"
    "fmt"
    "time"
    
    "github.com/go-redis/redis/v9"
    "github.com/go-playground/validator/v10"
    "github.com/sirupsen/logrus"
    "gorm.io/gorm"
)

// UserService 用户服务实现
type UserService struct {
    dao   UserRepository
    cache UserCache
    auth  AuthProvider
    audit AuditLogger
    log   *logrus.Logger
}

// NewUserService 创建用户服务
func NewUserService(
    dao UserRepository,
    cache UserCache,
    auth AuthProvider,
    audit AuditLogger,
    log *logrus.Logger,
) *UserService {
    return &UserService{
        dao:   dao,
        cache: cache,
        auth:  auth,
        audit: audit,
        log:   log,
    }
}

// CreateUser 创建用户
func (s *UserService) CreateUser(ctx context.Context, req *CreateUserRequest) (*User, error) {
    // 记录请求日志
    s.log.WithFields(logrus.Fields{
        "username": req.Username,
        "email":    req.Email,
        "client_ip": GetClientIP(ctx),
    }).Info("create user request received")
    
    // 参数验证
    if err := req.Validate(); err != nil {
        s.log.WithError(err).Warn("invalid user request")
        return nil, NewValidationError("invalid request", map[string]interface{}{
            "validation_error": err.Error(),
        })
    }
    
    // 检查用户是否存在
    exists, err := s.dao.CheckUserExists(ctx, req.Username)
    if err != nil {
        s.log.WithError(err).Error("failed to check user existence")
        return nil, NewInternalError("failed to check user existence", err)
    }
    
    if exists {
        s.log.WithField("username", req.Username).Warn("username already exists")
        return nil, NewConflictError("username already exists")
    }
    
    // 创建用户实体
    user := &User{
        Username:  req.Username,
        Email:     req.Email,
        Password:  req.Password, // 在Logic层处理密码加密
        Status:    "active",
        CreatedAt: time.Now(),
        UpdatedAt: time.Now(),
    }
    
    // 加密密码
    hashedPassword, err := s.auth.HashPassword(user.Password)
    if err != nil {
        s.log.WithError(err).Error("failed to hash password")
        return nil, NewInternalError("failed to hash password", err)
    }
    user.Password = hashedPassword
    
    // 事务处理
    err = s.dao.Transaction(ctx, func(tx *gorm.DB) error {
        // 创建用户
        if err := s.dao.CreateUser(ctx, tx, user); err != nil {
            s.log.WithError(err).Error("failed to create user")
            return fmt.Errorf("failed to create user: %w", err)
        }
        
        // 初始化用户权限
        if err := s.dao.InitializeUserPermissions(ctx, tx, user.ID); err != nil {
            s.log.WithError(err).Error("failed to initialize user permissions")
            return fmt.Errorf("failed to initialize user permissions: %w", err)
        }
        
        return nil
    })
    
    if err != nil {
        return nil, NewInternalError("failed to create user transaction", err)
    }
    
    // 缓存用户信息
    if err := s.cache.SetUser(ctx, user); err != nil {
        s.log.WithError(err).Warn("failed to cache user")
    }
    
    // 记录审计日志
    s.audit.LogUserAction(ctx, "create_user", user.ID, map[string]interface{}{
        "username": user.Username,
        "email":    user.Email,
        "status":   user.Status,
    })
    
    // 记录成功日志
    s.log.WithFields(logrus.Fields{
        "user_id":  user.ID,
        "username": user.Username,
    }).Info("user created successfully")
    
    return user, nil
}

// GetUser 获取用户信息
func (s *UserService) GetUser(ctx context.Context, userID string) (*User, error) {
    // 记录请求日志
    s.log.WithFields(logrus.Fields{
        "user_id": userID,
        "client_ip": GetClientIP(ctx),
    }).Info("get user request received")
    
    // 先从缓存获取
    user, err := s.cache.GetUser(ctx, userID)
    if err == nil && user != nil {
        s.log.WithField("user_id", userID).Debug("user found in cache")
        return user, nil
    }
    
    // 缓存未命中，从数据库获取
    user, err = s.dao.GetUser(ctx, userID)
    if err != nil {
        if errors.Is(err, gorm.ErrRecordNotFound) {
            s.log.WithField("user_id", userID).Warn("user not found")
            return nil, NewNotFoundError("user")
        }
        
        s.log.WithError(err).Error("failed to get user from database")
        return nil, NewInternalError("failed to get user", err)
    }
    
    // 回填缓存
    if err := s.cache.SetUser(ctx, user); err != nil {
        s.log.WithError(err).Warn("failed to cache user")
    }
    
    // 记录成功日志
    s.log.WithField("user_id", userID).Debug("user retrieved successfully")
    
    return user, nil
}
```

#### B.2 完整的测试示例
```go
package user_test

import (
    "context"
    "testing"
    "time"
    
    "github.com/stretchr/testify/assert"
    "github.com/stretchr/testify/mock"
    
    "your-project/internal/app/user"
    "your-project/internal/pkg/errors"
)

// MockUserRepository 模拟用户仓库
type MockUserRepository struct {
    mock.Mock
}

func (m *MockUserRepository) GetUser(ctx context.Context, userID string) (*user.User, error) {
    args := m.Called(ctx, userID)
    return args.Get(0).(*user.User), args.Error(1)
}

func (m *MockUserRepository) CheckUserExists(ctx context.Context, username string) (bool, error) {
    args := m.Called(ctx, username)
    return args.Bool(0), args.Error(1)
}

func (m *MockUserRepository) CreateUser(ctx context.Context, tx interface{}, user *user.User) error {
    args := m.Called(ctx, tx, user)
    return args.Error(0)
}

func (m *MockUserRepository) InitializeUserPermissions(ctx context.Context, tx interface{}, userID string) error {
    args := m.Called(ctx, tx, userID)
    return args.Error(0)
}

func (m *MockUserRepository) Transaction(ctx context.Context, fn func(tx interface{}) error) error {
    args := m.Called(ctx, mock.AnythingOfType("func(interface {}) error"))
    return fn(nil) // 模拟事务
}

// MockUserCache 模拟用户缓存
type MockUserCache struct {
    mock.Mock
}

func (m *MockUserCache) GetUser(ctx context.Context, userID string) (*user.User, error) {
    args := m.Called(ctx, userID)
    return args.Get(0).(*user.User), args.Error(1)
}

func (m *MockUserCache) SetUser(ctx context.Context, user *user.User) error {
    args := m.Called(ctx, user)
    return args.Error(0)
}

// MockAuthProvider 模拟认证提供者
type MockAuthProvider struct {
    mock.Mock
}

func (m *MockAuthProvider) HashPassword(password string) (string, error) {
    args := m.Called(password)
    return args.String(0), args.Error(1)
}

// MockAuditLogger 模拟审计日志
type MockAuditLogger struct {
    mock.Mock
}

func (m *MockAuditLogger) LogUserAction(ctx context.Context, action string, userID string, details map[string]interface{}) {
    m.Called(ctx, action, userID, details)
}

// TestUserService_CreateUser_Success 测试创建用户成功场景
func TestUserService_CreateUser_Success(t *testing.T) {
    // 准备测试数据
    mockRepo := &MockUserRepository{}
    mockCache := &MockUserCache{}
    mockAuth := &MockAuthProvider{}
    mockAudit := &MockAuditLogger{}
    
    service := user.NewUserService(mockRepo, mockCache, mockAuth, mockAudit, nil)
    
    req := &user.CreateUserRequest{
        Username: "testuser",
        Email:    "test@example.com",
        Password: "TestPassword123!",
    }
    
    // 设置Mock期望
    mockRepo.On("CheckUserExists", mock.Anything, "testuser").Return(false, nil)
    mockAuth.On("HashPassword", "TestPassword123!").Return("hashed_password", nil)
    mockRepo.On("Transaction", mock.Anything, mock.AnythingOfType("func(interface {}) error")).Return(nil)
    mockRepo.On("CreateUser", mock.Anything, mock.Anything, mock.AnythingOfType("*user.User")).Return(nil)
    mockRepo.On("InitializeUserPermissions", mock.Anything, mock.Anything, mock.AnythingOfType("string")).Return(nil)
    mockCache.On("SetUser", mock.Anything, mock.AnythingOfType("*user.User")).Return(nil)
    mockAudit.On("LogUserAction", mock.Anything, "create_user", mock.Anything, mock.Anything).Return()
    
    // 执行测试
    result, err := service.CreateUser(context.Background(), req)
    
    // 验证结果
    assert.NoError(t, err)
    assert.NotNil(t, result)
    assert.Equal(t, "testuser", result.Username)
    assert.Equal(t, "test@example.com", result.Email)
    assert.Equal(t, "hashed_password", result.Password)
    
    // 验证Mock调用
    mockRepo.AssertExpectations(t)
    mockCache.AssertExpectations(t)
    mockAuth.AssertExpectations(t)
    mockAudit.AssertExpectations(t)
}

// TestUserService_CreateUser_DuplicateUsername 测试用户名重复场景
func TestUserService_CreateUser_DuplicateUsername(t *testing.T) {
    // 准备测试数据
    mockRepo := &MockUserRepository{}
    mockCache := &MockUserCache{}
    mockAuth := &MockAuthProvider{}
    mockAudit := &MockAuditLogger{}
    
    service := user.NewUserService(mockRepo, mockCache, mockAuth, mockAudit, nil)
    
    req := &user.CreateUserRequest{
        Username: "existinguser",
        Email:    "test@example.com",
        Password: "TestPassword123!",
    }
    
    // 设置Mock期望
    mockRepo.On("CheckUserExists", mock.Anything, "existinguser").Return(true, nil)
    
    // 执行测试
    result, err := service.CreateUser(context.Background(), req)
    
    // 验证结果
    assert.Error(t, err)
    assert.Nil(t, result)
    assert.IsType(t, &errors.AppError{}, err)
    assert.Equal(t, errors.ErrorTypeConflict, err.(*errors.AppError).Type)
    
    // 验证Mock调用
    mockRepo.AssertExpectations(t)
    mockCache.AssertNotCalled(t, "SetUser")
    mockAuth.AssertNotCalled(t, "HashPassword")
    mockAudit.AssertNotCalled(t, "LogUserAction")
}

// TestUserService_GetUser_CacheHit 测试从缓存获取用户
func TestUserService_GetUser_CacheHit(t *testing.T) {
    // 准备测试数据
    mockRepo := &MockUserRepository{}
    mockCache := &MockUserCache{}
    mockAuth := &MockAuthProvider{}
    mockAudit := &MockAuditLogger{}
    
    service := user.NewUserService(mockRepo, mockCache, mockAuth, mockAudit, nil)
    
    expectedUser := &user.User{
        ID:       "user123",
        Username: "testuser",
        Email:    "test@example.com",
    }
    
    // 设置Mock期望
    mockCache.On("GetUser", mock.Anything, "user123").Return(expectedUser, nil)
    
    // 执行测试
    result, err := service.GetUser(context.Background(), "user123")
    
    // 验证结果
    assert.NoError(t, err)
    assert.NotNil(t, result)
    assert.Equal(t, expectedUser, result)
    
    // 验证Mock调用
    mockCache.AssertExpectations(t)
    mockRepo.AssertNotCalled(t, "GetUser")
}

// TestUserService_GetUser_CacheMiss 测试从数据库获取用户
func TestUserService_GetUser_CacheMiss(t *testing.T) {
    // 准备测试数据
    mockRepo := &MockUserRepository{}
    mockCache := &MockUserCache{}
    mockAuth := &MockAuthProvider{}
    mockAudit := &MockAuditLogger{}
    
    service := user.NewUserService(mockRepo, mockCache, mockAuth, mockAudit, nil)
    
    expectedUser := &user.User{
        ID:       "user123",
        Username: "testuser",
        Email:    "test@example.com",
    }
    
    // 设置Mock期望
    mockCache.On("GetUser", mock.Anything, "user123").Return(nil, nil) // 缓存未命中
    mockRepo.On("GetUser", mock.Anything, "user123").Return(expectedUser, nil)
    mockCache.On("SetUser", mock.Anything, expectedUser).Return(nil)
    
    // 执行测试
    result, err := service.GetService.GetUser(context.Background(), "user123")
    
    // 验证结果
    assert.NoError(t, err)
    assert.NotNil(t, result)
    assert.Equal(t, expectedUser, result)
    
    // 验证Mock调用
    mockCache.AssertExpectations(t)
    mockRepo.AssertExpectations(t)
}
```

### C. 常见错误和解决方案

#### C.1 常见编码错误
```markdown
#### 1. 违反分层架构原则
**错误**: 在Handler层直接操作数据库
```go
func (h *UserHandler) CreateUser(user *User) error {
    return h.db.Create(user).Error // 错误：Handler层直接操作数据库
}
```

**解决方案**: 将数据访问逻辑移到DAO层
```go
func (h *UserHandler) CreateUser(ctx context.Context, req *CreateUserRequest) (*CreateUserResponse, error) {
    return h.logic.CreateUser(ctx, req)
}
```

#### 2. 错误处理不当
**错误**: 直接返回原始错误
```go
func (l *UserLogic) CreateUser(user *User) (*User, error) {
    return l.dao.CreateUser(user) // 错误：直接返回原始错误
}
```

**解决方案**: 包装错误并提供上下文
```go
func (l *UserLogic) CreateUser(user *User) (*User, error) {
    result, err := l.dao.CreateUser(user)
    if err != nil {
        return nil, fmt.Errorf("failed to create user: %w", err)
    }
    return result, nil
}
```

#### 3. 缓存使用不当
**错误**: 缓存和数据库不一致
```go
func (l *UserLogic) UpdateUser(user *User) error {
    if err := l.dao.UpdateUser(user); err != nil {
        return err
    }
    // 错误：忘记更新缓存
    return nil
}
```

**解决方案**: 保持缓存和数据库的一致性
```go
func (l *UserLogic) UpdateUser(user *User) error {
    if err := l.dao.UpdateUser(user); err != nil {
        return err
    }
    if err := l.cache.SetUser(user); err != nil {
        log.Printf("failed to update cache: %v", err)
    }
    return nil
}
```

#### 4. 事务处理不当
**错误**: 分散的事务处理
```go
func (l *OrderLogic) CreateOrder(order *Order, items []*OrderItem) error {
    if err := l.dao.CreateOrder(order); err != nil {
        return err
    }
    // 错误：没有事务保障
    for _, item := range items {
        if err := l.dao.CreateOrderItem(item); err != nil {
            return err
        }
    }
    return nil
}
```

**解决方案**: 使用事务保证数据一致性
```go
func (l *OrderLogic) CreateOrder(order *Order, items []*OrderItem) error {
    return l.dao.Transaction(func(tx *gorm.DB) error {
        if err := l.dao.CreateOrder(tx, order); err != nil {
            return err
        }
        for _, item := range items {
            if err := l.dao.CreateOrderItem(tx, item); err != nil {
                return err
            }
        }
        return nil
    })
}
```
```

#### C.2 性能优化建议
```markdown
#### 1. 数据库查询优化
- 使用索引优化查询性能
- 避免N+1查询问题
- 使用分页查询减少内存使用
- 使用连接查询替代多次查询

#### 2. 缓存优化
- 使用多级缓存提高性能
- 设置合理的缓存过期时间
- 使用缓存预热减少冷启动时间
- 监控缓存命中率

#### 3. 并发处理优化
- 使用协程池控制并发度
- 使用context控制超时
- 使用sync.Pool减少对象分配
- 使用原子操作避免锁竞争

#### 4. 内存优化
- 使用对象池减少GC压力
- 避免内存泄漏
- 使用缓冲区减少内存分配
- 使用sync.Map替代map+mutex
```

#### C.3 安全最佳实践
```markdown
#### 1. 输入验证
- 对所有用户输入进行验证
- 使用白名单验证而非黑名单
- 验证输入长度和格式
- 验证输入范围和类型

#### 2. 输出编码
- 对HTML输出进行编码
- 对JSON输出进行编码
- 对SQL查询使用参数化
- 对URL参数进行编码

#### 3. 认证和授权
- 使用强密码策略
- 使用HTTPS传输敏感数据
- 使用JWT进行身份验证
- 实现细粒度的权限控制

#### 4. 日志和监控
- 记录关键操作日志
- 不记录敏感信息
- 监控异常行为
- 实现实时告警