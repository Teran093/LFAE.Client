/**
 * Days as YYYY-MM-DD strings, without a time zone: they compare correctly as plain text. The sums
 * go through UTC, where every day has 24 hours.
 */

/** Reads a day typed by hand, day first: "25/12/2026", "25.12.26" or "25122026". Null: not a day. */
export function parseDay(text: string): string | null {
  const typed = text.trim();
  const iso = /^(\d{4})-(\d\d)-(\d\d)$/.exec(typed);
  if (iso) {
    return toDay(iso[1], iso[2], iso[3]);
  }
  const parts =
    /^(\d{1,2})[\s/.-]+(\d{1,2})[\s/.-]+(\d{4}|\d\d)$/.exec(typed) ??
    /^(\d\d)(\d\d)(\d{4}|\d\d)$/.exec(typed);
  if (!parts) {
    return null;
  }
  const [, day, month, year] = parts;
  return toDay(year.length === 2 ? `20${year}` : year, month, day);
}

/** A day the way it's shown in a text box: "25/12/2026". */
export function dayText(day: string): string {
  return day.split('-').reverse().join('/');
}

/** The day some days later (or earlier, with a negative number). */
export function addDays(day: string, days: number): string {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDay(date);
}

/** The same day some months later or earlier, or the last one of a month that is too short. */
export function addMonths(day: string, months: number): string {
  const [year, month, dayOfMonth] = day.split('-').map(Number);
  // Day 0 of a month is the last one of the month before
  const lastDay = new Date(Date.UTC(year, month + months, 0));
  lastDay.setUTCDate(Math.min(dayOfMonth, lastDay.getUTCDate()));
  return isoDay(lastDay);
}

/** The day itself, or the nearest one inside the limits ("" is no limit). */
export function clampDay(day: string, earliest: string, latest: string): string {
  if (earliest && day < earliest) {
    return earliest;
  }
  return latest && day > latest ? latest : day;
}

/** The weeks of a month (YYYY-MM), from Monday to Sunday. Null: a day of another month. */
export function weeksOf(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const next = addMonths(first, 1);
  // getUTCDay() counts from Sunday; the weeks here start on Monday
  const gap = (new Date(first).getUTCDay() + 6) % 7;
  const weeks: (string | null)[][] = [];
  for (let monday = addDays(first, -gap); monday < next; monday = addDays(monday, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, i) => {
        const day = addDays(monday, i);
        return day.startsWith(month) ? day : null;
      }),
    );
  }
  return weeks;
}

/** Null if the day doesn't exist. Years before 1900 are typing mistakes, like 0206 for 2026. */
function toDay(year: string, month: string, day: string): string | null {
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  // Date turns 31 February into 3 March, so the day must still be the one that was typed
  return Number(year) >= 1900 && isoDay(date) === iso ? iso : null;
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}
