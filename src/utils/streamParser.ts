import type { StreamChunk } from '../lib/types';

/**
 * Reads a streaming response and calls the callback for each chunk
 * Supports both SSE (Server-Sent Events) and chunked JSON formats
 */
export async function readStreamToCallback(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  onChunk: (chunk: StreamChunk) => void
): Promise<void> {
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) {
        // Process any remaining buffer content
        if (buffer.trim()) {
          processLine(buffer.trim(), onChunk);
        }
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      // Process complete lines
      let lineEnd;
      while ((lineEnd = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, lineEnd).trim();
        buffer = buffer.slice(lineEnd + 1);
        
        if (line) {
          processLine(line, onChunk);
        }
      }
    }
  } catch (error) {
    console.error('Stream reading error:', error);
    onChunk({
      type: 'error',
      error: error instanceof Error ? error.message : 'Unknown streaming error'
    });
  } finally {
    reader.releaseLock();
  }
}

/**
 * Process a single line from the stream
 */
function processLine(line: string, onChunk: (chunk: StreamChunk) => void): void {
  try {
    // Handle SSE format: "data: {...}"
    if (line.startsWith('data:')) {
      const payload = line.replace(/^data:\s*/, '');
      
      // Check for stream end marker
      if (payload === '[DONE]' || payload === 'DONE') {
        onChunk({ type: 'done' });
        return;
      }

      // Try to parse as JSON
      try {
        const data = JSON.parse(payload);
        processApiResponse(data, onChunk);
      } catch {
        // If not JSON, treat as plain text content
        onChunk({
          type: 'content',
          delta: payload
        });
      }
    }
    // Handle plain JSON lines (non-SSE format)
    else if (line.startsWith('{') && line.endsWith('}')) {
      try {
        const data = JSON.parse(line);
        processApiResponse(data, onChunk);
      } catch (error) {
        console.warn('Failed to parse JSON line:', line, error);
      }
    }
    // Handle special event types
    else if (line.startsWith('event:')) {
      const eventType = line.replace(/^event:\s*/, '');
      if (eventType === 'reasoning' || eventType === 'thought') {
        // Next data line should contain reasoning content
        // This is handled in the data processing
      }
    }
    // Handle plain text content
    else {
      onChunk({
        type: 'content',
        delta: line
      });
    }
  } catch (error) {
    console.error('Error processing line:', line, error);
  }
}

/**
 * Process OpenAI-compatible API response
 */
function processApiResponse(data: any, onChunk: (chunk: StreamChunk) => void): void {
  try {
    // Handle custom reasoning/thought events
    if (data.type === 'reasoning' || data.type === 'thought') {
      onChunk({
        type: 'reasoning',
        content: data.content || data.text || ''
      });
      return;
    }

    // Handle OpenAI-compatible streaming response
    if (data.choices && Array.isArray(data.choices)) {
      for (const choice of data.choices) {
        // Handle delta format (streaming)
        if (choice.delta) {
          if (choice.delta.content) {
            onChunk({
              type: 'content',
              delta: choice.delta.content
            });
          }
        }
        // Handle complete message format
        else if (choice.message && choice.message.content) {
          onChunk({
            type: 'content',
            content: choice.message.content
          });
        }

        // Check for finish reason
        if (choice.finish_reason) {
          onChunk({ type: 'done' });
        }
      }
    }
    // Handle error responses
    else if (data.error) {
      onChunk({
        type: 'error',
        error: data.error.message || 'API Error'
      });
    }
    // Handle direct content
    else if (data.content) {
      onChunk({
        type: 'content',
        content: data.content
      });
    }
  } catch (error) {
    console.error('Error processing API response:', data, error);
    onChunk({
      type: 'error',
      error: 'Failed to process response'
    });
  }
}

/**
 * Parse bio blocks from text content
 */
export function parseBioBlocks(text: string): Array<{ type: 'dna' | 'protein' | 'cell'; content: string; raw: string; start: number; end: number }> {
  const blocks: Array<{ type: 'dna' | 'protein' | 'cell'; content: string; raw: string; start: number; end: number }> = [];
  
  const patterns = [
    { type: 'dna' as const, regex: /<dna>(.*?)<\/dna>/gi },
    { type: 'protein' as const, regex: /<protein>(.*?)<\/protein>/gi },
    { type: 'cell' as const, regex: /<cell>(.*?)<\/cell>/gi },
  ];

  for (const pattern of patterns) {
    let match;
    pattern.regex.lastIndex = 0; // Reset regex state
    
    while ((match = pattern.regex.exec(text)) !== null) {
      blocks.push({
        type: pattern.type,
        content: match[1],
        raw: match[0],
        start: match.index,
        end: match.index + match[0].length
      });
    }
  }

  // Sort by position in text
  return blocks.sort((a, b) => a.start - b.start);
}

/**
 * Replace bio block patterns in text with placeholder markers
 */
export function replaceBioBlocksWithMarkers(text: string): { text: string; blocks: Array<{ type: 'dna' | 'protein' | 'cell'; content: string; raw: string }> } {
  const blocks = parseBioBlocks(text);
  let result = text;
  let offset = 0;

  const processedBlocks: Array<{ type: 'dna' | 'protein' | 'cell'; content: string; raw: string }> = [];

  for (const block of blocks) {
    const marker = `__BIO_BLOCK_${processedBlocks.length}__`;
    const adjustedStart = block.start - offset;
    const adjustedEnd = block.end - offset;
    
    result = result.slice(0, adjustedStart) + marker + result.slice(adjustedEnd);
    offset += (block.end - block.start) - marker.length;
    
    processedBlocks.push({
      type: block.type,
      content: block.content,
      raw: block.raw
    });
  }

  return { text: result, blocks: processedBlocks };
}
