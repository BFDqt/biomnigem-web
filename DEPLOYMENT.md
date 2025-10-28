# BIOMNIGEM 部署指南 | Deployment Guide

本指南涵盖BIOMNIGEM聊天应用程序的生产部署。

This guide covers deploying the BIOMNIGEM chat application to production.

## 架构概览 | Architecture Overview

```
前端 (阿里云ECS) ←→ Cloudflare Worker ←→ vLLM API 服务器
Frontend (Alibaba Cloud ECS) ←→ Cloudflare Worker ←→ vLLM API Server
```

## 先决条件 | Prerequisites

- 带有Nginx的阿里云ECS实例 | Alibaba Cloud ECS instance with Nginx
- 用于Worker部署的Cloudflare账户 | Cloudflare account for Worker deployment
- 具有OpenAI兼容API的vLLM服务器 | vLLM server with OpenAI-compatible API
- 带有SSL证书的域名 | Domain name with SSL certificate

## 1. 前端部署 (阿里云ECS) | Frontend Deployment (Alibaba Cloud ECS)

### 构建应用程序 | Build the Application

```bash
# 克隆并构建 | Clone and build
git clone <your-repo>
cd biomnigem-web
npm install
npm run build:prod
```

### Nginx 配置 | Nginx Configuration

创建 `/etc/nginx/sites-available/biomnigem` | Create `/etc/nginx/sites-available/biomnigem`:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

    # Static files
    location / {
        root /var/www/biomnigem/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # API proxy (optional, if not using Cloudflare Worker directly)
    location /api/ {
        proxy_pass https://your-worker-domain.workers.dev/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 部署静态文件 | Deploy Static Files

```bash
# 上传dist/到服务器 | Upload dist/ to server
scp -r dist/* user@your-server:/var/www/biomnigem/dist/

# 设置权限 | Set permissions
sudo chown -R www-data:www-data /var/www/biomnigem/
sudo chmod -R 755 /var/www/biomnigem/

# 启用站点 | Enable site
sudo ln -s /etc/nginx/sites-available/biomnigem /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 2. Cloudflare Worker 部署 | Cloudflare Worker Deployment

### 安装 Wrangler CLI | Install Wrangler CLI

```bash
npm install -g wrangler
wrangler login
```

### Create wrangler.toml

```toml
name = "biomnigem-worker"
main = "worker.js"
compatibility_date = "2023-10-01"

[env.production]
name = "biomnigem-worker-prod"

[env.production.vars]
VLLM_API_URL = "https://your-vllm-server.com/v1/chat/completions"
```

### 部署 Worker | Deploy Worker

```bash
# 设置API密钥 | Set API key secret
wrangler secret put OPENAI_API_KEY --env production

# 部署 | Deploy
wrangler deploy --env production
```

### 配置自定义域名 (可选) | Configure Custom Domain (Optional)

1. 转到 Cloudflare 控制台 → Workers → your-worker | Go to Cloudflare Dashboard → Workers → your-worker
2. 添加自定义域名: `api.your-domain.com` | Add custom domain: `api.your-domain.com`
3. 更新前端 API_BASE_URL 使用自定义域名 | Update frontend API_BASE_URL to use custom domain

## 3. vLLM 服务器设置 | vLLM Server Setup

### 安装 vLLM | Install vLLM

```bash
pip install vllm
```

### 启动 vLLM 服务器 | Start vLLM Server

```bash
vllm serve qwen-8b \
  --host 0.0.0.0 \
  --port 8000 \
  --api-key your-secret-key \
  --served-model-name qwen-8b \
  --max-model-len 4096 \
  --gpu-memory-utilization 0.9
```

### Nginx Proxy for vLLM (Recommended)

```nginx
server {
    listen 443 ssl;
    server_name vllm.your-domain.com;

    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;

    location /v1/ {
        limit_req zone=api burst=20 nodelay;
        
        proxy_pass http://127.0.0.1:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Streaming support
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }
}
```

## 4. 环境配置 | Environment Configuration

### 前端环境变量 | Frontend Environment Variables

创建生产环境 `.env` | Create production `.env`:

```bash
VITE_API_BASE_URL=https://your-worker-domain.workers.dev
VITE_MOCK_API=false
VITE_DEV_MODE=false
```

### 安全考虑 | Security Considerations

1. **API密钥安全 | API Key Security**: 永远不要在前端代码中暴露API密钥 | Never expose API keys in frontend code
2. **CORS**: 在Worker中配置适当的CORS头 | Configure appropriate CORS headers in Worker
3. **速率限制 | Rate Limiting**: 在Worker或vLLM代理中实现速率限制 | Implement rate limiting in Worker or vLLM proxy
4. **HTTPS**: 在所有地方使用HTTPS | Use HTTPS everywhere
5. **内容安全策略 | Content Security Policy**: 添加CSP头 | Add CSP headers

### Worker Security Headers

```javascript
// Add to worker response headers
'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';",
'X-Frame-Options': 'DENY',
'X-Content-Type-Options': 'nosniff',
'Referrer-Policy': 'strict-origin-when-cross-origin'
```

## 5. 监控与维护 | Monitoring & Maintenance

### 健康检查 | Health Checks

创建健康检查端点 | Create health check endpoints:

```javascript
// 添加到worker | Add to worker
if (request.url.endsWith('/health')) {
  return new Response(JSON.stringify({ status: 'ok', timestamp: Date.now() }), {
    headers: { 'Content-Type': 'application/json' }
  });
}
```

### 日志记录 | Logging

- 启用Cloudflare Worker日志 | Enable Cloudflare Worker logs
- 监控vLLM服务器日志 | Monitor vLLM server logs
- 设置Nginx访问/错误日志 | Set up Nginx access/error logs
- 考虑使用外部监控 (Sentry, LogRocket) | Consider using external monitoring (Sentry, LogRocket)

### 备份策略 | Backup Strategy

- 前端 | Frontend: Git仓库中的静态文件 | Static files in git repository
- Worker: Git仓库中的代码 | Code in git repository
- vLLM: 模型文件和配置 | Model files and configuration
- 无需数据库备份 (无状态设计) | No database backup needed (stateless design)

## 6. Performance Optimization

### Frontend Optimizations

- Enable gzip compression
- Set appropriate cache headers
- Use CDN for static assets
- Minimize bundle size

### API Optimizations

- Implement request caching in Worker
- Use connection pooling for vLLM
- Monitor response times
- Set appropriate timeouts

### vLLM Optimizations

- Tune GPU memory utilization
- Adjust max_model_len based on needs
- Monitor GPU usage
- Consider multiple model instances for scaling

## 7. 故障排除 | Troubleshooting

### 常见问题 | Common Issues

1. **CORS错误 | CORS Errors**: 检查Worker CORS头 | Check Worker CORS headers
2. **流式问题 | Streaming Issues**: 验证代理缓冲设置 | Verify proxy buffering settings
3. **API密钥错误 | API Key Errors**: 检查Worker密钥配置 | Check Worker secrets configuration
4. **构建错误 | Build Errors**: 验证Node.js版本兼容性 | Verify Node.js version compatibility
5. **生物块问题 | Bio Block Issues**: 使用不同输入格式测试 | Test with different input formats

### 调试命令 | Debug Commands

```bash
# 测试Worker端点 | Test Worker endpoint
curl -X POST https://your-worker.workers.dev/api/chat \
  -H "Content-Type: application/json" \
  -d '{"model":"qwen-8b","messages":[{"role":"user","content":"Hello"}],"stream":true}'

# 直接测试vLLM | Test vLLM directly
curl -X POST https://your-vllm-server.com/v1/chat/completions \
  -H "Authorization: Bearer your-key" \
  -H "Content-Type: application/json" \
  -d '{"model":"qwen-8b","messages":[{"role":"user","content":"Hello"}]}'

# 检查前端构建 | Check frontend build
npm run build && npm run preview
```

## 8. 扩展考虑 | Scaling Considerations

### 高流量处理 | For Higher Traffic

1. **多个vLLM实例 | Multiple vLLM Instances**: 跨多个GPU服务器负载均衡 | Load balance across multiple GPU servers
2. **Worker扩展 | Worker Scaling**: Cloudflare Workers自动扩展 | Cloudflare Workers auto-scale
3. **CDN**: 对静态资源使用Cloudflare CDN | Use Cloudflare CDN for static assets
4. **数据库 | Database**: 如需要考虑添加会话持久化 | Consider adding session persistence if needed
5. **缓存 | Caching**: 对常见查询实现响应缓存 | Implement response caching for common queries

### 成本优化 | Cost Optimization

- 监控Cloudflare Worker使用情况 | Monitor Cloudflare Worker usage
- 优化vLLM GPU利用率 | Optimize vLLM GPU utilization
- 使用适当的实例大小 | Use appropriate instance sizes
- 开发环境考虑使用竞价实例 | Consider spot instances for development

本部署指南应该能让您的BIOMNIGEM应用程序在生产环境中运行，并具有适当的安全性和性能考虑。

This deployment guide should get your BIOMNIGEM application running in production with proper security and performance considerations.
