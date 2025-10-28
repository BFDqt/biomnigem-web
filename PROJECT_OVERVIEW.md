# BIOMNIGEM 项目概览 | Project Overview

## 项目简介 | Project Introduction

BIOMNIGEM是一个专为生物学研究和教育设计的智能对话系统，基于微调的Qwen-8B模型，提供类似ChatGPT的用户体验，并特别支持生物学数据的结构化输入和显示。

BIOMNIGEM is an intelligent chat system designed specifically for biological research and education, based on a fine-tuned Qwen-8B model, providing a ChatGPT-like user experience with special support for structured input and display of biological data.

## 核心特性 | Core Features

### 🧬 生物块 (Bio Blocks) 支持
- **DNA序列**: `<dna>ATCGATCG</dna>` → 自动转换为交互式DNA块
- **蛋白质序列**: `<protein>MKTAYIAK...</protein>` → 蛋白质序列块
- **细胞组分**: `<cell>mitochondria</cell>` → 细胞组分块

### 🧬 Bio Blocks Support
- **DNA Sequences**: `<dna>ATCGATCG</dna>` → Auto-converts to interactive DNA blocks
- **Protein Sequences**: `<protein>MKTAYIAK...</protein>` → Protein sequence blocks
- **Cell Components**: `<cell>mitochondria</cell>` → Cell component blocks

### 💬 智能对话功能 | Intelligent Chat Features
- 流式响应输出 | Streaming response output
- 多轮上下文记忆 | Multi-turn context memory
- 思考过程展示 | Reasoning process display
- 会话管理 | Session management

### 🌐 用户体验 | User Experience
- 中英文双语支持 | Chinese-English bilingual support
- 响应式设计 | Responsive design
- 无障碍访问 | Accessibility support
- 键盘导航 | Keyboard navigation

## 技术架构 | Technical Architecture

```
用户浏览器 | User Browser
    ↓
前端应用 (React + TypeScript) | Frontend App (React + TypeScript)
    ↓
Cloudflare Worker 代理 | Cloudflare Worker Proxy
    ↓
vLLM API 服务器 (Qwen-8B) | vLLM API Server (Qwen-8B)
```

### 前端技术栈 | Frontend Tech Stack
- **框架 | Framework**: React 19 + TypeScript
- **构建工具 | Build Tool**: Vite
- **样式 | Styling**: TailwindCSS
- **编辑器 | Editor**: Slate.js (支持bio_block | with bio_block support)
- **状态管理 | State Management**: Zustand
- **国际化 | Internationalization**: react-i18next

### 后端架构 | Backend Architecture
- **API代理 | API Proxy**: Cloudflare Worker
- **模型服务 | Model Service**: vLLM + Qwen-8B
- **部署 | Deployment**: 阿里云ECS | Alibaba Cloud ECS

## 项目结构 | Project Structure

```
biomnigem-web/
├── src/
│   ├── components/          # React组件 | React Components
│   │   ├── BioBlock.tsx     # 生物块组件 | Bio block component
│   │   ├── ChatInput.tsx    # 聊天输入 | Chat input with Slate
│   │   ├── ChatWindow.tsx   # 聊天窗口 | Chat window
│   │   ├── MessageBubble.tsx # 消息气泡 | Message bubble
│   │   ├── SessionList.tsx  # 会话列表 | Session list
│   │   └── ThoughtPanel.tsx # 思考面板 | Thought panel
│   ├── hooks/
│   │   └── useChat.ts       # 聊天逻辑钩子 | Chat logic hook
│   ├── lib/
│   │   ├── api.ts          # API通信 | API communication
│   │   ├── i18n.ts         # 国际化配置 | i18n configuration
│   │   └── types.ts        # TypeScript类型 | TypeScript types
│   ├── store/
│   │   └── chatStore.ts    # Zustand状态管理 | Zustand state
│   ├── utils/
│   │   └── streamParser.ts # 流解析器 | Stream parser
│   └── locales/            # 翻译文件 | Translation files
│       ├── en/translation.json
│       └── zh/translation.json
├── worker.js               # Cloudflare Worker代理 | Proxy
├── README.md               # 项目文档 | Project documentation
├── DEPLOYMENT.md           # 部署指南 | Deployment guide
└── PROJECT_OVERVIEW.md     # 项目概览 | Project overview
```

## 开发指南 | Development Guide

### 快速开始 | Quick Start

```bash
# 克隆项目 | Clone project
git clone <repository-url>
cd biomnigem-web

# 安装依赖 | Install dependencies
npm install

# 启动开发服务器 | Start development server
npm run dev

# 使用模拟API | Use mock API
npm run dev:mock
```

### 生物块开发 | Bio Block Development

生物块是本项目的核心特性，基于Slate.js实现：

Bio blocks are the core feature of this project, implemented with Slate.js:

1. **自动检测 | Auto Detection**: 输入时自动识别bio_block模式
2. **原子编辑 | Atomic Editing**: 整块删除，不可分割
3. **复制粘贴 | Copy/Paste**: 支持跨应用复制粘贴
4. **样式定制 | Style Customization**: 不同类型有不同颜色

### 流式对话 | Streaming Chat

支持实时流式响应：

Supports real-time streaming responses:

- SSE (Server-Sent Events) 格式 | format
- 分块JSON格式 | Chunked JSON format
- 推理过程单独显示 | Separate reasoning display
- 错误处理和重试 | Error handling and retry

## 部署说明 | Deployment Instructions

### 生产环境部署 | Production Deployment

1. **前端部署 | Frontend Deployment**:
   ```bash
   npm run build:prod
   # 上传到阿里云ECS | Upload to Alibaba Cloud ECS
   ```

2. **Cloudflare Worker部署 | Cloudflare Worker Deployment**:
   ```bash
   wrangler deploy --env production
   ```

3. **vLLM服务器 | vLLM Server**:
   ```bash
   vllm serve qwen-8b --api-key your-key
   ```

详细部署步骤请参考 `DEPLOYMENT.md`

For detailed deployment steps, see `DEPLOYMENT.md`

## 使用场景 | Use Cases

### 教育场景 | Educational Scenarios
- 生物学概念解释 | Biology concept explanation
- 序列分析教学 | Sequence analysis teaching
- 分子生物学问答 | Molecular biology Q&A

### 研究场景 | Research Scenarios
- 文献理解辅助 | Literature comprehension assistance
- 实验设计建议 | Experimental design suggestions
- 数据解释帮助 | Data interpretation help

### 特色功能 | Special Features
- 生物序列可视化 | Biological sequence visualization
- 结构化数据输入 | Structured data input
- 专业术语支持 | Professional terminology support

## 贡献指南 | Contributing Guidelines

### 代码规范 | Code Standards
- 使用TypeScript严格模式 | Use TypeScript strict mode
- 遵循React最佳实践 | Follow React best practices
- 添加适当的ARIA标签 | Add proper ARIA labels
- 编写单元测试 | Write unit tests

### 翻译贡献 | Translation Contributions
- 更新 `src/locales/` 中的翻译文件 | Update translation files in `src/locales/`
- 保持中英文对应 | Maintain Chinese-English correspondence
- 测试UI文本显示 | Test UI text display

### 生物块扩展 | Bio Block Extensions
- 添加新的生物数据类型 | Add new biological data types
- 扩展解析模式 | Extend parsing patterns
- 改进可视化效果 | Improve visualization effects

## 许可证 | License

MIT许可证 - 详见LICENSE文件

MIT License - see LICENSE file for details

## 联系方式 | Contact

如有问题或建议，请提交Issue或Pull Request。

For questions or suggestions, please submit an Issue or Pull Request.

---

**BIOMNIGEM** - 让生物学研究更智能 | Making biological research smarter
