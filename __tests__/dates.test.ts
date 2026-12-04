import { dateWithTime, relativeDayLabel } from '@/shared/lib/dates';

describe('date helpers', () => {
  const now = new Date(2026, 9, 3, 18, 30, 0);

  it('backdates to the chosen day keeping the time of day', () => {
    const iso = dateWithTime(new Date(2026, 9, 2), now, now);
    const d = new Date(iso);
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2, 18, 30]);
  });

  it('keeps an edited entry at its original time of day', () => {
    const original = new Date(2026, 9, 3, 7, 15);
    const d = new Date(dateWithTime(new Date(2026, 8, 30), original, now));
    expect([d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([8, 30, 7, 15]);
  });

  it('never returns a future time', () => {
    const lateOriginal = new Date(2026, 9, 1, 23, 0);
    expect(dateWithTime(new Date(2026, 9, 3), lateOriginal, now)).toBe(now.toISOString());
  });

  it('labels days relative to now', () => {
    expect(relativeDayLabel(new Date(2026, 9, 3), now)).toBe('Today');
    expect(relativeDayLabel(new Date(2026, 9, 2), now)).toBe('Yesterday');
    expect(relativeDayLabel(new Date(2026, 8, 28), now)).toBe('Mon, Sep 28');
    expect(relativeDayLabel(new Date(2025, 8, 28), now)).toBe('Sun, Sep 28, 2025');
  });
});
