import React, { useCallback, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { createEditor, Editor, Element as SlateElement, Node, Range, Transforms } from 'slate';
import type { Descendant } from 'slate';
import { Slate, Editable, withReact, ReactEditor } from 'slate-react';
import type { RenderElementProps, RenderLeafProps } from 'slate-react';
import { withHistory } from 'slate-history';
import { useTranslation } from 'react-i18next';
import type { BioBlockElement, BioBlockType, ParagraphElement } from '../lib/types';
import BioBlock from './BioBlock';

interface ChatInputProps {
  onSend: (content: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

// Initial editor value
const initialValue: Descendant[] = [
  {
    type: 'paragraph',
    children: [{ text: '' }],
  } as ParagraphElement,
];

// Bio block patterns for detection
const BIO_PATTERNS = {
  dna: /<dna>(.*?)<\/dna>/gi,
  rna: /<rna>(.*?)<\/rna>/gi,
  protein: /<protein>(.*?)<\/protein>/gi,
  cell: /<cell>(.*?)<\/cell>/gi,
};

const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  disabled = false,
  placeholder,
  className = ''
}) => {
  const { t } = useTranslation();
  const [value, setValue] = useState<Descendant[]>(initialValue);
  
  // Use provided placeholder or default from translation
  const effectivePlaceholder = placeholder || t('chat.placeholder');

  // Create editor with plugins
  const editor = useMemo(() => withBioBlocks(withHistory(withReact(createEditor()))), []);

  // Handle onChange with bio block detection
  const handleChange = useCallback((newValue: Descendant[]) => {
    setValue(newValue);
    
    // Check if user just typed '>' which could complete a bio block tag
    const { selection } = editor;
    if (selection && Range.isCollapsed(selection)) {
      const [node] = Editor.node(editor, selection);
      if (Node.string(node).includes('</')) {
        detectAndConvertBioBlocks(editor);
      }
    }
  }, [editor]);

  // Handle sending message
  const handleSend = useCallback(() => {
    if (disabled) return;

    const content = serializeToText(value);
    if (content.trim()) {
      onSend(content);
      // Clear editor - reset to initial empty state
      Transforms.delete(editor, {
        at: {
          anchor: Editor.start(editor, []),
          focus: Editor.end(editor, []),
        },
      });
      setValue(initialValue);
    }
  }, [value, disabled, onSend, editor]);

  // Handle key events
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      if (event.shiftKey) {
        // Allow line break on Shift+Enter
        return;
      } else {
        // Send message on Enter
        event.preventDefault();
        handleSend();
      }
    }
  }, [handleSend]);

  // Handle paste events to detect bio blocks
  const handlePaste = useCallback((event: React.ClipboardEvent) => {
    event.preventDefault();
    const pastedText = event.clipboardData.getData('text/plain');
    
    if (containsBioBlocks(pastedText)) {
      insertTextWithBioBlocks(editor, pastedText);
    } else {
      editor.insertText(pastedText);
    }
  }, [editor]);

  // Render elements
  const renderElement = useCallback((props: RenderElementProps) => {
    switch (props.element.type) {
      case 'bio_block':
        const bioElement = props.element as BioBlockElement;
        return (
          <BioBlock
            {...props.attributes}
            type={bioElement.blockType}
            content={bioElement.content}
            raw={bioElement.raw}
            selected={false}
          >
            {props.children}
          </BioBlock>
        );
      case 'paragraph':
      default:
        return <div {...props.attributes}>{props.children}</div>;
    }
  }, []);

  // Render leaves (text formatting)
  const renderLeaf = useCallback((props: RenderLeafProps) => {
    let children = props.children;

    if (props.leaf.bold) {
      children = <strong>{children}</strong>;
    }

    if (props.leaf.italic) {
      children = <em>{children}</em>;
    }

    if (props.leaf.code) {
      children = <code className="bg-gray-100 px-1 rounded">{children}</code>;
    }

    return <span {...props.attributes}>{children}</span>;
  }, []);

  return (
    <div className={`chat-input-container ${className}`}>
      <div className="relative">
        <Slate
          editor={editor as ReactEditor}
          initialValue={initialValue}
          onChange={handleChange}
        >
          <Editable
            className={`
              w-full min-h-[60px] max-h-[200px] overflow-y-auto overflow-x-hidden
              p-4 pr-12 border border-gray-300 rounded-lg
              focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
              resize-none custom-scrollbar break-words
              flex items-start
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
            placeholder={effectivePlaceholder}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            readOnly={disabled}
            spellCheck
            autoFocus
            renderElement={renderElement}
            renderLeaf={renderLeaf}
          />
        </Slate>
        
        {/* Send button */}
        <button
          onClick={handleSend}
          disabled={disabled || !hasContent(value)}
          className={`
            absolute right-2 bottom-2 p-2 rounded-md
            transition-colors duration-200
            ${hasContent(value) && !disabled
              ? 'bg-primary-500 text-white hover:bg-primary-600'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }
          `}
          aria-label={t('ui.sendMessage')}
          title={t('ui.sendMessageHint')}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
      
      {/* Helper text */}
      <div className="mt-2 text-xs text-gray-500" dangerouslySetInnerHTML={{ __html: t('ui.keyboardHint') }} />
    </div>
  );
};

// Plugin to handle bio blocks
function withBioBlocks(editor: Editor) {
  const { isVoid, isInline } = editor;

  editor.isVoid = element => {
    return element.type === 'bio_block' ? true : isVoid(element);
  };

  editor.isInline = element => {
    return element.type === 'bio_block' ? true : isInline(element);
  };

  return editor;
}

// Check if text contains bio block patterns
function containsBioBlocks(text: string): boolean {
  return Object.values(BIO_PATTERNS).some(pattern => {
    pattern.lastIndex = 0; // Reset regex state
    return pattern.test(text);
  });
}

// Insert text with bio block conversion
function insertTextWithBioBlocks(editor: Editor, text: string): void {
  const fragments = parseToBioBlocks(text);
  
  for (const fragment of fragments) {
    if (fragment.type === 'bio_block') {
      const bioBlock: BioBlockElement = {
        type: 'bio_block',
        blockType: fragment.blockType,
        content: fragment.content,
        raw: fragment.raw,
        children: [{ text: '' }],
      };
      Transforms.insertNodes(editor, bioBlock);
    } else {
      editor.insertText(fragment.text);
    }
  }
}

// Detect and convert bio blocks in the current editor
function detectAndConvertBioBlocks(editor: Editor): void {
  const { selection } = editor;
  if (!selection) return;

  try {
    const [node, path] = Editor.node(editor, selection);
    const text = Node.string(node);

    // Check for complete bio block patterns
    Object.entries(BIO_PATTERNS).forEach(([type, pattern]) => {
      pattern.lastIndex = 0;
      let match;
      
      while ((match = pattern.exec(text)) !== null) {
        const bioBlock: BioBlockElement = {
          type: 'bio_block',
          blockType: type as BioBlockType,
          content: match[1],
          raw: match[0],
          children: [{ text: '' }],
        };

        // Create range for the matched text
        const startPoint = { path, offset: match.index };
        const endPoint = { path, offset: match.index + match[0].length };
        const range = { anchor: startPoint, focus: endPoint };

        // Replace the matched text with the bio block
        Transforms.select(editor, range);
        Transforms.delete(editor);
        Transforms.insertNodes(editor, bioBlock);
        
        // Break after first match to avoid conflicts
        break;
      }
    });
  } catch (error) {
    console.error('Error detecting bio blocks:', error);
  }
}

// Parse text into bio blocks and text fragments
function parseToBioBlocks(text: string): Array<
  | { type: 'text'; text: string }
  | { type: 'bio_block'; blockType: BioBlockType; content: string; raw: string }
> {
  const fragments: Array<
    | { type: 'text'; text: string }
    | { type: 'bio_block'; blockType: BioBlockType; content: string; raw: string }
  > = [];
  
  let lastIndex = 0;
  const matches: Array<{
    index: number;
    match: string;
    type: BioBlockType;
    content: string;
  }> = [];

  // Find all bio block matches
  Object.entries(BIO_PATTERNS).forEach(([type, pattern]) => {
    pattern.lastIndex = 0; // Reset regex state
    let match;
    while ((match = pattern.exec(text)) !== null) {
      matches.push({
        index: match.index,
        match: match[0],
        type: type as BioBlockType,
        content: match[1],
      });
    }
  });

  // Sort matches by position
  matches.sort((a, b) => a.index - b.index);

  // Build fragments
  for (const match of matches) {
    // Add text before this match
    if (match.index > lastIndex) {
      const textBefore = text.slice(lastIndex, match.index);
      if (textBefore) {
        fragments.push({ type: 'text', text: textBefore });
      }
    }

    // Add bio block
    fragments.push({
      type: 'bio_block',
      blockType: match.type,
      content: match.content,
      raw: match.match,
    });

    lastIndex = match.index + match.match.length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    const remainingText = text.slice(lastIndex);
    if (remainingText) {
      fragments.push({ type: 'text', text: remainingText });
    }
  }

  return fragments;
}

// Serialize editor value to plain text with bio_block tags preserved
function serializeToText(nodes: Descendant[]): string {
  return nodes.map(node => {
    if (SlateElement.isElement(node)) {
      if (node.type === 'bio_block') {
        const bioBlock = node as BioBlockElement;
        return bioBlock.raw || `<${bioBlock.blockType}>${bioBlock.content}</${bioBlock.blockType}>`;
      }
      // Recursively serialize children for other elements
      return serializeToText(node.children);
    }
    return Node.string(node);
  }).join('');
}

// Check if editor has content
function hasContent(nodes: Descendant[]): boolean {
  return nodes.some(node => {
    if (SlateElement.isElement(node) && node.type === 'bio_block') {
      return true;
    }
    return Node.string(node).trim().length > 0;
  });
}

export default ChatInput;
