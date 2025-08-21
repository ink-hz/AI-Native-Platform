#!/bin/bash

echo "🗑️ 开始清理所有文档..."

# 获取所有文档列表
echo "📋 获取文档列表..."
DOCS_RESPONSE=$(curl -s "http://localhost:3002/api/documents")

if echo "$DOCS_RESPONSE" | grep -q '"success":true'; then
    echo "✅ 成功获取文档列表"
    
    # 提取所有文档ID
    DOC_IDS=$(echo "$DOCS_RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
    
    if [ -z "$DOC_IDS" ]; then
        echo "📝 没有找到任何文档"
        exit 0
    fi
    
    # 统计文档数量
    DOC_COUNT=$(echo "$DOC_IDS" | wc -l)
    echo "📊 找到 $DOC_COUNT 个文档需要删除"
    
    # 删除每个文档
    SUCCESS_COUNT=0
    FAILED_COUNT=0
    
    for doc_id in $DOC_IDS; do
        echo "🗑️ 删除文档: $doc_id"
        
        DELETE_RESPONSE=$(curl -s -X DELETE "http://localhost:3002/api/documents/$doc_id")
        
        if echo "$DELETE_RESPONSE" | grep -q '"success":true'; then
            echo "   ✅ 删除成功"
            SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
        else
            echo "   ❌ 删除失败"
            FAILED_COUNT=$((FAILED_COUNT + 1))
        fi
    done
    
    echo ""
    echo "📈 删除统计:"
    echo "   ✅ 成功删除: $SUCCESS_COUNT 个文档"
    echo "   ❌ 删除失败: $FAILED_COUNT 个文档"
    
    if [ $FAILED_COUNT -eq 0 ]; then
        echo "🎉 所有文档删除完成!"
    else
        echo "⚠️  部分文档删除失败"
        exit 1
    fi
    
else
    echo "❌ 获取文档列表失败"
    echo "$DOCS_RESPONSE"
    exit 1
fi

echo ""
echo "🔍 验证删除结果..."
VERIFY_RESPONSE=$(curl -s "http://localhost:3002/api/documents")
REMAINING_COUNT=$(echo "$VERIFY_RESPONSE" | grep -o '"id":' | wc -l)

if [ $REMAINING_COUNT -eq 0 ]; then
    echo "✅ 验证完成: 所有文档已清空"
else
    echo "⚠️  验证结果: 还剩余 $REMAINING_COUNT 个文档"
fi

echo "🌐 访问 http://localhost:3002/knowledge-base 确认页面已清空"