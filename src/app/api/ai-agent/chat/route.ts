import { NextRequest, NextResponse } from 'next/server'
import { getMCPService } from '@/lib/mcp-service'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface ChatRequest {
  message: string
  max_mode?: boolean
  conversation_history?: ChatMessage[]
}

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json()
    
    if (!body.message || typeof body.message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required and must be a string' },
        { status: 400 }
      )
    }

    // Get MCP service (will initialize only once)
    const mcpService = getMCPService()
    if (!mcpService.isInitialized()) {
      await mcpService.initialize()
    }

    // Get relevant context from knowledge base - adjust based on mode
    const maxDocs = body.max_mode ? 0 : 5  // MAX模式: 不限制, 标准模式: 5个文档
    const relevantContext = await mcpService.getRelevantContext(body.message, maxDocs)
    
    // Use the existing AI service if available, otherwise provide contextual response
    let response: string

    try {
      // Use Claude AI service only - no fallback
      const aiResponse = await generateAIResponse(body.message, relevantContext, body.conversation_history || [], body.max_mode || false)
      response = aiResponse
    } catch (error) {
      console.error('AI service error:', error)
      return NextResponse.json(
        { 
          error: 'AI服务暂时不可用，请稍后重试',
          details: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString()
        },
        { status: 503 }
      )
    }

    return NextResponse.json({
      response,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function generateAIResponse(
  userMessage: string, 
  context: string, 
  history: ChatMessage[],
  maxMode: boolean = false
): Promise<string> {
  // Use the AIService class for better integration
  const { AIService } = await import('@/lib/ai-service')
  const aiService = new AIService()
  
  try {
    return await aiService.generateKnowledgeBasedResponse(
      userMessage,
      context,
      history,
      maxMode
    )
  } catch (error) {
    console.error('AI service error:', error)
    throw error
  }
}


export async function GET() {
  try {
    const mcpService = getMCPService()
    await mcpService.initialize()
    const stats = mcpService.getDocumentStats()
    
    return NextResponse.json({
      status: 'AI Agent service is running',
      knowledge_base: stats,
      endpoints: {
        chat: '/api/ai-agent/chat',
        documents: '/api/ai-agent/documents'
      }
    })
  } catch (error) {
    console.error('AI Agent service error:', error)
    return NextResponse.json(
      { error: 'Service initialization failed' },
      { status: 500 }
    )
  }
}