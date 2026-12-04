import { act, renderHook } from '@testing-library/react-native';

const mockGetAllAsync = jest.fn(async () => []);
const mockDb = { getAllAsync: mockGetAllAsync, runAsync: jest.fn(async () => {}) };

jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('@/core/supabase/client', () => ({
  isSupabaseConfigured: true,
  supabase: { from: jest.fn(), auth: {} },
}));

import { useAuthStore } from '@/features/auth';
import { useSync } from '@/features/sync';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('useSync', () => {
  beforeEach(() => {
    mockGetAllAsync.mockClear();
    useAuthStore.getState().setAuth(
      { id: 'user-1', email: 'a@example.com' },
      { access_token: 'a', refresh_token: 'r' }
    );
  });

  it('runs a single sync pass when signed in, then stays idle', async () => {
    const { result, unmount } = await renderHook(() => useSync());

    await act(async () => {
      await wait(100);
    });

    // One pass reads the queue twice: the batch, then the remaining count.
    expect(mockGetAllAsync).toHaveBeenCalledTimes(2);
    expect(result.current.isSyncing).toBe(false);
    expect(result.current.lastSync).not.toBeNull();
    await unmount();
  });
});
