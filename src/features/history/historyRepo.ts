import type { SQLiteDatabase } from 'expo-sqlite';

import type { SectionId } from '@/features/rules';

export type HistoryType = 'rule_disabled' | 'bypass' | 'session_ended_early' | 'session_completed';

export interface HistoryEvent {
  id: number;
  type: HistoryType;
  sectionId: SectionId | null;
  note: string | null;
  /** Epoch ms. */
  occurredAt: number;
  /** Set for events recorded by the native blocker; null for JS-originated ones. */
  nativeEventId: string | null;
}

interface HistoryRow {
  id: number;
  type: HistoryType;
  section_id: string | null;
  note: string | null;
  occurred_at: number;
  native_event_id: string | null;
}

export const historyRepo = {
  /** Dedupes on `nativeEventId`, so draining the native log twice is harmless. */
  async add(db: SQLiteDatabase, e: Omit<HistoryEvent, 'id'>): Promise<void> {
    await db.runAsync(
      `INSERT OR IGNORE INTO history_events (type, section_id, note, occurred_at, native_event_id)
       VALUES (?, ?, ?, ?, ?)`,
      e.type,
      e.sectionId,
      e.note,
      e.occurredAt,
      e.nativeEventId
    );
  },

  async list(db: SQLiteDatabase, limit = 200): Promise<HistoryEvent[]> {
    const rows = await db.getAllAsync<HistoryRow>(
      'SELECT * FROM history_events ORDER BY occurred_at DESC, id DESC LIMIT ?',
      limit
    );
    return rows.map((r) => ({
      id: r.id,
      type: r.type,
      sectionId: r.section_id as SectionId | null,
      note: r.note,
      occurredAt: r.occurred_at,
      nativeEventId: r.native_event_id,
    }));
  },
};
