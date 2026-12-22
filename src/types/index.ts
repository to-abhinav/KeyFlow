export type NavTab = 'practice' | 'dashboard' | 'pages' | 'history' | 'settings';

export type TypingMode = 'time-60' | 'time-120' | 'time-30' | 'time-15' | 'time-300' | 'words' | 'page' | 'code' | 'weak-keys';

export type ThemeMode = 'dark' | 'light';
export type AccentColor = 'amber' | 'cyan' | 'emerald' | 'violet';
export type FontFamilyOption = 'mono' | 'sans' | 'serif';
export type CaretStyle = 'bar' | 'block' | 'underline';

export interface SessionSample {
  second: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  errors: number;
}

export interface KeyStat {
  hits: number;
  misses: number;
}

export type KeyStatsMap = Record<string, KeyStat>;

export interface TypingSession {
  id: number;
  createdAt: string;
  mode: TypingMode;
  modeLabel: string;
  durationSec: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  totalChars: number;
  wordCount: number;
  textTitle: string | null;
  textContent: string;
  samples: SessionSample[];
  keyStats: KeyStatsMap;
}

export type NewTypingSession = Omit<TypingSession, 'id' | 'createdAt'> & {
  createdAt?: string;
};

export interface PracticePage {
  id: string;
  dbId?: number;
  title: string;
  category: string;
  content: string;
  wordCount: number;
  isCustom?: boolean;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  createdAt?: string;
  updatedAt?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  accent: AccentColor;
  fontFamily: FontFamilyOption;
  fontSize: number;
  caretStyle: CaretStyle;
  smoothCaret: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  strictBackspace: boolean;
  stopOnError: boolean;
  focusMode: boolean;
  dailyGoalMinutes: number;
  targetAccuracy: number;
  showLiveWpm: boolean;
  showLiveAccuracy: boolean;
  includePunctuation: boolean;
  includeNumbers: boolean;
}

export interface DbInfo {
  engine: string;
  path: string;
}

export interface KeyFlowAPI {
  isElectron: boolean;
  getDbInfo: () => Promise<DbInfo>;
  listSessions: (filter?: { mode?: string; limit?: number }) => Promise<TypingSession[]>;
  saveSession: (session: NewTypingSession) => Promise<TypingSession>;
  deleteSession: (id: number) => Promise<{ deleted: boolean; id: number }>;
  clearSessions: () => Promise<{ cleared: boolean }>;
  listCustomPages: () => Promise<PracticePage[]>;
  saveCustomPage: (page: Partial<PracticePage> & { title: string; content: string }) => Promise<PracticePage>;
  deleteCustomPage: (dbId: number) => Promise<{ deleted: boolean; dbId: number }>;
  getSettings: () => Promise<AppSettings>;
  saveSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
  setTitleBarTheme: (theme: ThemeMode) => Promise<{ ok: boolean }>;
  showDbInFolder: () => Promise<{ ok: boolean }>;
}

declare global {
  interface Window {
    keyflowAPI?: KeyFlowAPI;
  }
}
