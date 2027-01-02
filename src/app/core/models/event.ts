import { ChurchCountry, Photo } from './church';

/** How people sign up. "not_needed": there is no form, they just come. */
export type RegistrationStatus = 'not_needed' | 'coming_soon' | 'open' | 'closed';

/** Where an event takes place: at a church, or in a place of its own like a rented hall. */
export interface PublicEventPlace {
  /** The church to link to; null for a place of its own. */
  church: { slug: string; name: string } | null;
  /** The name of a place of its own; null at a church. */
  venue: string | null;
  address: string | null;
  city: string;
  country: ChurchCountry;
  /** Both or neither. Without an address, they may be only the city's centre. */
  latitude: number | null;
  longitude: number | null;
}

/** An event in the website's list (`GET /api/events`): published and not over. */
export interface EventSummary {
  /** The last part of its page's URL: /events/conference-2027. */
  slug: string;
  title: string;
  /** One or two sentences. */
  summary: string | null;
  /** "2027-01-16". */
  startDate: string;
  /** Null for a one-day event. */
  endDate: string | null;
  /** On the first day, in the place's local time: "20:00". */
  startTime: string | null;
  /** On the last day. */
  endTime: string | null;
  place: PublicEventPlace;
  registration: RegistrationStatus;
  /** The form, only while registration is open. */
  registrationUrl: string | null;
  cover: Photo | null;
}

/** One event's page (`GET /api/events/{slug}`). */
export interface EventDetail extends EventSummary {
  /** One text per paragraph. */
  description: string[];
}
