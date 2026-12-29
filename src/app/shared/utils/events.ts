import { EventSummary, RegistrationStatus } from '../../core/models/event';
import { MapPlace } from './churches';
import { formatWeekday, todayIso } from './dates';

/** Registration in the lists of events: said only when people have to register. */
// TODO: i18n
export const REGISTRATION_LABELS: Record<RegistrationStatus, string | null> = {
  not_needed: null,
  coming_soon: 'Registration coming soon',
  open: 'Registration open',
  closed: 'Registration closed',
};

/**
 * Whether an event's last day has passed. The day ends in Lisbon, as in the API (EventDays): it is
 * where the ministry's day ends last.
 */
export function isEventOver(
  event: { startDate: string; endDate: string | null },
  today = eventsToday(),
): boolean {
  return (event.endDate ?? event.startDate) < today;
}

/** Today for the events, as YYYY-MM-DD. */
export function eventsToday(): string {
  return todayIso('Europe/Lisbon');
}

/**
 * The hours of an event, for people: "Saturday at 19:00", "Starts Friday at 18:00, ends Sunday at
 * 14:00". Null when none is known.
 */
// TODO: i18n
export function formatEventTimes(
  event: Pick<EventSummary, 'startDate' | 'endDate' | 'startTime' | 'endTime'>,
): string | null {
  const { startDate, endDate, startTime, endTime } = event;
  const firstDay = formatWeekday(startDate);
  if (!endDate || endDate === startDate) {
    if (startTime && endTime) {
      return `${firstDay} from ${startTime} to ${endTime}`;
    }
    if (startTime) {
      return `${firstDay} at ${startTime}`;
    }
    return endTime && `${firstDay} until ${endTime}`;
  }
  const lastDay = formatWeekday(endDate);
  if (startTime && endTime) {
    return `Starts ${firstDay} at ${startTime}, ends ${lastDay} at ${endTime}`;
  }
  if (startTime) {
    return `Starts ${firstDay} at ${startTime}`;
  }
  return endTime && `Ends ${lastDay} at ${endTime}`;
}

/**
 * What the map links need, or null without an address or a venue: the position alone may be only the
 * city's centre.
 */
export function eventMapPlace({ title, place }: EventSummary): MapPlace | null {
  const { venue, church, city, country, latitude, longitude } = place;
  const address = [venue, place.address].filter(Boolean).join(', ');
  const name = venue ?? church?.name ?? title;
  return address ? { name, address, city, country, latitude, longitude } : null;
}
