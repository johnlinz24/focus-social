import type { FocusSet } from './types';

/** 50:00, or 1:05:00 past an hour. Rounds up, so a phase never shows 0:00 while it still runs. */
export function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

/** Wall-clock time in the phone's own format, e.g. 17:08. */
export function clockTime(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const lapsText = (laps: number) => (laps === 0 ? 'until you stop' : `${laps} ${laps === 1 ? 'lap' : 'laps'}`);

/** "50 min work, 10 min break, 3 laps. Messages blocked." */
export function describeSet(s: FocusSet): string {
  return `${s.workMinutes} min work, ${s.breakMinutes} min break, ${lapsText(s.laps)}. ${s.blockMessages ? 'Messages blocked.' : 'Messages open.'}`;
}
