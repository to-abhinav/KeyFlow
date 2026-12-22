import React, { useEffect, useState } from 'react';
import { Database, FolderOpen, Trash2, Volume2, Sparkles } from 'lucide-react';
import type { AccentColor, AppSettings, CaretStyle, DbInfo, FontFamilyOption } from '../types';
import { storage } from '../utils/storage';
import { playKeyClick } from '../utils/sound';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  sessionCount: number;
  onClearSessions: () => Promise<void>;
  onLoadSampleData: () => Promise<void>;
}

const ACCENTS: Array<{ id: AccentColor; label: string; swatch: string }> = [
  { id: 'amber', label: 'Amber', swatch: '#c56d3c' },
  { id: 'cyan', label: 'Cyan', swatch: '#22d3ee' },
  { id: 'emerald', label: 'Emerald', swatch: '#34d399' },
  { id: 'violet', label: 'Violet', swatch: '#a78bfa' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  sessionCount,
  onClearSessions,
  onLoadSampleData,
}) => {
  const [dbInfo, setDbInfo] = useState<DbInfo | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    storage.getDbInfo().then(setDbInfo);
  }, []);

  return (
    <div className="page-screen h-full overflow-y-auto px-6 py-5">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 pb-10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Settings
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Customize your typing feel, theme, goals, and SQLite storage
          </p>
        </div>

        {/* Appearance */}
        <section
          className="flex flex-col gap-4 rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Appearance
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Theme</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Warm charcoal or soft paper, with four accent palettes</div>
            </div>
            <div className="flex gap-1.5 rounded-xl border p-1" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
              {(['dark', 'light'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t })}
                  className="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors"
                  style={{
                    backgroundColor: settings.theme === t ? 'var(--accent-soft)' : 'transparent',
                    color: settings.theme === t ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Accent Color</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Applied to caret, active states, and WPM graph</div>
            </div>
            <div className="flex items-center gap-2">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onUpdateSettings({ accent: a.id })}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: settings.accent === a.id ? a.swatch : 'var(--border-subtle)',
                    backgroundColor: settings.accent === a.id ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: a.swatch }} />
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Typing Font</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Font family used inside the practice viewport</div>
            </div>
            <div className="flex gap-1.5 rounded-xl border p-1" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
              {([
                { id: 'mono', label: 'JetBrains Mono' },
                { id: 'sans', label: 'Sans' },
                { id: 'serif', label: 'Serif' },
              ] as Array<{ id: FontFamilyOption; label: string }>).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onUpdateSettings({ fontFamily: f.id })}
                  className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: settings.fontFamily === f.id ? 'var(--accent-soft)' : 'transparent',
                    color: settings.fontFamily === f.id ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                Font Size <span className="tabular-nums text-xs" style={{ color: 'var(--accent)' }}>{settings.fontSize}px</span>
              </div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Adjust readability for long page practice sessions</div>
            </div>
            <input
              type="range"
              min={18}
              max={34}
              value={settings.fontSize}
              onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
              className="w-44 cursor-pointer accent-amber-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Caret Style</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Visual cursor indicator inside the active word</div>
            </div>
            <div className="flex gap-1.5 rounded-xl border p-1" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
              {(['bar', 'block', 'underline'] as CaretStyle[]).map((cs) => (
                <button
                  key={cs}
                  type="button"
                  onClick={() => onUpdateSettings({ caretStyle: cs })}
                  className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors"
                  style={{
                    backgroundColor: settings.caretStyle === cs ? 'var(--accent-soft)' : 'transparent',
                    color: settings.caretStyle === cs ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {cs}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Typing & Sound */}
        <section
          className="flex flex-col gap-4 rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Typing Behavior &amp; Goals
          </h2>

          {[
            {
              key: 'soundEnabled' as const,
              title: 'Synthesized Key Click Sound',
              desc: 'Play a subtle mechanical click per keystroke and low tick on errors',
            },
            {
              key: 'stopOnError' as const,
              title: 'Stop on Error',
              desc: 'Block cursor progression until the correct key is pressed',
            },
            {
              key: 'strictBackspace' as const,
              title: 'Strict Backspace',
              desc: 'Disallow backspacing into previously completed words',
            },
            {
              key: 'showLiveWpm' as const,
              title: 'Show Live WPM',
              desc: 'Display real-time WPM counter while typing',
            },
            {
              key: 'showLiveAccuracy' as const,
              title: 'Show Live Accuracy',
              desc: 'Display real-time accuracy percentage while typing',
            },
          ].map((item) => {
            const enabled = settings[item.key];
            return (
              <div key={item.key} className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{item.title}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => {
                    onUpdateSettings({ [item.key]: !enabled });
                    if (item.key === 'soundEnabled' && !enabled) playKeyClick(settings.soundVolume);
                  }}
                  className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
                  style={{ backgroundColor: enabled ? 'var(--accent)' : 'var(--bg-surface-muted)' }}
                >
                  <span
                    className={`block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform duration-150 ${
                      enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            );
          })}

          {settings.soundEnabled && (
            <div className="flex items-center justify-between gap-4 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                <Volume2 className="h-3.5 w-3.5" />
                Click Volume ({Math.round(settings.soundVolume * 100)}%)
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={settings.soundVolume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  onUpdateSettings({ soundVolume: v });
                  playKeyClick(v);
                }}
                className="w-40 cursor-pointer accent-amber-500"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 border-t pt-3 sm:grid-cols-2" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Daily Goal</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Minutes per day</div>
              </div>
              <input
                type="number"
                min={1}
                max={180}
                value={settings.dailyGoalMinutes}
                onChange={(e) => onUpdateSettings({ dailyGoalMinutes: Math.max(1, Number(e.target.value) || 10) })}
                className="w-20 rounded-xl border px-3 py-1.5 text-center text-sm font-semibold tabular-nums outline-none"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Target Accuracy</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Dashboard goal line (%)</div>
              </div>
              <input
                type="number"
                min={80}
                max={100}
                value={settings.targetAccuracy}
                onChange={(e) => onUpdateSettings({ targetAccuracy: Math.min(100, Math.max(80, Number(e.target.value) || 98)) })}
                className="w-20 rounded-xl border px-3 py-1.5 text-center text-sm font-semibold tabular-nums outline-none"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              />
            </div>
          </div>
        </section>

        {/* SQLite Database */}
        <section
          className="flex flex-col gap-4 rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4" style={{ color: 'var(--emerald)' }} />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Local SQLite Storage
            </h2>
          </div>

          <div className="rounded-xl border p-3.5 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
            <div className="mb-1 flex items-center justify-between">
              <span style={{ color: 'var(--text-muted)' }}>Engine</span>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{dbInfo?.engine || 'Loading...'}</span>
            </div>
            <div className="mb-1 flex items-center justify-between gap-4">
              <span style={{ color: 'var(--text-muted)' }}>Saved sessions</span>
              <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>{sessionCount}</span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="shrink-0" style={{ color: 'var(--text-muted)' }}>File path</span>
              <span className="truncate font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {dbInfo?.path || '—'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {storage.isElectron() && (
                <button
                  type="button"
                  onClick={() => storage.showDbInFolder()}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Open Folder
                </button>
              )}
              <button
                type="button"
                onClick={onLoadSampleData}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load Sample History
              </button>
            </div>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-400 transition-colors hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="cursor-pointer rounded-xl border px-3 py-1.5 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onClearSessions();
                    setConfirmClear(false);
                  }}
                  className="cursor-pointer rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Confirm Delete All
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
