import { getMandatoryNamedGroup } from '@mnaoumov/typescript-lib/reg-exp';

import type { ValueMatch } from '../values/value-match.ts';

import {
  matchAtBoundaries,
  ValuePreset
} from '../values/value-match.ts';
import {
  formatRelativeDate,
  getToday,
  RelativeDateForm
} from './relative-date.ts';

/**
 * How long the reader's form of a date is, as `Intl.DateTimeFormat` names it.
 */
export enum DateStyle {
  /**
   * `Saturday, December 5, 2026` in English.
   */
  Full = 'full',

  /**
   * `December 5, 2026` in English.
   */
  Long = 'long',

  /**
   * `Dec 5, 2026` in English.
   */
  Medium = 'medium',

  /**
   * `12/5/26` in English.
   */
  Short = 'short'
}

/**
 * The settings that decide how dates are shown.
 */
export interface FindDatesSettings {
  /**
   * How long the reader's form of a date is, or `null` to keep the date as written.
   */
  readonly dateStyle: DateStyle | null;

  /**
   * The locale to show dates in. `undefined` is the reader's own.
   */
  readonly locale: string | undefined;

  /**
   * Where a date's distance from today is shown.
   */
  readonly relativeDateForm: RelativeDateForm;

  /**
   * The most days a date may be from today for its distance to be shown.
   */
  readonly relativeDateMaxDays: number;

  /**
   * The day distances are counted from, as its midnight in UTC. Left out, it is the current day.
   */
  readonly today?: Date;
}

interface DateForms {
  readonly display: string;
  readonly printDisplay?: string;
  readonly tooltip?: string;
}

interface DateParts {
  readonly day: number;
  readonly month: number;
  readonly year: number;
}

interface GetDateFormsParams {
  /**
   * The date in the reader's form, or as written when dates are not reformatted.
   */
  readonly absoluteDate: string;

  /**
   * The date's distance from today, or `null` when it is not shown.
   */
  readonly relativeDate: null | string;

  readonly relativeDateForm: RelativeDateForm;

  /**
   * The date as written.
   */
  readonly written: string;
}

const MONTHS_IN_YEAR = 12;

// A date never starts after a letter, a digit or a character that makes it part of something else, such as a path
// (`notes/2026-12-05`), a range written with a slash, or a longer number (`12026-12-05`).
const BEFORE_CHAR_REG_EXP = /[\p{L}\p{N}_./\\:#@+-]/u;
// And it never ends before one: `2026-12-05T10:30` is a date and time, and `2026-12-05-1` an id.
const DATE_REG_EXP = /(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})(?![\p{L}\p{N}_]|[-./:]\p{N})/gu;

/**
 * Finds the ISO 8601 calendar dates in a text, such as `2026-12-05`, to show in the reader's form, with their distance
 * from today, or both, while a copy keeps the ISO form.
 *
 * @param text - The text, such as one line of a note.
 * @param settings - The settings that decide how a date is shown.
 * @returns The dates, in text order.
 */
export function findDates(text: string, settings: FindDatesSettings): ValueMatch[] {
  const { dateStyle, locale, relativeDateForm, relativeDateMaxDays, today = getToday() } = settings;
  const format = dateStyle === null ? null : new Intl.DateTimeFormat(locale, { dateStyle, timeZone: 'UTC' });
  const matches: ValueMatch[] = [];
  for (const match of matchAtBoundaries({ beforeCharRegExp: BEFORE_CHAR_REG_EXP, regExp: DATE_REG_EXP, text })) {
    const date = toUtcDate({
      day: Number(getMandatoryNamedGroup(match, 'day')),
      month: Number(getMandatoryNamedGroup(match, 'month')),
      year: Number(getMandatoryNamedGroup(match, 'year'))
    });
    if (date === null) {
      continue;
    }
    const written = match[0];
    const relativeDate = relativeDateForm === RelativeDateForm.Off ? null : formatRelativeDate({ date, locale, maxDays: relativeDateMaxDays, today });
    if (!format && relativeDate === null) {
      continue;
    }
    matches.push({
      ...getDateForms({ absoluteDate: format?.format(date) ?? written, relativeDate, relativeDateForm, written }),
      from: match.index,
      groups: [],
      kind: 'replaced',
      preset: ValuePreset.Date,
      raw: written,
      to: match.index + written.length
    });
  }
  return matches;
}

/**
 * Builds what the reader sees of a date: on the screen, in a print or an export, and in the tooltip.
 *
 * @param params - The parameters.
 * @returns The forms.
 */
function getDateForms(params: GetDateFormsParams): DateForms {
  const { absoluteDate, relativeDate, relativeDateForm, written } = params;
  if (relativeDate === null) {
    return { display: absoluteDate };
  }
  // Keyed by the form, so a new form fails to compile until it is handled here.
  const formsByRelativeDateForm: Readonly<Record<RelativeDateForm, DateForms>> = {
    [RelativeDateForm.AfterDate]: { display: `${absoluteDate} (${relativeDate})`, printDisplay: absoluteDate },
    [RelativeDateForm.InPlaceOfDate]: { display: relativeDate, printDisplay: absoluteDate },
    [RelativeDateForm.Off]: { display: absoluteDate },
    [RelativeDateForm.Tooltip]: { display: absoluteDate, tooltip: `${written} (${relativeDate})` }
  };
  return formsByRelativeDateForm[relativeDateForm];
}

function toUtcDate(parts: DateParts): Date | null {
  const { day, month, year } = parts;
  if (year === 0 || month < 1 || month > MONTHS_IN_YEAR) {
    return null;
  }
  const date = new Date(0);
  // `setUTCFullYear` takes the year as written, where `Date.UTC` would read `0099` as 1999.
  date.setUTCFullYear(year, month - 1, day);
  // A day past the month's end, or day 0, rolls over into another month, which is how `2026-02-30` and `2026-12-00`
  // are told from a real date.
  return date.getUTCDate() === day ? date : null;
}
