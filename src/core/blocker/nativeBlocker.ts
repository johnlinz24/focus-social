import {
  FocusBlocker,
  type AlertSound,
  type AlertVibration,
  type NativeEventRecord,
  type NativeSession,
  type NativeStatus,
} from 'focus-blocker';

export type { AlertSound, AlertVibration };

/**
 * The only place JS talks to the native blocker (modules/focus-blocker). Where the module isn't built in (web,
 * Expo Go) every call is a no-op and the status says nothing is enabled.
 */

/** A running focus session. Times are elapsedRealtime, the same base as `BlockerStatus.nowMs`. */
export type SessionSnapshot = NativeSession;
export type BlockerStatus = NativeStatus;
export type NativeEvent = NativeEventRecord;

/** What a session is started from (a focus set). */
export interface SessionStart {
  id: string;
  name: string;
  workMinutes: number;
  breakMinutes: number;
  laps: number;
  blockMessages: boolean;
}

export const isBlockerAvailable = FocusBlocker != null;

const UNAVAILABLE: BlockerStatus = {
  accessibilityEnabled: false,
  blockerRunning: false,
  notificationsGranted: false,
  batteryUnrestricted: false,
  session: null,
  nowMs: 0,
  alertSound: 'notification',
  alertVibration: 'long',
};

/** on: blocking works; off: the Accessibility switch is off; stopped: switched on but not running. */
export type BlockerHealth = 'running' | 'off' | 'stopped';

export function blockerHealth(status: BlockerStatus | null): BlockerHealth | null {
  if (!status) return null;
  if (!status.accessibilityEnabled) return 'off';
  return status.blockerRunning ? 'running' : 'stopped';
}

/** Sends the compiled policy (src/features/rules compilePolicy). */
export async function setPolicy(policy: object): Promise<void> {
  FocusBlocker?.setPolicy(JSON.stringify(policy));
}

/** Native freezes a copy of the set; editing it later doesn't touch the running session. */
export async function startSession(set: SessionStart): Promise<void> {
  FocusBlocker?.startSession(set.id, set.name, set.workMinutes, set.breakMinutes, set.laps, set.blockMessages);
}

export async function pauseSession(): Promise<void> {
  FocusBlocker?.pauseSession();
}

export async function resumeSession(): Promise<void> {
  FocusBlocker?.resumeSession();
}

export async function endSessionEarly(): Promise<void> {
  FocusBlocker?.endSessionEarly();
}

export async function getStatus(): Promise<BlockerStatus> {
  return FocusBlocker?.getStatus() ?? UNAVAILABLE;
}

/** Returns the events native logged since the last drain, and clears them there. */
export async function drainEvents(): Promise<NativeEvent[]> {
  return FocusBlocker?.drainEvents() ?? [];
}

/** Saves the "Timer alert" setting; native reads it at the next phase change. */
export async function setAlertStyle(sound: AlertSound, vibration: AlertVibration): Promise<void> {
  FocusBlocker?.setAlertStyle(sound, vibration);
}

/** Plays the saved timer alert once. */
export function testAlert(): void {
  FocusBlocker?.testAlert();
}

export function openAccessibilitySettings(): void {
  FocusBlocker?.openAccessibilitySettings();
}

export function openAppInfo(): void {
  FocusBlocker?.openAppInfo();
}

export function openBatterySettings(): void {
  FocusBlocker?.openBatterySettings();
}

export function addStatusListener(cb: (s: BlockerStatus) => void): { remove(): void } {
  return FocusBlocker?.addListener('onStatusChange', cb) ?? { remove() {} };
}
