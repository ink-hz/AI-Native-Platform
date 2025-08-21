import { NextRequest, NextResponse } from 'next/server'

// 从内存存储获取分析任务
const getAnalysisById = (id: string) => {
  // 在实际应用中，这里会查询数据库
  // 目前从内存存储查找
  
  // 这里需要导入全局的 analysisQueue 和 analysisHistory
  // 为了简化，返回 null，表示需要从数据库查询
  
  return null
}

// GET 请求 - 获取特定分析任务详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_ID',
            message: '分析任务ID不能为空'
          }
        },
        { status: 400 }
      )
    }

    const analysis = getAnalysisById(id)
    
    if (!analysis) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'ANALYSIS_NOT_FOUND',
            message: '分析任务不存在'
          }
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: analysis
    })

  } catch (error) {
    console.error('获取分析任务详情失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '获取分析任务详情失败'
        }
      },
      { status: 500 }
    )
  }
}

// DELETE 请求 - 取消或删除分析任务
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_ID',
            message: '分析任务ID不能为空'
          }
        },
        { status: 400 }
      )
    }

    const analysis = getAnalysisById(id)
    
    if (!analysis) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'ANALYSIS_NOT_FOUND',
            message: '分析任务不存在'
          }
        },
        { status: 404 }
      )
    }

    // 检查是否可以取消
    if (analysis.analysisStatus === 'COMPLETED') {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'CANNOT_DELETE_COMPLETED',
            message: '已完成的分析任务不能删除'
          }
        },
        { status: 400 }
      )
    }

    // 在实际应用中，这里会取消正在进行的分析任务并从数据库删除
    // 模拟取消操作
    console.log(`取消分析任务: ${id}`)

    return NextResponse.json({
      success: true,
      message: '分析任务已取消'
    })

  } catch (error) {
    console.error('取消分析任务失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '取消分析任务失败'
        }
      },
      { status: 500 }
    )
  }
}

// PATCH 请求 - 更新分析任务（重新分析等）
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_ID',
            message: '分析任务ID不能为空'
          }
        },
        { status: 400 }
      )
    }

    const analysis = getAnalysisById(id)
    
    if (!analysis) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'ANALYSIS_NOT_FOUND',
            message: '分析任务不存在'
          }
        },
        { status: 404 }
      )
    }

    // 处理重新分析请求
    if (body.action === 'restart') {
      if (analysis.analysisStatus === 'IN_PROGRESS') {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'ANALYSIS_IN_PROGRESS',
              message: '分析任务正在进行中，无法重新开始'
            }
          },
          { status: 400 }
        )
      }

      // 在实际应用中，这里会重新启动分析任务
      console.log(`重新开始分析任务: ${id}`)

      return NextResponse.json({
        success: true,
        message: '分析任务已重新开始',
        data: {
          ...analysis,
          analysisStatus: 'IN_PROGRESS',
          progress: 0,
          restartedAt: new Date().toISOString()
        }
      })
    }

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INVALID_ACTION',
          message: '不支持的操作'
        }
      },
      { status: 400 }
    )

  } catch (error) {
    console.error('更新分析任务失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: '更新分析任务失败'
        }
      },
      { status: 500 }
    )
  }
}