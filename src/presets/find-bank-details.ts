import type { ValueMatch } from '../values/value-match.ts';

import {
  addIfFree,
  groupsFromSizes,
  matchAtBoundaries,
  ValuePreset
} from '../values/value-match.ts';

// The length of an IBAN in each country that issues one, from the SWIFT IBAN registry: the country code, then the
// length.
const IBAN_LENGTH_TABLE = 'AD24 AE23 AL28 AT20 AZ28 BA20 BE16 BG22 BH22 BI27 BR29 BY28 CH21 CR22 CY28 CZ24 DE22 DJ27 DK18 DO28 '
  + 'EE20 EG29 ES24 FI18 FK18 FO18 FR27 GB22 GE22 GI23 GL18 GR27 GT28 HR21 HU28 IE22 IL23 IQ23 IS26 IT27 '
  + 'JO30 KW30 KZ20 LB28 LC32 LI21 LT20 LU20 LV21 LY25 MC27 MD24 ME22 MK19 MN20 MR27 MT31 MU30 NI28 NL18 '
  + 'NO15 OM23 PK24 PL28 PS29 PT25 QA29 RO24 RS22 RU33 SA24 SC31 SD18 SE24 SI19 SK24 SM27 SO23 ST25 SV28 '
  + 'TL23 TN24 TR26 UA29 VA22 VG24 XK20 YE30';

const COUNTRY_CODE_LENGTH = 2;
const IBAN_LENGTHS = new Map(IBAN_LENGTH_TABLE.split(' ').map((entry) => [entry.slice(0, COUNTRY_CODE_LENGTH), Number(entry.slice(COUNTRY_CODE_LENGTH))]));

const GROUP_SIZE = 4;
const IBAN_CHECK_MODULUS = 97n;
const IBAN_CHECK_REMAINDER = 1n;
const IBAN_PREFIX_LENGTH = 4;
// Read in base 36, `A` is 10 and `Z` is 35, the numbers ISO 13616 gives the letters.
const LETTER_DIGIT_RADIX = 36;
const CLABE_LENGTH = 18;
// The weights the Bank of Mexico gives the digits of a CLABE, repeated from the first digit, for its check digit.
// eslint-disable-next-line no-magic-numbers -- The weights are the definition itself; naming each would add nothing.
const CLABE_WEIGHTS = [3, 7, 1];
const DECIMAL_BASE = 10;

// An IBAN never starts after a letter, a digit or a character that joins it to something else, such as a path.
const IBAN_BEFORE_CHAR_REG_EXP = /[\p{L}\p{N}_./\\:#@+-]/u;
// Written as one run, as a payment form stores it.
const COMPACT_IBAN_REG_EXP = /[A-Z]{2}\d{2}[A-Z\d]{11,30}(?![\p{L}\p{N}_])/gu;
// Written in groups of four, as a bank statement prints it.
const SPACED_IBAN_REG_EXP = /[A-Z]{2}\d{2}(?: [A-Z\d]{4})+(?: [A-Z\d]{1,3})?(?![\p{L}\p{N}_])/gu;
// A CLABE has the same boundaries as a raw number, so a longer number or an id never holds one.
const CLABE_BEFORE_CHAR_REG_EXP = /[\p{L}\p{N}_.,'+#@/\\:%&=~-]/u;
const CLABE_REG_EXP = /\d{18}(?![\p{L}\p{N}_]|[.,:/-]\p{N})/gu;

/**
 * Finds the bank account numbers in a text: an IBAN, checked against its country's length and its check digits, and a
 * Mexican CLABE, checked against its check digit. One written as a single run is shown in groups of four; an IBAN
 * written in groups gets a button that copies it with no spaces.
 *
 * @param text - The text, such as one line of a note.
 * @returns The account numbers, in text order.
 */
export function findBankDetails(text: string): ValueMatch[] {
  const matches: ValueMatch[] = [];

  for (const match of matchAtBoundaries({ beforeCharRegExp: IBAN_BEFORE_CHAR_REG_EXP, regExp: COMPACT_IBAN_REG_EXP, text })) {
    if (isValidIban(match[0])) {
      addIfFree(matches, createGroupedMatch(match));
    }
  }

  for (const match of matchAtBoundaries({ beforeCharRegExp: IBAN_BEFORE_CHAR_REG_EXP, regExp: SPACED_IBAN_REG_EXP, text })) {
    const ibanText = cutToIbanLength(match[0]);
    const raw = ibanText.replaceAll(' ', '');
    if (isValidIban(raw)) {
      addIfFree(matches, {
        display: ibanText,
        from: match.index,
        groups: [],
        kind: 'formatted',
        preset: ValuePreset.BankDetails,
        raw,
        to: match.index + ibanText.length
      });
    }
  }

  for (const match of matchAtBoundaries({ beforeCharRegExp: CLABE_BEFORE_CHAR_REG_EXP, regExp: CLABE_REG_EXP, text })) {
    if (isValidClabe(match[0])) {
      addIfFree(matches, createGroupedMatch(match));
    }
  }

  return matches.sort((a, b) => a.from - b.from);
}

function createGroupedMatch(match: RegExpExecArray): ValueMatch {
  const length = match[0].length;
  const sizes = Array.from({ length: Math.ceil(length / GROUP_SIZE) }, (_, index) => Math.min(GROUP_SIZE, length - index * GROUP_SIZE));
  return {
    display: match[0],
    from: match.index,
    groups: groupsFromSizes(sizes),
    kind: 'raw',
    preset: ValuePreset.BankDetails,
    raw: match[0],
    to: match.index + length
  };
}

/**
 * Cuts a grouped IBAN at its country's length, so a word of four capitals after it, which the pattern takes for one
 * more group, is left out.
 *
 * @param text - The IBAN as written, in groups of four.
 * @returns The text up to the IBAN's last character, or the whole text when it is shorter than its country's length or
 * that length ends inside a group.
 */
function cutToIbanLength(text: string): string {
  const length = IBAN_LENGTHS.get(text.slice(0, COUNTRY_CODE_LENGTH)) ?? 0;
  // Every group after the first has a space before it.
  const end = length + Math.floor((length - 1) / GROUP_SIZE);
  return text.charAt(end) === ' ' ? text.slice(0, end) : text;
}

function isValidClabe(digits: string): boolean {
  let sum = 0;
  for (const [index, weight] of CLABE_WEIGHTS.entries()) {
    for (let position = index; position < CLABE_LENGTH - 1; position += CLABE_WEIGHTS.length) {
      sum += (Number(digits.charAt(position)) * weight) % DECIMAL_BASE;
    }
  }
  const expectedLastDigit = (DECIMAL_BASE - (sum % DECIMAL_BASE)) % DECIMAL_BASE;
  return Number(digits.charAt(CLABE_LENGTH - 1)) === expectedLastDigit;
}

/**
 * Checks an IBAN the way a bank does: its country's length, then ISO 13616's check, which reads the account part
 * followed by the country code and check digits as one number, each letter as a two-digit number from `A` = 10, and
 * needs it to leave 1 when divided by 97.
 *
 * @param iban - The IBAN, with no spaces.
 * @returns Whether it is a valid IBAN.
 */
function isValidIban(iban: string): boolean {
  if (IBAN_LENGTHS.get(iban.slice(0, COUNTRY_CODE_LENGTH)) !== iban.length) {
    return false;
  }
  const rearranged = iban.slice(IBAN_PREFIX_LENGTH) + iban.slice(0, IBAN_PREFIX_LENGTH);
  const numeric = rearranged.replaceAll(/[A-Z]/gu, (letter) => String(Number.parseInt(letter, LETTER_DIGIT_RADIX)));
  return BigInt(numeric) % IBAN_CHECK_MODULUS === IBAN_CHECK_REMAINDER;
}
