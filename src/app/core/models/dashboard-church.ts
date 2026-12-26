import { Weekday } from './church';

/** A church, or a mission centre such as CODE. */
export type ChurchType = 'church' | 'mission_center';

/** The country of a church in a list. */
export interface ChurchCountry {
  /** ISO 3166-1 alpha-2 code, e.g. "PT". */
  code: string;
  name: string;
}

/** A church in the dashboard's list (`GET /api/dashboard/churches`). */
export interface DashboardChurchSummary {
  id: string;
  /** The last part of its public URL: /churches/madrid. */
  slug: string;
  type: ChurchType;
  name: string;
  /** The local name, e.g. "Lisboa". */
  city: string;
  /** "Lisbon"; null when there is none or it reads the same. */
  localizedCity: string | null;
  country: ChurchCountry;
  /** ISO instant. */
  updatedAt: string;
}

/** A church's texts in one language; null for those never written. */
export interface ChurchTranslation {
  /** ISO 639-1 code, e.g. "en", "pt". */
  languageCode: string;
  name: string | null;
  /** Only where the city's name changes: "Lisbon" for "Lisboa". */
  city: string | null;
  /** Paragraphs split by a blank line. */
  description: string | null;
}

/** A weekly meeting. The type's name comes from the meeting types catalog. */
export interface ChurchMeeting {
  meetingTypeId: string;
  weekday: Weekday;
  /** The church's local time, 24-hour: "10:30". */
  startTime: string;
}

/** The consent that allows publishing a contact. */
export interface ContactConsent {
  /** The day the person gave it: "2026-12-20". */
  givenAt: string;
  /** How it was given or where the proof is; contributors always get null. */
  note: string | null;
  /** ISO instant: when it was saved in the dashboard. */
  recordedAt: string;
}

/** The person a church publishes as its contact: always an email, a phone or both. */
export interface ChurchContact {
  name: string;
  email: string | null;
  phone: string | null;
  currentConsent: ContactConsent;
}

/** A photo's texts in one language. */
export interface ImageTranslation {
  languageCode: string;
  altText: string | null;
  /** Always null on a cover. */
  caption: string | null;
}

/** One of a church's photos. */
export interface DashboardImage {
  id: string;
  url: string;
  width: number;
  height: number;
  /** The default language first. */
  translations: ImageTranslation[];
}

/** The cover is one wide photo at the top of the church's page; the gallery holds up to 20. */
export type ImageKind = 'cover' | 'gallery';

/** The photos of a church, as they are shown and changed together. */
export interface ChurchPhotoSet {
  cover: DashboardImage | null;
  /** In the order chosen in the dashboard. */
  gallery: DashboardImage[];
}

/** What reading a church and saving it have in common. */
interface ChurchFields {
  type: ChurchType;
  slug: string;
  countryCode: string;
  city: string;
  address: string | null;
  /** Both coordinates or neither. */
  latitude: number | null;
  longitude: number | null;
  /** Only the languages with some text; the default one must have a name. */
  translations: ChurchTranslation[];
  meetings: ChurchMeeting[];
}

/** One church with everything the form edits (`GET /api/dashboard/churches/{id}`). */
export interface DashboardChurch extends ChurchFields, ChurchPhotoSet {
  id: string;
  contact: ChurchContact | null;
  /** ISO instants. */
  createdAt: string;
  updatedAt: string;
  /** Goes up each time the form is saved, not when the photos change. */
  version: number;
}

/** A consent being recorded with the form. */
export interface NewConsent {
  /** "2026-12-20", never in the future. */
  givenAt: string;
  note: string;
}

/** The contact as the form sends it. */
export interface ChurchContactRequest {
  name: string;
  email: string | null;
  phone: string | null;
  /** For a new contact, email, phone or person; null keeps the current consent. */
  newConsent: NewConsent | null;
}

/**
 * Body to add or save a church. It is always the whole form: a text left out is deleted, and so is
 * the contact when it's null. Photos are saved apart.
 */
export interface ChurchRequest extends ChurchFields {
  contact: ChurchContactRequest | null;
  /** The one the form was filled with: the API refuses an older one. Null for a new church. */
  version: number | null;
}

/** What the form has typed so far, to suggest a slug from it. */
export interface SlugSource {
  city: string;
  name: string;
}

/** A free slug, or null when the texts give no usable one. */
export interface SlugSuggestion {
  slug: string | null;
}

/** A church in the trash (`GET /api/dashboard/churches/trash`). Only owners see them. */
export interface TrashedChurch {
  id: string;
  slug: string;
  name: string;
  city: string;
  country: ChurchCountry;
  /** ISO instant. */
  deletedAt: string;
  /** Who moved it there, as their name reads today. */
  deletedByName: string | null;
  /** ISO instant: from then on, the weekly clean-up deletes it for good. */
  purgeAt: string;
}
