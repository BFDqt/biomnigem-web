# 环境变量配置说明

## 配置文件

在项目根目录创建对应的环境变量文件：

### 1. 开发环境 `.env.development`

```bash
# 开发环境配置
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_VLLM=true
VITE_VLLM_API_KEY=sk-your-vllm-api-key-here
VITE_MOCK_API=false
```

### 2. 生产环境 `.env.production`

#### 方案A: 使用Nginx代理（推荐）

```bash
# 前端和API通过Nginx统一代理，同域访问
VITE_API_BASE_URL=
VITE_USE_VLLM=true
VITE_VLLM_API_KEY=
VITE_MOCK_API=false
```

此方案下，前端访问 `/v1/chat/completions`，Nginx自动代理到 `http://localhost:8000/v1/chat/completions`。

**对应的Nginx配置：**

```nginx
server {
    listen 80;
    
    # 前端静态文件
    location / {
        root /root/biomnigem-web/biomnigem-web/dist;
        try_files $uri $uri/ /index.html;
    }

    # API代理到vLLM
    location /v1/ {
        proxy_pass http://localhost:8000;
        
        # 添加API Key认证（在Nginx层统一处理）
        proxy_set_header Authorization "Bearer YOUR_VLLM_API_KEY";
        
        # 支持流式响应
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 300s;
        
        # CORS
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Content-Type, Authorization' always;
        
        if ($request_method = 'OPTIONS') {
            return 204;
        }
    }
}
```

#### 方案B: 直接连接vLLM

```bash
# 直接访问vLLM服务
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_VLLM=true
VITE_VLLM_API_KEY=sk-your-production-api-key
VITE_MOCK_API=false
```

#### 方案C: 使用AutoDL外网地址

```bash
# 使用AutoDL提供的外网映射地址
VITE_API_BASE_URL=https://autodl-container-xxxx-8000.autodl.com
VITE_USE_VLLM=true
VITE_VLLM_API_KEY=sk-your-production-api-key
VITE_MOCK_API=false
```

### 3. 示例文件 `.env.example`

```bash
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_VLLM=true
VITE_VLLM_API_KEY=sk-your-vllm-api-key-here
VITE_MOCK_API=false
```

## 环境变量说明

| 变量名 | 说明 | 示例值 |
|--------|------|--------|
| `VITE_API_BASE_URL` | API基础URL | `http://localhost:8000` 或 `/v1` |
| `VITE_USE_VLLM` | 是否直接使用vLLM | `true` (vLLM) / `false` (Cloudflare Worker) |
| `VITE_VLLM_API_KEY` | vLLM API密钥 | `sk-xxxxxxxxxxxxx` |
| `VITE_MOCK_API` | 是否使用Mock数据 | `true` / `false` |

## 获取vLLM API密钥

### 方法1: 从vLLM启动日志获取

```bash
grep "API Key" ~/vllm.log
```

### 方法2: 自行生成

```bash
echo "sk-$(openssl rand -hex 16)"
```

生成后，在启动vLLM时使用 `--api-key` 参数指定。

## 配置优先级

1. **Nginx代理方案（最推荐）**
   - 优点：同域访问，无CORS问题，API Key在服务端管理
   - 缺点：需要配置Nginx
   
2. **本地直连**
   - 优点：配置简单
   - 缺点：可能有CORS问题
   
3. **外网访问**
   - 优点：可以从任何地方访问
   - 缺点：需要暴露API密钥到前端代码

## AutoDL部署推荐配置

### 创建环境变量文件

```bash
cd ~/biomnigem-web/biomnigem-web

# 创建生产环境配置（Nginx代理方案）
cat > .env.production << 'EOF'
VITE_API_BASE_URL=
VITE_USE_VLLM=true
VITE_VLLM_API_KEY=
VITE_MOCK_API=false
EOF
```

### 配置Nginx

```bash
# 编辑Nginx配置
vim /etc/nginx/sites-available/biomnigem
```

添加以下内容：

```nginx
location /v1/ {
    proxy_pass http://localhost:8000;
    
    # 重要：在Nginx层添加API Key，前端无需配置
    proxy_set_header Authorization "Bearer YOUR_VLLM_API_KEY";
    
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 300s;
}
```

### 构建和部署

```bash
# 使用生产环境配置构建
npm run build

# 重启Nginx
systemctl restart nginx
```

## 切换部署模式

### 从Cloudflare Worker切换到vLLM

1. 修改 `.env.production`:
   ```bash
   VITE_USE_VLLM=true
   ```

2. 重新构建：
   ```bash
   npm run build
   ```

### 从vLLM切换回Cloudflare Worker

1. 修改 `.env.production`:
   ```bash
   VITE_API_BASE_URL=https://biomnigem-worker.cloudflare.workers.dev
   VITE_USE_VLLM=false
   ```

2. 重新构建：
   ```bash
   npm run build
   ```

## 安全建议

1. **不要将API密钥提交到Git仓库**
   - `.env` 文件已在 `.gitignore` 中
   
2. **生产环境使用Nginx代理**
   - API密钥在服务器端管理，不暴露给客户端
   
3. **定期更换API密钥**
   - 重新生成密钥并更新配置
   
4. **使用HTTPS**
   - AutoDL提供的外网地址默认支持HTTPS

## 故障排查

### API连接失败

1. 检查环境变量是否正确加载：
   ```bash
   npm run build
   # 查看构建输出，确认环境变量值
   ```

2. 检查vLLM服务状态：
   ```bash
   systemctl status vllm
   curl http://localhost:8000/v1/models
   ```

3. 检查Nginx配置：
   ```bash
   nginx -t
   systemctl restart nginx
   ```

4. 查看浏览器控制台错误信息

### CORS错误

- 使用Nginx代理方案可以避免CORS问题
- 或在Nginx中添加CORS头（见上文配置）

### API Key错误

- 确认 `VITE_VLLM_API_KEY` 与vLLM启动时的密钥一致
- 或在Nginx中统一配置API Key


