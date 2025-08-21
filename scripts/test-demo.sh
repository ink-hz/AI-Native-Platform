#!/bin/bash

echo "🎯 开始测试增强分析流程..."

# 测试API端点是否正常
echo "🔍 检查服务器状态..."
curl -s http://localhost:3002/api/analysis > /dev/null
if [ $? -eq 0 ]; then
    echo "✅ 服务器运行正常"
else
    echo "❌ 服务器未运行或无响应"
    exit 1
fi

echo ""
echo "📝 创建分析任务..."

# 创建分析任务
RESPONSE=$(curl -s -X POST http://localhost:3002/api/analysis \
  -H "Content-Type: application/json" \
  -d '{
    "name": "ZTP智能开发平台演示项目",
    "description": "基于AI技术的智能开发基础设施平台",
    "repoUrl": "https://github.com/microsoft/vscode",
    "branch": "main",
    "selectedAnalysis": ["architecture", "code-structure", "api-docs", "requirements"]
  }')

echo "📊 API响应: $RESPONSE"

# 检查是否成功创建任务
if echo "$RESPONSE" | grep -q '"success":true'; then
    echo "✅ 分析任务创建成功"
    
    # 提取任务ID (简单的JSON解析)
    TASK_ID=$(echo "$RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
    echo "📋 任务ID: $TASK_ID"
    
    echo ""
    echo "⏳ 等待分析完成 (这可能需要几分钟)..."
    
    # 等待分析完成
    for i in {1..30}; do
        sleep 10
        echo "⏱️  检查进度 (第${i}次)..."
        
        STATUS_RESPONSE=$(curl -s "http://localhost:3002/api/analysis?status=all")
        
        if echo "$STATUS_RESPONSE" | grep -q '"analysisStatus":"COMPLETED"'; then
            echo "✅ 分析完成!"
            break
        elif echo "$STATUS_RESPONSE" | grep -q '"analysisStatus":"FAILED"'; then
            echo "❌ 分析失败"
            exit 1
        else
            echo "🔄 分析进行中..."
        fi
        
        if [ $i -eq 30 ]; then
            echo "⏰ 分析超时"
            exit 1
        fi
    done
    
    echo ""
    echo "📚 检查生成的文档..."
    
    # 获取文档列表
    DOCS_RESPONSE=$(curl -s "http://localhost:3002/api/documents")
    
    if echo "$DOCS_RESPONSE" | grep -q '"success":true'; then
        echo "✅ 成功获取文档列表"
        
        # 统计文档数量
        DOC_COUNT=$(echo "$DOCS_RESPONSE" | grep -o '"title":' | wc -l)
        echo "📖 共生成 $DOC_COUNT 个文档"
        
        # 显示文档标题
        echo ""
        echo "📋 生成的文档:"
        echo "$DOCS_RESPONSE" | grep -o '"title":"[^"]*"' | sed 's/"title":"//g' | sed 's/"$//g' | nl
        
        echo ""
        echo "🎉 增强分析流程测试完成!"
        echo "🌐 访问 http://localhost:3002/knowledge-base 查看完整文档"
        
    else
        echo "❌ 获取文档列表失败"
        echo "$DOCS_RESPONSE"
        exit 1
    fi
    
else
    echo "❌ 分析任务创建失败"
    echo "$RESPONSE"
    exit 1
fi