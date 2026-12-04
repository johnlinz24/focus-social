import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { FocusBlocker } from 'focus-blocker';
import React from 'react';

import { useRules } from '@/features/rules';

const mock = FocusBlocker as unknown as { setPolicy: jest.Mock; getStatus: jest.Mock };

const table = new Map<string, { section_id: string; blocked: number; note: string | null; blocked_since: string | null }>();
const history: unknown[][] = [];
const mockDb = {
  getAllAsync: jest.fn(async () => [...table.values()]),
  runAsync: jest.fn(async (sql: string, ...p: unknown[]) => {
    if (sql.includes('history_events')) {
      history.push(p);
    } else if (sql.includes('blocked_since')) {
      const [id, note] = p as [string, string | null];
      table.set(id, { section_id: id, blocked: 1, note: note ?? table.get(id)?.note ?? null, blocked_since: 'now' });
    } else {
      const prev = table.get(p[0] as string)!;
      table.set(prev.section_id, { ...prev, blocked: 0 });
    }
  }),
};

jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));

const session = { setId: 's', setName: 'Study', workMs: 1, breakMs: 1, laps: 1, activeElapsedMs: 0, capturedAtMs: 0, paused: false, blockMessages: true };

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useRules', () => {
  beforeEach(() => {
    table.clear();
    history.length = 0;
    jest.clearAllMocks();
  });

  it('block saves the note and pushes a new policy', async () => {
    const { result } = await renderHook(() => useRules(), { wrapper });
    await act(() => result.current.block('instagram.reels', 'sleep'));

    await waitFor(() => expect(result.current.rules['instagram.reels']?.blocked).toBe(true));
    const policy = JSON.parse(mock.setPolicy.mock.calls.at(-1)[0]);
    expect(policy.normalBlocks).toEqual([{ sectionId: 'instagram.reels', note: 'sleep' }]);
  });

  it('unblock records rule_disabled with the note', async () => {
    table.set('x.foryou', { section_id: 'x.foryou', blocked: 1, note: 'breakfast', blocked_since: 'then' });
    const { result } = await renderHook(() => useRules(), { wrapper });
    await waitFor(() => expect(result.current.rules['x.foryou']?.blocked).toBe(true));

    await act(() => result.current.unblock('x.foryou'));

    expect(history).toEqual([['rule_disabled', 'x.foryou', 'breakfast', expect.any(Number), null]]);
    expect(JSON.parse(mock.setPolicy.mock.calls.at(-1)[0]).normalBlocks).toEqual([]);
  });

  it('is locked during a session: block rejects and the policy is not touched', async () => {
    mock.getStatus.mockReturnValue({ accessibilityEnabled: true, notificationsGranted: true, batteryUnrestricted: true, session, nowMs: 0 });
    const { result } = await renderHook(() => useRules(), { wrapper });
    await waitFor(() => expect(result.current.locked).toBe(true));

    await expect(result.current.block('instagram.reels', null)).rejects.toThrow('locked');
    expect(mock.setPolicy).not.toHaveBeenCalled();
    expect(table.size).toBe(0);
    mock.getStatus.mockReset();
  });
});
