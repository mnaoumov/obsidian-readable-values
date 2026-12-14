import { getMandatoryNamedGroup } from '@mnaoumov/typescript-lib/reg-exp';

import type { ValueMatch } from '../values/value-match.ts';

import {
  matchAtBoundaries,
  ValuePreset
} from '../values/value-match.ts';

/**
 * The settings that decide how sizes and durations are shown.
 */
export interface FindSizesAndDurationsSettings {
  /**
   * The locale to show the numbers in. `undefined` is the reader's own.
   */
  readonly locale: string | undefined;
}

interface FindQuantitiesParams {
  /**
   * Formats one match, or returns `null` to leave it alone.
   */
  readonly format: (match: RegExpExecArray) => null | string;
  readonly preset: ValuePreset;
  readonly regExp: RegExp;
  readonly text: string;
}

interface Unit {
  readonly name: string;
  readonly size: number;
}

const BYTES_PER_KIBIBYTE = 1024;
// Largest first, so the first unit a size reaches is the one it is shown in.
const SIZE_UNITS: readonly Unit[] = ['KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB']
  .map((name, index) => ({ name, size: BYTES_PER_KIBIBYTE ** (index + 1) }))
  .reverse();
const MAX_SIZE_FRACTION_DIGITS = 2;

const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const MAX_SECOND_FRACTION_DIGITS = 3;
const DURATION_UNITS: readonly Unit[] = [
  { name: 'd', size: HOURS_PER_DAY * MINUTES_PER_HOUR * SECONDS_PER_MINUTE },
  { name: 'h', size: MINUTES_PER_HOUR * SECONDS_PER_MINUTE },
  { name: 'min', size: SECONDS_PER_MINUTE }
];

// A quantity never starts after a letter, a digit or a character that makes it part of something else, as with a raw
// number.
const BEFORE_CHAR_REG_EXP = /[\p{L}\p{N}_.,'+#@/\\:%&=~-]/u;
// A whole number, a space, and the unit as a word of its own. The space is required, so `1990s` stays a decade.
const SIZE_REG_EXP = /(?<count>\d+)[ \u{A0}](?:B|bytes?)(?![\p{L}\p{N}_])/gu;
const DURATION_REG_EXP = /(?<count>\d+)[ \u{A0}](?<unit>ms|s)(?![\p{L}\p{N}_])/gu;

/**
 * Finds the durations in seconds or milliseconds in a text, such as `5400 s` or `1500 ms`, to show in days, hours,
 * minutes and seconds, `1 h 30 min` and `1.5 s`, while a copy keeps the text as written. A duration in seconds under a
 * minute and one in milliseconds under a second are left alone, since no larger unit fits them.
 *
 * @param text - The text, such as one line of a note.
 * @param settings - The settings that decide how the numbers are shown.
 * @returns The durations, in text order.
 */
export function findDurations(text: string, settings: FindSizesAndDurationsSettings): ValueMatch[] {
  const secondFormat = new Intl.NumberFormat(settings.locale, { maximumFractionDigits: MAX_SECOND_FRACTION_DIGITS });
  const wholeFormat = new Intl.NumberFormat(settings.locale, { maximumFractionDigits: 0 });
  return findQuantities({
    format: (match) => {
      const count = Number(getMandatoryNamedGroup(match, 'count'));
      const isMilliseconds = getMandatoryNamedGroup(match, 'unit') === 'ms';
      const seconds = isMilliseconds ? count / MILLISECONDS_PER_SECOND : count;
      if (seconds < (isMilliseconds ? 1 : SECONDS_PER_MINUTE)) {
        return null;
      }
      const parts: string[] = [];
      let rest = seconds;
      for (const unit of DURATION_UNITS) {
        const unitCount = Math.floor(rest / unit.size);
        if (unitCount === 0) {
          continue;
        }
        parts.push(`${wholeFormat.format(unitCount)} ${unit.name}`);
        rest -= unitCount * unit.size;
      }
      if (rest > 0) {
        parts.push(`${secondFormat.format(rest)} s`);
      }
      return parts.join(' ');
    },
    preset: ValuePreset.Duration,
    regExp: DURATION_REG_EXP,
    text
  });
}

/**
 * Finds the sizes in bytes in a text, such as `1536000000 B`, to show in the largest binary unit they reach,
 * `1.43 GiB`, while a copy keeps the text as written. A size under 1 KiB is left alone.
 *
 * @param text - The text, such as one line of a note.
 * @param settings - The settings that decide how the numbers are shown.
 * @returns The sizes, in text order.
 */
export function findSizes(text: string, settings: FindSizesAndDurationsSettings): ValueMatch[] {
  const numberFormat = new Intl.NumberFormat(settings.locale, { maximumFractionDigits: MAX_SIZE_FRACTION_DIGITS });
  return findQuantities({
    format: (match) => {
      const bytes = Number(getMandatoryNamedGroup(match, 'count'));
      const unit = SIZE_UNITS.find((sizeUnit) => bytes >= sizeUnit.size);
      return unit === undefined ? null : `${numberFormat.format(bytes / unit.size)} ${unit.name}`;
    },
    preset: ValuePreset.Size,
    regExp: SIZE_REG_EXP,
    text
  });
}

function findQuantities(params: FindQuantitiesParams): ValueMatch[] {
  const matches: ValueMatch[] = [];
  for (const match of matchAtBoundaries({ beforeCharRegExp: BEFORE_CHAR_REG_EXP, regExp: params.regExp, text: params.text })) {
    const display = params.format(match);
    if (display === null) {
      continue;
    }
    matches.push({
      display,
      from: match.index,
      groups: [],
      kind: 'replaced',
      preset: params.preset,
      raw: match[0],
      to: match.index + match[0].length
    });
  }
  return matches;
}
