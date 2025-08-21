/**
 * 文件扫描器 - 真实的文件系统分析
 */

import * as fs from 'fs/promises'
import * as path from 'path'

export interface FileInfo {
  path: string
  name: string
  extension: string
  size: number
  language?: string
  lines?: number
  isConfig?: boolean
  isTest?: boolean
  isDoc?: boolean
}

export interface DirectoryInfo {
  path: string
  name: string
  fileCount: number
  subDirCount: number
  totalSize: number
}

export interface ScanResult {
  rootPath: string
  totalFiles: number
  totalSize: number
  totalLines: number
  files: FileInfo[]
  directories: DirectoryInfo[]
  languages: Map<string, LanguageStats>
  projectPatterns: ProjectPattern[]
}

export interface LanguageStats {
  language: string
  files: number
  lines: number
  bytes: number
  percentage: number
}

export interface ProjectPattern {
  pattern: string
  description: string
  confidence: number
  files: string[]
}

/**
 * 文件扫描器类
 */
export class FileScanner {
  private ignoredDirs = new Set([
    '.git', '.svn', '.hg',
    'node_modules', '.next', 'dist', 'build', 'out',
    '.vscode', '.idea', '.vs',
    'coverage', '.nyc_output',
    'logs', 'tmp', 'temp',
    '__pycache__', '.pytest_cache',
    'target', 'bin', 'obj'
  ])

  private ignoredFiles = new Set([
    '.DS_Store', 'Thumbs.db',
    '*.log', '*.tmp', '*.temp',
    'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml'
  ])

  /**
   * 扫描整个项目目录
   */
  async scanProject(rootPath: string): Promise<ScanResult> {
    console.log(`开始扫描项目: ${rootPath}`)
    
    const result: ScanResult = {
      rootPath,
      totalFiles: 0,
      totalSize: 0,
      totalLines: 0,
      files: [],
      directories: [],
      languages: new Map(),
      projectPatterns: []
    }

    try {
      await this.scanDirectory(rootPath, result, rootPath)
      
      // 计算语言百分比
      this.calculateLanguagePercentages(result)
      
      // 识别项目模式
      result.projectPatterns = this.identifyProjectPatterns(result)
      
      console.log(`扫描完成: ${result.totalFiles} 文件, ${result.totalLines} 行代码`)
      console.log(`主要语言:`, Array.from(result.languages.values()).slice(0, 3).map(l => l.language))
      
      return result
      
    } catch (error) {
      console.error('项目扫描失败:', error)
      return result
    }
  }

  /**
   * 递归扫描目录
   */
  private async scanDirectory(dirPath: string, result: ScanResult, rootPath: string) {
    const items = await fs.readdir(dirPath)
    
    let fileCount = 0
    let subDirCount = 0
    let totalSize = 0

    for (const item of items) {
      const fullPath = path.join(dirPath, item)
      const relativePath = path.relative(rootPath, fullPath)
      
      try {
        const stat = await fs.stat(fullPath)
        
        if (stat.isDirectory()) {
          // 跳过忽略的目录
          if (this.ignoredDirs.has(item)) {
            continue
          }
          
          subDirCount++
          
          // 递归扫描子目录
          await this.scanDirectory(fullPath, result, rootPath)
          
        } else if (stat.isFile()) {
          // 跳过忽略的文件
          if (this.shouldIgnoreFile(item)) {
            continue
          }
          
          fileCount++
          totalSize += stat.size
          
          // 分析文件
          const fileInfo = await this.analyzeFile(fullPath, relativePath, stat)
          result.files.push(fileInfo)
          result.totalFiles++
          result.totalSize += fileInfo.size
          result.totalLines += fileInfo.lines || 0
          
          // 统计语言
          if (fileInfo.language) {
            this.updateLanguageStats(result.languages, fileInfo)
          }
        }
      } catch (error) {
        console.warn(`扫描 ${fullPath} 失败:`, error.message)
      }
    }
    
    // 记录目录信息
    if (dirPath !== rootPath) {
      const dirName = path.basename(dirPath)
      const relativePath = path.relative(rootPath, dirPath)
      
      result.directories.push({
        path: relativePath,
        name: dirName,
        fileCount,
        subDirCount,
        totalSize
      })
    }
  }

  /**
   * 分析单个文件
   */
  private async analyzeFile(fullPath: string, relativePath: string, stat: fs.Stats): Promise<FileInfo> {
    const fileName = path.basename(fullPath)
    const extension = path.extname(fileName).toLowerCase()
    
    const fileInfo: FileInfo = {
      path: relativePath,
      name: fileName,
      extension,
      size: stat.size,
      language: this.detectLanguage(fileName, extension),
      isConfig: this.isConfigFile(fileName),
      isTest: this.isTestFile(relativePath),
      isDoc: this.isDocFile(fileName, extension)
    }

    // 计算行数（仅对文本文件）
    if (this.isTextFile(extension) && stat.size < 1024 * 1024) { // 小于1MB的文件
      try {
        fileInfo.lines = await this.countLines(fullPath)
      } catch (error) {
        // 忽略行数统计错误
        fileInfo.lines = 0
      }
    }

    return fileInfo
  }

  /**
   * 检测编程语言
   */
  private detectLanguage(fileName: string, extension: string): string | undefined {
    const languageMap: { [key: string]: string } = {
      '.js': 'JavaScript',
      '.jsx': 'JavaScript',
      '.ts': 'TypeScript', 
      '.tsx': 'TypeScript',
      '.py': 'Python',
      '.java': 'Java',
      '.c': 'C',
      '.cpp': 'C++',
      '.cc': 'C++',
      '.cxx': 'C++',
      '.h': 'C/C++',
      '.hpp': 'C++',
      '.cs': 'C#',
      '.php': 'PHP',
      '.rb': 'Ruby',
      '.go': 'Go',
      '.rs': 'Rust',
      '.swift': 'Swift',
      '.kt': 'Kotlin',
      '.scala': 'Scala',
      '.sh': 'Shell',
      '.bash': 'Bash',
      '.ps1': 'PowerShell',
      '.html': 'HTML',
      '.htm': 'HTML',
      '.css': 'CSS',
      '.scss': 'SCSS',
      '.sass': 'Sass',
      '.less': 'Less',
      '.vue': 'Vue',
      '.svelte': 'Svelte',
      '.sql': 'SQL',
      '.json': 'JSON',
      '.xml': 'XML',
      '.yaml': 'YAML',
      '.yml': 'YAML',
      '.toml': 'TOML',
      '.ini': 'INI',
      '.md': 'Markdown',
      '.txt': 'Text'
    }

    // 检查文件名特殊情况
    const lowerFileName = fileName.toLowerCase()
    if (lowerFileName === 'dockerfile' || lowerFileName.startsWith('dockerfile.')) {
      return 'Dockerfile'
    }
    if (lowerFileName === 'makefile') {
      return 'Makefile'
    }
    
    return languageMap[extension]
  }

  /**
   * 检查是否为配置文件
   */
  private isConfigFile(fileName: string): boolean {
    const configPatterns = [
      /package\.json$/,
      /tsconfig.*\.json$/,
      /\.config\./,
      /^config\./,
      /\.rc$/,
      /^\.env/,
      /dockerfile/i,
      /makefile/i,
      /^nginx\.conf$/,
      /^apache\.conf$/
    ]
    
    return configPatterns.some(pattern => pattern.test(fileName.toLowerCase()))
  }

  /**
   * 检查是否为测试文件
   */
  private isTestFile(filePath: string): boolean {
    const testPatterns = [
      /test/i,
      /spec/i,
      /__tests__/,
      /\.test\./,
      /\.spec\./
    ]
    
    return testPatterns.some(pattern => pattern.test(filePath))
  }

  /**
   * 检查是否为文档文件
   */
  private isDocFile(fileName: string, extension: string): boolean {
    const docExtensions = ['.md', '.txt', '.rst', '.adoc']
    const docNames = ['readme', 'changelog', 'license', 'contributing', 'authors']
    
    return docExtensions.includes(extension) || 
           docNames.some(name => fileName.toLowerCase().includes(name))
  }

  /**
   * 检查是否为文本文件
   */
  private isTextFile(extension: string): boolean {
    const textExtensions = [
      '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.c', '.cpp', '.h', '.hpp',
      '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala',
      '.html', '.css', '.scss', '.sass', '.less', '.vue', '.svelte',
      '.json', '.xml', '.yaml', '.yml', '.toml', '.ini', '.md', '.txt',
      '.sh', '.bash', '.ps1', '.sql'
    ]
    
    return textExtensions.includes(extension)
  }

  /**
   * 统计文件行数
   */
  private async countLines(filePath: string): Promise<number> {
    try {
      const content = await fs.readFile(filePath, 'utf-8')
      return content.split('\n').length
    } catch (error) {
      // 可能是二进制文件或编码问题
      return 0
    }
  }

  /**
   * 更新语言统计
   */
  private updateLanguageStats(languages: Map<string, LanguageStats>, fileInfo: FileInfo) {
    const language = fileInfo.language!
    const existing = languages.get(language)
    
    if (existing) {
      existing.files++
      existing.lines += fileInfo.lines || 0
      existing.bytes += fileInfo.size
    } else {
      languages.set(language, {
        language,
        files: 1,
        lines: fileInfo.lines || 0,
        bytes: fileInfo.size,
        percentage: 0 // 后续计算
      })
    }
  }

  /**
   * 计算语言百分比
   */
  private calculateLanguagePercentages(result: ScanResult) {
    const totalBytes = Array.from(result.languages.values())
      .reduce((sum, lang) => sum + lang.bytes, 0)
    
    if (totalBytes > 0) {
      for (const lang of result.languages.values()) {
        lang.percentage = (lang.bytes / totalBytes) * 100
      }
    }
  }

  /**
   * 识别项目模式
   */
  private identifyProjectPatterns(result: ScanResult): ProjectPattern[] {
    const patterns: ProjectPattern[] = []
    
    // 检查 Node.js 项目
    if (result.files.some(f => f.name === 'package.json')) {
      patterns.push({
        pattern: 'Node.js Project',
        description: '基于Node.js的JavaScript/TypeScript项目',
        confidence: 0.9,
        files: result.files.filter(f => f.name === 'package.json').map(f => f.path)
      })
    }
    
    // 检查 Python 项目
    if (result.files.some(f => f.name === 'requirements.txt' || f.name === 'setup.py' || f.name === 'pyproject.toml')) {
      patterns.push({
        pattern: 'Python Project',
        description: 'Python应用或库项目',
        confidence: 0.9,
        files: result.files.filter(f => 
          ['requirements.txt', 'setup.py', 'pyproject.toml'].includes(f.name)
        ).map(f => f.path)
      })
    }
    
    // 检查 React 项目
    if (result.files.some(f => f.extension === '.jsx' || f.extension === '.tsx')) {
      patterns.push({
        pattern: 'React Project',
        description: 'React前端应用项目',
        confidence: 0.8,
        files: result.files.filter(f => f.extension === '.jsx' || f.extension === '.tsx').map(f => f.path)
      })
    }
    
    // 检查 Docker 项目
    if (result.files.some(f => f.name.toLowerCase().includes('dockerfile'))) {
      patterns.push({
        pattern: 'Dockerized Project',
        description: '使用Docker容器化的项目',
        confidence: 0.8,
        files: result.files.filter(f => f.name.toLowerCase().includes('dockerfile')).map(f => f.path)
      })
    }

    return patterns.sort((a, b) => b.confidence - a.confidence)
  }

  /**
   * 检查是否应忽略文件
   */
  private shouldIgnoreFile(fileName: string): boolean {
    return Array.from(this.ignoredFiles).some(pattern => {
      if (pattern.includes('*')) {
        const regex = new RegExp(pattern.replace('*', '.*'))
        return regex.test(fileName)
      }
      return fileName === pattern
    })
  }
}

/**
 * 创建文件扫描器实例
 */
export function createFileScanner(): FileScanner {
  return new FileScanner()
}