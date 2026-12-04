import { useQuery } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import { historyRepo } from './historyRepo';

export const HISTORY_QUERY_KEY = ['history'] as const;

export function useHistory() {
  const db = useSQLiteContext();
  return useQuery({ queryKey: HISTORY_QUERY_KEY, queryFn: () => historyRepo.list(db) });
}
