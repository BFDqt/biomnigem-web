/**
 * BIOMNIGEM API代理的Cloudflare Worker | Cloudflare Worker for BIOMNIGEM API Proxy
 * 
 * 此worker代理到vLLM API服务器的请求，同时：
 * This worker proxies requests to the vLLM API server while:
 * 1. 从前端隐藏API密钥 | Hiding the API key from the frontend
 * 2. 添加CORS头 | Adding CORS headers
 * 3. 将响应流式传回客户端 | Streaming responses back to the client
 * 
 * 将此部署到Cloudflare Workers并设置OPENAI_API_KEY密钥
 * Deploy this to Cloudflare Workers and set the OPENAI_API_KEY secret
 */

export default {
  async fetch(request, env) {
    // 处理CORS预检请求 | Handle CORS preflight requests
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    // 仅允许POST请求到/api/chat | Only allow POST requests to /api/chat
    if (request.method !== 'POST' || !request.url.endsWith('/api/chat')) {
      return new Response('Not Found', { 
        status: 404,
        headers: {
          'Access-Control-Allow-Origin': '*',
        }
      });
    }

    try {
      // 获取请求体 | Get the request body
      const requestBody = await request.text();
      
      // 验证我们有API密钥 | Validate that we have an API key
      if (!env.OPENAI_API_KEY) {
        return new Response(JSON.stringify({
          error: { message: 'API key not configured' }
        }), {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          }
        });
      }

      // 转发请求到vLLM API | Forward request to vLLM API
      const vllmUrl = env.VLLM_API_URL || 'https://vllm-serverC.com/v1/chat/completions';
      
      const upstreamResponse = await fetch(vllmUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: requestBody,
      });

      // Handle non-200 responses
      if (!upstreamResponse.ok) {
        const errorText = await upstreamResponse.text();
        return new Response(JSON.stringify({
          error: { 
            message: `Upstream API error: ${upstreamResponse.status} ${upstreamResponse.statusText}`,
            details: errorText
          }
        }), {
          status: upstreamResponse.status,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          }
        });
      }

      // Stream the response back to the client
      const responseHeaders = new Headers();
      responseHeaders.set('Access-Control-Allow-Origin', '*');
      responseHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      responseHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      
      // Copy content-type from upstream
      const contentType = upstreamResponse.headers.get('Content-Type');
      if (contentType) {
        responseHeaders.set('Content-Type', contentType);
      }

      return new Response(upstreamResponse.body, {
        status: upstreamResponse.status,
        headers: responseHeaders,
      });

    } catch (error) {
      console.error('Worker error:', error);
      
      return new Response(JSON.stringify({
        error: { 
          message: 'Internal server error',
          details: error.message
        }
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        }
      });
    }
  },
};

/**
 * 部署说明 | Deployment Instructions:
 * 
 * 1. 创建新的Cloudflare Worker | Create a new Cloudflare Worker
 * 2. 将此代码复制到worker | Copy this code to the worker
 * 3. 设置环境变量 | Set environment variables:
 *    - OPENAI_API_KEY: 您的vLLM API密钥 | Your vLLM API key
 *    - VLLM_API_URL: 您的vLLM服务器URL (可选，默认为示例URL) | Your vLLM server URL (optional, defaults to example URL)
 * 4. 部署worker | Deploy the worker
 * 5. 更新前端VITE_API_BASE_URL指向您的worker | Update the frontend VITE_API_BASE_URL to point to your worker
 * 
 * wrangler.toml示例 | Example wrangler.toml:
 * 
 * name = "biomnigem-worker"
 * main = "worker.js"
 * compatibility_date = "2023-10-01"
 * 
 * [env.production.vars]
 * VLLM_API_URL = "https://your-vllm-server.com/v1/chat/completions"
 * 
 * [env.production.secrets]
 * OPENAI_API_KEY = "your-api-key-here"
 */
