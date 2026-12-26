/** Text ready to compare in a search: trimmed, lowercase, no accents (NFD splits "ã" into "a" + "~"). */
export function searchText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}
