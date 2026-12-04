import { useSyncExternalStore } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';
import { useSettingsStore } from '@/core/preferences/settingsStore';

const noopSubscribe = () => () => {};

/**
 * Hydration-safe web color scheme hook that respects the persisted theme preference.
 * Returns 'light' during static rendering and the first client render, then the real scheme.
 */
export function useColorScheme(): 'light' | 'dark' {
  const hasHydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const preference = useSettingsStore((state) => state.theme);
  const systemScheme = useRNColorScheme();

  if (!hasHydrated) {
    return 'light';
  }

  if (preference === 'light' || preference === 'dark') {
    return preference;
  }

  return systemScheme === 'dark' ? 'dark' : 'light';
}
