/** "40.46, -3.70", as Google Maps copies it; brackets and extra spaces are fine. */
const COORDINATES = /^\s*\(?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)?\s*$/;

/** Reads a "latitude, longitude" text; null when it isn't a place on the map. */
export function parseCoordinates(text: string): { latitude: number; longitude: number } | null {
  const match = COORDINATES.exec(text);
  if (!match) {
    return null;
  }
  const latitude = roundTo6(Number(match[1]));
  const longitude = roundTo6(Number(match[2]));
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return null;
  }
  return { latitude, longitude };
}

/** The text `parseCoordinates` reads back. */
export function formatCoordinates(latitude: number, longitude: number): string {
  return `${latitude}, ${longitude}`;
}

/** The API refuses more than 6 decimals; 6 are already about 10 cm. */
function roundTo6(value: number): number {
  return Number(value.toFixed(6));
}
