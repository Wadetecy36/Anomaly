import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'

let db: Database.Database | null = null

export function initDatabase(): void {
  const userData = app.getPath('userData')
  const dbPath = path.join(userData, 'anomaly.db')
  db = new Database(dbPath)

  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS media_items (
      id             TEXT PRIMARY KEY,
      title          TEXT NOT NULL,
      file_path      TEXT NOT NULL UNIQUE,
      type           TEXT NOT NULL DEFAULT 'video',
      duration       REAL DEFAULT 0,
      thumbnail      TEXT,
      added_at       TEXT NOT NULL,
      last_played    TEXT,
      last_position  REAL DEFAULT 0,
      play_count     INTEGER DEFAULT 0,
      size           INTEGER DEFAULT 0,
      subtitle_tracks TEXT DEFAULT '[]',
      audio_tracks    TEXT DEFAULT '[]',
      chapters        TEXT DEFAULT '[]',
      metadata        TEXT DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS playlists (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      created_at TEXT NOT NULL,
      thumbnail  TEXT
    );

    CREATE TABLE IF NOT EXISTS playlist_items (
      playlist_id TEXT NOT NULL REFERENCES playlists(id),
      media_id    TEXT NOT NULL REFERENCES media_items(id),
      position    INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (playlist_id, media_id)
    );

    CREATE TABLE IF NOT EXISTS playback_history (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      media_id   TEXT NOT NULL,
      played_at  TEXT NOT NULL,
      position   REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_media_type       ON media_items(type);
    CREATE INDEX IF NOT EXISTS idx_media_last_played ON media_items(last_played);
    CREATE INDEX IF NOT EXISTS idx_history_media    ON playback_history(media_id);
  `)

  // Seed default settings
  const defaults: Record<string, unknown> = {
    ftp_port:          2121,
    ftp_enabled:       true,
    ftp_password:      '',
    ftp_upload_dir:    '',
    theme:             'dark',
    volume:            80,
    speed:             1,
    subtitle_font_size: 22,
    subtitle_color:    '#ffffff',
    subtitle_offset:   0,
    hardware_accel:    true,
    eq_preset:         'flat',
    eq_bands:          JSON.stringify([0,0,0,0,0,0,0,0,0,0]),
    keybinds:          JSON.stringify({}),
  }
  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)')
  const insertMany = db.transaction(() => {
    for (const [k, v] of Object.entries(defaults)) {
      insert.run(k, JSON.stringify(v))
    }
  })
  insertMany()
}

export function getDb(): Database.Database {
  if (!db) throw new Error('Database not initialised')
  return db
}
