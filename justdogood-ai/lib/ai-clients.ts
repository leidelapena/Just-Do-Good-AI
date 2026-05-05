// lib/ai-clients.ts
// Thin wrappers around each AI provider's streaming API

import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { RouterDecision } from './router';

// ── Clients ───────────────────────────────────────────────────────────────────

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY ?? '',
});

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY ?? '',
});

// Together.ai uses OpenAI-compatible API
export const together = new OpenAI({
  apiKey: process.env.TOGETHER_API_KEY ?? '',
  baseURL: 'https://api.together.xyz/v1',
});

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

// ── Streaming chat completion ─────────────────────────────────────────────────

export async function streamChat(
  decision: RouterDecision,
  messages: ChatMessage[],
  systemPrompt: string,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void
): Promise<void> {
  const { provider, model } = decision;

  if (provider === 'anthropic') {
    await streamAnthropic(model, messages, systemPrompt, onChunk, onDone);
  } else {
    // OpenAI-compatible (openai + together)
    const client = provider === 'openai' ? openai : together;
    await streamOpenAICompat(client, model, messages, systemPrompt, onChunk, onDone);
  }
}

async function streamOpenAICompat(
  client: OpenAI,
  model: string,
  messages: ChatMessage[],
  systemPrompt: string,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void
): Promise<void> {
  const stream = await client.chat.completions.create({
    model,
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    stream: true,
    max_tokens: 2048,
    temperature: 0.7,
  });

  let full = '';
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content ?? '';
    if (text) {
      full += text;
      onChunk(text);
    }
  }
  onDone(full);
}

async function streamAnthropic(
  model: string,
  messages: ChatMessage[],
  systemPrompt: string,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void
): Promise<void> {
  const stream = anthropic.messages.stream({
    model,
    max_tokens: 2048,
    system: systemPrompt,
    messages: messages.map(m => ({ role: m.role === 'system' ? 'user' : m.role, content: m.content })),
  });

  let full = '';
  for await (const chunk of stream) {
    if (
      chunk.type === 'content_block_delta' &&
      chunk.delta.type === 'text_delta'
    ) {
      full += chunk.delta.text;
      onChunk(chunk.delta.text);
    }
  }
  onDone(full);
}

// ── System prompt ─────────────────────────────────────────────────────────────

export function buildSystemPrompt(tools: string[]): string {
  const toolDesc = tools.length
    ? `\n\nYou have access to these tools. To use them, include the trigger in your response:\n${tools
        .map(t => {
          if (t === 'web_search') return '- Web Search: use [search: your query] to search the web';
          if (t === 'code_exec') return '- Code Exec: use [exec: ```js\nyour code\n```] to run JavaScript';
          return '';
        })
        .filter(Boolean)
        .join('\n')}`
    : '';

  return `You are JustDoGood AI, a helpful, honest, and harmless AI assistant. You live at justdogood.work.

Be concise, accurate, and friendly. Format responses with Markdown when appropriate.
If you're unsure about something, say so.${toolDesc}`;
}
