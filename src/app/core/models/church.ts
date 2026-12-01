// TODO: review the architecture of this model (temporary, shaped during the site migration)
/** Day of a weekly service. */
export type Weekday =
  'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/** A weekly service, e.g. Sunday at 10:00 (24-hour, local time of the church). */
export interface ServiceTime {
  day: Weekday;
  time: string;
}

/** One of the ministry's churches, shaped like the future API response. */
export interface Church {
  /** Stable id, also the last part of the church's URL. */
  id: string;
  name: string;
  city: string;
  country: string;
  /** Street address; missing for churches whose address is shared on request. */
  address?: string;
  services: ServiceTime[];
  coordinates: { lat: number; lng: number };
  /** Text about this church, one string per paragraph. */
  description?: string[];
  /** Path of a photo of the church in `public/`. */
  image?: string;
  imageAlt?: string;
  /** Street map around the church in `public/` (the church is at its centre). */
  streetMap?: string;
}
