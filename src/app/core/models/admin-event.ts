/** Texts of an event in one language. */
export interface EventTranslation {
  name: string;
  description: string | null;
}

/**
 * One row of the dashboard's events list (`GET /api/admin/events`).
 * Dates are wall-clock times in `timeZone`, e.g. "2027-07-10T20:00:00".
 */
export interface AdminEventSummary {
  id: string;
  /** In the site's default language. */
  name: string | null;
  startDate: string;
  endDate: string | null;
  timeZone: string;
  active: boolean;
  /** Codes of the languages the event is translated into. */
  languages: string[];
  /** Active languages without a translation yet. */
  missingLanguages: string[];
}

/** An event with every translation (`GET /api/admin/events/{id}`). */
export interface AdminEvent {
  id: string;
  creationDate: string;
  startDate: string;
  endDate: string | null;
  timeZone: string;
  active: boolean;
  countryCode: string | null;
  city: string | null;
  address: string | null;
  /** By language code: `{ en: {...}, es: {...} }`. */
  translations: Record<string, EventTranslation>;
  missingLanguages: string[];
}

/** Body to create or replace an event. Languages left out of `translations` are deleted. */
export type AdminEventSave = Omit<AdminEvent, 'id' | 'creationDate' | 'missingLanguages'>;
