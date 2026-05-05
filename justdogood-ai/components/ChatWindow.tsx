// components/ChatWindow.tsx
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { MenuIcon } from 'lucide-react';
import { Message, ChatMeta } from './types';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import UsageBanner from './UsageBanner';
import WelcomeScreen from './WelcomeScreen';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  conversationId: string | null;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  onNewMessage: (m: Message) => void;
  onConversationCreated: (id: string, title: string, provider: string) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export default function ChatWindow({
  conversationId,
  messages,
  setMessages,
  onConversationCreated,
  sidebarOpen,
  onToggleSidebar,
}: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const [meta, setMeta] = useState<ChatMeta | null>(null);
  const [currentConvId, setCurrentConvId] = useState<string | null>(conversationId);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setCurrentConvId(conversationId);
  }, [conversationId]);

  // Load conversation messages when switching
  useEffect(() => {
    if (conversationId) {
      loadMessages(conversationId);
    } else {
      setMessages([]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  async function loadMessages(convId: string) {
    try {
      const res = await fetch(`/api/conversations/${convId}/messages`);
      const data = await res.json();
      if (data.messages) {
        setMessages(data.messages.map((m: { id: string; role: string; content: string; model?: string }) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          model: m.model,
        })));
      }
    } catch {}
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(async (text: string, fileContent?: string) => {
    if (!text.trim() || isLoading) return;

    const userContent = fileContent ? `${text}\n\n---\n${fileContent}` : text;
    const userMsg: Message = { id: uuidv4(), role: 'user', content: userContent };
    const assistantId = uuidv4();

    setMessages(prev => [
      ...prev,
      userMsg,
      { id: assistantId, role: 'assistant', content: '', isStreaming: true },
    ]);
    setIsLoading(true);

    abortRef.current = new AbortController();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userContent,
          conversationId: currentConvId,
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const err = await res.json();
        setMessages(prev =>
          prev.map(m =>
            m.id === assistantId
              ? { ...m, content: `⚠️ ${err.message ?? err.error ?? 'Request failed'}`, isStreaming: false }
              : m
          )
        );
        setIsLoading(false);
        return;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.slice(6));

            if (event.type === 'meta') {
              const newMeta: ChatMeta = event;
              setMeta(newMeta);
              if (!currentConvId) {
                setCurrentConvId(event.conversationId);
                onConversationCreated(event.conversationId, text.slice(0, 60), event.provider);
              }
            } else if (event.type === 'chunk') {
              setMessages(prev =>
                prev.map(m =>
                  m.id === assistantId
                    ? { ...m, content: m.content + event.text }
                    : m
                )
              );
            } else if (event.type === 'done') {
              setMessages(prev =>
                prev.map(m =>
                  m.id === assistantId
                    ? { ...m, isStreaming: false, model: meta?.model }
                    : m
                )
              );
            } else if (event.type === 'error') {
              setMessages(prev =>
                prev.map(m =>
                  m.id === assistantId
                    ? { ...m, content: `⚠️ ${event.message}`, isStreaming: false }
                    : m
                )
              );
            }
          } catch {}
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setMessages(prev =>
          prev.map(m =>
            m.id === assistantId
              ? { ...m, content: '⚠️ Connection error. Please try again.', isStreaming: false }
              : m
          )
        );
      }
    }

    setIsLoading(false);
  }, [isLoading, currentConvId, meta, onConversationCreated, setMessages]);

  function stopGeneration() {
    abortRef.current?.abort();
    setIsLoading(false);
    setMessages(prev =>
      prev.map(m => m.isStreaming ? { ...m, isStreaming: false } : m)
    );
  }

  return (
    <div className="flex flex-col flex-1 min-w-0 h-full">
      {/* Top bar */}
      <header
        className="flex items-center gap-3 px-4 py-3 border-b shrink-0"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-primary)' }}
      >
        {!sidebarOpen && (
          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-md hover:bg-[var(--bg-tertiary)] transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            <MenuIcon size={18} />
          </button>
        )}
        <div className="flex-1 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          {meta ? (
            <span className="flex items-center gap-2">
              <span
                className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: 'var(--accent-muted)', color: 'var(--accent)' }}
              >
                {meta.model}
              </span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {meta.reason}
              </span>
            </span>
          ) : (
            'JustDoGood AI'
          )}
        </div>
        {meta && (
          <UsageBanner remaining={meta.remaining} limit={meta.limit} />
        )}
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <WelcomeScreen onPrompt={sendMessage} />
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-1">
            {messages.map(msg => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div
        className="shrink-0 border-t"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-primary)' }}
      >
        <div className="max-w-3xl mx-auto px-4 py-3">
          <ChatInput
            onSend={sendMessage}
            isLoading={isLoading}
            onStop={stopGeneration}
          />
          <p className="text-center text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
            JustDoGood AI may make mistakes. Verify important information.
          </p>
        </div>
      </div>
    </div>
  );
}
