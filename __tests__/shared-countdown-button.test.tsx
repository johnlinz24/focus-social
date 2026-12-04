import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { CountdownButton } from '@/shared/ui/CountdownButton';

describe('CountdownButton', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('stays disabled with the seconds left until the wait is over', async () => {
    const onPress = jest.fn();
    await render(<CountdownButton seconds={10} label="Turn off anyway" onPress={onPress} />);

    const button = screen.getByRole('button');
    expect(screen.getByText('Turn off anyway (10s)')).toBeTruthy();
    expect(button).toBeDisabled();
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();

    for (let i = 0; i < 9; i++) await act(async () => jest.advanceTimersByTime(1000));
    expect(screen.getByText('Turn off anyway (1s)')).toBeTruthy();

    await act(async () => jest.advanceTimersByTime(1000));
    expect(screen.getByText('Turn off anyway')).toBeTruthy();
    expect(screen.getByRole('button')).toBeEnabled();
    fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
