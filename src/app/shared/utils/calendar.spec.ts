import { addDays, addMonths, clampDay, dayText, parseDay, weeksOf } from './calendar';

describe('parseDay', () => {
  it.each([
    ['25/12/2026', '2026-12-25'],
    ['1/2/2027', '2027-02-01'],
    ['01.02.2027', '2027-02-01'],
    [' 1 - 2 - 2027 ', '2027-02-01'],
    ['1/2/27', '2027-02-01'],
    // Phone keyboards with digits only have no "/"
    ['25122026', '2026-12-25'],
    ['251226', '2026-12-25'],
    ['2026-12-25', '2026-12-25'],
    ['29/2/2028', '2028-02-29'],
  ])('reads "%s" as %s', (text, day) => {
    expect(parseDay(text)).toBe(day);
  });

  it.each(['', 'soon', '31/02/2027', '29/2/2027', '12/25/2026', '0/1/2027', '1/2', '1/2/0202'])(
    'refuses "%s"',
    (text) => {
      expect(parseDay(text)).toBeNull();
    },
  );
});

describe('dayText', () => {
  it('writes the day first, always with the same width', () => {
    expect(dayText('2027-02-01')).toBe('01/02/2027');
    expect(dayText('')).toBe('');
  });
});

describe('addDays', () => {
  it('goes over the end of a month and a year', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('is not moved by the change of the clocks', () => {
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
  });
});

describe('addMonths', () => {
  it('keeps the day, or takes the last one of a shorter month', () => {
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2028-02-29', -12)).toBe('2027-02-28');
  });
});

describe('clampDay', () => {
  it('takes the nearest day allowed; "" is no limit', () => {
    expect(clampDay('2026-12-15', '2026-12-20', '')).toBe('2026-12-20');
    expect(clampDay('2026-12-15', '', '2026-12-10')).toBe('2026-12-10');
    expect(clampDay('2026-12-15', '', '')).toBe('2026-12-15');
  });
});

describe('weeksOf', () => {
  it('starts on Monday, with gaps before the first day and after the last', () => {
    const weeks = weeksOf('2026-12');
    expect(weeks).toHaveLength(5);
    expect(weeks[0].slice(0, 3)).toEqual([null, '2026-12-01', '2026-12-02']);
    expect(weeks[4]).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      null,
      null,
      null,
    ]);
  });

  it('handles a month that starts on Sunday', () => {
    const weeks = weeksOf('2026-11');
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(weeks).toHaveLength(6);
  });
});
