import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Hash,
  AtSign,
  BookOpen,
  Code2,
  Sparkles,
  Timer,
  FileText,
  ChevronRight,
} from 'lucide-react';
import type {
  AppSettings,
  KeyStatsMap,
  NewTypingSession,
  PracticePage,
  SessionSample,
  TypingMode,
  TypingSession,
} from '../types';
import { generateCodePassage, generateWeakKeysText, generateWordList } from '../data/words';
import {
  calculateAccuracy,
  calculateConsistency,
  calculateRawWpm,
  calculateWpm,
  formatClock,
  getModeLabel,
} from '../utils/stats';
import { playCompleteChime, playErrorTick, playKeyClick } from '../utils/sound';
import { ResultsView } from './ResultsView';

interface TypingArenaProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  pages: PracticePage[];
  selectedPage: PracticePage | null;
  onSelectPage: (page: PracticePage) => void;
  initialMode?: TypingMode;
  initialDrillKeys?: string[];
  weakKeysList: string[];
  onCompleteSession: (session: NewTypingSession) => Promise<{ saved: TypingSession; isPersonalBest: boolean }>;
  onOpenDashboard: () => void;
  onOpenPages: () => void;
}

const TIMED_DURATIONS: Record<string, number> = {
  'time-15': 15,
  'time-30': 30,
  'time-60': 60,
  'time-120': 120,
  'time-300': 300,
};
const EMPTY_DRILL_KEYS: string[] = [];

function countStats(targetWords: string[], typedWords: string[], activeWordIdx: number) {
  let correctChars = 0;
  let incorrectChars = 0;
  let extraChars = 0;
  let missedChars = 0;

  for (let i = 0; i <= activeWordIdx && i < targetWords.length; i++) {
    const target = targetWords[i];
    const typed = typedWords[i] ?? '';
    const isCompletedWord = i < activeWordIdx;

    if (typed === target && (isCompletedWord || typed.length === target.length)) {
      correctChars += target.length;
    } else {
      const len = Math.min(target.length, typed.length);
      for (let c = 0; c < len; c++) {
        if (typed[c] === target[c]) correctChars += 1;
        else incorrectChars += 1;
      }
      if (typed.length > target.length) {
        extraChars += typed.length - target.length;
      } else if (isCompletedWord && typed.length < target.length) {
        missedChars += target.length - typed.length;
      }
    }

    if (isCompletedWord) {
      correctChars += 1; // space
    }
  }

  return { correctChars, incorrectChars, extraChars, missedChars };
}

export const TypingArena: React.FC<TypingArenaProps> = ({
  settings,
  onUpdateSettings,
  pages,
  selectedPage,
  onSelectPage,
  initialMode = 'time-60',
  initialDrillKeys = EMPTY_DRILL_KEYS,
  weakKeysList,
  onCompleteSession,
  onOpenDashboard,
  onOpenPages,
}) => {
  const [mode, setMode] = useState<TypingMode>(initialMode);
  const [wordGoal, setWordGoal] = useState<number>(50);
  const [activeTitle, setActiveTitle] = useState<string | null>(null);
  const [targetText, setTargetText] = useState<string>('');
  const [typedWords, setTypedWords] = useState<string[]>(['']);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(0);
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [liveWpm, setLiveWpm] = useState<number>(0);
  const [liveAcc, setLiveAcc] = useState<number>(100);
  const [isFocused, setIsFocused] = useState<boolean>(true);
  const [lastResult, setLastResult] = useState<{ saved: TypingSession; isPersonalBest: boolean } | null>(null);
  const [activeDrillKeys, setActiveDrillKeys] = useState<string[]>(initialDrillKeys);
  const [errorFlash, setErrorFlash] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLSpanElement>(null);

  const startTimeRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);
  const totalKeystrokesRef = useRef<number>(0);
  const correctKeystrokesRef = useRef<number>(0);
  const keyStatsRef = useRef<KeyStatsMap>({});
  const samplesRef = useRef<SessionSample[]>([]);
  const lastSampleSecondRef = useRef<number>(0);
  const errorsThisSecondRef = useRef<number>(0);

  // Refs mirroring latest state for interval callback
  const targetWords = useMemo(() => targetText.split(' ').filter(Boolean), [targetText]);
  const targetWordsRef = useRef<string[]>(targetWords);
  const typedWordsRef = useRef<string[]>(typedWords);
  const activeWordIdxRef = useRef<number>(activeWordIdx);
  const modeRef = useRef<TypingMode>(mode);
  const targetTextRef = useRef<string>(targetText);
  const activeTitleRef = useRef<string | null>(activeTitle);

  targetWordsRef.current = targetWords;
  typedWordsRef.current = typedWords;
  activeWordIdxRef.current = activeWordIdx;
  modeRef.current = mode;
  targetTextRef.current = targetText;
  activeTitleRef.current = activeTitle;

  const isTimed = mode in TIMED_DURATIONS;
  const timeLimit = isTimed ? TIMED_DURATIONS[mode] : null;

  const buildText = useCallback(
    (nextMode: TypingMode, opts?: { page?: PracticePage | null; drillKeys?: string[]; wordCount?: number }) => {
      const p = opts?.page ?? selectedPage ?? pages[0] ?? null;
      if (nextMode === 'page' && p) {
        return {
          title: p.title,
          content: p.content.replace(/\s+/g, ' ').trim(),
        };
      }
      if (nextMode === 'code') {
        return generateCodePassage();
      }
      if (nextMode === 'weak-keys') {
        const keys = opts?.drillKeys && opts.drillKeys.length > 0 ? opts.drillKeys : weakKeysList;
        const displayKeys = [...new Set(keys)];
        return {
          title: displayKeys.length > 0 ? 'Personalized key drill' : 'Balanced starter drill',
          content: generateWeakKeysText(keys, 60),
        };
      }
      if (nextMode === 'words') {
        const wc = opts?.wordCount ?? wordGoal;
        return {
          title: `${wc} Words`,
          content: generateWordList(wc, {
            includePunctuation: settings.includePunctuation,
            includeNumbers: settings.includeNumbers,
          }),
        };
      }
      const duration = TIMED_DURATIONS[nextMode] || 60;
      const initialWords = duration >= 120 ? 150 : 95;
      return {
        title: null,
        content: generateWordList(initialWords, {
          includePunctuation: settings.includePunctuation,
          includeNumbers: settings.includeNumbers,
        }),
      };
    },
    [pages, selectedPage, settings.includeNumbers, settings.includePunctuation, weakKeysList, wordGoal]
  );

  const resetSession = useCallback(
    (nextMode: TypingMode = mode, keepText = false, opts?: { page?: PracticePage | null; drillKeys?: string[]; wordCount?: number }) => {
      finishedRef.current = false;
      startTimeRef.current = 0;
      totalKeystrokesRef.current = 0;
      correctKeystrokesRef.current = 0;
      keyStatsRef.current = {};
      samplesRef.current = [];
      lastSampleSecondRef.current = 0;
      errorsThisSecondRef.current = 0;

      setMode(nextMode);
      setTypedWords(['']);
      setActiveWordIdx(0);
      setStatus('idle');
      setElapsedSec(0);
      setLiveWpm(0);
      setLiveAcc(100);
      setLastResult(null);

      if (!keepText) {
        const built = buildText(nextMode, opts);
        setActiveTitle(built.title);
        setTargetText(built.content);
      }

      if (viewportRef.current) {
        viewportRef.current.scrollTop = 0;
      }

      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    },
    [buildText, mode]
  );

  // Initial load & when external mode/page selection changes
  useEffect(() => {
    setActiveDrillKeys(initialDrillKeys);
    resetSession(initialMode, false, { page: selectedPage, drillKeys: initialDrillKeys });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode, initialDrillKeys, selectedPage?.id]);

  // Regenerate when punctuation/numbers toggled while idle on word/timed mode
  useEffect(() => {
    if (status === 'idle' && (isTimed || mode === 'words')) {
      const built = buildText(mode);
      setActiveTitle(built.title);
      setTargetText(built.content);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.includePunctuation, settings.includeNumbers]);

  const finishTest = useCallback(
    async (forcedDurationSec?: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      const rawElapsed = startTimeRef.current > 0 ? (performance.now() - startTimeRef.current) / 1000 : 0.1;
      const durationSec = Math.max(0.5, Math.round((forcedDurationSec ?? rawElapsed) * 10) / 10);
      const tWords = targetWordsRef.current;
      const uWords = typedWordsRef.current;
      const idx = Math.min(activeWordIdxRef.current, tWords.length - 1);

      const { correctChars, incorrectChars, extraChars, missedChars } = countStats(tWords, uWords, idx);
      const totalTyped = correctChars + incorrectChars + extraChars;
      const wpm = calculateWpm(correctChars, durationSec);
      const rawWpm = calculateRawWpm(totalTyped, durationSec);
      const accuracy = calculateAccuracy(correctKeystrokesRef.current, totalKeystrokesRef.current);

      const finalSecond = Math.max(1, Math.round(durationSec));
      const samples = [...samplesRef.current];
      if (samples.length === 0 || samples[samples.length - 1].second < finalSecond) {
        samples.push({
          second: finalSecond,
          wpm,
          rawWpm,
          accuracy,
          errors: errorsThisSecondRef.current,
        });
      }

      const consistency = calculateConsistency(samples);

      setStatus('finished');
      setElapsedSec(durationSec);
      setLiveWpm(wpm);
      setLiveAcc(accuracy);

      if (settings.soundEnabled) {
        playCompleteChime(settings.soundVolume);
      }

      const currentMode = modeRef.current;
      const sessionPayload: NewTypingSession = {
        mode: currentMode,
        modeLabel: getModeLabel(currentMode),
        durationSec,
        wpm,
        rawWpm,
        accuracy,
        consistency,
        correctChars,
        incorrectChars,
        extraChars,
        missedChars,
        totalChars: totalTyped,
        wordCount: Math.max(1, Math.round(correctChars / 5)),
        textTitle: activeTitleRef.current,
        textContent: targetTextRef.current,
        samples,
        keyStats: { ...keyStatsRef.current },
      };

      const result = await onCompleteSession(sessionPayload);
      setLastResult(result);
    },
    [onCompleteSession, settings.soundEnabled, settings.soundVolume]
  );

  // High-precision timer & per-second sampling loop
  useEffect(() => {
    if (status !== 'running') return;

    const timer = window.setInterval(() => {
      if (finishedRef.current) return;
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      const limit = modeRef.current in TIMED_DURATIONS ? TIMED_DURATIONS[modeRef.current] : null;
      const clamped = limit ? Math.min(limit, elapsed) : elapsed;
      setElapsedSec(clamped);

      const tWords = targetWordsRef.current;
      const uWords = typedWordsRef.current;
      const idx = activeWordIdxRef.current;
      const { correctChars, incorrectChars, extraChars } = countStats(tWords, uWords, idx);
      const totalTyped = correctChars + incorrectChars + extraChars;
      const wpm = calculateWpm(correctChars, clamped);
      const rawWpm = calculateRawWpm(totalTyped, clamped);
      const acc = calculateAccuracy(correctKeystrokesRef.current, totalKeystrokesRef.current);

      setLiveWpm(wpm);
      setLiveAcc(acc);

      const wholeSec = Math.floor(clamped);
      if (wholeSec >= 1 && wholeSec > lastSampleSecondRef.current) {
        lastSampleSecondRef.current = wholeSec;
        samplesRef.current.push({
          second: wholeSec,
          wpm,
          rawWpm,
          accuracy: acc,
          errors: errorsThisSecondRef.current,
        });
        errorsThisSecondRef.current = 0;
      }

      if (limit && elapsed >= limit) {
        finishTest(limit);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [finishTest, status]);

  // Auto-scroll active word into view smoothly (especially for Page Practice)
  useEffect(() => {
    const el = activeWordRef.current;
    const container = viewportRef.current;
    if (!el || !container) return;

    const elTop = el.offsetTop;
    const desiredScroll = Math.max(0, elTop - container.clientHeight * 0.34);
    if (Math.abs(container.scrollTop - desiredScroll) > 16) {
      container.scrollTo({ top: desiredScroll, behavior: settings.smoothCaret ? 'smooth' : 'auto' });
    }
  }, [activeWordIdx, settings.smoothCaret]);

  // Replenish words in timed mode before user reaches the end
  useEffect(() => {
    if (isTimed && status === 'running' && targetWords.length - activeWordIdx < 35) {
      const more = generateWordList(80, {
        includePunctuation: settings.includePunctuation,
        includeNumbers: settings.includeNumbers,
      });
      setTargetText((prev) => `${prev} ${more}`);
    }
  }, [activeWordIdx, isTimed, settings.includeNumbers, settings.includePunctuation, status, targetWords.length]);

  // Global restart shortcuts
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (status === 'finished') {
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          resetSession(mode, false);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        resetSession(mode, false);
      } else if (e.key === 'Tab' && !e.shiftKey) {
        // Keep Tab focused on restart quickly for keyboard-first typists
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'BODY') {
          e.preventDefault();
          resetSession(mode, false);
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [mode, resetSession, status]);

  const recordKeystroke = (expectedChar: string | null, typedChar: string, isCorrect: boolean) => {
    totalKeystrokesRef.current += 1;
    if (isCorrect) {
      correctKeystrokesRef.current += 1;
      if (settings.soundEnabled) playKeyClick(settings.soundVolume);
    } else {
      errorsThisSecondRef.current += 1;
      if (settings.soundEnabled) playErrorTick(settings.soundVolume);
      setErrorFlash(true);
      window.setTimeout(() => setErrorFlash(false), 120);
    }

    const statKey = (expectedChar || typedChar).toLowerCase();
    if (/^[a-z]$/.test(statKey)) {
      if (!keyStatsRef.current[statKey]) {
        keyStatsRef.current[statKey] = { hits: 0, misses: 0 };
      }
      if (isCorrect) keyStatsRef.current[statKey].hits += 1;
      else keyStatsRef.current[statKey].misses += 1;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (status === 'finished' || e.ctrlKey || e.metaKey || e.altKey) {
      if (e.key === 'Backspace' && (e.ctrlKey || e.metaKey) && status !== 'finished') {
        e.preventDefault();
        setTypedWords((prev) => {
          const next = [...prev];
          next[activeWordIdx] = '';
          return next;
        });
      }
      return;
    }

    const currentTarget = targetWords[activeWordIdx] ?? '';
    const currentTyped = typedWords[activeWordIdx] ?? '';

    if (e.key === 'Backspace') {
      e.preventDefault();
      if (currentTyped.length > 0) {
        setTypedWords((prev) => {
          const next = [...prev];
          next[activeWordIdx] = prev[activeWordIdx].slice(0, -1);
          return next;
        });
      } else if (!settings.strictBackspace && activeWordIdx > 0) {
        const prevIdx = activeWordIdx - 1;
        setActiveWordIdx(prevIdx);
      }
      return;
    }

    if (e.key === ' ') {
      e.preventDefault();
      if (status !== 'running' || currentTyped.length === 0) return;

      // Record space keystroke accuracy (wrong if current word is incomplete or wrong when stopOnError)
      if (settings.stopOnError && currentTyped !== currentTarget) {
        recordKeystroke(' ', ' ', false);
        return;
      }

      const wordMatches = currentTyped === currentTarget;
      recordKeystroke(' ', ' ', wordMatches);

      if (activeWordIdx >= targetWords.length - 1) {
        finishTest();
        return;
      }

      setTypedWords((prev) => {
        const next = [...prev];
        if (next.length <= activeWordIdx + 1) next.push('');
        return next;
      });
      setActiveWordIdx((prev) => prev + 1);
      return;
    }

    if (e.key.length !== 1) return;
    e.preventDefault();

    if (status === 'idle') {
      startTimeRef.current = performance.now();
      setStatus('running');
    }

    const pos = currentTyped.length;
    const expected = pos < currentTarget.length ? currentTarget[pos] : null;
    const isCorrect = expected !== null && e.key === expected;

    if (settings.stopOnError && !isCorrect) {
      recordKeystroke(expected, e.key, false);
      return;
    }

    // Cap extra characters per word to keep layout tidy
    if (pos >= currentTarget.length + 12) return;

    recordKeystroke(expected, e.key, isCorrect);

    const updatedWord = currentTyped + e.key;
    const updatedWords = [...typedWords];
    updatedWords[activeWordIdx] = updatedWord;
    setTypedWords(updatedWords);

    // Finish automatically when the very last character of the last word is typed accurately (or matches length on non-timed)
    if (
      !isTimed &&
      activeWordIdx === targetWords.length - 1 &&
      updatedWord === currentTarget
    ) {
      typedWordsRef.current = updatedWords;
      finishTest();
    }
  };

  if (status === 'finished' && lastResult) {
    return (
      <div className="h-full overflow-y-auto px-6 py-4">
        <ResultsView
          session={lastResult.saved}
          isPersonalBest={lastResult.isPersonalBest}
          onRestartSame={() => resetSession(mode, true)}
          onNextTest={() => resetSession(mode, false)}
          onPracticeWeakKeys={(keys) => {
            setActiveDrillKeys(keys);
            resetSession('weak-keys', false, { drillKeys: keys });
          }}
          onOpenDashboard={onOpenDashboard}
        />
      </div>
    );
  }

  const fontClass =
    settings.fontFamily === 'sans'
      ? 'font-typing-sans'
      : settings.fontFamily === 'serif'
        ? 'font-typing-serif'
        : 'font-typing-mono';

  const progressPct = isTimed && timeLimit
    ? Math.min(100, (elapsedSec / timeLimit) * 100)
    : targetWords.length > 0
      ? Math.min(100, (activeWordIdx / targetWords.length) * 100)
      : 0;

  const currentErrors = (() => {
    const s = countStats(targetWords, typedWords, activeWordIdx);
    return s.incorrectChars + s.extraChars;
  })();
  const drillKeys = mode === 'weak-keys'
    ? (activeDrillKeys.length > 0 ? activeDrillKeys : weakKeysList).map((key) => key.toLowerCase())
    : [];
  const drillFocus = [...new Set(drillKeys)]
    .map((key) => ({ key, weight: drillKeys.filter((candidate) => candidate === key).length }))
    .sort((a, b) => b.weight - a.weight || a.key.localeCompare(b.key));
  const baseDrillWeight = drillFocus.length > 0 ? Math.min(...drillFocus.map((item) => item.weight)) : 1;

  const modeTabs: Array<{ id: TypingMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'time-60', label: '1 Min', icon: Timer },
    { id: 'time-120', label: '2 Min', icon: Timer },
    { id: 'page', label: 'Page Practice', icon: BookOpen },
    { id: 'words', label: 'Words', icon: FileText },
    { id: 'code', label: 'Code', icon: Code2 },
    { id: 'weak-keys', label: 'Weak Keys', icon: Sparkles },
  ];

  const isWidePage = mode === 'page';

  return (
    <div className="practice-screen flex h-full flex-col overflow-hidden px-6 py-5">
      {/* Mode selector bar */}
      <div
        className={`practice-toolbar mx-auto mb-5 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 transition-opacity duration-200 ${
          settings.focusMode && status === 'running' ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className="practice-mode-switch flex flex-wrap items-center gap-1 rounded-2xl border p-1"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          {modeTabs.map(({ id, label, icon: Icon }) => {
            const active = mode === id || (id === 'time-60' && mode === 'time-60') || (id === 'time-120' && mode === 'time-120');
            return (
              <button
                key={id}
                type="button"
                onClick={() => resetSession(id, false, id === 'weak-keys' ? { drillKeys: activeDrillKeys.length ? activeDrillKeys : weakKeysList } : undefined)}
                className={`practice-mode-tab flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${active ? 'is-active' : ''}`}
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {/* Sub-options */}
        <div className="flex flex-wrap items-center gap-2">
          {isTimed && (
            <div
              className="practice-option-group flex items-center gap-1 rounded-xl border p-1 text-xs"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              {(['time-15', 'time-30', 'time-60', 'time-120', 'time-300'] as TypingMode[]).map((tm) => (
                <button
                  key={tm}
                  type="button"
                  onClick={() => resetSession(tm, false)}
                  className="cursor-pointer rounded-lg px-2 py-1 font-medium tabular-nums transition-colors duration-150"
                  style={{
                    color: mode === tm ? 'var(--accent)' : 'var(--text-muted)',
                    backgroundColor: mode === tm ? 'var(--accent-soft)' : 'transparent',
                  }}
                >
                  {tm === 'time-15' ? '15s' : tm === 'time-30' ? '30s' : tm === 'time-60' ? '1m' : tm === 'time-120' ? '2m' : '5m'}
                </button>
              ))}
            </div>
          )}

          {mode === 'words' && (
            <div
              className="practice-option-group flex items-center gap-1 rounded-xl border p-1 text-xs"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              {[25, 50, 100].map((wc) => (
                <button
                  key={wc}
                  type="button"
                  onClick={() => {
                    setWordGoal(wc);
                    resetSession('words', false, { wordCount: wc });
                  }}
                  className="cursor-pointer rounded-lg px-2.5 py-1 font-medium tabular-nums transition-colors duration-150"
                  style={{
                    color: wordGoal === wc ? 'var(--accent)' : 'var(--text-muted)',
                    backgroundColor: wordGoal === wc ? 'var(--accent-soft)' : 'transparent',
                  }}
                >
                  {wc}
                </button>
              ))}
            </div>
          )}

          {(isTimed || mode === 'words') && (
            <div
              className="practice-option-group flex items-center gap-1 rounded-xl border p-1"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => onUpdateSettings({ includePunctuation: !settings.includePunctuation })}
                className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors"
                style={{
                  color: settings.includePunctuation ? 'var(--accent)' : 'var(--text-muted)',
                  backgroundColor: settings.includePunctuation ? 'var(--accent-soft)' : 'transparent',
                }}
                title="Toggle punctuation"
              >
                <AtSign className="h-3 w-3" />
                punct
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ includeNumbers: !settings.includeNumbers })}
                className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors"
                style={{
                  color: settings.includeNumbers ? 'var(--accent)' : 'var(--text-muted)',
                  backgroundColor: settings.includeNumbers ? 'var(--accent-soft)' : 'transparent',
                }}
                title="Toggle numbers"
              >
                <Hash className="h-3 w-3" />
                nums
              </button>
            </div>
          )}

          {mode === 'page' && (
            <div className="flex items-center gap-1.5">
              <select
                value={selectedPage?.id ?? pages[0]?.id ?? ''}
                onChange={(e) => {
                  const found = pages.find((p) => p.id === e.target.value);
                  if (found) {
                    onSelectPage(found);
                    resetSession('page', false, { page: found });
                  }
                }}
                className="cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-medium outline-none"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.wordCount}w)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onOpenPages}
                className="flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
                title="Manage or add custom pages"
              >
                Library
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className="flex cursor-pointer items-center justify-center rounded-xl border p-2 transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: settings.soundEnabled ? 'var(--accent)' : 'var(--text-muted)',
            }}
            title={settings.soundEnabled ? 'Mute key sound' : 'Enable key sound'}
          >
            {settings.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ focusMode: !settings.focusMode })}
            className="flex cursor-pointer items-center justify-center rounded-xl border p-2 transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: settings.focusMode ? 'var(--accent)' : 'var(--text-muted)',
            }}
            title="Toggle distraction-free Focus Mode"
          >
            {settings.focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Main typing card */}
      <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col justify-center">
        {/* Live stats bar */}
        <div className="practice-stats mb-3 flex flex-wrap items-end justify-between gap-4 px-1">
          <div className="flex items-baseline gap-6">
            <div className="practice-stat flex flex-col">
              <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {isTimed ? 'Remaining' : 'Elapsed'}
              </span>
              <span
                className="text-3xl font-bold tracking-tight tabular-nums"
                style={{ color: 'var(--accent)' }}
              >
                {isTimed && timeLimit ? formatClock(Math.max(0, timeLimit - elapsedSec)) : formatClock(elapsedSec)}
              </span>
            </div>

            {settings.showLiveWpm && (
              <div className="practice-stat flex flex-col">
                <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  WPM
                </span>
                <span className="text-3xl font-bold tracking-tight tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {status === 'idle' ? '—' : liveWpm.toFixed(0)}
                </span>
              </div>
            )}

            {settings.showLiveAccuracy && (
              <div className="practice-stat flex flex-col">
                <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Accuracy
                </span>
                <span
                  className="text-3xl font-bold tracking-tight tabular-nums"
                  style={{ color: liveAcc >= settings.targetAccuracy ? 'var(--emerald)' : 'var(--text-primary)' }}
                >
                  {status === 'idle' ? '—' : `${liveAcc.toFixed(0)}%`}
                </span>
              </div>
            )}

            {status === 'running' && (
              <div className="practice-stat flex flex-col">
                <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Errors
                </span>
                <span
                  className="text-3xl font-bold tracking-tight tabular-nums"
                  style={{ color: currentErrors > 0 ? 'var(--error)' : 'var(--text-muted)' }}
                >
                  {currentErrors}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
            {activeTitle && (
              <span className="max-w-xs truncate rounded-lg border px-2.5 py-1 font-medium" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}>
                {activeTitle}
              </span>
            )}
            {!isTimed && (
              <span className="tabular-nums font-medium">
                {activeWordIdx}/{targetWords.length} words
              </span>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-4 h-1 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-surface-muted)' }}>
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>

        {mode === 'weak-keys' && (
          <div className="weak-key-focus mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5">
            <div className="flex min-w-48 items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Your focus letters
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Lower accuracy gets more repetitions
                </div>
              </div>
            </div>

            {drillFocus.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {drillFocus.map(({ key, weight }) => (
                  <div key={key} className="weak-key-chip flex items-center gap-2 rounded-xl border px-2.5 py-1.5">
                    <kbd className="font-typing-mono text-sm font-bold uppercase" style={{ color: 'var(--accent)' }}>
                      {key}
                    </kbd>
                    <span className="text-[10px] font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {Math.round(weight / baseDrillWeight)}×
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border px-3 py-2 text-xs font-medium" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                Balanced starter drill · practice data will personalize this
              </div>
            )}
          </div>
        )}

        {/* Typing canvas */}
        <div
          onClick={() => inputRef.current?.focus()}
          className={`practice-canvas relative flex cursor-text flex-col overflow-hidden border px-7 py-7 ${isFocused ? 'is-focused' : ''}`}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: errorFlash ? 'var(--error)' : isFocused ? 'var(--border-strong)' : 'var(--border-subtle)',
          }}
        >
          {/* Hidden accessible input capturing keystrokes */}
          <input
            ref={inputRef}
            type="text"
            value=""
            onChange={() => {}}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            aria-label="Typing practice input"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="pointer-events-none absolute opacity-0"
          />

          <div
            ref={viewportRef}
            className={`relative overflow-y-auto pr-2 leading-[1.9] select-none ${fontClass} ${
              isWidePage ? 'max-h-[340px]' : 'max-h-[250px]'
            }`}
            style={{
              fontSize: `${isWidePage ? Math.min(22, settings.fontSize) : settings.fontSize}px`,
              filter: !isFocused && status === 'running' ? 'blur(4px)' : 'none',
              transition: 'filter 180ms ease',
            }}
          >
            <div className="flex flex-wrap gap-x-[0.38em] gap-y-[0.18em]">
              {targetWords.map((word, wIdx) => {
                const isPast = wIdx < activeWordIdx;
                const isCurrent = wIdx === activeWordIdx;
                const typed = typedWords[wIdx] ?? '';
                const hasErrorInPast = isPast && typed !== word;
                const extraChars = typed.length > word.length ? typed.slice(word.length) : '';

                return (
                  <span
                    key={`${wIdx}-${word}`}
                    ref={isCurrent ? activeWordRef : undefined}
                    className={`relative inline-flex items-baseline rounded-sm ${
                      hasErrorInPast ? 'underline decoration-rose-500/70 decoration-2 underline-offset-4' : ''
                    }`}
                  >
                    {word.split('').map((char, cIdx) => {
                      const typedChar = typed[cIdx];
                      const isCaretHere = isCurrent && typed.length === cIdx;

                      let color = 'var(--text-ghost)';
                      let bg = 'transparent';
                      if (drillKeys.includes(char.toLowerCase())) {
                        color = 'var(--accent)';
                        bg = 'var(--accent-soft)';
                      }
                      if (typedChar !== undefined) {
                        if (typedChar === char) {
                          color = 'var(--correct)';
                        } else {
                          color = 'var(--error)';
                          bg = 'var(--error-bg)';
                        }
                      }

                      return (
                        <span
                          key={cIdx}
                          className="relative inline-block rounded-[2px] transition-colors duration-75"
                          style={{ color, backgroundColor: bg }}
                        >
                          {isCaretHere && isFocused && (
                            <span
                              className={`pointer-events-none absolute ${status === 'idle' ? 'caret-blink' : ''}`}
                              style={
                                settings.caretStyle === 'bar'
                                  ? {
                                      left: '-1px',
                                      top: '14%',
                                      bottom: '14%',
                                      width: '2.5px',
                                      borderRadius: '2px',
                                      backgroundColor: 'var(--accent)',
                                    }
                                  : settings.caretStyle === 'underline'
                                    ? {
                                        left: 0,
                                        right: 0,
                                        bottom: '8%',
                                        height: '2.5px',
                                        borderRadius: '2px',
                                        backgroundColor: 'var(--accent)',
                                      }
                                    : {
                                        inset: '12% -1px',
                                        borderRadius: '3px',
                                        backgroundColor: 'var(--accent)',
                                        opacity: 0.28,
                                      }
                              }
                            />
                          )}
                          {char}
                        </span>
                      );
                    })}

                    {/* Extra mistyped characters */}
                    {extraChars.split('').map((ex, eIdx) => (
                      <span
                        key={`ex-${eIdx}`}
                        className="inline-block rounded-[2px]"
                        style={{ color: 'var(--error)', backgroundColor: 'var(--error-bg)', opacity: 0.9 }}
                      >
                        {ex}
                      </span>
                    ))}

                    {/* Caret at end of current word */}
                    {isCurrent && typed.length >= word.length && isFocused && (
                      <span
                        className={`pointer-events-none relative inline-block ${status === 'idle' ? 'caret-blink' : ''}`}
                        style={{
                          width: settings.caretStyle === 'underline' ? '0.45em' : '2.5px',
                          height: settings.caretStyle === 'underline' ? '2.5px' : '1.1em',
                          marginLeft: '1px',
                          verticalAlign: 'middle',
                          borderRadius: '2px',
                          backgroundColor: 'var(--accent)',
                        }}
                      />
                    )}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Click to focus overlay when blurred during run */}
          {!isFocused && status === 'running' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/10 backdrop-blur-[1px]">
              <div
                className="rounded-xl border px-4 py-2 text-sm font-medium shadow-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                Click here or press any key to continue
              </div>
            </div>
          )}
        </div>

        {/* Bottom action bar */}
        <div className="mt-5 flex items-center justify-between px-1">
          <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
            <span>
              <kbd className="rounded border px-1.5 py-0.5 font-mono text-[11px]" style={{ borderColor: 'var(--border-strong)' }}>
                Tab
              </kbd>{' '}
              or{' '}
              <kbd className="rounded border px-1.5 py-0.5 font-mono text-[11px]" style={{ borderColor: 'var(--border-strong)' }}>
                Esc
              </kbd>{' '}
              to restart
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline">
              {status === 'idle' ? 'Start typing to begin the clock' : isTimed ? 'Keep typing until the timer ends' : 'Type to the end of the passage'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => resetSession(mode, false)}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors duration-150"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Test
          </button>
        </div>
      </div>
    </div>
  );
};
