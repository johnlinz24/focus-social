import type { SQLiteDatabase } from 'expo-sqlite';

import { syncQueue, type SyncQueueRow } from '@/core/db/queries';
import { supabase } from '@/core/supabase/client';

export const MAX_SYNC_RETRIES = 3;
const BATCH_SIZE = 50;

/** Where queued changes are pushed. Must throw when a change is not applied. */
export interface SyncRemote {
  apply(row: SyncQueueRow, payload: unknown): Promise<void>;
}

export interface SyncPassResult {
  pushed: number;
  remaining: number;
  /** Rows that failed on this pass and have now reached MAX_SYNC_RETRIES. */
  exhausted: SyncQueueRow[];
}

/** Pushes one batch of the offline queue to the remote, oldest first. */
export async function runSyncPass(
  db: SQLiteDatabase,
  remote: SyncRemote,
  shouldContinue: () => boolean = () => true
): Promise<SyncPassResult> {
  const pending = await syncQueue.getPending(db, BATCH_SIZE);
  const exhausted: SyncQueueRow[] = [];
  let pushed = 0;

  for (const item of pending) {
    if (!shouldContinue()) break;

    try {
      await remote.apply(item, JSON.parse(item.payload));
      await syncQueue.markSuccess(db, item.id);
      pushed += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      await syncQueue.incrementRetry(db, item.id, message);
      if (item.retry_count + 1 >= MAX_SYNC_RETRIES) {
        exhausted.push({ ...item, retry_count: item.retry_count + 1, last_error: message });
      }
    }
  }

  const remaining = (await syncQueue.getPending(db, BATCH_SIZE)).length;
  return { pushed, remaining, exhausted };
}

/** Supabase adapter. supabase-js returns `{ error }` instead of throwing, so surface it here. */
export const supabaseRemote: SyncRemote = {
  async apply(row, payload) {
    const table = supabase.from(row.table_name);
    const { error } =
      row.operation === 'insert'
        ? await table.insert(payload as object)
        : row.operation === 'update'
          ? await table.update(payload as object).eq('id', row.record_id)
          : await table.delete().eq('id', row.record_id);
    if (error) throw new Error(error.message);
  },
};
