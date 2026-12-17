const DAY = 86_400_000;

// The telescope shows eight weeks of the galaxy, and its arrows turn it by four.
export const SPAN = 56;
export const TURN = 28;

// A note's date is a day with no time, so every day here is a midnight in UTC: the galaxy is the same in every time
// zone.
const midnight = (date: string) => Date.parse(`${date}T00:00:00Z`);

const monthStart = (t: number, months = 0) => {
  const d = new Date(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1);
};

export type Galaxy = {
  // Day 0: the first of the first note's month.
  t0: number;
  // In days, to the first of the month two months past the newest note's, which leaves room after it.
  length: number;
  // The first of each month, as days.
  months: number[];
};

// The galaxy from the first note to the newest, both dates as 2026-12-16.
export const galaxyOf = (first: string, newest: string): Galaxy => {
  const t0 = monthStart(midnight(first));
  const end = monthStart(midnight(newest), 2);
  const months: number[] = [];
  for (let t = t0; t < end; t = monthStart(t, 1)) {
    months.push(Math.round((t - t0) / DAY));
  }
  return { t0, length: Math.round((end - t0) / DAY), months };
};

export const dayOf = (galaxy: Galaxy, date: string) =>
  Math.round((midnight(date) - galaxy.t0) / DAY);

// A note's date as a Date, for Intl: format it in UTC.
export const dateOfNote = (date: string) => new Date(midnight(date));

// Day d of the galaxy, as a Date for Intl or as 2026.12.16.
export const dateOfDay = (galaxy: Galaxy, d: number) =>
  new Date(galaxy.t0 + d * DAY);

export const dottedDay = (galaxy: Galaxy, d: number) =>
  dateOfDay(galaxy, d).toISOString().slice(0, 10).replaceAll("-", ".");
