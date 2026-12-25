// Days are plain YYYY-MM-DD strings in the user's time zone. Weeks start on Monday.

const pad = (n: number) => String(n).padStart(2, '0');

export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toDay(new Date());

/** Noon avoids daylight-saving jumps when adding days. */
export const toDate = (day: string) => new Date(`${day}T12:00:00`);

export function addDays(day: string, n: number) {
  const d = toDate(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

export const weekStart = (day: string) => addDays(day, -((toDate(day).getDay() + 6) % 7));
export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

const fmt = (day: string, o: Intl.DateTimeFormatOptions) => toDate(day).toLocaleDateString(undefined, o);

export const shortDate = (day: string) => fmt(day, { day: 'numeric', month: 'short' });

export function dayName(day: string) {
  const now = today();
  if (day === now) return 'Today';
  if (day === addDays(now, -1)) return 'Yesterday';
  return fmt(day, { weekday: 'long', day: 'numeric', month: 'short' });
}

export function weekName(start: string) {
  const now = weekStart(today());
  if (start === now) return 'This week';
  if (start === addDays(now, -7)) return 'Last week';
  return `${shortDate(start)} to ${shortDate(addDays(start, 6))}`;
}
