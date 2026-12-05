import { fireEvent, render, screen } from '@testing-library/react-native';
import { FocusBlocker } from 'focus-blocker';
import React from 'react';

import { TimerAlertSettings } from '@/features/settings';

const mock = FocusBlocker as unknown as { setAlertStyle: jest.Mock; testAlert: jest.Mock };

describe('TimerAlertSettings', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows the saved choice', async () => {
    await render(<TimerAlertSettings sound="notification" vibration="long" />);
    expect(screen.getByRole('radio', { name: 'Notification sound', checked: true })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Long', checked: true })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Alarm', checked: false })).toBeTruthy();
  });

  it('picking a sound or vibration saves it with the other choice', async () => {
    await render(<TimerAlertSettings sound="notification" vibration="long" />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Alarm' }));
    expect(mock.setAlertStyle).toHaveBeenLastCalledWith('alarm', 'long');
    expect(screen.getByRole('radio', { name: 'Alarm', checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Short' }));
    expect(mock.setAlertStyle).toHaveBeenLastCalledWith('alarm', 'short');
  });

  it('Test plays the alert, and is off when nothing would play', async () => {
    await render(<TimerAlertSettings sound="none" vibration="short" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Test alert' }));
    expect(mock.testAlert).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('radio', { name: 'Off' }));
    expect(screen.getByText('Nothing plays when the timer ends.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Test alert', disabled: true })).toBeTruthy();
  });
});
