# BIOMNIGEM AutoDL 部署指南

本指南详细介绍如何在AutoDL平台上部署BIOMNIGEM前端和vLLM模型服务。

## 📋 目录

1. [AutoDL环境准备](#autodl环境准备)
2. [vLLM模型部署](#vllm模型部署)
3. [前端应用部署](#前端应用部署)
4. [网络配置与端口映射](#网络配置与端口映射)
5. [API对接配置](#api对接配置)
6. [常见问题排查](#常见问题排查)

---

## AutoDL环境准备

### 1. 创建AutoDL实例

**推荐配置：**
- GPU: RTX 3090/4090 或 A100 (根据模型大小选择)
- 镜像: PyTorch 2.0+ with CUDA 11.8+
- 硬盘: 50GB+ (存储模型和依赖)
- 区域: 选择延迟最低的区域

### 2. 连接到AutoDL实例

```bash
# 使用AutoDL提供的SSH命令连接
ssh -p [端口] root@[IP地址]
```

### 3. 基础环境配置

```bash
# 更新包管理器
apt update && apt upgrade -y

# 安装必要工具
apt install -y git curl wget vim nginx

# 安装Node.js (用于前端)
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# 验证安装
node --version  # 应该显示 v20.x
npm --version   # 应该显示 10.x
python --version # 应该显示 Python 3.x
```

---

## vLLM模型部署

### 1. 安装vLLM

```bash
# 创建虚拟环境（推荐）
cd ~
python -m venv vllm-env
source vllm-env/bin/activate

# 安装vLLM
pip install vllm -i https://pypi.tuna.tsinghua.edu.cn/simple
pip install openai -i https://pypi.tuna.tsinghua.edu.cn/simple

# 验证安装
python -c "import vllm; print(vllm.__version__)"
```

### 2. 下载或准备模型

```bash
# 方案1: 从HuggingFace下载模型
cd ~
mkdir -p models
cd models

# 使用modelscope下载（国内更快）
pip install modelscope -i https://pypi.tuna.tsinghua.edu.cn/simple

# 下载模型 (以Qwen2-7B为例)
python << 'EOF'
from modelscope import snapshot_download
model_dir = snapshot_download('qwen/Qwen2-7B-Instruct', 
                               cache_dir='/root/models',
                               revision='master')
print(f"模型下载完成: {model_dir}")
EOF

# 方案2: 如果模型已在本地，上传到AutoDL
# 使用AutoDL的文件管理器或scp上传
```

### 3. 创建vLLM启动脚本

```bash
# 创建启动脚本
cat > ~/start_vllm.sh << 'EOF'
#!/bin/bash

# 激活虚拟环境
source ~/vllm-env/bin/activate

# 设置模型路径
MODEL_PATH="/root/models/qwen/Qwen2-7B-Instruct"

# 生成随机API密钥（首次运行后请记录）
API_KEY="sk-$(openssl rand -hex 16)"
echo "API Key: $API_KEY"
echo "请保存此API Key，后续需要配置到前端"

# 启动vLLM服务
vllm serve $MODEL_PATH \
    --host 0.0.0.0 \
    --port 8000 \
    --api-key $API_KEY \
    --served-model-name qwen-8b \
    --max-model-len 4096 \
    --gpu-memory-utilization 0.85 \
    --trust-remote-code \
    --tensor-parallel-size 1 \
    2>&1 | tee ~/vllm.log
EOF

chmod +x ~/start_vllm.sh
```

### 4. 使用systemd管理vLLM服务（可选，推荐）

```bash
# 创建systemd服务文件
cat > /etc/systemd/system/vllm.service << 'EOF'
[Unit]
Description=vLLM API Server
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

# 重载systemd配置
systemctl daemon-reload

# 启动vLLM服务
systemctl start vllm

# 设置开机自启
systemctl enable vllm

# 查看服务状态
systemctl status vllm
```

### 5. 测试vLLM服务

```bash
# 等待服务启动（约1-2分钟）
sleep 60

# 测试API
curl http://localhost:8000/v1/models

# 测试对话（替换YOUR_API_KEY）
curl http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "model": "qwen-8b",
    "messages": [{"role": "user", "content": "你好"}],
    "max_tokens": 100
  }'
```

---

## 前端应用部署

### 1. 克隆项目代码

```bash
cd ~
git clone <your-repository-url> biomnigem-web
cd biomnigem-web/biomnigem-web

# 或者使用AutoDL文件管理器上传项目文件
```

### 2. 安装依赖

```bash
# 安装前端依赖
npm install

# 如果遇到网络问题，使用国内镜像
npm install --registry=https://registry.npmmirror.com
```

### 3. 配置前端API地址

修改 `src/lib/api.ts`，将API地址改为AutoDL实例地址：

```bash
# 创建环境变量文件
cat > .env.production << 'EOF'
# AutoDL实例的公网地址（需要在AutoDL控制台查看）
VITE_API_BASE_URL=http://localhost:8000
VITE_MOCK_API=false
EOF
```

**或者**直接修改 `src/lib/api.ts`：

```typescript
// 方案1: 直接连接vLLM (适合测试)
const API_BASE_URL = 'http://localhost:8000';
const API_ENDPOINT = `${API_BASE_URL}/v1/chat/completions`;

// 方案2: 使用AutoDL的端口映射 (见下文)
const API_BASE_URL = 'https://autodl-container-xxxx.autodl.com:端口';
const API_ENDPOINT = `${API_BASE_URL}/v1/chat/completions`;
```

### 4. 修改API调用代码

由于直接使用vLLM的OpenAI兼容API，需要修改 `src/lib/api.ts`：

```typescript
// 在 startChatStream 函数中修改
export async function startChatStream(messages: Message[]): Promise<ReadableStreamDefaultReader<Uint8Array>> {
  try {
    const apiMessages = [
      SYSTEM_MESSAGE,
      ...messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))
    ];

    const requestBody = {
      model: 'qwen-8b', // 与vLLM启动时的--served-model-name一致
      messages: apiMessages,
      stream: true,
      temperature: 0.7,
      max_tokens: 2048
    };

    const response = await fetch(`${API_BASE_URL}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer YOUR_VLLM_API_KEY`, // 使用vLLM的API密钥
      },
      body: JSON.stringify(requestBody),
    });

    // ... 其余代码保持不变
  }
}
```

### 5. 构建前端

```bash
# 生产环境构建
npm run build

# 构建完成后，dist目录包含所有静态文件
ls -lh dist/
```

### 6. 配置Nginx服务

```bash
# 创建Nginx配置
cat > /etc/nginx/sites-available/biomnigem << 'EOF'
server {
    listen 80;
    server_name _;

    # 前端静态文件
    location / {
        root /root/biomnigem-web/biomnigem-web/dist;
        try_files $uri $uri/ /index.html;
        
        # 缓存静态资源
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf)$ {
            expires 7d;
            add_header Cache-Control "public, immutable";
        }
    }

    # 代理vLLM API
    location /v1/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        # 支持流式响应
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 300s;
        
        # CORS headers
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Content-Type, Authorization' always;
        
        if ($request_method = 'OPTIONS') {
            return 204;
        }
    }
}
EOF

# 启用站点
ln -sf /etc/nginx/sites-available/biomnigem /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# 测试配置
nginx -t

# 重启Nginx
systemctl restart nginx
```

### 7. 启动前端服务

```bash
# 方案1: 使用Nginx（推荐）
systemctl status nginx

# 方案2: 使用npm preview（开发测试）
cd ~/biomnigem-web/biomnigem-web
npm run preview -- --host 0.0.0.0 --port 5173
```

---

## 网络配置与端口映射

### AutoDL端口映射设置

AutoDL提供自定义端口映射功能，让外网可以访问您的服务。

### 1. 在AutoDL控制台配置端口映射

登录 AutoDL 控制台 → 找到您的实例 → "自定义服务" → 添加端口映射：

**前端访问：**
- 容器内端口: `80` (Nginx)
- 公网端口: 自动分配
- 协议: HTTP

**vLLM API访问（如需外网直接访问）：**
- 容器内端口: `8000`
- 公网端口: 自动分配
- 协议: HTTP

### 2. 获取外网访问地址

配置完成后，AutoDL会提供类似的地址：

```
前端地址: https://autodl-container-xxxx-80.autodl.com
API地址: https://autodl-container-xxxx-8000.autodl.com
```

### 3. 使用AutoDL内网（推荐）

如果前端和vLLM在同一个AutoDL实例上，直接使用 `localhost` 即可，无需额外端口映射：

```typescript
// src/lib/api.ts
const API_BASE_URL = 'http://localhost:8000';
```

前端通过Nginx代理访问vLLM，对外只暴露一个端口（80）。

---

## API对接配置

### 完整的 api.ts 配置示例

创建一个新的配置文件来管理API地址：

```bash
cat > ~/biomnigem-web/biomnigem-web/src/lib/api.autodl.ts << 'EOF'
import type { ApiRequest, Message, Role } from './types';

// AutoDL 配置
const VLLM_API_KEY = 'YOUR_VLLM_API_KEY'; // 从vLLM启动日志获取
const API_BASE_URL = 'http://localhost:8000'; // 本地访问
// 或使用AutoDL外网地址: 'https://autodl-container-xxxx-8000.autodl.com'

const API_ENDPOINT = `${API_BASE_URL}/v1/chat/completions`;
const DEFAULT_MODEL = 'qwen-8b';

const SYSTEM_MESSAGE = {
  role: 'system' as Role,
  content: `You are BIOMNIGEM, a specialized biology chatbot...`
};

export async function startChatStream(messages: Message[]): Promise<ReadableStreamDefaultReader<Uint8Array>> {
  try {
    const apiMessages = [
      SYSTEM_MESSAGE,
      ...messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))
    ];

    const requestBody = {
      model: DEFAULT_MODEL,
      messages: apiMessages,
      stream: true,
      temperature: 0.7,
      max_tokens: 2048
    };

    console.log('Connecting to vLLM API:', API_ENDPOINT);

    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${VLLM_API_KEY}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error:', errorText);
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    if (!response.body) {
      throw new Error('No response body received from API');
    }

    return response.body.getReader();

  } catch (error) {
    console.error('Error starting chat stream:', error);
    throw error;
  }
}

export async function sendChatMessage(messages: Message[]): Promise<string> {
  try {
    const apiMessages = [
      SYSTEM_MESSAGE,
      ...messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))
    ];

    const requestBody = {
      model: DEFAULT_MODEL,
      messages: apiMessages,
      stream: false,
      temperature: 0.7,
      max_tokens: 2048
    };

    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${VLLM_API_KEY}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.choices && data.choices[0] && data.choices[0].message) {
      return data.choices[0].message.content;
    }

    throw new Error('Invalid response format from API');

  } catch (error) {
    console.error('Error sending chat message:', error);
    throw error;
  }
}
EOF
```

### 替换原有的api.ts

```bash
cd ~/biomnigem-web/biomnigem-web/src/lib
cp api.ts api.ts.backup
cp api.autodl.ts api.ts
```

---

## 快速部署脚本

为了简化部署流程，创建一个一键部署脚本：

```bash
cat > ~/deploy_biomnigem.sh << 'EOF'
#!/bin/bash

echo "======================================"
echo "BIOMNIGEM AutoDL 一键部署脚本"
echo "======================================"

# 1. 检查vLLM服务状态
echo "检查vLLM服务..."
if systemctl is-active --quiet vllm; then
    echo "✓ vLLM服务运行中"
    VLLM_PORT=$(curl -s http://localhost:8000/v1/models | grep -q "qwen" && echo "✓ API正常" || echo "✗ API异常")
else
    echo "✗ vLLM服务未运行，正在启动..."
    systemctl start vllm
    echo "等待vLLM启动..."
    sleep 60
fi

# 2. 构建前端
echo "构建前端应用..."
cd ~/biomnigem-web/biomnigem-web
npm run build

if [ $? -eq 0 ]; then
    echo "✓ 前端构建成功"
else
    echo "✗ 前端构建失败"
    exit 1
fi

# 3. 重启Nginx
echo "重启Nginx..."
systemctl restart nginx

if systemctl is-active --quiet nginx; then
    echo "✓ Nginx运行中"
else
    echo "✗ Nginx启动失败"
    exit 1
fi

# 4. 显示访问信息
echo ""
echo "======================================"
echo "部署完成！"
echo "======================================"
echo "本地访问: http://localhost"
echo "外网访问: 请在AutoDL控制台查看端口映射地址"
echo ""
echo "服务状态检查:"
echo "- vLLM: systemctl status vllm"
echo "- Nginx: systemctl status nginx"
echo ""
echo "日志查看:"
echo "- vLLM日志: tail -f ~/vllm.log"
echo "- Nginx日志: tail -f /var/log/nginx/error.log"
echo "======================================"
EOF

chmod +x ~/deploy_biomnigem.sh
```

运行一键部署：

```bash
~/deploy_biomnigem.sh
```

---

## 常见问题排查

### 1. vLLM启动失败

**检查GPU状态：**
```bash
nvidia-smi
```

**查看vLLM日志：**
```bash
tail -100 ~/vllm.log
journalctl -u vllm -n 100
```

**常见问题：**
- GPU内存不足：减小 `--gpu-memory-utilization` 参数
- CUDA版本不匹配：检查PyTorch和CUDA版本
- 模型路径错误：确认 `MODEL_PATH` 正确

### 2. 前端无法连接API

**测试API连通性：**
```bash
# 在AutoDL实例内测试
curl http://localhost:8000/v1/models

# 测试完整对话
curl -X POST http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "model": "qwen-8b",
    "messages": [{"role": "user", "content": "测试"}]
  }'
```

**检查Nginx代理配置：**
```bash
nginx -t
cat /etc/nginx/sites-enabled/biomnigem
```

**查看浏览器控制台：**
- 打开浏览器开发者工具
- 查看Network标签页
- 检查API请求是否发送成功
- 查看CORS错误

### 3. 流式输出不工作

**检查Nginx配置：**
确保以下配置存在：
```nginx
proxy_buffering off;
proxy_cache off;
proxy_read_timeout 300s;
```

**检查前端streamParser：**
```bash
cat ~/biomnigem-web/biomnigem-web/src/utils/streamParser.ts
```

### 4. API Key错误

**重新获取API Key：**
```bash
# 查看vLLM日志中的API Key
grep "API Key" ~/vllm.log

# 或重新生成
echo "sk-$(openssl rand -hex 16)"
```

**更新前端配置：**
修改 `src/lib/api.ts` 中的 `VLLM_API_KEY`

### 5. AutoDL端口映射无法访问

**检查防火墙：**
```bash
# AutoDL通常不需要配置防火墙，但可以检查
ufw status
```

**检查服务监听：**
```bash
netstat -tlnp | grep 80    # Nginx
netstat -tlnp | grep 8000  # vLLM
```

**使用正确的地址：**
- AutoDL提供的是 HTTPS 地址
- 确保前端配置使用完整的 `https://` 前缀

### 6. 性能优化

**vLLM优化：**
```bash
# 调整显存占用
--gpu-memory-utilization 0.9  # 提高GPU利用率

# 启用量化（如果模型支持）
--quantization awq  # 或 gptq

# 调整并行度
--tensor-parallel-size 2  # 多GPU
```

**前端优化：**
```bash
# 启用gzip压缩（Nginx配置）
gzip on;
gzip_types text/plain text/css application/json application/javascript text/xml;
```

---

## 监控与维护

### 1. 创建监控脚本

```bash
cat > ~/monitor.sh << 'EOF'
#!/bin/bash

echo "BIOMNIGEM 系统监控"
echo "===================="
date

echo -e "\n【GPU状态】"
nvidia-smi --query-gpu=name,temperature.gpu,utilization.gpu,memory.used,memory.total --format=csv,noheader

echo -e "\n【服务状态】"
systemctl is-active vllm && echo "vLLM: ✓ 运行中" || echo "vLLM: ✗ 已停止"
systemctl is-active nginx && echo "Nginx: ✓ 运行中" || echo "Nginx: ✗ 已停止"

echo -e "\n【端口监听】"
netstat -tlnp | grep -E ':(80|8000) '

echo -e "\n【磁盘空间】"
df -h / | tail -1

echo -e "\n【最近错误】"
tail -5 ~/vllm_error.log 2>/dev/null || echo "无错误日志"
EOF

chmod +x ~/monitor.sh
```

### 2. 设置定时任务

```bash
# 每小时检查一次服务状态
(crontab -l 2>/dev/null; echo "0 * * * * ~/monitor.sh >> ~/monitor.log") | crontab -
```

### 3. 查看实时日志

```bash
# vLLM日志
tail -f ~/vllm.log

# Nginx访问日志
tail -f /var/log/nginx/access.log

# Nginx错误日志
tail -f /var/log/nginx/error.log
```

---

## 总结

完整的部署流程：

1. **准备AutoDL实例** → 选择合适的GPU和镜像
2. **部署vLLM** → 下载模型，启动API服务
3. **部署前端** → 构建静态文件，配置Nginx
4. **配置网络** → 设置端口映射，测试连通性
5. **测试验证** → 确保所有功能正常工作
6. **监控维护** → 设置日志和监控

如有问题，请查看日志文件或参考常见问题排查部分。

---

## 附录：常用命令速查

```bash
# 服务管理
systemctl start/stop/restart vllm
systemctl start/stop/restart nginx

# 日志查看
tail -f ~/vllm.log
tail -f /var/log/nginx/error.log

# 端口检查
netstat -tlnp | grep 8000
netstat -tlnp | grep 80

# GPU监控
nvidia-smi
watch -n 1 nvidia-smi

# 重新部署前端
cd ~/biomnigem-web/biomnigem-web
npm run build
systemctl restart nginx

# 测试API
curl http://localhost:8000/v1/models
```

祝部署顺利！🚀


