import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { FocusBlocker } from 'focus-blocker';
import React from 'react';

import { RulesScreen } from '@/features/rules';

const mock = FocusBlocker as unknown as { getStatus: jest.Mock };

const mockRows = new Map<string, { section_id: string; blocked: number; note: string | null; blocked_since: string | null }>();
const mockDb = {
  getAllAsync: jest.fn(async () => [...mockRows.values()]),
  runAsync: jest.fn(async () => {}),
};
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => mockDb }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

async function renderScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  await render(
    <QueryClientProvider client={client}>
      <RulesScreen />
    </QueryClientProvider>
  );
}

const idle = { accessibilityEnabled: true, notificationsGranted: true, batteryUnrestricted: true, session: null, nowMs: 0 };

describe('RulesScreen', () => {
  beforeEach(() => {
    mockRows.clear();
    mock.getStatus.mockReturnValue(idle);
  });

  it('turning Reels on asks why', async () => {
    await renderScreen();
    fireEvent.press(screen.getByRole('switch', { name: 'Block Instagram Reels' }));
    expect(await screen.findByText('Why are you blocking this?')).toBeTruthy();
  });

  it('turning a block off shows the note left when blocking it', async () => {
    mockRows.set('instagram.reels', {
      section_id: 'instagram.reels',
      blocked: 1,
      note: 'I lose an hour every night.',
      blocked_since: '2026-12-04T20:00:00.000Z',
    });
    await renderScreen();
    const sw = await screen.findByRole('switch', { name: 'Block Instagram Reels', checked: true });
    fireEvent.press(sw);

    expect(await screen.findByText(/^You blocked Reels on /)).toBeTruthy();
    expect(screen.getAllByText('I lose an hour every night.').length).toBeGreaterThan(0);
    expect(screen.getByText('Turn off anyway (10s)')).toBeTruthy();
  });

  it('locks every switch during a focus session', async () => {
    mock.getStatus.mockReturnValue({
      ...idle,
      session: { setId: 's', setName: 'Study', workMs: 1, breakMs: 1, laps: 1, activeElapsedMs: 0, capturedAtMs: 0, paused: false, blockMessages: true },
    });
    await renderScreen();
    await waitFor(() => expect(screen.getByText('Rules are locked until the focus session ends.')).toBeTruthy());
    for (const sw of screen.getAllByRole('switch')) expect(sw).toBeDisabled();
  });
});
