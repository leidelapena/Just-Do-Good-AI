// components/UsageBanner.tsx
'use client';

interface Props {
  remaining: number;
  limit: number;
}

export default function UsageBanner({ remaining, limit }: Props) {
  const pct = (remaining / limit) * 100;
  const color =
    pct > 50 ? 'var(--accent)' : pct > 20 ? '#f59e0b' : '#ef4444';

  return (
    <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
      <div
        className="w-20 h-1.5 rounded-full overflow-hidden"
        style={{ background: 'var(--bg-tertiary)' }}
      >
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <span style={{ color }}>
        {remaining}/{limit}
      </span>
    </div>
  );
}
