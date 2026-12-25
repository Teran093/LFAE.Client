/** A country's name in one language. */
export interface CountryTranslation {
  /** ISO 639-1 code, e.g. "en", "pt". */
  languageCode: string;
  name: string;
}

/** A country in the dashboard's list (`GET /api/dashboard/countries`). */
export interface CountrySummary {
  /** ISO 3166-1 alpha-2 code, e.g. "PT". It never changes: churches point to it. */
  code: string;
  /** Its name in the default language, or the code when it has none. */
  name: string;
  /** Every saved name, the default language first. */
  translations: CountryTranslation[];
  /** Churches in this country, those in the trash included: above 0 it can't be deleted. */
  churchCount: number;
}

/** A church, as the country that uses it lists it. */
export interface ChurchReference {
  id: string;
  name: string;
  city: string;
}

/** One country with the churches in it (`GET /api/dashboard/countries/{code}`). */
export interface CountryDetail {
  code: string;
  translations: CountryTranslation[];
  /** Those in the trash included. */
  usedBy: ChurchReference[];
}

/** Body to change a country's names: all of them, as a language left out loses its name. */
export interface UpdateCountryRequest {
  translations: CountryTranslation[];
}

/** Body to add a country. The default language must have a name. */
export interface CreateCountryRequest extends UpdateCountryRequest {
  code: string;
}
