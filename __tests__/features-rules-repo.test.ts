import type { SQLiteDatabase } from 'expo-sqlite';

import { rulesRepo } from '@/features/rules';

interface Row {
  section_id: string;
  blocked: number;
  note: string | null;
  blocked_since: string | null;
}

/** In-memory stand-in for block_rules, driven by the SQL rulesRepo sends. */
function fakeDb() {
  const table = new Map<string, Row>();
  const db = {
    getAllAsync: jest.fn(async () => [...table.values()]),
    runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (sql.includes('INSERT INTO block_rules') && sql.includes('blocked_since')) {
        // turn on: (section_id, note, blocked_since)
        const [id, note, since] = params as [string, string | null, string];
        const prev = table.get(id);
        table.set(id, { section_id: id, blocked: 1, note: note ?? prev?.note ?? null, blocked_since: since });
      } else if (sql.includes('INSERT INTO block_rules')) {
        // turn off: (section_id)
        const [id] = params as [string];
        const prev = table.get(id);
        table.set(id, { section_id: id, blocked: 0, note: prev?.note ?? null, blocked_since: prev?.blocked_since ?? null });
      }
    }),
  };
  return { db: db as unknown as SQLiteDatabase & typeof db, table };
}

describe('rulesRepo', () => {
  it('turning a block off keeps its note', async () => {
    const { db } = fakeDb();
    await rulesRepo.setBlocked(db, 'instagram.reels', true, 'sleep');
    await rulesRepo.setBlocked(db, 'instagram.reels', false);

    expect(await rulesRepo.getAll(db)).toEqual([
      { sectionId: 'instagram.reels', blocked: false, note: 'sleep', blockedSince: expect.any(String) },
    ]);
  });

  it('turning a block on without a note keeps the earlier note', async () => {
    const { db } = fakeDb();
    await rulesRepo.setBlocked(db, 'x.foryou', true, 'breakfast');
    await rulesRepo.setBlocked(db, 'x.foryou', false);
    await rulesRepo.setBlocked(db, 'x.foryou', true);

    const [rule] = await rulesRepo.getAll(db);
    expect(rule).toMatchObject({ blocked: true, note: 'breakfast' });
  });

  it('uses upserts so a rule row is never duplicated', async () => {
    const { db } = fakeDb();
    await rulesRepo.setBlocked(db, 'x.foryou', true, null);
    await rulesRepo.setBlocked(db, 'x.foryou', false);
    for (const call of db.runAsync.mock.calls) {
      expect(call[0]).toContain('ON CONFLICT(section_id) DO UPDATE');
    }
  });
});
