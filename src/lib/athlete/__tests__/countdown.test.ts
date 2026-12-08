import { daysUntil, todayIn } from '../countdown';

describe('athlete/countdown', () => {
  describe('daysUntil', () => {
    it('counts whole calendar days between two ISO dates', () => {
      expect(daysUntil('2026-12-07', '2027-10-02')).toBe(299);
    });

    it('is 0 on race day', () => {
      expect(daysUntil('2027-10-02', '2027-10-02')).toBe(0);
    });

    it('never goes negative after the race', () => {
      expect(daysUntil('2027-10-05', '2027-10-02')).toBe(0);
    });

    it('is not thrown off by a DST change in between', () => {
      expect(daysUntil('2027-03-13', '2027-03-15')).toBe(2);
    });
  });

  describe('todayIn', () => {
    it('gives the calendar date in the given time zone', () => {
      // 03:00 UTC on Dec 8 is still the evening of Dec 7 in Denver
      const instant = new Date('2026-12-08T03:00:00Z');
      expect(todayIn('America/Denver', instant)).toBe('2026-12-07');
    });
  });
});
