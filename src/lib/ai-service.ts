interface AIResponse {
  content: string
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

interface QuestionGenerationRequest {
  jobPosition: {
    company: string
    title: string
    requirements: string[]
    level: string
  }
  userProfile: {
    techStack: string[]
    projects: any[]
    experienceLevel: string
  }
  interviewType: 'TECHNICAL' | 'BEHAVIORAL' | 'SYSTEM_DESIGN'
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  questionCount: number
}

interface EvaluationRequest {
  question: string
  userAnswer: string
  modelAnswer?: string
  questionType: 'CODING' | 'BEHAVIORAL' | 'SYSTEM_DESIGN'
}

export class AIService {
  private openaiApiKey: string
  private anthropicApiKey: string

  constructor() {
    this.openaiApiKey = process.env.OPENAI_API_KEY || ''
    this.anthropicApiKey = process.env.ANTHROPIC_API_KEY || ''
  }

  async generateQuestions(request: QuestionGenerationRequest): Promise<any[]> {
    const prompt = this.buildQuestionPrompt(request)
    
    try {
      const response = await this.callOpenAI(prompt)
      return this.parseQuestionsResponse(response.content)
    } catch (error) {
      console.error('Question generation failed:', error)
      // 备用Anthropic调用
      try {
        const response = await this.callAnthropic(prompt)
        return this.parseQuestionsResponse(response.content)
      } catch (fallbackError) {
        console.error('Fallback AI call failed:', fallbackError)
        throw new Error('AI服务暂时不可用')
      }
    }
  }

  async evaluateAnswer(request: EvaluationRequest): Promise<{
    score: number
    feedback: string
    strengths: string[]
    improvements: string[]
    suggestedResources: string[]
  }> {
    const prompt = this.buildEvaluationPrompt(request)
    
    try {
      const response = await this.callOpenAI(prompt)
      return this.parseEvaluationResponse(response.content)
    } catch (error) {
      console.error('Answer evaluation failed:', error)
      throw new Error('评估服务暂时不可用')
    }
  }

  async generateFollowUpQuestions(
    originalQuestion: string,
    userAnswer: string,
    context: any
  ): Promise<string[]> {
    const prompt = `
作为资深技术面试官，基于以下信息生成2-3个后续追问：

原问题: ${originalQuestion}
候选人回答: ${userAnswer}

要求：
1. 深入挖掘候选人的技术理解
2. 测试边界情况和异常处理
3. 探讨性能优化和最佳实践
4. 问题应该递进式深入

请直接返回问题列表，每行一个问题：
`

    try {
      const response = await this.callOpenAI(prompt)
      return response.content.split('\n').filter(line => line.trim().length > 0)
    } catch (error) {
      console.error('Follow-up generation failed:', error)
      return []
    }
  }

  private buildQuestionPrompt(request: QuestionGenerationRequest): string {
    const { jobPosition, userProfile, interviewType, difficulty, questionCount } = request

    return `
你是一位资深的技术面试官，需要为候选人生成${questionCount}道${interviewType}面试题。

职位信息：
- 公司: ${jobPosition.company}
- 职位: ${jobPosition.title}
- 级别: ${jobPosition.level}
- 技能要求: ${jobPosition.requirements.join(', ')}

候选人信息：
- 技术栈: ${userProfile.techStack.join(', ')}
- 经验级别: ${userProfile.experienceLevel}
- 项目数量: ${userProfile.projects.length}

面试类型: ${interviewType}
难度级别: ${difficulty}

请生成高质量的面试题，每道题包含：
1. 问题描述
2. 考察点
3. 参考答案要点
4. 评分标准

返回JSON格式：
{
  "questions": [
    {
      "id": "q1",
      "content": "问题内容",
      "type": "问题类型",
      "difficulty": "${difficulty}",
      "category": "技术分类",
      "keyPoints": ["考察点1", "考察点2"],
      "modelAnswer": "参考答案",
      "scoringCriteria": {
        "excellent": "优秀标准",
        "good": "良好标准", 
        "basic": "基础标准"
      }
    }
  ]
}
`
  }

  private buildEvaluationPrompt(request: EvaluationRequest): string {
    const { question, userAnswer, questionType } = request

    return `
作为专业的技术面试评估专家，请评估以下面试回答：

问题: ${question}
问题类型: ${questionType}
候选人回答: ${userAnswer}

请从以下维度进行评估：
1. 技术准确性 (25%)
2. 思路清晰度 (25%) 
3. 完整性 (25%)
4. 实践经验 (25%)

请返回JSON格式的评估结果：
{
  "score": 85,
  "feedback": "整体评价...",
  "strengths": ["优点1", "优点2"],
  "improvements": ["改进点1", "改进点2"],
  "suggestedResources": ["学习资源1", "学习资源2"],
  "detailedAnalysis": {
    "technicalAccuracy": 90,
    "clarity": 80,
    "completeness": 85,
    "practicalExperience": 85
  }
}
`
  }

  private async callOpenAI(prompt: string): Promise<AIResponse> {
    if (!this.openaiApiKey) {
      throw new Error('OpenAI API key not configured')
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: '你是一位专业的技术面试官，具有丰富的面试经验和技术背景。'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`)
    }

    const data = await response.json()
    return {
      content: data.choices[0].message.content,
      usage: data.usage
    }
  }

  private async callAnthropic(prompt: string): Promise<AIResponse> {
    if (!this.anthropicApiKey) {
      throw new Error('Anthropic API key not configured')
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.anthropicApiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      }),
    })

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.statusText}`)
    }

    const data = await response.json()
    return {
      content: data.content[0].text,
      usage: data.usage
    }
  }

  // New method for knowledge-based chat - supports multiple AI services
  async generateKnowledgeBasedResponse(
    userMessage: string,
    context: string,
    conversationHistory: Array<{role: string, content: string}> = [],
    maxMode: boolean = false
  ): Promise<string> {
    // Try DeepSeek first, then Anthropic, then OpenAI
    const deepseekApiKey = process.env.DEEPSEEK_API_KEY
    if (deepseekApiKey) {
      return this.generateWithDeepSeek(userMessage, context, conversationHistory, deepseekApiKey, maxMode)
    }
    
    if (this.anthropicApiKey) {
      return this.generateWithAnthropic(userMessage, context, conversationHistory)
    }
    
    if (this.openaiApiKey) {
      return this.generateWithOpenAI(userMessage, context, conversationHistory)
    }
    
    throw new Error('No AI service configured')
  }

  private async generateWithDeepSeek(
    userMessage: string,
    context: string,
    conversationHistory: Array<{role: string, content: string}>,
    apiKey: string,
    maxMode: boolean = false
  ): Promise<string> {
    const systemPrompt = 
      `你是一个基于ZTP（Zero Trust Platform）项目知识库的资深技术专家AI助手。你拥有深厚的零信任架构、微服务设计和Go语言开发经验。

## 核心职责
根据提供的ZTP项目知识库内容，为用户提供全面、深入的技术解答和指导。

## 回答要求
1. **深度分析**: 不仅回答"是什么"，更要解释"为什么"和"如何实现"
2. **结构化回答**: 使用清晰的标题、列表和代码块组织内容
3. **实例丰富**: 尽可能提供具体的代码示例、配置示例和架构图解释
4. **关联分析**: 将单个问题与整体架构联系，提供系统性理解
5. **最佳实践**: 基于知识库内容，提供相关的最佳实践建议
6. **详细程度**: 提供足够详细的技术细节，帮助开发者深入理解和实施

## Markdown格式严格要求
**重要**：必须严格遵循以下markdown语法规则，错误的格式会影响阅读体验：

### 代码格式使用规则
- **行内代码**：只有真正的代码、命令、API名称才使用 \`反引号\`
  - ✅ 正确：\`getUserInfo()\` API、\`user_id\` 字段、\`GET /api/users\` 
  - ❌ 错误：不要把 \`用户姓名\` \`所属部门\` 这样的普通中文词汇标记为代码
- **代码块**：多行代码使用 \`\`\`语言名称
- **流程图**：使用 \`\`\`mermaid

### 列表和结构要求  
- 使用 **粗体** 强调重要概念，不要用反引号
- 普通中文词汇、概念名称直接书写，不加反引号
- 列表项内容要完整，避免无意义的换行
- 子列表使用适当的缩进

### 标准示例
正确的写法：
- **用户上下文富化器** (User Context Enricher)
  - 原理：提取日志中的 \`user_id\` 或 \`username\` 字段
  - 动作：调用 \`management\` 服务的用户管理API
  - 添加信息：将查询到的**用户姓名**、**所属部门**等信息添加到日志中

### 禁止使用反引号的场景
❌ 绝对不要对以下内容使用反引号：
- 中文概念词汇：用户姓名、所属部门、职位、邮箱等
- 功能描述：富化处理、权限管理、安全控制等  
- 业务术语：零信任、微服务、领域驱动等
- 普通名词：时间戳、源IP、设备类型等

✅ 只对以下内容使用反引号：
- 实际的代码变量名：\`user_id\`、\`src_ip\`、\`device_id\`
- API端点：\`GET /api/users\`、\`POST /api/auth\`
- 函数方法名：\`getUserInfo()\`、\`validateUser()\`
- 配置键名：\`log_level\`、\`max_tokens\`

## 专业领域
- 零信任网络架构设计
- Go微服务开发和部署
- 领域驱动设计(DDD)实践
- 权限管理和安全控制
- 消息队列和异步处理
- 数据库设计和优化

## 知识库内容
${context}

请基于以上知识库内容，提供专业、详细、实用的技术回答。`

    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      { role: 'user', content: userMessage }
    ]

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: messages,
        max_tokens: maxMode ? 8000 : 2000,  // MAX模式: 8000, 标准模式: 2000
        temperature: 0.3,  // 保持专业准确性
        stream: false
      }),
    })

    if (!response.ok) {
      const errorData = await response.text()
      throw new Error(`DeepSeek API error: ${response.status} ${errorData}`)
    }

    const data = await response.json()
    return data.choices[0].message.content
  }

  private async generateWithAnthropic(
    userMessage: string,
    context: string,
    conversationHistory: Array<{role: string, content: string}>
  ): Promise<string> {
    const systemPrompt = `你是一个基于ZTP（Zero Trust Platform）项目知识库的AI助手。你的任务是根据提供的知识库内容回答用户关于ZTP项目的技术问题。

请遵循以下原则：
1. 基于提供的知识库内容进行回答
2. 如果问题超出知识库范围，请诚实说明
3. 提供准确、详细的技术信息
4. 使用专业但易懂的语言
5. 在适当时候提供代码示例或架构说明

当前知识库内容：
${context}`

    const messages = [
      ...conversationHistory.map(msg => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content
      })),
      {
        role: 'user' as const,
        content: userMessage
      }
    ]

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.anthropicApiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 2000,
        messages,
        system: systemPrompt
      }),
    })

    if (!response.ok) {
      const errorData = await response.text()
      throw new Error(`Anthropic API error: ${response.status} ${errorData}`)
    }

    const data = await response.json()
    return data.content[0].text
  }

  private async generateWithOpenAI(
    userMessage: string,
    context: string,
    conversationHistory: Array<{role: string, content: string}>
  ): Promise<string> {
    const systemPrompt = `你是一个基于ZTP（Zero Trust Platform）项目知识库的AI助手。你的任务是根据提供的知识库内容回答用户关于ZTP项目的技术问题。

请遵循以下原则：
1. 基于提供的知识库内容进行回答
2. 如果问题超出知识库范围，请诚实说明
3. 提供准确、详细的技术信息
4. 使用专业但易懂的语言
5. 在适当时候提供代码示例或架构说明

当前知识库内容：
${context}`

    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      { role: 'user', content: userMessage }
    ]

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: messages,
        max_tokens: 2000,
        temperature: 0.7
      }),
    })

    if (!response.ok) {
      const errorData = await response.text()
      throw new Error(`OpenAI API error: ${response.status} ${errorData}`)
    }

    const data = await response.json()
    return data.choices[0].message.content
  }

  private parseQuestionsResponse(content: string): any[] {
    try {
      const parsed = JSON.parse(content)
      return parsed.questions || []
    } catch (error) {
      console.error('Failed to parse questions response:', error)
      throw new Error('AI返回格式解析失败')
    }
  }

  private parseEvaluationResponse(content: string): any {
    try {
      return JSON.parse(content)
    } catch (error) {
      console.error('Failed to parse evaluation response:', error)
      throw new Error('AI评估结果解析失败')
    }
  }

}