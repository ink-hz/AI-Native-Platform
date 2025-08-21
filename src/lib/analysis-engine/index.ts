/**
 * 代码仓库分析引擎 - 第一阶段：基础分析
 * 
 * 功能：
 * 1. GitHub仓库处理 (克隆、文件扫描)
 * 2. 技术栈识别
 * 3. 目录结构分析 
 * 4. 生成基础分析报告
 */

export interface AnalysisRequest {
  name: string
  repoUrl: string
  branch: string
  selectedAnalysis: string[]
}

export interface AnalysisResult {
  id: string
  projectInfo: ProjectInfo
  techStack: TechStack
  directoryStructure: DirectoryStructure
  codeMetrics: CodeMetrics
  generatedAt: string
}

export interface ProjectInfo {
  name: string
  repoUrl: string
  branch: string
  description: string
  totalFiles: number
  totalLines: number
  languages: LanguageStats[]
}

export interface TechStack {
  primaryLanguage: string
  frameworks: Framework[]
  databases: string[]
  dependencies: Dependency[]
  devTools: string[]
}

export interface Framework {
  name: string
  version?: string
  type: 'web' | 'mobile' | 'desktop' | 'backend' | 'testing' | 'build' | 'other'
}

export interface Dependency {
  name: string
  version: string
  type: 'runtime' | 'dev' | 'peer'
}

export interface LanguageStats {
  language: string
  files: number
  lines: number
  percentage: number
}

export interface DirectoryStructure {
  rootPath: string
  structure: DirectoryNode
  patterns: ProjectPattern[]
}

export interface DirectoryNode {
  name: string
  type: 'file' | 'directory'
  path: string
  size?: number
  children?: DirectoryNode[]
}

export interface ProjectPattern {
  pattern: string
  description: string
  confidence: number
}

export interface CodeMetrics {
  complexity: {
    average: number
    max: number
    distribution: { [key: string]: number }
  }
  maintainability: {
    score: number
    issues: string[]
    recommendations: string[]
  }
  documentation: {
    hasReadme: boolean
    hasChangelog: boolean
    hasDocs: boolean
    apiDocCoverage: number
  }
}

/**
 * 分析引擎主类
 */
export class AnalysisEngine {
  constructor() {
    console.log('AnalysisEngine initialized')
  }

  /**
   * 执行完整分析 - 集成增强版分析器
   */
  async analyze(request: AnalysisRequest): Promise<AnalysisResult & { enhanced?: any }> {
    console.log(`🚀 开始增强版项目分析: ${request.name}`)
    console.log(`仓库地址: ${request.repoUrl}`)
    console.log(`分支: ${request.branch}`)
    console.log(`分析类型: ${request.selectedAnalysis.join(', ')}`)

    try {
      // 第一步：克隆仓库
      const repoPath = await this.cloneRepository(request)
      
      // 第二步：扫描文件系统
      const fileSystem = await this.scanFileSystem(repoPath)
      
      // 第三步：识别技术栈
      const techStack = await this.identifyTechStack(fileSystem)
      
      // 第四步：分析目录结构
      const directoryStructure = await this.analyzeDirectoryStructure(fileSystem)
      
      // 第五步：计算代码指标
      const codeMetrics = await this.calculateCodeMetrics(fileSystem)
      
      // 第六步：生成项目信息
      const projectInfo = await this.generateProjectInfo(request, fileSystem)

      // 基础分析结果
      const result: AnalysisResult = {
        id: this.generateAnalysisId(),
        projectInfo,
        techStack,
        directoryStructure,
        codeMetrics,
        generatedAt: new Date().toISOString()
      }

      // 第七步：执行增强分析 (如果请求了高级分析功能)
      let enhancedResult = null
      if (request.selectedAnalysis.includes('architecture') || 
          request.selectedAnalysis.includes('requirements') ||
          request.selectedAnalysis.includes('api-docs')) {
        
        console.log('🤖 执行增强版深度分析...')
        const { createEnhancedAnalyzer } = await import('./enhanced-analyzer')
        const { createFileScanner } = await import('./file-scanner')
        
        // 获取详细扫描结果
        const fileScanner = createFileScanner()
        const scanResult = await fileScanner.scanProject(repoPath)
        
        // 执行增强分析
        const enhancedAnalyzer = createEnhancedAnalyzer(scanResult)
        enhancedResult = await enhancedAnalyzer.analyze()
        
        console.log('✅ 增强分析完成')
      }

      console.log('✅ 完整分析流程完成')
      return {
        ...result,
        enhanced: enhancedResult
      }

    } catch (error) {
      console.error('❌ 分析过程出错:', error)
      throw error
    }
  }

  /**
   * 克隆GitHub仓库到本地临时目录
   */
  private async cloneRepository(request: AnalysisRequest): Promise<string> {
    console.log('正在克隆仓库...')
    
    // 使用真实的仓库管理器
    const { createRepoManager } = await import('./repo-manager')
    const repoManager = createRepoManager()
    
    const cloneResult = await repoManager.cloneRepository({
      repoUrl: request.repoUrl,
      branch: request.branch,
      analysisId: this.generateAnalysisId()
    })
    
    if (!cloneResult.success) {
      throw new Error(`仓库克隆失败: ${cloneResult.error}`)
    }
    
    console.log(`✅ 仓库克隆成功: ${cloneResult.localPath}`)
    console.log(`⏱️  克隆耗时: ${cloneResult.cloneTime}ms`)
    
    return cloneResult.localPath
  }

  /**
   * 扫描文件系统
   */
  private async scanFileSystem(repoPath: string): Promise<FileSystemScan> {
    console.log('正在扫描文件系统...')
    
    // 使用真实的文件扫描器
    const { createFileScanner } = await import('./file-scanner')
    const fileScanner = createFileScanner()
    
    const scanResult = await fileScanner.scanProject(repoPath)
    
    // 转换为 FileSystemScan 格式
    const fileSystemScan: FileSystemScan = {
      rootPath: scanResult.rootPath,
      totalFiles: scanResult.totalFiles,
      totalSize: scanResult.totalSize,
      files: scanResult.files.map(file => ({
        path: file.path,
        name: file.name,
        extension: file.extension,
        size: file.size,
        language: file.language,
        lines: file.lines
      })),
      directories: scanResult.directories.map(dir => ({
        path: dir.path,
        name: dir.name,
        fileCount: dir.fileCount,
        subDirCount: dir.subDirCount
      }))
    }
    
    console.log(`✅ 文件系统扫描完成: ${fileSystemScan.totalFiles} 个文件`)
    return fileSystemScan
  }

  /**
   * 识别技术栈 - 使用智能分析器
   */
  private async identifyTechStack(fileSystem: FileSystemScan): Promise<TechStack> {
    console.log('🤖 正在进行智能技术栈识别...')
    
    // 使用智能分析器
    const { createIntelligentAnalyzer } = await import('./intelligent-analyzer')
    const { createFileScanner } = await import('./file-scanner')
    
    const fileScanner = createFileScanner()
    const intelligentAnalyzer = createIntelligentAnalyzer()
    
    // 获取完整扫描结果
    const scanResult = await fileScanner.scanProject(fileSystem.rootPath)
    
    // 执行智能分析
    const analysisResult = await intelligentAnalyzer.analyze(scanResult)
    
    // 转换为原有格式
    const frameworks: Framework[] = analysisResult.technologyStack.frameworks.map(fw => ({
      name: fw.name,
      version: fw.version,
      type: this.mapFrameworkType(fw.usagePattern)
    }))
    
    // 添加传统依赖解析作为补充
    const additionalData = await this.parsePackageFiles(fileSystem)
    
    console.log(`✅ 智能技术栈识别完成: ${analysisResult.technologyStack.primaryLanguage}, ${frameworks.length} 个框架`)
    console.log(`🎯 置信度分数:`, Object.keys(analysisResult.confidenceScores).length, '个指标')
    
    return {
      primaryLanguage: analysisResult.technologyStack.primaryLanguage,
      frameworks: [...frameworks, ...additionalData.frameworks],
      databases: [...analysisResult.technologyStack.databases, ...additionalData.databases],
      dependencies: additionalData.dependencies,
      devTools: [...analysisResult.technologyStack.buildTools, ...additionalData.devTools]
    }
  }

  /**
   * 解析包文件获取依赖信息（作为智能分析的补充）
   */
  private async parsePackageFiles(fileSystem: FileSystemScan): Promise<{
    frameworks: Framework[]
    databases: string[]
    dependencies: Dependency[]
    devTools: string[]
  }> {
    const frameworks: Framework[] = []
    const dependencies: Dependency[] = []
    const devTools: string[] = []
    const databases: string[] = []

    // 解析 package.json
    const packageJsonFile = fileSystem.files.find(f => f.name === 'package.json')
    if (packageJsonFile) {
      try {
        const { readFile } = await import('fs/promises')
        const { join } = await import('path')
        const packageJsonPath = join(fileSystem.rootPath, packageJsonFile.path)
        const packageContent = await readFile(packageJsonPath, 'utf-8')
        const packageJson = JSON.parse(packageContent)
        
        // 解析依赖
        const deps = { ...packageJson.dependencies, ...packageJson.devDependencies }
        
        for (const [name, version] of Object.entries(deps)) {
          const isDevDep = packageJson.devDependencies && packageJson.devDependencies[name]
          
          dependencies.push({
            name,
            version: version as string,
            type: isDevDep ? 'dev' : 'runtime'
          })
          
          // 数据库识别
          if (name.includes('mongodb') || name.includes('mongoose')) {
            databases.push('MongoDB')
          } else if (name.includes('postgres') || name.includes('pg')) {
            databases.push('PostgreSQL')
          } else if (name.includes('mysql')) {
            databases.push('MySQL')
          } else if (name.includes('redis')) {
            databases.push('Redis')
          }
          
          // 开发工具识别
          if (name === 'typescript') devTools.push('TypeScript')
          if (name === 'webpack') devTools.push('Webpack')
          if (name === 'vite') devTools.push('Vite')
        }
      } catch (error) {
        console.warn('解析 package.json 失败:', error.message)
      }
    }
    
    // 检查其他配置文件
    if (fileSystem.files.some(f => f.name === 'requirements.txt')) {
      devTools.push('pip')
    }
    
    if (fileSystem.files.some(f => f.name.toLowerCase().includes('dockerfile'))) {
      devTools.push('Docker')
    }

    return {
      frameworks,
      databases: [...new Set(databases)],
      dependencies,
      devTools: [...new Set(devTools)]
    }
  }

  /**
   * 映射框架类型
   */
  private mapFrameworkType(usagePattern: string): 'web' | 'mobile' | 'desktop' | 'backend' | 'testing' | 'build' | 'other' {
    if (usagePattern.includes('UI') || usagePattern.includes('Frontend') || usagePattern.includes('Framework')) {
      return 'web'
    }
    if (usagePattern.includes('Backend') || usagePattern.includes('Server')) {
      return 'backend'
    }
    if (usagePattern.includes('Test')) {
      return 'testing'
    }
    if (usagePattern.includes('Build')) {
      return 'build'
    }
    return 'other'
  }

  /**
   * 分析目录结构
   */
  private async analyzeDirectoryStructure(fileSystem: FileSystemScan): Promise<DirectoryStructure> {
    console.log('正在分析目录结构...')
    
    // 构建目录树结构
    const structure = this.buildDirectoryTree(fileSystem)
    
    // 识别项目模式
    const patterns = this.identifyProjectPatterns(fileSystem)
    
    console.log(`✅ 目录结构分析完成: ${patterns.length} 个项目模式`)
    
    return {
      rootPath: fileSystem.rootPath,
      structure,
      patterns
    }
  }

  /**
   * 构建目录树结构
   */
  private buildDirectoryTree(fileSystem: FileSystemScan): DirectoryNode {
    const root: DirectoryNode = {
      name: 'root',
      type: 'directory',
      path: '/',
      children: []
    }
    
    // 创建目录节点映射
    const dirMap = new Map<string, DirectoryNode>()
    dirMap.set('/', root)
    
    // 添加目录节点
    for (const dir of fileSystem.directories) {
      const node: DirectoryNode = {
        name: dir.name,
        type: 'directory',
        path: dir.path,
        children: []
      }
      dirMap.set(dir.path, node)
    }
    
    // 添加文件节点
    for (const file of fileSystem.files) {
      const fileNode: DirectoryNode = {
        name: file.name,
        type: 'file',
        path: file.path,
        size: file.size
      }
      
      // 找到父目录
      const parentPath = file.path.includes('/') 
        ? file.path.substring(0, file.path.lastIndexOf('/'))
        : '/'
      
      const parent = dirMap.get(parentPath) || root
      if (!parent.children) parent.children = []
      parent.children.push(fileNode)
    }
    
    // 建立目录层级关系
    for (const [path, node] of dirMap) {
      if (path === '/') continue
      
      const parentPath = path.includes('/') 
        ? path.substring(0, path.lastIndexOf('/'))
        : '/'
      
      const parent = dirMap.get(parentPath) || root
      if (!parent.children) parent.children = []
      
      // 避免重复添加
      if (!parent.children.find(child => child.path === node.path)) {
        parent.children.push(node)
      }
    }
    
    // 对每个目录的子节点排序（目录在前，文件在后，同类型按名称排序）
    this.sortDirectoryTree(root)
    
    return root
  }

  /**
   * 递归排序目录树
   */
  private sortDirectoryTree(node: DirectoryNode) {
    if (node.children) {
      node.children.sort((a, b) => {
        // 目录在前，文件在后
        if (a.type !== b.type) {
          return a.type === 'directory' ? -1 : 1
        }
        // 同类型按名称排序
        return a.name.localeCompare(b.name)
      })
      
      // 递归排序子节点
      for (const child of node.children) {
        this.sortDirectoryTree(child)
      }
    }
  }

  /**
   * 识别项目模式
   */
  private identifyProjectPatterns(fileSystem: FileSystemScan): ProjectPattern[] {
    const patterns: ProjectPattern[] = []
    
    // 检查 Node.js 项目
    if (fileSystem.files.some(f => f.name === 'package.json')) {
      patterns.push({
        pattern: 'Node.js Project',
        description: '基于Node.js的JavaScript/TypeScript项目',
        confidence: 0.9
      })
    }
    
    // 检查 React 项目
    if (fileSystem.files.some(f => f.extension === '.jsx' || f.extension === '.tsx')) {
      patterns.push({
        pattern: 'React Application',
        description: 'React前端应用项目',
        confidence: 0.8
      })
    }
    
    // 检查 Next.js 项目
    if (fileSystem.files.some(f => f.name === 'next.config.js' || f.name === 'next.config.ts')) {
      patterns.push({
        pattern: 'Next.js Application',
        description: 'Next.js全栈应用项目',
        confidence: 0.95
      })
    }
    
    // 检查 Python 项目
    if (fileSystem.files.some(f => f.name === 'requirements.txt' || f.name === 'setup.py' || f.name === 'pyproject.toml')) {
      patterns.push({
        pattern: 'Python Project',
        description: 'Python应用或库项目',
        confidence: 0.9
      })
    }
    
    // 检查 Docker 项目
    if (fileSystem.files.some(f => f.name.toLowerCase().includes('dockerfile'))) {
      patterns.push({
        pattern: 'Dockerized Project',
        description: '使用Docker容器化的项目',
        confidence: 0.8
      })
    }
    
    // 检查单页应用
    if (fileSystem.directories.some(d => d.name === 'src') && 
        fileSystem.directories.some(d => d.name === 'public')) {
      patterns.push({
        pattern: 'Single Page Application',
        description: '单页应用架构',
        confidence: 0.7
      })
    }
    
    // 检查微服务架构
    if (fileSystem.directories.filter(d => d.name === 'service' || d.name.includes('service')).length > 1) {
      patterns.push({
        pattern: 'Microservices Architecture',
        description: '微服务架构项目',
        confidence: 0.6
      })
    }
    
    // 检查测试覆盖
    const testFiles = fileSystem.files.filter(f => 
      f.path.includes('test') || 
      f.path.includes('spec') || 
      f.name.includes('.test.') || 
      f.name.includes('.spec.')
    )
    if (testFiles.length > 0) {
      const testCoverage = (testFiles.length / fileSystem.totalFiles) * 100
      if (testCoverage > 10) {
        patterns.push({
          pattern: 'Well Tested Project',
          description: `具有良好测试覆盖的项目 (${testCoverage.toFixed(1)}% 测试文件)`,
          confidence: Math.min(0.9, testCoverage / 50)
        })
      }
    }
    
    return patterns.sort((a, b) => b.confidence - a.confidence)
  }

  /**
   * 计算代码指标
   */
  private async calculateCodeMetrics(fileSystem: FileSystemScan): Promise<CodeMetrics> {
    console.log('正在计算代码指标...')
    
    // TODO: 实现代码指标计算
    return {
      complexity: {
        average: 0,
        max: 0,
        distribution: {}
      },
      maintainability: {
        score: 0,
        issues: [],
        recommendations: []
      },
      documentation: {
        hasReadme: false,
        hasChangelog: false,
        hasDocs: false,
        apiDocCoverage: 0
      }
    }
  }

  /**
   * 生成项目信息
   */
  private async generateProjectInfo(request: AnalysisRequest, fileSystem: FileSystemScan): Promise<ProjectInfo> {
    console.log('正在生成项目信息...')
    
    // 获取真实的文件扫描结果
    const { createFileScanner } = await import('./file-scanner')
    const fileScanner = createFileScanner()
    const scanResult = await fileScanner.scanProject(fileSystem.rootPath)
    
    // 计算总行数
    const totalLines = fileSystem.files.reduce((sum, file) => sum + (file.lines || 0), 0)
    
    // 转换语言统计格式
    const languages: LanguageStats[] = Array.from(scanResult.languages.values())
      .map(lang => ({
        language: lang.language,
        files: lang.files,
        lines: lang.lines,
        percentage: lang.percentage
      }))
      .sort((a, b) => b.percentage - a.percentage)
    
    // 尝试从 README 或 package.json 获取描述
    let description = `${request.name} 项目分析`
    
    const readmeFile = fileSystem.files.find(f => 
      f.name.toLowerCase().includes('readme')
    )
    if (readmeFile) {
      try {
        const { readFile } = await import('fs/promises')
        const { join } = await import('path')
        const readmePath = join(fileSystem.rootPath, readmeFile.path)
        const readmeContent = await readFile(readmePath, 'utf-8')
        // 提取第一行或前100个字符作为描述
        const firstLine = readmeContent.split('\n')[0].replace(/^#+\s*/, '').trim()
        if (firstLine && firstLine.length > 10) {
          description = firstLine.substring(0, 200)
        }
      } catch (error) {
        console.warn('读取 README 失败:', error.message)
      }
    }
    
    console.log(`✅ 项目信息生成完成: ${totalLines} 行代码, ${languages.length} 种语言`)
    
    return {
      name: request.name,
      repoUrl: request.repoUrl,
      branch: request.branch,
      description,
      totalFiles: fileSystem.totalFiles,
      totalLines,
      languages
    }
  }

  /**
   * 生成分析ID
   */
  private generateAnalysisId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }
}

/**
 * 文件系统扫描结果接口
 */
export interface FileSystemScan {
  rootPath: string
  totalFiles: number
  totalSize: number
  files: ScannedFile[]
  directories: ScannedDirectory[]
}

export interface ScannedFile {
  path: string
  name: string
  extension: string
  size: number
  language?: string
  lines?: number
}

export interface ScannedDirectory {
  path: string
  name: string
  fileCount: number
  subDirCount: number
}

/**
 * 创建分析引擎实例
 */
export function createAnalysisEngine(): AnalysisEngine {
  return new AnalysisEngine()
}

// 导出文档生成器
export { createDocumentGenerator } from './document-generator'
export { createEnhancedDocumentGenerator } from './enhanced-document-generator'
export { createEnhancedAnalyzer } from './enhanced-analyzer'