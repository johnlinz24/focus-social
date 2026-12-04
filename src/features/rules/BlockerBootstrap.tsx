import { useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { addStatusListener, setPolicy } from '@/core/blocker';
import { drainNativeEvents, HISTORY_QUERY_KEY } from '@/features/history';

import { compilePolicy } from './policy';
import { rulesRepo } from './rulesRepo';

/**
 * Keeps native in step with the database: sends the policy once at start (native may have been reinstalled or
 * cleared) and moves native's event log into history at start, on returning to the app and on session changes.
 */
export function BlockerBootstrap() {
  const db = useSQLiteContext();
  const client = useQueryClient();

  useEffect(() => {
    const drain = () => {
      void drainNativeEvents(db)
        .then((n) => (n > 0 ? client.invalidateQueries({ queryKey: HISTORY_QUERY_KEY }) : undefined))
        .catch((err) => console.warn('BlockerBootstrap: drain failed', err));
    };

    void rulesRepo
      .getAll(db)
      .then((rules) => setPolicy(compilePolicy(rules)))
      .catch((err) => console.warn('BlockerBootstrap: policy push failed', err));
    drain();

    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') drain();
    });
    const native = addStatusListener(drain);
    return () => {
      app.remove();
      native.remove();
    };
  }, [client, db]);

  return null;
}
