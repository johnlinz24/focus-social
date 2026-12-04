import * as Haptics from 'expo-haptics';
import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string | null;
  type: ToastType;
  show: (message: string, type?: ToastType) => void;
  hide: () => void;
}

export const useToastStore = create<ToastState>((set, get) => ({
  id: 0,
  message: null,
  type: 'success',
  show: (message, type = 'success') => {
    set({ id: get().id + 1, message, type });
    if (type === 'success') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (type === 'error') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
  },
  hide: () => set({ message: null }),
}));

/** Show a brief toast with matching haptic, e.g. showToast('Changes saved'). */
export function showToast(message: string, type: ToastType = 'success') {
  useToastStore.getState().show(message, type);
}
