# 代码仓库分析系统 - 完整工作流程文档

## 系统概览

ZTP AI Native Platform 是一个基于 **Next.js 15.4.6 + React 19 + TypeScript** 的 AI 代码仓库分析系统，能够自动分析 GitHub 代码仓库并生成架构文档、代码结构说明等知识库内容。

### 技术栈
- **前端**: Next.js 15.4.6, React 19, TypeScript, Tailwind CSS
- **后端**: Next.js API Routes, Prisma ORM
- **数据库**: PostgreSQL (设计中，当前使用内存存储)
- **AI服务**: Anthropic Claude (集成准备中)

## 工程结构

```
src/app/
├── analysis/new/page.tsx         # 新建分析页面
├── api/analysis/route.ts         # 分析任务 API
├── api/analysis/[id]/route.ts    # 单个分析任务 API  
├── api/documents/route.ts        # 文档管理 API
├── api/documents/[id]/route.ts   # 单个文档 API
├── dashboard/page.tsx            # 管理面板
└── docs/[id]/page.tsx           # 文档查看页面
```

## 完整分析流程

### 1. 用户发起分析 (`/analysis/new`)

#### 1.1 页面组件 (`src/app/analysis/new/page.tsx`)

用户在新建分析页面填写：
- **项目名称**: 用于标识分析任务
- **GitHub仓库地址**: 必须是有效的 `https://github.com/username/repository` 格式
- **分支名称**: 默认为 `main`
- **项目描述**: 可选的项目说明
- **分析类型**: 可多选的分析选项

**可选择的分析类型**:
```typescript
const analysisTypes = [
  { id: 'architecture', name: '架构分析', estimatedTime: '10-15分钟' },
  { id: 'code-structure', name: '代码结构分析', estimatedTime: '8-12分钟' },
  { id: 'module-features', name: '模块特性分析', estimatedTime: '12-18分钟' },
  { id: 'api-docs', name: 'API文档生成', estimatedTime: '5-10分钟' },
  { id: 'requirements', name: '需求分析', estimatedTime: '15-20分钟' }
]
```

#### 1.2 表单验证逻辑

```typescript
// GitHub URL 验证
const validateGitHubUrl = (url: string) => {
  const githubUrlPattern = /^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/
  return githubUrlPattern.test(url)
}

// 表单验证流程
const newErrors = {}
if (!formData.name.trim()) {
  newErrors.name = '项目名称不能为空'
}
if (!validateGitHubUrl(formData.repoUrl)) {
  newErrors.repoUrl = '请输入有效的GitHub仓库地址'  
}
if (formData.selectedAnalysis.length === 0) {
  newErrors.analysis = '请至少选择一种分析类型'
}
```

### 2. 前端API调用 (`handleSubmit`)

#### 2.1 提交流程
```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()
  console.log('表单提交开始', formData)  // 调试日志
  
  // 验证通过后发送API请求
  console.log('开始API调用')
  setIsSubmitting(true)
  
  const response = await fetch('/api/analysis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData)
  })
  
  console.log('API响应状态:', response.status)
  
  if (response.ok) {
    const result = await response.json()
    console.log('API调用成功:', result)
    router.push('/dashboard')  // 跳转到管理面板
  } else {
    // 错误处理
    const error = await response.json()
    setErrors({ submit: error.error?.message || '创建分析任务失败' })
  }
}
```

### 3. 后端API处理 (`/api/analysis`)

#### 3.1 接收和验证请求 (`src/app/api/analysis/route.ts`)

```typescript
export async function POST(request: NextRequest) {
  const body = await request.json()
  
  // 服务端验证
  if (!body.name?.trim()) {
    return NextResponse.json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: '项目名称不能为空' }
    }, { status: 400 })
  }
  
  if (!validateGitHubUrl(body.repoUrl)) {
    return NextResponse.json({
      success: false, 
      error: { code: 'VALIDATION_ERROR', message: '请输入有效的GitHub仓库地址' }
    }, { status: 400 })
  }
}
```

#### 3.2 重复检查
```typescript
// 检查是否已存在相同仓库的分析
const existingAnalysis = [...analysisQueue, ...analysisHistory].find(
  item => item.repoUrl === body.repoUrl && item.branch === (body.branch || 'main')
)

if (existingAnalysis) {
  return NextResponse.json({
    success: false,
    error: { 
      code: 'DUPLICATE_ANALYSIS', 
      message: '该仓库已存在分析任务',
      existingId: existingAnalysis.id
    }
  }, { status: 409 })
}
```

#### 3.3 创建分析任务
```typescript
const analysisData = {
  id: generateId(),                        // 时间戳+随机字符串
  name: body.name.trim(),
  description: body.description?.trim() || '',
  repoUrl: body.repoUrl.trim(),
  branch: body.branch?.trim() || 'main',
  selectedAnalysis: body.selectedAnalysis, // 选择的分析类型数组
  analysisStatus: 'IN_PROGRESS',           // 状态: PENDING|IN_PROGRESS|COMPLETED|FAILED
  progress: 0,                             // 进度百分比
  createdAt: new Date().toISOString(),
  startedAt: new Date().toISOString(),
  lastUpdated: new Date().toISOString()
}

// 添加到内存队列
analysisQueue.push(analysisData)
```

### 4. 分析处理引擎 (`processAnalysis`)

#### 4.1 当前实现（简化版）
```typescript
async function processAnalysis(analysisData: any) {
  console.log(`开始分析任务: ${analysisData.name}`)
  
  // TODO: 集成真实的代码分析逻辑
  // 1. 克隆/下载GitHub仓库
  // 2. 分析代码结构
  // 3. 生成架构图
  // 4. 提取API接口
  // 5. 生成文档内容
  
  return analysisData
}
```

#### 4.2 完整分析流程设计

**第一阶段: 代码获取**
```typescript
// 1. 克隆GitHub仓库
const cloneRepo = async (repoUrl: string, branch: string) => {
  // git clone -b ${branch} ${repoUrl} ${localPath}
}

// 2. 扫描文件结构
const scanFiles = async (localPath: string) => {
  // 递归扫描所有代码文件
  // 排除 node_modules, .git 等目录
}
```

**第二阶段: 代码分析**
```typescript
// 架构分析
const analyzeArchitecture = async (files: ProjectFile[]) => {
  // 分析项目架构模式
  // 识别框架和技术栈
  // 生成系统架构图
}

// 代码结构分析  
const analyzeCodeStructure = async (files: ProjectFile[]) => {
  // 解析AST (抽象语法树)
  // 提取函数、类、接口定义
  // 分析模块依赖关系
}

// API文档生成
const generateApiDocs = async (files: ProjectFile[]) => {
  // 扫描API路由文件
  // 提取接口定义和参数
  // 生成OpenAPI/Swagger文档
}
```

**第三阶段: 文档生成**
```typescript
const generateDocuments = async (analysisResults: AnalysisResult[]) => {
  const documents = []
  
  for (const result of analysisResults) {
    const doc = {
      id: generateId(),
      title: `${projectName} ${result.analysisType}`,
      category: getDocumentCategory(result.analysisType),
      content: generateMarkdownContent(result),
      tags: extractTags(result),
      readTime: calculateReadTime(result.content),
      createdAt: new Date().toISOString()
    }
    documents.push(doc)
  }
  
  return documents
}
```

### 5. 数据存储架构

#### 5.1 当前状态 (内存存储)
```typescript
// src/app/api/analysis/route.ts
let analysisQueue = []      // 进行中的分析任务
let analysisHistory = []    // 已完成的分析历史

// src/app/api/documents/route.ts  
const documents = []        // 生成的文档列表
```

#### 5.2 设计的数据库结构 (Prisma Schema)

**项目表 (Project)**
```sql
CREATE TABLE Project (
    id              VARCHAR PRIMARY KEY,
    name            VARCHAR NOT NULL,
    repoUrl         VARCHAR NOT NULL,
    branch          VARCHAR DEFAULT 'main',
    analysisStatus  VARCHAR DEFAULT 'PENDING',
    analysisProgress FLOAT DEFAULT 0,
    lastAnalyzedAt  TIMESTAMP,
    createdAt       TIMESTAMP DEFAULT NOW(),
    updatedAt       TIMESTAMP DEFAULT NOW()
);
```

**分析结果表 (AnalysisResult)**
```sql
CREATE TABLE AnalysisResult (
    id              VARCHAR PRIMARY KEY,
    projectId       VARCHAR REFERENCES Project(id),
    analysisType    VARCHAR NOT NULL,
    status          VARCHAR DEFAULT 'PENDING',
    resultData      JSON,           -- 详细分析结果
    summary         TEXT,           -- 结果摘要  
    insights        TEXT[],         -- 分析洞察
    recommendations TEXT[],         -- 推荐建议
    processingTime  INTEGER,        -- 处理耗时(ms)
    completedAt     TIMESTAMP,
    createdAt       TIMESTAMP DEFAULT NOW()
);
```

**项目文件表 (ProjectFile)**
```sql
CREATE TABLE ProjectFile (
    id              VARCHAR PRIMARY KEY,
    projectId       VARCHAR REFERENCES Project(id),
    filePath        VARCHAR NOT NULL,
    language        VARCHAR,
    functions       JSON[],         -- 函数定义列表
    classes         JSON[],         -- 类定义列表  
    imports         JSON[],         -- 导入依赖
    exports         JSON[],         -- 导出内容
    summary         TEXT,           -- 文件摘要
    keywords        VARCHAR[],      -- 关键词
    complexityScore FLOAT,          -- 复杂度评分
    createdAt       TIMESTAMP DEFAULT NOW()
);
```

### 6. API响应和状态管理

#### 6.1 成功响应格式
```typescript
// POST /api/analysis 创建成功
{
  "success": true,
  "data": {
    "id": "abc123def456",
    "name": "E-commerce Platform",
    "status": "IN_PROGRESS", 
    "estimatedTime": "24-45分钟"
  },
  "message": "分析任务已创建，正在开始分析..."
}

// GET /api/analysis 获取任务列表
{
  "success": true,
  "data": {
    "analyses": [...],
    "pagination": {
      "page": 1,
      "limit": 10, 
      "total": 25,
      "pages": 3
    },
    "stats": {
      "total": 25,
      "completed": 18,
      "inProgress": 3,
      "failed": 4,
      "totalDocuments": 156
    }
  }
}
```

#### 6.2 分析状态转换
```
PENDING → IN_PROGRESS → COMPLETED
   ↓           ↓           ↓
CANCELLED   FAILED    → [生成文档]
```

#### 6.3 进度更新机制
```typescript
// 模拟进度更新
const updateProgress = async (analysisId: string, progress: number) => {
  const analysis = findAnalysisById(analysisId)
  if (analysis) {
    analysis.progress = progress
    analysis.lastUpdated = new Date().toISOString()
  }
}

// 进度阶段
// 10% - 仓库克隆完成
// 30% - 文件扫描完成  
// 50% - 代码结构分析完成
// 70% - 架构分析完成
// 90% - 文档生成完成
// 100% - 全部完成
```

### 7. 错误处理和异常情况

#### 7.1 常见错误类型
```typescript
enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',           // 参数验证失败
  DUPLICATE_ANALYSIS = 'DUPLICATE_ANALYSIS',       // 重复分析
  REPO_ACCESS_ERROR = 'REPO_ACCESS_ERROR',         // 仓库访问失败
  ANALYSIS_TIMEOUT = 'ANALYSIS_TIMEOUT',           // 分析超时
  INTERNAL_ERROR = 'INTERNAL_ERROR'                // 内部错误
}
```

#### 7.2 错误响应格式
```typescript
{
  "success": false,
  "error": {
    "code": "REPO_ACCESS_ERROR",
    "message": "无法访问指定的GitHub仓库",
    "details": {
      "repoUrl": "https://github.com/user/private-repo",
      "statusCode": 404
    }
  }
}
```

### 8. 前端状态管理和用户体验

#### 8.1 加载状态管理
```typescript
const [isSubmitting, setIsSubmitting] = useState(false)

// 提交时显示加载动画
{isSubmitting ? (
  <>
    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
    <span>创建中...</span>
  </>
) : (
  <>
    <Zap className="w-4 h-4" />
    <span>开始分析</span>
  </>
)}
```

#### 8.2 错误提示展示
```typescript
{errors.submit && (
  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
    <div className="flex items-center space-x-2">
      <AlertCircle className="w-5 h-5 text-red-600" />
      <p className="text-sm text-red-600">{errors.submit}</p>
    </div>
  </div>
)}
```

### 9. 页面路由和导航流程

```
用户访问 /analysis/new
     ↓
填写表单并提交
     ↓  
API调用成功后
     ↓
router.push('/dashboard')
     ↓
在 Dashboard 查看分析进度
     ↓
分析完成后查看生成的文档
     ↓
/docs/[id] 查看具体文档内容
```

### 10. 调试和监控

#### 10.1 关键调试日志
```typescript
// 前端调试点
console.log('表单提交开始', formData)
console.log('开始API调用')  
console.log('API响应状态:', response.status)
console.log('API调用成功:', result)

// 后端调试点
console.log(`开始分析任务: ${analysisData.name}`)
console.log('验证错误:', newErrors)
console.error('分析过程出错:', error)
```

#### 10.2 性能监控指标
```typescript
const performanceMetrics = {
  processingTime: Date.now() - startTime,    // 总处理时间
  fileCount: analyzedFiles.length,          // 处理文件数量
  errorCount: errors.length,                // 错误数量
  memoryUsage: process.memoryUsage(),       // 内存使用情况
  documentCount: generatedDocs.length       // 生成文档数量
}
```

## 下一步开发计划

### 短期目标
1. **实现真实的代码分析引擎** - 集成AST解析和代码分析库
2. **连接数据库存储** - 从内存存储迁移到PostgreSQL
3. **集成AI服务** - 连接Claude API进行智能分析
4. **完善文档生成** - 实现Markdown文档自动生成

### 长期目标  
1. **实时进度更新** - WebSocket或SSE实现实时进度推送
2. **多语言支持** - 支持更多编程语言的深度分析
3. **可视化图表** - 生成架构图、依赖关系图等
4. **团队协作功能** - 多用户、权限管理、分享功能

## 调试建议

1. **开启浏览器开发者工具** - 查看Console中的详细调试日志
2. **使用Network面板** - 监控API请求响应
3. **检查内存存储状态** - 通过API端点查看 `analysisQueue` 和 `analysisHistory`
4. **数据库连接测试** - 验证Prisma连接配置
5. **AI服务集成测试** - 测试外部API调用

---

*文档版本: v1.0*  
*最后更新: 2025-01-21*  
*系统状态: 开发中 (Mock数据已清理，准备真实集成)*