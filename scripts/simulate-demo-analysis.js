/**
 * 模拟演示数据的分析流程测试脚本
 * 直接调用API创建分析任务，使用模拟的GitHub仓库
 */

const fetch = require('node-fetch')

const API_BASE = 'http://localhost:3002'

async function simulateDemoAnalysis() {
  console.log('🎯 开始模拟演示数据的增强分析...')
  
  try {
    // 1. 创建分析任务
    console.log('📝 创建分析任务...')
    
    const analysisRequest = {
      name: 'ZTP智能开发平台演示项目',
      description: '基于AI技术的智能开发基础设施平台，提供代码分析、架构设计、需求推理等核心能力',
      repoUrl: 'https://github.com/microsoft/vscode', // 使用真实的GitHub仓库作为演示
      branch: 'main',
      selectedAnalysis: ['architecture', 'code-structure', 'api-docs', 'requirements']
    }
    
    const createResponse = await fetch(`${API_BASE}/api/analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(analysisRequest)
    })
    
    if (!createResponse.ok) {
      const errorData = await createResponse.json()
      throw new Error(`创建分析任务失败: ${errorData.error?.message || errorData.message}`)
    }
    
    const createResult = await createResponse.json()
    console.log('✅ 分析任务创建成功:', createResult.data)
    
    const taskId = createResult.data.id
    
    // 2. 监控分析进度
    console.log('⏱️  监控分析进度...')
    
    let analysisComplete = false
    let attempts = 0
    const maxAttempts = 30 // 最多等待5分钟
    
    while (!analysisComplete && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 10000)) // 等待10秒
      attempts++
      
      // 获取分析状态
      const statusResponse = await fetch(`${API_BASE}/api/analysis?status=all`)
      
      if (statusResponse.ok) {
        const statusData = await statusResponse.json()
        const currentTask = statusData.data.analyses.find(task => task.id === taskId)
        
        if (currentTask) {
          console.log(`📊 分析进度: ${currentTask.progress || 0}% - ${currentTask.analysisStatus}`)
          
          if (currentTask.analysisStatus === 'COMPLETED') {
            analysisComplete = true
            console.log('✅ 分析完成!')
            console.log(`📚 生成文档数量: ${currentTask.documentsGenerated || 0}`)
          } else if (currentTask.analysisStatus === 'FAILED') {
            throw new Error('分析任务失败')
          }
        }
      }
    }
    
    if (!analysisComplete) {
      throw new Error('分析任务超时')
    }
    
    // 3. 获取生成的文档列表
    console.log('📖 获取生成的文档...')
    
    const documentsResponse = await fetch(`${API_BASE}/api/documents`)
    
    if (documentsResponse.ok) {
      const documentsData = await documentsResponse.json()
      const documents = documentsData.data.documents
      
      console.log(`📚 共发现 ${documents.length} 个文档:`)
      
      documents.forEach((doc, index) => {
        console.log(`${index + 1}. ${doc.title} (${doc.category})`)
        console.log(`   📏 阅读时间: ${doc.readTime}`)
        console.log(`   🏷️  标签: ${doc.tags.join(', ')}`)
        console.log(`   📅 更新时间: ${doc.lastUpdated}`)
        console.log('')
      })
      
      // 4. 展示第一个增强分析文档的部分内容
      if (documents.length > 0) {
        const firstDoc = documents.find(doc => doc.title.includes('深度架构分析')) || documents[0]
        
        console.log('📄 预览增强分析文档片段:')
        console.log('=' * 60)
        console.log(`标题: ${firstDoc.title}`)
        console.log('内容预览:')
        console.log(firstDoc.description.substring(0, 300) + '...')
        console.log('=' * 60)
      }
    }
    
    console.log('🎉 演示数据分析完成!')
    console.log(`🌐 访问 http://localhost:3002/knowledge-base 查看完整文档`)
    
  } catch (error) {
    console.error('❌ 演示分析失败:', error.message)
    process.exit(1)
  }
}

// 执行演示
if (require.main === module) {
  simulateDemoAnalysis()
    .then(() => {
      console.log('✨ 演示完成!')
      process.exit(0)
    })
    .catch((error) => {
      console.error('💥 演示失败:', error)
      process.exit(1)
    })
}

module.exports = { simulateDemoAnalysis }