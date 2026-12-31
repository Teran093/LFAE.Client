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

const LONG_MONTH_FORMAT = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const DAY_MONTH_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const WEEKDAY_FORMAT = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' });

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Day and month of an ISO date as separate parts, for date badges: { day: "5", month: "Dec 2026" }. */
export function dateBadge(date: string): { day: string; month: string } {
  const value = new Date(date);
  return { day: DAY_FORMAT.format(value), month: MONTH_FORMAT.format(value) };
}

/** The day of the week of an ISO date: "Saturday". */
export function formatWeekday(date: string): string {
  return WEEKDAY_FORMAT.format(new Date(date));
}

/**
 * Formats an ISO date, or a range of them, for people: "5 December 2026",
 * "5–7 December 2026" or "30 November – 2 December 2026".
 */
export function formatDateRange(start: string, end?: string | null): string {
  const startDate = new Date(start);
  if (!end || end === start) {
    return DATE_FORMAT.format(startDate);
  }
  return DATE_FORMAT.formatRange(startDate, new Date(end));
}

/**
 * The days of an event to show large, apart from the month: "14–17" and "May 2027". From one month to
 * another they need the months too: "30 Nov – 2 Dec" and "2026" (`isLong`, for a smaller text).
 */
export function shortDateRange(
  start: string,
  end?: string | null,
): { days: string; month: string; isLong: boolean } {
  const from = new Date(start);
  const to = new Date(end || start);
  const month = LONG_MONTH_FORMAT.format(from);
  if (month === LONG_MONTH_FORMAT.format(to)) {
    const [first, last] = [DAY_FORMAT.format(from), DAY_FORMAT.format(to)];
    return { days: first === last ? first : `${first}–${last}`, month, isLong: false };
  }
  const [firstYear, lastYear] = [from.getUTCFullYear(), to.getUTCFullYear()];
  return {
    days: `${DAY_MONTH_FORMAT.format(from)} – ${DAY_MONTH_FORMAT.format(to)}`,
    month: firstYear === lastYear ? `${firstYear}` : `${firstYear} – ${lastYear}`,
    isLong: true,
  };
}

/**
 * Today's date as YYYY-MM-DD in the ministry's time zone, so the server and the browser agree on
 * what is past. ISO dates compare correctly as plain strings.
 */
export function todayIso(timeZone = 'Europe/Madrid'): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date());
}

/**
 * Days from now until an ISO instant, or 0 once it has passed. Part of a day counts as one, so "0"
 * always means that the time is over.
 */
export function daysUntil(instant: string, now = new Date()): number {
  const milliseconds = new Date(instant).getTime() - now.getTime();
  return Math.max(0, Math.ceil(milliseconds / MS_PER_DAY));
}
