'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  GitBranch, 
  MessageSquare, 
  Clock, 
  TrendingUp,
  Code,
  Users,
  Activity,
  Archive,
  Layers,
  FileText,
  Zap
} from 'lucide-react'

// 初始空数据 - 从API获取
const initialStats = {
  totalRepositories: 0,
  completedAnalysis: 0,
  totalDocuments: 0,
  analysisInProgress: 0
}

export default function Dashboard() {
  const [repositories, setRepositories] = useState([])
  const [stats, setStats] = useState(initialStats)
  const [searchTerm, setSearchTerm] = useState('')
  const [filter, setFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(false)

  // 页面加载时获取仓库数据
  useEffect(() => {
    loadRepositories()
  }, [])

  const loadRepositories = async () => {
    setIsLoading(true)
    try {
      // 先获取文档数据，然后转换为仓库维度
      const response = await fetch('/api/documents')
      const data = await response.json()
      
      if (data.success && data.data?.documents?.length > 0) {
        const docs = data.data.documents
        
        // 将文档按仓库分组
        const repoData = groupDocumentsByRepository(docs)
        setRepositories(repoData)
        
        // 计算仓库级别的统计信息
        const calculatedStats = calculateRepositoryStats(repoData)
        setStats(calculatedStats)
      }
    } catch (error) {
      console.error('加载仓库数据失败:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const groupDocumentsByRepository = (docs) => {
    // 基于现有文档推断仓库信息
    const repoMap = new Map()
    
    docs.forEach(doc => {
      // 从文档标签或内容推断仓库信息
      const repoName = extractRepositoryName(doc) || 'Unknown Repository'
      const repoUrl = extractRepositoryUrl(doc) || ''
      
      if (!repoMap.has(repoName)) {
        repoMap.set(repoName, {
          id: `repo-${repoName.toLowerCase().replace(/\s+/g, '-')}`,
          name: repoName,
          description: `AI分析生成的${repoName}代码仓库文档`,
          repoUrl: repoUrl,
          status: 'COMPLETED',
          documents: [],
          totalDocuments: 0,
          lastAnalyzed: doc.lastUpdated,
          technologies: new Set(),
          languages: new Set()
        })
      }
      
      const repo = repoMap.get(repoName)
      repo.documents.push(doc)
      repo.totalDocuments++
      
      // 收集技术栈和语言信息
      if (doc.tags) {
        doc.tags.forEach(tag => {
          if (['TypeScript', 'JavaScript', 'Python', 'Java', 'Go', 'Rust'].includes(tag)) {
            repo.languages.add(tag)
          } else {
            repo.technologies.add(tag)
          }
        })
      }
    })
    
    return Array.from(repoMap.values()).map(repo => ({
      ...repo,
      technologies: Array.from(repo.technologies),
      languages: Array.from(repo.languages)
    }))
  }

  const extractRepositoryName = (doc) => {
    // 从文档标题或标签中提取仓库名称
    if (doc.tags?.includes('CodeMockLab')) return 'CodeMockLab'
    if (doc.title.includes('CodeMockLab')) return 'CodeMockLab'
    if (doc.title.includes('架构分析')) return 'CodeMockLab' // 基于已知的分析内容
    return 'AI Analysis Project'
  }

  const extractRepositoryUrl = (doc) => {
    // 基于已知信息返回仓库URL
    if (doc.tags?.includes('CodeMockLab') || doc.title.includes('CodeMockLab')) {
      return 'https://github.com/ink-hz/CodeMockLab'
    }
    return ''
  }

  const calculateRepositoryStats = (repos) => {
    return {
      totalRepositories: repos.length,
      completedAnalysis: repos.filter(repo => repo.status === 'COMPLETED').length,
      totalDocuments: repos.reduce((sum, repo) => sum + repo.totalDocuments, 0),
      analysisInProgress: repos.filter(repo => repo.status === 'IN_PROGRESS').length
    }
  }

  const filteredRepositories = repositories.filter(repo => {
    const matchesSearch = repo.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         repo.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         repo.repoUrl?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         repo.technologies?.some(tech => tech.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         repo.languages?.some(lang => lang.toLowerCase().includes(searchTerm.toLowerCase()))
    
    if (filter === 'all') return matchesSearch
    if (filter === 'completed') return matchesSearch && repo.status === 'COMPLETED'
    if (filter === 'analyzing') return matchesSearch && repo.status === 'IN_PROGRESS'
    if (filter === 'pending') return matchesSearch && repo.status === 'PENDING'
    
    return matchesSearch
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">已完成</span>
      case 'IN_PROGRESS':
        return <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">分析中</span>
      case 'PENDING':
        return <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">待处理</span>
      case 'FAILED':
        return <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">失败</span>
      default:
        return <span className="px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded-full">未知</span>
    }
  }

  const formatLanguages = (languages: any) => {
    if (!languages) return '分析中...'
    
    const sorted = Object.entries(languages)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 2)
    
    return sorted.map(([lang, lines]) => `${lang} (${lines})`).join(', ')
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">代码仓库管理中心</h1>
          <p className="text-gray-600">管理已分析的代码仓库，查看AI生成的文档和统计信息</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">代码仓库总数</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalRepositories}</p>
              </div>
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <GitBranch className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">已完成分析</p>
                <p className="text-2xl font-bold text-gray-900">{stats.completedAnalysis}</p>
              </div>
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Layers className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">生成文档数</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalDocuments}</p>
              </div>
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-purple-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">正在分析</p>
                <p className="text-2xl font-bold text-gray-900">{stats.analysisInProgress}</p>
              </div>
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-orange-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Repository Analysis Section */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="px-6 py-4 border-b">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
              <h2 className="text-lg font-semibold text-gray-900">代码仓库列表</h2>
              
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="搜索仓库..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">全部状态</option>
                  <option value="completed">已完成</option>
                  <option value="analyzing">分析中</option>
                  <option value="pending">待分析</option>
                </select>
                
                <Link
                  href="/analysis/new"
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>新增仓库分析</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="divide-y">
            {isLoading ? (
              <div className="px-6 py-12 text-center">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-600">加载代码仓库中...</p>
              </div>
            ) : filteredRepositories.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <GitBranch className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">没有找到代码仓库</h3>
                <p className="text-gray-600 mb-4">
                  {searchTerm ? '没有匹配的仓库' : '还没有分析任何代码仓库'}
                </p>
                <Link
                  href="/analysis/new"
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>分析新仓库</span>
                </Link>
              </div>
            ) : (
              filteredRepositories.map((repo) => (
                <div key={repo.id} className="px-6 py-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3 mb-3">
                        <GitBranch className="w-5 h-5 text-gray-600" />
                        <div className="flex items-center space-x-3">
                          <h3 className="text-lg font-medium text-gray-900">{repo.name}</h3>
                          {getStatusBadge(repo.status)}
                          {repo.languages.length > 0 && (
                            <div className="flex items-center space-x-1">
                              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                              <span className="text-sm text-gray-600">{repo.languages[0]}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-gray-600 mb-3">{repo.description}</p>
                      
                      <div className="flex items-center space-x-6 mb-3 text-sm text-gray-500">
                        <span>🔗 {repo.repoUrl}</span>
                        <span>📄 {repo.totalDocuments} 个分析文档</span>
                        <span>📅 最后分析: {repo.lastAnalyzed}</span>
                      </div>

                      {/* 技术栈标签 */}
                      {(repo.languages.length > 0 || repo.technologies.length > 0) && (
                        <div className="flex flex-wrap gap-2 mb-3">
                          {repo.languages.map((lang: string) => (
                            <span key={lang} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                              {lang}
                            </span>
                          ))}
                          {repo.technologies.slice(0, 3).map((tech: string) => (
                            <span key={tech} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-3 ml-6">
                      <Link
                        href="/knowledge-base"
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                      >
                        查看知识库
                      </Link>
                      
                      <button className="p-2 text-gray-400 hover:text-gray-600">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}