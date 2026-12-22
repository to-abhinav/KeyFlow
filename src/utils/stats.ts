import type { KeyStatsMap, NewTypingSession, SessionSample, TypingMode, TypingSession } from '../types';

export function calculateWpm(correctChars: number, elapsedSec: number): number {
  if (elapsedSec <= 0.25) return 0;
  return Math.max(0, Math.round(((correctChars / 5) / (elapsedSec / 60)) * 10) / 10);
}

export function calculateRawWpm(totalTypedChars: number, elapsedSec: number): number {
  if (elapsedSec <= 0.25) return 0;
  return Math.max(0, Math.round(((totalTypedChars / 5) / (elapsedSec / 60)) * 10) / 10);
}

export function calculateAccuracy(correctHits: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round((correctHits / totalKeystrokes) * 1000) / 10));
}

export function calculateConsistency(samples: SessionSample[]): number {
  const values = samples.map((s) => s.rawWpm).filter((v) => v > 0);
  if (values.length < 2) return 100;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (mean <= 0) return 100;
  const variance = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / values.length;
  const sd = Math.sqrt(variance);
  const cv = sd / mean;
  return Math.min(100, Math.max(0, Math.round((100 - cv * 100) * 10) / 10));
}

export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.ceil(totalSec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return mins > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : `${secs}s`;
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getModeLabel(mode: TypingMode): string {
  switch (mode) {
    case 'time-15': return '15s Test';
    case 'time-30': return '30s Test';
    case 'time-60': return '1 Min Test';
    case 'time-120': return '2 Min Test';
    case 'time-300': return '5 Min Test';
    case 'words': return 'Word Drill';
    case 'page': return 'Page Practice';
    case 'code': return 'Code Practice';
    case 'weak-keys': return 'Weak Keys';
    default: return 'Practice';
  }
}

export function computeStreak(sessions: TypingSession[]): { current: number; longest: number } {
  if (sessions.length === 0) return { current: 0, longest: 0 };

  const days = Array.from(
    new Set(
      sessions.map((s) => {
        const d = new Date(s.createdAt);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      })
    )
  ).sort();

  const parseDay = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d).getTime();
  };

  const dayMs = 86400000;
  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    const diff = Math.round((parseDay(days[i]) - parseDay(days[i - 1])) / dayMs);
    if (diff === 1) {
      run += 1;
      longest = Math.max(longest, run);
    } else if (diff > 1) {
      run = 1;
    }
  }

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const lastDay = days[days.length - 1];
  const gapFromToday = Math.round((parseDay(todayKey) - parseDay(lastDay)) / dayMs);

  let current = 0;
  if (gapFromToday <= 1) {
    current = 1;
    for (let i = days.length - 2; i >= 0; i--) {
      const diff = Math.round((parseDay(days[i + 1]) - parseDay(days[i])) / dayMs);
      if (diff === 1) current += 1;
      else break;
    }
  }

  return { current, longest };
}

export function aggregateKeyStats(sessions: TypingSession[]): KeyStatsMap {
  const totals: KeyStatsMap = {};
  for (const s of sessions) {
    for (const [rawKey, stat] of Object.entries(s.keyStats || {})) {
      const key = rawKey.toLowerCase();
      if (!/^[a-z]$/.test(key)) continue;
      if (!totals[key]) totals[key] = { hits: 0, misses: 0 };
      totals[key].hits += stat.hits || 0;
      totals[key].misses += stat.misses || 0;
    }
  }
  return totals;
}

export function getWeakestKeys(keyStats: KeyStatsMap, count = 6): Array<{ key: string; accuracy: number; attempts: number; misses: number }> {
  return Object.entries(keyStats)
    .map(([key, stat]) => {
      const attempts = stat.hits + stat.misses;
      const accuracy = attempts > 0 ? (stat.hits / attempts) * 100 : 100;
      return { key, accuracy: Math.round(accuracy * 10) / 10, attempts, misses: stat.misses };
    })
    .filter((k) => k.attempts >= 3 && k.misses > 0)
    .sort((a, b) => a.accuracy - b.accuracy || b.misses - a.misses)
    .slice(0, count);
}

export function buildWeakKeyPracticeSchedule(
  weakKeys: Array<{ key: string; accuracy: number }>
): string[] {
  return weakKeys.flatMap(({ key, accuracy }) => {
    const normalizedKey = key.toLowerCase();
    if (!/^[a-z]$/.test(normalizedKey)) return [];
    const accuracyDeficit = Math.max(0, 100 - accuracy);
    const repetitions = 1 + Math.min(5, Math.floor(accuracyDeficit / 5));
    return Array.from({ length: repetitions }, () => normalizedKey);
  });
}

export function computeTodayMinutes(sessions: TypingSession[]): number {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  const seconds = sessions
    .filter((s) => {
      const sd = new Date(s.createdAt);
      return sd.getFullYear() === y && sd.getMonth() === m && sd.getDate() === d;
    })
    .reduce((acc, s) => acc + s.durationSec, 0);
  return Math.round((seconds / 60) * 10) / 10;
}

export function generateSampleSessions(): NewTypingSession[] {
  const now = Date.now();
  const dayMs = 86400000;
  const modes: Array<{ mode: TypingMode; label: string; duration: number; title: string | null }> = [
    { mode: 'time-60', label: '1 Min Test', duration: 60, title: null },
    { mode: 'time-120', label: '2 Min Test', duration: 120, title: null },
    { mode: 'page', label: 'Page Practice', duration: 165, title: 'The Architecture of Deep Focus' },
    { mode: 'time-60', label: '1 Min Test', duration: 60, title: null },
    { mode: 'time-120', label: '2 Min Test', duration: 120, title: null },
    { mode: 'code', label: 'Code Practice', duration: 48, title: 'TypeScript Utility' },
  ];

  const sessions: NewTypingSession[] = [];
  const letters = 'abcdefghijklmnopqrstuvwxyz';

  for (let i = 18; i >= 0; i--) {
    const m = modes[(18 - i) % modes.length];
    const progress = (18 - i) / 18;
    const baseWpm = 54 + progress * 22 + (Math.sin(i * 1.4) * 5);
    const wpm = Math.round(baseWpm * 10) / 10;
    const rawWpm = Math.round((wpm + 3 + Math.random() * 5) * 10) / 10;
    const accuracy = Math.min(99.6, Math.round((92.5 + progress * 5.2 + (Math.cos(i) * 1.1)) * 10) / 10);
    const duration = m.duration;
    const correctChars = Math.round((wpm * 5 * duration) / 60);
    const incorrectChars = Math.max(1, Math.round((correctChars * (100 - accuracy)) / 100));
    const totalChars = correctChars + incorrectChars;

    const samples: SessionSample[] = [];
    const sampleCount = Math.min(60, Math.max(10, Math.floor(duration / (duration > 90 ? 3 : 2))));
    for (let s = 1; s <= sampleCount; s++) {
      const sec = Math.round((s / sampleCount) * duration);
      const wave = Math.sin(s * 0.65) * 4.5 + (Math.random() - 0.5) * 4;
      samples.push({
        second: sec,
        wpm: Math.max(20, Math.round((wpm + wave) * 10) / 10),
        rawWpm: Math.max(25, Math.round((rawWpm + wave) * 10) / 10),
        accuracy: Math.min(100, Math.max(82, Math.round((accuracy + (Math.random() - 0.5) * 2.4) * 10) / 10)),
        errors: Math.random() < 0.25 ? 1 : 0,
      });
    }

    const keyStats: KeyStatsMap = {};
    for (const ch of letters) {
      const isTricky = 'pqzxbv'.includes(ch);
      const hits = Math.floor(8 + Math.random() * 24);
      const misses = isTricky ? Math.floor(Math.random() * 4) : Math.random() < 0.22 ? 1 : 0;
      keyStats[ch] = { hits, misses };
    }

    const daysAgo = Math.floor(i * 1.1);
    const jitterHours = Math.floor(Math.random() * 8) + 9;
    const createdAt = new Date(now - daysAgo * dayMs - jitterHours * 3600000).toISOString();

    sessions.push({
      createdAt,
      mode: m.mode,
      modeLabel: m.label,
      durationSec: duration,
      wpm,
      rawWpm,
      accuracy,
      consistency: Math.round((81 + progress * 10 + Math.random() * 5) * 10) / 10,
      correctChars,
      incorrectChars,
      extraChars: Math.floor(Math.random() * 3),
      missedChars: Math.floor(Math.random() * 2),
      totalChars,
      wordCount: Math.round(correctChars / 5),
      textTitle: m.title,
      textContent: 'Sample practice session generated to preview KeyFlow analytics graphs.',
      samples,
      keyStats,
    });
  }

  return sessions;
}
