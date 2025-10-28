import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ThoughtPanelProps {
  thoughts: string;
  className?: string;
}

const ThoughtPanel: React.FC<ThoughtPanelProps> = ({
  thoughts,
  className = ''
}) => {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!thoughts || thoughts.trim().length === 0) {
    return null;
  }

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(thoughts);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy thoughts:', error);
    }
  };

  return (
    <div className={`thought-panel ${className}`}>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handleToggle}
          className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? t('thoughts.hide') : t('thoughts.show')}
        >
          <span className="text-lg" aria-hidden="true">🧠</span>
          <span>{t('thoughts.title')}</span>
          <svg
            className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isExpanded && (
          <button
            type="button"
            onClick={handleCopy}
            className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
            aria-label={t('thoughts.copy')}
            title={copied ? t('chat.copied') : t('thoughts.copy')}
          >
            {copied ? '✓' : '📋'}
          </button>
        )}
      </div>

      {isExpanded && (
        <div className="mt-3 animate-slide-up">
          <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
            {thoughts}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThoughtPanel;
