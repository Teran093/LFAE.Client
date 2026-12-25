import { countryNamesIn } from './country-names';

describe('countryNamesIn', () => {
  it('names a country in the language asked for', () => {
    expect(countryNamesIn('en')('BE')).toBe('Belgium');
    expect(countryNamesIn('es')('BE')).toBe('Bélgica');
  });

  it('returns nothing for a code the browser has no name for, instead of the code', () => {
    expect(countryNamesIn('en')('QX')).toBe('');
  });

  it("returns nothing in a language the browser doesn't know, instead of another language", () => {
    expect(countryNamesIn('xx')('BE')).toBe('');
  });
});
