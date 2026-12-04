import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { FocusBlocker } from 'focus-blocker';

import { drainEvents, setPolicy, startSession, useBlockerStatus } from '@/core/blocker';

const mock = FocusBlocker as unknown as {
  setPolicy: jest.Mock;
  startSession: jest.Mock;
  getStatus: jest.Mock;
  drainEvents: jest.Mock;
  __emit: (s: unknown) => void;
};

describe('core/blocker', () => {
  beforeEach(() => jest.clearAllMocks());

  it('setPolicy sends the policy as JSON', async () => {
    const policy = { version: 1, apps: [], sections: [], normalBlocks: [] };
    await setPolicy(policy);
    expect(mock.setPolicy).toHaveBeenCalledWith(JSON.stringify(policy));
  });

  it('startSession passes the set through unchanged', async () => {
    await startSession({ id: 'study', name: 'Study', workMinutes: 50, breakMinutes: 10, laps: 3, blockMessages: true });
    expect(mock.startSession).toHaveBeenCalledWith('study', 'Study', 50, 10, 3, true);
  });

  it('drainEvents returns what native logged', async () => {
    const e = { id: 'a', type: 'bypass', sectionId: 'instagram.reels', note: null, setName: null, lap: null, at: 1 };
    mock.drainEvents.mockReturnValueOnce([e]);
    expect(await drainEvents()).toEqual([e]);
  });

  it('useBlockerStatus re-reads when the app comes back to the front and follows native changes', async () => {
    let onChange: ((s: AppStateStatus) => void) | undefined;
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, cb) => {
      onChange = cb as (s: AppStateStatus) => void;
      return { remove: jest.fn() } as ReturnType<typeof AppState.addEventListener>;
    });

    const { result } = await renderHook(() => useBlockerStatus());
    expect(mock.getStatus).toHaveBeenCalledTimes(1);
    expect(result.current.status?.accessibilityEnabled).toBe(true);

    mock.getStatus.mockClear();
    mock.getStatus.mockReturnValueOnce({ accessibilityEnabled: false, notificationsGranted: true, batteryUnrestricted: true, session: null, nowMs: 5 });
    await act(async () => onChange?.('active'));
    expect(mock.getStatus).toHaveBeenCalledTimes(1);
    expect(result.current.status?.accessibilityEnabled).toBe(false);

    const session = { setId: 's', setName: 'Study', workMs: 1, breakMs: 1, laps: 1, activeElapsedMs: 0, capturedAtMs: 0, paused: false, blockMessages: true };
    await act(async () => mock.__emit({ accessibilityEnabled: true, notificationsGranted: true, batteryUnrestricted: true, session, nowMs: 9 }));
    expect(result.current.status?.session?.setName).toBe('Study');
    spy.mockRestore();
  });
});
