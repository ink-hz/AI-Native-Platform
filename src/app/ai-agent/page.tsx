'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Bot, User, Send, Loader2, FileText, Brain, Sparkles, ChevronLeft, ChevronRight, Zap, MessageSquare, Cpu, Code2, ExternalLink } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import MermaidRenderer from '@/components/ui/mermaid-renderer'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export default function AIAgentPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isMaxMode, setIsMaxMode] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/ai-agent/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage.content,
          max_mode: isMaxMode,
          conversation_history: messages.map(msg => ({
            role: msg.role,
            content: msg.content
          }))
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.error || 'Failed to get response')
      }

      const data = await response.json()
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date()
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: error instanceof Error ? error.message : 'AI服务暂时不可用，请稍后重试。',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const exampleQuestions = [
    'ZTP中的用户权限管理是如何实现的？',
    'GPT集成在ZTP中扮演什么角色？',
    '日志富化处理的工作原理是什么？',
    'ZTP的安全管控措施有哪些？',
    'ZTP的领域驱动设计（DDD）是如何实践的？'
  ]

  const handleExampleClick = (question: string) => {
    setInput(question)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-white/20 backdrop-blur-sm rounded-lg">
              <Bot className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold">AI智能助手</h1>
              <p className="text-blue-100 mt-1">
                基于ZTP知识库的智能问答系统，为您提供专业的技术支持
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Knowledge Base Info */}
          <div className={`lg:col-span-1 transition-all duration-300 ${isSidebarCollapsed ? 'hidden' : 'block'}`}>
            <Card className="p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <Brain className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">知识库信息</h3>
                </div>
                <button
                  onClick={() => setIsSidebarCollapsed(true)}
                  className="p-1 hover:bg-gray-100 rounded transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 text-gray-400" />
                </button>
              </div>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4" />
                  <span>ZTP项目技术文档</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4" />
                  <span>系统架构设计</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4" />
                  <span>功能需求规格</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4" />
                  <span>编码规范指南</span>
                </div>
              </div>
            </Card>

            {/* Example Questions */}
            <Card className="p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h3 className="font-semibold text-gray-900">示例问题</h3>
              </div>
              <div className="space-y-1">
                {exampleQuestions.map((question, index) => (
                  <button
                    key={index}
                    onClick={() => handleExampleClick(question)}
                    className="w-full text-left p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors text-sm text-gray-700 hover:text-gray-900"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </Card>

            {/* MCP Integration Documentation */}
            <Card className="p-6 mt-6">
              <div className="flex items-center space-x-2 mb-4">
                <Code2 className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-gray-900">MCP集成</h3>
              </div>
              <div className="space-y-3">
                <p className="text-sm text-gray-600">
                  将ZTP知识库集成到您的AI应用中
                </p>
                <div className="space-y-2">
                  <a
                    href="/mcp/docs"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between w-full p-3 bg-green-50 hover:bg-green-100 rounded-lg border border-green-200 transition-colors text-sm group"
                  >
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-green-600" />
                      <span className="text-green-800 font-medium">API文档</span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-green-600 group-hover:text-green-700" />
                  </a>
                  <a
                    href="/mcp/info"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between w-full p-3 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors text-sm group"
                  >
                    <div className="flex items-center space-x-2">
                      <Brain className="w-4 h-4 text-blue-600" />
                      <span className="text-blue-800 font-medium">服务信息</span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-blue-600 group-hover:text-blue-700" />
                  </a>
                </div>
                <div className="pt-2 border-t border-gray-200">
                  <p className="text-xs text-gray-500 leading-relaxed">
                    支持Claude、GPT-4等AI模型集成，提供RESTful API接口访问ZTP项目知识库
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {/* Main Content Area */}
          <div className={`${isSidebarCollapsed ? 'lg:col-span-4' : 'lg:col-span-3'} flex flex-col min-h-[600px]`}>
            {/* Welcome Message and Input - Centered */}
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500 px-8">
                {/* Cool Robot Icon with Gradient Background */}
                <div className="relative mb-8">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 via-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg rotate-3 transform hover:rotate-6 transition-transform duration-300">
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-2">
                      <Bot className="w-8 h-8 text-white" />
                    </div>
                  </div>
                </div>
                <p className="text-center max-w-2xl mb-8 text-gray-600 leading-relaxed text-lg">
                  我是基于ZTP项目知识库训练的AI助手，可以为您解答相关技术问题。请在下方输入您的问题，或点击左侧的示例问题开始对话。
                </p>
                
                {/* Input Area - Centered */}
                <div className="w-full max-w-2xl">
                  <div className="flex space-x-4 mb-3">
                    <Input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="请输入您的问题..."
                      className="flex-1"
                      disabled={isLoading}
                    />
                    <Button
                      onClick={handleSend}
                      disabled={!input.trim() || isLoading}
                      className="px-6"
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  
                  {/* Bottom row with mode selector and tips */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-4">
                      <button
                        onClick={() => setIsMaxMode(!isMaxMode)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-all ${
                          isMaxMode 
                            ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100' 
                            : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {isMaxMode ? '🚀 MAX模式' : '⚡ 标准模式'}
                      </button>
                      <p className="text-xs text-gray-500">
                        按 Enter 发送消息，Shift + Enter 换行
                      </p>
                    </div>
                    <p className="text-xs text-gray-400">
                      {isMaxMode ? '8K tokens, 完整上下文分析' : '4K tokens, 精选上下文回答'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* Chat Messages View */
              <div className="flex-1 bg-white">
                <div className="max-w-4xl mx-auto p-6 space-y-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex items-start space-x-3 ${
                        message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg ${
                          message.role === 'user'
                            ? 'bg-blue-100 text-blue-600'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {message.role === 'user' ? (
                          <User className="w-5 h-5" />
                        ) : (
                          <Bot className="w-5 h-5" />
                        )}
                      </div>
                      <div
                        className={`flex-1 p-4 rounded-lg ${
                          message.role === 'user'
                            ? 'bg-blue-600 text-white ml-12'
                            : 'bg-white border mr-12'
                        }`}
                      >
                        {message.role === 'user' ? (
                          <p className="whitespace-pre-wrap">{message.content}</p>
                        ) : (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              p: ({ children }) => <p className="mb-3 leading-relaxed">{children}</p>,
                              h1: ({ children }) => <h1 className="text-xl font-bold mb-3 mt-4 text-gray-900">{children}</h1>,
                              h2: ({ children }) => <h2 className="text-lg font-semibold mb-2 mt-3 text-gray-800">{children}</h2>,
                              h3: ({ children }) => <h3 className="text-base font-medium mb-2 mt-2 text-gray-700">{children}</h3>,
                              h4: ({ children }) => <h4 className="text-sm font-medium mb-1 mt-2 text-gray-600">{children}</h4>,
                              ul: ({ children }) => <ul className="list-disc list-inside ml-4 mb-3 space-y-1">{children}</ul>,
                              ol: ({ children }) => <ol className="list-decimal list-inside ml-4 mb-3 space-y-1">{children}</ol>,
                              li: ({ children }) => <li className="mb-1 leading-relaxed">{children}</li>,
                              code: ({ inline, className, children, ...props }: any) => {
                                const match = /language-(\w+)/.exec(className || '')
                                const language = match ? match[1] : ''
                                
                                // 处理Mermaid图表
                                if (language === 'mermaid') {
                                  return <MermaidRenderer chart={String(children).replace(/\n$/, '')} />
                                }
                                
                                return inline ? (
                                  <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono text-gray-800" {...props}>
                                    {children}
                                  </code>
                                ) : (
                                  <div className="my-3">
                                    <SyntaxHighlighter
                                      style={{
                                        ...oneLight,
                                        'pre[class*="language-"]': {
                                          ...oneLight['pre[class*="language-"]'],
                                          background: '#e1e7ef !important',
                                          border: '1px solid #9ca3af',
                                          borderRadius: '0.5rem',
                                        },
                                        'code[class*="language-"]': {
                                          ...oneLight['code[class*="language-"]'],
                                          background: '#e1e7ef !important',
                                        }
                                      }}
                                      language={language || 'text'}
                                      PreTag="div"
                                      className="rounded-lg text-sm"
                                      customStyle={{
                                        backgroundColor: '#e1e7ef !important',
                                        border: '1px solid #9ca3af',
                                        borderRadius: '0.5rem',
                                        padding: '1rem',
                                        fontSize: '0.875rem',
                                        lineHeight: '1.5'
                                      }}
                                      {...props}
                                    >
                                      {String(children).replace(/\n$/, '')}
                                    </SyntaxHighlighter>
                                  </div>
                                )
                              },
                              blockquote: ({ children }) => (
                                <blockquote className="border-l-4 border-blue-400 pl-4 py-2 italic mb-3 bg-blue-50 rounded-r">
                                  {children}
                                </blockquote>
                              ),
                              strong: ({ children }) => <strong className="font-semibold text-gray-900">{children}</strong>,
                              em: ({ children }) => <em className="italic">{children}</em>,
                              hr: () => <hr className="my-4 border-gray-200" />,
                              a: ({ href, children }) => (
                                <a href={href} className="text-blue-600 hover:text-blue-800 underline" target="_blank" rel="noopener noreferrer">
                                  {children}
                                </a>
                              ),
                              table: ({ children }) => (
                                <div className="overflow-x-auto my-4 rounded-lg border border-gray-200 shadow-sm">
                                  <table className="min-w-full divide-y divide-gray-200">{children}</table>
                                </div>
                              ),
                              thead: ({ children }) => <thead className="bg-gradient-to-r from-gray-50 to-gray-100">{children}</thead>,
                              tbody: ({ children }) => <tbody className="bg-white divide-y divide-gray-100">{children}</tbody>,
                              tr: ({ children }) => <tr className="hover:bg-gray-50 transition-colors">{children}</tr>,
                              th: ({ children }) => (
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 last:border-r-0">
                                  {children}
                                </th>
                              ),
                              td: ({ children }) => (
                                <td className="px-6 py-4 text-sm text-gray-900 border-r border-gray-100 last:border-r-0 whitespace-nowrap">
                                  {children}
                                </td>
                              ),
                            }}
                          >
                            {message.content}
                          </ReactMarkdown>
                        )}
                        <div
                          className={`text-xs mt-2 ${
                            message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                          }`}
                        >
                          {message.timestamp.toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  ))}
                {isLoading && (
                  <div className="flex items-start space-x-3">
                    <div className="p-2 rounded-lg bg-gray-100 text-gray-600">
                      <Bot className="w-5 h-5" />
                    </div>
                    <div className="flex-1 p-4 rounded-lg bg-white border mr-12">
                      <div className="flex items-center space-x-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-gray-500">AI正在思考...</span>
                      </div>
                    </div>
                  </div>
                )}
                  <div ref={messagesEndRef} />
                </div>
                
                {/* Fixed Input at Bottom */}
                <div className="border-t bg-white p-6">
                  <div className="max-w-4xl mx-auto">
                    <div className="flex space-x-4 mb-3">
                      <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="请输入您的问题..."
                        className="flex-1"
                        disabled={isLoading}
                      />
                      <Button
                        onClick={handleSend}
                        disabled={!input.trim() || isLoading}
                        className="px-6"
                      >
                        {isLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    
                    {/* Bottom row with mode selector and tips */}
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-4">
                        <button
                          onClick={() => setIsMaxMode(!isMaxMode)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-all ${
                            isMaxMode 
                              ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100' 
                              : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          {isMaxMode ? '🚀 MAX模式' : '⚡ 标准模式'}
                        </button>
                        <p className="text-xs text-gray-500">
                          按 Enter 发送消息，Shift + Enter 换行
                        </p>
                      </div>
                      <p className="text-xs text-gray-400">
                        {isMaxMode ? '8K tokens, 完整上下文分析' : '4K tokens, 精选上下文回答'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}