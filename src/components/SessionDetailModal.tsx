import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { X, Trash2 } from 'lucide-react';
import type { TypingSession } from '../types';
import { formatDateTime, formatDuration } from '../utils/stats';

interface SessionDetailModalProps {
  session: TypingSession;
  onClose: () => void;
  onDelete: (id: number) => void;
}

export const SessionDetailModal: React.FC<SessionDetailModalProps> = ({ session, onClose, onDelete }) => {
  const chartData = session.samples.length > 0
    ? session.samples
    : [{ second: Math.round(session.durationSec), wpm: session.wpm, rawWpm: session.rawWpm, accuracy: session.accuracy, errors: 0 }];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col gap-5 overflow-y-auto rounded-3xl border p-6 shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span
                className="rounded-lg px-2.5 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                {session.modeLabel}
              </span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {formatDateTime(session.createdAt)}
              </span>
            </div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              {session.textTitle || `${session.modeLabel} Session`}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border p-2 transition-colors"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            aria-label="Close session details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>WPM</div>
            <div className="text-2xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>{session.wpm.toFixed(1)}</div>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>Raw {session.rawWpm.toFixed(1)}</div>
          </div>
          <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Accuracy</div>
            <div className="text-2xl font-bold tabular-nums" style={{ color: 'var(--emerald)' }}>{session.accuracy.toFixed(1)}%</div>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>{session.incorrectChars} errors</div>
          </div>
          <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Consistency</div>
            <div className="text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>{session.consistency.toFixed(0)}%</div>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>{session.wordCount} words</div>
          </div>
          <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Duration</div>
            <div className="text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>{formatDuration(session.durationSec)}</div>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>{session.totalChars} chars</div>
          </div>
        </div>

        <div className="h-56 w-full rounded-2xl border p-3" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="second" tickFormatter={(v) => `${v}s`} stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis yAxisId="right" orientation="right" domain={[Math.max(0, Math.floor(session.accuracy - 15)), 100]} tickFormatter={(v) => `${v}%`} stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--chart-tooltip-bg)',
                  borderColor: 'var(--chart-tooltip-border)',
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
              />
              <Area yAxisId="left" type="monotone" dataKey="wpm" name="WPM" stroke="var(--accent)" strokeWidth={2} fill="var(--accent-soft)" />
              <Line yAxisId="left" type="monotone" dataKey="rawWpm" name="Raw WPM" stroke="#94a3b8" strokeDasharray="4 4" dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="accuracy" name="Accuracy %" stroke="var(--emerald)" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Characters: <span style={{ color: 'var(--emerald)' }}>{session.correctChars} ok</span> ·{' '}
            <span style={{ color: 'var(--error)' }}>{session.incorrectChars} err</span> ·{' '}
            {session.extraChars} extra · {session.missedChars} missed
          </div>

          <button
            type="button"
            onClick={() => {
              onDelete(session.id);
              onClose();
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-400 transition-colors hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Session
          </button>
        </div>
      </div>
    </div>
  );
};
