export const HEALTH_RANGES = [
  { key: '24h', label: '24 hours', days: 1 },
  { key: '3d', label: '3 days', days: 3 },
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
] as const;

export type HealthRangeKey = (typeof HEALTH_RANGES)[number]['key'];

export const DEFAULT_RANGE: HealthRangeKey = '7d';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function isHealthRangeKey(value: unknown): value is HealthRangeKey {
  return HEALTH_RANGES.some(r => r.key === value);
}

function findRange(key: HealthRangeKey) {
  return HEALTH_RANGES.find(r => r.key === key) ?? HEALTH_RANGES[2];
}

export function rangeDays(key: HealthRangeKey): number {
  return findRange(key).days;
}

export function rangeLabel(key: HealthRangeKey): string {
  return findRange(key).label;
}

export function parseRangeDays(value: string | null): number | null {
  const match = HEALTH_RANGES.find(r => String(r.days) === value);
  return match ? match.days : null;
}

// Rows arrive sorted ascending, so the tail is the newest. At 1 day this is
// the latest synced day even when today has not synced yet.
export function lastNDays<T extends { date: string }>(
  rows: T[],
  days: number
): T[] {
  return rows.slice(-days);
}

// Garmin's startTimeGMT looks like "2026-12-07 15:00:00": UTC, but with no
// offset marker. Appending "Z" makes Date read it as UTC for every viewer.
function parseGmt(gmt: string): Date | null {
  if (!gmt) return null;
  const parsed = new Date(`${gmt.replace(' ', 'T')}Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

// Rolling window: an activity counts if it started within the last
// `days` * 24 hours and not in the future.
export function isWithinRange(
  startTimeGmt: string,
  days: number,
  now = new Date()
): boolean {
  const time = parseGmt(startTimeGmt);
  if (!time || time > now) return false;
  return now.getTime() - time.getTime() <= days * MS_PER_DAY;
}
