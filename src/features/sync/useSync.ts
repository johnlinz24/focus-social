import { useCallback, useEffect, useRef, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuthStore } from '@/features/auth';
import { syncQueue } from '@/core/db/queries';
import { MAX_SYNC_RETRIES, runSyncPass, supabaseRemote } from './syncEngine';

interface SyncStatus {
  isSyncing: boolean;
  lastSync: Date | null;
  pendingCount: number;
  error: string | null;
}

export function useSync() {
  const db = useSQLiteContext();
  const user = useAuthStore((state) => state.user);
  const session = useAuthStore((state) => state.session);
  const isSignedIn = Boolean(user && session);
  const [status, setStatus] = useState<SyncStatus>({
    isSyncing: false,
    lastSync: null,
    pendingCount: 0,
    error: null,
  });
  const isMounted = useRef(true);
  // In-flight flag lives in a ref so toggling it never changes processSyncQueue's identity
  // (that used to re-trigger the effect below and sync in an endless loop).
  const isSyncingRef = useRef(false);
  const syncInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (syncInterval.current) {
        clearInterval(syncInterval.current);
      }
    };
  }, []);

  const updateStatus = useCallback((partial: Partial<SyncStatus>) => {
    if (isMounted.current) {
      setStatus(prev => ({ ...prev, ...partial }));
    }
  }, []);

  const processSyncQueue = useCallback(async () => {
    if (!isSignedIn || isSyncingRef.current) return;

    isSyncingRef.current = true;
    updateStatus({ isSyncing: true, error: null });

    try {
      const { remaining, exhausted } = await runSyncPass(db, supabaseRemote, () => isMounted.current);
      for (const item of exhausted) {
        console.error(
          `Sync failed after ${MAX_SYNC_RETRIES} retries for ${item.table_name}:${item.record_id}`,
          item.last_error
        );
      }
      updateStatus({ lastSync: new Date(), pendingCount: remaining, isSyncing: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Sync failed';
      updateStatus({ error: errorMessage, isSyncing: false });
    } finally {
      isSyncingRef.current = false;
    }
  }, [db, isSignedIn, updateStatus]);

  const syncNow = useCallback(async () => {
    await processSyncQueue();
  }, [processSyncQueue]);

  const startAutoSync = useCallback((intervalMs = 5 * 60 * 1000) => {
    if (syncInterval.current) {
      clearInterval(syncInterval.current);
    }
    syncInterval.current = setInterval(() => {
      processSyncQueue();
    }, intervalMs);
    processSyncQueue();
  }, [processSyncQueue]);

  const stopAutoSync = useCallback(() => {
    if (syncInterval.current) {
      clearInterval(syncInterval.current);
      syncInterval.current = null;
    }
  }, []);

  useEffect(() => {
    if (isSignedIn) {
      void processSyncQueue();
    }
  }, [isSignedIn, processSyncQueue]);

  return {
    ...status,
    syncNow,
    startAutoSync,
    stopAutoSync,
  };
}

export function useOfflineQueue() {
  const db = useSQLiteContext();

  const enqueueChange = useCallback(async (
    tableName: string,
    recordId: string,
    operation: 'insert' | 'update' | 'delete',
    payload: object
  ) => {
    await syncQueue.enqueue(db, tableName, recordId, operation, payload);
  }, [db]);

  return { enqueueChange };
}