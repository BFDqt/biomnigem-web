import { create } from 'zustand';
import type { ChatState, Session, Message } from '../lib/types';

interface ChatStore extends ChatState {
  // Session management
  createSession: () => string;
  deleteSession: (sessionId: string) => void;
  setCurrentSession: (sessionId: string) => void;
  renameSession: (sessionId: string, title: string) => void;
  clearAllSessions: () => void;
  
  // Message management
  addMessage: (sessionId: string, message: Omit<Message, 'id' | 'createdAt'>) => string;
  updateMessage: (sessionId: string, messageId: string, updates: Partial<Message>) => void;
  deleteMessage: (sessionId: string, messageId: string) => void;
  
  // Streaming state
  setStreaming: (isStreaming: boolean) => void;
  setError: (error: string | null) => void;
  
  // Utilities
  getCurrentSession: () => Session | null;
  getSessionMessages: (sessionId: string) => Message[];
}

const generateId = () => Math.random().toString(36).substr(2, 9);

const createDefaultSession = (): Session => ({
  id: generateId(),
  title: `New Chat ${Date.now()}`,
  messages: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

export const useChatStore = create<ChatStore>((set, get) => ({
  // Initial state
  sessions: [],
  currentSessionId: null,
  isStreaming: false,
  error: null,

  // Session management
  createSession: () => {
    const newSession = createDefaultSession();
    set(state => ({
      sessions: [...state.sessions, newSession],
      currentSessionId: newSession.id,
      error: null,
    }));
    return newSession.id;
  },

  deleteSession: (sessionId: string) => {
    set(state => {
      const newSessions = state.sessions.filter(s => s.id !== sessionId);
      const newCurrentId = state.currentSessionId === sessionId 
        ? (newSessions.length > 0 ? newSessions[0].id : null)
        : state.currentSessionId;
      
      return {
        sessions: newSessions,
        currentSessionId: newCurrentId,
        error: null,
      };
    });
  },

  setCurrentSession: (sessionId: string) => {
    const session = get().sessions.find(s => s.id === sessionId);
    if (session) {
      set({ currentSessionId: sessionId, error: null });
    }
  },

  renameSession: (sessionId: string, title: string) => {
    set(state => ({
      sessions: state.sessions.map(session =>
        session.id === sessionId
          ? { ...session, title, updatedAt: Date.now() }
          : session
      ),
    }));
  },

  clearAllSessions: () => {
    set({
      sessions: [],
      currentSessionId: null,
      isStreaming: false,
      error: null,
    });
  },

  // Message management
  addMessage: (sessionId: string, message: Omit<Message, 'id' | 'createdAt'>) => {
    const messageId = generateId();
    const newMessage: Message = {
      ...message,
      id: messageId,
      createdAt: Date.now(),
    };

    set(state => ({
      sessions: state.sessions.map(session =>
        session.id === sessionId
          ? {
              ...session,
              messages: [...session.messages, newMessage],
              updatedAt: Date.now(),
            }
          : session
      ),
    }));

    return messageId;
  },

  updateMessage: (sessionId: string, messageId: string, updates: Partial<Message>) => {
    set(state => ({
      sessions: state.sessions.map(session =>
        session.id === sessionId
          ? {
              ...session,
              messages: session.messages.map(msg =>
                msg.id === messageId ? { ...msg, ...updates } : msg
              ),
              updatedAt: Date.now(),
            }
          : session
      ),
    }));
  },

  deleteMessage: (sessionId: string, messageId: string) => {
    set(state => ({
      sessions: state.sessions.map(session =>
        session.id === sessionId
          ? {
              ...session,
              messages: session.messages.filter(msg => msg.id !== messageId),
              updatedAt: Date.now(),
            }
          : session
      ),
    }));
  },

  // Streaming state
  setStreaming: (isStreaming: boolean) => {
    set({ isStreaming });
  },

  setError: (error: string | null) => {
    set({ error });
  },

  // Utilities
  getCurrentSession: () => {
    const state = get();
    return state.sessions.find(s => s.id === state.currentSessionId) || null;
  },

  getSessionMessages: (sessionId: string) => {
    const session = get().sessions.find(s => s.id === sessionId);
    return session ? session.messages : [];
  },
}));
