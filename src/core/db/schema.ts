export const SCHEMA_VERSION = 2;

/** v2: section block rules (with the owner's note) and the history log. */
const V2_TABLES = `
CREATE TABLE IF NOT EXISTS block_rules (
  section_id TEXT PRIMARY KEY,
  blocked INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  blocked_since TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS history_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('rule_disabled', 'bypass', 'session_ended_early', 'session_completed')),
  section_id TEXT,
  note TEXT,
  occurred_at INTEGER NOT NULL,
  native_event_id TEXT UNIQUE
);

CREATE INDEX IF NOT EXISTS idx_history_occurred ON history_events(occurred_at DESC);
`;

/**
 * Base SQLite schema for offline-first storage and sync queueing.
 * Add your app-specific tables here and bump SCHEMA_VERSION + MIGRATIONS
 * whenever you evolve the schema for existing installs.
 */
export const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sync_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('insert', 'update', 'delete')),
  payload TEXT NOT NULL,
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sync_queue_table_record ON sync_queue(table_name, record_id);
${V2_TABLES}`;

export const MIGRATIONS: Record<number, string> = {
  1: SCHEMA,
  2: V2_TABLES,
};
