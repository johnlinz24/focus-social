import { phaseAt, type SessionSnapshot } from '@/features/focus';

const WORK = 3_600_000;
const BREAK = 300_000;

function snap(over: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return {
    setId: 'study',
    setName: 'Study',
    workMs: WORK,
    breakMs: BREAK,
    laps: 0,
    activeElapsedMs: 0,
    capturedAtMs: 1_000,
    paused: false,
    blockMessages: true,
    ...over,
  };
}

/** phaseAt for a running session `elapsed` ms after it started. */
const at = (elapsed: number, over: Partial<SessionSnapshot> = {}) => phaseAt(snap(over), 1_000 + elapsed);

describe('phaseAt', () => {
  it('repeats work and break forever when laps is 0', () => {
    expect(at(0)).toEqual({ phase: 'work', lap: 1, remainingMs: WORK, lastLap: false });
    expect(at(WORK)).toEqual({ phase: 'break', lap: 1, remainingMs: BREAK, lastLap: false });
    expect(at(WORK + BREAK)).toEqual({ phase: 'work', lap: 2, remainingMs: WORK, lastLap: false });
    expect(at(10 * (WORK + BREAK) + 5)).toMatchObject({ phase: 'work', lap: 11 });
  });

  it('marks the last lap and finishes after its work phase, with no trailing break', () => {
    expect(at(WORK + BREAK, { laps: 2 })).toEqual({ phase: 'work', lap: 2, remainingMs: WORK, lastLap: true });
    expect(at(2 * WORK + BREAK - 1, { laps: 2 })).toMatchObject({ phase: 'work', remainingMs: 1 });
    expect(at(2 * WORK + BREAK, { laps: 2 })).toMatchObject({ phase: 'done', remainingMs: 0 });
  });

  it('a single lap is done right when its work ends', () => {
    expect(at(0, { laps: 1 })).toMatchObject({ phase: 'work', lap: 1, lastLap: true });
    expect(at(WORK, { laps: 1 })).toMatchObject({ phase: 'done', lap: 1 });
  });

  it('does not advance while paused', () => {
    const s = snap({ paused: true, activeElapsedMs: 600_000 });
    expect(phaseAt(s, s.capturedAtMs + 999_999)).toMatchObject({ phase: 'work', remainingMs: 3_000_000 });
  });

  it('counts running time from the captured elapsed time', () => {
    const s = snap({ activeElapsedMs: 600_000, capturedAtMs: 50_000 });
    expect(phaseAt(s, 50_000 + 400_000)).toMatchObject({ phase: 'work', remainingMs: 2_600_000 });
  });
});
