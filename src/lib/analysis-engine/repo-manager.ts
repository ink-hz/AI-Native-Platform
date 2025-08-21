/**
 * GitHub 仓库管理器
 * 负责克隆、管理和清理临时仓库
 */

import { exec } from 'child_process'
import { promisify } from 'util'
import * as fs from 'fs/promises'
import * as path from 'path'

const execAsync = promisify(exec)

export interface RepoCloneOptions {
  repoUrl: string
  branch: string
  analysisId: string
}

export interface CloneResult {
  localPath: string
  success: boolean
  error?: string
  cloneTime: number
}

/**
 * 仓库管理器类
 */
export class RepoManager {
  private baseDir: string
  private maxCloneTime: number = 30000 // 30秒超时

  constructor() {
    // 在项目根目录创建 temp-repos 文件夹
    this.baseDir = path.join(process.cwd(), 'temp-repos')
    this.ensureBaseDir()
  }

  /**
   * 确保基础目录存在
   */
  private async ensureBaseDir() {
    try {
      await fs.mkdir(this.baseDir, { recursive: true })
      console.log(`仓库存储目录: ${this.baseDir}`)
    } catch (error) {
      console.error('创建基础目录失败:', error)
    }
  }

  /**
   * 克隆GitHub仓库
   */
  async cloneRepository(options: RepoCloneOptions): Promise<CloneResult> {
    const startTime = Date.now()
    const localPath = path.join(this.baseDir, options.analysisId)

    console.log('开始克隆仓库...')
    console.log(`- 仓库地址: ${options.repoUrl}`)
    console.log(`- 分支: ${options.branch}`)
    console.log(`- 本地路径: ${localPath}`)

    try {
      // 检查目录是否已存在
      try {
        await fs.access(localPath)
        console.log('目录已存在，先清理...')
        await this.cleanupRepo(localPath)
      } catch {
        // 目录不存在，正常情况
      }

      // 先尝试指定分支，如果失败则使用默认分支
      let cloneCommand = `git clone -b ${options.branch} --depth 1 "${options.repoUrl}" "${localPath}"`
      console.log('执行命令:', cloneCommand)

      let stdout: string, stderr: string

      try {
        const result = await execAsync(cloneCommand, {
          timeout: this.maxCloneTime,
          maxBuffer: 1024 * 1024 * 10 // 10MB buffer
        })
        stdout = result.stdout
        stderr = result.stderr
      } catch (error) {
        // 如果指定分支失败，尝试不指定分支（使用默认分支）
        if (error.message.includes('Remote branch') && error.message.includes('not found')) {
          console.log(`❌ 分支 ${options.branch} 不存在，尝试使用默认分支...`)
          
          cloneCommand = `git clone --depth 1 "${options.repoUrl}" "${localPath}"`
          console.log('重试命令:', cloneCommand)
          
          const result = await execAsync(cloneCommand, {
            timeout: this.maxCloneTime,
            maxBuffer: 1024 * 1024 * 10
          })
          stdout = result.stdout
          stderr = result.stderr
          
          console.log(`✅ 使用默认分支克隆成功`)
        } else {
          throw error
        }
      }

      if (stderr && !stderr.includes('Cloning into')) {
        console.warn('Git警告:', stderr)
      }

      console.log('Git输出:', stdout)

      // 验证克隆是否成功
      const isValid = await this.validateClonedRepo(localPath)
      const cloneTime = Date.now() - startTime

      if (isValid) {
        console.log(`✅ 仓库克隆成功! 耗时: ${cloneTime}ms`)
        return {
          localPath,
          success: true,
          cloneTime
        }
      } else {
        throw new Error('克隆的仓库验证失败')
      }

    } catch (error) {
      console.error('❌ 仓库克隆失败:', error.message)
      const cloneTime = Date.now() - startTime

      return {
        localPath,
        success: false,
        error: error.message,
        cloneTime
      }
    }
  }

  /**
   * 验证克隆的仓库
   */
  private async validateClonedRepo(localPath: string): Promise<boolean> {
    try {
      // 检查 .git 目录是否存在
      const gitPath = path.join(localPath, '.git')
      await fs.access(gitPath)

      // 检查是否有文件
      const files = await fs.readdir(localPath)
      const hasFiles = files.length > 1 // 除了.git之外还有其他文件

      console.log(`验证仓库: .git存在=${true}, 文件数=${files.length}`)
      return hasFiles

    } catch (error) {
      console.error('仓库验证失败:', error.message)
      return false
    }
  }

  /**
   * 获取仓库统计信息
   */
  async getRepoStats(localPath: string): Promise<RepoStats> {
    console.log('统计仓库信息...')

    try {
      const stats: RepoStats = {
        totalFiles: 0,
        totalSize: 0,
        fileTypes: new Map(),
        directories: []
      }

      await this.scanDirectory(localPath, stats, localPath)

      console.log(`仓库统计完成: ${stats.totalFiles} 个文件, ${this.formatBytes(stats.totalSize)}`)
      return stats

    } catch (error) {
      console.error('获取仓库统计失败:', error)
      return {
        totalFiles: 0,
        totalSize: 0,
        fileTypes: new Map(),
        directories: []
      }
    }
  }

  /**
   * 递归扫描目录
   */
  private async scanDirectory(dirPath: string, stats: RepoStats, rootPath: string) {
    const items = await fs.readdir(dirPath)

    for (const item of items) {
      // 跳过 .git 目录和其他隐藏目录
      if (item.startsWith('.') && item !== '.gitignore' && item !== '.env.example') {
        continue
      }

      const fullPath = path.join(dirPath, item)
      const stat = await fs.stat(fullPath)

      if (stat.isDirectory()) {
        const relativePath = path.relative(rootPath, fullPath)
        stats.directories.push(relativePath)
        
        // 递归扫描子目录
        await this.scanDirectory(fullPath, stats, rootPath)
      } else {
        // 统计文件
        stats.totalFiles++
        stats.totalSize += stat.size

        // 统计文件类型
        const ext = path.extname(item).toLowerCase()
        const currentCount = stats.fileTypes.get(ext) || 0
        stats.fileTypes.set(ext, currentCount + 1)
      }
    }
  }

  /**
   * 清理仓库
   */
  async cleanupRepo(localPath: string): Promise<void> {
    try {
      console.log(`清理仓库: ${localPath}`)
      await fs.rm(localPath, { recursive: true, force: true })
      console.log('✅ 仓库清理完成')
    } catch (error) {
      console.error('❌ 仓库清理失败:', error.message)
    }
  }

  /**
   * 清理所有临时仓库
   */
  async cleanupAllRepos(): Promise<void> {
    try {
      console.log(`清理所有临时仓库: ${this.baseDir}`)
      const items = await fs.readdir(this.baseDir)
      
      for (const item of items) {
        const itemPath = path.join(this.baseDir, item)
        const stat = await fs.stat(itemPath)
        
        if (stat.isDirectory()) {
          await this.cleanupRepo(itemPath)
        }
      }
      
      console.log('✅ 所有仓库清理完成')
    } catch (error) {
      console.error('❌ 清理所有仓库失败:', error.message)
    }
  }

  /**
   * 格式化字节数
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  /**
   * 获取基础目录
   */
  getBaseDir(): string {
    return this.baseDir
  }
}

/**
 * 仓库统计信息接口
 */
export interface RepoStats {
  totalFiles: number
  totalSize: number
  fileTypes: Map<string, number>
  directories: string[]
}

/**
 * 创建仓库管理器实例
 */
export function createRepoManager(): RepoManager {
  return new RepoManager()
}