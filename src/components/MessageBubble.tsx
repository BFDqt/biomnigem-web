import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Message } from '../lib/types';
import { parseBioBlocks } from '../utils/streamParser';
import BioBlock from './BioBlock';
import ThoughtPanel from './ThoughtPanel';

interface MessageBubbleProps {
  message: Message;
  onCopy?: (content: string) => void;
  onRetry?: () => void;
  className?: string;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  onCopy,
  onRetry,
  className = ''
}) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  // Parse bio blocks from message content
  const parsedContent = useMemo(() => {
    if (!message.content) return [];

    const bioBlocks = parseBioBlocks(message.content);
    const parts: Array<{ type: 'text' | 'bio_block'; content: string; blockType?: string; raw?: string }> = [];
    
    let lastIndex = 0;
    
    for (const block of bioBlocks) {
      // Add text before this block
      if (block.start > lastIndex) {
        const textBefore = message.content.slice(lastIndex, block.start);
        if (textBefore) {
          parts.push({ type: 'text', content: textBefore });
        }
      }
      
      // Add bio block
      parts.push({
        type: 'bio_block',
        content: block.content,
        blockType: block.type,
        raw: block.raw
      });
      
      lastIndex = block.end;
    }
    
    // Add remaining text
    if (lastIndex < message.content.length) {
      const remainingText = message.content.slice(lastIndex);
      if (remainingText) {
        parts.push({ type: 'text', content: remainingText });
      }
    }
    
    // If no bio blocks found, return the whole content as text
    if (parts.length === 0 && message.content) {
      parts.push({ type: 'text', content: message.content });
    }
    
    return parts;
  }, [message.content]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onCopy?.(message.content);
    } catch (error) {
      console.error('Failed to copy message:', error);
    }
  };

  const isUser = message.role === 'user';
  const isStreaming = message.status === 'streaming';
  const hasError = message.status === 'error';

  return (
    <div className={`message-bubble ${isUser ? 'message-user' : 'message-assistant'} ${className}`}>
      {/* Message header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium opacity-70">
            {isUser ? t('ui.you') : t('ui.assistantName')}
          </span>
          {isStreaming && (
            <div className="flex items-center gap-1 text-xs opacity-70">
              <div className="w-1 h-1 bg-current rounded-full animate-pulse"></div>
              <span>{t('chat.thinking')}</span>
            </div>
          )}
          {hasError && (
            <span className="text-xs text-red-500">
              {t('chat.error')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {/* Copy button */}
          <button
            onClick={handleCopy}
            className="opacity-0 group-hover:opacity-100 hover:opacity-100 text-xs p-1 rounded transition-opacity"
            aria-label={t('chat.copy')}
            title={copied ? t('chat.copied') : t('chat.copy')}
          >
            {copied ? '✓' : '📋'}
          </button>

          {/* Retry button for error messages */}
          {hasError && onRetry && (
            <button
              onClick={onRetry}
              className="text-xs p-1 rounded text-red-500 hover:text-red-700 transition-colors"
              aria-label={t('chat.retry')}
              title={t('chat.retry')}
            >
              🔄
            </button>
          )}
        </div>
      </div>

      {/* Message content */}
      <div className="message-content group">
        {parsedContent.length > 0 ? (
          <div className="whitespace-pre-wrap leading-relaxed">
            {parsedContent.map((part, index) => {
              if (part.type === 'bio_block') {
                return (
                  <BioBlock
                    key={index}
                    type={part.blockType as any}
                    content={part.content}
                    raw={part.raw}
                    className="mx-1"
                  />
                );
              } else {
                return (
                  <span key={index}>
                    {part.content}
                  </span>
                );
              }
            })}
            {isStreaming && (
              <span className="streaming-cursor ml-1"></span>
            )}
          </div>
        ) : (
          <div className="text-gray-500 italic">
            {isStreaming ? t('chat.thinking') : t('thoughts.empty')}
            {isStreaming && <span className="streaming-cursor ml-1"></span>}
          </div>
        )}

        {/* Thought panel */}
        {message.meta?.thoughts && (
          <ThoughtPanel
            thoughts={message.meta.thoughts}
            className="mt-4"
          />
        )}
      </div>

      {/* Timestamp */}
      <div className="mt-2 text-xs opacity-50">
        {new Date(message.createdAt).toLocaleTimeString()}
      </div>
    </div>
  );
};

export default MessageBubble;
