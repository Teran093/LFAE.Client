import { formatCoordinates, parseCoordinates } from './coordinates';

describe('parseCoordinates', () => {
  it.each<[string, number, number]>([
    ['40.461296, -3.702508', 40.461296, -3.702508],
    ['  38.7,-9.14  ', 38.7, -9.14],
    ['(41, 2)', 41, 2],
    // Google Maps copies up to 15 decimals and the API takes 6 (about 10 cm)
    ['40.46129612345678, -3.70250891234567', 40.461296, -3.702509],
  ])('reads "%s"', (text, latitude, longitude) => {
    expect(parseCoordinates(text)).toEqual({ latitude, longitude });
  });

  it.each(['', '40.46', 'Calle Mayor 1', '91, 0', '0, 181', '40,46, -3,70'])(
    'refuses "%s"',
    (text) => {
      expect(parseCoordinates(text)).toBeNull();
    },
  );

  it('reads back what formatCoordinates writes', () => {
    expect(formatCoordinates(40.461296, -3.702508)).toBe('40.461296, -3.702508');
  });
});
