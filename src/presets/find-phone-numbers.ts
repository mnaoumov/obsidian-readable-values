import type { ValueMatch } from '../values/value-match.ts';

import {
  groupsFromSizes,
  matchAtBoundaries,
  ValuePreset
} from '../values/value-match.ts';

/**
 * The country calling codes the ITU assigns (Recommendation E.164, its Annex to the Operational Bulletin). No code is
 * the start of another, so the first one that starts a number is its code.
 */
const COUNTRY_CODE_TABLE = '1 7 20 27 30 31 32 33 34 36 39 40 41 43 44 45 46 47 48 49 51 52 53 54 55 56 57 58 60 61 62 63 64 65 66 81 82 84 86 '
  + '90 91 92 93 94 95 98 211 212 213 216 218 220-258 260-269 290 291 297 298 299 350-359 370-383 385 386 387 389 '
  + '420 421 423 500-509 590-599 670 672-683 685-692 800 808 850 852 853 855 856 870 878 880-883 886 888 960-968 '
  + '970-977 979 992-996 998';
const COUNTRY_CODES = new Set(COUNTRY_CODE_TABLE.split(' ').flatMap((entry) => expandRange(entry)));

const MAX_COUNTRY_CODE_LENGTH = 3;
const NORTH_AMERICAN_COUNTRY_CODE = '1';

const NORTH_AMERICAN_NATIONAL_LENGTH = 10;
const GROUP_SIZE = 3;
const LONG_GROUP_SIZE = 4;
const SHORTEST_SPLIT_LENGTH = 5;
const NORTH_AMERICAN_SIZES = [GROUP_SIZE, GROUP_SIZE, LONG_GROUP_SIZE];

// A phone number never starts after a letter, a digit or a character that makes it part of something else, such as a
// query string (`?tel=+...`) or a sum (`1+2`).
const BEFORE_CHAR_REG_EXP = /[\p{L}\p{N}_+./\\:#@=&%-]/u;
// E.164: a `+`, then at most 15 digits, the first not a zero. Seven is the fewest a real number has.
const PHONE_NUMBER_REG_EXP = /\+[1-9]\d{6,14}(?![\p{L}\p{N}_]|[-./:]\p{N})/gu;

/**
 * Finds the phone numbers written in the E.164 form, such as `+12025550123`, to show their country code and digit
 * groups apart while a copy keeps the E.164 form.
 *
 * @param text - The text, such as one line of a note.
 * @returns The phone numbers, in text order.
 */
export function findPhoneNumbers(text: string): ValueMatch[] {
  const matches: ValueMatch[] = [];
  for (const match of matchAtBoundaries({ beforeCharRegExp: BEFORE_CHAR_REG_EXP, regExp: PHONE_NUMBER_REG_EXP, text })) {
    const digits = match[0].slice(1);
    const countryCode = findCountryCode(digits);
    if (countryCode === null) {
      continue;
    }
    const nationalLength = digits.length - countryCode.length;
    matches.push({
      display: match[0],
      from: match.index,
      groups: groupsFromSizes([1 + countryCode.length, ...getNationalSizes(countryCode, nationalLength)]),
      kind: 'raw',
      preset: ValuePreset.PhoneNumber,
      raw: match[0],
      to: match.index + match[0].length
    });
  }
  return matches;
}

/**
 * Expands one entry of the country code table: a code, or a range of codes written `first-last`.
 *
 * @param entry - The entry.
 * @returns The codes.
 */
function expandRange(entry: string): string[] {
  const bounds = entry.split('-').map(Number);
  const first = Math.min(...bounds);
  return Array.from({ length: Math.max(...bounds) - first + 1 }, (_, index) => String(first + index));
}

function findCountryCode(digits: string): null | string {
  for (let length = 1; length <= MAX_COUNTRY_CODE_LENGTH; length++) {
    const code = digits.slice(0, length);
    if (COUNTRY_CODES.has(code)) {
      return code;
    }
  }
  return null;
}

/**
 * Splits a national number into groups: `202 555 0123` in North America, and elsewhere groups of three that end on one
 * or two groups of four, so no group is shorter than three digits.
 *
 * @param countryCode - The country calling code.
 * @param length - How many digits the national number has.
 * @returns The size of each group.
 */
function getNationalSizes(countryCode: string, length: number): number[] {
  if (countryCode === NORTH_AMERICAN_COUNTRY_CODE && length === NORTH_AMERICAN_NATIONAL_LENGTH) {
    return NORTH_AMERICAN_SIZES;
  }
  if (length < SHORTEST_SPLIT_LENGTH) {
    return [length];
  }
  if (length === SHORTEST_SPLIT_LENGTH) {
    return [SHORTEST_SPLIT_LENGTH - GROUP_SIZE, GROUP_SIZE];
  }
  // Each group of four takes one digit of the remainder, so the remainder is how many there are.
  const longGroupCount = length % GROUP_SIZE;
  const shortGroupCount = (length - longGroupCount * LONG_GROUP_SIZE) / GROUP_SIZE;
  return [...Array.from({ length: shortGroupCount }, () => GROUP_SIZE), ...Array.from({ length: longGroupCount }, () => LONG_GROUP_SIZE)];
}
