import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { persistStorage } from '@/core/storage/persistStorage';

export type ThemePreference = 'light' | 'dark' | 'system';
export type SyncFrequency = 'manual' | 'hourly' | 'daily' | 'weekly';

interface SettingsState {
  theme: ThemePreference;
  autoSync: boolean;
  syncFrequency: SyncFrequency;
  setTheme: (theme: ThemePreference) => void;
  setAutoSync: (enabled: boolean) => void;
  setSyncFrequency: (frequency: SyncFrequency) => void;
  resetSettings: () => void;
}

const initialState = {
  theme: 'system' as ThemePreference,
  autoSync: true,
  syncFrequency: 'daily' as SyncFrequency,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...initialState,
      setTheme: (theme) => set({ theme }),
      setAutoSync: (autoSync) => set({ autoSync }),
      setSyncFrequency: (syncFrequency) => set({ syncFrequency }),
      resetSettings: () => set(initialState),
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => persistStorage),
    }
  )
);
