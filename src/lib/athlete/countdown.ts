import type { IsoDate } from './types';

const MS_PER_DAY = 86_400_000;

function utcMidnight(date: IsoDate): number {
  // Appending a UTC midnight makes this parse as a calendar date, not local time.
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(ms)) throw new Error(`Not a YYYY-MM-DD date: ${date}`);
  return ms;
}

/** Whole calendar days from `today` to `target`, never below 0. */
export function daysUntil(today: IsoDate, target: IsoDate): number {
  const days = Math.round(
    (utcMidnight(target) - utcMidnight(today)) / MS_PER_DAY
  );
  return Math.max(0, days);
}

/** The calendar date it is right now in `timeZone`, as YYYY-MM-DD. */
export function todayIn(timeZone: string, now: Date = new Date()): IsoDate {
  // en-CA formats dates as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
