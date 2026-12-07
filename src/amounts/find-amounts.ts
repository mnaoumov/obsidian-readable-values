import { AmbiguousSeparator } from './ambiguous-separator.ts';

/**
 * A digit group of a raw number that is shown apart from the one before it.
 */
export interface AmountGroup {
  /**
   * The offset the group starts at, relative to the number's start.
   */
  readonly from: number;

  /**
   * The offset the group ends at, relative to the number's start.
   */
  readonly to: number;
}

/**
 * How a number was written.
 */
export type AmountKind = 'formatted' | 'raw';

/**
 * A number found in a text, with what the reader sees and what a copy yields.
 */
export interface AmountMatch {
  /**
   * The offset the number starts at, its sign included.
   */
  readonly from: number;

  /**
   * Every digit group after the first, with offsets relative to {@link from}. Empty for a formatted number, which
   * already shows its groups.
   */
  readonly groups: readonly AmountGroup[];

  /**
   * Whether the number was written with separators (`formatted`), or as bare digits (`raw`).
   */
  readonly kind: AmountKind;

  /**
   * The raw form: an optional `-`, the digits with no separator, and `.` before a decimal part.
   */
  readonly raw: string;

  /**
   * The offset the number ends at.
   */
  readonly to: number;
}

/**
 * The settings that decide which numbers are found.
 */
export interface FindAmountsSettings {
  readonly ambiguousSeparator: AmbiguousSeparator;
  readonly longNumberMinDigits: number;
  readonly shouldGroupCurrencyAmounts: boolean;
  readonly shouldGroupLongNumbers: boolean;
  readonly shouldShowCopyButton: boolean;
}

interface FormattedPattern {
  readonly regExp: RegExp;
  readonly toRaw: (text: string) => string;
}

const GROUP_SIZE = 3;
const MIN_GROUPED_DIGITS = GROUP_SIZE + 1;

// The group marks that only ever group: a no-break space, a narrow no-break space and a thin space.
const SPACE_MARKS = String.raw`\xA0\u{202F}\u{2009}`;
// The apostrophes that group digits in Switzerland: a straight one and a right single quotation mark.
const APOSTROPHES = String.raw`'\u{2019}`;

// A number never starts right after a letter, a digit or a character that makes it part of something else: a version
// (`1.16.0`), an id (`AB1234`), a phone number (`+52...`), a path, a time or a date (`2026-12-05`). Checked by hand
// rather than with a lookbehind, which iOS before 16.4 does not support.
const BEFORE_CHAR_REG_EXP = new RegExp(String.raw`[\p{L}\p{N}_.,${APOSTROPHES}+#@/\\:%&=~${SPACE_MARKS}-]`, 'u');
// And it never ends right before one: `1.16.0` is not `1.16` followed by `.0`.
const AFTER = String.raw`(?![\p{L}\p{N}_]|[.,${APOSTROPHES}:/\-${SPACE_MARKS}]\p{N})`;

const CURRENCY_CODES = new Set(Intl.supportedValuesOf('currency'));
const CODE_BEFORE_REG_EXP = /(?:^|[^\p{L}\p{N}_])(?<code>[A-Z]{3})[ \u{A0}]?$/u;
const CODE_AFTER_REG_EXP = /^[ \u{A0}]?(?<code>[A-Z]{3})(?![\p{L}\p{N}_])/u;
const RAW_REG_EXP = createRegExp(String.raw`\d+(?:\.\d+)?`);

const CERTAIN_PATTERNS: readonly FormattedPattern[] = [
  // `1,234.56`: commas group, a dot ends the integer part.
  { regExp: createRegExp(String.raw`\d{1,3}(?:,\d{3})+\.\d+`), toRaw: (text) => text.replaceAll(',', '') },
  // `1.234,56`: dots group, a comma ends the integer part.
  { regExp: createRegExp(String.raw`\d{1,3}(?:\.\d{3})+,\d+`), toRaw: (text) => text.replaceAll('.', '').replace(',', '.') },
  // `1'234.56`: an apostrophe only ever groups.
  {
    regExp: createRegExp(String.raw`\d{1,3}(?:[${APOSTROPHES}]\d{3})+(?:\.\d+)?`),
    toRaw: (text) => text.replaceAll(new RegExp(`[${APOSTROPHES}]`, 'gu'), '')
  },
  // `1 234,56` with a no-break, narrow no-break or thin space: such a space only ever groups.
  {
    regExp: createRegExp(String.raw`\d{1,3}(?:[${SPACE_MARKS}]\d{3})+(?:[.,]\d+)?`),
    toRaw: (text) => text.replaceAll(new RegExp(`[${SPACE_MARKS}]`, 'gu'), '').replace(',', '.')
  },
  // `1 234,56` with a plain space is a grouped number only with its decimal part; `1 234` could be two numbers.
  { regExp: createRegExp(String.raw`\d{1,3}(?: \d{3})+[.,]\d+`), toRaw: (text) => text.replaceAll(' ', '').replace(',', '.') },
  // `1,234,567`: a decimal mark appears once, so two commas group.
  { regExp: createRegExp(String.raw`\d{1,3}(?:,\d{3}){2,}`), toRaw: (text) => text.replaceAll(',', '') }
];

const AMBIGUOUS_PATTERNS: Readonly<Record<AmbiguousSeparator, readonly FormattedPattern[]>> = {
  [AmbiguousSeparator.Comma]: [{ regExp: createRegExp(String.raw`\d{1,3},\d{3}`), toRaw: (text) => text.replace(',', '') }],
  [AmbiguousSeparator.Dot]: [{ regExp: createRegExp(String.raw`\d{1,3}(?:\.\d{3})+`), toRaw: (text) => text.replaceAll('.', '') }],
  [AmbiguousSeparator.Skip]: []
};

/**
 * Finds the numbers in a text that are shown in a readable form: raw numbers that are grouped, and formatted numbers
 * that get a copy-raw button.
 *
 * @param text - The text, such as one line of a note.
 * @param settings - The settings that decide which numbers count.
 * @returns The numbers, in text order, never overlapping.
 */
export function findAmounts(text: string, settings: FindAmountsSettings): AmountMatch[] {
  const matches: AmountMatch[] = [];

  if (settings.shouldShowCopyButton) {
    for (const pattern of [...CERTAIN_PATTERNS, ...AMBIGUOUS_PATTERNS[settings.ambiguousSeparator]]) {
      for (const match of matchAtBoundaries(text, pattern.regExp)) {
        addIfFree(matches, {
          from: match.index,
          groups: [],
          kind: 'formatted',
          raw: pattern.toRaw(match[0]),
          to: match.index + match[0].length
        });
      }
    }
  }

  for (const match of matchAtBoundaries(text, RAW_REG_EXP)) {
    const digits = match[0];
    const from = match.index;
    const to = from + digits.length;
    const integerStart = digits.startsWith('-') ? 1 : 0;
    const decimalIndex = digits.indexOf('.');
    const integerEnd = decimalIndex === -1 ? digits.length : decimalIndex;
    const integerDigitCount = integerEnd - integerStart;
    if (integerDigitCount < MIN_GROUPED_DIGITS) {
      continue;
    }
    const isLong = settings.shouldGroupLongNumbers && integerDigitCount >= settings.longNumberMinDigits;
    const isAmount = settings.shouldGroupCurrencyAmounts && hasCurrencyCode(text, from, to);
    if (!isLong && !isAmount) {
      continue;
    }
    addIfFree(matches, {
      from,
      groups: getGroups(integerStart, integerEnd),
      kind: 'raw',
      raw: digits,
      to
    });
  }

  return matches.sort((a, b) => a.from - b.from);
}

function addIfFree(matches: AmountMatch[], candidate: AmountMatch): void {
  if (matches.some((match) => match.from < candidate.to && candidate.from < match.to)) {
    return;
  }
  matches.push(candidate);
}

function createRegExp(body: string): RegExp {
  return new RegExp(`-?(?:${body})${AFTER}`, 'gu');
}

function getGroups(integerStart: number, integerEnd: number): AmountGroup[] {
  const groups: AmountGroup[] = [];
  const firstGroupLength = (integerEnd - integerStart) % GROUP_SIZE || GROUP_SIZE;
  for (let from = integerStart + firstGroupLength; from < integerEnd; from += GROUP_SIZE) {
    groups.push({ from, to: from + GROUP_SIZE });
  }
  return groups;
}

function hasCurrencyCode(text: string, from: number, to: number): boolean {
  const codeBefore = CODE_BEFORE_REG_EXP.exec(text.slice(0, from))?.groups?.['code'];
  const codeAfter = CODE_AFTER_REG_EXP.exec(text.slice(to))?.groups?.['code'];
  return [codeBefore, codeAfter].some((code) => code !== undefined && CURRENCY_CODES.has(code));
}

/**
 * Lists the matches of a global regular expression that start at a number boundary.
 *
 * @param text - The text.
 * @param regExp - The global regular expression.
 * @returns The matches whose preceding character does not join them to something else.
 */
function matchAtBoundaries(text: string, regExp: RegExp): RegExpExecArray[] {
  return [...text.matchAll(regExp)].filter((match) => match.index === 0 || !BEFORE_CHAR_REG_EXP.test(text.charAt(match.index - 1)));
}
