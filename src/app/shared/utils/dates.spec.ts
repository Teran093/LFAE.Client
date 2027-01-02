import { daysUntil, shortDateRange } from './dates';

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

describe('shortDateRange', () => {
  it.each([
    ['2027-06-18', null, '18', 'June 2027'],
    ['2027-06-18', '2027-06-18', '18', 'June 2027'],
    ['2027-05-14', '2027-05-17', '14–17', 'May 2027'],
    ['2026-11-30', '2026-12-02', '30 Nov – 2 Dec', '2026'],
    ['2026-12-30', '2027-01-02', '30 Dec – 2 Jan', '2026 – 2027'],
  ])('from %s to %s: "%s", "%s"', (start, end, days, month) => {
    expect(shortDateRange(start, end)).toMatchObject({ days, month });
  });
});
