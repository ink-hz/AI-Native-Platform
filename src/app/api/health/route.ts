import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // 检查数据库连接
    await prisma.$queryRaw`SELECT 1`
    
    // 检查环境变量
    const requiredEnvs = [
      'DATABASE_URL',
      'NEXTAUTH_URL', 
      'NEXTAUTH_SECRET'
    ]
    
    const missingEnvs = requiredEnvs.filter(env => !process.env[env])
    
    // Check if at least one AI service is configured
    const hasAIService = process.env.DEEPSEEK_API_KEY || process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY
    
    if (missingEnvs.length > 0) {
      return NextResponse.json({
        status: 'error',
        message: `Missing environment variables: ${missingEnvs.join(', ')}`,
        timestamp: new Date().toISOString()
      }, { status: 500 })
    }
    
    if (!hasAIService) {
      return NextResponse.json({
        status: 'warning',
        message: 'No AI service configured (DEEPSEEK_API_KEY, ANTHROPIC_API_KEY, or OPENAI_API_KEY required)',
        timestamp: new Date().toISOString()
      }, { status: 200 })
    }
    
    return NextResponse.json({
      status: 'healthy',
      message: 'Application is running properly',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      database: 'connected',
      services: {
        prisma: 'ok',
        ai_services: {
          deepseek: process.env.DEEPSEEK_API_KEY ? 'configured' : 'not_configured',
          anthropic: process.env.ANTHROPIC_API_KEY ? 'configured' : 'not_configured',
          openai: process.env.OPENAI_API_KEY ? 'configured' : 'not_configured'
        },
        auth: process.env.NEXTAUTH_SECRET ? 'configured' : 'missing'
      }
    })
  } catch (error) {
    console.error('Health check failed:', error)
    
    return NextResponse.json({
      status: 'unhealthy',
      message: 'Database connection failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 503 })
  }
}