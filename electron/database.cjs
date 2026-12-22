const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DEFAULT_SETTINGS = {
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

class KeyFlowDatabase {
  constructor(dbPath) {
    this.dbPath = dbPath;
    this.db = null;
  }

  async init() {
    const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
    const wasmBinary = fs.readFileSync(wasmPath);
    const SQL = await initSqlJs({ wasmBinary });

    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });

    if (fs.existsSync(this.dbPath)) {
      const fileBuffer = fs.readFileSync(this.dbPath);
      this.db = new SQL.Database(fileBuffer);
    } else {
      this.db = new SQL.Database();
    }

    this.migrate();
    this.persist();
  }

  migrate() {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL,
        mode TEXT NOT NULL,
        mode_label TEXT NOT NULL,
        duration_sec REAL NOT NULL,
        wpm REAL NOT NULL,
        raw_wpm REAL NOT NULL,
        accuracy REAL NOT NULL,
        consistency REAL NOT NULL,
        correct_chars INTEGER NOT NULL,
        incorrect_chars INTEGER NOT NULL,
        extra_chars INTEGER NOT NULL,
        missed_chars INTEGER NOT NULL,
        total_chars INTEGER NOT NULL,
        word_count INTEGER NOT NULL,
        text_title TEXT,
        text_content TEXT NOT NULL,
        samples_json TEXT NOT NULL,
        key_stats_json TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_sessions_mode ON sessions(mode);

      CREATE TABLE IF NOT EXISTS custom_pages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'Custom',
        content TEXT NOT NULL,
        word_count INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
  }

  persist() {
    const data = this.db.export();
    const buffer = Buffer.from(data);
    const tmpPath = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmpPath, buffer);
    fs.renameSync(tmpPath, this.dbPath);
  }

  getDbPath() {
    return this.dbPath;
  }

  _all(sql, params = []) {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  _get(sql, params = []) {
    const rows = this._all(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  _parseSession(row) {
    if (!row) return null;
    let samples = [];
    let keyStats = {};
    try {
      samples = JSON.parse(row.samples_json || '[]');
    } catch {
      samples = [];
    }
    try {
      keyStats = JSON.parse(row.key_stats_json || '{}');
    } catch {
      keyStats = {};
    }
    return {
      id: row.id,
      createdAt: row.created_at,
      mode: row.mode,
      modeLabel: row.mode_label,
      durationSec: row.duration_sec,
      wpm: row.wpm,
      rawWpm: row.raw_wpm,
      accuracy: row.accuracy,
      consistency: row.consistency,
      correctChars: row.correct_chars,
      incorrectChars: row.incorrect_chars,
      extraChars: row.extra_chars,
      missedChars: row.missed_chars,
      totalChars: row.total_chars,
      wordCount: row.word_count,
      textTitle: row.text_title || null,
      textContent: row.text_content,
      samples,
      keyStats,
    };
  }

  listSessions({ mode = 'all', limit = 500 } = {}) {
    if (mode && mode !== 'all') {
      const rows = this._all(
        `SELECT * FROM sessions WHERE mode = ? ORDER BY created_at DESC LIMIT ?`,
        [mode, limit]
      );
      return rows.map((r) => this._parseSession(r));
    }
    const rows = this._all(
      `SELECT * FROM sessions ORDER BY created_at DESC LIMIT ?`,
      [limit]
    );
    return rows.map((r) => this._parseSession(r));
  }

  saveSession(session) {
    const createdAt = session.createdAt || new Date().toISOString();
    this.db.run(
      `INSERT INTO sessions (
        created_at, mode, mode_label, duration_sec, wpm, raw_wpm, accuracy, consistency,
        correct_chars, incorrect_chars, extra_chars, missed_chars, total_chars, word_count,
        text_title, text_content, samples_json, key_stats_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        createdAt,
        session.mode,
        session.modeLabel,
        session.durationSec,
        session.wpm,
        session.rawWpm,
        session.accuracy,
        session.consistency,
        session.correctChars,
        session.incorrectChars,
        session.extraChars,
        session.missedChars,
        session.totalChars,
        session.wordCount,
        session.textTitle || null,
        session.textContent || '',
        JSON.stringify(session.samples || []),
        JSON.stringify(session.keyStats || {}),
      ]
    );

    const lastRow = this._get(`SELECT last_insert_rowid() AS id`);
    const saved = this._get(`SELECT * FROM sessions WHERE id = ?`, [lastRow.id]);
    this.persist();
    return this._parseSession(saved);
  }

  deleteSession(id) {
    this.db.run(`DELETE FROM sessions WHERE id = ?`, [id]);
    this.persist();
    return { deleted: true, id };
  }

  clearSessions() {
    this.db.run(`DELETE FROM sessions`);
    this.persist();
    return { cleared: true };
  }

  listCustomPages() {
    const rows = this._all(`SELECT * FROM custom_pages ORDER BY updated_at DESC`);
    return rows.map((r) => ({
      id: `custom-${r.id}`,
      dbId: r.id,
      title: r.title,
      category: r.category,
      content: r.content,
      wordCount: r.word_count,
      isCustom: true,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  saveCustomPage(page) {
    const now = new Date().toISOString();
    const cleaned = String(page.content || '').replace(/\r\n/g, '\n').trim();
    const wordCount = cleaned ? cleaned.split(/\s+/).length : 0;

    if (page.dbId) {
      this.db.run(
        `UPDATE custom_pages SET title = ?, category = ?, content = ?, word_count = ?, updated_at = ? WHERE id = ?`,
        [page.title.trim(), page.category || 'Custom', cleaned, wordCount, now, page.dbId]
      );
      this.persist();
      const row = this._get(`SELECT * FROM custom_pages WHERE id = ?`, [page.dbId]);
      return {
        id: `custom-${row.id}`,
        dbId: row.id,
        title: row.title,
        category: row.category,
        content: row.content,
        wordCount: row.word_count,
        isCustom: true,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    }

    this.db.run(
      `INSERT INTO custom_pages (title, category, content, word_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [page.title.trim(), page.category || 'Custom', cleaned, wordCount, now, now]
    );
    const lastRow = this._get(`SELECT last_insert_rowid() AS id`);
    const row = this._get(`SELECT * FROM custom_pages WHERE id = ?`, [lastRow.id]);
    this.persist();
    return {
      id: `custom-${row.id}`,
      dbId: row.id,
      title: row.title,
      category: row.category,
      content: row.content,
      wordCount: row.word_count,
      isCustom: true,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  deleteCustomPage(dbId) {
    this.db.run(`DELETE FROM custom_pages WHERE id = ?`, [dbId]);
    this.persist();
    return { deleted: true, dbId };
  }

  getSettings() {
    const rows = this._all(`SELECT key, value FROM settings`);
    const merged = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      try {
        merged[row.key] = JSON.parse(row.value);
      } catch {
        merged[row.key] = row.value;
      }
    }
    return merged;
  }

  saveSettings(partial) {
    const current = this.getSettings();
    const next = { ...current, ...partial };
    const stmt = this.db.prepare(
      `INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    );
    for (const [k, v] of Object.entries(next)) {
      stmt.run([k, JSON.stringify(v)]);
    }
    stmt.free();
    this.persist();
    return next;
  }
}

module.exports = { KeyFlowDatabase, DEFAULT_SETTINGS };
