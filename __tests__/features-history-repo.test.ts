import type { SQLiteDatabase } from 'expo-sqlite';

import { historyRepo } from '@/features/history';

interface Row {
  id: number;
  type: string;
  section_id: string | null;
  note: string | null;
  occurred_at: number;
  native_event_id: string | null;
}

function fakeDb() {
  const table: Row[] = [];
  const db = {
    runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      const [type, section_id, note, occurred_at, native_event_id] = params as [
        string, string | null, string | null, number, string | null,
      ];
      const ignore = sql.includes('INSERT OR IGNORE');
      if (ignore && native_event_id !== null && table.some((r) => r.native_event_id === native_event_id)) return;
      table.push({ id: table.length + 1, type, section_id, note, occurred_at, native_event_id });
    }),
    getAllAsync: jest.fn(async (_sql: string, limit: number) =>
      [...table].sort((a, b) => b.occurred_at - a.occurred_at).slice(0, limit)
    ),
  };
  return { db: db as unknown as SQLiteDatabase & typeof db, table };
}

describe('historyRepo', () => {
  it('adding the same native event twice leaves one row', async () => {
    const { db, table } = fakeDb();
    const e = { type: 'bypass' as const, sectionId: 'instagram.reels' as const, note: null, occurredAt: 1, nativeEventId: 'n1' };
    await historyRepo.add(db, e);
    await historyRepo.add(db, e);

    expect(db.runAsync.mock.calls[0][0]).toContain('INSERT OR IGNORE');
    expect(table).toHaveLength(1);
  });

  it('lists newest first, mapped to camelCase', async () => {
    const { db } = fakeDb();
    await historyRepo.add(db, { type: 'rule_disabled', sectionId: 'x.foryou', note: 'a', occurredAt: 10, nativeEventId: null });
    await historyRepo.add(db, { type: 'session_completed', sectionId: null, note: 'Finished Study, 3 laps', occurredAt: 20, nativeEventId: 'n2' });

    const list = await historyRepo.list(db);
    expect(list.map((e) => e.occurredAt)).toEqual([20, 10]);
    expect(list[1]).toEqual({ id: 1, type: 'rule_disabled', sectionId: 'x.foryou', note: 'a', occurredAt: 10, nativeEventId: null });
  });
});
