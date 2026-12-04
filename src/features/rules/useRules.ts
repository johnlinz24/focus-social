import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo } from 'react';

import { setPolicy, useBlockerStatus } from '@/core/blocker';
import { HISTORY_QUERY_KEY, historyRepo } from '@/features/history';

import type { SectionId } from './catalog';
import { compilePolicy } from './policy';
import { rulesRepo, type BlockRule } from './rulesRepo';

export const RULES_QUERY_KEY = ['rules'] as const;

export function useRules() {
  const db = useSQLiteContext();
  const client = useQueryClient();
  const { status } = useBlockerStatus();
  const locked = status?.session != null;

  const query = useQuery({ queryKey: RULES_QUERY_KEY, queryFn: () => rulesRepo.getAll(db) });

  const rules = useMemo(() => {
    const out: Partial<Record<SectionId, BlockRule>> = {};
    for (const r of query.data ?? []) out[r.sectionId] = r;
    return out;
  }, [query.data]);

  const apply = useCallback(async () => {
    const all = await rulesRepo.getAll(db);
    client.setQueryData(RULES_QUERY_KEY, all);
    await setPolicy(compilePolicy(all));
  }, [client, db]);

  const block = useCallback(
    async (id: SectionId, note: string | null) => {
      if (locked) throw new Error('Rules are locked while a focus session runs');
      await rulesRepo.setBlocked(db, id, true, note);
      await apply();
    },
    [apply, db, locked]
  );

  const unblock = useCallback(
    async (id: SectionId) => {
      if (locked) throw new Error('Rules are locked while a focus session runs');
      const note = rules[id]?.note ?? null;
      await rulesRepo.setBlocked(db, id, false);
      await historyRepo.add(db, { type: 'rule_disabled', sectionId: id, note, occurredAt: Date.now(), nativeEventId: null });
      await client.invalidateQueries({ queryKey: HISTORY_QUERY_KEY });
      await apply();
    },
    [apply, client, db, locked, rules]
  );

  return { rules, locked, isLoading: query.isLoading, block, unblock };
}
