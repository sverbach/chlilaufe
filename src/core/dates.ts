export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;

/** The calendar date at `instant` in `timezone`, as YYYY-MM-DD. */
export function localDate(instant: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The Monday of the week that contains `date`. Both are YYYY-MM-DD. */
export function mondayOf(date: string): string {
  // Plain dates are handled in UTC, where every day has 24 hours.
  const day = new Date(`${date}T00:00:00Z`);
  const daysSinceMonday = (day.getUTCDay() + 6) % 7;
  return new Date(day.getTime() - daysSinceMonday * DAY).toISOString().slice(0, 10);
}
