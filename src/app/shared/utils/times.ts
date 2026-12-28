/** Every quarter of an hour as HH:mm, from 06:00 to 05:45, so the usual times come first. */
export const QUARTERS: readonly string[] = Array.from({ length: 24 * 4 }, (_, i) => {
  const hour = (6 + Math.floor(i / 4)) % 24;
  return `${String(hour).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`;
});

/** Reads a time typed by hand: "19", "19:10", "19.10", "19h10" or "1910". Null: not a time. */
export function parseTime(text: string): string | null {
  const parts = /^(\d{1,2})(?:(?:\s*[:.h]\s*|\s+)(\d\d)?|(\d\d))?$/i.exec(text.trim());
  if (!parts) {
    return null;
  }
  const hour = parts[1].padStart(2, '0');
  const minutes = parts[2] ?? parts[3] ?? '00';
  return Number(hour) < 24 && Number(minutes) < 60 ? `${hour}:${minutes}` : null;
}

/**
 * The times to offer while someone types: first the one typed, then the quarters that start like
 * it. "19" gives 19:00 to 19:45, and "19:10" gives 19:10 although it isn't a quarter.
 */
export function matchingTimes(typed: string): string[] {
  const parts = /^(\d{1,4})(?:(\s*[:.h]\s*|\s+)(\d{0,2}))?$/i.exec(typed.trim());
  if (!parts) {
    return [];
  }
  const [, start, separator, minutes = ''] = parts;
  let starts = [start];
  if (separator) {
    starts = [start.padStart(2, '0') + minutes];
  } else if (start.length !== 2) {
    // "1" may be 01:00 or the start of 10:00, and "130" 01:30 or 13:00. "13" is always the hour
    starts = [`0${start}`, start];
  }
  const quarters = starts.flatMap((digits) =>
    QUARTERS.filter((time) => time.replace(':', '').startsWith(digits)),
  );
  const exact = parseTime(typed);
  return [...new Set(exact ? [exact, ...quarters] : quarters)];
}

/** Puts a time in its place in the list of quarters, if it isn't one of them. */
export function quartersWith(time: string): readonly string[] {
  if (!time || QUARTERS.includes(time)) {
    return QUARTERS;
  }
  // The list starts at 06:00, so the hours after midnight go last
  const position = (value: string): string => (value < '06:00' ? `1${value}` : `0${value}`);
  return [...QUARTERS, time].sort((a, b) => (position(a) < position(b) ? -1 : 1));
}
