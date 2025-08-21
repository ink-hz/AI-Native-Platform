import { NextResponse } from 'next/server'

export async function GET() {
  const apiDocumentation = {
    title: "ZTP Knowledge Base MCP Service API",
    version: "1.0.0",
    description: "基于ZTP项目知识库的MCP服务API，提供智能文档检索和上下文服务",
    baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",
    
    authentication: {
      type: "none",
      note: "当前版本无需认证，生产环境建议添加API Key认证"
    },

    endpoints: {
      "GET /api/mcp": {
        description: "MCP服务主要接口",
        parameters: {
          action: {
            type: "string",
            required: true,
            enum: ["info", "search", "retrieve", "context", "list"],
            description: "操作类型"
          }
        },
        
        actions: {
          info: {
            description: "获取MCP服务信息和能力",
            example: "/api/mcp?action=info",
            response: {
              name: "ZTP Knowledge Base MCP Service",
              version: "1.0.0",
              capabilities: ["search", "retrieve", "context"],
              stats: { total: 4, byType: { analysis: 1, design: 1, requirements: 1, rules: 1 } }
            }
          },

          search: {
            description: "搜索知识库文档",
            parameters: {
              query: { type: "string", required: true, description: "搜索关键词" },
              limit: { type: "number", default: 10, description: "返回结果数量限制" }
            },
            example: "/api/mcp?action=search&query=微服务架构&limit=5",
            response: {
              query: "微服务架构",
              results: [
                {
                  id: "design",
                  title: "系统设计文档",
                  type: "design",
                  relevanceScore: 85,
                  excerpt: "ZTP项目采用微服务架构...",
                  lastModified: "2024-01-01T00:00:00.000Z"
                }
              ]
            }
          },

          retrieve: {
            description: "获取完整文档内容",
            parameters: {
              id: { type: "string", required: true, description: "文档ID" }
            },
            example: "/api/mcp?action=retrieve&id=design",
            response: {
              document: {
                id: "design",
                title: "系统设计文档",
                type: "design",
                content: "# 系统设计文档\n\n## 架构概览...",
                lastModified: "2024-01-01T00:00:00.000Z"
              }
            }
          },

          context: {
            description: "获取AI模型所需的上下文信息",
            parameters: {
              query: { type: "string", required: true, description: "查询问题" },
              maxDocs: { type: "number", default: 5, description: "最大文档数量" }
            },
            example: "/api/mcp?action=context&query=如何实现用户认证&maxDocs=3",
            response: {
              query: "如何实现用户认证",
              context: "基于ZTP项目知识库（共4个文档，找到3个相关文档）：\n\n## 文档 1: 安全架构设计...",
              maxDocuments: 3,
              metadata: {
                totalDocuments: 4,
                generatedAt: "2024-01-01T00:00:00.000Z",
                source: "ZTP Knowledge Base"
              }
            }
          },

          list: {
            description: "列出文档",
            parameters: {
              type: { type: "string", enum: ["analysis", "design", "requirements", "rules"], description: "文档类型过滤" }
            },
            example: "/api/mcp?action=list&type=design",
            response: {
              documents: [
                {
                  id: "design",
                  title: "系统设计文档",
                  type: "design",
                  lastModified: "2024-01-01T00:00:00.000Z",
                  summary: "ZTP项目系统设计文档，包含架构设计..."
                }
              ]
            }
          }
        }
      },

      "POST /api/mcp": {
        description: "MCP服务高级接口",
        contentType: "application/json",
        actions: {
          batch_search: {
            description: "批量搜索多个查询",
            body: {
              action: "batch_search",
              queries: ["微服务架构", "用户认证", "数据库设计"],
              limit: 3
            },
            response: {
              batchResults: [
                {
                  query: "微服务架构",
                  results: [/* 搜索结果 */]
                }
              ]
            }
          },

          semantic_search: {
            description: "语义搜索（包含更多上下文）",
            body: {
              action: "semantic_search",
              query: "如何实现安全认证",
              contextWindow: 1000
            },
            response: {
              query: "如何实现安全认证",
              results: [
                {
                  id: "design",
                  title: "系统设计文档",
                  relevantContext: "详细的相关上下文内容...",
                  relevanceScore: 92
                }
              ]
            }
          },

          refresh: {
            description: "刷新知识库（重新加载文档）",
            body: {
              action: "refresh"
            },
            response: {
              message: "Knowledge base refreshed successfully",
              stats: { total: 4, byType: {} }
            }
          }
        }
      }
    },

    integrationExamples: {
      curl: {
        search: `curl -X GET "http://localhost:3000/api/mcp?action=search&query=微服务架构&limit=5"`,
        context: `curl -X GET "http://localhost:3000/api/mcp?action=context&query=用户认证实现&maxDocs=3"`,
        batchSearch: `curl -X POST "http://localhost:3000/api/mcp" \\
  -H "Content-Type: application/json" \\
  -d '{"action": "batch_search", "queries": ["架构设计", "安全认证"], "limit": 3}'`
      },

      javascript: {
        basic: `// 基础搜索
const response = await fetch('/api/mcp?action=search&query=微服务架构&limit=5')
const data = await response.json()
console.log(data.results)

// 获取AI上下文
const contextResponse = await fetch('/api/mcp?action=context&query=用户认证&maxDocs=3')
const contextData = await contextResponse.json()
console.log(contextData.context)`,

        advanced: `// 批量搜索
const batchResponse = await fetch('/api/mcp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'batch_search',
    queries: ['架构设计', '安全认证', '数据库'],
    limit: 3
  })
})
const batchData = await batchResponse.json()`
      },

      python: {
        basic: `import requests

# 搜索文档
response = requests.get('http://localhost:3000/api/mcp', params={
    'action': 'search',
    'query': '微服务架构',
    'limit': 5
})
results = response.json()

# 获取上下文
context_response = requests.get('http://localhost:3000/api/mcp', params={
    'action': 'context',
    'query': '用户认证实现',
    'maxDocs': 3
})
context = context_response.json()['context']`,

        claudeIntegration: `# Claude集成示例
import anthropic

def get_ztp_context(query):
    response = requests.get('http://localhost:3000/api/mcp', params={
        'action': 'context',
        'query': query,
        'maxDocs': 5
    })
    return response.json()['context']

# 在Claude请求中使用
client = anthropic.Anthropic(api_key="your-api-key")

user_question = "ZTP项目的架构设计理念是什么？"
context = get_ztp_context(user_question)

message = client.messages.create(
    model="claude-3-sonnet-20240229",
    max_tokens=2000,
    messages=[{
        "role": "user",
        "content": f"基于以下ZTP项目知识库信息回答问题：\\n\\n{context}\\n\\n问题：{user_question}"
    }]
)

print(message.content)`
      }
    },

    documentTypes: {
      analysis: "项目分析文档 - 包含项目分析、技术调研等",
      design: "系统设计文档 - 包含架构设计、接口设计等", 
      requirements: "需求规格文档 - 包含功能需求、非功能需求等",
      rules: "编码规范文档 - 包含代码规范、最佳实践等"
    },

    errorCodes: {
      400: "请求参数错误",
      404: "文档未找到",
      500: "服务器内部错误"
    },

    rateLimits: {
      note: "当前版本无限制，生产环境建议添加频率限制"
    },

    changelog: {
      "1.0.0": "初始版本，支持基础的搜索、检索、上下文获取功能"
    }
  }

  return NextResponse.json(apiDocumentation, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8'
    }
  })
}