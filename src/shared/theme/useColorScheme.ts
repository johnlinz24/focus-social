import { useColorScheme as useRNColorScheme } from 'react-native';
import { useSettingsStore } from '@/core/preferences/settingsStore';

/**
 * Resolves the active color scheme from the persisted user preference
 * (`light` | `dark` | `system`) falling back to the OS setting.
 */
export function useColorScheme(): 'light' | 'dark' {
  const preference = useSettingsStore((state) => state.theme);
  const systemScheme = useRNColorScheme();

  if (preference === 'light' || preference === 'dark') {
    return preference;
  }

  return systemScheme === 'dark' ? 'dark' : 'light';
}
