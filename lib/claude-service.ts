import Anthropic from '@anthropic-ai/sdk'
import { prisma } from './prisma'

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  contextFiles?: ContextFile[]
}

export interface ContextFile {
  path: string
  content: string
  language?: string
  startLine?: number
  endLine?: number
}

export interface ClaudeResponse {
  content: string
  tokensUsed: number
  responseTime: number
  model: string
}

export class ClaudeService {
  private client: Anthropic
  private model: string = 'claude-3-5-sonnet-20241022'

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is required')
    }
    
    this.client = new Anthropic({
      apiKey: apiKey
    })
  }

  async sendMessage(
    conversationId: string,
    userMessage: string,
    contextFiles: ContextFile[] = [],
    contextType?: string
  ): Promise<ClaudeResponse> {
    const startTime = Date.now()
    
    try {
      // 获取对话历史
      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            take: 20 // 保留最近20条消息作为上下文
          },
          project: {
            include: {
              files: {
                take: 5,
                orderBy: { lineCount: 'desc' }
              }
            }
          }
        }
      })

      if (!conversation) {
        throw new Error('Conversation not found')
      }

      // 构建系统提示词
      const systemPrompt = this.buildSystemPrompt(conversation.project, contextType)
      
      // 构建消息历史
      const messages = this.buildMessageHistory(conversation.messages, userMessage, contextFiles)
      
      // 调用 Claude API
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 4000,
        temperature: 0.7,
        system: systemPrompt,
        messages: messages
      })

      const responseTime = Date.now() - startTime
      const content = response.content[0].type === 'text' ? response.content[0].text : ''
      const tokensUsed = response.usage.input_tokens + response.usage.output_tokens

      // 保存用户消息
      await prisma.message.create({
        data: {
          conversationId,
          role: 'USER',
          content: userMessage,
          contextFiles: contextFiles,
          contextType: contextType as any
        }
      })

      // 保存 AI 响应
      await prisma.message.create({
        data: {
          conversationId,
          role: 'ASSISTANT',
          content,
          model: this.model,
          tokensUsed,
          responseTime
        }
      })

      return {
        content,
        tokensUsed,
        responseTime,
        model: this.model
      }

    } catch (error) {
      console.error('Claude API error:', error)
      throw new Error('AI service temporarily unavailable')
    }
  }

  private buildSystemPrompt(project: any, contextType?: string): string {
    const basePrompt = `你是 ZTP AI Native Platform 的AI助手，一个专业的代码分析和开发协作工具。你的任务是帮助开发者理解、分析和改进代码。

项目信息：
- 项目名称：${project?.name || 'Unknown'}
- 主要语言：${Object.keys(project?.languages || {}).join(', ')}
- 文件数量：${project?.totalFiles || 0}
- 代码行数：${project?.totalLines || 0}

你的能力包括：
1. 代码解释和分析
2. 代码审查和优化建议
3. 架构讨论和设计建议
4. 调试和问题排查
5. 重构和改进建议
6. 技术选型和最佳实践

请始终：
- 提供准确、有用的技术建议
- 考虑代码的可维护性、性能和安全性
- 给出具体的代码示例和解决方案
- 保持专业和友好的语调
- 根据项目上下文提供个性化建议`

    return basePrompt
  }

  private buildMessageHistory(previousMessages: any[], currentMessage: string, contextFiles: ContextFile[]): any[] {
    const messages = []

    // 添加历史消息
    for (const msg of previousMessages) {
      messages.push({
        role: msg.role.toLowerCase(),
        content: msg.content
      })
    }

    // 构建当前消息，包含上下文文件
    let messageContent = currentMessage

    if (contextFiles.length > 0) {
      messageContent = `${currentMessage}\n\n## 相关代码文件：\n`
      
      contextFiles.forEach((file, index) => {
        messageContent += `\n### 文件 ${index + 1}: ${file.path}\n`
        if (file.language) {
          messageContent += `语言: ${file.language}\n`
        }
        if (file.startLine && file.endLine) {
          messageContent += `行数: ${file.startLine}-${file.endLine}\n`
        }
        messageContent += `\`\`\`${file.language || ''}\n${file.content}\n\`\`\`\n`
      })
    }

    messages.push({
      role: 'user',
      content: messageContent
    })

    return messages
  }
}