'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { 
  ArrowLeft,
  GitBranch,
  Check,
  AlertCircle,
  Info,
  Zap,
  FileText,
  Layers,
  Settings,
  Book,
  Search
} from 'lucide-react'

const analysisTypes = [
  {
    id: 'architecture',
    name: '架构分析',
    description: '分析系统架构、模块设计、服务拆分策略',
    icon: <Layers className="w-5 h-5" />,
    estimatedTime: '10-15分钟',
    enabled: true
  },
  {
    id: 'code-structure',
    name: '代码结构分析',
    description: '分析代码组织、文件结构、依赖关系',
    icon: <FileText className="w-5 h-5" />,
    estimatedTime: '8-12分钟',
    enabled: true
  },
  {
    id: 'module-features',
    name: '模块特性分析',
    description: '分析各模块功能、业务逻辑、接口设计',
    icon: <Settings className="w-5 h-5" />,
    estimatedTime: '12-18分钟',
    enabled: true
  },
  {
    id: 'api-docs',
    name: 'API文档生成',
    description: '自动生成API接口文档、参数说明',
    icon: <Book className="w-5 h-5" />,
    estimatedTime: '5-10分钟',
    enabled: true
  },
  {
    id: 'requirements',
    name: '需求分析',
    description: '推断业务需求、用户故事、功能清单',
    icon: <Search className="w-5 h-5" />,
    estimatedTime: '15-20分钟',
    enabled: true
  }
]

export default function NewAnalysis() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    repoUrl: '',
    branch: 'main',
    selectedAnalysis: ['architecture', 'code-structure', 'api-docs']
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validateGitHubUrl = (url: string) => {
    const githubUrlPattern = /^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/
    return githubUrlPattern.test(url)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log('表单提交开始', formData)
    
    // 表单验证
    const newErrors = {}
    
    if (!formData.name.trim()) {
      newErrors.name = '项目名称不能为空'
    }
    
    if (!formData.repoUrl.trim()) {
      newErrors.repoUrl = 'GitHub仓库地址不能为空'
    } else if (!validateGitHubUrl(formData.repoUrl)) {
      newErrors.repoUrl = '请输入有效的GitHub仓库地址'
    }
    
    if (formData.selectedAnalysis.length === 0) {
      newErrors.analysis = '请至少选择一种分析类型'
    }

    console.log('验证错误:', newErrors)
    setErrors(newErrors)
    
    if (Object.keys(newErrors).length > 0) {
      console.log('表单验证失败，停止提交')
      return
    }

    console.log('开始API调用')
    setIsSubmitting(true)
    
    try {
      console.log('发送API请求', formData)
      const response = await fetch('/api/analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })
      
      console.log('API响应状态:', response.status)
      
      if (response.ok) {
        const result = await response.json()
        console.log('API调用成功:', result)
        // 跳转到管理面板查看分析进度
        router.push('/dashboard')
      } else {
        const error = await response.json()
        console.log('API调用失败:', error)
        setErrors({ submit: error.error?.message || error.message || '创建分析任务失败' })
      }
    } catch (error) {
      console.error('网络错误:', error)
      setErrors({ submit: '网络错误，请稍后重试' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAnalysisToggle = (analysisId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedAnalysis: prev.selectedAnalysis.includes(analysisId)
        ? prev.selectedAnalysis.filter(id => id !== analysisId)
        : [...prev.selectedAnalysis, analysisId]
    }))
  }

  const estimatedTotalTime = () => {
    const selectedTypes = analysisTypes.filter(type => 
      formData.selectedAnalysis.includes(type.id)
    )
    return `${selectedTypes.length * 8}-${selectedTypes.length * 15}分钟`
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link 
            href="/dashboard"
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回管理面板</span>
          </Link>
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2 flex items-center">
            <Zap className="w-8 h-8 mr-3 text-blue-600" />
            新增仓库分析
          </h1>
          <p className="text-gray-600">
            添加GitHub代码仓库，AI将自动分析并生成架构文档、代码结构说明等知识库内容
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">基本信息</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  项目名称 *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="例：E-commerce Platform"
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.name ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  分支名称
                </label>
                <input
                  type="text"
                  value={formData.branch}
                  onChange={(e) => setFormData(prev => ({ ...prev, branch: e.target.value }))}
                  placeholder="main"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                GitHub仓库地址 *
              </label>
              <div className="relative">
                <GitBranch className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="url"
                  value={formData.repoUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, repoUrl: e.target.value }))}
                  placeholder="https://github.com/username/repository"
                  className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.repoUrl ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
              </div>
              {errors.repoUrl && (
                <p className="mt-1 text-sm text-red-600">{errors.repoUrl}</p>
              )}
              <p className="mt-1 text-sm text-gray-500">
                请确保仓库是公开的，或者您有访问权限
              </p>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                项目描述
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="简要描述这个项目的功能和特点..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Analysis Types */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">选择分析类型</h2>
            <p className="text-gray-600 mb-6">选择您希望AI生成的文档类型，可多选</p>
            
            {errors.analysis && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{errors.analysis}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analysisTypes.map((type) => (
                <div
                  key={type.id}
                  className={`relative border rounded-lg p-4 cursor-pointer transition-all ${
                    formData.selectedAnalysis.includes(type.id)
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  } ${!type.enabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  onClick={() => type.enabled && handleAnalysisToggle(type.id)}
                >
                  <div className="flex items-start space-x-3">
                    <div className={`p-2 rounded-lg ${
                      formData.selectedAnalysis.includes(type.id)
                        ? 'bg-blue-100 text-blue-600'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {type.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium text-gray-900">{type.name}</h3>
                        {formData.selectedAnalysis.includes(type.id) && (
                          <Check className="w-5 h-5 text-blue-600" />
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{type.description}</p>
                      <div className="flex items-center space-x-3 mt-2">
                        <span className="text-xs text-gray-500">预计时间: {type.estimatedTime}</span>
                        {!type.enabled && (
                          <span className="text-xs text-orange-600">即将推出</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {formData.selectedAnalysis.length > 0 && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Info className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      已选择 {formData.selectedAnalysis.length} 种分析类型
                    </p>
                    <p className="text-sm text-blue-700">
                      预计总耗时: {estimatedTotalTime()}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex items-center justify-between">
            <Link
              href="/dashboard"
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              取消
            </Link>
            
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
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
            </button>
          </div>

          {errors.submit && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <p className="text-sm text-red-600">{errors.submit}</p>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}