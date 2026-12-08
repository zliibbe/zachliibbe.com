import {
  DEFAULT_RANGE,
  HEALTH_RANGES,
  isWithinRange,
  lastNDays,
  parseRangeDays,
  rangeDays,
  rangeLabel,
} from '../range';

describe('parseRangeDays', () => {
  it.each(['1', '3', '7', '30'])('accepts %s', value => {
    expect(parseRangeDays(value)).toBe(Number(value));
  });

  it.each([
    null,
    '',
    '0',
    '2',
    '14',
    '400',
    'abc',
    '7.5',
    '-7',
  ])('rejects %s', value => {
    expect(parseRangeDays(value)).toBeNull();
  });
});

describe('range lookups', () => {
  it('defaults to 7 days', () => {
    expect(DEFAULT_RANGE).toBe('7d');
  });

  it('lists four ranges', () => {
    expect(HEALTH_RANGES.map(r => r.key)).toEqual(['24h', '3d', '7d', '30d']);
  });

  it('maps keys to days and labels', () => {
    expect(rangeDays('24h')).toBe(1);
    expect(rangeDays('30d')).toBe(30);
    expect(rangeLabel('24h')).toBe('24 hours');
    expect(rangeLabel('3d')).toBe('3 days');
  });
});

describe('lastNDays', () => {
  const rows = [
    { date: '2026-12-01' },
    { date: '2026-12-02' },
    { date: '2026-12-03' },
    { date: '2026-12-04' },
  ];

  it('keeps the last N rows', () => {
    expect(lastNDays(rows, 3).map(r => r.date)).toEqual([
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ]);
  });

  it('returns the latest row for one day', () => {
    expect(lastNDays(rows, 1)).toEqual([{ date: '2026-12-04' }]);
  });

  it('returns everything when fewer rows than days', () => {
    expect(lastNDays(rows, 30)).toHaveLength(4);
  });

  it('returns an empty list for no rows', () => {
    expect(lastNDays([], 7)).toEqual([]);
  });
});

describe('isWithinRange', () => {
  // Garmin's startTimeGMT is UTC with no offset marker; comparing in UTC
  // keeps the result the same for any viewer's timezone.
  const now = new Date(Date.UTC(2026, 11, 7, 15, 0, 0));

  it('treats 24h as the last 24 hours', () => {
    expect(isWithinRange('2026-12-07 08:00:00', 1, now)).toBe(true);
    expect(isWithinRange('2026-12-06 16:00:00', 1, now)).toBe(true);
    expect(isWithinRange('2026-12-06 14:00:00', 1, now)).toBe(false);
  });

  it('uses rolling windows of N days for longer ranges', () => {
    expect(isWithinRange('2026-12-04 15:30:00', 3, now)).toBe(true);
    expect(isWithinRange('2026-12-04 14:30:00', 3, now)).toBe(false);
    expect(isWithinRange('2026-11-07 16:00:00', 30, now)).toBe(true);
    expect(isWithinRange('2026-11-07 14:00:00', 30, now)).toBe(false);
  });

  it('reads the timestamp as UTC, not the viewer local time', () => {
    // 15:30 UTC is 30 minutes after `now`, so it is in the future anywhere.
    expect(isWithinRange('2026-12-07 15:30:00', 7, now)).toBe(false);
    expect(isWithinRange('2026-12-07 14:30:00', 1, now)).toBe(true);
  });

  it('excludes future and unparseable times', () => {
    expect(isWithinRange('2026-12-08 10:00:00', 7, now)).toBe(false);
    expect(isWithinRange('', 7, now)).toBe(false);
  });
});
