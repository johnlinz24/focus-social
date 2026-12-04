import type { SQLiteDatabase } from 'expo-sqlite';

import type { SectionId } from './catalog';

export interface BlockRule {
  sectionId: SectionId;
  blocked: boolean;
  note: string | null;
  blockedSince: string | null;
}

interface BlockRuleRow {
  section_id: string;
  blocked: number;
  note: string | null;
  blocked_since: string | null;
}

export const rulesRepo = {
  async getAll(db: SQLiteDatabase): Promise<BlockRule[]> {
    const rows = await db.getAllAsync<BlockRuleRow>(
      'SELECT section_id, blocked, note, blocked_since FROM block_rules'
    );
    return rows.map((r) => ({
      sectionId: r.section_id as SectionId,
      blocked: r.blocked === 1,
      note: r.note,
      blockedSince: r.blocked_since,
    }));
  },

  /** Turning on stamps `blocked_since` and saves `note` when given; turning off keeps the note. */
  async setBlocked(db: SQLiteDatabase, sectionId: SectionId, blocked: boolean, note?: string | null): Promise<void> {
    if (blocked) {
      await db.runAsync(
        `INSERT INTO block_rules (section_id, blocked, note, blocked_since, updated_at)
         VALUES (?1, 1, ?2, ?3, datetime('now'))
         ON CONFLICT(section_id) DO UPDATE SET
           blocked = 1,
           note = COALESCE(excluded.note, block_rules.note),
           blocked_since = excluded.blocked_since,
           updated_at = excluded.updated_at`,
        sectionId,
        note ?? null,
        new Date().toISOString()
      );
      return;
    }
    await db.runAsync(
      `INSERT INTO block_rules (section_id, blocked, updated_at)
       VALUES (?1, 0, datetime('now'))
       ON CONFLICT(section_id) DO UPDATE SET blocked = 0, updated_at = excluded.updated_at`,
      sectionId
    );
  },
};
