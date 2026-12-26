// TODO: review the architecture of this model (temporary, shaped during the site migration)
/** Registration status of an event. */
export type RegistrationStatus = 'open' | 'coming-soon' | 'closed';

/** An event organized by the ministry, shaped like the future API response. */
export interface MinistryEvent {
  /** Stable id, also the last part of the event's URL. */
  id: string;
  title: string;
  /** One or two sentences for event lists. */
  summary?: string;
  /** Longer text for the event's page, one string per paragraph. */
  description?: string[];
  /** First day, as an ISO date (YYYY-MM-DD). */
  startDate: string;
  /** Last day, as an ISO date. Empty for one-day events. */
  endDate?: string;
  /** City and country, e.g. "Madrid, Spain". */
  location: string;
  venue?: string;
  /** Slug of the church that hosts the event, when there is one. */
  churchSlug?: string;
  status: RegistrationStatus;
  /** Registration form, shown only while registration is open. */
  registrationUrl?: string;
  /** Path of the event picture in `public/`. */
  image: string;
  imageAlt: string;
  /** Example entry: shown only in development, never in production. */
  sample?: boolean;
}
