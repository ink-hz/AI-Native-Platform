import { NextRequest, NextResponse } from 'next/server'

// 模拟项目数据 - 基于分析结果推断
// 在生产环境中应该从 Prisma 数据库获取
interface ProjectData {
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
  analysisResults: AnalysisResultData[]
  createdAt: string
  updatedAt: string
}

interface AnalysisResultData {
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

// 从现有分析数据获取项目信息
function getProjectsFromAnalysisData(): ProjectData[] {
  try {
    // 获取现有的分析任务
    const analysisData = global.analysisQueue || []
    const analysisHistory = global.analysisHistory || []
    const documents = global.generatedDocuments || []
    
    const allAnalyses = [...analysisData, ...analysisHistory]
    const projectsMap = new Map<string, ProjectData>()
    
    // 基于分析任务构建项目数据
    allAnalyses.forEach(analysis => {
      const projectKey = `${analysis.repoUrl}_${analysis.branch || 'main'}`
      
      if (!projectsMap.has(projectKey)) {
        // 从文档中提取技术栈信息
        const relatedDocs = documents.filter(doc => 
          doc.tags?.some(tag => 
            analysis.repoUrl.includes('CodeMockLab') && tag.includes('CodeMockLab')
          ) || 
          (analysis.repoUrl.includes('CodeMockLab') && doc.title.includes('CodeMockLab'))
        )
        
        const languages = new Set<string>()
        const technologies = new Set<string>()
        
        relatedDocs.forEach(doc => {
          if (doc.tags) {
            doc.tags.forEach(tag => {
              if (['TypeScript', 'JavaScript', 'Python', 'Java', 'Go', 'Rust', 'HTML', 'CSS'].includes(tag)) {
                languages.add(tag)
              } else if (['React', 'Next.js', 'Vue.js', 'Angular', 'Node.js', 'Express', 'Django', 'Spring'].includes(tag)) {
                technologies.add(tag)
              }
            })
          }
        })
        
        // 转换文档为分析结果
        const analysisResults: AnalysisResultData[] = relatedDocs.map(doc => ({
          id: doc.id,
          type: getAnalysisTypeFromCategory(doc.category),
          title: doc.title,
          summary: doc.description || doc.content?.substring(0, 200) + '...' || '',
          content: doc.content,
          tags: doc.tags || [],
          readTime: doc.readTime || '5分钟',
          createdAt: doc.createdAt,
          status: 'COMPLETED'
        }))
        
        projectsMap.set(projectKey, {
          id: analysis.id,
          name: analysis.name,
          description: analysis.description || `AI分析的${analysis.name}代码仓库`,
          repoUrl: analysis.repoUrl,
          branch: analysis.branch || 'main',
          status: analysis.analysisStatus,
          languages: Array.from(languages),
          technologies: Array.from(technologies),
          totalFiles: estimateFileCount(analysis.repoUrl),
          totalLines: estimateLineCount(analysis.repoUrl),
          lastAnalyzed: analysis.completedAt || analysis.lastUpdated,
          analysisResults: analysisResults,
          createdAt: analysis.createdAt,
          updatedAt: analysis.lastUpdated
        })
      }
    })
    
    
    return Array.from(projectsMap.values())
  } catch (error) {
    console.error('获取项目数据失败:', error)
    return []
  }
}

function getAnalysisTypeFromCategory(category: string): AnalysisResultData['type'] {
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
  return 50 // 默认估算
}

function estimateLineCount(repoUrl: string): number {
  // 基于已知仓库返回代码行数估算
  if (repoUrl.includes('CodeMockLab')) return 18918
  return 5000 // 默认估算
}

// GET 请求 - 获取所有项目
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    
    let projects = getProjectsFromAnalysisData()
    
    // 按状态过滤
    if (status && status !== 'all') {
      projects = projects.filter(project => {
        switch (status) {
          case 'completed':
            return project.status === 'COMPLETED'
          case 'analyzing':
            return project.status === 'IN_PROGRESS'
          case 'pending':
            return project.status === 'PENDING'
          case 'failed':
            return project.status === 'FAILED'
          default:
            return true
        }
      })
    }
    
    // 按搜索词过滤
    if (search) {
      const searchLower = search.toLowerCase()
      projects = projects.filter(project =>
        project.name.toLowerCase().includes(searchLower) ||
        project.description.toLowerCase().includes(searchLower) ||
        project.repoUrl.toLowerCase().includes(searchLower) ||
        project.languages.some(lang => lang.toLowerCase().includes(searchLower)) ||
        project.technologies.some(tech => tech.toLowerCase().includes(searchLower))
      )
    }
    
    // 按更新时间降序排序
    projects.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    
    // 分页
    const total = projects.length
    const offset = (page - 1) * limit
    const paginatedProjects = projects.slice(offset, offset + limit)
    
    // 统计信息
    const stats = {
      totalProjects: projects.length,
      completedProjects: projects.filter(p => p.status === 'COMPLETED').length,
      inProgressProjects: projects.filter(p => p.status === 'IN_PROGRESS').length,
      totalDocuments: projects.reduce((sum, p) => sum + p.analysisResults.length, 0),
      totalLanguages: new Set(projects.flatMap(p => p.languages)).size,
      totalTechnologies: new Set(projects.flatMap(p => p.technologies)).size
    }
    
    return NextResponse.json({
      success: true,
      data: {
        projects: paginatedProjects,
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
    console.error('获取项目列表失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '获取项目列表失败'
        }
      },
      { status: 500 }
    )
  }
}

// 声明全局变量以便访问分析数据
declare global {
  var analysisQueue: any[]
  var analysisHistory: any[]
  var generatedDocuments: any[]
}