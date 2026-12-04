import { useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { migrateDatabase } from '@/core/db/migrations';

export function useDatabase() {
  const db = useSQLiteContext();
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        await migrateDatabase(db);
        if (mounted) setIsReady(true);
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err : new Error('Database initialization failed'));
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, [db]);

  return { db, isReady, error };
}