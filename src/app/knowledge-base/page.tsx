'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import rehypeRaw from 'rehype-raw'
import MermaidRenderer from '@/components/ui/mermaid-renderer'
import './markdown.css'
import { 
  FileText, 
  Search, 
  Folder,
  Clock,
  Tag,
  ArrowLeft
} from 'lucide-react'

interface Document {
  id: string
  title: string
  category: string
  description: string
  content: string
  tags: string[]
  readTime: string
  lastUpdated: string
}

interface Repository {
  name: string
  documents: Document[]
}

export default function KnowledgeBase() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/documents')
      const data = await response.json()
      
      if (data.success && data.data.documents) {
        setDocuments(data.data.documents)
        
        // 将文档按仓库分组
        const repoGroups = groupDocumentsByRepository(data.data.documents)
        setRepositories(repoGroups)
        
        // 自动选择第一个文档并获取完整内容
        if (data.data.documents.length > 0) {
          console.log('自动选择文档:', data.data.documents[0].title)
          const firstDoc = data.data.documents[0]
          // 获取完整文档内容
          try {
            const docResponse = await fetch(`/api/documents/${firstDoc.id}`)
            const docData = await docResponse.json()
            if (docData.success) {
              setSelectedDocument(docData.data)
            } else {
              setSelectedDocument(firstDoc)
            }
          } catch (error) {
            console.error('获取第一个文档内容失败:', error)
            setSelectedDocument(firstDoc)
          }
        }
      }
    } catch (error) {
      console.error('加载文档失败:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const groupDocumentsByRepository = (docs: Document[]): Repository[] => {
    const repoMap = new Map<string, Document[]>()
    
    docs.forEach(doc => {
      // 从文档标题或标签推断仓库名
      let repoName = 'ZTP智能开发平台'
      
      // 尝试从标题中提取仓库名
      if (doc.title.includes('ZTP智能开发平台')) {
        repoName = 'ZTP智能开发平台'
      } else if (doc.title.includes('CodeMockLab')) {
        repoName = 'CodeMockLab'  
      } else if (doc.category) {
        // 按文档类别分组
        repoName = doc.category
      } else if (doc.tags && doc.tags.length > 0) {
        // 使用第一个标签作为仓库名
        repoName = doc.tags[0]
      }
      
      if (!repoMap.has(repoName)) {
        repoMap.set(repoName, [])
      }
      repoMap.get(repoName)!.push(doc)
    })
    
    // 返回所有文档，不进行数量限制
    return Array.from(repoMap.entries()).map(([name, documents]) => {
      // 按更新时间排序
      const sortedDocs = documents.sort((a, b) => 
        new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
      )
      
      return {
        name,
        documents: sortedDocs // 返回所有文档
      }
    })
  }

  const selectDocument = async (doc: Document) => {
    try {
      const response = await fetch(`/api/documents/${doc.id}`)
      const data = await response.json()
      
      if (data.success) {
        setSelectedDocument(data.data)
      }
    } catch (error) {
      console.error('加载文档内容失败:', error)
      // 如果API失败，至少显示基本信息
      setSelectedDocument(doc)
    }
  }

  const filteredRepositories = repositories.map(repo => ({
    ...repo,
    documents: repo.documents.filter(doc => 
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    )
  })).filter(repo => repo.documents.length > 0)

  return (
    <div className="flex h-screen bg-white">
      {/* 左侧侧边栏 - GitBook风格 */}
      <div className="w-80 bg-gray-50 border-r border-gray-200 flex flex-col">
        {/* 搜索栏 */}
        <div className="p-4 border-b border-gray-200">
          <Link href="/" className="flex items-center text-gray-600 hover:text-gray-900 text-sm mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            返回首页
          </Link>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="搜索文档..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        {/* 仓库列表 */}
        <div className="flex-1 overflow-auto">
          {isLoading ? (
            <div className="p-6 text-center">
              <div className="inline-block w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
              <p className="text-sm text-gray-600 mt-2">加载中...</p>
            </div>
          ) : filteredRepositories.length === 0 ? (
            <div className="p-6 text-center">
              <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">暂无文档</p>
            </div>
          ) : (
            <div className="py-2">
              {filteredRepositories.map((repo, index) => (
                <div key={repo.name} className="mb-4">
                  {/* 仓库名称头部 */}
                  <div className="mx-2 mb-2">
                    <div className="flex items-center px-2 py-1">
                      <Folder className="w-4 h-4 mr-2 text-gray-500" />
                      <span className="font-semibold text-sm text-gray-800">{repo.name}</span>
                      <span className="ml-2 text-xs text-gray-500">({repo.documents.length})</span>
                    </div>
                  </div>
                  
                  {/* 文档列表 */}
                  <div className="space-y-1">
                    {repo.documents.map((doc, docIndex) => (
                      <div
                        key={doc.id}
                        className={`mx-2 px-3 py-2 rounded-md cursor-pointer transition-colors ${
                          selectedDocument?.id === doc.id 
                            ? 'bg-blue-50 text-blue-900 border-r-2 border-blue-600' 
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                        onClick={() => selectDocument(doc)}
                      >
                        <div className="ml-4">
                          <div className="text-sm font-medium" style={{
                            overflow: 'hidden',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical'
                          }}>
                            {doc.title}
                          </div>
                          <div className="mt-1 flex items-center space-x-3 text-xs text-gray-500">
                            <span>{doc.category}</span>
                            <span className="flex items-center">
                              <Clock className="w-3 h-3 mr-1" />
                              {doc.readTime}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 右侧内容区域 - GitBook风格 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {selectedDocument ? (
          <>
            {/* 文档头部 */}
            <div className="px-8 py-6 border-b border-gray-200 bg-white">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                {selectedDocument.title}
              </h1>
              <div className="flex items-center text-sm text-gray-500 space-x-4">
                <span className="flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  {selectedDocument.readTime}
                </span>
                <span>更新于 {new Date(selectedDocument.lastUpdated).toLocaleDateString('zh-CN')}</span>
                {selectedDocument.tags && selectedDocument.tags.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <Tag className="w-4 h-4" />
                    <div className="flex space-x-1">
                      {selectedDocument.tags.slice(0, 3).map((tag, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* 文档内容 */}
            <div className="flex-1 overflow-auto px-8 py-8 bg-white">
              <div className="max-w-4xl mx-auto">
                <div className="prose prose-lg max-w-none
                  prose-headings:text-gray-900 prose-headings:font-semibold prose-headings:tracking-tight
                  prose-h1:text-4xl prose-h1:mb-8 prose-h1:pb-4 prose-h1:border-b prose-h1:border-gray-200
                  prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-6 prose-h2:text-gray-900
                  prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-4 prose-h3:text-gray-900
                  prose-h4:text-lg prose-h4:mt-6 prose-h4:mb-3 prose-h4:text-gray-900
                  prose-p:text-gray-700 prose-p:leading-7 prose-p:mb-4
                  prose-a:text-blue-600 prose-a:font-medium prose-a:no-underline hover:prose-a:underline
                  prose-strong:text-gray-900 prose-strong:font-semibold
                  prose-em:text-gray-700 prose-em:italic
                  prose-code:text-sm prose-code:bg-gray-100 prose-code:text-red-600 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:font-mono prose-code:font-medium
                  prose-pre:bg-gray-50 prose-pre:text-gray-900 prose-pre:border prose-pre:border-gray-200 prose-pre:rounded-lg prose-pre:p-4 prose-pre:overflow-x-auto prose-pre:my-6
                  prose-blockquote:border-l-4 prose-blockquote:border-blue-500 prose-blockquote:bg-blue-50 prose-blockquote:px-6 prose-blockquote:py-4 prose-blockquote:my-6 prose-blockquote:rounded-r-lg prose-blockquote:text-blue-900
                  prose-ul:my-6 prose-ul:space-y-2
                  prose-ol:my-6 prose-ol:space-y-2
                  prose-li:text-gray-700 prose-li:leading-relaxed
                  prose-table:my-8 prose-table:border-collapse prose-table:border prose-table:border-gray-300
                  prose-th:bg-gray-50 prose-th:px-4 prose-th:py-3 prose-th:border prose-th:border-gray-300 prose-th:font-semibold prose-th:text-gray-900
                  prose-td:px-4 prose-td:py-3 prose-td:border prose-td:border-gray-300 prose-td:text-gray-700
                  prose-hr:border-gray-300 prose-hr:my-8
                  prose-img:rounded-lg prose-img:shadow-md prose-img:my-8
                ">
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeHighlight, rehypeRaw]}
                    components={{
                      h1: ({children}) => (
                        <h1 className="text-4xl font-bold text-gray-900 mb-8 pb-4 border-b border-gray-200">
                          {children}
                        </h1>
                      ),
                      h2: ({children}) => (
                        <h2 className="text-2xl font-semibold text-gray-900 mt-10 mb-6 scroll-mt-16" id={String(children).toLowerCase().replace(/\s+/g, '-')}>
                          {children}
                        </h2>
                      ),
                      h3: ({children}) => (
                        <h3 className="text-xl font-semibold text-gray-900 mt-8 mb-4 scroll-mt-16" id={String(children).toLowerCase().replace(/\s+/g, '-')}>
                          {children}
                        </h3>
                      ),
                      blockquote: ({children}) => (
                        <blockquote className="border-l-4 border-blue-500 bg-blue-50 px-6 py-4 my-6 rounded-r-lg text-blue-900 font-medium">
                          {children}
                        </blockquote>
                      ),
                      code: ({children, className, ...props}) => {
                        const match = /language-(\w+)/.exec(className || '')
                        const isInlineCode = !match
                        
                        // 检查是否是Mermaid代码块
                        if (match && match[1] === 'mermaid') {
                          return <MermaidRenderer chart={String(children).replace(/\n$/, '')} />
                        }
                        
                        if (isInlineCode) {
                          return (
                            <code className="bg-gray-100 text-red-600 px-1.5 py-0.5 rounded text-sm font-mono font-medium" {...props}>
                              {children}
                            </code>
                          )
                        }
                        
                        return (
                          <code className={className} {...props}>
                            {children}
                          </code>
                        )
                      },
                      pre: ({children}) => {
                        // 检查pre元素中是否包含Mermaid代码
                        const codeElement = Array.isArray(children) ? children[0] : children
                        if (codeElement && typeof codeElement === 'object' && 'props' in codeElement) {
                          const className = codeElement.props?.className || ''
                          if (className.includes('language-mermaid')) {
                            // 如果是Mermaid代码块，直接返回children让code组件处理
                            return <>{children}</>
                          }
                        }
                        
                        return (
                          <pre className="bg-gray-50 text-gray-900 border border-gray-200 rounded-lg overflow-x-auto my-6 p-4">
                            {children}
                          </pre>
                        )
                      },
                      table: ({children}) => (
                        <div className="overflow-x-auto my-8">
                          <table className="min-w-full border-collapse border border-gray-300 rounded-lg">
                            {children}
                          </table>
                        </div>
                      ),
                      th: ({children}) => (
                        <th className="bg-gray-50 px-4 py-3 border border-gray-300 font-semibold text-gray-900 text-left">
                          {children}
                        </th>
                      ),
                      td: ({children}) => (
                        <td className="px-4 py-3 border border-gray-300 text-gray-700">
                          {children}
                        </td>
                      ),
                      ul: ({children}) => (
                        <ul className="space-y-2 my-6 list-disc list-inside text-gray-700">
                          {children}
                        </ul>
                      ),
                      ol: ({children}) => (
                        <ol className="space-y-2 my-6 list-decimal list-inside text-gray-700">
                          {children}
                        </ol>
                      ),
                      li: ({children}) => (
                        <li className="text-gray-700 leading-relaxed">
                          {children}
                        </li>
                      ),
                      p: ({children}) => (
                        <p className="text-gray-700 leading-7 mb-4">
                          {children}
                        </p>
                      ),
                      a: ({children, href}) => (
                        <a 
                          href={href} 
                          className="text-blue-600 font-medium hover:underline"
                          target={href?.startsWith('http') ? '_blank' : undefined}
                          rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
                        >
                          {children}
                        </a>
                      )
                    }}
                  >
                    {selectedDocument.content}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-12 h-12 text-gray-400" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">欢迎使用知识库</h2>
              <p className="text-gray-600">从左侧选择一个文档开始阅读</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}