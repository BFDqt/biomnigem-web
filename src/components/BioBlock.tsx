import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BioBlockType } from '../lib/types';

interface BioBlockProps {
  type: BioBlockType;
  content: string;
  raw?: string;
  className?: string;
  onClick?: () => void;
  onCopy?: () => void;
  selected?: boolean;
  attributes?: any;
  children?: React.ReactNode;
}

const BioBlock: React.FC<BioBlockProps> = ({
  type,
  content,
  raw,
  className = '',
  onClick,
  onCopy,
  selected = false,
  attributes,
  children
}) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const getTypeIcon = () => {
    switch (type) {
      case 'dna':
        return '🧬';
      case 'rna':
        return '🔬';
      case 'protein':
        return '🔗';
      case 'cell':
        return '🦠';
      default:
        return '📄';
    }
  };

  const getTypeLabel = () => {
    switch (type) {
      case 'dna':
        return t('bioBlock.dna');
      case 'rna':
        return t('bioBlock.rna');
      case 'protein':
        return t('bioBlock.protein');
      case 'cell':
        return t('bioBlock.cell');
      default:
        return 'Bio';
    }
  };

  const getTypeClass = () => {
    return `bio-block-${type}`;
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      const textToCopy = raw || `<${type}>${content}</${type}>`;
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onCopy?.();
    } catch (error) {
      console.error('Failed to copy bio block:', error);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onClick?.();
  };

  return (
    <span
      {...attributes}
      className={`
        bio-block ${getTypeClass()} 
        ${selected ? 'ring-2 ring-blue-500' : ''}
        ${className}
      `}
      onClick={handleClick}
      contentEditable={false}
      role="button"
      tabIndex={0}
      aria-label={`${getTypeLabel()} block: ${content}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      <span className="flex items-center gap-1">
        <span className="text-xs" aria-hidden="true">
          {getTypeIcon()}
        </span>
        <span className="font-mono text-sm">
          {content}
        </span>
        <span
          onClick={handleCopy}
          className="ml-1 opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label={t('bioBlock.copy', { type: getTypeLabel() })}
          title={copied ? t('ui.copiedToClipboard') : t('ui.copyToClipboard')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleCopy(e as any);
            }
          }}
        >
          {copied ? (
            <span className="text-xs">✓</span>
          ) : (
            <span className="text-xs">📋</span>
          )}
        </span>
      </span>
      {children}
    </span>
  );
};

export default BioBlock;
