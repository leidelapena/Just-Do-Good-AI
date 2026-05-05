// components/Sidebar.tsx
'use client';

import { useEffect, useState } from 'react';
import {
  PlusIcon,
  MessageSquareIcon,
  TrashIcon,
  ChevronLeftIcon,
  ZapIcon,
  SunIcon,
  MoonIcon,
} from 'lucide-react';
import { Conversation } from './types';

interface Props {
  open: boolean;
  onToggle: () => void;
  conversations: Conversation[];
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  activeId: string | null;
  onSelect: (c: Conversation) => void;
  onNewChat: () => void;
}

export default function Sidebar({
  open,
  onToggle,
  conversations,
  setConversations,
  activeId,
  onSelect,
  onNewChat,
}: Props) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('theme') as 'dark' | 'light' | null;
    if (stored) setTheme(stored);
    fetchConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchConversations() {
    setLoading(true);
    try {
      const res = await fetch('/api/conversations');
      const data = await res.json();
      if (data.conversations) setConversations(data.conversations);
    } catch {}
    setLoading(false);
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  }

  async function deleteConversation(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm('Delete this conversation?')) return;
    await fetch(`/api/conversations?id=${id}`, { method: 'DELETE' });
    setConversations(prev => prev.filter(c => c.id !== id));
  }

  function providerBadge(provider: string) {
    const colors: Record<string, string> = {
      openai: 'bg-blue-500/20 text-blue-400',
      anthropic: 'bg-orange-500/20 text-orange-400',
      together: 'bg-purple-500/20 text-purple-400',
    };
    return colors[provider] ?? 'bg-gray-500/20 text-gray-400';
  }

  function providerLabel(provider: string) {
    return { openai: 'GPT', anthropic: 'Claude', together: 'Llama' }[provider] ?? provider;
  }

  const groupedConvs = conversations.reduce<Record<string, Conversation[]>>((acc, c) => {
    const date = new Date(c.updated_at);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let group: string;
    if (date.toDateString() === today.toDateString()) group = 'Today';
    else if (date.toDateString() === yesterday.toDateString()) group = 'Yesterday';
    else group = 'Earlier';

    acc[group] = [...(acc[group] ?? []), c];
    return acc;
  }, {});

  if (!open) {
    return (
      <button
        onClick={onToggle}
        className="fixed left-3 top-3 z-50 p-2 rounded-lg transition-colors"
        style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
        title="Open sidebar"
      >
        <MessageSquareIcon size={18} />
      </button>
    );
  }

  return (
    <aside
      className="flex flex-col w-[260px] shrink-0 h-full border-r"
      style={{ background: 'var(--sidebar-bg)', borderColor: 'var(--border)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
            <ZapIcon size={14} className="text-white" />
          </div>
          <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
            JustDoGood AI
          </span>
        </div>
        <button
          onClick={onToggle}
          className="p-1.5 rounded-md hover:bg-[var(--bg-tertiary)] transition-colors"
          style={{ color: 'var(--text-muted)' }}
        >
          <ChevronLeftIcon size={16} />
        </button>
      </div>

      {/* New Chat */}
      <div className="p-3">
        <button
          onClick={onNewChat}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
          style={{
            background: 'var(--accent)',
            color: '#fff',
          }}
        >
          <PlusIcon size={16} />
          New Chat
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="flex gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] dot-1" />
              <div className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] dot-2" />
              <div className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] dot-3" />
            </div>
          </div>
        ) : conversations.length === 0 ? (
          <div className="text-center py-10 text-xs" style={{ color: 'var(--text-muted)' }}>
            No conversations yet.<br />Start chatting!
          </div>
        ) : (
          Object.entries(groupedConvs).map(([group, convs]) => (
            <div key={group} className="mb-3">
              <div className="px-2 py-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                {group}
              </div>
              {convs.map(c => (
                <button
                  key={c.id}
                  onClick={() => onSelect(c)}
                  className="w-full text-left group flex items-start gap-2 px-2 py-2 rounded-lg text-sm transition-colors mb-0.5"
                  style={{
                    background: c.id === activeId ? 'var(--bg-tertiary)' : 'transparent',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-sm leading-tight">{c.title}</div>
                    <span
                      className={`inline-block text-[10px] px-1.5 py-0.5 rounded-full mt-0.5 font-medium ${providerBadge(c.model_provider)}`}
                    >
                      {providerLabel(c.model_provider)}
                    </span>
                  </div>
                  <button
                    onClick={(e) => deleteConversation(c.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded transition-opacity"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <TrashIcon size={12} />
                  </button>
                </button>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="border-t p-3 flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
          20 free msgs/day
        </div>
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-md hover:bg-[var(--bg-tertiary)] transition-colors"
          style={{ color: 'var(--text-muted)' }}
        >
          {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
        </button>
      </div>
    </aside>
  );
}
