'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Database, 
  Server, 
  Activity, 
  FileText, 
  BarChart3,
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  CheckCircle,
  Clock,
  Globe
} from 'lucide-react'
import Link from 'next/link'

interface ServiceInfo {
  name: string
  version: string
  description: string
  capabilities: string[]
  stats: {
    total: number
    byType: Record<string, number>
  }
  endpoints: Record<string, string>
  documentation: string
}

export default function MCPInfoPage() {
  const [serviceInfo, setServiceInfo] = useState<ServiceInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchServiceInfo = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/mcp?action=info')
      const data = await response.json()
      setServiceInfo(data)
      setLastUpdated(new Date())
    } catch (error) {
      console.error('Failed to fetch service info:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchServiceInfo()
  }, [])

  const getDocumentTypeColor = (type: string) => {
    const colors = {
      analysis: 'bg-blue-100 text-blue-800 border-blue-200',
      design: 'bg-purple-100 text-purple-800 border-purple-200',
      requirements: 'bg-green-100 text-green-800 border-green-200',
      rules: 'bg-orange-100 text-orange-800 border-orange-200'
    }
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200'
  }

  const getDocumentTypeName = (type: string) => {
    const names = {
      analysis: '项目分析文档',
      design: '系统设计文档',
      requirements: '需求规格文档',
      rules: '编码规范文档'
    }
    return names[type as keyof typeof names] || type
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载服务信息中...</p>
        </div>
      </div>
    )
  }

  if (!serviceInfo) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">加载服务信息失败</p>
          <Button onClick={fetchServiceInfo} className="mt-4">
            重试
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-green-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link 
                href="/ai-agent" 
                className="p-2 bg-white/20 backdrop-blur-sm rounded-lg hover:bg-white/30 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <h1 className="text-3xl font-bold">{serviceInfo.name}</h1>
                <p className="text-blue-100 mt-2">{serviceInfo.description}</p>
                <div className="flex items-center space-x-4 mt-2">
                  <span className="bg-white/20 px-3 py-1 rounded-full text-sm">v{serviceInfo.version}</span>
                  <div className="flex items-center space-x-1">
                    <CheckCircle className="w-4 h-4 text-green-300" />
                    <span className="text-green-100 text-sm">在线</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <Button
                onClick={fetchServiceInfo}
                variant="outline"
                size="sm"
                className="bg-white/20 border-white/30 text-white hover:bg-white/30"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                刷新
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Service Status */}
          <div className="lg:col-span-2 space-y-6">
            {/* Statistics Overview */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <BarChart3 className="w-5 h-5 mr-3 text-blue-600" />
                知识库统计
              </h2>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="text-2xl font-bold text-blue-600">{serviceInfo.stats.total}</div>
                  <div className="text-sm text-blue-700">总文档数</div>
                </div>
                
                {Object.entries(serviceInfo.stats.byType).map(([type, count]) => (
                  <div key={type} className={`text-center p-4 rounded-lg border ${getDocumentTypeColor(type)}`}>
                    <div className="text-2xl font-bold">{count}</div>
                    <div className="text-sm">{getDocumentTypeName(type)}</div>
                  </div>
                ))}
              </div>

              {/* Document Types Breakdown */}
              <div className="space-y-3">
                <h3 className="font-medium text-gray-900">文档类型分布</h3>
                {Object.entries(serviceInfo.stats.byType).map(([type, count]) => {
                  const percentage = (count / serviceInfo.stats.total) * 100
                  return (
                    <div key={type} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">{getDocumentTypeName(type)}</span>
                        <span className="text-gray-900 font-medium">{count} ({percentage.toFixed(0)}%)</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>

            {/* Service Capabilities */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <Activity className="w-5 h-5 mr-3 text-green-600" />
                服务能力
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {serviceInfo.capabilities.map((capability, index) => {
                  const capabilityInfo = {
                    search: { name: '智能搜索', icon: '🔍', desc: '基于关键词的文档搜索' },
                    retrieve: { name: '文档检索', icon: '📄', desc: '获取完整文档内容' },
                    context: { name: '上下文生成', icon: '🧠', desc: 'AI模型上下文生成' }
                  }[capability] || { name: capability, icon: '⚡', desc: '高级功能' }

                  return (
                    <div key={index} className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="text-2xl mb-2">{capabilityInfo.icon}</div>
                      <h3 className="font-medium text-green-900 mb-1">{capabilityInfo.name}</h3>
                      <p className="text-green-700 text-sm">{capabilityInfo.desc}</p>
                    </div>
                  )
                })}
              </div>
            </Card>

            {/* API Endpoints */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <Globe className="w-5 h-5 mr-3 text-purple-600" />
                API端点
              </h2>
              
              <div className="space-y-3">
                {Object.entries(serviceInfo.endpoints).map(([name, endpoint]) => (
                  <div key={name} className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900 capitalize">{name.replace(/([A-Z])/g, ' $1')}</h4>
                      <code className="text-sm text-gray-600">{endpoint}</code>
                    </div>
                    <a
                      href={endpoint.replace('{query}', 'ZTP').replace('{limit}', '3').replace('{maxDocs}', '2').replace('{documentId}', 'design').replace('{type}', 'design')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Service Status */}
            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                <Server className="w-5 h-5 mr-2 text-green-600" />
                服务状态
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">运行状态</span>
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-green-600 text-sm font-medium">正常</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">版本</span>
                  <span className="text-gray-900 font-medium">v{serviceInfo.version}</span>
                </div>
                
                {lastUpdated && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">最后更新</span>
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-gray-400" />
                      <span className="text-gray-700 text-sm">{lastUpdated.toLocaleTimeString()}</span>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">快速操作</h3>
              
              <div className="space-y-3">
                <a
                  href={serviceInfo.documentation}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full p-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors group"
                >
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span className="text-blue-800 font-medium">查看完整文档</span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-blue-600 group-hover:text-blue-700" />
                </a>
                
                <a
                  href="/api/mcp?action=search&query=ZTP&limit=5"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full p-3 bg-green-50 hover:bg-green-100 border border-green-200 rounded-lg transition-colors group"
                >
                  <div className="flex items-center space-x-2">
                    <Database className="w-4 h-4 text-green-600" />
                    <span className="text-green-800 font-medium">测试搜索API</span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-green-600 group-hover:text-green-700" />
                </a>

                <Link
                  href="/ai-agent"
                  className="flex items-center justify-between w-full p-3 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-purple-600" />
                    <span className="text-purple-800 font-medium">返回AI助手</span>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-purple-600" />
                </Link>
              </div>
            </Card>

            {/* Live Demo */}
            <Card className="p-6 bg-gradient-to-br from-orange-50 to-red-50 border-orange-200">
              <h3 className="font-semibold text-orange-900 mb-3">在线测试</h3>
              <p className="text-orange-700 text-sm mb-4">
                点击下方链接直接测试API功能
              </p>
              
              <div className="space-y-2">
                <a
                  href="/api/mcp?action=context&query=微服务架构&maxDocs=2"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-2 bg-white border border-orange-200 rounded text-orange-700 hover:bg-orange-50 transition-colors text-sm"
                >
                  获取架构上下文 →
                </a>
                <a
                  href="/api/mcp?action=list&type=design"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-2 bg-white border border-orange-200 rounded text-orange-700 hover:bg-orange-50 transition-colors text-sm"
                >
                  列出设计文档 →
                </a>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}