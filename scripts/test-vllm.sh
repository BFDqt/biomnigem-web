#!/bin/bash

###############################################################################
# vLLM API 测试脚本
# 用途：测试vLLM服务是否正常运行
###############################################################################

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

# 默认配置
API_BASE_URL="http://localhost:8000"
API_KEY=""

# 解析命令行参数
while [[ $# -gt 0 ]]; do
    case $1 in
        --url)
            API_BASE_URL="$2"
            shift 2
            ;;
        --api-key)
            API_KEY="$2"
            shift 2
            ;;
        --help)
            echo "用法: $0 [选项]"
            echo "选项:"
            echo "  --url URL        API地址 (默认: http://localhost:8000)"
            echo "  --api-key KEY    API密钥"
            echo "  --help           显示此帮助信息"
            exit 0
            ;;
        *)
            log_error "未知参数: $1"
            echo "使用 --help 查看帮助"
            exit 1
            ;;
    esac
done

# 如果没有提供API Key，尝试从配置文件读取
if [ -z "$API_KEY" ] && [ -f "/root/biomnigem_config.txt" ]; then
    API_KEY=$(grep "API Key:" /root/biomnigem_config.txt | awk '{print $3}')
fi

# 如果还是没有API Key，提示用户
if [ -z "$API_KEY" ]; then
    log_warn "未提供API Key"
    read -p "请输入API Key (或按Enter跳过): " API_KEY
fi

echo "======================================"
echo "  vLLM API 测试"
echo "======================================"
echo "API地址: $API_BASE_URL"
if [ -n "$API_KEY" ]; then
    echo "API Key: ${API_KEY:0:10}..."
else
    echo "API Key: (未设置)"
fi
echo ""

# 测试1: 检查服务是否运行
log_info "测试1: 检查服务连接..."

if command -v curl &> /dev/null; then
    if curl -s --connect-timeout 5 "$API_BASE_URL" > /dev/null 2>&1; then
        log_info "✓ 服务连接成功"
    else
        log_error "✗ 无法连接到服务"
        exit 1
    fi
else
    log_error "curl未安装"
    exit 1
fi

echo ""

# 测试2: 获取模型列表
log_info "测试2: 获取模型列表..."

HEADERS=("Content-Type: application/json")
if [ -n "$API_KEY" ]; then
    HEADERS+=("Authorization: Bearer $API_KEY")
fi

MODELS_RESPONSE=$(curl -s -H "${HEADERS[0]}" ${HEADERS[1]:+-H "${HEADERS[1]}"} \
    "$API_BASE_URL/v1/models")

if echo "$MODELS_RESPONSE" | grep -q "qwen"; then
    log_info "✓ 模型列表获取成功"
    echo "$MODELS_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$MODELS_RESPONSE"
else
    log_error "✗ 模型列表获取失败"
    echo "响应: $MODELS_RESPONSE"
    exit 1
fi

echo ""

# 测试3: 测试非流式对话
log_info "测试3: 测试非流式对话..."

CHAT_RESPONSE=$(curl -s -X POST "$API_BASE_URL/v1/chat/completions" \
    -H "Content-Type: application/json" \
    ${API_KEY:+-H "Authorization: Bearer $API_KEY"} \
    -d '{
        "model": "qwen-8b",
        "messages": [
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": "Say hello in Chinese"}
        ],
        "max_tokens": 50,
        "temperature": 0.7
    }')

if echo "$CHAT_RESPONSE" | grep -q "choices"; then
    log_info "✓ 对话测试成功"
    
    # 提取并显示回复内容
    CONTENT=$(echo "$CHAT_RESPONSE" | python3 -c "
import json, sys
try:
    data = json.load(sys.stdin)
    print(data['choices'][0]['message']['content'])
except:
    print('解析失败')
" 2>/dev/null)
    
    if [ -n "$CONTENT" ]; then
        echo "模型回复: $CONTENT"
    else
        echo "原始响应:"
        echo "$CHAT_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$CHAT_RESPONSE"
    fi
else
    log_error "✗ 对话测试失败"
    echo "响应: $CHAT_RESPONSE"
    exit 1
fi

echo ""

# 测试4: 测试流式对话
log_info "测试4: 测试流式对话..."

echo -n "流式输出: "

curl -s -N -X POST "$API_BASE_URL/v1/chat/completions" \
    -H "Content-Type: application/json" \
    ${API_KEY:+-H "Authorization: Bearer $API_KEY"} \
    -d '{
        "model": "qwen-8b",
        "messages": [
            {"role": "user", "content": "Count from 1 to 5"}
        ],
        "max_tokens": 50,
        "stream": true
    }' | while IFS= read -r line; do
        if [[ $line == data:* ]]; then
            # 提取内容
            CONTENT=$(echo "$line" | sed 's/^data: //' | python3 -c "
import json, sys
try:
    data = json.loads(sys.stdin.read())
    if 'choices' in data and len(data['choices']) > 0:
        delta = data['choices'][0].get('delta', {})
        print(delta.get('content', ''), end='')
except:
    pass
" 2>/dev/null)
            echo -n "$CONTENT"
        fi
    done

echo ""
log_info "✓ 流式对话测试完成"

echo ""
echo "======================================"
echo "  所有测试通过！"
echo "======================================"
echo ""
log_info "vLLM API服务运行正常"
echo ""
echo "可以使用以下命令测试："
echo "  查看模型列表:"
echo "    curl $API_BASE_URL/v1/models"
echo ""
echo "  测试对话:"
echo "    curl -X POST $API_BASE_URL/v1/chat/completions \\"
echo "      -H 'Content-Type: application/json' \\"
if [ -n "$API_KEY" ]; then
    echo "      -H 'Authorization: Bearer $API_KEY' \\"
fi
echo "      -d '{"
echo "        \"model\": \"qwen-8b\","
echo "        \"messages\": [{\"role\": \"user\", \"content\": \"Hello\"}]"
echo "      }'"
echo ""


