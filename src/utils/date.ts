/**
 * Date helpers. Browser contexts run with timezoneId "UTC" (see playwright.config.ts),
 * so every formatter here works in UTC to match what the UI renders.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

export function daysFromNow(days: number, from: Date = new Date()): Date {
  const date = new Date(from.getTime() + days * DAY_MS);
  date.setUTCSeconds(0, 0);
  return date;
}

/** Value for <input type="datetime-local">, e.g. "2027-06-15T09:00". */
export function toDateTimeLocal(date: Date): string {
  return date.toISOString().slice(0, 16);
}

/** "15 Jun 2027" — the format used in the admin table and booking cards. */
export function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
