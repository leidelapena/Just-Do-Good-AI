// components/ChatInput.tsx
'use client';

import { useState, useRef, useCallback } from 'react';
import {
  SendIcon,
  StopCircleIcon,
  PaperclipIcon,
  XIcon,
  FileTextIcon,
  SearchIcon,
} from 'lucide-react';

interface Props {
  onSend: (text: string, fileContent?: string) => void;
  isLoading: boolean;
  onStop: () => void;
}

export default function ChatInput({ onSend, isLoading, onStop }: Props) {
  const [text, setText] = useState('');
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showSearchHint, setShowSearchHint] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function autoResize() {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed, fileContent ?? undefined);
    setText('');
    setFileContent(null);
    setFileName(null);
    setShowSearchHint(false);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  }

  const handleFile = useCallback(async (file: File) => {
    const allowed = ['application/pdf', 'text/plain', 'application/json', 'text/markdown'];
    if (!allowed.includes(file.type) && !file.name.endsWith('.md')) {
      alert('Supported files: PDF, TXT, MD, JSON');
      return;
    }

    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.content) {
        setFileContent(data.content);
        setFileName(file.name);
      } else {
        alert(data.error ?? 'Upload failed');
      }
    } catch {
      alert('Upload failed');
    }
    setUploading(false);
  }, []);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  }

  function onTextChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const val = e.target.value;
    setText(val);
    autoResize();
    // Show search hint when user types "search" or brackets
    setShowSearchHint(val.includes('[search:') || (val.toLowerCase().includes('search') && val.length > 8));
  }

  return (
    <div>
      {/* File attachment preview */}
      {(fileName || uploading) && (
        <div
          className="flex items-center gap-2 px-3 py-2 mb-2 rounded-lg text-sm"
          style={{ background: 'var(--bg-tertiary)' }}
        >
          <FileTextIcon size={14} style={{ color: 'var(--accent)' }} />
          <span className="flex-1 truncate text-xs" style={{ color: 'var(--text-secondary)' }}>
            {uploading ? 'Uploading…' : fileName}
          </span>
          {!uploading && (
            <button onClick={() => { setFileContent(null); setFileName(null); }}>
              <XIcon size={13} style={{ color: 'var(--text-muted)' }} />
            </button>
          )}
        </div>
      )}

      {/* Search hint */}
      {showSearchHint && (
        <div
          className="flex items-center gap-1.5 px-3 py-1.5 mb-2 rounded-lg text-xs"
          style={{ background: 'var(--accent-muted)', color: 'var(--accent)' }}
        >
          <SearchIcon size={11} />
          <span>Tip: Use <code className="font-mono">[search: your query]</code> to trigger web search</span>
        </div>
      )}

      {/* Input area */}
      <div
        className="flex items-end gap-2 rounded-xl px-3 py-2.5 border transition-colors focus-within:border-[var(--accent)]"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
      >
        {/* File upload button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading || uploading}
          className="p-1.5 rounded-lg transition-colors hover:bg-[var(--bg-tertiary)] shrink-0"
          style={{ color: 'var(--text-muted)' }}
          title="Attach file (PDF, TXT, MD, JSON)"
        >
          <PaperclipIcon size={16} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.json"
          onChange={onFileChange}
          className="hidden"
        />

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={onTextChange}
          onKeyDown={handleKeyDown}
          placeholder="Message JustDoGood AI... (Shift+Enter for new line)"
          rows={1}
          disabled={isLoading && false}
          className="flex-1 resize-none bg-transparent text-sm leading-relaxed py-1 placeholder:text-[var(--text-muted)]"
          style={{
            color: 'var(--text-primary)',
            maxHeight: '200px',
            minHeight: '24px',
          }}
        />

        {/* Send/Stop button */}
        {isLoading ? (
          <button
            onClick={onStop}
            className="p-1.5 rounded-lg transition-colors shrink-0"
            style={{ color: 'var(--text-muted)' }}
            title="Stop generating"
          >
            <StopCircleIcon size={20} />
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!text.trim()}
            className="p-1.5 rounded-lg transition-all shrink-0 disabled:opacity-30"
            style={{
              background: text.trim() ? 'var(--accent)' : 'transparent',
              color: text.trim() ? '#fff' : 'var(--text-muted)',
            }}
            title="Send message"
          >
            <SendIcon size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
