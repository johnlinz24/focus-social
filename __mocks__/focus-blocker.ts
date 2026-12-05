/* Jest stand-in for modules/focus-blocker (mapped in jest.config.js). */
type Listener = (status: unknown) => void;
const listeners = new Set<Listener>();

export const FocusBlocker = {
  setPolicy: jest.fn(),
  getStatus: jest.fn(() => ({
    accessibilityEnabled: true,
    blockerRunning: true,
    notificationsGranted: true,
    batteryUnrestricted: true,
    session: null,
    nowMs: 0,
    alertSound: 'notification',
    alertVibration: 'long',
  })),
  startSession: jest.fn(),
  pauseSession: jest.fn(),
  resumeSession: jest.fn(),
  endSessionEarly: jest.fn(),
  drainEvents: jest.fn(() => []),
  setAlertStyle: jest.fn(),
  testAlert: jest.fn(),
  openAccessibilitySettings: jest.fn(),
  openAppInfo: jest.fn(),
  openBatterySettings: jest.fn(),
  addListener: jest.fn((_name: string, cb: Listener) => {
    listeners.add(cb);
    return { remove: () => listeners.delete(cb) };
  }),
  /** Test helper: fire onStatusChange. */
  __emit: (status: unknown) => listeners.forEach((l) => l(status)),
};
