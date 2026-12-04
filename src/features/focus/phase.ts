import type { PhaseInfo, SessionSnapshot } from './types';

/** Where a session is at `nowMs`. A finite session ends after its last work phase (the last lap has no break). */
export function phaseAt(s: SessionSnapshot, nowMs: number): PhaseInfo {
  const elapsed = s.activeElapsedMs + (s.paused ? 0 : Math.max(0, nowMs - s.capturedAtMs));
  const lapMs = s.workMs + s.breakMs;

  if (s.laps > 0 && elapsed >= s.laps * s.workMs + (s.laps - 1) * s.breakMs) {
    return { phase: 'done', lap: s.laps, remainingMs: 0, lastLap: true };
  }

  const index = Math.floor(elapsed / lapMs);
  const intoLap = elapsed - index * lapMs;
  const lap = index + 1;
  const lastLap = s.laps > 0 && lap === s.laps;

  if (intoLap < s.workMs) {
    return { phase: 'work', lap, remainingMs: s.workMs - intoLap, lastLap };
  }
  return { phase: 'break', lap, remainingMs: lapMs - intoLap, lastLap };
}
