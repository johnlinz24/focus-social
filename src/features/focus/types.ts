export interface FocusSet {
  id: string;
  name: string;
  workMinutes: number;
  breakMinutes: number;
  /** 1–8, or 0 for "until I stop". */
  laps: number;
  blockMessages: boolean;
}

/** A running session as the native blocker reports it. Times are in the native clock (elapsedRealtime). */
export interface SessionSnapshot {
  setId: string;
  setName: string;
  workMs: number;
  breakMs: number;
  laps: number;
  /** Running time, excluding pauses, at `capturedAtMs`. */
  activeElapsedMs: number;
  capturedAtMs: number;
  paused: boolean;
  blockMessages: boolean;
}

export type Phase = 'work' | 'break';

export interface PhaseInfo {
  phase: Phase | 'done';
  /** 1-based. */
  lap: number;
  remainingMs: number;
  lastLap: boolean;
}
