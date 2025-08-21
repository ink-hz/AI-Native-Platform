import { NextRequest, NextResponse } from 'next/server'
import { createAnalysisEngine, createDocumentGenerator } from '@/lib/analysis-engine'
import type { AnalysisRequest } from '@/lib/analysis-engine'

// 简单的内存存储 - 生产环境应使用数据库
let analysisQueue = []
let analysisHistory = []

// 文档存储 - 使用全局变量与documents API共享
declare global {
  var generatedDocuments: any[]
}

// 初始化全局文档存储
if (!global.generatedDocuments) {
  global.generatedDocuments = []
}

// 验证GitHub URL
function validateGitHubUrl(url: string): boolean {
  const githubUrlPattern = /^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/
  return githubUrlPattern.test(url)
}

// 生成唯一ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

// 真实的分析过程 - 第一阶段实现
async function processAnalysis(analysisData: any) {
  console.log(`开始分析任务: ${analysisData.name}`)
  
  try {
    // 初始化分析引擎和文档生成器
    const engine = createAnalysisEngine()
    const documentGenerator = createDocumentGenerator()
    
    // 更新进度：开始分析
    analysisData.progress = 10
    analysisData.lastUpdated = new Date().toISOString()
    console.log('分析进度: 10% - 初始化完成')
    
    // 构建分析请求
    const request: AnalysisRequest = {
      name: analysisData.name,
      repoUrl: analysisData.repoUrl,
      branch: analysisData.branch,
      selectedAnalysis: analysisData.selectedAnalysis
    }
    
    // 执行分析
    analysisData.progress = 30
    analysisData.lastUpdated = new Date().toISOString()
    console.log('分析进度: 30% - 开始分析')
    
    const analysisResult = await engine.analyze(request)
    
    // 更新进度：分析完成
    analysisData.progress = 70
    analysisData.lastUpdated = new Date().toISOString()
    console.log('分析进度: 70% - 分析完成，开始生成文档')
    
    // 生成文档 - 支持增强分析结果
    const documents = documentGenerator.generateAnalysisReport(analysisResult)
    
    // 存储生成的文档到全局存储
    documents.forEach(doc => {
      global.generatedDocuments.push(doc)
    })
    
    // 更新分析任务状态
    analysisData.progress = 100
    analysisData.analysisStatus = 'COMPLETED'
    analysisData.completedAt = new Date().toISOString()
    analysisData.lastUpdated = new Date().toISOString()
    analysisData.documentsGenerated = documents.length
    analysisData.generatedDocuments = documents.map(doc => doc.id)
    
    // 从队列移动到历史
    const index = analysisQueue.findIndex(item => item.id === analysisData.id)
    if (index > -1) {
      analysisQueue.splice(index, 1)
      analysisHistory.push(analysisData)
    }
    
    console.log(`分析任务完成: ${analysisData.name}`)
    console.log(`生成文档数量: ${documents.length}`)
    
    return analysisData
    
  } catch (error) {
    console.error('分析过程出错:', error)
    
    // 更新错误状态
    analysisData.analysisStatus = 'FAILED'
    analysisData.error = error.message || '分析过程出错'
    analysisData.lastUpdated = new Date().toISOString()
    
    // 从队列移动到历史
    const index = analysisQueue.findIndex(item => item.id === analysisData.id)
    if (index > -1) {
      analysisQueue.splice(index, 1)
      analysisHistory.push(analysisData)
    }
    
    throw error
  }
}

// POST 请求 - 创建新的分析任务
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // 验证必需字段
    if (!body.name?.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '项目名称不能为空'
          }
        },
        { status: 400 }
      )
    }
    
    if (!body.repoUrl?.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'GitHub仓库地址不能为空'
          }
        },
        { status: 400 }
      )
    }
    
    if (!validateGitHubUrl(body.repoUrl)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '请输入有效的GitHub仓库地址'
          }
        },
        { status: 400 }
      )
    }
    
    if (!body.selectedAnalysis || body.selectedAnalysis.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '请至少选择一种分析类型'
          }
        },
        { status: 400 }
      )
    }

    // 检查是否已存在相同仓库的分析
    const existingAnalysis = [...analysisQueue, ...analysisHistory].find(
      item => item.repoUrl === body.repoUrl && item.branch === (body.branch || 'main')
    )
    
    if (existingAnalysis) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'DUPLICATE_ANALYSIS',
            message: '该仓库已存在分析任务',
            existingId: existingAnalysis.id
          }
        },
        { status: 409 }
      )
    }

    // 创建分析任务
    const analysisData = {
      id: generateId(),
      name: body.name.trim(),
      description: body.description?.trim() || '',
      repoUrl: body.repoUrl.trim(),
      branch: body.branch?.trim() || 'main',
      selectedAnalysis: body.selectedAnalysis,
      analysisStatus: 'IN_PROGRESS',
      progress: 0,
      createdAt: new Date().toISOString(),
      startedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    }

    // 添加到分析队列
    analysisQueue.push(analysisData)

    // 处理分析任务
    processAnalysis(analysisData).catch(error => {
      console.error('分析过程出错:', error)
    })

    return NextResponse.json(
      {
        success: true,
        data: {
          id: analysisData.id,
          name: analysisData.name,
          status: analysisData.analysisStatus,
          estimatedTime: `${body.selectedAnalysis.length * 8}-${body.selectedAnalysis.length * 15}分钟`
        },
        message: '分析任务已创建，正在开始分析...'
      },
      { status: 201 }
    )

  } catch (error) {
    console.error('创建分析任务失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '创建分析任务失败，请稍后重试'
        }
      },
      { status: 500 }
    )
  }
}

// GET 请求 - 获取分析任务列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    // 合并进行中和已完成的分析
    let allAnalysis = [...analysisQueue, ...analysisHistory]

    // 按状态过滤
    if (status && status !== 'all') {
      allAnalysis = allAnalysis.filter(item => {
        switch (status) {
          case 'completed':
            return item.analysisStatus === 'COMPLETED'
          case 'analyzing':
            return item.analysisStatus === 'IN_PROGRESS'
          case 'pending':
            return item.analysisStatus === 'PENDING'
          case 'failed':
            return item.analysisStatus === 'FAILED'
          default:
            return true
        }
      })
    }

    // 按创建时间降序排序
    allAnalysis.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    // 分页
    const total = allAnalysis.length
    const offset = (page - 1) * limit
    const paginatedAnalysis = allAnalysis.slice(offset, offset + limit)

    // 统计信息
    const stats = {
      total: allAnalysis.length,
      completed: allAnalysis.filter(item => item.analysisStatus === 'COMPLETED').length,
      inProgress: allAnalysis.filter(item => item.analysisStatus === 'IN_PROGRESS').length,
      failed: allAnalysis.filter(item => item.analysisStatus === 'FAILED').length,
      totalDocuments: allAnalysis
        .filter(item => item.analysisStatus === 'COMPLETED')
        .reduce((sum, item) => sum + (item.documentsGenerated || 0), 0)
    }

    return NextResponse.json({
      success: true,
      data: {
        analyses: paginatedAnalysis,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        },
        stats
      }
    })

  } catch (error) {
    console.error('获取分析任务列表失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '获取分析任务列表失败'
        }
      },
      { status: 500 }
    )
  }
}