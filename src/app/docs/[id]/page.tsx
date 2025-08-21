'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { 
  ArrowLeft,
  Calendar,
  Eye,
  Tag,
  Clock,
  Book
} from 'lucide-react'

// 模拟文档数据 - 后续从API获取
const mockDocuments = {
  '1': {
    id: '1',
    title: 'E-commerce Platform 架构分析',
    category: '架构分析',
    description: '大型电商平台的系统架构深度解析',
    lastUpdated: '2024-01-20',
    views: 156,
    readTime: '15分钟',
    author: 'Claude AI',
    content: `# E-commerce Platform 架构分析

## 概述
本文档分析了一个大型电商平台的系统架构，包括前端、后端、数据库设计和基础设施。

## 系统架构图
\`\`\`
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   前端应用   │ -> │   API网关   │ -> │  微服务集群  │
└─────────────┘    └─────────────┘    └─────────────┘
                                             |
                                     ┌─────────────┐
                                     │   数据库    │
                                     └─────────────┘
\`\`\`

## 核心组件

### 1. 前端架构
- **框架**: React 18 + Next.js 14
- **状态管理**: Redux Toolkit
- **路由**: Next.js App Router
- **样式**: Tailwind CSS

\`\`\`javascript
// 示例：商品列表组件
const ProductList = ({ products }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {products.map(product => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
\`\`\`

### 2. 后端服务
- **用户服务**: 处理用户注册、登录、个人信息管理
- **商品服务**: 管理商品信息、库存、分类
- **订单服务**: 处理订单创建、支付、配送
- **推荐服务**: 基于用户行为的商品推荐

### 3. 数据库设计
使用分库分表策略优化性能：

\`\`\`sql
-- 用户表
CREATE TABLE users (
  id BIGINT PRIMARY KEY,
  username VARCHAR(50) UNIQUE,
  email VARCHAR(100),
  created_at TIMESTAMP
);

-- 商品表
CREATE TABLE products (
  id BIGINT PRIMARY KEY,
  name VARCHAR(200),
  price DECIMAL(10,2),
  category_id INT,
  created_at TIMESTAMP
);
\`\`\`

## 性能优化

### 缓存策略
1. **Redis**: 热点数据缓存
2. **CDN**: 静态资源分发
3. **数据库查询缓存**: 减少数据库压力

### 监控指标
- 响应时间 < 200ms
- 可用性 > 99.9%
- 并发用户数 > 10万

## 总结
该电商平台采用微服务架构，通过合理的技术选型和架构设计，实现了高性能、高可用的系统。

## 推荐阅读
- [微服务架构最佳实践](/docs/2)
- [Redis缓存优化策略](/docs/3)
`
  },
  '2': {
    id: '2',
    title: 'React 组件设计模式',
    category: '技术文档',
    description: '前端组件设计的最佳实践和常用模式',
    lastUpdated: '2024-01-18',
    views: 89,
    readTime: '12分钟',
    author: 'Claude AI',
    content: `# React 组件设计模式

## 组件设计原则

### 1. 单一职责原则
每个组件应该只负责一个明确的功能。

\`\`\`jsx
// 好的例子：职责单一
const UserAvatar = ({ user, size = 'medium' }) => {
  return (
    <img 
      src={user.avatar} 
      alt={user.name}
      className={\`avatar avatar-\${size}\`}
    />
  )
}

const UserProfile = ({ user }) => {
  return (
    <div className="user-profile">
      <UserAvatar user={user} size="large" />
      <h2>{user.name}</h2>
      <p>{user.bio}</p>
    </div>
  )
}
\`\`\`

### 2. 组合优于继承
使用组合模式创建灵活的组件。

\`\`\`jsx
const Card = ({ children, className = '' }) => {
  return (
    <div className={\`card \${className}\`}>
      {children}
    </div>
  )
}

const CardHeader = ({ children }) => (
  <div className="card-header">{children}</div>
)

const CardBody = ({ children }) => (
  <div className="card-body">{children}</div>
)

// 使用
<Card>
  <CardHeader>
    <h3>标题</h3>
  </CardHeader>
  <CardBody>
    <p>内容</p>
  </CardBody>
</Card>
\`\`\`

## 常用设计模式

### Render Props 模式
\`\`\`jsx
const DataFetcher = ({ url, render }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(url)
      .then(res => res.json())
      .then(data => {
        setData(data)
        setLoading(false)
      })
  }, [url])

  return render({ data, loading })
}

// 使用
<DataFetcher 
  url="/api/users" 
  render={({ data, loading }) => (
    loading ? <Spinner /> : <UserList users={data} />
  )}
/>
\`\`\`

### HOC 模式
\`\`\`jsx
const withLoading = (WrappedComponent) => {
  return ({ isLoading, ...props }) => {
    if (isLoading) {
      return <div className="loading">加载中...</div>
    }
    return <WrappedComponent {...props} />
  }
}

const UserList = withLoading(({ users }) => (
  <ul>
    {users.map(user => (
      <li key={user.id}>{user.name}</li>
    ))}
  </ul>
))
\`\`\`

## 最佳实践

1. **Props 类型定义**: 使用 TypeScript 或 PropTypes
2. **默认值**: 为 props 提供合理的默认值
3. **条件渲染**: 使用逻辑运算符简化条件渲染
4. **事件处理**: 避免在 render 中创建函数
5. **性能优化**: 合理使用 memo、useCallback、useMemo

## 总结
良好的组件设计是React应用成功的关键，遵循这些模式和原则可以创建可维护、可复用的组件库。`
  },
  '3': {
    id: '3', 
    title: 'API 设计规范',
    category: '开发规范',
    description: 'RESTful API设计标准和实施指南',
    lastUpdated: '2024-01-15',
    views: 234,
    readTime: '18分钟',
    author: 'Claude AI',
    content: `# API 设计规范

## RESTful API 设计原则

### 1. 资源导向设计
API应该围绕资源（名词）而不是动作（动词）来设计。

\`\`\`
GET    /api/users          # 获取用户列表
GET    /api/users/123      # 获取特定用户
POST   /api/users          # 创建新用户
PUT    /api/users/123      # 更新用户
DELETE /api/users/123      # 删除用户
\`\`\`

### 2. HTTP 状态码
正确使用HTTP状态码来表示API响应状态：

- **200 OK**: 请求成功
- **201 Created**: 资源创建成功
- **400 Bad Request**: 请求参数错误
- **401 Unauthorized**: 未授权
- **403 Forbidden**: 禁止访问
- **404 Not Found**: 资源不存在
- **500 Internal Server Error**: 服务器内部错误

## 统一响应格式

### 成功响应
\`\`\`json
{
  "success": true,
  "data": {
    "id": 123,
    "name": "张三",
    "email": "zhangsan@example.com"
  },
  "message": "操作成功"
}
\`\`\`

### 错误响应
\`\`\`json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "参数验证失败",
    "details": [
      {
        "field": "email",
        "message": "邮箱格式不正确"
      }
    ]
  }
}
\`\`\`

## 分页规范

### 请求参数
\`\`\`
GET /api/users?page=1&limit=20&sort=created_at&order=desc
\`\`\`

### 响应格式
\`\`\`json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "pages": 5
    }
  }
}
\`\`\`

## 版本控制
推荐使用URL路径进行版本控制：

\`\`\`
/api/v1/users
/api/v2/users
\`\`\`

## 认证与授权

### JWT Token
\`\`\`javascript
// 请求头
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

// JWT Payload
{
  "user_id": 123,
  "role": "admin",
  "exp": 1640995200
}
\`\`\`

## 接口文档示例

### 用户管理API

#### 获取用户列表
- **URL**: \`GET /api/v1/users\`
- **参数**:
  - \`page\` (number): 页码，默认1
  - \`limit\` (number): 每页数量，默认20
  - \`search\` (string): 搜索关键词
- **响应**: 用户列表和分页信息

#### 创建用户
- **URL**: \`POST /api/v1/users\`
- **请求体**:
  \`\`\`json
  {
    "name": "张三",
    "email": "zhangsan@example.com",
    "password": "password123"
  }
  \`\`\`
- **响应**: 创建的用户信息

## 最佳实践

1. **一致性**: 保持命名和结构的一致性
2. **文档化**: 提供详细的API文档
3. **错误处理**: 提供有意义的错误信息
4. **安全性**: 实施适当的认证和授权
5. **性能**: 考虑缓存、限流等性能优化
6. **监控**: 记录日志和监控指标

## 总结
遵循这些API设计规范可以创建易于使用、维护和扩展的Web API。`
  }
}

export default function DocumentDetail() {
  const params = useParams()
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const docId = params.id as string
    // 模拟API调用
    setTimeout(() => {
      const document = mockDocuments[docId]
      if (document) {
        setDoc(document)
        // 模拟增加浏览量
        document.views += 1
      }
      setLoading(false)
    }, 100)
  }, [params.id])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse">
          <div className="w-12 h-12 bg-blue-100 rounded-lg mb-4"></div>
          <div className="text-gray-500">加载中...</div>
        </div>
      </div>
    )
  }

  if (!doc) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Book className="w-8 h-8 text-gray-400" />
          </div>
          <h2 className="text-xl font-medium text-gray-900 mb-2">文档不存在</h2>
          <p className="text-gray-600 mb-4">您访问的文档可能已被删除或移动。</p>
          <Link 
            href="/"
            className="inline-flex items-center space-x-2 text-blue-600 hover:text-blue-700"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回文档列表</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Document Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link 
            href="/"
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回文档列表</span>
          </Link>
        </div>
        
        <article className="bg-white rounded-lg shadow-sm border overflow-hidden">
          {/* Document Header */}
          <div className="px-8 py-6 border-b bg-gray-50">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-3">
                  <span className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-full">
                    {doc.category}
                  </span>
                  <div className="flex items-center text-sm text-gray-500 space-x-4">
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>{doc.lastUpdated}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Eye className="w-4 h-4" />
                      <span>{doc.views} 次查看</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Clock className="w-4 h-4" />
                      <span>{doc.readTime}</span>
                    </div>
                  </div>
                </div>
                
                <h1 className="text-3xl font-bold text-gray-900 mb-3">
                  {doc.title}
                </h1>
                
                <p className="text-lg text-gray-600 mb-4">
                  {doc.description}
                </p>
                
                <div className="flex items-center text-sm text-gray-500">
                  <span>由 {doc.author} 分析生成</span>
                </div>
              </div>
            </div>
          </div>

          {/* Document Body */}
          <div className="px-8 py-6">
            <div className="prose prose-gray max-w-none">
              <ReactMarkdown
                components={{
                  h1: ({ children }) => (
                    <h1 className="text-2xl font-bold text-gray-900 mt-8 mb-4 first:mt-0">
                      {children}
                    </h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="text-xl font-semibold text-gray-900 mt-6 mb-3">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-lg font-medium text-gray-900 mt-4 mb-2">
                      {children}
                    </h3>
                  ),
                  p: ({ children }) => (
                    <p className="text-gray-700 leading-relaxed mb-4">
                      {children}
                    </p>
                  ),
                  code: ({ inline, className, children }) => {
                    const match = /language-(\w+)/.exec(className || '')
                    const language = match ? match[1] : ''
                    
                    return inline ? (
                      <code className="px-1 py-0.5 bg-gray-100 text-gray-800 rounded text-sm">
                        {children}
                      </code>
                    ) : (
                      <SyntaxHighlighter
                        style={tomorrow}
                        language={language}
                        PreTag="div"
                        className="rounded-lg !mt-4 !mb-4"
                      >
                        {String(children).replace(/\n$/, '')}
                      </SyntaxHighlighter>
                    )
                  },
                  ul: ({ children }) => (
                    <ul className="list-disc pl-6 mb-4 space-y-1">
                      {children}
                    </ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="list-decimal pl-6 mb-4 space-y-1">
                      {children}
                    </ol>
                  ),
                  li: ({ children }) => (
                    <li className="text-gray-700">
                      {children}
                    </li>
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-blue-200 pl-4 py-2 bg-blue-50 text-gray-700 italic mb-4">
                      {children}
                    </blockquote>
                  )
                }}
              >
                {doc.content}
              </ReactMarkdown>
            </div>
          </div>
        </article>
      </div>
    </div>
  )
}