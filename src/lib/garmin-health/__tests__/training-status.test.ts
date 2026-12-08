import { trainingStatusLabel } from '../training-status';

describe('trainingStatusLabel', () => {
  it('labels code 2 as Unproductive, confirmed against the Garmin Connect app', () => {
    expect(trainingStatusLabel(2)).toBe('Unproductive');
  });

  it('returns null for codes not yet confirmed, rather than guessing', () => {
    expect(trainingStatusLabel(0)).toBeNull();
    expect(trainingStatusLabel(99)).toBeNull();
  });

  it('returns null when there is no code', () => {
    expect(trainingStatusLabel(null)).toBeNull();
  });
});
