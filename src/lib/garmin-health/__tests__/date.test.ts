import { formatDisplayDate, formatShortDate } from '../date';

describe('formatDisplayDate', () => {
  it('turns YYYY-MM-DD into MM/DD/YYYY', () => {
    expect(formatDisplayDate('2026-08-04')).toBe('08/04/2026');
  });

  it('uses only the date part of a timestamp', () => {
    expect(formatDisplayDate('2026-12-05 07:30:00')).toBe('12/05/2026');
    expect(formatDisplayDate('2026-12-05T07:30:00.0')).toBe('12/05/2026');
  });

  it('does not shift the day across timezones', () => {
    expect(formatDisplayDate('2026-01-01')).toBe('01/01/2026');
  });

  it('returns unrecognized input unchanged', () => {
    expect(formatDisplayDate('')).toBe('');
    expect(formatDisplayDate('yesterday')).toBe('yesterday');
  });
});

describe('formatShortDate', () => {
  it('turns YYYY-MM-DD into MM/DD', () => {
    expect(formatShortDate('2026-08-04')).toBe('08/04');
  });

  it('returns unrecognized input unchanged', () => {
    expect(formatShortDate('yesterday')).toBe('yesterday');
  });
});
