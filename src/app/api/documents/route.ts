import { NextRequest, NextResponse } from 'next/server'
import { readFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'

// Default docs directory - can be overridden via KNOWLEDGE_BASE_PATH env var
const DOCS_DIR = process.env.KNOWLEDGE_BASE_PATH || join(process.cwd(), 'docs', 'demo', 'result')

// 文档配置映射
const DOC_CONFIG = {
  'analysis.md': {
    title: 'ZTP项目代码分析报告',
    category: '架构分析',
    tags: ['ZTP', '微服务', 'Go', '架构分析', '零信任平台'],
    readTime: '15分钟'
  },
  'design.md': {
    title: 'ZTP系统设计文档',
    category: '系统设计',
    tags: ['ZTP', '系统设计', '架构图', '数据流', 'Mermaid'],
    readTime: '25分钟'
  },
  'requirements.md': {
    title: 'ZTP项目需求文档',
    category: '需求分析',
    tags: ['ZTP', '需求文档', 'EARS', '用户故事', '功能需求'],
    readTime: '20分钟'
  },
  'rules.md': {
    title: 'ZTP项目编码规则',
    category: '开发规范',
    tags: ['ZTP', '编码规范', '开发标准', 'Go', '最佳实践'],
    readTime: '30分钟'
  }
}

// GET 请求 - 直接读取demo文档
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    // 读取docs/demo/result目录下的所有md文件
    const documents = []
    
    try {
      const files = readdirSync(DOCS_DIR)
      const mdFiles = files.filter(file => file.endsWith('.md'))
      
      for (const file of mdFiles) {
        const filePath = join(DOCS_DIR, file)
        const content = readFileSync(filePath, 'utf-8')
        const stat = statSync(filePath)
        const config = DOC_CONFIG[file] || {
          title: file.replace('.md', ''),
          category: '其他',
          tags: [],
          readTime: '10分钟'
        }
        
        const doc = {
          id: file.replace('.md', ''),
          title: config.title,
          category: config.category,
          description: content.substring(0, 200).replace(/[#*`\n]/g, ' ').trim() + '...',
          content: content,
          tags: config.tags,
          readTime: config.readTime,
          lastUpdated: stat.mtime.toISOString().split('T')[0],
          author: 'AI分析引擎',
          repository: 'ZTP智能开发平台演示项目'
        }
        
        documents.push(doc)
      }
    } catch (error) {
      console.error('Error reading demo documents:', error)
      // 如果读取文件失败，返回空数组但不报错
    }

    // 按分类过滤
    let filteredDocs = documents
    if (category && category !== '全部') {
      filteredDocs = documents.filter(doc => doc.category === category)
    }

    // 按搜索词过滤
    if (search) {
      const searchLower = search.toLowerCase()
      filteredDocs = filteredDocs.filter(doc => 
        doc.title.toLowerCase().includes(searchLower) ||
        doc.content.toLowerCase().includes(searchLower) ||
        doc.tags.some(tag => tag.toLowerCase().includes(searchLower))
      )
    }

    // 按更新时间排序
    filteredDocs.sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime())

    // 分页
    const total = filteredDocs.length
    const offset = (page - 1) * limit
    const paginatedDocs = filteredDocs.slice(offset, offset + limit)

    return NextResponse.json({
      success: true,
      data: {
        documents: paginatedDocs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    })

  } catch (error) {
    console.error('Error fetching documents:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '获取文档列表失败'
        }
      },
      { status: 500 }
    )
  }
}

// POST 请求 - 保持兼容性
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // 验证必需字段
    const requiredFields = ['title', 'category', 'content']
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: `缺少必需字段: ${field}`
            }
          },
          { status: 400 }
        )
      }
    }

    // 创建新文档
    const newDocument = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2),
      title: body.title,
      category: body.category,
      content: body.content,
      tags: body.tags || [],
      readTime: body.readTime || `${Math.ceil(body.content.length / 200)}分钟`,
      createdAt: new Date().toISOString()
    }

    return NextResponse.json(
      {
        success: true,
        data: newDocument,
        message: '文档创建成功'
      },
      { status: 201 }
    )

  } catch (error) {
    console.error('Error creating document:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '创建文档失败'
        }
      },
      { status: 500 }
    )
  }
}
