import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Session } from '../lib/types';

interface SessionListProps {
  sessions: Session[];
  currentSessionId: string | null;
  onSessionSelect: (sessionId: string) => void;
  onSessionRename: (sessionId: string, newTitle: string) => void;
  onSessionDelete: (sessionId: string) => void;
  onNewSession: () => void;
  onClearAll: () => void;
  className?: string;
}

const SessionList: React.FC<SessionListProps> = ({
  sessions,
  currentSessionId,
  onSessionSelect,
  onSessionRename,
  onSessionDelete,
  onNewSession,
  onClearAll,
  className = ''
}) => {
  const { t } = useTranslation();
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const handleRenameStart = (session: Session) => {
    setEditingSessionId(session.id);
    setEditingTitle(session.title);
  };

  const handleRenameSubmit = () => {
    if (editingSessionId && editingTitle.trim()) {
      onSessionRename(editingSessionId, editingTitle.trim());
    }
    setEditingSessionId(null);
    setEditingTitle('');
  };

  const handleRenameCancel = () => {
    setEditingSessionId(null);
    setEditingTitle('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRenameSubmit();
    } else if (e.key === 'Escape') {
      handleRenameCancel();
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return t('time.justNow');
    if (diffMins < 60) return t('time.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('time.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('time.daysAgo', { count: diffDays });
    
    return date.toLocaleDateString();
  };

  const getSessionPreview = (session: Session) => {
    const lastMessage = session.messages[session.messages.length - 1];
    if (!lastMessage) return t('session.defaultTitle', { number: '' });
    
    const preview = lastMessage.content.slice(0, 50);
    return preview.length < lastMessage.content.length ? `${preview}...` : preview;
  };

  return (
    <div className={`session-list ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">
            {t('session.title')}
          </h2>
          <button
            onClick={onNewSession}
            className="p-2 text-primary-600 hover:bg-primary-50 rounded-md transition-colors"
            aria-label={t('session.newSession')}
            title={t('session.newSession')}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>

        {/* Clear all button */}
        {sessions.length > 0 && (
          <button
            onClick={onClearAll}
            className="w-full text-sm text-gray-500 hover:text-red-600 transition-colors"
          >
            {t('session.clearAll')}
          </button>
        )}
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {sessions.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            <div className="mb-2">💬</div>
            <p className="text-sm">{t('welcome.noSessions')}</p>
            <button
              onClick={onNewSession}
              className="mt-2 text-primary-600 hover:text-primary-700 text-sm"
            >
              {t('chat.newChat')}
            </button>
          </div>
        ) : (
          <div className="p-2">
            {sessions
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .map((session) => (
                <div
                  key={session.id}
                  className={`
                    group relative p-3 mb-2 rounded-lg cursor-pointer transition-colors
                    ${currentSessionId === session.id
                      ? 'bg-primary-50 border border-primary-200'
                      : 'hover:bg-gray-50 border border-transparent'
                    }
                  `}
                  onClick={() => onSessionSelect(session.id)}
                >
                  {/* Session title */}
                  {editingSessionId === session.id ? (
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onBlur={handleRenameSubmit}
                      onKeyDown={handleKeyDown}
                      className="w-full text-sm font-medium bg-white border border-gray-300 rounded px-2 py-1"
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                      placeholder={t('ui.enterSessionTitle')}
                      aria-label={t('ui.enterSessionTitle')}
                    />
                  ) : (
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                          {session.title}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {getSessionPreview(session)}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDate(session.updatedAt)}
                        </p>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRenameStart(session);
                          }}
                          className="p-1 text-gray-400 hover:text-gray-600 rounded"
                          aria-label={t('session.renameSession')}
                          title={t('session.renameSession')}
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSessionDelete(session.id);
                          }}
                          className="p-1 text-gray-400 hover:text-red-600 rounded"
                          aria-label={t('session.deleteSession')}
                          title={t('session.deleteSession')}
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Message count indicator */}
                  <div className="absolute top-2 right-2">
                    <span className="text-xs text-gray-400">
                      {session.messages.length}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SessionList;
