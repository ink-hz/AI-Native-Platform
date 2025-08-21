'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  BookOpen, 
  Code2, 
  Database, 
  ExternalLink, 
  Copy, 
  CheckCircle,
  ArrowLeft,
  Globe,
  Zap,
  Brain,
  Settings
} from 'lucide-react'
import Link from 'next/link'

interface ApiDoc {
  title: string
  version: string
  description: string
  baseUrl: string
  authentication: {
    type: string
    note: string
  }
  endpoints: any
  integrationExamples: any
  documentTypes: any
  errorCodes: any
  rateLimits: any
  changelog: any
}

export default function MCPDocsPage() {
  const [apiDoc, setApiDoc] = useState<ApiDoc | null>(null)
  const [loading, setLoading] = useState(true)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/mcp/docs')
      .then(res => res.json())
      .then(data => {
        setApiDoc(data)
        setLoading(false)
      })
      .catch(err => {
        console.error('Failed to load API docs:', err)
        setLoading(false)
      })
  }, [])

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedCode(id)
      setTimeout(() => setCopiedCode(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载API文档中...</p>
        </div>
      </div>
    )
  }

  if (!apiDoc) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">加载API文档失败</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white">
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
                <h1 className="text-3xl font-bold">{apiDoc.title}</h1>
                <p className="text-green-100 mt-2">{apiDoc.description}</p>
                <div className="flex items-center space-x-4 mt-2">
                  <span className="bg-white/20 px-3 py-1 rounded-full text-sm">v{apiDoc.version}</span>
                  <span className="text-green-100 text-sm">{apiDoc.baseUrl}</span>
                </div>
              </div>
            </div>
            <div className="hidden md:flex items-center space-x-2">
              <Globe className="w-5 h-5" />
              <span className="text-sm">RESTful API</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-8">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                <BookOpen className="w-5 h-5 mr-2 text-blue-600" />
                目录
              </h3>
              <nav className="space-y-2">
                <a href="#overview" className="block text-sm text-gray-600 hover:text-blue-600 transition-colors">概览</a>
                <a href="#authentication" className="block text-sm text-gray-600 hover:text-blue-600 transition-colors">认证</a>
                <a href="#endpoints" className="block text-sm text-gray-600 hover:text-blue-600 transition-colors">API端点</a>
                <a href="#examples" className="block text-sm text-gray-600 hover:text-blue-600 transition-colors">集成示例</a>
                <a href="#document-types" className="block text-sm text-gray-600 hover:text-blue-600 transition-colors">文档类型</a>
                <a href="#errors" className="block text-sm text-gray-600 hover:text-blue-600 transition-colors">错误处理</a>
              </nav>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-8">
            {/* Overview */}
            <section id="overview">
              <Card className="p-6">
                <h2 className="text-2xl font-semibold mb-4 flex items-center">
                  <Zap className="w-6 h-6 mr-3 text-yellow-600" />
                  概览
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-600 mb-4">{apiDoc.description}</p>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <h4 className="font-medium text-blue-900 mb-2">核心能力</h4>
                    <ul className="list-disc list-inside text-blue-800 space-y-1">
                      <li>智能文档搜索和检索</li>
                      <li>AI模型上下文生成</li>
                      <li>批量查询和语义搜索</li>
                      <li>多种文档类型支持</li>
                    </ul>
                  </div>
                </div>
              </Card>
            </section>

            {/* Authentication */}
            <section id="authentication">
              <Card className="p-6">
                <h2 className="text-2xl font-semibold mb-4 flex items-center">
                  <Settings className="w-6 h-6 mr-3 text-gray-600" />
                  认证方式
                </h2>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm font-medium">
                      {apiDoc.authentication.type === 'none' ? '无需认证' : apiDoc.authentication.type}
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm">{apiDoc.authentication.note}</p>
                </div>
              </Card>
            </section>

            {/* API Endpoints */}
            <section id="endpoints">
              <Card className="p-6">
                <h2 className="text-2xl font-semibold mb-6 flex items-center">
                  <Database className="w-6 h-6 mr-3 text-blue-600" />
                  API端点
                </h2>

                {/* GET /api/mcp */}
                <div className="mb-8">
                  <div className="flex items-center space-x-2 mb-4">
                    <span className="bg-green-100 text-green-800 px-3 py-1 rounded-md font-mono text-sm">GET</span>
                    <code className="text-sm text-gray-800 bg-gray-100 px-2 py-1 rounded">/api/mcp</code>
                  </div>
                  <p className="text-gray-600 mb-4">{apiDoc.endpoints['GET /api/mcp'].description}</p>
                  
                  {/* Actions */}
                  <div className="space-y-4">
                    {Object.entries(apiDoc.endpoints['GET /api/mcp'].actions).map(([actionName, action]: [string, any]) => (
                      <div key={actionName} className="border border-gray-200 rounded-lg p-4">
                        <h4 className="font-medium text-gray-900 mb-2">
                          action={actionName}
                        </h4>
                        <p className="text-gray-600 text-sm mb-3">{action.description}</p>
                        
                        {/* Example */}
                        <div className="bg-gray-900 text-gray-100 rounded-lg p-3 text-sm font-mono">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-gray-400">示例请求</span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(action.example, `${actionName}-example`)}
                              className="h-6 text-xs"
                            >
                              {copiedCode === `${actionName}-example` ? (
                                <CheckCircle className="w-3 h-3" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </Button>
                          </div>
                          <div className="text-blue-300">{action.example}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* POST /api/mcp */}
                <div className="mb-8">
                  <div className="flex items-center space-x-2 mb-4">
                    <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-md font-mono text-sm">POST</span>
                    <code className="text-sm text-gray-800 bg-gray-100 px-2 py-1 rounded">/api/mcp</code>
                  </div>
                  <p className="text-gray-600 mb-4">{apiDoc.endpoints['POST /api/mcp'].description}</p>
                  
                  <div className="space-y-4">
                    {Object.entries(apiDoc.endpoints['POST /api/mcp'].actions).map(([actionName, action]: [string, any]) => (
                      <div key={actionName} className="border border-gray-200 rounded-lg p-4">
                        <h4 className="font-medium text-gray-900 mb-2">{action.description}</h4>
                        
                        {/* Request Body Example */}
                        <div className="bg-gray-900 text-gray-100 rounded-lg p-3 text-sm font-mono">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-gray-400">请求体示例</span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(JSON.stringify(action.body, null, 2), `${actionName}-body`)}
                              className="h-6 text-xs"
                            >
                              {copiedCode === `${actionName}-body` ? (
                                <CheckCircle className="w-3 h-3" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </Button>
                          </div>
                          <pre className="text-green-300">{JSON.stringify(action.body, null, 2)}</pre>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </section>

            {/* Integration Examples */}
            <section id="examples">
              <Card className="p-6">
                <h2 className="text-2xl font-semibold mb-6 flex items-center">
                  <Code2 className="w-6 h-6 mr-3 text-purple-600" />
                  集成示例
                </h2>

                {/* Python Examples */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium mb-3 text-gray-900">Python集成</h3>
                  
                  {/* Basic Python */}
                  <div className="mb-4">
                    <h4 className="font-medium text-gray-800 mb-2">基础使用</h4>
                    <div className="bg-gray-900 text-gray-100 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-400 text-sm">Python</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClipboard(apiDoc.integrationExamples.python.basic, 'python-basic')}
                          className="h-6 text-xs"
                        >
                          {copiedCode === 'python-basic' ? (
                            <CheckCircle className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </Button>
                      </div>
                      <pre className="text-sm text-green-300 whitespace-pre-wrap">{apiDoc.integrationExamples.python.basic}</pre>
                    </div>
                  </div>

                  {/* Claude Integration */}
                  <div className="mb-4">
                    <h4 className="font-medium text-gray-800 mb-2">Claude集成示例</h4>
                    <div className="bg-gray-900 text-gray-100 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-400 text-sm">Python + Claude</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClipboard(apiDoc.integrationExamples.python.claudeIntegration, 'python-claude')}
                          className="h-6 text-xs"
                        >
                          {copiedCode === 'python-claude' ? (
                            <CheckCircle className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </Button>
                      </div>
                      <pre className="text-sm text-blue-300 whitespace-pre-wrap">{apiDoc.integrationExamples.python.claudeIntegration}</pre>
                    </div>
                  </div>
                </div>

                {/* JavaScript Examples */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium mb-3 text-gray-900">JavaScript集成</h3>
                  
                  <div className="mb-4">
                    <h4 className="font-medium text-gray-800 mb-2">基础使用</h4>
                    <div className="bg-gray-900 text-gray-100 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-400 text-sm">JavaScript</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClipboard(apiDoc.integrationExamples.javascript.basic, 'js-basic')}
                          className="h-6 text-xs"
                        >
                          {copiedCode === 'js-basic' ? (
                            <CheckCircle className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </Button>
                      </div>
                      <pre className="text-sm text-yellow-300 whitespace-pre-wrap">{apiDoc.integrationExamples.javascript.basic}</pre>
                    </div>
                  </div>
                </div>

                {/* cURL Examples */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium mb-3 text-gray-900">cURL示例</h3>
                  
                  <div className="space-y-3">
                    {Object.entries(apiDoc.integrationExamples.curl).map(([key, command]: [string, any]) => (
                      <div key={key}>
                        <h4 className="font-medium text-gray-800 mb-2 capitalize">{key.replace(/([A-Z])/g, ' $1')}</h4>
                        <div className="bg-gray-900 text-gray-100 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-gray-400 text-sm">Bash</span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(command, `curl-${key}`)}
                              className="h-6 text-xs"
                            >
                              {copiedCode === `curl-${key}` ? (
                                <CheckCircle className="w-3 h-3" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </Button>
                          </div>
                          <pre className="text-sm text-orange-300 whitespace-pre-wrap">{command}</pre>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </section>

            {/* Document Types */}
            <section id="document-types">
              <Card className="p-6">
                <h2 className="text-2xl font-semibold mb-4 flex items-center">
                  <Brain className="w-6 h-6 mr-3 text-indigo-600" />
                  文档类型
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(apiDoc.documentTypes).map(([type, description]: [string, any]) => (
                    <div key={type} className="border border-gray-200 rounded-lg p-4">
                      <h4 className="font-medium text-gray-900 mb-2 capitalize">{type}</h4>
                      <p className="text-gray-600 text-sm">{description}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </section>

            {/* Error Codes */}
            <section id="errors">
              <Card className="p-6">
                <h2 className="text-2xl font-semibold mb-4">错误处理</h2>
                <div className="space-y-3">
                  {Object.entries(apiDoc.errorCodes).map(([code, description]: [string, any]) => (
                    <div key={code} className="flex items-center space-x-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <span className="bg-red-100 text-red-800 px-2 py-1 rounded font-mono text-sm">{code}</span>
                      <span className="text-red-700 text-sm">{description}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </section>

            {/* Quick Start */}
            <section>
              <Card className="p-6 bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
                <h2 className="text-2xl font-semibold mb-4 text-blue-900">快速开始</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <a
                      href="/api/mcp?action=info"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-4 bg-white border border-blue-200 rounded-lg hover:border-blue-300 transition-colors group"
                    >
                      <div>
                        <h4 className="font-medium text-blue-900">查看服务信息</h4>
                        <p className="text-blue-600 text-sm">检查API状态</p>
                      </div>
                      <ExternalLink className="w-5 h-5 text-blue-600 group-hover:text-blue-700" />
                    </a>
                    
                    <a
                      href="/api/mcp?action=search&query=ZTP&limit=3"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-4 bg-white border border-blue-200 rounded-lg hover:border-blue-300 transition-colors group"
                    >
                      <div>
                        <h4 className="font-medium text-blue-900">尝试搜索</h4>
                        <p className="text-blue-600 text-sm">搜索ZTP文档</p>
                      </div>
                      <ExternalLink className="w-5 h-5 text-blue-600 group-hover:text-blue-700" />
                    </a>

                    <a
                      href="/api/mcp?action=context&query=微服务架构&maxDocs=2"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-4 bg-white border border-blue-200 rounded-lg hover:border-blue-300 transition-colors group"
                    >
                      <div>
                        <h4 className="font-medium text-blue-900">获取上下文</h4>
                        <p className="text-blue-600 text-sm">AI模型上下文</p>
                      </div>
                      <ExternalLink className="w-5 h-5 text-blue-600 group-hover:text-blue-700" />
                    </a>
                  </div>
                </div>
              </Card>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}