import AsyncStorage from '@react-native-async-storage/async-storage';

const mockUnsubscribe = jest.fn();
const mockOnAuthStateChange = jest.fn(() => ({
  data: { subscription: { unsubscribe: mockUnsubscribe } },
}));
const mockGetSession = jest.fn(() => Promise.resolve({ data: { session: null } }));

jest.mock('@/core/supabase/client', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      onAuthStateChange: () => mockOnAuthStateChange(),
      signOut: jest.fn(() => Promise.resolve({ error: null })),
    },
  },
}));

// Import after the mock so the store binds to the mocked client.
import { useAuthStore } from '@/features/auth';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('useAuthStore', () => {
  beforeEach(async () => {
    mockOnAuthStateChange.mockClear();
    await AsyncStorage.clear();
  });

  it('subscribes to auth changes only once, however many times it is initialized', async () => {
    const { initializeAuth } = useAuthStore.getState();

    await Promise.all([initializeAuth(), initializeAuth()]);
    await initializeAuth();

    expect(mockOnAuthStateChange).toHaveBeenCalledTimes(1);
  });

  it('never writes session tokens to unencrypted storage', async () => {
    useAuthStore
      .getState()
      .setAuth(
        { id: 'user-1', email: 'a@example.com' },
        { access_token: 'secret-access', refresh_token: 'secret-refresh' }
      );
    await flush();

    const stored = await AsyncStorage.getItem('auth-storage');
    expect(stored).toContain('user-1');
    expect(stored).not.toContain('secret-access');
    expect(stored).not.toContain('secret-refresh');
  });
});
