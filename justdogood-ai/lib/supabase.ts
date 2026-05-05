// lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Client-side Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Server-side admin client (bypasses RLS)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Conversation {
  id: string;
  user_id: string | null;
  ip_hash: string | null;
  title: string;
  model_provider: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  model: string | null;
  tokens_used: number | null;
  created_at: string;
}

export interface UsageRecord {
  id: string;
  user_id: string | null;
  ip_hash: string;
  date: string;
  message_count: number;
}

// ── Rate Limiting ─────────────────────────────────────────────────────────────

const FREE_DAILY_LIMIT = parseInt(process.env.FREE_DAILY_LIMIT ?? '20', 10);

export async function checkRateLimit(ipHash: string, userId?: string): Promise<{
  allowed: boolean;
  remaining: number;
  limit: number;
}> {
  const today = new Date().toISOString().split('T')[0];
  const key = userId ?? ipHash;

  const { data } = await supabaseAdmin
    .from('usage_records')
    .select('message_count')
    .eq('ip_hash', key)
    .eq('date', today)
    .single();

  const count = data?.message_count ?? 0;
  const remaining = Math.max(0, FREE_DAILY_LIMIT - count);

  return {
    allowed: count < FREE_DAILY_LIMIT,
    remaining,
    limit: FREE_DAILY_LIMIT,
  };
}

export async function incrementUsage(ipHash: string, userId?: string): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  const key = userId ?? ipHash;

  const { data } = await supabaseAdmin
    .from('usage_records')
    .select('id, message_count')
    .eq('ip_hash', key)
    .eq('date', today)
    .single();

  if (data) {
    await supabaseAdmin
      .from('usage_records')
      .update({ message_count: data.message_count + 1 })
      .eq('id', data.id);
  } else {
    await supabaseAdmin.from('usage_records').insert({
      ip_hash: key,
      user_id: userId ?? null,
      date: today,
      message_count: 1,
    });
  }
}

// ── Conversation helpers ──────────────────────────────────────────────────────

export async function saveMessage(
  conversationId: string,
  role: Message['role'],
  content: string,
  model?: string,
  tokensUsed?: number
): Promise<void> {
  await supabaseAdmin.from('messages').insert({
    conversation_id: conversationId,
    role,
    content,
    model: model ?? null,
    tokens_used: tokensUsed ?? null,
  });

  // Update conversation timestamp
  await supabaseAdmin
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId);
}

export async function createConversation(
  ipHash: string,
  userId?: string,
  title: string = 'New Chat',
  modelProvider: string = 'together'
): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from('conversations')
    .insert({
      user_id: userId ?? null,
      ip_hash: ipHash,
      title,
      model_provider: modelProvider,
    })
    .select('id')
    .single();

  if (error || !data) throw new Error('Failed to create conversation');
  return data.id;
}

export async function getConversationMessages(conversationId: string): Promise<Message[]> {
  const { data } = await supabaseAdmin
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  return data ?? [];
}
