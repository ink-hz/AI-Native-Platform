#!/usr/bin/env node

/**
 * 导入demo文档到knowledge-base
 * 直接读取docs/demo/result目录下的markdown文件并导入到系统中
 */

const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

// API配置
const API_BASE_URL = 'http://localhost:3002/api'

// demo文档目录
const DEMO_DOCS_DIR = path.join(__dirname, '../docs/demo/result')

// 文档元数据配置
const DOCUMENT_METADATA = {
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

/**
 * 读取markdown文件
 */
function readMarkdownFile(filename) {
  const filepath = path.join(DEMO_DOCS_DIR, filename)
  if (!fs.existsSync(filepath)) {
    console.error(`❌ 文件不存在: ${filepath}`)
    return null
  }
  
  const content = fs.readFileSync(filepath, 'utf-8')
  console.log(`✅ 读取文件: ${filename} (${content.length} 字符)`)
  return content
}

/**
 * 创建文档
 */
function createDocument(filename, content) {
  const metadata = DOCUMENT_METADATA[filename]
  if (!metadata) {
    console.error(`❌ 未找到文件元数据: ${filename}`)
    return false
  }

  const document = {
    id: `ztp-demo-${filename.replace('.md', '')}-${Date.now()}`,
    title: metadata.title,
    category: metadata.category,
    content: content,
    tags: metadata.tags,
    readTime: metadata.readTime,
    createdAt: new Date().toISOString(),
    repository: 'ZTP零信任平台演示项目'
  }

  try {
    // 转义JSON字符串中的特殊字符
    const jsonData = JSON.stringify(document).replace(/"/g, '\\"').replace(/\n/g, '\\n')
    
    // 使用curl发送POST请求
    const curlCommand = `curl -s -X POST "${API_BASE_URL}/documents" \
      -H "Content-Type: application/json" \
      -d "${jsonData}"`
    
    const response = execSync(curlCommand, { encoding: 'utf8' })
    const result = JSON.parse(response)
    
    if (result.success) {
      console.log(`✅ 成功创建文档: ${metadata.title}`)
      return true
    } else {
      console.error(`❌ 创建文档失败: ${metadata.title}`)
      console.error('错误信息:', result.error)
      return false
    }
  } catch (error) {
    console.error(`❌ 创建文档出错: ${metadata.title}`)
    console.error('错误:', error.message)
    return false
  }
}

/**
 * 主函数
 */
function main() {
  console.log('🚀 开始导入demo文档到knowledge-base...')
  console.log(`📁 文档目录: ${DEMO_DOCS_DIR}`)
  console.log('')

  // 检查目录是否存在
  if (!fs.existsSync(DEMO_DOCS_DIR)) {
    console.error(`❌ 目录不存在: ${DEMO_DOCS_DIR}`)
    process.exit(1)
  }

  // 获取所有markdown文件
  const files = Object.keys(DOCUMENT_METADATA)
  console.log(`📚 找到 ${files.length} 个文档待导入:`)
  files.forEach((file, index) => {
    console.log(`  ${index + 1}. ${file} - ${DOCUMENT_METADATA[file].title}`)
  })
  console.log('')

  // 导入统计
  let successCount = 0
  let failedCount = 0

  // 逐个导入文档
  for (const filename of files) {
    console.log(`\n📄 处理文档: ${filename}`)
    console.log('─'.repeat(50))

    // 读取文件内容
    const content = readMarkdownFile(filename)
    if (!content) {
      failedCount++
      continue
    }

    // 创建文档
    const success = createDocument(filename, content)
    if (success) {
      successCount++
    } else {
      failedCount++
    }
  }

  // 输出统计结果
  console.log('\n' + '='.repeat(50))
  console.log('📊 导入统计:')
  console.log(`  ✅ 成功: ${successCount} 个文档`)
  console.log(`  ❌ 失败: ${failedCount} 个文档`)
  console.log('='.repeat(50))

  if (successCount > 0) {
    console.log('\n🎉 文档导入完成!')
    console.log('🌐 访问 http://localhost:3002/knowledge-base 查看文档')
    
    // 获取并显示所有文档
    try {
      const response = execSync(`curl -s "${API_BASE_URL}/documents"`, { encoding: 'utf8' })
      const result = JSON.parse(response)
      
      if (result.success && result.data) {
        console.log(`\n📚 当前系统中共有 ${result.data.length} 个文档`)
      }
    } catch (error) {
      console.error('获取文档列表失败:', error.message)
    }
  } else {
    console.error('\n❌ 没有成功导入任何文档')
    process.exit(1)
  }
}

// 错误处理
process.on('unhandledRejection', (error) => {
  console.error('❌ 未处理的错误:', error)
  process.exit(1)
})

// 执行主函数
try {
  main()
} catch (error) {
  console.error('❌ 执行失败:', error)
  process.exit(1)
}