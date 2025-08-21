'use client'

import { useState } from 'react'
import Link from 'next/link'
import { 
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
  Clock,
  Code,
  FileText,
  GitBranch,
  Zap,
  Brain,
  Target,
  TrendingUp
} from 'lucide-react'
import { Button } from '@/components/ui/button'

// 模拟分析步骤
const analysisSteps = [
  {
    id: 1,
    title: '🔍 仓库克隆',
    description: '从GitHub克隆代码仓库到本地分析环境',
    duration: 2000,
    detail: '正在克隆 https://github.com/ink-hz/CodeMockLab...'
  },
  {
    id: 2,
    title: '📁 文件扫描',
    description: '智能扫描项目文件结构，识别编程语言',
    duration: 3000,
    detail: '发现 110 个文件，主要语言：TypeScript, JavaScript, CSS'
  },
  {
    id: 3,
    title: '🧠 规则引擎分析',
    description: '应用智能规则引擎，多重证据聚合',
    duration: 4000,
    detail: '检测到 React + Next.js 架构，置信度 95.2%'
  },
  {
    id: 4,
    title: '🏗️ 架构模式识别',
    description: '分析代码结构，识别架构模式',
    duration: 2000,
    detail: '识别为组件化架构模式，采用模块化设计'
  },
  {
    id: 5,
    title: '📊 依赖关系分析',
    description: '分析依赖关系和技术栈',
    duration: 1500,
    detail: '发现 45 个依赖包，核心框架：React 18, Next.js 13'
  },
  {
    id: 6,
    title: '📝 文档生成',
    description: '基于分析结果生成技术文档',
    duration: 3000,
    detail: '生成架构分析、代码结构、API文档等 5 个文档'
  }
]

export default function DemoSimulation() {
  const [isRunning, setIsRunning] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState(new Set())
  const [progress, setProgress] = useState(0)

  const startDemo = async () => {
    setIsRunning(true)
    setCurrentStep(0)
    setCompletedSteps(new Set())
    setProgress(0)
    
    for (let i = 0; i < analysisSteps.length; i++) {
      setCurrentStep(i)
      
      // 模拟步骤执行时间
      await new Promise(resolve => {
        const stepDuration = analysisSteps[i].duration
        const startTime = Date.now()
        
        const updateProgress = () => {
          const elapsed = Date.now() - startTime
          const stepProgress = Math.min(elapsed / stepDuration, 1)
          const totalProgress = ((i + stepProgress) / analysisSteps.length) * 100
          setProgress(totalProgress)
          
          if (stepProgress < 1) {
            requestAnimationFrame(updateProgress)
          } else {
            resolve(null)
          }
        }
        updateProgress()
      })
      
      setCompletedSteps(prev => new Set([...prev, i]))
    }
    
    setIsRunning(false)
    setProgress(100)
  }

  const resetDemo = () => {
    setIsRunning(false)
    setCurrentStep(0)
    setCompletedSteps(new Set())
    setProgress(0)
  }

  const getStepStatus = (stepIndex) => {
    if (completedSteps.has(stepIndex)) return 'completed'
    if (stepIndex === currentStep && isRunning) return 'running'
    if (stepIndex < currentStep) return 'completed'
    return 'pending'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center space-x-4">
            <Link href="/" className="flex items-center text-gray-600 hover:text-gray-900">
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回首页
            </Link>
            <div className="h-6 border-l border-gray-300"></div>
            <h1 className="text-xl font-semibold text-gray-900">Demo模拟</h1>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-gradient-to-r from-green-500 to-green-600 rounded-full">
              <Zap className="w-12 h-12 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            智能分析引擎实时演示
          </h1>
          <p className="text-lg text-gray-600 mb-8 max-w-3xl mx-auto">
            体验完整的代码分析流程，从仓库克隆到文档生成，
            观看AI如何智能识别技术栈和架构模式
          </p>

          {/* Control Panel */}
          <div className="flex justify-center space-x-4 mb-8">
            <Button
              onClick={startDemo}
              disabled={isRunning}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3"
            >
              {isRunning ? (
                <>
                  <Clock className="w-5 h-5 mr-2 animate-spin" />
                  分析中...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 mr-2" />
                  开始演示
                </>
              )}
            </Button>
            
            <Button
              onClick={resetDemo}
              variant="outline"
              className="px-8 py-3"
            >
              <RotateCcw className="w-5 h-5 mr-2" />
              重置演示
            </Button>
          </div>

          {/* Progress Bar */}
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
              <span>分析进度</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Analysis Steps */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {analysisSteps.map((step, index) => {
            const status = getStepStatus(index)
            return (
              <div
                key={step.id}
                className={`bg-white rounded-lg shadow-sm border p-6 transition-all duration-300 ${
                  status === 'running' ? 'ring-2 ring-green-500 shadow-lg' :
                  status === 'completed' ? 'bg-green-50 border-green-200' :
                  'border-gray-200'
                }`}
              >
                <div className="flex items-start space-x-4">
                  <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                    status === 'completed' ? 'bg-green-600' :
                    status === 'running' ? 'bg-blue-600 animate-pulse' :
                    'bg-gray-300'
                  }`}>
                    {status === 'completed' ? (
                      <CheckCircle className="w-5 h-5 text-white" />
                    ) : status === 'running' ? (
                      <Clock className="w-5 h-5 text-white animate-spin" />
                    ) : (
                      <span className="text-white font-medium">{index + 1}</span>
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <h3 className={`text-lg font-semibold mb-2 ${
                      status === 'completed' ? 'text-green-800' :
                      status === 'running' ? 'text-blue-800' :
                      'text-gray-900'
                    }`}>
                      {step.title}
                    </h3>
                    <p className="text-gray-600 mb-3">{step.description}</p>
                    
                    {(status === 'running' || status === 'completed') && (
                      <div className={`text-sm p-3 rounded ${
                        status === 'completed' ? 'bg-green-100 text-green-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {step.detail}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Results Section */}
        {progress === 100 && (
          <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-xl p-8 mb-8">
            <div className="text-center mb-6">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-green-600 rounded-full">
                  <CheckCircle className="w-8 h-8 text-white" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-green-800 mb-2">
                🎉 分析完成！
              </h2>
              <p className="text-green-700">
                成功分析 CodeMockLab 项目，生成完整的技术文档
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <div className="flex items-center mb-4">
                  <Code className="w-6 h-6 text-blue-600 mr-3" />
                  <h3 className="font-semibold text-gray-900">技术栈识别</h3>
                </div>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>• React 18 + TypeScript</li>
                  <li>• Next.js 13 (App Router)</li>
                  <li>• Tailwind CSS</li>
                  <li>• Node.js 后端</li>
                </ul>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <div className="flex items-center mb-4">
                  <Target className="w-6 h-6 text-purple-600 mr-3" />
                  <h3 className="font-semibold text-gray-900">架构模式</h3>
                </div>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>• 组件化架构</li>
                  <li>• 模块化设计</li>
                  <li>• RESTful API</li>
                  <li>• 响应式布局</li>
                </ul>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <div className="flex items-center mb-4">
                  <FileText className="w-6 h-6 text-green-600 mr-3" />
                  <h3 className="font-semibold text-gray-900">生成文档</h3>
                </div>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>• 架构分析文档</li>
                  <li>• 代码结构说明</li>
                  <li>• API接口文档</li>
                  <li>• 部署指南</li>
                </ul>
              </div>
            </div>

            <div className="text-center mt-8">
              <Link
                href="/knowledge-base"
                className="inline-flex items-center bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                <Brain className="w-5 h-5 mr-2" />
                查看生成的文档
              </Link>
            </div>
          </div>
        )}

        {/* Technical Details */}
        <div className="bg-white rounded-lg shadow-sm border p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            🔧 技术架构亮点
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                智能分析流程
              </h3>
              <ul className="space-y-3 text-gray-700">
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>实时克隆 GitHub 仓库</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>智能文件系统扫描</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>规则引擎模式识别</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>多重证据聚合分析</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>自动生成详细报告</span>
                </li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                核心技术特点
              </h3>
              <ul className="space-y-3 text-gray-700">
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-green-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>摆脱硬编码，采用规则引擎</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-green-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>动态置信度评分算法</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-green-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>30+ 编程语言智能识别</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-green-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>架构模式自动识别</span>
                </li>
                <li className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-green-600 rounded-full mt-2 flex-shrink-0"></div>
                  <span>实时进度跟踪和反馈</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}