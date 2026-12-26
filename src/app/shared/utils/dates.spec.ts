import { daysUntil } from './dates';

const NOW = new Date('2026-12-25T10:00:00Z');

describe('daysUntil', () => {
  it.each([
    ['2027-03-25T10:00:00Z', 90],
    ['2026-12-26T10:00:00Z', 1],
    // Part of a day counts as one: "0 days" would read as already over
    ['2026-12-25T10:00:01Z', 1],
    ['2026-12-25T10:00:00Z', 0],
    ['2026-12-22T09:00:00Z', 0],
  ])('counts the days until %s: %i', (instant, days) => {
    expect(daysUntil(instant, NOW)).toBe(days);
  });
});
