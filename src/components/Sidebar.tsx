import React from 'react';
import {
  Keyboard,
  LayoutDashboard,
  BookOpen,
  History,
  Settings,
  Sun,
  Moon,
  Flame,
  Database,
} from 'lucide-react';
import type { NavTab, ThemeMode } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  streak: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  isElectron: boolean;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'practice', label: 'Practice', icon: Keyboard },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pages', label: 'Page Library', icon: BookOpen },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  streak,
  todayMinutes,
  dailyGoalMinutes,
  isElectron,
}) => {
  const goalPct = dailyGoalMinutes > 0 ? Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100)) : 0;

  return (
    <aside
      className="app-sidebar flex h-full w-60 shrink-0 flex-col border-r px-3.5 py-4 transition-colors duration-200 select-none"
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Brand */}
      <div className="mb-6 flex items-center gap-2.5 px-2 pt-1">
        <div
          className="brand-mark flex h-10 w-10 items-center justify-center rounded-2xl"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--bg-surface)' }}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="5" width="20" height="14" rx="3" />
            <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
          </svg>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-base font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              KeyFlow
            </span>
          </div>
          <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            Typing Studio
          </p>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex flex-1 flex-col gap-1" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`app-nav-link flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${isActive ? 'is-active' : ''}`}
              style={{
                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Daily goal card */}
      <div
        className="daily-goal-card mb-3 rounded-2xl border p-3.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Daily Goal
          </span>
          <span className="flex items-center gap-1 text-xs font-semibold tabular-nums" style={{ color: streak > 0 ? 'var(--accent)' : 'var(--text-muted)' }}>
            <Flame className="h-3.5 w-3.5" />
            {streak}d
          </span>
        </div>
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-sm font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {todayMinutes.toFixed(1)}m
          </span>
          <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            / {dailyGoalMinutes}m ({goalPct}%)
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-surface-muted)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${goalPct}%`,
              backgroundColor: goalPct >= 100 ? 'var(--emerald)' : 'var(--accent)',
            }}
          />
        </div>
      </div>

      {/* Bottom controls */}
      <div className="flex items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors duration-150 hover:opacity-90"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        <div
          className="flex items-center gap-1 rounded-xl border px-2.5 py-2 text-[11px] font-medium"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
          title={isElectron ? 'Persisting to local SQLite database' : 'Browser preview storage'}
        >
          <Database className="h-3 w-3" style={{ color: isElectron ? 'var(--emerald)' : 'var(--text-muted)' }} />
          <span>{isElectron ? 'SQLite' : 'Local'}</span>
        </div>
      </div>
    </aside>
  );
};
