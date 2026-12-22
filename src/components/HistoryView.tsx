import React, { useMemo, useState } from 'react';
import { Download, Search, Trash2, Eye } from 'lucide-react';
import type { TypingSession } from '../types';
import { formatDateTime, formatDuration } from '../utils/stats';
import { SessionDetailModal } from './SessionDetailModal';

interface HistoryViewProps {
  sessions: TypingSession[];
  onDeleteSession: (id: number) => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ sessions, onDeleteSession }) => {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [selectedSession, setSelectedSession] = useState<TypingSession | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (modeFilter !== 'all' && s.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        s.modeLabel.toLowerCase().includes(q) ||
        (s.textTitle && s.textTitle.toLowerCase().includes(q)) ||
        formatDateTime(s.createdAt).toLowerCase().includes(q)
      );
    });
  }, [modeFilter, search, sessions]);

  const exportCsv = () => {
    const headers = [
      'id',
      'created_at',
      'mode',
      'mode_label',
      'title',
      'duration_sec',
      'wpm',
      'raw_wpm',
      'accuracy',
      'consistency',
      'word_count',
      'correct_chars',
      'incorrect_chars',
      'extra_chars',
      'missed_chars',
    ];
    const rows = filtered.map((s) =>
      [
        s.id,
        s.createdAt,
        s.mode,
        `"${s.modeLabel}"`,
        `"${(s.textTitle || '').replace(/"/g, '""')}"`,
        s.durationSec,
        s.wpm,
        s.rawWpm,
        s.accuracy,
        s.consistency,
        s.wordCount,
        s.correctChars,
        s.incorrectChars,
        s.extraChars,
        s.missedChars,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `keyflow-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-screen h-full overflow-y-auto px-6 py-5">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Session History
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {sessions.length} session{sessions.length === 1 ? '' : 's'} stored locally in SQLite
            </p>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-40"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        {/* Search & filter bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border px-3 py-2"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <Search className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by mode, page title, or date..."
              className="w-full bg-transparent text-sm outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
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
            <option value="weak-keys">Weak Keys</option>
          </select>
        </div>

        {/* Table */}
        <div
          className="page-panel history-table-panel overflow-hidden rounded-2xl border"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b text-[11px] font-semibold uppercase tracking-wider"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                >
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Passage / Details</th>
                  <th className="px-4 py-3 text-right">WPM</th>
                  <th className="px-4 py-3 text-right">Raw</th>
                  <th className="px-4 py-3 text-right">Accuracy</th>
                  <th className="px-4 py-3 text-right">Duration</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                      No sessions found yet. Complete a practice test to log your progress.
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedSession(s)}
                      className="cursor-pointer transition-colors hover:bg-slate-500/8"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                        {formatDateTime(s.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                        >
                          {s.modeLabel}
                        </span>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                        {s.textTitle || 'Random words'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                        {s.wpm.toFixed(1)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                        {s.rawWpm.toFixed(1)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums" style={{ color: 'var(--emerald)' }}>
                        {s.accuracy.toFixed(1)}%
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {formatDuration(s.durationSec)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedSession(s)}
                            className="cursor-pointer rounded-lg p-1.5 transition-colors hover:bg-slate-500/15"
                            style={{ color: 'var(--text-secondary)' }}
                            title="Inspect graph"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSession(s.id)}
                            className="cursor-pointer rounded-lg p-1.5 text-rose-400 transition-colors hover:bg-rose-500/15"
                            title="Delete session"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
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
