import { NextRequest, NextResponse } from 'next/server'
import { getMCPService } from '@/lib/mcp-service'

// MCP Platform API - 供外部接入的标准化接口
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action') || 'info'

    const mcpService = getMCPService()
    if (!mcpService.isInitialized()) {
      await mcpService.initialize()
    }

    switch (action) {
      case 'info':
        // 返回MCP服务信息
        return NextResponse.json({
          name: "ZTP Knowledge Base MCP Service",
          version: "1.0.0",
          description: "ZTP项目知识库MCP服务 - 提供项目分析、设计文档、需求规格和编码规范的知识检索",
          capabilities: ["search", "retrieve", "context"],
          stats: mcpService.getDocumentStats(),
          endpoints: {
            search: "/api/mcp?action=search&query={query}&limit={limit}",
            retrieve: "/api/mcp?action=retrieve&id={documentId}",
            context: "/api/mcp?action=context&query={query}&maxDocs={maxDocs}",
            list: "/api/mcp?action=list&type={type}"
          },
          documentation: "/mcp/docs"
        })

      case 'search': {
        // 搜索文档
        const query = searchParams.get('query')
        const limit = parseInt(searchParams.get('limit') || '10')
        
        if (!query) {
          return NextResponse.json(
            { error: 'Query parameter is required' },
            { status: 400 }
          )
        }

        const searchResults = await mcpService.searchDocuments(query)
        const limitedResults = searchResults.slice(0, limit)

        return NextResponse.json({
          query,
          results: limitedResults.map(doc => ({
            id: doc.id,
            title: doc.title,
            type: doc.type,
            relevanceScore: calculateRelevanceScore(doc.content, query),
            excerpt: extractRelevantExcerpt(doc.content, query, 300),
            lastModified: doc.lastModified
          })),
          total: limitedResults.length,
          totalFound: searchResults.length
        })
      }

      case 'retrieve': {
        // 获取完整文档
        const docId = searchParams.get('id')
        
        if (!docId) {
          return NextResponse.json(
            { error: 'Document ID is required' },
            { status: 400 }
          )
        }

        const document = await mcpService.getDocumentById(docId)
        if (!document) {
          return NextResponse.json(
            { error: 'Document not found' },
            { status: 404 }
          )
        }

        return NextResponse.json({
          document: {
            id: document.id,
            title: document.title,
            type: document.type,
            content: document.content,
            lastModified: document.lastModified,
            path: document.path
          }
        })
      }

      case 'context': {
        // 获取相关上下文 - 供AI模型使用
        const contextQuery = searchParams.get('query')
        const maxDocs = parseInt(searchParams.get('maxDocs') || '5')
        
        if (!contextQuery) {
          return NextResponse.json(
            { error: 'Query parameter is required' },
            { status: 400 }
          )
        }

        const context = await mcpService.getRelevantContext(contextQuery, maxDocs)
        
        return NextResponse.json({
          query: contextQuery,
          context,
          maxDocuments: maxDocs,
          metadata: {
            totalDocuments: mcpService.getDocumentStats().total,
            generatedAt: new Date().toISOString(),
            source: "ZTP Knowledge Base"
          }
        })
      }

      case 'list': {
        // 列出文档
        const type = searchParams.get('type')
        let documents

        if (type && ['analysis', 'design', 'requirements', 'rules'].includes(type)) {
          documents = await mcpService.getDocumentsByType(type as 'analysis' | 'design' | 'requirements' | 'rules')
        } else {
          documents = await mcpService.getAllDocuments()
        }

        return NextResponse.json({
          documents: documents.map(doc => ({
            id: doc.id,
            title: doc.title,
            type: doc.type,
            lastModified: doc.lastModified,
            summary: doc.content.substring(0, 200) + '...'
          })),
          total: documents.length,
          type: type || 'all'
        })
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action. Supported actions: info, search, retrieve, context, list' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('MCP API error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// POST接口用于复杂查询和批量操作
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, ...params } = body

    const mcpService = getMCPService()
    if (!mcpService.isInitialized()) {
      await mcpService.initialize()
    }

    switch (action) {
      case 'batch_search': {
        // 批量搜索
        const { queries, limit = 5 } = params
        
        if (!Array.isArray(queries)) {
          return NextResponse.json(
            { error: 'Queries must be an array' },
            { status: 400 }
          )
        }

        const batchResults = await Promise.all(
          queries.map(async (query: string) => {
            const results = await mcpService.searchDocuments(query)
            return {
              query,
              results: results.slice(0, limit).map(doc => ({
                id: doc.id,
                title: doc.title,
                type: doc.type,
                relevanceScore: calculateRelevanceScore(doc.content, query),
                excerpt: extractRelevantExcerpt(doc.content, query, 200)
              }))
            }
          })
        )

        return NextResponse.json({
          batchResults,
          totalQueries: queries.length
        })
      }

      case 'semantic_search': {
        // 语义搜索（可以扩展为向量搜索）
        const { query, contextWindow = 1000 } = params
        
        if (!query) {
          return NextResponse.json(
            { error: 'Query is required' },
            { status: 400 }
          )
        }

        const semanticResults = await mcpService.searchDocuments(query)
        
        return NextResponse.json({
          query,
          results: semanticResults.map(doc => ({
            id: doc.id,
            title: doc.title,
            type: doc.type,
            relevantContext: extractRelevantExcerpt(doc.content, query, contextWindow),
            relevanceScore: calculateRelevanceScore(doc.content, query)
          })),
          total: semanticResults.length
        })
      }

      case 'refresh':
        // 刷新知识库
        await mcpService.refreshDocuments()
        
        return NextResponse.json({
          message: 'Knowledge base refreshed successfully',
          stats: mcpService.getDocumentStats(),
          timestamp: new Date().toISOString()
        })

      default:
        return NextResponse.json(
          { error: 'Invalid action. Supported actions: batch_search, semantic_search, refresh' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('MCP POST API error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// 辅助函数
function calculateRelevanceScore(content: string, query: string): number {
  const searchTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 0)
  const contentLower = content.toLowerCase()
  let score = 0
  
  searchTerms.forEach(term => {
    const matches = (contentLower.match(new RegExp(term, 'g')) || []).length
    score += matches
  })
  
  return Math.min(100, Math.round(score * 10))
}

function extractRelevantExcerpt(content: string, query: string, maxLength: number): string {
  const searchTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 0)
  const lines = content.split('\n')
  const relevantLines: string[] = []
  
  // 找到包含搜索词的行
  lines.forEach((line, index) => {
    const lowerLine = line.toLowerCase()
    const hasRelevantTerm = searchTerms.some(term => lowerLine.includes(term))
    
    if (hasRelevantTerm) {
      // 包含上下文
      const start = Math.max(0, index - 1)
      const end = Math.min(lines.length, index + 2)
      
      for (let i = start; i < end; i++) {
        if (!relevantLines.includes(lines[i]) && lines[i].trim()) {
          relevantLines.push(lines[i])
        }
      }
    }
  })
  
  let result = relevantLines.join('\n')
  
  if (result.length > maxLength) {
    result = result.substring(0, maxLength) + '...'
  }
  
  return result || content.substring(0, maxLength) + '...'
}
