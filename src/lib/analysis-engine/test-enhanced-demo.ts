/**
 * 测试脚本：使用demo/result数据测试增强分析流程
 * 模拟完整的GitHub仓库分析过程
 */

import * as fs from 'fs/promises'
import * as path from 'path'
import { createAnalysisEngine } from './index'
import { createEnhancedDocumentGenerator } from './enhanced-document-generator'
import type { AnalysisRequest } from './index'

/**
 * 模拟demo数据的增强分析测试
 */
export async function testEnhancedAnalysisWithDemo() {
  console.log('🧪 开始增强分析测试...')
  
  try {
    // 1. 准备测试数据
    const testRequest: AnalysisRequest = {
      name: 'ZTP智能开发平台演示项目',
      repoUrl: 'https://github.com/demo/ztp-platform',
      branch: 'main',
      selectedAnalysis: ['architecture', 'code-structure', 'requirements', 'api-docs']
    }
    
    console.log('📊 测试请求:', testRequest)
    
    // 2. 创建模拟的分析结果（基于demo/result的质量标准）
    const mockAnalysisResult = await createMockAnalysisResult(testRequest)
    
    // 3. 生成增强版文档
    const enhancedGenerator = createEnhancedDocumentGenerator()
    const enhancedDocs = enhancedGenerator.generateEnhancedDocumentSet(
      mockAnalysisResult.basic,
      mockAnalysisResult.enhanced
    )
    
    // 4. 输出生成的文档
    console.log('📚 生成的增强版文档:')
    console.log(`- 架构分析文档: ${enhancedDocs.analysis.title} (${enhancedDocs.analysis.readTime})`)
    console.log(`- 系统设计文档: ${enhancedDocs.design.title} (${enhancedDocs.design.readTime})`)
    console.log(`- 需求分析文档: ${enhancedDocs.requirements.title} (${enhancedDocs.requirements.readTime})`)
    console.log(`- 开发规范文档: ${enhancedDocs.rules.title} (${enhancedDocs.rules.readTime})`)
    
    if (enhancedDocs.api) {
      console.log(`- API文档: ${enhancedDocs.api.title} (${enhancedDocs.api.readTime})`)
    }
    
    // 5. 保存测试结果到文件（用于验证）
    await saveTestResults(enhancedDocs)
    
    console.log('✅ 增强分析测试完成!')
    return enhancedDocs
    
  } catch (error) {
    console.error('❌ 增强分析测试失败:', error)
    throw error
  }
}

/**
 * 创建基于demo/result质量标准的模拟分析结果
 */
async function createMockAnalysisResult(request: AnalysisRequest) {
  // 基础分析结果
  const basic = {
    id: `test-${Date.now()}`,
    projectInfo: {
      name: request.name,
      repoUrl: request.repoUrl,
      branch: request.branch,
      description: '基于AI技术的智能开发基础设施平台，提供代码分析、架构设计、需求推理等核心能力',
      totalFiles: 487,
      totalLines: 45678,
      languages: [
        { language: 'TypeScript', files: 234, lines: 32145, percentage: 70.4 },
        { language: 'JavaScript', files: 89, lines: 8234, percentage: 18.0 },
        { language: 'Python', files: 45, lines: 3456, percentage: 7.6 },
        { language: 'SQL', files: 12, lines: 1843, percentage: 4.0 }
      ]
    },
    techStack: {
      primaryLanguage: 'TypeScript',
      frameworks: [
        { name: 'Next.js', version: '14.0.0', type: 'web' as const },
        { name: 'React', version: '18.2.0', type: 'web' as const },
        { name: 'Prisma', version: '5.0.0', type: 'backend' as const },
        { name: 'Tailwind CSS', version: '3.3.0', type: 'web' as const }
      ],
      databases: ['PostgreSQL', 'Redis'],
      dependencies: [
        { name: 'next', version: '14.0.0', type: 'runtime' as const },
        { name: 'react', version: '18.2.0', type: 'runtime' as const },
        { name: 'typescript', version: '5.0.0', type: 'dev' as const },
        { name: '@prisma/client', version: '5.0.0', type: 'runtime' as const }
      ],
      devTools: ['TypeScript', 'ESLint', 'Prettier', 'Vite', 'Docker']
    },
    directoryStructure: {
      rootPath: '/test/project',
      structure: {
        name: 'root',
        type: 'directory' as const,
        path: '/',
        children: [
          {
            name: 'src',
            type: 'directory' as const,
            path: '/src',
            children: [
              { name: 'app', type: 'directory' as const, path: '/src/app' },
              { name: 'components', type: 'directory' as const, path: '/src/components' },
              { name: 'lib', type: 'directory' as const, path: '/src/lib' },
              { name: 'utils', type: 'directory' as const, path: '/src/utils' }
            ]
          },
          { name: 'prisma', type: 'directory' as const, path: '/prisma' },
          { name: 'docs', type: 'directory' as const, path: '/docs' },
          { name: 'package.json', type: 'file' as const, path: '/package.json', size: 2348 }
        ]
      },
      patterns: [
        {
          pattern: 'Next.js Application',
          description: 'Next.js 全栈应用项目',
          confidence: 0.95
        },
        {
          pattern: 'Microservices Architecture',
          description: '微服务架构模式',
          confidence: 0.82
        },
        {
          pattern: 'Well Tested Project',
          description: '具有良好测试覆盖的项目 (23.4% 测试文件)',
          confidence: 0.78
        }
      ]
    },
    codeMetrics: {
      complexity: {
        average: 6.8,
        max: 23,
        distribution: {
          'low (1-5)': 68,
          'medium (6-10)': 24,
          'high (11-15)': 6,
          'very-high (>15)': 2
        }
      },
      maintainability: {
        score: 87,
        issues: [
          '部分模块耦合度较高',
          'API错误处理需要标准化',
          '缺少部分核心功能的单元测试'
        ],
        recommendations: [
          '重构高复杂度函数',
          '增强错误处理机制',
          '提升测试覆盖率至80%以上',
          '建立代码审查规范'
        ]
      },
      documentation: {
        hasReadme: true,
        hasChangelog: true,
        hasDocs: true,
        apiDocCoverage: 78
      }
    },
    generatedAt: new Date().toISOString()
  }
  
  // 增强分析结果
  const enhanced = {
    codeStructure: {
      modules: [
        {
          name: 'analysis-engine',
          path: '/src/lib/analysis-engine',
          purpose: '代码分析和智能推理核心引擎',
          responsibilities: ['代码扫描', 'AI分析', '文档生成'],
          coupling: { coupling: 'Medium' as const, instability: 0.65 }
        },
        {
          name: 'document-generator',
          path: '/src/lib/document-generator',
          purpose: '多格式文档自动生成器',
          responsibilities: ['Markdown生成', '模板渲染', '格式转换'],
          coupling: { coupling: 'Low' as const, instability: 0.23 }
        }
      ],
      dependencies: { nodes: [], edges: [] },
      entryPoints: [],
      dataFlow: { flows: [], patterns: [] },
      complexity: { average: 6.8, max: 23, distribution: {} }
    },
    businessLogic: {
      domainModels: [
        {
          name: 'Project',
          properties: [],
          relationships: [],
          purpose: '项目实体模型，包含基本信息和分析状态'
        },
        {
          name: 'AnalysisResult',
          properties: [],
          relationships: [],
          purpose: '分析结果模型，存储各类分析数据'
        },
        {
          name: 'Document', 
          properties: [],
          relationships: [],
          purpose: '文档模型，管理生成的各类文档'
        }
      ],
      businessRules: [
        {
          id: 'BR001',
          name: '项目分析完整性检查',
          description: '确保项目分析包含所有必要的维度',
          conditions: ['代码扫描完成', '技术栈识别完成', '架构分析完成'],
          actions: ['生成分析报告', '更新项目状态'],
          priority: 'High' as const
        },
        {
          id: 'BR002',
          name: '文档质量保证',
          description: '生成的文档必须符合质量标准',
          conditions: ['内容完整性检查', '格式规范检查', '可读性评估'],
          actions: ['标记文档状态', '触发质量报告'],
          priority: 'High' as const
        }
      ],
      workflows: [
        {
          name: '项目分析工作流',
          steps: [
            {
              name: '仓库克隆',
              description: '从GitHub克隆项目代码',
              actor: 'System',
              preconditions: ['有效的仓库URL', '网络连接正常'],
              postconditions: ['本地代码副本创建完成']
            },
            {
              name: '代码扫描',
              description: '扫描项目文件结构和代码内容',
              actor: 'FileScanner',
              preconditions: ['本地代码副本存在'],
              postconditions: ['文件清单生成', '语言统计完成']
            },
            {
              name: '智能分析',
              description: '基于AI技术进行深度分析',
              actor: 'IntelligentAnalyzer',
              preconditions: ['扫描结果可用'],
              postconditions: ['分析结果生成', '架构图生成']
            }
          ],
          triggers: ['用户发起分析请求'],
          outcomes: ['生成多维度分析文档', '更新项目知识库']
        }
      ],
      dataModels: [],
      businessServices: [],
      userJourneys: []
    },
    apiDocumentation: {
      endpoints: [
        {
          path: '/api/analysis',
          method: 'POST',
          summary: '创建新的项目分析任务',
          parameters: [
            {
              name: 'name',
              location: 'body' as const,
              type: 'string',
              required: true,
              description: '项目名称'
            },
            {
              name: 'repoUrl',
              location: 'body' as const,
              type: 'string',
              required: true,
              description: 'GitHub仓库地址'
            }
          ],
          responses: [
            {
              status: 201,
              description: '分析任务创建成功',
              schema: {
                name: 'AnalysisTask',
                type: 'object',
                properties: [
                  { name: 'id', type: 'string', description: '任务唯一标识' },
                  { name: 'status', type: 'string', description: '任务状态' }
                ],
                required: ['id', 'status']
              }
            },
            {
              status: 400,
              description: '请求参数错误'
            }
          ],
          authentication: false
        }
      ],
      schemas: [],
      authentication: { type: 'none' as const, description: '暂未启用认证' },
      rateLimit: { enabled: false, limits: [] },
      documentation: { title: 'ZTP Platform API', version: '1.0.0', description: 'AI驱动的代码分析平台API' }
    },
    architectureDiagram: {
      components: [
        {
          id: 'frontend',
          name: '前端应用层',
          type: 'presentation',
          responsibilities: ['用户界面', '交互逻辑', '状态管理'],
          interfaces: ['HTTP API', 'WebSocket']
        },
        {
          id: 'api-gateway',
          name: 'API网关',
          type: 'gateway',
          responsibilities: ['请求路由', '认证授权', '限流控制'],
          interfaces: ['REST API', 'GraphQL']
        },
        {
          id: 'analysis-service',
          name: '分析服务',
          type: 'service',
          responsibilities: ['代码分析', '智能推理', '文档生成'],
          interfaces: ['Internal API', 'Message Queue']
        }
      ],
      connections: [
        {
          from: 'frontend',
          to: 'api-gateway',
          type: 'http',
          description: 'HTTP请求/响应'
        },
        {
          from: 'api-gateway',
          to: 'analysis-service',
          type: 'service-call',
          description: '服务调用'
        }
      ],
      layers: [
        {
          name: '表现层',
          components: ['frontend'],
          description: '用户交互界面层'
        },
        {
          name: '网关层',
          components: ['api-gateway'],
          description: 'API网关和路由层'
        },
        {
          name: '业务层',
          components: ['analysis-service'],
          description: '核心业务逻辑层'
        }
      ],
      patterns: [
        {
          name: '分层架构',
          confidence: 0.92,
          evidence: ['清晰的分层结构', '职责分离明确'],
          implications: ['易于维护', '可扩展性强']
        }
      ],
      diagram: `graph TB
    subgraph "表现层"
        A[前端应用]
    end
    subgraph "网关层"
        B[API网关]
    end
    subgraph "业务层"
        C[分析服务]
        D[文档生成器]
    end
    subgraph "数据层"
        E[(数据库)]
        F[(缓存)]
    end
    
    A --> B
    B --> C
    C --> D
    C --> E
    C --> F`
    },
    requirementsAnalysis: {
      functionalRequirements: [
        {
          id: 'FR001',
          title: '代码仓库分析',
          description: '系统能够分析GitHub代码仓库，识别技术栈、架构模式和代码质量',
          priority: 'High' as const,
          category: '核心功能',
          source: '代码分析引擎模块'
        },
        {
          id: 'FR002',
          title: '智能文档生成',
          description: '基于分析结果自动生成架构文档、API文档、需求文档等',
          priority: 'High' as const,
          category: '文档管理',
          source: '文档生成器模块'
        }
      ],
      nonFunctionalRequirements: [
        {
          id: 'NFR001',
          title: '分析性能',
          description: '单个项目分析应在15分钟内完成',
          type: 'Performance' as const,
          metric: '处理时间',
          target: '< 15分钟'
        },
        {
          id: 'NFR002',
          title: '系统可靠性',
          description: '系统可用性应达到99.5%以上',
          type: 'Reliability' as const,
          metric: '可用性',
          target: '> 99.5%'
        }
      ],
      userStories: [
        {
          id: 'US001',
          title: '项目架构分析',
          asA: '开发者',
          iWant: '分析我的项目架构',
          soThat: '了解系统设计和改进方向',
          acceptanceCriteria: [
            '能够上传GitHub仓库地址',
            '生成详细的架构分析报告',
            '提供改进建议'
          ],
          priority: 'High' as const
        }
      ],
      acceptanceCriteria: [
        {
          storyId: 'US001',
          criteria: [
            '支持GitHub公开仓库分析',
            '分析报告包含技术栈、架构模式、质量指标',
            '提供可视化的架构图'
          ],
          testScenarios: [
            {
              given: '用户提供有效的GitHub仓库地址',
              when: '执行项目分析',
              then: '生成完整的分析报告'
            }
          ]
        }
      ],
      businessValue: {
        score: 85,
        factors: [
          {
            name: '开发效率提升',
            impact: 'High' as const,
            description: '自动化代码分析和文档生成显著提升开发效率'
          },
          {
            name: '代码质量保证',
            impact: 'High' as const,
            description: '通过智能分析帮助团队识别和改进代码质量问题'
          }
        ]
      }
    },
    developmentRules: {
      codingStandards: [
        {
          category: 'TypeScript规范',
          rules: [
            {
              id: 'TS001',
              description: '使用严格的TypeScript配置',
              severity: 'Error' as const,
              examples: [
                {
                  good: 'strict: true, noImplicitAny: true',
                  bad: 'strict: false',
                  explanation: '严格模式提供更好的类型安全'
                }
              ]
            }
          ],
          compliance: 92
        }
      ],
      bestPractices: [
        {
          category: '架构设计',
          practice: '模块化设计原则',
          rationale: '提高代码可维护性和可测试性',
          implementation: '使用清晰的模块边界和依赖注入',
          benefits: ['易于测试', '降低耦合', '提高复用性']
        }
      ],
      violations: [
        {
          file: '/src/lib/complex-module.ts',
          line: 45,
          rule: 'complexity',
          severity: 'Warning' as const,
          message: '函数复杂度过高 (15)',
          suggestion: '建议拆分为多个小函数'
        }
      ],
      recommendations: [
        {
          category: '代码质量',
          recommendation: '增加单元测试覆盖率',
          priority: 'High' as const,
          effort: 'Medium' as const,
          impact: '提高代码稳定性和维护性'
        }
      ],
      qualityGates: [
        {
          name: '代码覆盖率',
          criteria: [
            {
              metric: 'coverage',
              operator: '>=' as const,
              threshold: 80,
              actual: 78
            }
          ],
          threshold: 80,
          status: 'Warning' as const
        }
      ]
    },
    qualityMetrics: {
      maintainabilityIndex: 87,
      cyclomaticComplexity: 6.8,
      codeCoverage: 78,
      technicalDebt: 'Low' as const,
      bugProneness: 'Low' as const,
      reliability: 'High' as const
    }
  }
  
  return { basic, enhanced }
}

/**
 * 保存测试结果到文件
 */
async function saveTestResults(docs: any) {
  try {
    const outputDir = path.join(process.cwd(), 'test-output')
    
    // 确保输出目录存在
    try {
      await fs.mkdir(outputDir, { recursive: true })
    } catch (error) {
      // 目录已存在，忽略错误
    }
    
    // 保存每个文档
    const docFiles = [
      { name: 'analysis-enhanced.md', doc: docs.analysis },
      { name: 'design-enhanced.md', doc: docs.design },
      { name: 'requirements-enhanced.md', doc: docs.requirements },
      { name: 'rules-enhanced.md', doc: docs.rules }
    ]
    
    if (docs.api) {
      docFiles.push({ name: 'api-enhanced.md', doc: docs.api })
    }
    
    for (const { name, doc } of docFiles) {
      const filePath = path.join(outputDir, name)
      await fs.writeFile(filePath, doc.content, 'utf-8')
      console.log(`💾 已保存: ${filePath}`)
    }
    
    // 保存完整结果的JSON
    const jsonPath = path.join(outputDir, 'enhanced-analysis-result.json')
    await fs.writeFile(jsonPath, JSON.stringify(docs, null, 2), 'utf-8')
    console.log(`💾 已保存完整结果: ${jsonPath}`)
    
  } catch (error) {
    console.warn('⚠️  保存测试结果失败:', error.message)
  }
}

/**
 * 如果直接运行此文件，执行测试
 */
if (require.main === module) {
  testEnhancedAnalysisWithDemo()
    .then(() => {
      console.log('🎉 测试执行完成!')
      process.exit(0)
    })
    .catch((error) => {
      console.error('💥 测试失败:', error)
      process.exit(1)
    })
}