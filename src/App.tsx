import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  NavTab,
  NewTypingSession,
  PracticePage,
  TypingMode,
  TypingSession,
} from './types';
import { BUILT_IN_PAGES } from './data/pages';
import {
  aggregateKeyStats,
  buildWeakKeyPracticeSchedule,
  computeStreak,
  computeTodayMinutes,
  generateSampleSessions,
  getWeakestKeys,
} from './utils/stats';
import { DEFAULT_SETTINGS, storage } from './utils/storage';
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { TypingArena } from './components/TypingArena';
import { Dashboard } from './components/Dashboard';
import { PagesLibrary } from './components/PagesLibrary';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('practice');
  const [practiceMode, setPracticeMode] = useState<TypingMode>('time-60');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [sessions, setSessions] = useState<TypingSession[]>([]);
  const [customPages, setCustomPages] = useState<PracticePage[]>([]);
  const [selectedPage, setSelectedPage] = useState<PracticePage | null>(BUILT_IN_PAGES[0]);
  const [practiceDrillKeys, setPracticeDrillKeys] = useState<string[]>([]);
  const [booted, setBooted] = useState(false);

  const allPages = useMemo(() => [...customPages, ...BUILT_IN_PAGES], [customPages]);

  const streak = useMemo(() => computeStreak(sessions), [sessions]);
  const todayMinutes = useMemo(() => computeTodayMinutes(sessions), [sessions]);
  const weakKeysList = useMemo(() => {
    const agg = aggregateKeyStats(sessions);
    return buildWeakKeyPracticeSchedule(getWeakestKeys(agg, 6));
  }, [sessions]);

  // Apply theme & accent attributes on root <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.setAttribute('data-accent', settings.accent);
    storage.setTitleBarTheme(settings.theme).catch(() => {});
  }, [settings.accent, settings.theme]);

  // Initial load from SQLite / IPC
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [savedSettings, savedSessions, savedPages] = await Promise.all([
        storage.getSettings(),
        storage.listSessions({ limit: 500 }),
        storage.listCustomPages(),
      ]);
      if (cancelled) return;

      const fontMigrationKey = 'keyflow_jetbrains_font_migration_v1';
      let hasMigratedFont = false;
      try {
        hasMigratedFont = localStorage.getItem(fontMigrationKey) === 'done';
      } catch {
        hasMigratedFont = true;
      }

      const settings = hasMigratedFont
        ? savedSettings
        : { ...savedSettings, fontFamily: 'mono' as const };
      if (!hasMigratedFont) {
        await storage.saveSettings({ fontFamily: 'mono' });
        try {
          localStorage.setItem(fontMigrationKey, 'done');
        } catch {
          // The new default still applies for this session if storage is unavailable.
        }
      }
      setSettings(settings);
      setSessions(savedSessions);
      setCustomPages(savedPages);
      setBooted(true);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdateSettings = useCallback(async (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    const saved = await storage.saveSettings(partial);
    setSettings(saved);
  }, []);

  const handleCompleteSession = useCallback(
    async (payload: NewTypingSession) => {
      const prevBest = sessions
        .filter((s) => s.mode === payload.mode)
        .reduce((max, s) => Math.max(max, s.wpm), 0);
      const saved = await storage.saveSession(payload);
      setSessions((prev) => [saved, ...prev]);
      return { saved, isPersonalBest: saved.wpm > prevBest && saved.wpm > 0 };
    },
    [sessions]
  );

  const handleDeleteSession = useCallback(async (id: number) => {
    await storage.deleteSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleClearSessions = useCallback(async () => {
    await storage.clearSessions();
    setSessions([]);
  }, []);

  const handleLoadSampleData = useCallback(async () => {
    const samples = generateSampleSessions();
    const created: TypingSession[] = [];
    for (const sample of samples) {
      const s = await storage.saveSession(sample);
      created.push(s);
    }
    const refreshed = await storage.listSessions({ limit: 500 });
    setSessions(refreshed);
    void created;
  }, []);

  const handleSaveCustomPage = useCallback(async (page: Partial<PracticePage> & { title: string; content: string }) => {
    const saved = await storage.saveCustomPage(page);
    setCustomPages((prev) => {
      const without = prev.filter((p) => p.dbId !== saved.dbId);
      return [saved, ...without];
    });
    setSelectedPage(saved);
  }, []);

  const handleDeleteCustomPage = useCallback(async (dbId: number) => {
    await storage.deleteCustomPage(dbId);
    setCustomPages((prev) => prev.filter((p) => p.dbId !== dbId));
  }, []);

  const handleStartPage = useCallback((page: PracticePage) => {
    setSelectedPage(page);
    setPracticeMode('page');
    setPracticeDrillKeys([]);
    setActiveTab('practice');
  }, []);

  const handleStartPractice = useCallback((mode: TypingMode = 'time-60', drillKeys: string[] = []) => {
    setPracticeMode(mode);
    setPracticeDrillKeys(drillKeys);
    setActiveTab('practice');
  }, []);

  if (!booted) {
    return (
      <div
        className="flex h-full w-full items-center justify-center"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-muted)' }}
      >
        <div className="flex items-center gap-3 text-sm font-medium">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
          Loading KeyFlow...
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell flex h-full w-full flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      <TitleBar />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {!(activeTab === 'practice' && settings.focusMode) && (
          <Sidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            theme={settings.theme}
            onToggleTheme={() => handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            streak={streak.current}
            todayMinutes={todayMinutes}
            dailyGoalMinutes={settings.dailyGoalMinutes}
            isElectron={storage.isElectron()}
          />
        )}

        <main className="min-w-0 flex-1 overflow-hidden">
          {activeTab === 'practice' && (
            <TypingArena
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              pages={allPages}
              selectedPage={selectedPage}
              onSelectPage={setSelectedPage}
              initialMode={practiceMode}
              initialDrillKeys={practiceDrillKeys}
              weakKeysList={weakKeysList}
              onCompleteSession={handleCompleteSession}
              onOpenDashboard={() => setActiveTab('dashboard')}
              onOpenPages={() => setActiveTab('pages')}
            />
          )}

          {activeTab === 'dashboard' && (
            <Dashboard
              sessions={sessions}
              settings={settings}
              onStartPractice={handleStartPractice}
              onPracticeWeakKeys={(keys) => handleStartPractice('weak-keys', keys)}
              onLoadSampleData={handleLoadSampleData}
              onDeleteSession={handleDeleteSession}
            />
          )}

          {activeTab === 'pages' && (
            <PagesLibrary
              pages={allPages}
              sessions={sessions}
              onStartPage={handleStartPage}
              onSaveCustomPage={handleSaveCustomPage}
              onDeleteCustomPage={handleDeleteCustomPage}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView sessions={sessions} onDeleteSession={handleDeleteSession} />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              sessionCount={sessions.length}
              onClearSessions={handleClearSessions}
              onLoadSampleData={handleLoadSampleData}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
