import { NextRequest, NextResponse } from 'next/server'

interface ProjectDetail {
  id: string
  name: string
  description: string
  repoUrl: string
  branch: string
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED'
  languages: string[]
  technologies: string[]
  totalFiles?: number
  totalLines?: number
  lastAnalyzed?: string
  analysisResults: AnalysisResultDetail[]
  createdAt: string
  updatedAt: string
}

interface AnalysisResultDetail {
  id: string
  type: 'FULL_PROJECT' | 'CODE_STRUCTURE' | 'DEPENDENCY_GRAPH' | 'ARCHITECTURE_ANALYSIS'
  title: string
  summary: string
  content: string
  tags: string[]
  readTime: string
  createdAt: string
  status: 'COMPLETED' | 'FAILED'
}

// 从现有数据获取项目详情
function getProjectDetail(projectId: string): ProjectDetail | null {
  try {
    // 获取现有的分析和文档数据
    const analysisData = global.analysisQueue || []
    const analysisHistory = global.analysisHistory || []
    const documents = global.generatedDocuments || []
    
    const allAnalyses = [...analysisData, ...analysisHistory]
    
    // 查找指定的分析任务
    let targetAnalysis = allAnalyses.find(analysis => analysis.id === projectId)
    
    
    if (!targetAnalysis) {
      return null
    }
    
    // 查找相关文档
    const relatedDocs = documents.filter(doc => {
      // 基于分析任务URL匹配相关文档
      if (targetAnalysis.repoUrl.includes('CodeMockLab')) {
        return doc.title.includes('CodeMockLab') || 
               doc.tags?.includes('CodeMockLab') ||
               doc.tags?.includes('React') ||
               doc.tags?.includes('TypeScript')
      }
      return doc.tags?.some(tag => tag.includes(targetAnalysis.name))
    })
    
    // 提取技术栈信息
    const languages = new Set<string>()
    const technologies = new Set<string>()
    
    relatedDocs.forEach(doc => {
      if (doc.tags) {
        doc.tags.forEach(tag => {
          if (['TypeScript', 'JavaScript', 'Python', 'Java', 'Go', 'Rust', 'HTML', 'CSS'].includes(tag)) {
            languages.add(tag)
          } else if (['React', 'Next.js', 'Vue.js', 'Angular', 'Node.js', 'Express', 'Django'].includes(tag)) {
            technologies.add(tag)
          }
        })
      }
    })
    
    // 转换文档为分析结果
    const analysisResults: AnalysisResultDetail[] = relatedDocs.map(doc => ({
      id: doc.id,
      type: getAnalysisTypeFromCategory(doc.category),
      title: doc.title,
      summary: doc.description || doc.content?.substring(0, 300) + '...' || '',
      content: doc.content,
      tags: doc.tags || [],
      readTime: doc.readTime || '5分钟',
      createdAt: doc.createdAt,
      status: 'COMPLETED'
    }))
    
    return {
      id: targetAnalysis.id,
      name: targetAnalysis.name,
      description: targetAnalysis.description || `AI分析的${targetAnalysis.name}代码仓库`,
      repoUrl: targetAnalysis.repoUrl,
      branch: targetAnalysis.branch || 'main',
      status: targetAnalysis.analysisStatus,
      languages: Array.from(languages),
      technologies: Array.from(technologies),
      totalFiles: estimateFileCount(targetAnalysis.repoUrl),
      totalLines: estimateLineCount(targetAnalysis.repoUrl),
      lastAnalyzed: targetAnalysis.completedAt || targetAnalysis.lastUpdated,
      analysisResults: analysisResults,
      createdAt: targetAnalysis.createdAt,
      updatedAt: targetAnalysis.lastUpdated
    }
    
  } catch (error) {
    console.error('获取项目详情失败:', error)
    return null
  }
}

function getAnalysisTypeFromCategory(category: string): AnalysisResultDetail['type'] {
  switch (category) {
    case '架构分析':
      return 'ARCHITECTURE_ANALYSIS'
    case '代码结构':
      return 'CODE_STRUCTURE'
    case '依赖分析':
      return 'DEPENDENCY_GRAPH'
    default:
      return 'FULL_PROJECT'
  }
}

function estimateFileCount(repoUrl: string): number {
  return 50
}

function estimateLineCount(repoUrl: string): number {
  return 5000
}

// GET 请求 - 获取项目详情
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const projectId = params.id
    
    if (!projectId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '项目ID不能为空'
          }
        },
        { status: 400 }
      )
    }
    
    const project = getProjectDetail(projectId)
    
    if (!project) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: '项目不存在'
          }
        },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      data: project
    })
    
  } catch (error) {
    console.error('获取项目详情失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '获取项目详情失败'
        }
      },
      { status: 500 }
    )
  }
}

// 声明全局变量
declare global {
  var analysisQueue: any[]
  var analysisHistory: any[]
  var generatedDocuments: any[]
}