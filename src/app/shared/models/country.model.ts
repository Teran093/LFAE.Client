/** A country, as returned by the API. */
export interface Country {
  /** ISO 3166-1 alpha-2 code, e.g. "ES". */
  code: string;
  /** In the requested display language. */
  name: string;
}
