import { NativeModule, requireOptionalNativeModule } from 'expo-modules-core';

export interface NativeSession {
  setId: string;
  setName: string;
  workMs: number;
  breakMs: number;
  laps: number;
  activeElapsedMs: number;
  capturedAtMs: number;
  paused: boolean;
  blockMessages: boolean;
}

/** The "Timer alert" setting: what plays when a phase or session ends. */
export type AlertSound = 'notification' | 'alarm' | 'none';
export type AlertVibration = 'short' | 'long' | 'off';

export interface NativeStatus {
  accessibilityEnabled: boolean;
  /** The accessibility service is connected and running (false after Android marks it crashed). */
  blockerRunning: boolean;
  notificationsGranted: boolean;
  batteryUnrestricted: boolean;
  session: NativeSession | null;
  nowMs: number;
  alertSound: AlertSound;
  alertVibration: AlertVibration;
}

export interface NativeEventRecord {
  id: string;
  type: 'bypass' | 'session_ended_early' | 'session_completed';
  sectionId: string | null;
  note: string | null;
  setName: string | null;
  lap: number | null;
  at: number;
}

type Events = { onStatusChange: (status: NativeStatus) => void };

declare class FocusBlockerNative extends NativeModule<Events> {
  setPolicy(json: string): void;
  getStatus(): NativeStatus;
  startSession(setId: string, setName: string, workMinutes: number, breakMinutes: number, laps: number, blockMessages: boolean): void;
  pauseSession(): void;
  resumeSession(): void;
  endSessionEarly(): void;
  drainEvents(): NativeEventRecord[];
  setAlertStyle(sound: AlertSound, vibration: AlertVibration): void;
  testAlert(): void;
  openAccessibilitySettings(): void;
  openAppInfo(): void;
  openBatterySettings(): void;
}

/** Raw native module, null where it isn't built in (web, Expo Go). App code uses src/core/blocker instead. */
export const FocusBlocker = requireOptionalNativeModule<FocusBlockerNative>('FocusBlocker');
