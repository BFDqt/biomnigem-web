import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [react()],
    
    // 开发服务器配置
    server: {
      host: '0.0.0.0', // 允许外部访问（AutoDL需要）
      port: 5173,
      
      // 代理配置 - 解决开发环境CORS问题
      proxy: {
        '/v1': {
          target: env.VITE_API_BASE_URL || 'http://localhost:8000',
          changeOrigin: true,
          // 如果API基础URL已经包含/v1，则不重写
          // rewrite: (path) => path.replace(/^\/v1/, '/v1'),
        },
      },
    },
    
    // 预览服务器配置（npm run preview）
    preview: {
      host: '0.0.0.0',
      port: 5173,
    },
    
    // 构建配置
    build: {
      outDir: 'dist',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom'],
            'slate-vendor': ['slate', 'slate-react', 'slate-history'],
          },
        },
      },
    },
  }
})
