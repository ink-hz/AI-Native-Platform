import fs from 'fs'
import path from 'path'
import { promisify } from 'util'

const readFile = promisify(fs.readFile)
const readdir = promisify(fs.readdir)
const stat = promisify(fs.stat)

// Default knowledge base path - can be overridden via KNOWLEDGE_BASE_PATH env var
const DEFAULT_KNOWLEDGE_BASE_PATH = path.join(process.cwd(), 'docs', 'demo', 'result')

export interface Document {
  id: string
  title: string
  content: string
  type: 'analysis' | 'design' | 'requirements' | 'rules'
  path: string
  lastModified: Date
}

export class MCPDocumentService {
  private knowledgeBasePath: string
  private documents: Document[] = []
  private initialized = false
  private initializationPromise: Promise<void> | null = null

  constructor(knowledgeBasePath?: string) {
    this.knowledgeBasePath = knowledgeBasePath || process.env.KNOWLEDGE_BASE_PATH || DEFAULT_KNOWLEDGE_BASE_PATH
  }

  async initialize(): Promise<void> {
    if (this.initialized) return
    
    // 如果正在初始化，等待现有的初始化完成
    if (this.initializationPromise) {
      return this.initializationPromise
    }

    // 创建新的初始化promise并缓存
    this.initializationPromise = this.performInitialization()
    return this.initializationPromise
  }

  private async performInitialization(): Promise<void> {
    try {
      console.log('Loading documents from knowledge base...')
      await this.loadDocuments()
      this.initialized = true
      console.log(`MCP Document Service initialized with ${this.documents.length} documents`)
    } catch (error) {
      console.error('Failed to initialize MCP Document Service:', error)
      this.initializationPromise = null // 重置以允许重试
      throw error
    }
  }

  private async loadDocuments(): Promise<void> {
    try {
      const files = await readdir(this.knowledgeBasePath)
      
      for (const file of files) {
        const filePath = path.join(this.knowledgeBasePath, file)
        const fileStat = await stat(filePath)
        
        if (fileStat.isFile() && file.endsWith('.md')) {
          const content = await readFile(filePath, 'utf-8')
          const document = this.parseDocument(file, content, filePath, fileStat.mtime)
          
          if (document) {
            this.documents.push(document)
          }
        }
      }
      
      console.log(`Loaded ${this.documents.length} documents from knowledge base`)
    } catch (error) {
      console.error('Error loading documents:', error)
      throw error
    }
  }

  private parseDocument(filename: string, content: string, filePath: string, lastModified: Date): Document | null {
    const id = filename.replace('.md', '')
    let title = id
    let type: Document['type'] = 'analysis'
    
    // Extract title from first heading
    const titleMatch = content.match(/^#\s+(.+)$/m)
    if (titleMatch) {
      title = titleMatch[1]
    }
    
    // Determine document type based on filename or content
    if (filename.includes('analysis')) {
      type = 'analysis'
    } else if (filename.includes('design')) {
      type = 'design'
    } else if (filename.includes('requirements')) {
      type = 'requirements'
    } else if (filename.includes('rules')) {
      type = 'rules'
    }

    return {
      id,
      title,
      content,
      type,
      path: filePath,
      lastModified
    }
  }

  isInitialized(): boolean {
    return this.initialized
  }

  async getAllDocuments(): Promise<Document[]> {
    if (!this.initialized) {
      await this.initialize()
    }
    return this.documents
  }

  async getDocumentById(id: string): Promise<Document | null> {
    if (!this.initialized) {
      await this.initialize()
    }
    return this.documents.find(doc => doc.id === id) || null
  }

  async getDocumentsByType(type: Document['type']): Promise<Document[]> {
    if (!this.initialized) {
      await this.initialize()
    }
    return this.documents.filter(doc => doc.type === type)
  }

  async searchDocuments(query: string): Promise<Document[]> {
    if (!this.initialized) {
      await this.initialize()
    }
    
    const searchTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 0)
    
    return this.documents.filter(doc => {
      const searchText = `${doc.title} ${doc.content}`.toLowerCase()
      return searchTerms.every(term => searchText.includes(term))
    }).sort((a, b) => {
      // Simple relevance scoring based on title matches
      const aScore = searchTerms.reduce((score, term) => 
        score + (a.title.toLowerCase().includes(term) ? 10 : 0) + 
        (a.content.toLowerCase().split(term).length - 1), 0
      )
      const bScore = searchTerms.reduce((score, term) => 
        score + (b.title.toLowerCase().includes(term) ? 10 : 0) + 
        (b.content.toLowerCase().split(term).length - 1), 0
      )
      return bScore - aScore
    })
  }

  async getRelevantContext(query: string, maxDocuments: number = 10): Promise<string> {
    const relevantDocs = await this.searchDocuments(query)
    
    // 如果没有找到相关文档，返回所有文档的摘要
    if (relevantDocs.length === 0) {
      return this.getAllDocumentsSummary()
    }
    
    // 使用所有相关文档，0表示不限制数量
    const selectedDocs = maxDocuments === 0 ? relevantDocs : relevantDocs.slice(0, maxDocuments)
    
    let context = `基于ZTP项目知识库（共${this.documents.length}个文档，找到${selectedDocs.length}个相关文档）：\n\n`
    
    selectedDocs.forEach((doc, index) => {
      context += `## 文档 ${index + 1}: ${doc.title}\n`
      context += `类型: ${this.getDocumentTypeName(doc.type)}\n`
      context += `相关度评分: ${this.calculateRelevanceScore(doc.content, query)}\n\n`
      
      // Extract more comprehensive relevant sections
      const relevantSections = this.extractEnhancedRelevantSections(doc.content, query)
      context += relevantSections + '\n\n---\n\n'
    })
    
    return context
  }

  private extractRelevantSections(content: string, query: string, maxLength: number = 2000): string {
    const searchTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 0)
    const lines = content.split('\n')
    const relevantLines: string[] = []
    
    // Find lines containing search terms
    lines.forEach((line, index) => {
      const lowerLine = line.toLowerCase()
      const hasRelevantTerm = searchTerms.some(term => lowerLine.includes(term))
      
      if (hasRelevantTerm) {
        // Include context around relevant lines
        const start = Math.max(0, index - 2)
        const end = Math.min(lines.length, index + 3)
        
        for (let i = start; i < end; i++) {
          if (!relevantLines.includes(lines[i]) && lines[i].trim()) {
            relevantLines.push(lines[i])
          }
        }
      }
    })
    
    let result = relevantLines.join('\n')
    
    // If content is too long, truncate it
    if (result.length > maxLength) {
      result = result.substring(0, maxLength) + '\n\n[内容已截断，如需更多信息请查看完整文档]'
    }
    
    return result || content.substring(0, maxLength)
  }

  // 增强版内容提取：提取更多相关内容和上下文
  private extractEnhancedRelevantSections(content: string, query: string, maxLength: number = 20000): string {
    const searchTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 0)
    const sections = content.split(/\n#{1,3}\s+/)  // 按标题分割文档
    const relevantSections: { section: string; score: number }[] = []
    
    // 评估每个章节的相关性
    sections.forEach(section => {
      const sectionLower = section.toLowerCase()
      let score = 0
      
      // 计算每个搜索词在章节中的出现次数
      searchTerms.forEach(term => {
        const matches = (sectionLower.match(new RegExp(term, 'g')) || []).length
        score += matches * 10  // 每次匹配加10分
        
        // 如果在标题中出现，额外加分
        const lines = section.split('\n')
        if (lines[0] && lines[0].toLowerCase().includes(term)) {
          score += 50
        }
      })
      
      if (score > 0) {
        relevantSections.push({ section: section.substring(0, 12000), score })  // 再次翻倍每个章节长度
      }
    })
    
    // 按相关性排序
    relevantSections.sort((a, b) => b.score - a.score)
    
    // 组合最相关的章节
    let result = ''
    let currentLength = 0
    
    for (const { section } of relevantSections) {
      if (currentLength + section.length > maxLength) {
        const remainingSpace = maxLength - currentLength
        if (remainingSpace > 500) {  // 如果还有足够空间，添加部分内容
          result += section.substring(0, remainingSpace) + '\n\n[内容已截断]'
        }
        break
      }
      result += section + '\n\n'
      currentLength += section.length
    }
    
    // 如果没有找到相关内容，返回文档摘要
    if (!result.trim()) {
      const summary = this.generateDocumentSummary(content)
      return summary.substring(0, maxLength)
    }
    
    return result
  }

  // 计算相关度评分
  private calculateRelevanceScore(content: string, query: string): number {
    const searchTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 0)
    const contentLower = content.toLowerCase()
    let score = 0
    
    searchTerms.forEach(term => {
      const matches = (contentLower.match(new RegExp(term, 'g')) || []).length
      score += matches
    })
    
    return Math.min(100, Math.round(score * 10))  // 标准化到0-100
  }

  // 生成文档摘要
  private generateDocumentSummary(content: string, maxLength: number = 3000): string {
    const lines = content.split('\n')
    const summary: string[] = []
    let currentLength = 0
    
    // 优先提取标题和重要段落
    for (const line of lines) {
      const trimmedLine = line.trim()
      
      // 跳过空行
      if (!trimmedLine) continue
      
      // 优先包含标题
      if (trimmedLine.startsWith('#') || trimmedLine.includes('：') || trimmedLine.includes(':')) {
        summary.push(line)
        currentLength += line.length
      } else if (currentLength < maxLength - 200) {
        // 包含其他内容
        summary.push(line)
        currentLength += line.length
      }
      
      if (currentLength >= maxLength) break
    }
    
    return summary.join('\n')
  }

  // 获取所有文档的摘要
  private getAllDocumentsSummary(): string {
    let summary = '知识库文档概览：\n\n'
    
    this.documents.forEach((doc, index) => {
      summary += `### ${index + 1}. ${doc.title}\n`
      summary += `类型: ${this.getDocumentTypeName(doc.type)}\n`
      summary += this.generateDocumentSummary(doc.content, 1000) + '\n\n'
    })
    
    return summary
  }

  private getDocumentTypeName(type: Document['type']): string {
    const typeNames = {
      analysis: '项目分析文档',
      design: '系统设计文档',
      requirements: '需求规格文档',
      rules: '编码规范文档'
    }
    return typeNames[type] || '未知类型'
  }

  async refreshDocuments(): Promise<void> {
    this.documents = []
    this.initialized = false
    await this.initialize()
  }

  getDocumentStats(): { total: number; byType: Record<string, number> } {
    const stats = {
      total: this.documents.length,
      byType: {
        analysis: 0,
        design: 0,
        requirements: 0,
        rules: 0
      }
    }

    this.documents.forEach(doc => {
      stats.byType[doc.type]++
    })

    return stats
  }
}

// Singleton instance
let mcpService: MCPDocumentService | null = null

export function getMCPService(): MCPDocumentService {
  if (!mcpService) {
    mcpService = new MCPDocumentService()
  }
  return mcpService
}

export async function initializeMCPService(): Promise<MCPDocumentService> {
  const service = getMCPService()
  await service.initialize()
  return service
}
