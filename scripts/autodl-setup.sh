#!/bin/bash

###############################################################################
# BIOMNIGEM AutoDL 快速部署脚本
# 用途：在AutoDL平台上一键部署前端和vLLM服务
###############################################################################

set -e  # 遇到错误立即退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 日志函数
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 显示欢迎信息
clear
echo "======================================"
echo "  BIOMNIGEM AutoDL 部署脚本"
echo "======================================"
echo ""

# 检查是否在AutoDL环境
if [ ! -d "/root" ]; then
    log_warn "警告：似乎不在AutoDL环境中，继续部署可能遇到问题"
    read -p "是否继续？(y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# 步骤1: 检查系统环境
log_info "步骤1: 检查系统环境..."

# 检查Python
if command -v python3 &> /dev/null; then
    PYTHON_VERSION=$(python3 --version | awk '{print $2}')
    log_info "✓ Python: $PYTHON_VERSION"
else
    log_error "✗ Python未安装"
    exit 1
fi

# 检查Node.js
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    log_info "✓ Node.js: $NODE_VERSION"
else
    log_warn "✗ Node.js未安装，正在安装..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt install -y nodejs
fi

# 检查Nginx
if command -v nginx &> /dev/null; then
    log_info "✓ Nginx已安装"
else
    log_warn "✗ Nginx未安装，正在安装..."
    apt update && apt install -y nginx
fi

# 检查GPU
if command -v nvidia-smi &> /dev/null; then
    GPU_INFO=$(nvidia-smi --query-gpu=name --format=csv,noheader | head -1)
    log_info "✓ GPU: $GPU_INFO"
else
    log_warn "✗ 未检测到GPU，vLLM可能无法正常运行"
fi

echo ""

# 步骤2: 配置参数
log_info "步骤2: 配置部署参数..."

# 提示用户输入模型路径
read -p "请输入模型路径（例如：/root/models/qwen/Qwen2-7B-Instruct）: " MODEL_PATH
if [ ! -d "$MODEL_PATH" ]; then
    log_error "模型路径不存在: $MODEL_PATH"
    read -p "是否继续？模型路径可以稍后配置。(y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# 生成API Key
API_KEY="sk-$(openssl rand -hex 16)"
log_info "生成的API Key: $API_KEY"
log_warn "请妥善保存此API Key！"

# 询问是否修改端口
read -p "vLLM服务端口（默认8000）: " VLLM_PORT
VLLM_PORT=${VLLM_PORT:-8000}

read -p "前端服务端口（默认80）: " FRONTEND_PORT
FRONTEND_PORT=${FRONTEND_PORT:-80}

echo ""

# 步骤3: 安装vLLM
log_info "步骤3: 安装vLLM..."

if python3 -c "import vllm" 2>/dev/null; then
    log_info "✓ vLLM已安装"
else
    log_info "正在安装vLLM，这可能需要几分钟..."
    pip install vllm -i https://pypi.tuna.tsinghua.edu.cn/simple
fi

echo ""

# 步骤4: 创建vLLM启动脚本
log_info "步骤4: 创建vLLM启动脚本..."

cat > /root/start_vllm.sh << EOF
#!/bin/bash

# vLLM启动脚本
# 模型路径: $MODEL_PATH
# API Key: $API_KEY
# 端口: $VLLM_PORT

cd /root

vllm serve "$MODEL_PATH" \\
    --host 0.0.0.0 \\
    --port $VLLM_PORT \\
    --api-key "$API_KEY" \\
    --served-model-name qwen-8b \\
    --max-model-len 4096 \\
    --gpu-memory-utilization 0.85 \\
    --trust-remote-code \\
    --tensor-parallel-size 1 \\
    2>&1 | tee /root/vllm.log
EOF

chmod +x /root/start_vllm.sh
log_info "✓ vLLM启动脚本已创建: /root/start_vllm.sh"

# 创建systemd服务
cat > /etc/systemd/system/vllm.service << EOF
[Unit]
Description=vLLM API Server for BIOMNIGEM
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/root
ExecStart=/bin/bash /root/start_vllm.sh
Restart=on-failure
RestartSec=10
StandardOutput=append:/root/vllm.log
StandardError=append:/root/vllm_error.log

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
log_info "✓ systemd服务已创建"

echo ""

# 步骤5: 部署前端
log_info "步骤5: 部署前端应用..."

# 获取项目路径
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR"

# 安装依赖
if [ ! -d "node_modules" ]; then
    log_info "安装前端依赖..."
    npm install --registry=https://registry.npmmirror.com
fi

# 创建生产环境配置
log_info "配置环境变量..."
cat > .env.production << EOF
VITE_API_BASE_URL=
VITE_USE_VLLM=true
VITE_VLLM_API_KEY=
VITE_MOCK_API=false
EOF

# 构建前端
log_info "构建前端应用..."
npm run build

log_info "✓ 前端构建完成"

echo ""

# 步骤6: 配置Nginx
log_info "步骤6: 配置Nginx..."

cat > /etc/nginx/sites-available/biomnigem << EOF
server {
    listen $FRONTEND_PORT;
    server_name _;

    # 前端静态文件
    location / {
        root $PROJECT_DIR/dist;
        try_files \$uri \$uri/ /index.html;
        
        # 缓存静态资源
        location ~* \\.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf)$ {
            expires 7d;
            add_header Cache-Control "public, immutable";
        }
    }

    # API代理到vLLM
    location /v1/ {
        proxy_pass http://localhost:$VLLM_PORT;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        
        # 在Nginx层添加API Key认证
        proxy_set_header Authorization "Bearer $API_KEY";
        
        # 支持流式响应
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 300s;
        
        # CORS
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Content-Type, Authorization' always;
        
        if (\$request_method = 'OPTIONS') {
            return 204;
        }
    }
    
    # 健康检查
    location /health {
        return 200 "OK";
        add_header Content-Type text/plain;
    }
}
EOF

# 启用站点
ln -sf /etc/nginx/sites-available/biomnigem /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# 测试Nginx配置
if nginx -t 2>&1 | grep -q "successful"; then
    log_info "✓ Nginx配置测试通过"
else
    log_error "✗ Nginx配置测试失败"
    exit 1
fi

echo ""

# 步骤7: 启动服务
log_info "步骤7: 启动服务..."

# 启动vLLM
log_info "启动vLLM服务（这可能需要1-2分钟）..."
systemctl enable vllm
systemctl restart vllm

# 启动Nginx
log_info "启动Nginx服务..."
systemctl restart nginx

echo ""
log_info "等待服务启动..."
sleep 5

# 检查服务状态
VLLM_STATUS=$(systemctl is-active vllm || echo "inactive")
NGINX_STATUS=$(systemctl is-active nginx || echo "inactive")

echo ""
echo "======================================"
echo "  部署完成！"
echo "======================================"
echo ""
echo "服务状态:"
if [ "$VLLM_STATUS" = "active" ]; then
    echo -e "  vLLM:  ${GREEN}✓ 运行中${NC}"
else
    echo -e "  vLLM:  ${RED}✗ 未运行${NC}"
fi

if [ "$NGINX_STATUS" = "active" ]; then
    echo -e "  Nginx: ${GREEN}✓ 运行中${NC}"
else
    echo -e "  Nginx: ${RED}✗ 未运行${NC}"
fi

echo ""
echo "配置信息:"
echo "  API Key: $API_KEY"
echo "  vLLM端口: $VLLM_PORT"
echo "  前端端口: $FRONTEND_PORT"
echo ""
echo "访问地址:"
echo "  本地访问: http://localhost:$FRONTEND_PORT"
echo "  外网访问: 请在AutoDL控制台查看端口映射地址"
echo ""
echo "常用命令:"
echo "  查看vLLM日志: tail -f /root/vllm.log"
echo "  查看vLLM状态: systemctl status vllm"
echo "  查看Nginx状态: systemctl status nginx"
echo "  重启vLLM: systemctl restart vllm"
echo "  重启Nginx: systemctl restart nginx"
echo ""
echo "配置文件位置:"
echo "  vLLM启动脚本: /root/start_vllm.sh"
echo "  Nginx配置: /etc/nginx/sites-available/biomnigem"
echo "  前端代码: $PROJECT_DIR"
echo ""
echo -e "${YELLOW}重要提示：${NC}"
echo "  1. 请妥善保存API Key: $API_KEY"
echo "  2. vLLM首次启动可能需要1-2分钟加载模型"
echo "  3. 可以使用 'tail -f /root/vllm.log' 查看启动进度"
echo "  4. 在AutoDL控制台配置端口映射以允许外网访问"
echo ""
echo "======================================"

# 保存配置信息
cat > /root/biomnigem_config.txt << EOF
BIOMNIGEM 部署信息
==================
部署时间: $(date)
API Key: $API_KEY
vLLM端口: $VLLM_PORT
前端端口: $FRONTEND_PORT
模型路径: $MODEL_PATH
项目路径: $PROJECT_DIR
EOF

log_info "配置信息已保存到: /root/biomnigem_config.txt"

# 询问是否查看日志
echo ""
read -p "是否查看vLLM启动日志？(y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    tail -f /root/vllm.log
fi


