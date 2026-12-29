import { matchingTimes, parseTime, QUARTERS } from './times';

describe('QUARTERS', () => {
  it('has every quarter of an hour, from the morning on', () => {
    expect(QUARTERS.slice(0, 3)).toEqual(['06:00', '06:15', '06:30']);
    expect(QUARTERS.at(-1)).toBe('05:45');
    expect(QUARTERS).toHaveLength(24 * 4);
  });
});

describe('parseTime', () => {
  it.each([
    ['19:10', '19:10'],
    ['7:05', '07:05'],
    ['19', '19:00'],
    ['19.30', '19:30'],
    ['19h30', '19:30'],
    ['19H', '19:00'],
    ['19 30', '19:30'],
    ['1930', '19:30'],
    ['930', '09:30'],
    ['0:00', '00:00'],
  ])('reads "%s" as %s', (text, time) => {
    expect(parseTime(text)).toBe(time);
  });

  it.each(['', '24:00', '19:60', '19:1', 'noon', '12345'])('refuses "%s"', (text) => {
    expect(parseTime(text)).toBeNull();
  });
});

describe('matchingTimes', () => {
  it('leaves the quarters of the hour typed', () => {
    expect(matchingTimes('19')).toEqual(['19:00', '19:15', '19:30', '19:45']);
    expect(matchingTimes('7')).toEqual(['07:00', '07:15', '07:30', '07:45']);
  });

  it('puts the hour typed before those that only start with it', () => {
    const times = matchingTimes('1');
    expect(times.slice(0, 5)).toEqual(['01:00', '01:15', '01:30', '01:45', '10:00']);
    expect(times.at(-1)).toBe('19:45');
  });

  it('takes two digits as the hour', () => {
    expect(matchingTimes('13')).toEqual(['13:00', '13:15', '13:30', '13:45']);
  });

  it('goes on narrowing with the minutes', () => {
    expect(matchingTimes('19:1')).toEqual(['19:15']);
    expect(matchingTimes('1:3')).toEqual(['01:30']);
    expect(matchingTimes('193')).toEqual(['19:30']);
  });

  it('offers a time that is not a quarter', () => {
    expect(matchingTimes('19:10')).toEqual(['19:10']);
    expect(matchingTimes('123')).toEqual(['01:23', '12:30']);
  });

  it.each(['24', 'noon', '19:75'])('finds nothing for "%s"', (typed) => {
    expect(matchingTimes(typed)).toEqual([]);
  });
});
