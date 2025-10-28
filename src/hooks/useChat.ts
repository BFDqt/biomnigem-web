import { useCallback, useRef } from 'react';
import { useChatStore } from '../store/chatStore';
import { startChatStream, apiConfig } from '../lib/api';
import { readStreamToCallback } from '../utils/streamParser';
import type { StreamChunk } from '../lib/types';

export const useChat = () => {
  const store = useChatStore();
  const abortControllerRef = useRef<AbortController | null>(null);

  // Send a message and handle streaming response
  const sendMessage = useCallback(async (content: string, sessionId?: string) => {
    try {
      // Ensure we have a session
      let currentSessionId = sessionId || store.currentSessionId;
      if (!currentSessionId) {
        currentSessionId = store.createSession();
      }

      // Add user message
      store.addMessage(currentSessionId, {
        role: 'user',
        content,
        status: 'done',
      });

      // Add assistant message placeholder
      const assistantMessageId = store.addMessage(currentSessionId, {
        role: 'assistant',
        content: '',
        status: 'streaming',
        meta: { thoughts: '' },
      });

      // Get current messages for context
      const messages = store.getSessionMessages(currentSessionId);
      const contextMessages = messages.filter(msg => msg.status === 'done');

      // Set streaming state
      store.setStreaming(true);
      store.setError(null);

      // Create abort controller for this request
      abortControllerRef.current = new AbortController();

      try {
        // Start streaming
        let reader: ReadableStreamDefaultReader<Uint8Array>;
        
        if (apiConfig.isMockMode()) {
          // Use mock for development
          const { createMockStreamReader } = await import('../lib/api');
          const mockResponse = `Hello! I'm BIOMNIGEM, your biology assistant. I can help you with questions about molecular biology, genetics, and cellular processes. 

For example, I can analyze sequences like <dna>ATCGATCG</dna> or discuss <protein>hemoglobin</protein> structure, or explain <cell>mitochondria</cell> function.

How can I help you today?`;
          reader = createMockStreamReader(mockResponse);
        } else {
          reader = await startChatStream(contextMessages);
        }

        let accumulatedContent = '';
        let accumulatedThoughts = '';

        // Process stream
        await readStreamToCallback(reader, (chunk: StreamChunk) => {
          if (abortControllerRef.current?.signal.aborted) {
            return;
          }

          switch (chunk.type) {
            case 'content':
              if (chunk.delta) {
                accumulatedContent += chunk.delta;
              } else if (chunk.content) {
                accumulatedContent = chunk.content;
              }
              
              // Update message content
              store.updateMessage(currentSessionId!, assistantMessageId, {
                content: accumulatedContent,
                status: 'streaming',
              });
              break;

            case 'reasoning':
              if (chunk.content) {
                accumulatedThoughts += chunk.content;
                store.updateMessage(currentSessionId!, assistantMessageId, {
                  meta: { thoughts: accumulatedThoughts },
                });
              }
              break;

            case 'done':
              // Mark message as complete
              store.updateMessage(currentSessionId!, assistantMessageId, {
                status: 'done',
              });
              store.setStreaming(false);
              break;

            case 'error':
              console.error('Stream error:', chunk.error);
              store.updateMessage(currentSessionId!, assistantMessageId, {
                content: accumulatedContent || 'Sorry, an error occurred while processing your request.',
                status: 'error',
              });
              store.setError(chunk.error || 'Unknown error occurred');
              store.setStreaming(false);
              break;
          }
        });

      } catch (error) {
        console.error('Streaming error:', error);
        
        // Update assistant message with error
        store.updateMessage(currentSessionId, assistantMessageId, {
          content: 'Sorry, I encountered an error while processing your request. Please try again.',
          status: 'error',
        });
        
        store.setError(error instanceof Error ? error.message : 'Unknown error occurred');
        store.setStreaming(false);
      }

    } catch (error) {
      console.error('Send message error:', error);
      store.setError(error instanceof Error ? error.message : 'Failed to send message');
      store.setStreaming(false);
    }
  }, [store]);

  // Stop current streaming
  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    store.setStreaming(false);
  }, [store]);

  // Retry last message
  const retryLastMessage = useCallback(() => {
    const currentSession = store.getCurrentSession();
    if (!currentSession || currentSession.messages.length < 2) {
      return;
    }

    const lastUserMessage = [...currentSession.messages]
      .reverse()
      .find(msg => msg.role === 'user');

    if (lastUserMessage) {
      // Remove the last assistant message if it exists and has an error
      const lastMessage = currentSession.messages[currentSession.messages.length - 1];
      if (lastMessage.role === 'assistant' && lastMessage.status === 'error') {
        store.deleteMessage(currentSession.id, lastMessage.id);
      }

      // Resend the user message
      sendMessage(lastUserMessage.content, currentSession.id);
    }
  }, [store, sendMessage]);

  // Clear current session
  const clearCurrentSession = useCallback(() => {
    const currentSession = store.getCurrentSession();
    if (currentSession) {
      store.deleteSession(currentSession.id);
      store.createSession();
    }
  }, [store]);

  // Export session as text
  const exportSession = useCallback((sessionId?: string) => {
    const session = sessionId 
      ? store.sessions.find(s => s.id === sessionId)
      : store.getCurrentSession();

    if (!session) return '';

    const exportText = session.messages
      .map(msg => {
        let text = `**${msg.role.toUpperCase()}**: ${msg.content}`;
        if (msg.meta?.thoughts) {
          text += `\n\n*Reasoning*: ${msg.meta.thoughts}`;
        }
        return text;
      })
      .join('\n\n---\n\n');

    return `# ${session.title}\n\n${exportText}`;
  }, [store]);

  return {
    // State
    sessions: store.sessions,
    currentSession: store.getCurrentSession(),
    isStreaming: store.isStreaming,
    error: store.error,

    // Actions
    sendMessage,
    stopStreaming,
    retryLastMessage,
    clearCurrentSession,
    exportSession,

    // Session management
    createSession: store.createSession,
    deleteSession: store.deleteSession,
    setCurrentSession: store.setCurrentSession,
    renameSession: store.renameSession,
    clearAllSessions: store.clearAllSessions,

    // Message management
    addMessage: store.addMessage,
    updateMessage: store.updateMessage,
    deleteMessage: store.deleteMessage,
  };
};
