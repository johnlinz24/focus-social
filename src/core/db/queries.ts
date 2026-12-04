import { SQLiteDatabase } from 'expo-sqlite';

export interface SyncQueueRow {
  id: number;
  table_name: string;
  record_id: string;
  operation: 'insert' | 'update' | 'delete';
  payload: string;
  retry_count: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export const syncQueue = {
  async enqueue(
    db: SQLiteDatabase,
    tableName: string,
    recordId: string,
    operation: 'insert' | 'update' | 'delete',
    payload: object
  ): Promise<void> {
    await db.runAsync(
      `INSERT INTO sync_queue (table_name, record_id, operation, payload)
       VALUES (?, ?, ?, ?)`,
      tableName,
      recordId,
      operation,
      JSON.stringify(payload)
    );
  },

  async getPending(db: SQLiteDatabase, limit = 50): Promise<SyncQueueRow[]> {
    return db.getAllAsync<SyncQueueRow>(
      `SELECT * FROM sync_queue ORDER BY created_at ASC, id ASC LIMIT ?`,
      limit
    );
  },

  async markSuccess(db: SQLiteDatabase, id: number): Promise<void> {
    await db.runAsync(`DELETE FROM sync_queue WHERE id = ?`, id);
  },

  async incrementRetry(db: SQLiteDatabase, id: number, errorMessage: string): Promise<void> {
    await db.runAsync(
      `UPDATE sync_queue
       SET retry_count = retry_count + 1,
           last_error = ?,
           updated_at = datetime('now')
       WHERE id = ?`,
      errorMessage,
      id
    );
  },

  async clear(db: SQLiteDatabase): Promise<void> {
    await db.runAsync(`DELETE FROM sync_queue`);
  },
};
