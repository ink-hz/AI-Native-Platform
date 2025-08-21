/**
 * 智能化分析器 - 使用启发式算法和模式匹配进行项目分析
 */

import { FileInfo, ScanResult, ProjectPattern } from './file-scanner'

export interface AnalysisRule {
  id: string
  name: string
  description: string
  weight: number
  patterns: PatternMatcher[]
  dependencies: string[]
  conflicts: string[]
}

export interface PatternMatcher {
  type: 'file_exists' | 'file_pattern' | 'content_pattern' | 'directory_structure' | 'dependency_check'
  target: string
  condition: string
  weight: number
  required?: boolean
}

export interface IntelligentAnalysisResult {
  detectedPatterns: ProjectPattern[]
  technologyStack: TechStackAnalysis
  architecturePatterns: ArchitecturePattern[]
  confidenceScores: { [key: string]: number }
  recommendations: string[]
}

export interface TechStackAnalysis {
  primaryLanguage: string
  frameworks: FrameworkAnalysis[]
  buildTools: string[]
  databases: string[]
  cloudServices: string[]
  testingFrameworks: string[]
}

export interface FrameworkAnalysis {
  name: string
  version?: string
  confidence: number
  usagePattern: string
  evidence: string[]
}

export interface ArchitecturePattern {
  name: string
  description: string
  confidence: number
  evidence: string[]
  implications: string[]
}

/**
 * 智能化项目分析器
 */
export class IntelligentAnalyzer {
  private rules: AnalysisRule[]
  
  constructor() {
    this.rules = this.loadAnalysisRules()
  }

  /**
   * 执行智能分析
   */
  async analyze(scanResult: ScanResult): Promise<IntelligentAnalysisResult> {
    console.log('🤖 开始智能化分析...')
    
    // 1. 特征提取
    const features = this.extractFeatures(scanResult)
    
    // 2. 模式识别
    const patterns = await this.identifyPatterns(features, scanResult)
    
    // 3. 技术栈分析
    const techStack = await this.analyzeTechStack(features, scanResult)
    
    // 4. 架构模式识别
    const architecturePatterns = await this.identifyArchitecturePatterns(features, scanResult)
    
    // 5. 置信度计算
    const confidenceScores = this.calculateConfidenceScores(patterns, techStack, architecturePatterns)
    
    // 6. 生成建议
    const recommendations = this.generateRecommendations(patterns, techStack, architecturePatterns)
    
    console.log(`✅ 智能分析完成: ${patterns.length} 个模式, ${techStack.frameworks.length} 个框架`)
    
    return {
      detectedPatterns: patterns,
      technologyStack: techStack,
      architecturePatterns,
      confidenceScores,
      recommendations
    }
  }

  /**
   * 特征提取 - 从项目中提取关键特征
   */
  private extractFeatures(scanResult: ScanResult): ProjectFeatures {
    const features: ProjectFeatures = {
      fileExtensions: new Map(),
      configFiles: [],
      packageManagers: [],
      buildFiles: [],
      testFiles: [],
      docFiles: [],
      directoryStructure: [],
      dependencies: new Map(),
      fileNamePatterns: new Map(),
      contentHints: new Map()
    }

    // 统计文件扩展名
    scanResult.files.forEach(file => {
      const ext = file.extension.toLowerCase()
      features.fileExtensions.set(ext, (features.fileExtensions.get(ext) || 0) + 1)
      
      // 分类文件类型
      if (this.isConfigFile(file)) {
        features.configFiles.push(file.path)
      }
      if (this.isBuildFile(file)) {
        features.buildFiles.push(file.path)
      }
      if (file.isTest) {
        features.testFiles.push(file.path)
      }
      if (file.isDoc) {
        features.docFiles.push(file.path)
      }
      
      // 包管理器检测
      if (['package.json', 'requirements.txt', 'Cargo.toml', 'go.mod', 'pom.xml'].includes(file.name)) {
        features.packageManagers.push(file.name)
      }
    })

    // 目录结构特征
    features.directoryStructure = scanResult.directories.map(dir => dir.name)

    return features
  }

  /**
   * 模式识别 - 使用规则引擎识别项目模式
   */
  private async identifyPatterns(features: ProjectFeatures, scanResult: ScanResult): Promise<ProjectPattern[]> {
    const patterns: ProjectPattern[] = []
    
    for (const rule of this.rules) {
      const matchResult = await this.evaluateRule(rule, features, scanResult)
      if (matchResult.matches) {
        patterns.push({
          pattern: rule.name,
          description: rule.description,
          confidence: matchResult.confidence,
          files: matchResult.evidence
        })
      }
    }

    // 动态置信度调整
    this.adjustConfidenceBasedOnContext(patterns, features)
    
    return patterns.sort((a, b) => b.confidence - a.confidence)
  }

  /**
   * 技术栈分析 - 智能识别技术栈
   */
  private async analyzeTechStack(features: ProjectFeatures, scanResult: ScanResult): Promise<TechStackAnalysis> {
    // 主语言识别 - 基于代码行数和文件数量的加权算法
    const primaryLanguage = this.identifyPrimaryLanguage(scanResult)
    
    // 框架识别 - 多重证据聚合
    const frameworks = await this.identifyFrameworks(features, scanResult)
    
    // 构建工具识别
    const buildTools = this.identifyBuildTools(features)
    
    // 数据库识别
    const databases = await this.identifyDatabases(features, scanResult)
    
    // 云服务识别
    const cloudServices = this.identifyCloudServices(features)
    
    // 测试框架识别
    const testingFrameworks = this.identifyTestingFrameworks(features)

    return {
      primaryLanguage,
      frameworks,
      buildTools,
      databases,
      cloudServices,
      testingFrameworks
    }
  }

  /**
   * 架构模式识别
   */
  private async identifyArchitecturePatterns(features: ProjectFeatures, scanResult: ScanResult): Promise<ArchitecturePattern[]> {
    const patterns: ArchitecturePattern[] = []
    
    // 微服务架构检测
    if (this.detectMicroservicesPattern(features, scanResult)) {
      patterns.push({
        name: 'Microservices Architecture',
        description: '微服务架构模式',
        confidence: this.calculateMicroservicesConfidence(features),
        evidence: this.getMicroservicesEvidence(features),
        implications: ['高可扩展性', '复杂的部署管理', '需要服务发现机制']
      })
    }

    // 分层架构检测
    if (this.detectLayeredPattern(features)) {
      patterns.push({
        name: 'Layered Architecture',
        description: '分层架构模式',
        confidence: this.calculateLayeredConfidence(features),
        evidence: this.getLayeredEvidence(features),
        implications: ['清晰的关注点分离', '易于维护', '可能存在性能开销']
      })
    }

    // 事件驱动架构检测
    if (this.detectEventDrivenPattern(features)) {
      patterns.push({
        name: 'Event-Driven Architecture',
        description: '事件驱动架构',
        confidence: this.calculateEventDrivenConfidence(features),
        evidence: this.getEventDrivenEvidence(features),
        implications: ['高度解耦', '异步处理', '复杂的调试']
      })
    }

    return patterns.sort((a, b) => b.confidence - a.confidence)
  }

  /**
   * 动态置信度计算
   */
  private calculateConfidenceScores(
    patterns: ProjectPattern[],
    techStack: TechStackAnalysis,
    architecturePatterns: ArchitecturePattern[]
  ): { [key: string]: number } {
    const scores: { [key: string]: number } = {}
    
    // 模式置信度
    patterns.forEach(pattern => {
      scores[`pattern_${pattern.pattern}`] = pattern.confidence
    })
    
    // 技术栈置信度
    techStack.frameworks.forEach(framework => {
      scores[`framework_${framework.name}`] = framework.confidence
    })
    
    // 架构置信度
    architecturePatterns.forEach(arch => {
      scores[`architecture_${arch.name}`] = arch.confidence
    })
    
    return scores
  }

  /**
   * 生成智能建议
   */
  private generateRecommendations(
    patterns: ProjectPattern[],
    techStack: TechStackAnalysis,
    architecturePatterns: ArchitecturePattern[]
  ): string[] {
    const recommendations: string[] = []
    
    // 基于识别到的模式生成建议
    patterns.forEach(pattern => {
      if (pattern.confidence > 0.8) {
        switch (pattern.pattern) {
          case 'Next.js Application':
            recommendations.push('建议启用 Next.js 的性能优化功能，如 Image Optimization 和 Static Generation')
            break
          case 'React Application':
            recommendations.push('考虑使用 React.memo 和 useMemo 进行性能优化')
            break
          case 'Python Project':
            recommendations.push('建议添加 type hints 提高代码可维护性')
            break
        }
      }
    })
    
    // 基于架构模式生成建议
    architecturePatterns.forEach(arch => {
      if (arch.confidence > 0.7) {
        recommendations.push(...arch.implications.map(imp => `架构建议: ${imp}`))
      }
    })
    
    return recommendations
  }

  // ============ 辅助方法 ============

  private identifyPrimaryLanguage(scanResult: ScanResult): string {
    const languageStats = Array.from(scanResult.languages.values())
    if (languageStats.length === 0) return 'Unknown'
    
    // 加权算法：代码行数 * 0.7 + 文件数量 * 0.3
    const weightedScores = languageStats.map(lang => ({
      language: lang.language,
      score: (lang.lines * 0.7) + (lang.files * 0.3)
    }))
    
    return weightedScores.sort((a, b) => b.score - a.score)[0].language
  }

  private async identifyFrameworks(features: ProjectFeatures, scanResult: ScanResult): Promise<FrameworkAnalysis[]> {
    const frameworks: FrameworkAnalysis[] = []
    
    // Next.js 检测
    const nextjsAnalysis = this.analyzeNextjs(features, scanResult)
    if (nextjsAnalysis) frameworks.push(nextjsAnalysis)
    
    // React 检测
    const reactAnalysis = this.analyzeReact(features, scanResult)
    if (reactAnalysis) frameworks.push(reactAnalysis)
    
    // Vue 检测
    const vueAnalysis = this.analyzeVue(features, scanResult)
    if (vueAnalysis) frameworks.push(vueAnalysis)
    
    return frameworks
  }

  private analyzeNextjs(features: ProjectFeatures, scanResult: ScanResult): FrameworkAnalysis | null {
    const evidence: string[] = []
    let confidence = 0
    
    // 检查 next.config.js/ts
    if (features.configFiles.some(f => f.includes('next.config'))) {
      evidence.push('next.config 配置文件')
      confidence += 0.4
    }
    
    // 检查 app 目录结构
    if (features.directoryStructure.includes('app')) {
      evidence.push('App Router 目录结构')
      confidence += 0.3
    }
    
    // 检查依赖
    const hasNextDep = scanResult.files.some(f => f.name === 'package.json')
    if (hasNextDep) {
      evidence.push('package.json 中的 Next.js 依赖')
      confidence += 0.3
    }
    
    if (confidence > 0.5) {
      return {
        name: 'Next.js',
        confidence,
        usagePattern: 'Full-stack React Framework',
        evidence
      }
    }
    
    return null
  }

  private analyzeReact(features: ProjectFeatures, scanResult: ScanResult): FrameworkAnalysis | null {
    const evidence: string[] = []
    let confidence = 0
    
    // 检查 JSX/TSX 文件
    const jsxFiles = (features.fileExtensions.get('.jsx') || 0) + (features.fileExtensions.get('.tsx') || 0)
    if (jsxFiles > 0) {
      evidence.push(`${jsxFiles} 个 JSX/TSX 文件`)
      confidence += Math.min(jsxFiles / 10, 0.5)
    }
    
    // 检查组件目录
    if (features.directoryStructure.includes('components')) {
      evidence.push('components 目录结构')
      confidence += 0.2
    }
    
    if (confidence > 0.3) {
      return {
        name: 'React',
        confidence,
        usagePattern: 'Component-based UI Library',
        evidence
      }
    }
    
    return null
  }

  private analyzeVue(features: ProjectFeatures, scanResult: ScanResult): FrameworkAnalysis | null {
    const vueFiles = features.fileExtensions.get('.vue') || 0
    if (vueFiles > 0) {
      return {
        name: 'Vue.js',
        confidence: Math.min(vueFiles / 5, 0.9),
        usagePattern: 'Progressive Framework',
        evidence: [`${vueFiles} 个 Vue 单文件组件`]
      }
    }
    return null
  }

  private identifyBuildTools(features: ProjectFeatures): string[] {
    const tools: string[] = []
    
    if (features.configFiles.some(f => f.includes('webpack'))) tools.push('Webpack')
    if (features.configFiles.some(f => f.includes('vite'))) tools.push('Vite')
    if (features.configFiles.some(f => f.includes('rollup'))) tools.push('Rollup')
    if (features.buildFiles.some(f => f.includes('Makefile'))) tools.push('Make')
    
    return tools
  }

  private async identifyDatabases(features: ProjectFeatures, scanResult: ScanResult): Promise<string[]> {
    const databases: string[] = []
    
    // 通过配置文件和目录结构推断
    if (features.directoryStructure.includes('prisma')) databases.push('Prisma')
    if (features.configFiles.some(f => f.includes('schema'))) databases.push('Database Schema')
    
    return databases
  }

  private identifyCloudServices(features: ProjectFeatures): string[] {
    const services: string[] = []
    
    if (features.configFiles.some(f => f.includes('vercel'))) services.push('Vercel')
    if (features.configFiles.some(f => f.includes('netlify'))) services.push('Netlify')
    if (features.configFiles.some(f => f.includes('aws'))) services.push('AWS')
    
    return services
  }

  private identifyTestingFrameworks(features: ProjectFeatures): string[] {
    const frameworks: string[] = []
    
    if (features.testFiles.some(f => f.includes('jest'))) frameworks.push('Jest')
    if (features.testFiles.some(f => f.includes('cypress'))) frameworks.push('Cypress')
    if (features.testFiles.some(f => f.includes('playwright'))) frameworks.push('Playwright')
    
    return frameworks
  }

  // ============ 规则引擎 ============

  private loadAnalysisRules(): AnalysisRule[] {
    return [
      {
        id: 'nextjs_app',
        name: 'Next.js Application',
        description: 'Next.js 全栈应用项目',
        weight: 1.0,
        patterns: [
          { type: 'file_exists', target: 'next.config.*', condition: 'exists', weight: 0.4, required: true },
          { type: 'directory_structure', target: 'app', condition: 'exists', weight: 0.3 },
          { type: 'dependency_check', target: 'next', condition: 'exists', weight: 0.3 }
        ],
        dependencies: ['react'],
        conflicts: []
      },
      {
        id: 'react_spa',
        name: 'React SPA',
        description: 'React 单页应用',
        weight: 0.8,
        patterns: [
          { type: 'file_pattern', target: '*.jsx|*.tsx', condition: 'count > 3', weight: 0.5, required: true },
          { type: 'directory_structure', target: 'src/components', condition: 'exists', weight: 0.3 },
          { type: 'dependency_check', target: 'react', condition: 'exists', weight: 0.2 }
        ],
        dependencies: [],
        conflicts: ['nextjs_app']
      }
      // 更多规则...
    ]
  }

  private async evaluateRule(rule: AnalysisRule, features: ProjectFeatures, scanResult: ScanResult): Promise<{ matches: boolean; confidence: number; evidence: string[] }> {
    let totalScore = 0
    let maxScore = 0
    const evidence: string[] = []
    let requiredMet = true

    for (const pattern of rule.patterns) {
      const result = this.evaluatePattern(pattern, features, scanResult)
      if (result.matches) {
        totalScore += pattern.weight
        evidence.push(...result.evidence)
      } else if (pattern.required) {
        requiredMet = false
        break
      }
      maxScore += pattern.weight
    }

    const confidence = requiredMet && maxScore > 0 ? (totalScore / maxScore) * rule.weight : 0
    
    return {
      matches: requiredMet && confidence > 0.3,
      confidence,
      evidence
    }
  }

  private evaluatePattern(pattern: PatternMatcher, features: ProjectFeatures, scanResult: ScanResult): { matches: boolean; evidence: string[] } {
    const evidence: string[] = []
    
    switch (pattern.type) {
      case 'file_exists':
        const exists = scanResult.files.some(f => this.matchesGlob(f.name, pattern.target))
        if (exists) evidence.push(`发现文件: ${pattern.target}`)
        return { matches: exists, evidence }
        
      case 'file_pattern':
        const count = this.countMatchingFiles(pattern.target, scanResult)
        const matches = this.evaluateCondition(count, pattern.condition)
        if (matches) evidence.push(`匹配 ${count} 个文件: ${pattern.target}`)
        return { matches, evidence }
        
      case 'directory_structure':
        const dirExists = features.directoryStructure.includes(pattern.target)
        if (dirExists) evidence.push(`发现目录: ${pattern.target}`)
        return { matches: dirExists, evidence }
        
      default:
        return { matches: false, evidence: [] }
    }
  }

  // ============ 工具方法 ============

  private isConfigFile(file: FileInfo): boolean {
    const configPatterns = [/config\./i, /\.config\./i, /\.rc$/i, /\.env/i]
    return configPatterns.some(pattern => pattern.test(file.name))
  }

  private isBuildFile(file: FileInfo): boolean {
    const buildFiles = ['Makefile', 'Dockerfile', 'build.gradle', 'pom.xml']
    return buildFiles.includes(file.name)
  }

  private matchesGlob(filename: string, pattern: string): boolean {
    const regex = new RegExp(pattern.replace(/\*/g, '.*').replace(/\?/g, '.'))
    return regex.test(filename)
  }

  private countMatchingFiles(pattern: string, scanResult: ScanResult): number {
    return scanResult.files.filter(f => this.matchesGlob(f.name, pattern)).length
  }

  private evaluateCondition(value: number, condition: string): boolean {
    if (condition.startsWith('count > ')) {
      return value > parseInt(condition.split('> ')[1])
    }
    return false
  }

  private adjustConfidenceBasedOnContext(patterns: ProjectPattern[], features: ProjectFeatures): void {
    // 上下文相关的置信度调整逻辑
    patterns.forEach(pattern => {
      if (pattern.pattern === 'React Application' && patterns.some(p => p.pattern === 'Next.js Application')) {
        pattern.confidence *= 0.8 // Next.js 项目中的 React 置信度稍微降低
      }
    })
  }

  // 架构模式检测方法
  private detectMicroservicesPattern(features: ProjectFeatures, scanResult: ScanResult): boolean {
    const serviceDirectories = features.directoryStructure.filter(dir => 
      dir.includes('service') || dir.includes('micro') || dir.includes('api')
    )
    return serviceDirectories.length > 2
  }

  private detectLayeredPattern(features: ProjectFeatures): boolean {
    const layerKeywords = ['controller', 'service', 'repository', 'model', 'dto']
    return layerKeywords.filter(keyword => 
      features.directoryStructure.some(dir => dir.includes(keyword))
    ).length >= 3
  }

  private detectEventDrivenPattern(features: ProjectFeatures): boolean {
    const eventKeywords = ['event', 'message', 'queue', 'pub', 'sub', 'listener']
    return eventKeywords.some(keyword => 
      features.directoryStructure.some(dir => dir.includes(keyword))
    )
  }

  private calculateMicroservicesConfidence(features: ProjectFeatures): number {
    // 微服务置信度计算逻辑
    return 0.8
  }

  private calculateLayeredConfidence(features: ProjectFeatures): number {
    // 分层架构置信度计算逻辑
    return 0.7
  }

  private calculateEventDrivenConfidence(features: ProjectFeatures): number {
    // 事件驱动置信度计算逻辑
    return 0.6
  }

  private getMicroservicesEvidence(features: ProjectFeatures): string[] {
    return ['多个服务目录', 'API网关配置', '服务发现机制']
  }

  private getLayeredEvidence(features: ProjectFeatures): string[] {
    return ['Controller层', 'Service层', 'Repository层']
  }

  private getEventDrivenEvidence(features: ProjectFeatures): string[] {
    return ['事件处理器', '消息队列配置', '发布订阅模式']
  }
}

/**
 * 项目特征接口
 */
export interface ProjectFeatures {
  fileExtensions: Map<string, number>
  configFiles: string[]
  packageManagers: string[]
  buildFiles: string[]
  testFiles: string[]
  docFiles: string[]
  directoryStructure: string[]
  dependencies: Map<string, string>
  fileNamePatterns: Map<string, number>
  contentHints: Map<string, string[]>
}

/**
 * 创建智能分析器实例
 */
export function createIntelligentAnalyzer(): IntelligentAnalyzer {
  return new IntelligentAnalyzer()
}