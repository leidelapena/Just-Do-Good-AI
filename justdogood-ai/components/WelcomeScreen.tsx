// components/WelcomeScreen.tsx
'use client';

import { ZapIcon, CodeIcon, SearchIcon, FileTextIcon, BrainIcon } from 'lucide-react';

const SUGGESTED_PROMPTS = [
  {
    icon: <CodeIcon size={16} />,
    label: 'Write code',
    prompt: 'Write a Python function to parse a CSV file and return a list of dictionaries',
  },
  {
    icon: <SearchIcon size={16} />,
    label: 'Web search',
    prompt: '[search: latest AI news today]',
  },
  {
    icon: <BrainIcon size={16} />,
    label: 'Analyze text',
    prompt: 'Summarize the key themes in the attached document',
  },
  {
    icon: <FileTextIcon size={16} />,
    label: 'Draft content',
    prompt: 'Write a professional email declining a job offer while keeping the door open',
  },
];

interface Props {
  onPrompt: (text: string) => void;
}

export default function WelcomeScreen({ onPrompt }: Props) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-4 py-12 animate-fade-in">
      {/* Logo */}
      <div className="flex items-center gap-3 mb-8">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{ background: 'var(--accent)' }}
        >
          <ZapIcon size={24} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            JustDoGood AI
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Smart multi-model AI assistant
          </p>
        </div>
      </div>

      {/* Model routing info */}
      <div
        className="flex flex-wrap justify-center gap-3 mb-10 text-xs"
        style={{ color: 'var(--text-muted)' }}
      >
        {[
          { label: 'Coding → GPT-4o', color: '#3b82f6' },
          { label: 'Long context → Claude', color: '#f97316' },
          { label: 'Free queries → Llama 3.1', color: '#a855f7' },
        ].map(({ label, color }) => (
          <span
            key={label}
            className="px-3 py-1.5 rounded-full text-xs font-medium border"
            style={{ borderColor: 'var(--border)', color }}
          >
            {label}
          </span>
        ))}
      </div>

      {/* Suggested prompts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl">
        {SUGGESTED_PROMPTS.map(({ icon, label, prompt }) => (
          <button
            key={label}
            onClick={() => onPrompt(prompt)}
            className="flex items-start gap-3 p-4 rounded-xl text-left border transition-all hover:border-[var(--accent)] group"
            style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
          >
            <span
              className="mt-0.5 shrink-0 transition-colors group-hover:text-[var(--accent)]"
              style={{ color: 'var(--text-muted)' }}
            >
              {icon}
            </span>
            <div>
              <div className="text-sm font-medium mb-0.5" style={{ color: 'var(--text-primary)' }}>
                {label}
              </div>
              <div className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {prompt.length > 60 ? prompt.slice(0, 60) + '…' : prompt}
              </div>
            </div>
          </button>
        ))}
      </div>

      <p className="mt-8 text-xs text-center max-w-sm" style={{ color: 'var(--text-muted)' }}>
        20 free messages/day · Attach PDFs & files · Web search with{' '}
        <code className="font-mono">[search: query]</code>
      </p>
    </div>
  );
}
