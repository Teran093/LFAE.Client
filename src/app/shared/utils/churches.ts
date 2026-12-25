import { Church, ServiceTime, Weekday } from '../../core/models/church';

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

/** A service for people: "Sunday at 10:00". */
export function formatService(service: ServiceTime): string {
  return `${WEEKDAY_NAMES[service.day]} at ${service.time}`; // TODO: i18n
}

/** Directions in Google Maps, from the church's coordinates (exact, unlike the address). */
export function googleMapsUrl(church: Church): string {
  const { lat, lng } = church.coordinates;
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

/** Directions in Apple Maps, with the church's name as the pin label. */
export function appleMapsUrl(church: Church): string {
  const { lat, lng } = church.coordinates;
  return `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(church.name)}`;
}
