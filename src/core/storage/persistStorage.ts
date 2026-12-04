import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export const persistStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      try {
        return typeof localStorage === 'undefined' ? null : localStorage.getItem(name);
      } catch {
        return null;
      }
    }

    try {
      return await AsyncStorage.getItem(name);
    } catch (err) {
      console.warn(`persistStorage: failed to get ${name}`, err);
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(name, value);
        }
      } catch {
        // Persistence can be unavailable in private or restricted browser contexts.
      }
      return;
    }

    try {
      await AsyncStorage.setItem(name, value);
    } catch (err) {
      console.warn(`persistStorage: failed to set ${name}`, err);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(name);
        }
      } catch {
        // Persistence can be unavailable in private or restricted browser contexts.
      }
      return;
    }

    try {
      await AsyncStorage.removeItem(name);
    } catch (err) {
      console.warn(`persistStorage: failed to remove ${name}`, err);
    }
  },
};
