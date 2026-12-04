import type { SQLiteDatabase } from 'expo-sqlite';
import { migrateDatabase, resetDatabase } from '@/core/db/migrations';
import { MIGRATIONS, SCHEMA, SCHEMA_VERSION } from '@/core/db/schema';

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

  it('migrates a version 1 database to version 2 with the block rules and history tables', async () => {
    const db = createMockDb(1);
    await migrateDatabase(db);

    const sql = db.execAsync.mock.calls.map((c) => c[0] as string);
    expect(SCHEMA_VERSION).toBe(2);
    expect(MIGRATIONS[2]).toBeDefined();
    expect(sql).toContainEqual(expect.stringContaining('CREATE TABLE IF NOT EXISTS block_rules'));
    expect(sql).toContainEqual(expect.stringContaining('CREATE TABLE IF NOT EXISTS history_events'));
    expect(sql).not.toContainEqual(expect.stringContaining('CREATE TABLE IF NOT EXISTS sync_queue'));
    expect(sql[sql.length - 1]).toBe('PRAGMA user_version = 2');
  });

  it('the full schema includes the version 2 tables', () => {
    expect(SCHEMA).toContain('CREATE TABLE IF NOT EXISTS block_rules');
    expect(SCHEMA).toContain('CREATE TABLE IF NOT EXISTS history_events');
  });

  it('resetDatabase drops the block rules and history tables too', async () => {
    const db = createMockDb(SCHEMA_VERSION);
    await resetDatabase(db);

    const dropped = db.execAsync.mock.calls[0][0] as string;
    expect(dropped).toContain('DROP TABLE IF EXISTS block_rules');
    expect(dropped).toContain('DROP TABLE IF EXISTS history_events');
  });
});
