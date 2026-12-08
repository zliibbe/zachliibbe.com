import { axisTicks } from '../axis-ticks';

describe('axisTicks', () => {
  it('picks whole-hour steps for a sleep chart from zero', () => {
    expect(axisTicks(0, 9)).toEqual([0, 5]);
  });

  it('keeps a narrow resting heart rate range readable', () => {
    expect(axisTicks(58, 62)).toEqual([58, 60, 62]);
  });

  it('steps up to a coarser step rather than crowding the axis', () => {
    expect(axisTicks(0, 12000)).toEqual([0, 5000, 10000]);
  });

  it('only returns ticks inside the range', () => {
    expect(axisTicks(57, 66)).toEqual([60, 65]);
  });

  it('returns the single value when the range is flat', () => {
    expect(axisTicks(60, 60)).toEqual([60]);
  });
});
