import { blockerHealth, type BlockerStatus } from '@/core/blocker';

const base: BlockerStatus = {
  accessibilityEnabled: true,
  blockerRunning: true,
  notificationsGranted: true,
  batteryUnrestricted: true,
  session: null,
  nowMs: 0,
  alertSound: 'notification',
  alertVibration: 'long',
};

describe('blockerHealth', () => {
  it('is running when switched on and running', () => {
    expect(blockerHealth(base)).toBe('running');
  });

  it('is off when the Accessibility switch is off', () => {
    expect(blockerHealth({ ...base, accessibilityEnabled: false, blockerRunning: false })).toBe('off');
  });

  it('is stopped when switched on but not running (Android marked it crashed)', () => {
    expect(blockerHealth({ ...base, blockerRunning: false })).toBe('stopped');
  });

  it('is unknown before the first status read', () => {
    expect(blockerHealth(null)).toBeNull();
  });
});
