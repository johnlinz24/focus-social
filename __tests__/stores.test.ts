import { useSettingsStore } from '@/core/preferences/settingsStore';
import { showToast, useToastStore } from '@/shared/ui/toastStore';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: {
    Success: 'success',
    Error: 'error',
  },
}));

describe('useSettingsStore', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetSettings();
  });

  it('defaults to system theme and autoSync enabled', () => {
    const state = useSettingsStore.getState();
    expect(state.theme).toBe('system');
    expect(state.autoSync).toBe(true);
    expect(state.syncFrequency).toBe('daily');
  });

  it('updates and resets preferences', () => {
    useSettingsStore.getState().setTheme('dark');
    useSettingsStore.getState().setAutoSync(false);
    useSettingsStore.getState().setSyncFrequency('hourly');

    expect(useSettingsStore.getState().theme).toBe('dark');
    expect(useSettingsStore.getState().autoSync).toBe(false);
    expect(useSettingsStore.getState().syncFrequency).toBe('hourly');

    useSettingsStore.getState().resetSettings();
    expect(useSettingsStore.getState().theme).toBe('system');
    expect(useSettingsStore.getState().autoSync).toBe(true);
  });
});

describe('useToastStore', () => {
  beforeEach(() => {
    useToastStore.getState().hide();
  });

  it('shows and hides toast messages', () => {
    showToast('Saved changes', 'success');
    const state = useToastStore.getState();
    expect(state.message).toBe('Saved changes');
    expect(state.type).toBe('success');
    expect(state.id).toBeGreaterThan(0);

    useToastStore.getState().hide();
    expect(useToastStore.getState().message).toBeNull();
  });
});
