/** Day of a weekly meeting. */
export type Weekday =
  'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/** A church, or a mission centre such as CODE. */
export type ChurchType = 'church' | 'mission_center';

/** The country of a church. */
export interface ChurchCountry {
  /** ISO 3166-1 alpha-2 code, e.g. "PT". */
  code: string;
  name: string;
}

/** A weekly meeting, e.g. "Service", Sunday at 10:00. */
export interface Meeting {
  /** The name of its type: "Service", "House of Teens". */
  type: string;
  weekday: Weekday;
  /** The church's local time, 24-hour: "10:30". */
  startTime: string;
}

/**
 * Which part of a cover stays in view: a point, in % from the left and the top (0 to 100), and how
 * close (1 to 2). The photo itself is never cropped.
 */
export interface ImageFraming {
  focusX: number;
  focusY: number;
  zoom: number;
}

/** A photo ready to show. */
export interface Photo {
  url: string;
  width: number;
  height: number;
  alt: string;
  /** Null when there is none; a cover never has one. */
  caption: string | null;
  /** Missing only in answers from before the API had it: centred. */
  framing?: ImageFraming;
}

/** Whom to write to or call about one church; any of the three can be missing. */
export interface PublicContact {
  name: string | null;
  email: string | null;
  phone: string | null;
}

/** A church in the website's list (`GET /api/churches`). */
export interface ChurchSummary {
  /** The last part of its page's URL: /churches/madrid. */
  slug: string;
  type: ChurchType;
  name: string;
  city: string;
  country: ChurchCountry;
  /** Null for churches whose address is given on request. */
  address: string | null;
  /** Both or neither. Without an address, they are only the city's centre. */
  latitude: number | null;
  longitude: number | null;
  /** By weekday, Monday first. */
  meetings: Meeting[];
  cover: Photo | null;
}

/** One church's page (`GET /api/churches/{slug}`). */
export interface ChurchDetail extends ChurchSummary {
  /** One text per paragraph. */
  description: string[];
  /** Null when the church has no contact of its own: show the ministry's. */
  contact: PublicContact | null;
  gallery: Photo[];
}
