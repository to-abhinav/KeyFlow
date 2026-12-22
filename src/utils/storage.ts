import type { AppSettings, DbInfo, NewTypingSession, PracticePage, TypingSession } from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  accent: 'amber',
  fontFamily: 'mono',
  fontSize: 24,
  caretStyle: 'bar',
  smoothCaret: true,
  soundEnabled: false,
  soundVolume: 0.35,
  strictBackspace: false,
  stopOnError: false,
  focusMode: false,
  dailyGoalMinutes: 10,
  targetAccuracy: 98,
  showLiveWpm: true,
  showLiveAccuracy: true,
  includePunctuation: false,
  includeNumbers: false,
};

const LS_SESSIONS = 'keyflow_sessions_v1';
const LS_PAGES = 'keyflow_pages_v1';
const LS_SETTINGS = 'keyflow_settings_v1';

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota issues
  }
}

export const storage = {
  isElectron(): boolean {
    return Boolean(window.keyflowAPI?.isElectron);
  },

  async getDbInfo(): Promise<DbInfo> {
    if (window.keyflowAPI) return window.keyflowAPI.getDbInfo();
    return {
      engine: 'Browser localStorage (fallback)',
      path: 'Run via Electron desktop app for SQLite .db persistence',
    };
  },

  async showDbInFolder(): Promise<void> {
    if (window.keyflowAPI) await window.keyflowAPI.showDbInFolder();
  },

  async listSessions(filter?: { mode?: string; limit?: number }): Promise<TypingSession[]> {
    if (window.keyflowAPI) return window.keyflowAPI.listSessions(filter);
    const list = readLS<TypingSession[]>(LS_SESSIONS, []);
    const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const filtered = filter?.mode && filter.mode !== 'all' ? sorted.filter((s) => s.mode === filter.mode) : sorted;
    return filter?.limit ? filtered.slice(0, filter.limit) : filtered;
  },

  async saveSession(session: NewTypingSession): Promise<TypingSession> {
    if (window.keyflowAPI) return window.keyflowAPI.saveSession(session);
    const list = readLS<TypingSession[]>(LS_SESSIONS, []);
    const nextId = list.reduce((max, s) => Math.max(max, s.id), 0) + 1;
    const saved: TypingSession = {
      ...session,
      id: nextId,
      createdAt: session.createdAt || new Date().toISOString(),
    };
    list.unshift(saved);
    writeLS(LS_SESSIONS, list);
    return saved;
  },

  async deleteSession(id: number): Promise<void> {
    if (window.keyflowAPI) {
      await window.keyflowAPI.deleteSession(id);
      return;
    }
    const list = readLS<TypingSession[]>(LS_SESSIONS, []).filter((s) => s.id !== id);
    writeLS(LS_SESSIONS, list);
  },

  async clearSessions(): Promise<void> {
    if (window.keyflowAPI) {
      await window.keyflowAPI.clearSessions();
      return;
    }
    writeLS(LS_SESSIONS, []);
  },

  async listCustomPages(): Promise<PracticePage[]> {
    if (window.keyflowAPI) return window.keyflowAPI.listCustomPages();
    return readLS<PracticePage[]>(LS_PAGES, []);
  },

  async saveCustomPage(page: Partial<PracticePage> & { title: string; content: string }): Promise<PracticePage> {
    if (window.keyflowAPI) return window.keyflowAPI.saveCustomPage(page);
    const list = readLS<PracticePage[]>(LS_PAGES, []);
    const now = new Date().toISOString();
    const cleaned = page.content.replace(/\r\n/g, '\n').trim();
    const wordCount = cleaned ? cleaned.split(/\s+/).length : 0;

    if (page.dbId) {
      const idx = list.findIndex((p) => p.dbId === page.dbId);
      if (idx >= 0) {
        const updated: PracticePage = {
          ...list[idx],
          title: page.title.trim(),
          category: page.category || 'Custom',
          content: cleaned,
          wordCount,
          updatedAt: now,
        };
        list[idx] = updated;
        writeLS(LS_PAGES, list);
        return updated;
      }
    }

    const nextDbId = list.reduce((max, p) => Math.max(max, p.dbId || 0), 0) + 1;
    const created: PracticePage = {
      id: `custom-${nextDbId}`,
      dbId: nextDbId,
      title: page.title.trim(),
      category: page.category || 'Custom',
      content: cleaned,
      wordCount,
      isCustom: true,
      createdAt: now,
      updatedAt: now,
    };
    list.unshift(created);
    writeLS(LS_PAGES, list);
    return created;
  },

  async deleteCustomPage(dbId: number): Promise<void> {
    if (window.keyflowAPI) {
      await window.keyflowAPI.deleteCustomPage(dbId);
      return;
    }
    const list = readLS<PracticePage[]>(LS_PAGES, []).filter((p) => p.dbId !== dbId);
    writeLS(LS_PAGES, list);
  },

  async getSettings(): Promise<AppSettings> {
    if (window.keyflowAPI) return window.keyflowAPI.getSettings();
    return { ...DEFAULT_SETTINGS, ...readLS<Partial<AppSettings>>(LS_SETTINGS, {}) };
  },

  async saveSettings(partial: Partial<AppSettings>): Promise<AppSettings> {
    if (window.keyflowAPI) return window.keyflowAPI.saveSettings(partial);
    const next = { ...(await this.getSettings()), ...partial };
    writeLS(LS_SETTINGS, next);
    return next;
  },

  async setTitleBarTheme(theme: 'dark' | 'light'): Promise<void> {
    if (window.keyflowAPI) await window.keyflowAPI.setTitleBarTheme(theme);
  },
};
