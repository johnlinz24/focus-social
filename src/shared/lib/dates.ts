export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const addDays = (d: Date, days: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
};

/**
 * ISO timestamp for `day` using the time-of-day from `timeSource` (default: now),
 * so a backdated entry still sorts sensibly within that day. Never in the future.
 */
export function dateWithTime(day: Date, timeSource: Date = new Date(), now: Date = new Date()): string {
  const result = new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    timeSource.getHours(),
    timeSource.getMinutes(),
    timeSource.getSeconds()
  );
  return (result > now ? now : result).toISOString();
}

/** "Today", "Yesterday", or e.g. "Mon, Sep 28" (adds the year if not this year). */
export function relativeDayLabel(d: Date, now: Date = new Date()): string {
  if (isSameDay(d, now)) return 'Today';
  if (isSameDay(d, addDays(now, -1))) return 'Yesterday';
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
}
