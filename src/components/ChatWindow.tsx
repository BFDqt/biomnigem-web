import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useChat } from '../hooks/useChat';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';

interface ChatWindowProps {
  className?: string;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ className = '' }) => {
  const { t } = useTranslation();
  const {
    currentSession,
    isStreaming,
    error,
    sendMessage,
    retryLastMessage,
    stopStreaming,
  } = useChat();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentSession?.messages]);

  const handleSendMessage = (content: string) => {
    if (!isStreaming) {
      sendMessage(content);
    }
  };

  const handleRetry = () => {
    retryLastMessage();
  };

  const handleCopyMessage = (content: string) => {
    console.log('Message copied:', content.substring(0, 50) + '...');
  };

  if (!currentSession) {
    return (
      <div className={`chat-window flex flex-col h-full ${className}`}>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl mb-4">🧬</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              {t('app.title')}
            </h2>
            <p className="text-gray-600 mb-6">
              {t('app.subtitle')}
            </p>
            <div className="text-sm text-gray-500 space-y-2">
              <p>{t('welcome.startConversation')}</p>
              <p dangerouslySetInnerHTML={{ __html: t('welcome.useTags') }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`chat-window flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="flex-shrink-0 p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">
              {currentSession.title}
            </h1>
            <p className="text-sm text-gray-500">
              {currentSession.messages.length} {t('ui.messages')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Stop streaming button */}
            {isStreaming && (
              <button
                onClick={stopStreaming}
                className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
                aria-label={t('ui.stop')}
              >
                ⏹️ {t('ui.stop')}
              </button>
            )}

            {/* Error indicator */}
            {error && (
              <div className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-md">
                ⚠️ {error}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4"
      >
        {currentSession.messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <div className="text-4xl mb-4">💬</div>
            <p>{t('welcome.chatPrompt')}</p>
            <p className="text-sm mt-2">
              {t('welcome.chatPromptDetail')}
            </p>
          </div>
        ) : (
          <>
            {currentSession.messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                onCopy={handleCopyMessage}
                onRetry={message.status === 'error' ? handleRetry : undefined}
              />
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="flex-shrink-0 p-4 border-t border-gray-200 bg-white">
        <ChatInput
          onSend={handleSendMessage}
          disabled={isStreaming}
          placeholder={t('chat.placeholder')}
        />
      </div>
    </div>
  );
};

export default ChatWindow;
