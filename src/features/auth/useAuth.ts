import { useAuthStore } from './authStore';
import { supabase } from '@/core/supabase/client';

export function useAuth() {
  // Auth is initialized once by AuthBootstrap in app/_layout.tsx; this hook only reads.
  const { user, session, isLoading, isAuthenticated, signIn, signUp, signOut, setLoading } = useAuthStore();

  return {
    user,
    session,
    isLoading,
    isAuthenticated,
    signIn,
    signUp,
    signOut,
    setLoading,
  };
}

export function useRequireAuth() {
  const { user, isLoading, isAuthenticated } = useAuth();

  return {
    user,
    isLoading,
    isAuthenticated,
    isReady: !isLoading,
  };
}

export function useSupabase() {
  return supabase;
}