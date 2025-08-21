import { NextRequest, NextResponse } from 'next/server'

// 声明全局变量
declare global {
  var generatedDocuments: any[]
}

// 获取调试信息的API
export async function GET(request: NextRequest) {
  try {
    // 这里需要引用分析API中的存储变量
    // 由于无法直接访问其他模块的变量，我们使用全局变量
    const debugInfo = {
      timestamp: new Date().toISOString(),
      generatedDocuments: global.generatedDocuments || [],
      documentCount: (global.generatedDocuments || []).length,
      memoryStats: {
        heapUsed: process.memoryUsage().heapUsed,
        heapTotal: process.memoryUsage().heapTotal
      }
    }

    return NextResponse.json({
      success: true,
      data: debugInfo
    })

  } catch (error) {
    console.error('Debug API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'DEBUG_ERROR',
          message: error.message || '调试信息获取失败'
        }
      },
      { status: 500 }
    )
  }
}