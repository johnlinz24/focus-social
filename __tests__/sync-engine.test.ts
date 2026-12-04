import type { SQLiteDatabase } from 'expo-sqlite';

import type { SyncQueueRow } from '@/core/db/queries';
import { MAX_SYNC_RETRIES, runSyncPass, type SyncRemote } from '@/features/sync';

function row(id: number, retry_count: number, record_id = `rec-${id}`): SyncQueueRow {
  return {
    id,
    table_name: 'notes',
    record_id,
    operation: 'insert',
    payload: JSON.stringify({ id: record_id }),
    retry_count,
    last_error: null,
    created_at: '2026-12-04 00:00:00',
    updated_at: '2026-12-04 00:00:00',
  };
}

/** In-memory stand-in for the sync_queue table, driven through the real syncQueue SQL calls. */
function fakeDb(rows: SyncQueueRow[]) {
  const table = rows.map((r) => ({ ...r }));
  const db = {
    getAllAsync: jest.fn(async (_sql: string, limit: number) => table.slice(0, limit)),
    runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (sql.startsWith('DELETE FROM sync_queue WHERE id')) {
        const i = table.findIndex((r) => r.id === params[0]);
        if (i >= 0) table.splice(i, 1);
      } else if (sql.includes('retry_count = retry_count + 1')) {
        const r = table.find((x) => x.id === params[1]);
        if (r) {
          r.retry_count += 1;
          r.last_error = params[0] as string;
        }
      }
    }),
  };
  return { db: db as unknown as SQLiteDatabase, table };
}

describe('runSyncPass', () => {
  it('pushes pending rows and removes the ones that succeed', async () => {
    const { db, table } = fakeDb([row(1, 0), row(2, 0)]);
    const remote: SyncRemote = { apply: jest.fn(async () => {}) };

    const result = await runSyncPass(db, remote);

    expect(remote.apply).toHaveBeenCalledTimes(2);
    expect(table).toHaveLength(0);
    expect(result).toEqual({ pushed: 2, remaining: 0, exhausted: [] });
  });

  it('reports the row that just used up its retries, not whichever row is oldest', async () => {
    // Row 1 is older and healthy-but-failing for the first time; row 2 is on its last retry.
    const { db } = fakeDb([row(1, 0, 'older'), row(2, MAX_SYNC_RETRIES - 1, 'last-try')]);
    const remote: SyncRemote = {
      apply: jest.fn(async () => {
        throw new Error('network down');
      }),
    };

    const result = await runSyncPass(db, remote);

    expect(result.exhausted.map((r) => r.record_id)).toEqual(['last-try']);
    expect(result.remaining).toBe(2);
  });
});
