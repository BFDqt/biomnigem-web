# BIOMNIGEM AutoDL 快速开始指南

本指南帮助您在5分钟内在AutoDL上部署BIOMNIGEM。

## 🚀 一键部署

### 步骤1: 创建AutoDL实例

1. 登录 [AutoDL](https://www.autodl.com/)
2. 选择GPU实例（推荐RTX 3090/4090或A100）
3. 选择镜像：**PyTorch 2.0+ with CUDA 11.8+**
4. 硬盘空间：至少50GB
5. 创建并启动实例

### 步骤2: 上传项目代码

```bash
# 方法1: 使用Git
cd ~
git clone <your-repository-url> biomnigem-web

# 方法2: 使用AutoDL文件管理器上传
# 将项目文件夹上传到 /root/biomnigem-web
```

### 步骤3: 运行一键部署脚本

```bash
cd ~/biomnigem-web/biomnigem-web
chmod +x scripts/*.sh
./scripts/autodl-setup.sh
```

脚本会自动完成以下操作：
- ✓ 检查并安装所需依赖（Node.js, Nginx等）
- ✓ 安装vLLM
- ✓ 配置并启动vLLM服务
- ✓ 构建前端应用
- ✓ 配置Nginx反向代理
- ✓ 启动所有服务

### 步骤4: 配置AutoDL端口映射

1. 在AutoDL控制台找到您的实例
2. 点击"自定义服务"
3. 添加端口映射：
   - **容器端口**: 80
   - **服务名称**: biomnigem-web
4. 保存后获取外网访问地址

### 步骤5: 访问应用

- **本地访问**: `http://localhost`
- **外网访问**: AutoDL提供的映射地址（如 `https://autodl-container-xxxx-80.autodl.com`）

---

## 📋 手动部署（高级用户）

如果您希望手动控制每个步骤，请参考完整的部署指南：

### 1. 安装依赖

```bash
# 更新系统
apt update && apt upgrade -y

# 安装Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs nginx git

# 安装vLLM
pip install vllm -i https://pypi.tuna.tsinghua.edu.cn/simple
```

### 2. 下载模型

```bash
# 使用modelscope下载模型
pip install modelscope
python << 'EOF'
from modelscope import snapshot_download
model_dir = snapshot_download('qwen/Qwen2-7B-Instruct', 
                               cache_dir='/root/models')
print(f"模型路径: {model_dir}")
EOF
```

### 3. 启动vLLM

```bash
# 生成API Key
API_KEY="sk-$(openssl rand -hex 16)"
echo "API Key: $API_KEY" | tee ~/vllm_api_key.txt

# 启动vLLM服务
vllm serve /root/models/qwen/Qwen2-7B-Instruct \
    --host 0.0.0.0 \
    --port 8000 \
    --api-key "$API_KEY" \
    --served-model-name qwen-8b \
    --max-model-len 4096 \
    --gpu-memory-utilization 0.85 \
    --trust-remote-code
```

### 4. 配置前端

```bash
cd ~/biomnigem-web/biomnigem-web

# 安装依赖
npm install

# 创建环境配置（API Key留空，由Nginx统一处理）
cat > .env.production << 'EOF'
VITE_API_BASE_URL=
VITE_USE_VLLM=true
VITE_VLLM_API_KEY=
VITE_MOCK_API=false
EOF

# 构建
npm run build
```

### 5. 配置Nginx

```bash
cat > /etc/nginx/sites-available/biomnigem << EOF
server {
    listen 80;
    server_name _;

    location / {
        root /root/biomnigem-web/biomnigem-web/dist;
        try_files \$uri \$uri/ /index.html;
    }

    location /v1/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Authorization "Bearer $API_KEY";
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 300s;
    }
}
EOF

ln -sf /etc/nginx/sites-available/biomnigem /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl restart nginx
```

---

## 🧪 测试部署

### 测试vLLM API

```bash
cd ~/biomnigem-web/biomnigem-web
./scripts/test-vllm.sh
```

### 手动测试

```bash
# 测试模型列表
curl http://localhost:8000/v1/models

# 测试对话
curl -X POST http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "model": "qwen-8b",
    "messages": [{"role": "user", "content": "你好"}]
  }'

# 测试前端
curl http://localhost
```

---

## 🔧 常用命令

### 服务管理

```bash
# 查看服务状态
systemctl status vllm
systemctl status nginx

# 重启服务
systemctl restart vllm
systemctl restart nginx

# 查看日志
tail -f /root/vllm.log
tail -f /var/log/nginx/error.log
```

### GPU监控

```bash
# 实时监控GPU使用
watch -n 1 nvidia-smi

# 查看GPU温度和利用率
nvidia-smi --query-gpu=name,temperature.gpu,utilization.gpu,memory.used --format=csv
```

### 重新部署前端

```bash
cd ~/biomnigem-web/biomnigem-web
npm run build
systemctl restart nginx
```

---

## 🐛 故障排查

### vLLM无法启动

**问题**: vLLM服务启动失败

**解决方案**:
```bash
# 查看详细日志
journalctl -u vllm -n 100

# 检查GPU状态
nvidia-smi

# 检查模型路径
ls -lh /root/models/qwen/Qwen2-7B-Instruct

# 降低GPU内存使用
# 修改 /root/start_vllm.sh 中的 --gpu-memory-utilization 0.85 改为 0.7
```

### 前端无法加载

**问题**: 访问前端显示404或空白页

**解决方案**:
```bash
# 检查dist目录
ls -lh ~/biomnigem-web/biomnigem-web/dist

# 重新构建
cd ~/biomnigem-web/biomnigem-web
npm run build

# 检查Nginx配置
nginx -t
cat /etc/nginx/sites-enabled/biomnigem

# 重启Nginx
systemctl restart nginx
```

### API连接失败

**问题**: 前端无法连接到vLLM API

**解决方案**:
```bash
# 1. 检查vLLM是否运行
curl http://localhost:8000/v1/models

# 2. 检查Nginx代理配置
cat /etc/nginx/sites-available/biomnigem | grep -A 10 "location /v1"

# 3. 查看浏览器控制台错误
# 打开浏览器开发者工具 → Console/Network

# 4. 测试Nginx代理
curl http://localhost/v1/models
```

### CORS错误

**问题**: 浏览器显示CORS错误

**解决方案**:
使用Nginx代理方案（已在一键部署中配置），确保前端和API在同一域名下访问。

---

## 📊 性能优化

### 调整GPU内存使用

```bash
# 编辑启动脚本
vim /root/start_vllm.sh

# 调整参数
--gpu-memory-utilization 0.9  # 提高到0.9（如果内存充足）
```

### 启用模型量化（可选）

```bash
# 如果模型支持AWQ或GPTQ量化
--quantization awq
```

### 多GPU并行（如果有多个GPU）

```bash
--tensor-parallel-size 2  # 使用2个GPU
```

---

## 📝 配置文件位置

| 文件 | 路径 |
|------|------|
| vLLM启动脚本 | `/root/start_vllm.sh` |
| vLLM日志 | `/root/vllm.log` |
| Nginx配置 | `/etc/nginx/sites-available/biomnigem` |
| 前端代码 | `~/biomnigem-web/biomnigem-web` |
| 前端构建输出 | `~/biomnigem-web/biomnigem-web/dist` |
| 部署配置信息 | `/root/biomnigem_config.txt` |

---

## 🔐 安全建议

1. **API密钥管理**
   - 使用Nginx统一管理API密钥，不要在前端暴露
   - 定期更换API密钥

2. **访问控制**
   - 如不需要外网访问，不要配置AutoDL端口映射
   - 使用AutoDL的访问控制功能

3. **日志管理**
   - 定期清理日志文件
   - 监控异常访问

---

## 📚 更多资源

- [完整部署指南](./AUTODL_DEPLOYMENT.md) - 详细的部署步骤和配置说明
- [环境变量配置](./ENV_CONFIG.md) - 环境变量详细说明
- [项目概览](./PROJECT_OVERVIEW.md) - 项目架构和功能介绍
- [部署指南](./DEPLOYMENT.md) - 通用部署指南（阿里云ECS等）

---

## 💬 获取帮助

如遇到问题：

1. 查看日志文件
2. 参考 [故障排查](#-故障排查) 部分
3. 查看完整的 [部署指南](./AUTODL_DEPLOYMENT.md)

---

## 🎉 快速开始总结

```bash
# 1. 创建AutoDL实例（GPU + PyTorch镜像）

# 2. 上传/克隆项目代码
cd ~
git clone <your-repo> biomnigem-web

# 3. 运行一键部署
cd biomnigem-web/biomnigem-web
chmod +x scripts/autodl-setup.sh
./scripts/autodl-setup.sh

# 4. 配置AutoDL端口映射（容器端口80）

# 5. 访问应用
# 本地: http://localhost
# 外网: AutoDL提供的映射地址
```

就这么简单！🚀

---

**祝您使用愉快！**


