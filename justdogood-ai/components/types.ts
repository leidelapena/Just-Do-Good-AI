// components/types.ts

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  model?: string;
  provider?: string;
  isStreaming?: boolean;
  toolResults?: string[];
}

export interface Conversation {
  id: string;
  title: string;
  model_provider: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMeta {
  conversationId: string;
  model: string;
  provider: string;
  reason: string;
  remaining: number;
  limit: number;
}
