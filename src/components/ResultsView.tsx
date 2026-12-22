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
import {
  RotateCcw,
  ArrowRight,
  Trophy,
  BarChart3,
  Target,
  Clock,
  Activity,
  Sparkles,
} from 'lucide-react';
import type { TypingSession } from '../types';
import { buildWeakKeyPracticeSchedule, formatDuration, getWeakestKeys } from '../utils/stats';

interface ResultsViewProps {
  session: TypingSession;
  isPersonalBest: boolean;
  onRestartSame: () => void;
  onNextTest: () => void;
  onPracticeWeakKeys: (keys: string[]) => void;
  onOpenDashboard: () => void;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  session,
  isPersonalBest,
  onRestartSame,
  onNextTest,
  onPracticeWeakKeys,
  onOpenDashboard,
}) => {
  const weakKeys = getWeakestKeys(session.keyStats, 5);
  const chartData = session.samples.length > 0
    ? session.samples
    : [{ second: Math.round(session.durationSec), wpm: session.wpm, rawWpm: session.rawWpm, accuracy: session.accuracy, errors: 0 }];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-4">
      {/* Header summary */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2.5">
            <span
              className="rounded-lg px-2.5 py-1 text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              {session.modeLabel}
            </span>
            {session.textTitle && (
              <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {session.textTitle}
              </span>
            )}
            {isPersonalBest && (
              <span
                className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold"
                style={{ backgroundColor: 'rgba(16, 185, 129, 0.14)', color: 'var(--emerald)' }}
              >
                <Trophy className="h-3.5 w-3.5" />
                Personal Best
              </span>
            )}
          </div>
          <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Session Complete
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRestartSame}
            className="flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors duration-150"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Repeat
          </button>
          <button
            type="button"
            onClick={onOpenDashboard}
            className="flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors duration-150"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <BarChart3 className="h-4 w-4" />
            Dashboard
          </button>
          <button
            type="button"
            onClick={onNextTest}
            className="flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-slate-950 transition-opacity duration-150 hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Next Test
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Big KPI strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            <Activity className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            Net WPM
          </div>
          <div className="text-4xl font-bold tracking-tight tabular-nums" style={{ color: 'var(--accent)' }}>
            {session.wpm.toFixed(1)}
          </div>
          <div className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Raw: {session.rawWpm.toFixed(1)} WPM
          </div>
        </div>

        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            <Target className="h-3.5 w-3.5" style={{ color: 'var(--emerald)' }} />
            Accuracy
          </div>
          <div className="text-4xl font-bold tracking-tight tabular-nums" style={{ color: 'var(--emerald)' }}>
            {session.accuracy.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {session.incorrectChars} incorrect · {session.extraChars} extra
          </div>
        </div>

        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--text-secondary)' }} />
            Consistency
          </div>
          <div className="text-4xl font-bold tracking-tight tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {session.consistency.toFixed(0)}%
          </div>
          <div className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {session.wordCount} words typed
          </div>
        </div>

        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            <Clock className="h-3.5 w-3.5" style={{ color: 'var(--text-secondary)' }} />
            Time
          </div>
          <div className="text-4xl font-bold tracking-tight tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {formatDuration(session.durationSec)}
          </div>
          <div className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {session.correctChars}/{session.incorrectChars}/{session.extraChars}/{session.missedChars} chars
          </div>
        </div>
      </div>

      {/* Session graph */}
      <div
        className="rounded-2xl border p-5"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Speed &amp; Accuracy Timeline
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Per-second WPM, Raw WPM, and live accuracy across this run
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
              WPM
            </span>
            <span className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <span className="inline-block h-2 w-2 rounded-full bg-slate-400" />
              Raw
            </span>
            <span className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--emerald)' }} />
              Accuracy %
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="resWpmFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis
                dataKey="second"
                tickFormatter={(v) => `${v}s`}
                stroke="var(--text-muted)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                yAxisId="left"
                stroke="var(--text-muted)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[Math.max(0, Math.min(80, Math.floor(session.accuracy - 12))), 100]}
                tickFormatter={(v) => `${v}%`}
                stroke="var(--text-muted)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--chart-tooltip-bg)',
                  borderColor: 'var(--chart-tooltip-border)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                }}
                labelFormatter={(label) => `Second ${label}s`}
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="wpm"
                name="WPM"
                stroke="var(--accent)"
                strokeWidth={2.4}
                fill="url(#resWpmFill)"
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="rawWpm"
                name="Raw WPM"
                stroke="#94a3b8"
                strokeWidth={1.6}
                strokeDasharray="4 4"
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="accuracy"
                name="Accuracy %"
                stroke="var(--emerald)"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weak keys insight */}
      {weakKeys.length > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <div className="mb-1 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Keys to Drill Next
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {weakKeys.map((wk) => (
                <div
                  key={wk.key}
                  className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium"
                  style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <kbd className="font-typing-mono text-sm font-bold uppercase" style={{ color: 'var(--error)' }}>
                    {wk.key}
                  </kbd>
                  <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {wk.accuracy.toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onPracticeWeakKeys(buildWeakKeyPracticeSchedule(weakKeys))}
            className="cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors duration-150"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'transparent',
              color: 'var(--accent)',
            }}
          >
            Drill These Keys
          </button>
        </div>
      )}

      <div className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        Press <kbd className="rounded border px-1.5 py-0.5 font-mono text-[11px]" style={{ borderColor: 'var(--border-strong)' }}>Enter</kbd> or{' '}
        <kbd className="rounded border px-1.5 py-0.5 font-mono text-[11px]" style={{ borderColor: 'var(--border-strong)' }}>Esc</kbd> anytime to restart quickly
      </div>
    </div>
  );
};
