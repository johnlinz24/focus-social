import type { SQLiteDatabase } from 'expo-sqlite';
import { FocusBlocker } from 'focus-blocker';

import { drainNativeEvents, historyText } from '@/features/history';

const mock = FocusBlocker as unknown as { drainEvents: jest.Mock };

function fakeDb() {
  const rows: { type: string; section_id: string | null; note: string | null; occurred_at: number; native_event_id: string | null }[] = [];
  const db = {
    runAsync: jest.fn(async (sql: string, ...p: unknown[]) => {
      const [type, section_id, note, occurred_at, native_event_id] = p as [string, string | null, string | null, number, string | null];
      if (sql.includes('INSERT OR IGNORE') && native_event_id && rows.some((r) => r.native_event_id === native_event_id)) return;
      rows.push({ type, section_id, note, occurred_at, native_event_id });
    }),
  };
  return { db: db as unknown as SQLiteDatabase, rows };
}

const events = [
  { id: 'e1', type: 'bypass', sectionId: 'instagram.reels', note: 'sleep', setName: null, lap: null, at: 100 },
  { id: 'e2', type: 'session_completed', sectionId: null, note: null, setName: 'Study', lap: 3, at: 200 },
];

describe('drainNativeEvents', () => {
  it('draining the same events twice leaves one row each', async () => {
    const { db, rows } = fakeDb();
    mock.drainEvents.mockReturnValueOnce(events).mockReturnValueOnce(events);

    expect(await drainNativeEvents(db)).toBe(2);
    await drainNativeEvents(db);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({ type: 'bypass', section_id: 'instagram.reels', note: 'sleep', occurred_at: 100, native_event_id: 'e1' });
    expect(rows[1].note).toBe('Finished Study, 3 laps');
  });

  it('writes session events as readable text', () => {
    expect(historyText({ type: 'session_completed', setName: 'Study', lap: 1, note: null })).toBe('Finished Study, 1 lap');
    expect(historyText({ type: 'session_ended_early', setName: 'Exercise', lap: 1, note: null })).toBe('Ended Exercise early, lap 1');
    expect(historyText({ type: 'bypass', setName: null, lap: null, note: 'x' })).toBe('x');
  });
});
