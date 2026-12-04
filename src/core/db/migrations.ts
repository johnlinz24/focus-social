import { SQLiteDatabase } from 'expo-sqlite';
import { MIGRATIONS, SCHEMA, SCHEMA_VERSION } from './schema';

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = result?.user_version ?? 0;

  if (currentVersion === 0) {
    await db.execAsync(SCHEMA);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    return;
  }

  if (currentVersion >= SCHEMA_VERSION) {
    return;
  }

  for (let version = currentVersion + 1; version <= SCHEMA_VERSION; version++) {
    const migration = MIGRATIONS[version];
    if (migration) {
      const statements = migration
        .split(';')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      for (const stmt of statements) {
        await db.execAsync(stmt + ';');
      }
    }
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}

export async function resetDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    DROP TABLE IF EXISTS sync_queue;
    DROP TABLE IF EXISTS block_rules;
    DROP TABLE IF EXISTS history_events;
  `);

  await db.execAsync(SCHEMA);
  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}
