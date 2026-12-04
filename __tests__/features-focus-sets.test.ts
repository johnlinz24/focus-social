import { useFocusSets } from '@/features/focus';

describe('useFocusSets', () => {
  beforeEach(() => {
    useFocusSets.setState(useFocusSets.getInitialState());
  });

  it('starts with Study, Exercise and Project work', () => {
    expect(useFocusSets.getState().sets).toEqual([
      { id: 'study', name: 'Study', workMinutes: 50, breakMinutes: 10, laps: 3, blockMessages: true },
      { id: 'exercise', name: 'Exercise', workMinutes: 30, breakMinutes: 15, laps: 2, blockMessages: false },
      { id: 'project', name: 'Project work', workMinutes: 60, breakMinutes: 5, laps: 0, blockMessages: true },
    ]);
  });

  it('clamps new sets into range and names unnamed ones', () => {
    const id = useFocusSets.getState().addSet({ name: '  ', workMinutes: 3, breakMinutes: 61, laps: 9, blockMessages: true });
    expect(useFocusSets.getState().sets.find((s) => s.id === id)).toEqual({
      id,
      name: 'Focus set',
      workMinutes: 5,
      breakMinutes: 60,
      laps: 8,
      blockMessages: true,
    });
  });

  it('rounds minutes to steps of 5 and trims names', () => {
    const id = useFocusSets.getState().addSet({ name: ' Reading ', workMinutes: 47, breakMinutes: 12, laps: -1, blockMessages: false });
    expect(useFocusSets.getState().sets.find((s) => s.id === id)).toMatchObject({
      name: 'Reading',
      workMinutes: 45,
      breakMinutes: 10,
      laps: 0,
    });
  });

  it('updates a set with the same clamping, and removes it', () => {
    useFocusSets.getState().updateSet('study', { workMinutes: 500, name: 'Deep study' });
    expect(useFocusSets.getState().sets[0]).toMatchObject({ id: 'study', name: 'Deep study', workMinutes: 180 });

    useFocusSets.getState().removeSet('study');
    expect(useFocusSets.getState().sets.map((s) => s.id)).toEqual(['exercise', 'project']);
  });

  it('gives each new set its own id', () => {
    const a = useFocusSets.getState().addSet({ name: 'A', workMinutes: 25, breakMinutes: 5, laps: 4, blockMessages: true });
    const b = useFocusSets.getState().addSet({ name: 'B', workMinutes: 25, breakMinutes: 5, laps: 4, blockMessages: true });
    expect(a).not.toBe(b);
  });
});
