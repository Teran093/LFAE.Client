/*
 * Helpers for wall-clock date-times without an offset ("2027-07-10T20:00:00"), the format the API
 * uses for dates in an event's own time zone. They are compared as strings: in this ISO format
 * the alphabetical order is the chronological order.
 */

/** "2027-07-10T20:00:00" -> "2027-07-10T20:00", the value an `<input type="datetime-local">` takes. */
export function toDateTimeInput(value: string | null | undefined): string {
  return value ? value.slice(0, 16) : '';
}

/** Current wall-clock time in an IANA time zone, in the same format as the API. */
export function nowInTimeZone(timeZone: string): string {
  // The sv-SE locale formats dates as "2027-07-10 20:00:00"
  const formatted = new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date());
  return formatted.replace(' ', 'T');
}

/** "2027-07-10T20:00:00" -> "10 Jul 2027, 20:00", without converting it to another time zone. */
export function formatLocalDateTime(value: string, locale = 'en-GB'): string {
  // Read the digits as UTC and format them as UTC, so the browser's zone never shifts them
  const date = new Date(`${toDateTimeInput(value)}:00Z`);
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date);
}
