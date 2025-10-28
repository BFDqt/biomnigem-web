# BIOMNIGEM - 生物智能对话系统 | Biology Intelligence Chat System

专为生物研究和教育设计的类ChatGPT网页界面，支持DNA、蛋白质和细胞数据的专用bio_block功能。

A ChatGPT-like web interface designed for biological research and education, featuring specialized bio_block support for DNA, protein, and cellular data.

## 功能特性 | Features

- 🧬 **生物块支持 | Bio Block Support**: 生物序列和结构的特殊格式化 | Special formatting for biological sequences and structures
  - `<dna>ATCG</dna>` DNA序列 | for DNA sequences
  - `<protein>sequence</protein>` 蛋白质序列 | for protein sequences  
  - `<cell>description</cell>` 细胞组分 | for cellular components
- 💬 **流式对话 | Streaming Chat**: 与AI模型的实时对话 | Real-time conversation with AI model
- 🔄 **会话管理 | Session Management**: 多个对话会话 | Multiple conversation sessions
- 🧠 **推理显示 | Reasoning Display**: AI思考过程的可展开显示 | Expandable thought processes from AI
- 🌐 **国际化 | Internationalization**: 中英文支持 | English and Chinese support
- ♿ **无障碍访问 | Accessibility**: ARIA标签和键盘导航 | ARIA labels and keyboard navigation
- 📱 **响应式设计 | Responsive Design**: 支持桌面和移动端 | Works on desktop and mobile

## 技术栈 | Tech Stack

- **前端 | Frontend**: React + TypeScript + Vite
- **样式 | Styling**: TailwindCSS
- **编辑器 | Editor**: Slate.js 用于bio_block支持 | for bio_block support
- **状态管理 | State**: Zustand
- **国际化 | I18n**: react-i18next
- **API**: Cloudflare Worker 代理到vLLM | proxy to vLLM

## 快速开始 | Quick Start

### 🚀 AutoDL一键部署 (推荐 | Recommended)

在AutoDL平台上5分钟部署完整系统（前端+vLLM模型）| Deploy full stack (frontend + vLLM) on AutoDL in 5 minutes:

```bash
cd biomnigem-web
chmod +x scripts/autodl-setup.sh
./scripts/autodl-setup.sh
```

📖 详细说明 | Detailed Guide: [AutoDL快速开始](./AUTODL_QUICKSTART.md)

### 💻 本地开发 | Local Development

1. **安装依赖 | Install dependencies**:
   ```bash
   npm install
   ```

2. **启动开发服务器 | Start development server**:
   ```bash
   npm run dev
   ```

3. **生产构建 | Build for production**:
   ```bash
   npm run build
   ```

## 配置 | Configuration

基于 `.env.example` 创建 `.env` 文件 | Create a `.env` file based on `.env.example`:

```bash
# 开发时启用模拟API | Enable mock API for development
VITE_MOCK_API=true

# 设置API端点（不使用模拟时）| Set API endpoint (when not using mock)
VITE_API_BASE_URL=https://your-worker-domain.workers.dev
```

## 生物块使用 | Bio Block Usage

编辑器自动检测并转换生物块模式 | The editor automatically detects and converts bio block patterns:

- 输入 `<dna>ATCGATCG</dna>` → 创建DNA块 | Type → Creates a DNA block
- 输入 `<protein>序列</protein>` → 创建蛋白质块 | Type → Creates a protein block
- 输入 `<cell>mitochondria</cell>` → 创建细胞组分块 | Type → Creates a cell component block

## 架构 | Architecture

```
前端 (React) → Cloudflare Worker → vLLM API 服务器
Frontend (React) → Cloudflare Worker → vLLM API Server
```

- **前端 | Frontend**: 处理UI、bio_block编辑、会话管理 | Handles UI, bio_block editing, session management
- **Worker**: 代理请求、注入API密钥、流式响应 | Proxies requests, injects API key, streams responses
- **vLLM**: 提供微调的Qwen-8B模型服务 | Serves the fine-tuned Qwen-8B model

## 开发 | Development

### 模拟模式 | Mock Mode

无后端开发时，启用模拟模式 | For development without a backend, enable mock mode:

```bash
VITE_MOCK_API=true npm run dev
```

### 生物块开发 | Bio Block Development

测试生物块功能 | Test bio block functionality:

1. 输入或粘贴带有生物块标签的文本 | Type or paste text with bio block tags
2. 验证块渲染为原子组件 | Verify blocks render as atomic components
3. 测试复制/粘贴功能 | Test copy/paste functionality
4. 验证退格删除整个块 | Verify backspace deletes entire blocks

### 流式开发 | Streaming Development

应用支持SSE和分块JSON流格式。测试使用 | The app supports both SSE and chunked JSON streaming formats. Test with:

```javascript
// SSE 格式 | SSE format
data: {"choices":[{"delta":{"content":"Hello"}}]}

// 推理事件 | Reasoning events
data: {"type":"reasoning","content":"I'm thinking..."}
```

## 部署 | Deployment

### 🎯 部署方案选择 | Deployment Options

#### 方案1: AutoDL + vLLM (推荐 | Recommended)

适合国内用户，使用GPU运行模型 | For users in China, running models on GPU:

- ✅ 高性价比GPU资源 | Cost-effective GPU resources
- ✅ 国内访问速度快 | Fast access from China
- ✅ 一键部署脚本 | One-click deployment script

📖 [AutoDL快速开始](./AUTODL_QUICKSTART.md) | [AutoDL完整部署指南](./AUTODL_DEPLOYMENT.md)

#### 方案2: 阿里云ECS + Cloudflare Worker

适合生产环境，全球访问 | For production, global access:

1. 构建项目 | Build the project: `npm run build`
2. 上传 `dist/` 到服务器 | Upload `dist/` to your server
3. 配置Nginx提供静态文件服务 | Configure Nginx to serve static files
4. 设置HTTPS和域名 | Set up HTTPS and domain
5. 部署Cloudflare Worker | Deploy Cloudflare Worker

📖 详细说明 | See: [DEPLOYMENT.md](./DEPLOYMENT.md)

### 📚 部署文档 | Deployment Docs

- [AutoDL快速开始](./AUTODL_QUICKSTART.md) - 5分钟快速部署 | 5-min quick start
- [AutoDL完整指南](./AUTODL_DEPLOYMENT.md) - 详细部署步骤 | Detailed steps
- [环境变量配置](./ENV_CONFIG.md) - 环境变量说明 | Environment variables
- [通用部署指南](./DEPLOYMENT.md) - 阿里云等平台 | General deployment

## 贡献 | Contributing

1. 遵循TypeScript最佳实践 | Follow TypeScript best practices
2. 为无障碍访问添加适当的ARIA标签 | Add proper ARIA labels for accessibility
3. 彻底测试生物块功能 | Test bio block functionality thoroughly
4. 确保移动端响应性 | Ensure mobile responsiveness
5. 为新UI文本添加翻译 | Add translations for new UI text

## 许可证 | License

MIT许可证 - 详见LICENSE文件 | MIT License - see LICENSE file for details.