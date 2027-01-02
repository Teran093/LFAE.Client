import { ChurchSummary, Meeting, Weekday } from '../../core/models/church';

/** The days of the week, Monday first. */
// TODO: i18n
export const WEEKDAY_NAMES: Record<Weekday, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

/** When a meeting is, for people: "Sunday at 10:00". */
export function formatMeetingTime(meeting: Pick<Meeting, 'weekday' | 'startTime'>): string {
  return `${WEEKDAY_NAMES[meeting.weekday]} at ${meeting.startTime}`; // TODO: i18n
}

/** The meetings to show in a church's header: its Sunday ones, or else its first ones. */
export function mainMeetings(meetings: Meeting[]): Meeting[] {
  const onSunday = meetings.filter((meeting) => meeting.weekday === 'sunday');
  return (onSunday.length ? onSunday : meetings).slice(0, 2);
}

/** What the map links need to know about a place. */
export type MapPlace = Pick<
  ChurchSummary,
  'name' | 'address' | 'city' | 'country' | 'latitude' | 'longitude'
>;

/** Directions in Google Maps: to the exact position, or else to the address. */
export function googleMapsUrl(place: MapPlace): string {
  const query = positionOf(place) ?? encodeURIComponent(addressOf(place));
  return `https://www.google.com/maps?q=${query}`;
}

/** Directions in Apple Maps, with the place's name as the pin label when its position is known. */
export function appleMapsUrl(place: MapPlace): string {
  const position = positionOf(place);
  if (position === null) {
    return `https://maps.apple.com/?q=${encodeURIComponent(addressOf(place))}`;
  }
  return `https://maps.apple.com/?ll=${position}&q=${encodeURIComponent(place.name)}`;
}

function positionOf({ latitude, longitude }: MapPlace): string | null {
  return latitude === null || longitude === null ? null : `${latitude},${longitude}`;
}

function addressOf(place: MapPlace): string {
  return [place.address, place.city, place.country.name].filter(Boolean).join(', ');
}

/** The street maps in `public/images/churches/maps/<slug>.webp`, with the point at their centre. */
const STREET_MAPS: Record<string, { latitude: number; longitude: number }> = {
  madrid: { latitude: 40.461296, longitude: -3.702508 },
  barcelona: { latitude: 41.404924, longitude: 2.1666154 },
  valencia: { latitude: 39.4645956, longitude: -0.4362604 },
  lisbon: { latitude: 38.724395, longitude: -9.140555 },
  porto: { latitude: 41.167453, longitude: -8.610805 },
  braga: { latitude: 41.5464, longitude: -8.4087 },
  aveiro: { latitude: 40.6461937, longitude: -8.6443763 },
  'torres-vedras': { latitude: 39.13016, longitude: -9.319465 },
  kleinglattbach: { latitude: 48.953545, longitude: 8.983454 },
};

/** About 20 m: the pin still points at the same building. */
const SAME_PLACE_DEGREES = 0.0002;

/**
 * The picture of the streets around a church, or null. They were drawn once and the pin is always
 * at the centre, so a church that has moved since (or has no address) gets none: it would point at
 * the wrong place. Churches added in the dashboard have none either.
 */
export function streetMapOf(
  church: Pick<ChurchSummary, 'slug' | 'address' | 'latitude' | 'longitude'>,
): string | null {
  const centre = Object.hasOwn(STREET_MAPS, church.slug) ? STREET_MAPS[church.slug] : null;
  if (!centre || !church.address || church.latitude === null || church.longitude === null) {
    return null;
  }
  const isSamePlace =
    Math.abs(church.latitude - centre.latitude) <= SAME_PLACE_DEGREES &&
    Math.abs(church.longitude - centre.longitude) <= SAME_PLACE_DEGREES;
  return isSamePlace ? `/images/churches/maps/${church.slug}.webp` : null;
}
