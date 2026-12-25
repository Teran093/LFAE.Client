// TODO: i18n (the locale is fixed to English until the site has an i18n system)
const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  // ISO dates (YYYY-MM-DD) are parsed as UTC; formatting in UTC keeps the same day everywhere
  timeZone: 'UTC',
});

const DAY_FORMAT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: 'UTC' });
const MONTH_FORMAT = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Day and month of an ISO date as separate parts, for date badges: { day: "5", month: "Dec 2026" }. */
export function dateBadge(date: string): { day: string; month: string } {
  const value = new Date(date);
  return { day: DAY_FORMAT.format(value), month: MONTH_FORMAT.format(value) };
}

/**
 * Formats an ISO date, or a range of them, for people: "5 December 2026",
 * "5–7 December 2026" or "30 November – 2 December 2026".
 */
export function formatDateRange(start: string, end?: string): string {
  const startDate = new Date(start);
  if (!end || end === start) {
    return DATE_FORMAT.format(startDate);
  }
  return DATE_FORMAT.formatRange(startDate, new Date(end));
}

/**
 * Today's date as YYYY-MM-DD in the ministry's time zone, so the server and the browser agree on
 * what is past. ISO dates compare correctly as plain strings.
 */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
}
