import { NextRequest, NextResponse } from 'next/server'
import { getMCPService } from '@/lib/mcp-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const search = searchParams.get('search')
    const id = searchParams.get('id')

    const mcpService = getMCPService()
    await mcpService.initialize()

    // Get specific document by ID
    if (id) {
      const document = await mcpService.getDocumentById(id)
      if (!document) {
        return NextResponse.json(
          { error: 'Document not found' },
          { status: 404 }
        )
      }
      return NextResponse.json({ document })
    }

    // Search documents
    if (search) {
      const documents = await mcpService.searchDocuments(search)
      return NextResponse.json({ 
        documents: documents.map(doc => ({
          id: doc.id,
          title: doc.title,
          type: doc.type,
          lastModified: doc.lastModified,
          excerpt: doc.content.substring(0, 200) + '...'
        })),
        total: documents.length
      })
    }

    // Get documents by type
    if (type) {
      if (!['analysis', 'design', 'requirements', 'rules'].includes(type)) {
        return NextResponse.json(
          { error: 'Invalid document type' },
          { status: 400 }
        )
      }
      
      const documents = await mcpService.getDocumentsByType(type as any)
      return NextResponse.json({ 
        documents: documents.map(doc => ({
          id: doc.id,
          title: doc.title,
          type: doc.type,
          lastModified: doc.lastModified,
          excerpt: doc.content.substring(0, 200) + '...'
        })),
        total: documents.length
      })
    }

    // Get all documents
    const documents = await mcpService.getAllDocuments()
    return NextResponse.json({ 
      documents: documents.map(doc => ({
        id: doc.id,
        title: doc.title,
        type: doc.type,
        lastModified: doc.lastModified,
        excerpt: doc.content.substring(0, 200) + '...'
      })),
      total: documents.length,
      stats: mcpService.getDocumentStats()
    })

  } catch (error) {
    console.error('Documents API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch documents' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body

    const mcpService = getMCPService()

    if (action === 'refresh') {
      await mcpService.refreshDocuments()
      const stats = mcpService.getDocumentStats()
      
      return NextResponse.json({
        message: 'Documents refreshed successfully',
        stats
      })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )

  } catch (error) {
    console.error('Documents API error:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}