'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { 
  ArrowLeft,
  GitBranch,
  Star,
  Clock,
  FileText,
  Layers,
  Settings,
  Book,
  ExternalLink,
  ChevronRight,
  Search,
  Filter
} from 'lucide-react'

// 模拟仓库详细数据
const mockRepositoryData = {
  'ecommerce-platform': {
    id: 'ecommerce-platform',
    name: 'E-commerce Platform',
    description: '大型电商平台系统，包含用户管理、商品管理、订单处理、支付系统等完整业务模块',
    url: 'https://github.com/company/ecommerce-platform',
    language: 'TypeScript',
    lastAnalyzed: '2024-01-20',
    stars: 156,
    status: 'completed',
    statistics: {
      totalFiles: 245,
      totalLines: 45678,
      modules: 12,
      dependencies: 38
    },
    documents: [
      {
        id: 'arch-overview',
        title: '系统架构总览',
        type: '架构分析',
        description: '整体系统架构设计，微服务拆分策略，数据流设计',
        lastUpdated: '2024-01-20',
        size: '12KB',
        readTime: '15分钟'
      },
      {
        id: 'auth-service',
        title: '用户认证服务架构',
        type: '架构分析',
        description: 'JWT认证、权限管理、会话管理的详细设计',
        lastUpdated: '2024-01-20',
        size: '8KB',
        readTime: '10分钟'
      },
      {
        id: 'payment-module',
        title: '支付模块设计',
        type: '架构分析',
        description: '支付网关集成、订单状态管理、退款处理流程',
        lastUpdated: '2024-01-19',
        size: '15KB',
        readTime: '18分钟'
      },
      {
        id: 'frontend-structure',
        title: '前端代码结构分析',
        type: '代码结构',
        description: 'React组件层次、状态管理、路由设计分析',
        lastUpdated: '2024-01-19',
        size: '10KB',
        readTime: '12分钟'
      },
      {
        id: 'backend-services',
        title: '后端服务模块划分',
        type: '代码结构',
        description: '微服务模块拆分、API接口设计、数据库设计',
        lastUpdated: '2024-01-19',
        size: '18KB',
        readTime: '22分钟'
      },
      {
        id: 'database-schema',
        title: '数据库设计文档',
        type: '代码结构',
        description: '数据表结构、索引设计、关系设计详细说明',
        lastUpdated: '2024-01-18',
        size: '14KB',
        readTime: '16分钟'
      },
      {
        id: 'api-endpoints',
        title: 'API接口文档',
        type: 'API文档',
        description: 'RESTful API接口规范、请求响应格式、错误码定义',
        lastUpdated: '2024-01-18',
        size: '25KB',
        readTime: '30分钟'
      },
      {
        id: 'websocket-api',
        title: 'WebSocket接口文档',
        type: 'API文档',
        description: '实时通信接口、消息格式、连接管理',
        lastUpdated: '2024-01-17',
        size: '8KB',
        readTime: '10分钟'
      },
      {
        id: 'cart-feature',
        title: '购物车功能特性',
        type: '模块特性',
        description: '购物车添加、修改、同步、持久化功能分析',
        lastUpdated: '2024-01-17',
        size: '6KB',
        readTime: '8分钟'
      },
      {
        id: 'search-feature',
        title: '商品搜索功能',
        type: '模块特性',
        description: '全文搜索、筛选排序、搜索推荐功能实现',
        lastUpdated: '2024-01-16',
        size: '9KB',
        readTime: '11分钟'
      },
      {
        id: 'business-requirements',
        title: '业务需求分析',
        type: '需求分析',
        description: '电商平台核心业务流程、用户故事、功能需求清单',
        lastUpdated: '2024-01-15',
        size: '20KB',
        readTime: '25分钟'
      }
    ]
  }
}

const documentTypes = ['全部', '架构分析', '代码结构', '模块特性', 'API文档', '需求分析']

export default function RepositoryDetail() {
  const params = useParams()
  const [repository, setRepository] = useState(null)
  const [filteredDocs, setFilteredDocs] = useState([])
  const [selectedType, setSelectedType] = useState('全部')
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const repoId = params.id as string
    
    // 模拟API调用
    setTimeout(() => {
      const repoData = mockRepositoryData[repoId]
      if (repoData) {
        setRepository(repoData)
        setFilteredDocs(repoData.documents)
      }
      setLoading(false)
    }, 100)
  }, [params.id])

  useEffect(() => {
    if (!repository) return

    let filtered = repository.documents

    // 按类型过滤
    if (selectedType !== '全部') {
      filtered = filtered.filter(doc => doc.type === selectedType)
    }

    // 按搜索词过滤
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter(doc => 
        doc.title.toLowerCase().includes(searchLower) ||
        doc.description.toLowerCase().includes(searchLower)
      )
    }

    setFilteredDocs(filtered)
  }, [repository, selectedType, searchTerm])

  const getTypeIcon = (type: string) => {
    switch (type) {
      case '架构分析':
        return <Layers className="w-4 h-4 text-purple-600" />
      case '代码结构':
        return <FileText className="w-4 h-4 text-blue-600" />
      case '模块特性':
        return <Settings className="w-4 h-4 text-green-600" />
      case 'API文档':
        return <Book className="w-4 h-4 text-orange-600" />
      case '需求分析':
        return <Search className="w-4 h-4 text-red-600" />
      default:
        return <FileText className="w-4 h-4 text-gray-600" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case '架构分析':
        return 'bg-purple-100 text-purple-800'
      case '代码结构':
        return 'bg-blue-100 text-blue-800'
      case '模块特性':
        return 'bg-green-100 text-green-800'
      case 'API文档':
        return 'bg-orange-100 text-orange-800'
      case '需求分析':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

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

  if (!repository) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <GitBranch className="w-8 h-8 text-gray-400" />
          </div>
          <h2 className="text-xl font-medium text-gray-900 mb-2">仓库不存在</h2>
          <p className="text-gray-600 mb-4">您访问的代码仓库可能不存在或尚未分析。</p>
          <Link 
            href="/"
            className="inline-flex items-center space-x-2 text-blue-600 hover:text-blue-700"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回仓库列表</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link 
            href="/"
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回仓库列表</span>
          </Link>
        </div>

        {/* Repository Header */}
        <div className="bg-white rounded-lg shadow-sm border mb-8">
          <div className="p-8">
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
                <div className="flex items-center space-x-4 mb-4">
                  <GitBranch className="w-8 h-8 text-gray-600" />
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900">{repository.name}</h1>
                    <p className="text-gray-600 mt-1">{repository.description}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-6 text-sm text-gray-500">
                  <a 
                    href={repository.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-1 hover:text-blue-600"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>查看源码</span>
                  </a>
                  <div className="flex items-center space-x-1">
                    <Star className="w-4 h-4" />
                    <span>{repository.stars} stars</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span>{repository.language}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Clock className="w-4 h-4" />
                    <span>最后分析: {repository.lastAnalyzed}</span>
                  </div>
                </div>
              </div>
              
              <div className="text-right">
                <div className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  分析完成
                </div>
              </div>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-gray-900">{repository.statistics.totalFiles}</div>
                <div className="text-sm text-gray-600">总文件数</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-gray-900">{repository.statistics.totalLines.toLocaleString()}</div>
                <div className="text-sm text-gray-600">代码行数</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-gray-900">{repository.statistics.modules}</div>
                <div className="text-sm text-gray-600">功能模块</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-gray-900">{repository.documents.length}</div>
                <div className="text-sm text-gray-600">分析文档</div>
              </div>
            </div>
          </div>
        </div>

        {/* Documents Section */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar - Document Types */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="p-4 border-b">
                <h3 className="font-semibold text-gray-900 flex items-center">
                  <Filter className="w-4 h-4 mr-2" />
                  文档类型
                </h3>
              </div>
              <div className="p-2">
                {documentTypes.map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center space-x-2 ${
                      selectedType === type
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {type !== '全部' && getTypeIcon(type)}
                    <span>{type}</span>
                    {type !== '全部' && (
                      <span className="ml-auto text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                        {repository.documents.filter(doc => doc.type === type).length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content - Documents List */}
          <div className="lg:col-span-3">
            <div className="mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
                <div className="mb-4 sm:mb-0">
                  <h2 className="text-xl font-bold text-gray-900 mb-2">AI分析文档</h2>
                  <p className="text-gray-600">
                    基于代码分析自动生成的知识库文档
                    {selectedType !== '全部' && (
                      <span className="ml-2 text-blue-600">
                        · 类型: {selectedType}
                      </span>
                    )}
                  </p>
                </div>
                
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="搜索文档..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64"
                  />
                </div>
              </div>
            </div>

            {filteredDocs.length === 0 ? (
              <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {searchTerm ? '未找到匹配的文档' : '该类型下暂无文档'}
                </h3>
                <p className="text-gray-600">
                  {searchTerm ? '尝试调整搜索关键词' : 'AI正在分析更多内容'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredDocs.map((doc) => (
                  <div key={doc.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                    <div className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <span className={`px-3 py-1 text-sm rounded-full flex items-center space-x-1 ${getTypeColor(doc.type)}`}>
                              {getTypeIcon(doc.type)}
                              <span>{doc.type}</span>
                            </span>
                            
                            <div className="flex items-center text-sm text-gray-500 space-x-4">
                              <div className="flex items-center space-x-1">
                                <Clock className="w-3 h-3" />
                                <span>{doc.lastUpdated}</span>
                              </div>
                              <span>{doc.size}</span>
                              <span>{doc.readTime}</span>
                            </div>
                          </div>
                          
                          <Link
                            href={`/docs/${doc.id}`}
                            className="block group"
                          >
                            <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors mb-2">
                              {doc.title}
                            </h3>
                            <p className="text-gray-600 text-sm">
                              {doc.description}
                            </p>
                          </Link>
                        </div>
                        
                        <Link
                          href={`/docs/${doc.id}`}
                          className="ml-6 flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                        >
                          <span>查看文档</span>
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}