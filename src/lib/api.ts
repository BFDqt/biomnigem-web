import type { ApiRequest, Message, Role } from './types';

// Configuration - 支持AutoDL部署
// 使用环境变量配置，便于切换部署环境
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const USE_VLLM_DIRECT = import.meta.env.VITE_USE_VLLM === 'true' || true; // AutoDL直连vLLM
const VLLM_API_KEY = import.meta.env.VITE_VLLM_API_KEY || ''; // vLLM API密钥

// 根据部署方式选择端点
const API_ENDPOINT = USE_VLLM_DIRECT 
  ? `${API_BASE_URL}/v1/chat/completions`  // vLLM直连
  : `${API_BASE_URL}/api/chat`;             // Cloudflare Worker

const DEFAULT_MODEL = 'qwen-8b';

// Default system message for BIOMNIGEM
const SYSTEM_MESSAGE = {
  role: 'system' as Role,
  content: `You are BIOMNIGEM, a specialized biology chatbot designed to help with biological research and education. 

Key capabilities:
- Answer questions about molecular biology, genetics, cell biology, and related fields
- Analyze DNA, protein, and cellular data
- Provide educational explanations suitable for students and researchers
- Support bio_block formatting for structured biological data

When responding with biological sequences or structures, you can use special formatting:
- <dna>sequence</dna> for DNA sequences
- <protein>sequence</protein> for protein sequences  
- <cell>description</cell> for cellular components or processes

Always provide accurate, scientifically sound information and cite relevant concepts when helpful.`
};

/**
 * Start a streaming chat conversation
 */
export async function startChatStream(messages: Message[]): Promise<ReadableStreamDefaultReader<Uint8Array>> {
  try {
    // Convert messages to API format
    const apiMessages = [
      SYSTEM_MESSAGE,
      ...messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))
    ];

    const requestBody: ApiRequest = {
      model: DEFAULT_MODEL,
      messages: apiMessages,
      stream: true,
      temperature: 0.7,
      max_tokens: 2048
    };

    console.log('Starting chat stream with:', { 
      messageCount: apiMessages.length,
      lastMessage: apiMessages[apiMessages.length - 1]?.content?.substring(0, 100) + '...'
    });

    // 构建请求头
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'text/event-stream',
    };

    // 如果使用vLLM直连，添加Authorization头
    if (USE_VLLM_DIRECT && VLLM_API_KEY) {
      headers['Authorization'] = `Bearer ${VLLM_API_KEY}`;
    }

    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
    }

    if (!response.body) {
      throw new Error('No response body received from API');
    }

    const reader = response.body.getReader();
    return reader;

  } catch (error) {
    console.error('Error starting chat stream:', error);
    throw error;
  }
}

/**
 * Send a non-streaming chat request (for testing or fallback)
 */
export async function sendChatMessage(messages: Message[]): Promise<string> {
  try {
    const apiMessages = [
      SYSTEM_MESSAGE,
      ...messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))
    ];

    const requestBody: ApiRequest = {
      model: DEFAULT_MODEL,
      messages: apiMessages,
      stream: false,
      temperature: 0.7,
      max_tokens: 2048
    };

    // 构建请求头
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    // 如果使用vLLM直连，添加Authorization头
    if (USE_VLLM_DIRECT && VLLM_API_KEY) {
      headers['Authorization'] = `Bearer ${VLLM_API_KEY}`;
    }

    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorText}`);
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

/**
 * Test API connectivity
 */
export async function testApiConnection(): Promise<boolean> {
  try {
    const testMessages: Message[] = [{
      id: 'test',
      role: 'user',
      content: 'Hello, are you working?',
      createdAt: Date.now()
    }];

    const response = await sendChatMessage(testMessages);
    return typeof response === 'string' && response.length > 0;
  } catch (error) {
    console.error('API connection test failed:', error);
    return false;
  }
}

/**
 * Create a mock streaming reader for development/testing
 */
export function createMockStreamReader(mockResponse: string): ReadableStreamDefaultReader<Uint8Array> {
  const encoder = new TextEncoder();
  const chunks = mockResponse.split(' ');
  let chunkIndex = 0;

  const stream = new ReadableStream({
    start(controller) {
      const sendNextChunk = () => {
        if (chunkIndex < chunks.length) {
          const chunk = chunks[chunkIndex];
          const sseData = `data: ${JSON.stringify({
            choices: [{
              delta: {
                content: chunk + ' '
              }
            }]
          })}\n\n`;
          
          controller.enqueue(encoder.encode(sseData));
          chunkIndex++;
          
          setTimeout(sendNextChunk, 50); // Simulate streaming delay
        } else {
          // Send completion marker
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        }
      };
      
      setTimeout(sendNextChunk, 100);
    }
  });

  return stream.getReader();
}

/**
 * Configuration utilities
 */
export const apiConfig = {
  baseUrl: API_BASE_URL,
  endpoint: API_ENDPOINT,
  model: DEFAULT_MODEL,
  
  // Update configuration (useful for development)
  setBaseUrl: (url: string) => {
    // This would typically update a configuration store
    console.log('API base URL updated to:', url);
  },
  
  // Check if we're in development mode
  isDevelopment: () => {
    return import.meta.env.DEV;
  },
  
  // Get mock mode setting
  isMockMode: () => {
    return import.meta.env.VITE_MOCK_API === 'true';
  }
};
