# KeyFlow Typing Practice

KeyFlow is a keyboard-first typing practice app for Windows. It includes timed tests, word and passage drills, code snippets, personalized weak-key practice, and local progress analytics. The desktop app stores sessions and settings in SQLite; a browser preview uses local storage instead.

## Contents

- [Requirements](#requirements)
- [Tech stack](#tech-stack)
- [Install and run](#install-and-run)
- [Practice modes](#practice-modes)
- [How to use a practice session](#how-to-use-a-practice-session)
- [Scores and progress](#scores-and-progress)
- [Weak-key practice](#weak-key-practice)
- [Pages and custom passages](#pages-and-custom-passages)
- [Settings](#settings)
- [Local data and export](#local-data-and-export)
- [Build a Windows package](#build-a-windows-package)
- [Project layout](#project-layout)
- [Troubleshooting](#troubleshooting)

## Requirements

- Windows 10 or 11 for the intended desktop experience
- Node.js and npm
- Internet access when installing npm dependencies for the first time

No API keys, hosted services, or environment file are needed to run the app.

## Tech stack

- **Desktop:** Electron 35, with a context-isolated preload bridge for renderer-to-main-process calls
- **UI:** React 19 and TypeScript, built with Vite 6 and Tailwind CSS 4
- **Charts:** Recharts
- **Icons:** Lucide React
- **Practice font:** JetBrains Mono, bundled locally with `@fontsource/jetbrains-mono`
- **Storage:** SQLite through the `sql.js` WebAssembly engine in Electron; browser local storage in the web preview
- **Sound:** Synthesized with the Web Audio API; no sound files are required

## Install and run

Open PowerShell in the project directory, then install dependencies:

```powershell
npm install
```

Run the desktop app in development mode:

```powershell
npm run desktop:dev
```

This starts the Vite development server on port `5173` and opens the Electron window. Leave the terminal running while using the app. Press `Ctrl+C` in that terminal to stop both processes.

To run the renderer in a browser instead:

```powershell
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The browser version uses local storage, so its history and settings are separate from the Electron app's SQLite database.

## Practice modes

| Mode | What it does |
| --- | --- |
| Timed test | Practice for 15, 30, 60, 120, or 300 seconds. The word stream is extended as needed during longer tests. |
| Words | Complete a 25, 50, or 100-word list. |
| Page Practice | Type a multi-paragraph passage from the built-in or custom page library. The passage view follows the active word as you type. |
| Code Practice | Type a rotating code snippet, including TypeScript, React, Python, and SQL examples. |
| Weak Keys | Practice words containing letters with the lowest recorded accuracy. Target letters are highlighted in the passage. If there is not enough key history yet, KeyFlow starts a balanced drill. |

Timed tests and word drills can include punctuation and numbers. These options are available from the practice toolbar.

## How to use a practice session

1. Choose a mode in the Practice screen. Use the small duration or word-count controls to choose a preset.
2. Click in the passage if it does not already have focus.
3. Start typing. A timed test starts on the first character.
4. Press `Space` after a word to move to the next one. A completed page or word drill ends when its final word is typed; timed tests end when the timer reaches zero.
5. Review the result, then restart or open the dashboard.

### Keyboard controls

| Key | Action |
| --- | --- |
| `Tab` or `Esc` | Restart the current test. |
| `Enter` or `Esc` on the result screen | Start the same test again. |
| `Backspace` | Remove the last character in the current word. If the word is empty, backspace can move into the previous word unless Strict Backspace is enabled. |
| `Ctrl+Backspace` | Clear the current word. |
| `Space` | Submit the current word and advance. It does not advance an empty word. |

With Stop on Error enabled, an incorrect character is not added and the cursor waits for the correct character. Backspace and other session behavior can be adjusted in Settings.

## Scores and progress

Each completed session is saved with its mode, duration, WPM, raw WPM, accuracy, consistency, passage, time samples, and per-letter key statistics.

- **WPM** uses correctly typed characters, with five characters treated as one word.
- **Raw WPM** uses all typed characters, including mistakes.
- **Accuracy** is the percentage of recorded keystrokes that matched the expected character.
- **Consistency** summarizes variation in the session's sampled typing speed.

The result screen shows a session summary and speed/accuracy timeline. It can also suggest weak keys from the session. A personal-best badge appears when a result beats the previous best WPM for that mode.

The Dashboard includes filtered summary cards, WPM and accuracy graphs, a per-key keyboard heatmap, a mode comparison, a 12-week activity calendar, and recent sessions. Session rows open a detailed view with their per-second timeline.

## Weak-key practice

KeyFlow aggregates per-letter hits and misses from saved sessions. A letter becomes eligible for the weak-key list after at least three recorded attempts and at least one miss. The lowest-accuracy eligible letters are prioritized.

Lower-accuracy letters appear more often in the drill. Their relative repetition weight is calculated from accuracy, up to six times the base weight. The weighted prompts are spread through the passage so one letter does not appear only in a single block. The focus panel displays the target letters and their relative priority.

You can start a weak-key drill from the Practice mode selector, the Dashboard heatmap, or the result screen. The Dashboard action uses the currently selected dashboard filters; the result action uses keys from that session.

## Pages and custom passages

Open **Page Library** to browse built-in passages or create your own. Custom pages can be edited, deleted, categorized, and started directly as Page Practice.

- Paste or type passage content in the page editor.
- Import `.txt` and `.md` files from disk.
- Page titles, categories, content, and word counts are stored locally.

## Settings

Settings lets you customize:

- Dark or light theme and Amber, Cyan, Emerald, or Violet accent color
- Practice text font (JetBrains Mono, Sans, or Serif), size, and caret style
- Smooth caret scrolling, sound effects, and click volume
- Stop on Error and Strict Backspace behavior
- Live WPM and accuracy counters
- Daily practice goal and dashboard accuracy target
- Focus Mode, which hides the sidebar and reduces practice controls while a test is running

The sidebar also has a quick theme toggle and shows today's practice goal and streak.

## Local data and export

The Electron app uses SQLite through `sql.js` and writes its database file in Electron's application user-data folder. The exact path is shown in **Settings → Local SQLite Storage**; use **Open Folder** there to reveal it.

The browser version stores settings, pages, and sessions in that browser's local storage. It is not synchronized with the desktop database.

History supports search, mode filtering, session details, per-session deletion, and CSV export. **Clear History** removes saved sessions; it does not remove custom pages or settings. Sample history can be loaded from Settings or the empty Dashboard to preview analytics.

## Build a Windows package

Create the production renderer bundle and run its TypeScript check:

```powershell
npm run build
```

Launch Electron using the built `dist/` directory:

```powershell
npm run electron:start
```

Package the Windows installer and portable executable:

```powershell
npm run desktop:build
```

Electron Builder writes packaged output to the `release/` directory.

## Project layout

```text
electron/
  main.cjs          Electron window, lifecycle, and IPC handlers
  preload.cjs       Context-isolated renderer API bridge
  database.cjs      SQLite schema and local data operations
src/
  App.tsx           Application state and screen navigation
  components/       Practice, dashboard, history, settings, and page views
  data/             Word lists, code snippets, and built-in passages
  utils/            Scoring, statistics, storage fallback, and sound
scripts/
  dev-electron.cjs  Starts Vite and Electron together
  start-electron.cjs Launches Electron using the built renderer
```

## Troubleshooting

- **Desktop development says port 5173 is in use:** stop the other Vite process or close the other development app, then run `npm run desktop:dev` again.
- **Electron opens to a blank page after a source change:** run `npm run build`, then launch with `npm run electron:start`.
- **Browser and desktop history differ:** this is expected. Browser preview data is kept in browser local storage, while Electron uses its own SQLite database.
- **A custom passage is missing:** check that it was saved in the same app environment. Browser and Electron page libraries are stored separately.
