/**
 * Where a date's distance from today, such as `2 days ago`, is shown.
 */
export enum RelativeDateForm {
  /**
   * After the date: `2026-12-05 (2 days ago)`.
   */
  AfterDate = 'after-date',

  /**
   * In place of the date: `2 days ago`.
   */
  InPlaceOfDate = 'in-place-of-date',

  /**
   * Nowhere.
   */
  Off = 'off',

  /**
   * Only in the tooltip a hover shows.
   */
  Tooltip = 'tooltip'
}

/**
 * Parameters for {@link formatRelativeDate}.
 */
export interface FormatRelativeDateParams {
  /**
   * The date, as its midnight in UTC.
   */
  readonly date: Date;

  /**
   * The locale to write the distance in. `undefined` is the reader's own.
   */
  readonly locale: string | undefined;

  /**
   * The most days the date may be from today.
   */
  readonly maxDays: number;

  /**
   * The current day, as its midnight in UTC.
   */
  readonly today: Date;
}

interface Distance {
  readonly count: number;
  readonly unit: 'day' | 'month' | 'week' | 'year';
}

const MILLISECONDS_IN_DAY = 86_400_000;
const DAYS_IN_WEEK = 7;
const MONTHS_IN_YEAR = 12;

/**
 * The fewest complete weeks, months or years that are counted in that unit rather than in the smaller one, so the part
 * that is dropped never outweighs what is said.
 */
const MIN_UNIT_COUNT = 2;

/**
 * Says how far a date is from today, such as `yesterday`, `2 days ago` or `in 3 weeks`: in days under two weeks, then in
 * complete weeks, months and years.
 *
 * @param params - The parameters.
 * @returns The distance in words, or `null` when the date is further away than the limit.
 */
export function formatRelativeDate(params: FormatRelativeDateParams): null | string {
  const { date, locale, maxDays, today } = params;
  if (Math.abs(countDays(today, date)) > maxDays) {
    return null;
  }
  const isPast = date < today;
  const { count, unit } = isPast ? measureDistance(date, today) : measureDistance(today, date);
  // `auto` gives `yesterday` and `tomorrow`. Only days take it: `last week` would name a calendar week, not a distance.
  return new Intl.RelativeTimeFormat(locale, { numeric: unit === 'day' ? 'auto' : 'always' }).format(isPast ? -count : count, unit);
}

/**
 * Reads the current day in the reader's time zone.
 *
 * @returns Its midnight in UTC, the form the dates of a note are read in.
 */
export function getToday(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function countCompleteMonths(from: Date, to: Date): number {
  const months = (to.getUTCFullYear() - from.getUTCFullYear()) * MONTHS_IN_YEAR + to.getUTCMonth() - from.getUTCMonth();
  return to.getUTCDate() < from.getUTCDate() ? months - 1 : months;
}

function countDays(from: Date, to: Date): number {
  return (to.getTime() - from.getTime()) / MILLISECONDS_IN_DAY;
}

function measureDistance(from: Date, to: Date): Distance {
  const months = countCompleteMonths(from, to);
  if (months >= MIN_UNIT_COUNT * MONTHS_IN_YEAR) {
    return { count: Math.floor(months / MONTHS_IN_YEAR), unit: 'year' };
  }
  if (months >= MIN_UNIT_COUNT) {
    return { count: months, unit: 'month' };
  }
  const days = countDays(from, to);
  return days >= MIN_UNIT_COUNT * DAYS_IN_WEEK ? { count: Math.floor(days / DAYS_IN_WEEK), unit: 'week' } : { count: days, unit: 'day' };
}
