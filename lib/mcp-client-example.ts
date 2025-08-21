/**
 * ZTP Knowledge Base MCP Client SDK
 * 
 * 这是一个示例客户端，展示如何在其他项目中接入ZTP知识库MCP服务
 * 可以集成到Claude、GPT-4、或其他AI模型的应用中
 */

export interface MCPSearchResult {
  id: string
  title: string
  type: 'analysis' | 'design' | 'requirements' | 'rules'
  relevanceScore: number
  excerpt: string
  lastModified: string
}

export interface MCPDocument {
  id: string
  title: string
  type: string
  content: string
  lastModified: string
  path: string
}

export interface MCPContextResponse {
  query: string
  context: string
  maxDocuments: number
  metadata: {
    totalDocuments: number
    generatedAt: string
    source: string
  }
}

export class ZTPMCPClient {
  private baseUrl: string
  private apiKey?: string

  constructor(baseUrl: string = 'http://localhost:3000', apiKey?: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '') // 移除末尾斜杠
    this.apiKey = apiKey
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options?.headers as Record<string, string>
    }

    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`
    }

    const response = await fetch(url, {
      ...options,
      headers
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }))
      throw new Error(`MCP API Error: ${response.status} - ${error.error || error.message}`)
    }

    return response.json()
  }

  /**
   * 获取MCP服务信息
   */
  async getServiceInfo() {
    return this.request('/api/mcp?action=info')
  }

  /**
   * 搜索知识库文档
   */
  async search(query: string, limit: number = 10): Promise<MCPSearchResult[]> {
    const params = new URLSearchParams({
      action: 'search',
      query,
      limit: limit.toString()
    })
    
    const response = await this.request<{ results: MCPSearchResult[] }>(`/api/mcp?${params}`)
    return response.results
  }

  /**
   * 获取完整文档内容
   */
  async getDocument(id: string): Promise<MCPDocument> {
    const params = new URLSearchParams({
      action: 'retrieve',
      id
    })
    
    const response = await this.request<{ document: MCPDocument }>(`/api/mcp?${params}`)
    return response.document
  }

  /**
   * 获取AI模型所需的上下文
   * 这是最重要的方法，用于为AI模型提供相关知识
   */
  async getContext(query: string, maxDocs: number = 5): Promise<string> {
    const params = new URLSearchParams({
      action: 'context',
      query,
      maxDocs: maxDocs.toString()
    })
    
    const response = await this.request<MCPContextResponse>(`/api/mcp?${params}`)
    return response.context
  }

  /**
   * 列出所有文档或按类型过滤
   */
  async listDocuments(type?: 'analysis' | 'design' | 'requirements' | 'rules') {
    const params = new URLSearchParams({ action: 'list' })
    if (type) {
      params.append('type', type)
    }
    
    return this.request(`/api/mcp?${params}`)
  }

  /**
   * 批量搜索
   */
  async batchSearch(queries: string[], limit: number = 5) {
    return this.request('/api/mcp', {
      method: 'POST',
      body: JSON.stringify({
        action: 'batch_search',
        queries,
        limit
      })
    })
  }

  /**
   * 语义搜索（包含更多上下文）
   */
  async semanticSearch(query: string, contextWindow: number = 1000) {
    return this.request('/api/mcp', {
      method: 'POST',
      body: JSON.stringify({
        action: 'semantic_search',
        query,
        contextWindow
      })
    })
  }

  /**
   * 刷新知识库
   */
  async refresh() {
    return this.request('/api/mcp', {
      method: 'POST',
      body: JSON.stringify({
        action: 'refresh'
      })
    })
  }
}

/**
 * Claude AI 集成示例
 */
export class ClaudeZTPIntegration {
  private mcpClient: ZTPMCPClient
  private claudeApiKey: string

  constructor(claudeApiKey: string, mcpBaseUrl?: string) {
    this.claudeApiKey = claudeApiKey
    this.mcpClient = new ZTPMCPClient(mcpBaseUrl)
  }

  /**
   * 使用ZTP知识库增强的Claude对话
   */
  async askWithContext(userQuestion: string, maxDocs: number = 5): Promise<string> {
    try {
      // 1. 从ZTP知识库获取相关上下文
      const context = await this.mcpClient.getContext(userQuestion, maxDocs)
      
      // 2. 构建增强的提示词
      const enhancedPrompt = `基于ZTP项目知识库信息回答问题：

知识库上下文：
${context}

用户问题：${userQuestion}

请基于上述知识库信息进行准确、详细的回答。如果知识库中没有相关信息，请明确说明。`

      // 3. 调用Claude API（这里需要实际的Anthropic SDK）
      console.log('Enhanced prompt for Claude:', enhancedPrompt)
      
      // 实际使用时应该这样调用：
      /*
      const anthropic = new Anthropic({ apiKey: this.claudeApiKey })
      const response = await anthropic.messages.create({
        model: "claude-3-sonnet-20240229",
        max_tokens: 2000,
        messages: [{ role: "user", content: enhancedPrompt }]
      })
      return response.content[0].text
      */
      
      return `Claude response would be here (based on context: ${context.substring(0, 100)}...)`
      
    } catch (error) {
      console.error('Error in Claude ZTP integration:', error)
      throw error
    }
  }
}

/**
 * 使用示例
 */
export class MCPUsageExamples {
  static async basicUsage() {
    const client = new ZTPMCPClient('http://localhost:3000')
    
    try {
      // 1. 获取服务信息
      const info = await client.getServiceInfo()
      console.log('MCP Service Info:', info)
      
      // 2. 搜索文档
      const searchResults = await client.search('微服务架构', 5)
      console.log('Search Results:', searchResults)
      
      // 3. 获取上下文（用于AI模型）
      const context = await client.getContext('ZTP项目的安全架构是什么？', 3)
      console.log('Context for AI:', context)
      
      // 4. 获取完整文档
      if (searchResults.length > 0) {
        const document = await client.getDocument(searchResults[0].id)
        console.log('Full Document:', document.title)
      }
      
    } catch (error) {
      console.error('MCP Client Error:', error)
    }
  }

  static async claudeIntegration() {
    const integration = new ClaudeZTPIntegration('your-claude-api-key', 'http://localhost:3000')
    
    try {
      const response = await integration.askWithContext(
        '请详细说明ZTP项目的微服务架构设计理念和实现方式',
        5
      )
      console.log('Claude Response with ZTP Context:', response)
      
    } catch (error) {
      console.error('Claude Integration Error:', error)
    }
  }

  static async batchOperations() {
    const client = new ZTPMCPClient('http://localhost:3000')
    
    try {
      // 批量搜索多个主题
      const batchResults = await client.batchSearch([
        '用户认证',
        '数据库设计',
        'API设计',
        '安全架构'
      ], 3)
      
      console.log('Batch Search Results:', batchResults)
      
      // 语义搜索
      const semanticResults = await client.semanticSearch(
        '如何实现高性能的微服务通信',
        1500
      )
      
      console.log('Semantic Search Results:', semanticResults)
      
    } catch (error) {
      console.error('Batch Operations Error:', error)
    }
  }
}

// 导出默认实例供快速使用
export const defaultMCPClient = new ZTPMCPClient()

// 便捷函数
export const searchZTPKnowledge = (query: string, limit?: number) => 
  defaultMCPClient.search(query, limit)

export const getZTPContext = (query: string, maxDocs?: number) => 
  defaultMCPClient.getContext(query, maxDocs)

export const getZTPDocument = (id: string) => 
  defaultMCPClient.getDocument(id)