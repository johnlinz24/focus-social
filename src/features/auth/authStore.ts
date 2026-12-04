import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { persistStorage } from '@/core/storage/persistStorage';
import { isSupabaseConfigured, supabase } from '@/core/supabase/client';

interface AuthState {
  user: { id: string; email: string } | null;
  session: { access_token: string; refresh_token: string } | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setAuth: (user: AuthState['user'], session: AuthState['session']) => void;
  clearAuth: () => void;
  setLoading: (loading: boolean) => void;
  initializeAuth: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

// One auth bootstrap per app run: repeated calls share it instead of stacking
// onAuthStateChange listeners.
let initPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      isLoading: true,
      isAuthenticated: false,

      setAuth: (user, session) => {
        set({ user, session, isAuthenticated: !!user, isLoading: false });
      },

      clearAuth: () => {
        set({ user: null, session: null, isAuthenticated: false, isLoading: false });
      },

      setLoading: (loading) => set({ isLoading: loading }),

      initializeAuth: () => {
        if (!initPromise) {
          initPromise = (async () => {
            if (!isSupabaseConfigured) {
              set({ isLoading: false });
              return;
            }

            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
              get().setAuth(
                { id: session.user.id, email: session.user.email ?? '' },
                { access_token: session.access_token, refresh_token: session.refresh_token }
              );
            } else {
              set({ isLoading: false });
            }

            supabase.auth.onAuthStateChange((_event, session) => {
              if (session?.user) {
                get().setAuth(
                  { id: session.user.id, email: session.user.email ?? '' },
                  { access_token: session.access_token, refresh_token: session.refresh_token }
                );
              } else {
                get().clearAuth();
              }
            });
          })().catch((error) => {
            initPromise = null; // allow a retry after a failed bootstrap
            throw error;
          });
        }
        return initPromise;
      },

      signIn: async (email, password) => {
        if (!isSupabaseConfigured) {
          return { error: new Error('Supabase is not configured. Add credentials to .env.') };
        }

        set({ isLoading: true });
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          set({ isLoading: false });
          return { error };
        }
        if (data.session?.user) {
          get().setAuth(
            { id: data.session.user.id, email: data.session.user.email ?? '' },
            { access_token: data.session.access_token, refresh_token: data.session.refresh_token }
          );
        }
        return { error: null };
      },

      signUp: async (email, password) => {
        if (!isSupabaseConfigured) {
          return { error: new Error('Supabase is not configured. Add credentials to .env.') };
        }

        set({ isLoading: true });
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) {
          set({ isLoading: false });
          return { error };
        }
        if (data.session?.user) {
          get().setAuth(
            { id: data.session.user.id, email: data.session.user.email ?? '' },
            { access_token: data.session.access_token, refresh_token: data.session.refresh_token }
          );
        }
        return { error: null };
      },

      signOut: async () => {
        if (!isSupabaseConfigured) {
          get().clearAuth();
          return;
        }

        await supabase.auth.signOut();
        get().clearAuth();
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => persistStorage),
      // Tokens stay in memory; the Supabase client keeps the real session in SecureStore
      // (native). Only the non-secret profile is persisted here.
      partialize: (state) => ({ user: state.user }),
      // v0 persisted tokens; drop them from storage written by older builds.
      version: 1,
      migrate: (persisted) => ({
        user: (persisted as Partial<AuthState> | undefined)?.user ?? null,
      }),
    }
  )
);
