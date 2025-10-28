import type { BaseElement, BaseText, Descendant } from 'slate';

export type Role = 'user' | 'assistant' | 'system';

export type BioBlockType = 'dna' | 'rna' | 'protein' | 'cell';

export interface BioBlockElement extends BaseElement {
  type: 'bio_block';
  blockType: BioBlockType;
  raw: string;           // Original text like "<dna>ACGT</dna>"
  content: string;       // Inner content like "ACGT"
  children: [{ text: '' }]; // Void element needs children placeholder
}

export interface ParagraphElement extends BaseElement {
  type: 'paragraph';
  children: Descendant[];
}

export interface CustomText extends BaseText {
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
}

declare module 'slate' {
  interface CustomTypes {
    Element: BioBlockElement | ParagraphElement;
    Text: CustomText;
  }
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  meta?: {
    thoughts?: string;
    bioBlocks?: BioBlockElement[];
    timestamp?: number;
  };
  status?: 'streaming' | 'done' | 'error';
  createdAt: number;
}

export interface Session {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface ChatState {
  sessions: Session[];
  currentSessionId: string | null;
  isStreaming: boolean;
  error: string | null;
}

export interface StreamChunk {
  type: 'content' | 'reasoning' | 'done' | 'error';
  content?: string;
  delta?: string;
  error?: string;
}

export interface ApiRequest {
  model: string;
  messages: Array<{
    role: Role;
    content: string;
  }>;
  stream: boolean;
  temperature?: number;
  max_tokens?: number;
}

export interface ApiResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message?: {
      role: Role;
      content: string;
    };
    delta?: {
      role?: Role;
      content?: string;
    };
    finish_reason?: string;
  }>;
}

export interface Language {
  code: string;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: Language[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'zh', name: 'Chinese', nativeName: '中文' },
];

export const BIO_BLOCK_PATTERNS = {
  dna: /<dna>(.*?)<\/dna>/gi,
  rna: /<rna>(.*?)<\/rna>/gi,
  protein: /<protein>(.*?)<\/protein>/gi,
  cell: /<cell>(.*?)<\/cell>/gi,
} as const;

export const BIO_BLOCK_COLORS = {
  dna: 'bio-dna',
  rna: 'bio-rna',
  protein: 'bio-protein', 
  cell: 'bio-cell',
} as const;
