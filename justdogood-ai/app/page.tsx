// app/page.tsx
'use client';

import { useState, useCallback } from 'react';
import Sidebar from '@/components/Sidebar';
import ChatWindow from '@/components/ChatWindow';
import { Message, Conversation } from '@/components/types';

export default function HomePage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const startNewChat = useCallback(() => {
    setActiveConversationId(null);
    setMessages([]);
  }, []);

  const loadConversation = useCallback((conv: Conversation) => {
    setActiveConversationId(conv.id);
    // Messages will be loaded by ChatWindow
  }, []);

  const onNewMessage = useCallback((msg: Message) => {
    setMessages(prev => [...prev, msg]);
  }, []);

  const onConversationCreated = useCallback((id: string, title: string, provider: string) => {
    setActiveConversationId(id);
    setConversations(prev => [
      { id, title, model_provider: provider, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      ...prev,
    ]);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      <Sidebar
        open={sidebarOpen}
        onToggle={() => setSidebarOpen(p => !p)}
        conversations={conversations}
        setConversations={setConversations}
        activeId={activeConversationId}
        onSelect={loadConversation}
        onNewChat={startNewChat}
      />
      <ChatWindow
        conversationId={activeConversationId}
        messages={messages}
        setMessages={setMessages}
        onNewMessage={onNewMessage}
        onConversationCreated={onConversationCreated}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(p => !p)}
      />
    </div>
  );
}
