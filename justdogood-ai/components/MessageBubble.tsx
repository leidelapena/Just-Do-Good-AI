// components/MessageBubble.tsx
'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { CopyIcon, CheckIcon, ZapIcon, UserIcon } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Message } from './types';

interface Props {
  message: Message;
}

export default function MessageBubble({ message }: Props) {
  const [copied, setCopied] = useState(false);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
    const obs = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  function copyMessage() {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end mb-4 message-enter">
        <div className="flex items-end gap-2 max-w-[80%]">
          <div
            className="px-4 py-3 rounded-2xl rounded-br-sm text-sm leading-relaxed whitespace-pre-wrap"
            style={{ background: 'var(--user-bubble)', color: 'var(--user-text)' }}
          >
            {message.content}
          </div>
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
            style={{ background: 'var(--bg-tertiary)' }}
          >
            <UserIcon size={14} style={{ color: 'var(--text-secondary)' }} />
          </div>
        </div>
      </div>
    );
  }

  // Assistant message
  return (
    <div className="flex items-start gap-3 mb-4 message-enter group">
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-1"
        style={{ background: 'var(--accent)', flexShrink: 0 }}
      >
        <ZapIcon size={13} className="text-white" />
      </div>

      <div className="flex-1 min-w-0">
        {message.isStreaming && !message.content ? (
          <div className="flex items-center gap-1 py-2">
            <div className="w-2 h-2 rounded-full dot-1" style={{ background: 'var(--accent)' }} />
            <div className="w-2 h-2 rounded-full dot-2" style={{ background: 'var(--accent)' }} />
            <div className="w-2 h-2 rounded-full dot-3" style={{ background: 'var(--accent)' }} />
          </div>
        ) : (
          <div className={`prose text-sm ${message.isStreaming ? 'typing-cursor' : ''}`}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                code({ node, inline, className, children, ...props }: any) {
                  const match = /language-(\w+)/.exec(className || '');
                  const lang = match?.[1] ?? '';
                  const codeStr = String(children).replace(/\n$/, '');

                  if (!inline && lang) {
                    return (
                      <div className="relative my-3 rounded-lg overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
                        <div className="flex items-center justify-between px-3 py-1.5 text-xs" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>
                          <span>{lang}</span>
                          <button
                            onClick={() => { navigator.clipboard.writeText(codeStr); }}
                            className="hover:text-[var(--text-primary)] transition-colors"
                          >
                            <CopyIcon size={12} />
                          </button>
                        </div>
                        <SyntaxHighlighter
                          style={isDark ? oneDark : oneLight}
                          language={lang}
                          PreTag="div"
                          customStyle={{
                            margin: 0,
                            borderRadius: 0,
                            fontSize: '0.8rem',
                            background: 'var(--bg-secondary)',
                          }}
                          {...props}
                        >
                          {codeStr}
                        </SyntaxHighlighter>
                      </div>
                    );
                  }
                  return (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        {/* Actions */}
        {!message.isStreaming && message.content && (
          <div className="flex items-center gap-2 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={copyMessage}
              className="flex items-center gap-1 text-xs px-2 py-1 rounded-md transition-colors"
              style={{ color: 'var(--text-muted)', background: 'transparent' }}
            >
              {copied ? <CheckIcon size={11} /> : <CopyIcon size={11} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            {message.model && (
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {message.model}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
