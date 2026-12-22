import React from 'react';
import type { KeyStatsMap } from '../types';

interface KeyboardHeatmapProps {
  keyStats: KeyStatsMap;
}

const ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

function getKeyColor(accuracy: number | null, attempts: number): { bg: string; text: string; border: string } {
  if (attempts === 0 || accuracy === null) {
    return {
      bg: 'var(--bg-canvas)',
      text: 'var(--text-muted)',
      border: 'var(--border-subtle)',
    };
  }
  if (accuracy >= 97) {
    return {
      bg: 'rgba(16, 185, 129, 0.16)',
      text: 'var(--emerald)',
      border: 'rgba(16, 185, 129, 0.35)',
    };
  }
  if (accuracy >= 92) {
    return {
      bg: 'rgba(245, 158, 11, 0.15)',
      text: 'var(--accent)',
      border: 'rgba(245, 158, 11, 0.35)',
    };
  }
  return {
    bg: 'rgba(244, 63, 94, 0.18)',
    text: 'var(--error)',
    border: 'rgba(244, 63, 94, 0.42)',
  };
}

export const KeyboardHeatmap: React.FC<KeyboardHeatmapProps> = ({ keyStats }) => {
  return (
    <div className="flex flex-col items-center gap-2 py-2">
      {ROWS.map((row, rIdx) => (
        <div
          key={rIdx}
          className="flex items-center justify-center gap-1.5"
          style={{ marginLeft: rIdx === 1 ? '14px' : rIdx === 2 ? '32px' : '0px' }}
        >
          {row.map((key) => {
            const stat = keyStats[key];
            const attempts = stat ? stat.hits + stat.misses : 0;
            const accuracy = attempts > 0 ? Math.round((stat.hits / attempts) * 1000) / 10 : null;
            const colors = getKeyColor(accuracy, attempts);

            return (
              <div
                key={key}
                title={attempts > 0 ? `${key.toUpperCase()}: ${accuracy}% (${stat.hits} hits / ${stat.misses} misses)` : `${key.toUpperCase()}: no data yet`}
                className="flex h-10 w-9 flex-col items-center justify-center rounded-lg border transition-colors sm:h-11 sm:w-10"
                style={{
                  backgroundColor: colors.bg,
                  color: colors.text,
                  borderColor: colors.border,
                }}
              >
                <span className="font-typing-mono text-xs font-bold uppercase leading-none">
                  {key}
                </span>
                <span className="mt-1 text-[9px] font-medium tabular-nums opacity-85 leading-none">
                  {accuracy !== null ? `${Math.round(accuracy)}%` : '·'}
                </span>
              </div>
            );
          })}
        </div>
      ))}

      <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[11px]" style={{ color: 'var(--text-muted)' }}>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'rgba(16, 185, 129, 0.35)' }} />
          97%+ sharp
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'rgba(245, 158, 11, 0.35)' }} />
          92–96% steady
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'rgba(244, 63, 94, 0.42)' }} />
          &lt;92% needs drill
        </span>
      </div>
    </div>
  );
};
