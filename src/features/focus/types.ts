export interface FocusSet {
  id: string;
  name: string;
  workMinutes: number;
  breakMinutes: number;
  /** 1–8, or 0 for "until I stop". */
  laps: number;
  blockMessages: boolean;
}

export type { SessionSnapshot } from '@/core/blocker';

export type Phase = 'work' | 'break';

export interface PhaseInfo {
  phase: Phase | 'done';
  /** 1-based. */
  lap: number;
  remainingMs: number;
  lastLap: boolean;
}
