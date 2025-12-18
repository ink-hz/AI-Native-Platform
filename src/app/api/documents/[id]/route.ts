import { NextRequest, NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import { join } from 'path'

// Default docs directory - can be overridden via KNOWLEDGE_BASE_PATH env var
const DOCS_DIR = process.env.KNOWLEDGE_BASE_PATH || join(process.cwd(), 'docs', 'demo', 'result')

// 文档配置映射
const DOC_CONFIG = {
  'analysis': {
    title: 'ZTP项目代码分析报告',
    category: '架构分析',
    tags: ['ZTP', '微服务', 'Go', '架构分析', '零信任平台'],
    readTime: '15分钟',
    filename: 'analysis.md'
  },
  'design': {
    title: 'ZTP系统设计文档',
    category: '系统设计',
    tags: ['ZTP', '系统设计', '架构图', '数据流', 'Mermaid'],
    readTime: '25分钟',
    filename: 'design.md'
  },
  'requirements': {
    title: 'ZTP项目需求文档',
    category: '需求分析',
    tags: ['ZTP', '需求文档', 'EARS', '用户故事', '功能需求'],
    readTime: '20分钟',
    filename: 'requirements.md'
  },
  'rules': {
    title: 'ZTP项目编码规则',
    category: '开发规范',
    tags: ['ZTP', '编码规范', '开发标准', 'Go', '最佳实践'],
    readTime: '30分钟',
    filename: 'rules.md'
  }
}

// GET 请求 - 获取单个文档详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const config = DOC_CONFIG[id as keyof typeof DOC_CONFIG]
    
    if (!config) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: '文档不存在'
          }
        },
        { status: 404 }
      )
    }

    try {
      const filePath = join(DOCS_DIR, config.filename)
      const content = readFileSync(filePath, 'utf-8')
      
      const document = {
        id: id,
        title: config.title,
        category: config.category,
        description: content.substring(0, 200).replace(/[#*`\n]/g, ' ').trim() + '...',
        content: content,
        tags: config.tags,
        readTime: config.readTime,
        lastUpdated: new Date().toISOString().split('T')[0], // 使用当前日期作为更新时间
        author: 'AI分析引擎',
        repository: 'ZTP智能开发平台演示项目'
      }

      return NextResponse.json({
        success: true,
        data: document
      })

    } catch (fileError) {
      console.error('Error reading document file:', fileError)
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'FILE_ERROR',
            message: '文档文件读取失败'
          }
        },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error('Error fetching document:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '获取文档详情失败'
        }
      },
      { status: 500 }
    )
  }
}
