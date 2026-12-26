import { searchText } from './search-text';

describe('searchText', () => {
  it.each([
    ['  JOÃO ', 'joao'],
    ['Gijón', 'gijon'],
    ['Castro Urdiales', 'castro urdiales'],
    ['', ''],
  ])('makes "%s" ready to compare', (text, expected) => {
    expect(searchText(text)).toBe(expected);
  });
});
