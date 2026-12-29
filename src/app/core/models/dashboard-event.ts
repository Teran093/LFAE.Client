import { ChurchCountry } from './church';
import { DashboardImage } from './dashboard-church';

/** How people sign up. "not_needed": there is no form, they just come. */
export type RegistrationStatus = 'not_needed' | 'coming_soon' | 'open' | 'closed';

/** An event in the dashboard's list (`GET /api/dashboard/events`). */
export interface DashboardEventSummary {
  id: string;
  /** The last part of its public URL: /events/conference-2027. */
  slug: string;
  title: string;
  /** False: a draft, only seen in the dashboard. */
  published: boolean;
  /** Its last day has passed: published or not, it isn't on the website. */
  over: boolean;
  /** "2026-12-05". */
  startDate: string;
  /** Null for a one-day event. */
  endDate: string | null;
  /** The church where it takes place, and its name; null for a place of its own. */
  churchId: string | null;
  church: string | null;
  /** The city of the church or of its own place. */
  city: string;
  country: ChurchCountry;
  registration: RegistrationStatus;
  /** ISO instant. */
  updatedAt: string;
}

/** A place that isn't a church, like a rented hall. */
export interface EventPlace {
  venue: string | null;
  address: string | null;
  /** The local name, e.g. "Lisboa". */
  city: string;
  countryCode: string;
  /** Both coordinates or neither. */
  latitude: number | null;
  longitude: number | null;
}

/** An event's texts in one language; null for those never written. */
export interface EventTranslation {
  /** ISO 639-1 code, e.g. "en", "pt". */
  languageCode: string;
  title: string | null;
  /** One or two sentences, for the lists. */
  summary: string | null;
  /** Paragraphs split by a blank line. */
  description: string | null;
  /** Only for a place of its own, where the city's name changes: "Lisbon" for "Lisboa". */
  city: string | null;
}

/** What reading an event and saving it have in common. */
interface EventFields {
  slug: string;
  startDate: string;
  /** Null for a one-day event. */
  endDate: string | null;
  /** On the first day, in the place's local time: "20:00". */
  startTime: string | null;
  /** On the last day. */
  endTime: string | null;
  /** Either a church or a place of its own, never both. */
  churchId: string | null;
  place: EventPlace | null;
  registration: RegistrationStatus;
  /** The form: always https. Required while registration is open. */
  registrationUrl: string | null;
  /** Only the languages with some text; the default one must have a title. */
  translations: EventTranslation[];
}

/** One event with everything the form edits (`GET /api/dashboard/events/{id}`). */
export interface DashboardEvent extends EventFields {
  id: string;
  published: boolean;
  cover: DashboardImage | null;
  /** ISO instants. */
  createdAt: string;
  updatedAt: string;
  /** Goes up each time the form is saved, not when it's published or its cover changes. */
  version: number;
}

/** Body to add or save an event. It is always the whole form: a text left out is deleted. */
export interface EventRequest extends EventFields {
  /** The one the form was filled with: the API refuses an older one. Null for a new event. */
  version: number | null;
}

/** The days of a copy: everything else comes from the original. */
export interface DuplicateEventRequest {
  startDate: string;
  /** Null for a one-day event. */
  endDate: string | null;
}

/** An event in the trash (`GET /api/dashboard/events/trash`). Only owners see them. */
export interface TrashedEvent {
  id: string;
  slug: string;
  title: string;
  startDate: string;
  /** Null for a one-day event. */
  endDate: string | null;
  /** ISO instant. */
  deletedAt: string;
  /** Who moved it there, as their name reads today. */
  deletedByName: string | null;
  /** ISO instant: from then on, the weekly clean-up deletes it for good. */
  purgeAt: string;
}

/** What the form has typed so far, to suggest a slug from it. */
export interface EventSlugSource {
  title: string;
  /** The year of the first day; null while there is none. */
  year: number | null;
}
