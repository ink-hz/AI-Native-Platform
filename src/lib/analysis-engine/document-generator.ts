/**
 * 文档生成器 - 第一阶段：基础分析报告生成
 */

import { AnalysisResult } from './index'

export interface GeneratedDocument {
  id: string
  title: string
  category: string
  content: string
  tags: string[]
  readTime: string
  createdAt: string
}

/**
 * 文档生成器类
 */
export class DocumentGenerator {
  
  /**
   * 生成项目分析报告 - 支持增强分析
   */
  generateAnalysisReport(result: AnalysisResult & { enhanced?: any }): GeneratedDocument[] {
    console.log('🚀 正在生成增强版分析报告...')
    
    const documents: GeneratedDocument[] = []
    
    // 生成基础分析报告
    const basicReport = this.generateBasicAnalysisReport(result)
    documents.push(basicReport)
    
    // 如果有增强分析结果，生成增强版文档集
    if (result.enhanced) {
      console.log('📚 生成增强版文档集...')
      const { createEnhancedDocumentGenerator } = require('./enhanced-document-generator')
      const enhancedGenerator = createEnhancedDocumentGenerator()
      
      const enhancedDocs = enhancedGenerator.generateEnhancedDocumentSet(result, result.enhanced)
      
      // 添加增强版文档到文档列表
      documents.push(enhancedDocs.analysis)
      documents.push(enhancedDocs.design)
      documents.push(enhancedDocs.requirements)
      documents.push(enhancedDocs.rules)
      
      if (enhancedDocs.api) {
        documents.push(enhancedDocs.api)
      }
      
      console.log(`✅ 共生成 ${documents.length} 个文档`)
    }
    
    return documents
  }

  /**
   * 生成基础分析报告
   */
  private generateBasicAnalysisReport(result: AnalysisResult): GeneratedDocument {
    const content = this.buildAnalysisReportMarkdown(result)
    
    return {
      id: `analysis-${result.id}`,
      title: `项目分析报告`,
      category: '项目分析',
      content,
      tags: this.generateTags(result),
      readTime: this.calculateReadTime(content),
      createdAt: new Date().toISOString()
    }
  }

  /**
   * 构建分析报告Markdown内容
   */
  private buildAnalysisReportMarkdown(result: AnalysisResult): string {
    return `# ${result.projectInfo.name} - 项目分析报告

## 📋 项目概述

**项目名称**: ${result.projectInfo.name}  
**仓库地址**: ${result.projectInfo.repoUrl}  
**分支**: ${result.projectInfo.branch}  
**分析时间**: ${new Date(result.generatedAt).toLocaleString('zh-CN')}

${result.projectInfo.description ? `**项目描述**: ${result.projectInfo.description}` : ''}

## 📊 基础统计

- **总文件数**: ${result.projectInfo.totalFiles}
- **总代码行数**: ${result.projectInfo.totalLines.toLocaleString()}
- **主要编程语言**: ${result.techStack.primaryLanguage}

### 编程语言分布

${this.generateLanguageStatsTable(result.projectInfo.languages)}

## 🛠️ 技术栈分析

### 核心技术

- **主要语言**: ${result.techStack.primaryLanguage}
- **框架数量**: ${result.techStack.frameworks.length}
- **依赖包数量**: ${result.techStack.dependencies.length}

${this.generateFrameworksSection(result.techStack.frameworks)}

${this.generateDependenciesSection(result.techStack.dependencies)}

## 📁 目录结构分析

### 项目结构

\`\`\`
${this.generateDirectoryTree(result.directoryStructure.structure)}
\`\`\`

### 识别的项目模式

${this.generateProjectPatternsSection(result.directoryStructure.patterns)}

## 📈 代码质量指标

### 复杂度分析
- **平均复杂度**: ${result.codeMetrics.complexity.average.toFixed(2)}
- **最大复杂度**: ${result.codeMetrics.complexity.max}

### 可维护性
- **维护性评分**: ${result.codeMetrics.maintainability.score}/100

${this.generateMaintainabilityIssues(result.codeMetrics.maintainability.issues)}

${this.generateRecommendations(result.codeMetrics.maintainability.recommendations)}

### 文档完整性
- **README文件**: ${result.codeMetrics.documentation.hasReadme ? '✅ 存在' : '❌ 缺失'}
- **更新日志**: ${result.codeMetrics.documentation.hasChangelog ? '✅ 存在' : '❌ 缺失'}
- **文档目录**: ${result.codeMetrics.documentation.hasDocs ? '✅ 存在' : '❌ 缺失'}
- **API文档覆盖率**: ${result.codeMetrics.documentation.apiDocCoverage}%

## 💡 分析总结

### 项目亮点
${this.generateProjectHighlights(result)}

### 改进建议
${this.generateImprovementSuggestions(result)}

---

*本报告由 ZTP AI Native Platform 自动生成于 ${new Date(result.generatedAt).toLocaleString('zh-CN')}*
`
  }

  /**
   * 生成编程语言统计表格
   */
  private generateLanguageStatsTable(languages: any[]): string {
    if (!languages || languages.length === 0) {
      return '*暂无语言统计数据*'
    }

    let table = '| 语言 | 文件数 | 代码行数 | 占比 |\n'
    table += '|------|--------|----------|------|\n'
    
    languages.forEach(lang => {
      table += `| ${lang.language} | ${lang.files} | ${lang.lines.toLocaleString()} | ${lang.percentage.toFixed(1)}% |\n`
    })

    return table
  }

  /**
   * 生成框架部分
   */
  private generateFrameworksSection(frameworks: any[]): string {
    if (!frameworks || frameworks.length === 0) {
      return '### 框架和库\n\n*未检测到框架信息*\n'
    }

    let section = '### 框架和库\n\n'
    
    const groupedFrameworks = this.groupFrameworksByType(frameworks)
    
    Object.entries(groupedFrameworks).forEach(([type, items]) => {
      section += `#### ${this.getFrameworkTypeLabel(type)}\n\n`
      items.forEach(fw => {
        section += `- **${fw.name}**${fw.version ? ` (v${fw.version})` : ''}\n`
      })
      section += '\n'
    })

    return section
  }

  /**
   * 生成依赖包部分
   */
  private generateDependenciesSection(dependencies: any[]): string {
    if (!dependencies || dependencies.length === 0) {
      return '### 主要依赖\n\n*未检测到依赖信息*\n'
    }

    let section = '### 主要依赖\n\n'
    
    const runtimeDeps = dependencies.filter(dep => dep.type === 'runtime')
    const devDeps = dependencies.filter(dep => dep.type === 'dev')
    
    if (runtimeDeps.length > 0) {
      section += '#### 运行时依赖\n\n'
      runtimeDeps.slice(0, 10).forEach(dep => {
        section += `- ${dep.name} (${dep.version})\n`
      })
      if (runtimeDeps.length > 10) {
        section += `- ... 等 ${runtimeDeps.length - 10} 个依赖\n`
      }
      section += '\n'
    }
    
    if (devDeps.length > 0) {
      section += '#### 开发依赖\n\n'
      devDeps.slice(0, 5).forEach(dep => {
        section += `- ${dep.name} (${dep.version})\n`
      })
      if (devDeps.length > 5) {
        section += `- ... 等 ${devDeps.length - 5} 个开发依赖\n`
      }
      section += '\n'
    }

    return section
  }

  /**
   * 生成目录树
   */
  private generateDirectoryTree(node: any, depth: number = 0): string {
    let tree = ''
    const indent = '  '.repeat(depth)
    const icon = node.type === 'directory' ? '📁' : '📄'
    
    tree += `${indent}${icon} ${node.name}\n`
    
    if (node.children && node.children.length > 0) {
      node.children.forEach(child => {
        tree += this.generateDirectoryTree(child, depth + 1)
      })
    }
    
    return tree
  }

  /**
   * 生成项目模式部分
   */
  private generateProjectPatternsSection(patterns: any[]): string {
    if (!patterns || patterns.length === 0) {
      return '*未识别到特定项目模式*'
    }

    let section = ''
    patterns.forEach(pattern => {
      section += `- **${pattern.pattern}**: ${pattern.description} (置信度: ${(pattern.confidence * 100).toFixed(0)}%)\n`
    })

    return section
  }

  /**
   * 生成维护性问题列表
   */
  private generateMaintainabilityIssues(issues: string[]): string {
    if (!issues || issues.length === 0) {
      return '#### 发现的问题\n\n*未发现明显的维护性问题* ✅\n'
    }

    let section = '#### 发现的问题\n\n'
    issues.forEach(issue => {
      section += `- ⚠️ ${issue}\n`
    })
    section += '\n'

    return section
  }

  /**
   * 生成改进建议
   */
  private generateRecommendations(recommendations: string[]): string {
    if (!recommendations || recommendations.length === 0) {
      return ''
    }

    let section = '#### 改进建议\n\n'
    recommendations.forEach(rec => {
      section += `- 💡 ${rec}\n`
    })
    section += '\n'

    return section
  }

  /**
   * 生成项目亮点
   */
  private generateProjectHighlights(result: AnalysisResult): string {
    const highlights: string[] = []

    // 基于分析结果生成亮点
    if (result.codeMetrics.documentation.hasReadme) {
      highlights.push('项目包含详细的README文档')
    }
    
    if (result.techStack.frameworks.length > 0) {
      highlights.push(`使用了 ${result.techStack.frameworks.length} 个现代化框架`)
    }
    
    if (result.codeMetrics.maintainability.score > 70) {
      highlights.push('代码维护性评分较高')
    }

    if (highlights.length === 0) {
      return '*正在分析项目特色...*'
    }

    return highlights.map(h => `- ✨ ${h}`).join('\n')
  }

  /**
   * 生成改进建议
   */
  private generateImprovementSuggestions(result: AnalysisResult): string {
    const suggestions: string[] = []

    // 基于分析结果生成建议
    if (!result.codeMetrics.documentation.hasReadme) {
      suggestions.push('建议添加README文件，提供项目介绍和使用说明')
    }
    
    if (!result.codeMetrics.documentation.hasChangelog) {
      suggestions.push('建议添加CHANGELOG文件，记录版本变更历史')
    }
    
    if (result.codeMetrics.complexity.average > 10) {
      suggestions.push('部分代码复杂度较高，建议进行重构优化')
    }

    if (suggestions.length === 0) {
      return '*项目整体结构良好，暂无明显改进建议* ✅'
    }

    return suggestions.map(s => `- 📝 ${s}`).join('\n')
  }

  /**
   * 按类型分组框架
   */
  private groupFrameworksByType(frameworks: any[]): { [key: string]: any[] } {
    const grouped: { [key: string]: any[] } = {}
    
    frameworks.forEach(fw => {
      if (!grouped[fw.type]) {
        grouped[fw.type] = []
      }
      grouped[fw.type].push(fw)
    })

    return grouped
  }

  /**
   * 获取框架类型标签
   */
  private getFrameworkTypeLabel(type: string): string {
    const labels: { [key: string]: string } = {
      'web': 'Web框架',
      'mobile': '移动端框架',
      'desktop': '桌面应用框架',
      'backend': '后端框架',
      'testing': '测试框架',
      'build': '构建工具',
      'other': '其他工具'
    }
    
    return labels[type] || '未知类型'
  }

  /**
   * 生成标签
   */
  private generateTags(result: AnalysisResult): string[] {
    const tags: string[] = ['项目分析']
    
    // 添加主要语言标签
    if (result.techStack.primaryLanguage !== 'Unknown') {
      tags.push(result.techStack.primaryLanguage)
    }
    
    // 添加框架标签
    result.techStack.frameworks.slice(0, 3).forEach(fw => {
      tags.push(fw.name)
    })

    return tags
  }

  /**
   * 计算阅读时间
   */
  private calculateReadTime(content: string): string {
    const wordsPerMinute = 200
    const wordCount = content.length / 5 // 中英文混合，粗略估算
    const minutes = Math.ceil(wordCount / wordsPerMinute)
    
    return `${minutes}分钟`
  }
}

/**
 * 创建文档生成器实例
 */
export function createDocumentGenerator(): DocumentGenerator {
  return new DocumentGenerator()
}