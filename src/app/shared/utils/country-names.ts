/**
 * Returns a function that names countries in one language: `countryNamesIn('es')('BE')` is
 * "Bélgica". The names come from the browser (`Intl.DisplayNames`), so there is no list to keep.
 * It answers "" when the browser doesn't know the country or the language.
 */
export function countryNamesIn(languageCode: string): (countryCode: string) => string {
  // Without this check, an unknown language would silently get names in the browser's own language
  const isSupported = Intl.DisplayNames.supportedLocalesOf(languageCode).length > 0;
  if (!isSupported) {
    return () => '';
  }
  // fallback "none": undefined for an unknown country, instead of its code
  const names = new Intl.DisplayNames(languageCode, { type: 'region', fallback: 'none' });
  return (countryCode) => names.of(countryCode) ?? '';
}
