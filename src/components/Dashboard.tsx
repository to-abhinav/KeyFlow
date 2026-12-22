import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Line,
  ComposedChart,
} from 'recharts';
import {
  Trophy,
  Activity,
  Target,
  Clock,
  Flame,
  Hash,
  Sparkles,
  Play,
  Database,
  TrendingUp,
} from 'lucide-react';
import type { AppSettings, TypingMode, TypingSession } from '../types';
import {
  aggregateKeyStats,
  buildWeakKeyPracticeSchedule,
  computeStreak,
  formatDateShort,
  formatDateTime,
  formatDuration,
  getWeakestKeys,
} from '../utils/stats';
import { KeyboardHeatmap } from './KeyboardHeatmap';
import { ActivityHeatmap } from './ActivityHeatmap';
import { SessionDetailModal } from './SessionDetailModal';

interface DashboardProps {
  sessions: TypingSession[];
  settings: AppSettings;
  onStartPractice: (mode?: TypingMode) => void;
  onPracticeWeakKeys: (keys: string[]) => void;
  onLoadSampleData: () => Promise<void>;
  onDeleteSession: (id: number) => Promise<void>;
}

type TimeframeFilter = '7d' | '30d' | 'all';
type ModeFilter = 'all' | 'time-60' | 'time-120' | 'page' | 'code' | 'words';

export const Dashboard: React.FC<DashboardProps> = ({
  sessions,
  settings,
  onStartPractice,
  onPracticeWeakKeys,
  onLoadSampleData,
  onDeleteSession,
}) => {
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('all');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [selectedSession, setSelectedSession] = useState<TypingSession | null>(null);
  const [loadingSamples, setLoadingSamples] = useState(false);

  const filteredSessions = useMemo(() => {
    const now = Date.now();
    const cutoff =
      timeframe === '7d'
        ? now - 7 * 86400000
        : timeframe === '30d'
          ? now - 30 * 86400000
          : 0;

    return sessions.filter((s) => {
      if (cutoff > 0 && new Date(s.createdAt).getTime() < cutoff) return false;
      if (modeFilter !== 'all' && s.mode !== modeFilter) return false;
      return true;
    });
  }, [modeFilter, sessions, timeframe]);

  const kpis = useMemo(() => {
    if (filteredSessions.length === 0) {
      return { avgWpm: 0, bestWpm: 0, bestMode: '—', avgAcc: 0, totalSec: 0, avgConsistency: 0 };
    }
    const avgWpm = filteredSessions.reduce((a, s) => a + s.wpm, 0) / filteredSessions.length;
    const avgAcc = filteredSessions.reduce((a, s) => a + s.accuracy, 0) / filteredSessions.length;
    const avgConsistency = filteredSessions.reduce((a, s) => a + s.consistency, 0) / filteredSessions.length;
    const totalSec = filteredSessions.reduce((a, s) => a + s.durationSec, 0);
    let best = filteredSessions[0];
    for (const s of filteredSessions) {
      if (s.wpm > best.wpm) best = s;
    }
    return {
      avgWpm: Math.round(avgWpm * 10) / 10,
      bestWpm: Math.round(best.wpm * 10) / 10,
      bestMode: best.modeLabel,
      avgAcc: Math.round(avgAcc * 10) / 10,
      totalSec,
      avgConsistency: Math.round(avgConsistency * 10) / 10,
    };
  }, [filteredSessions]);

  const streak = useMemo(() => computeStreak(sessions), [sessions]);
  const keyStats = useMemo(() => aggregateKeyStats(filteredSessions), [filteredSessions]);
  const weakKeys = useMemo(() => getWeakestKeys(keyStats, 6), [keyStats]);

  // Chronological series for Typing Speed & Accuracy graphs with rolling average
  const trendData = useMemo(() => {
    const chron = [...filteredSessions].reverse();
    return chron.map((s, idx) => {
      const windowSlice = chron.slice(Math.max(0, idx - 4), idx + 1);
      const rollingWpm =
        Math.round((windowSlice.reduce((a, x) => a + x.wpm, 0) / windowSlice.length) * 10) / 10;
      const rollingAcc =
        Math.round((windowSlice.reduce((a, x) => a + x.accuracy, 0) / windowSlice.length) * 10) / 10;
      return {
        id: s.id,
        index: idx + 1,
        label: `#${idx + 1} · ${formatDateShort(s.createdAt)}`,
        date: formatDateShort(s.createdAt),
        modeLabel: s.modeLabel,
        wpm: s.wpm,
        rawWpm: s.rawWpm,
        rollingWpm,
        accuracy: s.accuracy,
        rollingAcc,
      };
    });
  }, [filteredSessions]);

  // Mode comparison chart
  const modeBreakdown = useMemo(() => {
    const map = new Map<string, { mode: string; count: number; wpmSum: number; accSum: number }>();
    for (const s of sessions) {
      const entry = map.get(s.modeLabel) || { mode: s.modeLabel, count: 0, wpmSum: 0, accSum: 0 };
      entry.count += 1;
      entry.wpmSum += s.wpm;
      entry.accSum += s.accuracy;
      map.set(s.modeLabel, entry);
    }
    return Array.from(map.values())
      .map((m) => ({
        mode: m.mode,
        tests: m.count,
        avgWpm: Math.round((m.wpmSum / m.count) * 10) / 10,
        avgAcc: Math.round((m.accSum / m.count) * 10) / 10,
      }))
      .sort((a, b) => b.tests - a.tests);
  }, [sessions]);

  const handleLoadSamples = async () => {
    setLoadingSamples(true);
    try {
      await onLoadSampleData();
    } finally {
      setLoadingSamples(false);
    }
  };

  if (sessions.length === 0) {
    return (
      <div className="flex h-full items-center justify-center overflow-y-auto p-6">
        <div
          className="flex max-w-lg flex-col items-center rounded-3xl border p-8 text-center"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div
            className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <TrendingUp className="h-7 w-7" />
          </div>
          <h2 className="mb-2 text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Your Analytics Dashboard is Ready
          </h2>
          <p className="mb-6 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Complete a 1-minute test, 2-minute test, or Page Practice session to start plotting your live typing speed graph, accuracy trend, and keyboard heatmap in SQLite.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onStartPractice('time-60')}
              className="flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Play className="h-4 w-4" />
              Start 1 Min Test
            </button>
            <button
              type="button"
              onClick={handleLoadSamples}
              disabled={loadingSamples}
              className="flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Database className="h-4 w-4" />
              {loadingSamples ? 'Loading...' : 'Preview Sample Data'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const accMinDomain = Math.max(
    50,
    Math.min(90, Math.floor((Math.min(...trendData.map((d) => d.accuracy)) || 85) - 3))
  );

  return (
    <div className="dashboard-screen h-full overflow-y-auto px-6 py-5">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-8">
        {/* Header & filters */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Progress Dashboard
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Track your typing speed, accuracy trends, and keystroke consistency
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode filter */}
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as ModeFilter)}
              className="cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="all">All Modes</option>
              <option value="time-60">1 Min Test</option>
              <option value="time-120">2 Min Test</option>
              <option value="page">Page Practice</option>
              <option value="words">Word Drill</option>
              <option value="code">Code Practice</option>
            </select>

            {/* Timeframe pills */}
            <div
              className="flex items-center gap-1 rounded-xl border p-1"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              {([
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: 'all', label: 'All' },
              ] as Array<{ id: TimeframeFilter; label: string }>).map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeframe(tf.id)}
                  className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: timeframe === tf.id ? 'var(--accent-soft)' : 'transparent',
                    color: timeframe === tf.id ? 'var(--accent)' : 'var(--text-muted)',
                  }}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Avg WPM', value: kpis.avgWpm.toFixed(1), sub: `Consistency ${kpis.avgConsistency.toFixed(0)}%`, icon: Activity, color: 'var(--accent)' },
            { label: 'Best WPM', value: kpis.bestWpm.toFixed(1), sub: kpis.bestMode, icon: Trophy, color: 'var(--emerald)' },
            { label: 'Avg Accuracy', value: `${kpis.avgAcc.toFixed(1)}%`, sub: `Target ${settings.targetAccuracy}%`, icon: Target, color: 'var(--emerald)' },
            { label: 'Tests Done', value: String(filteredSessions.length), sub: `${sessions.length} total saved`, icon: Hash, color: 'var(--text-primary)' },
            { label: 'Practice Time', value: formatDuration(kpis.totalSec), sub: 'Active typing', icon: Clock, color: 'var(--text-primary)' },
            { label: 'Streak', value: `${streak.current}d`, sub: `Best ${streak.longest}d`, icon: Flame, color: 'var(--accent)' },
          ].map(({ label, value, sub, icon: Icon, color }) => (
            <div
              key={label}
              className="dashboard-kpi flex flex-col justify-between rounded-2xl border p-4"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  {label}
                </span>
                <Icon className="h-3.5 w-3.5" style={{ color }} />
              </div>
              <div className="text-2xl font-bold tracking-tight tabular-nums" style={{ color }}>
                {value}
              </div>
              <div className="mt-1 truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {sub}
              </div>
            </div>
          ))}
        </div>

        {/* Primary dual graphs: Typing Speed Graph + Accuracy Graph */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Typing Speed Graph */}
          <div
            className="dashboard-panel rounded-2xl border p-5"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Typing Speed Graph (WPM)
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Net WPM, Raw WPM, and 5-session moving average
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                  WPM
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-slate-400" />
                  Avg
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              {trendData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  No sessions match this filter
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashWpmGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} minTickGap={18} />
                    <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--chart-tooltip-bg)',
                        borderColor: 'var(--chart-tooltip-border)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: 'var(--text-primary)',
                      }}
                      labelFormatter={(_l, payload) => payload?.[0]?.payload ? `${payload[0].payload.label} · ${payload[0].payload.modeLabel}` : ''}
                    />
                    <Area
                      type="monotone"
                      dataKey="wpm"
                      name="Net WPM"
                      stroke="var(--accent)"
                      strokeWidth={2.4}
                      fill="url(#dashWpmGrad)"
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="rawWpm"
                      name="Raw WPM"
                      stroke="#64748b"
                      strokeWidth={1.3}
                      strokeDasharray="3 3"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="rollingWpm"
                      name="5-Test Avg"
                      stroke="#94a3b8"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Accuracy Graph */}
          <div
            className="dashboard-panel rounded-2xl border p-5"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Accuracy Graph (%)
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Keystroke accuracy trend with your {settings.targetAccuracy}% target line
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--emerald)' }} />
                  Accuracy
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-0.5 w-3 bg-emerald-500/60" />
                  Goal
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              {trendData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  No sessions match this filter
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashAccGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--emerald)" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="var(--emerald)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} minTickGap={18} />
                    <YAxis domain={[accMinDomain, 100]} tickFormatter={(v) => `${v}%`} stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--chart-tooltip-bg)',
                        borderColor: 'var(--chart-tooltip-border)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: 'var(--text-primary)',
                      }}
                      formatter={(val: number) => [`${val.toFixed(1)}%`]}
                      labelFormatter={(_l, payload) => payload?.[0]?.payload ? `${payload[0].payload.label} · ${payload[0].payload.modeLabel}` : ''}
                    />
                    <ReferenceLine y={settings.targetAccuracy} stroke="var(--emerald)" strokeDasharray="4 4" strokeOpacity={0.7} />
                    <Area
                      type="monotone"
                      dataKey="accuracy"
                      name="Accuracy"
                      stroke="var(--emerald)"
                      strokeWidth={2.4}
                      fill="url(#dashAccGrad)"
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Second row: Keyboard Heatmap + Mode Comparison */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div
            className="dashboard-panel rounded-2xl border p-5 lg:col-span-3"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Keyboard Accuracy Heatmap
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Real per-key accuracy aggregated from your saved sessions
                </p>
              </div>
              {weakKeys.length > 0 && (
                <button
                  type="button"
                  onClick={() => onPracticeWeakKeys(buildWeakKeyPracticeSchedule(weakKeys))}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Drill Weak Keys
                </button>
              )}
            </div>
            <KeyboardHeatmap keyStats={keyStats} />
          </div>

          <div
            className="dashboard-panel rounded-2xl border p-5 lg:col-span-2"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="mb-3">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Avg WPM by Mode
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Compare 1 min, 2 min, page practice, and drills
              </p>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={modeBreakdown} layout="vertical" margin={{ top: 4, right: 16, left: 6, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
                  <XAxis type="number" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="mode" width={92} stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--chart-tooltip-bg)',
                      borderColor: 'var(--chart-tooltip-border)',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="avgWpm" name="Avg WPM" fill="var(--accent)" radius={[0, 8, 8, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Third row: Activity Heatmap + Recent Sessions */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div
            className="dashboard-panel rounded-2xl border p-5 lg:col-span-2"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="mb-3">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Consistency Calendar
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Your daily practice cadence
              </p>
            </div>
            <ActivityHeatmap sessions={sessions} weeks={12} />
          </div>

          <div
            className="dashboard-panel rounded-2xl border p-5 lg:col-span-3"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Recent Sessions
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Click any session to inspect its per-second curve
                </p>
              </div>
            </div>

            <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {filteredSessions.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSession(s)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-slate-500/10"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        {s.modeLabel}
                      </span>
                      <span className="truncate text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                        {s.textTitle || formatDateTime(s.createdAt)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-xs tabular-nums">
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {s.wpm.toFixed(1)} WPM
                    </span>
                    <span className="font-semibold" style={{ color: 'var(--emerald)' }}>
                      {s.accuracy.toFixed(1)}%
                    </span>
                    <span className="hidden w-12 text-right sm:inline" style={{ color: 'var(--text-muted)' }}>
                      {formatDuration(s.durationSec)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {selectedSession && (
        <SessionDetailModal
          session={selectedSession}
          onClose={() => setSelectedSession(null)}
          onDelete={onDeleteSession}
        />
      )}
    </div>
  );
};
