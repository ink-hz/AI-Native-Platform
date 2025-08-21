#!/bin/bash

echo "🚀 开始导入demo文档到knowledge-base..."

# API端点
API_URL="http://localhost:3002/api/documents"

# 创建临时文件用于存储JSON数据
create_document() {
    local filename="$1"
    local title="$2"
    local category="$3"
    local content="$4"
    local tags="$5"
    local read_time="$6"
    
    # 生成唯一ID
    local id="ztp-demo-$(basename $filename .md)-$(date +%s)"
    local created_at=$(date -Iseconds)
    
    echo "📄 创建文档: $title"
    
    # 创建临时JSON文件
    local temp_file=$(mktemp)
    
    # 写入JSON数据（使用jq确保正确的JSON格式）
    jq -n \
        --arg id "$id" \
        --arg title "$title" \
        --arg category "$category" \
        --arg content "$content" \
        --argjson tags "$tags" \
        --arg readTime "$read_time" \
        --arg createdAt "$created_at" \
        --arg repository "ZTP零信任平台演示项目" \
        '{
            id: $id,
            title: $title,
            category: $category,
            content: $content,
            tags: $tags,
            readTime: $readTime,
            createdAt: $createdAt,
            repository: $repository
        }' > "$temp_file"
    
    # 发送POST请求
    response=$(curl -s -X POST "$API_URL" \
        -H "Content-Type: application/json" \
        -d @"$temp_file")
    
    # 清理临时文件
    rm "$temp_file"
    
    # 检查响应
    if echo "$response" | jq -e '.success' > /dev/null 2>&1; then
        echo "   ✅ 创建成功"
        return 0
    else
        echo "   ❌ 创建失败"
        echo "   错误信息: $(echo "$response" | jq -r '.error // "未知错误"')"
        return 1
    fi
}

# 检查依赖
if ! command -v jq &> /dev/null; then
    echo "❌ 需要安装jq工具"
    echo "   Ubuntu/Debian: sudo apt-get install jq"
    echo "   CentOS/RHEL: sudo yum install jq"
    exit 1
fi

# 文档目录
DOCS_DIR="docs/demo/result"

if [ ! -d "$DOCS_DIR" ]; then
    echo "❌ 目录不存在: $DOCS_DIR"
    exit 1
fi

echo "📁 文档目录: $DOCS_DIR"
echo ""

# 导入统计
success_count=0
failed_count=0

# 导入analysis.md
if [ -f "$DOCS_DIR/analysis.md" ]; then
    echo "📊 导入分析文档..."
    content=$(cat "$DOCS_DIR/analysis.md")
    tags='["ZTP", "微服务", "Go", "架构分析", "零信任平台"]'
    
    if create_document "analysis.md" "ZTP项目代码分析报告" "架构分析" "$content" "$tags" "15分钟"; then
        ((success_count++))
    else
        ((failed_count++))
    fi
    echo ""
fi

# 导入design.md
if [ -f "$DOCS_DIR/design.md" ]; then
    echo "🎨 导入设计文档..."
    content=$(cat "$DOCS_DIR/design.md")
    tags='["ZTP", "系统设计", "架构图", "数据流", "Mermaid"]'
    
    if create_document "design.md" "ZTP系统设计文档" "系统设计" "$content" "$tags" "25分钟"; then
        ((success_count++))
    else
        ((failed_count++))
    fi
    echo ""
fi

# 导入requirements.md
if [ -f "$DOCS_DIR/requirements.md" ]; then
    echo "📋 导入需求文档..."
    content=$(cat "$DOCS_DIR/requirements.md")
    tags='["ZTP", "需求文档", "EARS", "用户故事", "功能需求"]'
    
    if create_document "requirements.md" "ZTP项目需求文档" "需求分析" "$content" "$tags" "20分钟"; then
        ((success_count++))
    else
        ((failed_count++))
    fi
    echo ""
fi

# 导入rules.md
if [ -f "$DOCS_DIR/rules.md" ]; then
    echo "📜 导入编码规则..."
    content=$(cat "$DOCS_DIR/rules.md")
    tags='["ZTP", "编码规范", "开发标准", "Go", "最佳实践"]'
    
    if create_document "rules.md" "ZTP项目编码规则" "开发规范" "$content" "$tags" "30分钟"; then
        ((success_count++))
    else
        ((failed_count++))
    fi
    echo ""
fi

# 输出统计结果
echo "=================================================="
echo "📊 导入统计:"
echo "  ✅ 成功: $success_count 个文档"
echo "  ❌ 失败: $failed_count 个文档"
echo "=================================================="

if [ $success_count -gt 0 ]; then
    echo ""
    echo "🎉 文档导入完成!"
    echo "🌐 访问 http://localhost:3002/knowledge-base 查看文档"
    
    # 获取文档列表
    echo ""
    echo "📚 当前文档列表:"
    response=$(curl -s "$API_URL")
    if echo "$response" | jq -e '.success' > /dev/null 2>&1; then
        count=$(echo "$response" | jq '.data | length')
        echo "   总计: $count 个文档"
    fi
else
    echo ""
    echo "❌ 没有成功导入任何文档"
    exit 1
fi