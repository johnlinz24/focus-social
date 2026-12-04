import type { SQLiteDatabase } from 'expo-sqlite';
import { migrateDatabase, resetDatabase } from '@/core/db/migrations';
import { SCHEMA, SCHEMA_VERSION } from '@/core/db/schema';

function createMockDb(userVersion: number) {
  return {
    getFirstAsync: jest.fn().mockResolvedValue({ user_version: userVersion }),
    execAsync: jest.fn().mockResolvedValue(undefined),
  } as unknown as SQLiteDatabase & {
    getFirstAsync: jest.Mock;
    execAsync: jest.Mock;
  };
}

describe('db/migrations', () => {
  it('applies full schema on a fresh database (version 0)', async () => {
    const db = createMockDb(0);
    await migrateDatabase(db);

    expect(db.execAsync).toHaveBeenCalledWith(SCHEMA);
    expect(db.execAsync).toHaveBeenCalledWith(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });

  it('skips migrations when already at current schema version', async () => {
    const db = createMockDb(SCHEMA_VERSION);
    await migrateDatabase(db);

    expect(db.execAsync).not.toHaveBeenCalled();
  });

  it('drops tables and re-applies schema on resetDatabase', async () => {
    const db = createMockDb(SCHEMA_VERSION);
    await resetDatabase(db);

    expect(db.execAsync).toHaveBeenCalledWith(expect.stringContaining('DROP TABLE IF EXISTS sync_queue'));
    expect(db.execAsync).toHaveBeenCalledWith(SCHEMA);
    expect(db.execAsync).toHaveBeenCalledWith(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
});
