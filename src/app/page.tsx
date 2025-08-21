'use client'

import Link from 'next/link'
import { 
  Brain,
  Bot,
  Zap,
  AlertTriangle,
  FileText,
  Code,
  Settings,
  Target,
  Radar,
  ChevronRight,
  Sparkles,
  Rocket,
  Database,
  Cpu,
  TrendingUp,
  Wrench,
  Github
} from 'lucide-react'

// 功能卡片配置
const featureCards = [
  {
    id: 'knowledge-base',
    title: 'AI智能知识库',
    description: '浏览和搜索AI生成的技术文档，快速获取代码库洞察',
    icon: Brain,
    color: 'from-blue-500 to-blue-600',
    href: '/knowledge-base',
    status: '已完成',
    statusColor: 'bg-green-500 text-white'
  },
  {
    id: 'ai-agent',
    title: 'AI Agent',
    description: '智能对话助手，基于知识库内容回答技术问题',
    icon: Bot,
    color: 'from-purple-500 to-purple-600',
    href: '/ai-agent',
    status: '已完成',
    statusColor: 'bg-green-500 text-white'
  },
  {
    id: 'demo-simulation',
    title: 'Demo模拟',
    description: '实时演示分析引擎能力，体验完整的代码分析流程',
    icon: Rocket,
    color: 'from-green-500 to-green-600',
    href: '/demo',
    status: '规划中',
    statusColor: 'bg-orange-500 text-white'
  },
  {
    id: 'analysis-engine',
    title: '智能分析引擎',
    description: '一键分析GitHub仓库，生成架构、模块和技术栈文档',
    icon: Zap,
    color: 'from-orange-500 to-orange-600',
    href: '/analysis/new',
    status: '已完成',
    statusColor: 'bg-green-500 text-white'
  },
  {
    id: 'tech-debt-management',
    title: '技术债务管理',
    description: '识别和追踪技术债务，提供重构建议和优先级评估',
    icon: AlertTriangle,
    color: 'from-amber-500 to-amber-600',
    href: '/tech-debt',
    status: '规划中',
    statusColor: 'bg-orange-500 text-white'
  },
  {
    id: 'developer-workbench',
    title: '开发者工作台',
    description: 'API测试、文档生成和开发工具集成平台',
    icon: Wrench,
    color: 'from-teal-500 to-teal-600',
    href: '/workbench',
    status: '规划中',
    statusColor: 'bg-orange-500 text-white'
  },
  {
    id: 'project-center',
    title: '项目管理中心',
    description: '管理分析项目和任务，追踪进度和结果',
    icon: Target,
    color: 'from-pink-500 to-pink-600',
    href: '/dashboard',
    status: '已完成',
    statusColor: 'bg-green-500 text-white'
  },
  {
    id: 'tech-radar',
    title: '技术洞察和规划',
    description: '深度技术洞察分析，技术发展趋势预测和技术规划建议',
    icon: Radar,
    color: 'from-red-500 to-red-600',
    href: '/tech-radar',
    status: '规划中',
    statusColor: 'bg-orange-500 text-white'
  }
]

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <p className="text-xl text-blue-100 max-w-2xl mx-auto mb-6">
              智能代码分析和AI驱动的开发工具平台
            </p>
            <div className="inline-flex items-center px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full border border-white/30">
              <Sparkles className="w-4 h-4 text-yellow-300 mr-2" />
              <span className="text-white text-sm font-medium">
                平台所有功能和内容均由AI智能生成
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {featureCards.map((card) => {
            const IconComponent = card.icon
            return (
              <Link
                key={card.id}
                href={card.href}
                className="block bg-white rounded-xl shadow-md border-2 border-gray-200 hover:border-blue-300 hover:shadow-xl transition-all duration-300 overflow-hidden group cursor-pointer"
              >
                <div className={`h-2 bg-gradient-to-r ${card.color}`}></div>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-lg bg-gradient-to-r ${card.color}`}>
                      <IconComponent className="w-6 h-6 text-white" />
                    </div>
                    <span className={`px-3 py-1.5 text-xs font-medium rounded-full ${card.statusColor} shadow-sm`}>
                      {card.status}
                    </span>
                  </div>
                  
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {card.title}
                  </h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                    {card.description}
                  </p>
                  
                </div>
              </Link>
            )
          })}
        </div>
      </div>


      {/* Quick Actions */}
      <div className="bg-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              快速开始
            </h2>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
              <Link
                href="/analysis/new"
                className="w-full sm:w-auto bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center justify-center space-x-2"
              >
                <Zap className="w-5 h-5" />
                <span>新建分析</span>
              </Link>
              <Link
                href="/knowledge-base"
                className="w-full sm:w-auto bg-white text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50 transition-colors font-medium flex items-center justify-center space-x-2 border"
              >
                <Brain className="w-5 h-5" />
                <span>知识库</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}