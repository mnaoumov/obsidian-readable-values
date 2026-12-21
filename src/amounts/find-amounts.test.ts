import {
  describe,
  expect,
  it
} from 'vitest';

import type { FindAmountsSettings } from './find-amounts.ts';

import {
  NARROW_NO_BREAK_SPACE,
  NO_BREAK_SPACE,
  RIGHT_SINGLE_QUOTATION_MARK,
  THIN_SPACE
} from '../values/characters.ts';
import { AmbiguousSeparator } from './ambiguous-separator.ts';
import { findAmounts } from './find-amounts.ts';

const DEFAULTS: FindAmountsSettings = {
  ambiguousSeparator: AmbiguousSeparator.Skip,
  longNumberMinDigits: 5,
  shouldGroupCurrencyAmounts: true,
  shouldGroupLongNumbers: false,
  shouldShowCopyButton: true
};

function rawForms(text: string, settings: Partial<FindAmountsSettings> = {}): string[] {
  return findAmounts(text, { ...DEFAULTS, ...settings }).map((match) => `${match.kind}:${text.slice(match.from, match.to)}=${match.raw}`);
}

describe('findAmounts', () => {
  describe('raw numbers', () => {
    it('groups a number followed by a currency code', () => {
      const [match] = findAmounts('Paid 5539 MXN today', DEFAULTS);
      expect(match).toEqual({ display: '5539', from: 5, groups: [{ from: 1, to: 4 }], kind: 'raw', preset: 'amount', raw: '5539', to: 9 });
    });

    it('groups a number preceded by a currency code, decimals included', () => {
      const [match] = findAmounts('USD 1234567.89', DEFAULTS);
      expect(match).toEqual({
        decimalOffset: 7,
        display: '1234567.89',
        from: 4,
        groups: [{ from: 1, to: 4 }, { from: 4, to: 7 }],
        kind: 'raw',
        preset: 'amount',
        raw: '1234567.89',
        to: 14
      });
    });

    it('keeps the sign out of the first group', () => {
      const [match] = findAmounts('-123456 EUR', DEFAULTS);
      expect(match?.groups).toEqual([{ from: 4, to: 7 }]);
      expect(match?.raw).toBe('-123456');
    });

    it('accepts a no-break space before the code', () => {
      expect(rawForms(`1234${NO_BREAK_SPACE}UAH`)).toEqual(['raw:1234=1234']);
    });

    it('leaves alone a number next to three letters that are not a currency', () => {
      expect(rawForms('1234 ABC and XYZ 1234')).toEqual([]);
    });

    it('leaves alone a code glued to a word', () => {
      expect(rawForms('1234 USDT and xUSD 1234')).toEqual([]);
    });

    it('never groups a number shorter than four digits', () => {
      expect(rawForms('999 USD', { longNumberMinDigits: 4, shouldGroupLongNumbers: true })).toEqual([]);
    });

    it('groups currency amounts only when that setting is on', () => {
      expect(rawForms('5539 MXN', { shouldGroupCurrencyAmounts: false })).toEqual([]);
    });

    it('groups long numbers only when that setting is on', () => {
      expect(rawForms('Population 1234567')).toEqual([]);
      expect(rawForms('Population 1234567', { shouldGroupLongNumbers: true })).toEqual(['raw:1234567=1234567']);
    });

    it('keeps years under the long-number minimum', () => {
      expect(rawForms('In 2026 there were 12345', { shouldGroupLongNumbers: true })).toEqual(['raw:12345=12345']);
    });

    it.each([
      ['an id', 'Item AB12345 USD'],
      ['a version', 'Version 1.16.0'],
      ['a date', '2026-12-05'],
      ['a phone number', '+525512345678'],
      ['a time', '10:30:45'],
      ['a path', 'folder/12345'],
      ['a decimal glued to a word', '12345x']
    ])('leaves alone %s', (_kind, text) => {
      expect(rawForms(text, { longNumberMinDigits: 4, shouldGroupLongNumbers: true })).toEqual([]);
    });
  });

  describe('formatted numbers', () => {
    it.each([
      ['1,234.56', '1234.56'],
      ['1.234,56', '1234.56'],
      ['1\'234.56', '1234.56'],
      [`1${RIGHT_SINGLE_QUOTATION_MARK}234`, '1234'],
      [`1${NO_BREAK_SPACE}234,56`, '1234.56'],
      [`1${NARROW_NO_BREAK_SPACE}234`, '1234'],
      [`1${THIN_SPACE}234.5`, '1234.5'],
      ['1 234,56', '1234.56'],
      ['12 345 678.9', '12345678.9'],
      ['1,234,567', '1234567'],
      ['-1,234.56', '-1234.56']
    ])('reads %s as %s', (text, raw) => {
      expect(rawForms(`Total ${text}.`)).toEqual([`formatted:${text}=${raw}`]);
    });

    it('leaves a plain-space number with no decimal part alone, since it could be two numbers', () => {
      expect(rawForms('Rooms 1 234')).toEqual([]);
    });

    it('leaves a single separator alone by default', () => {
      expect(rawForms('1,234 and 1.234')).toEqual([]);
    });

    it('reads a single comma as a group mark when told to', () => {
      expect(rawForms('1,234 and 1.234', { ambiguousSeparator: AmbiguousSeparator.Comma })).toEqual(['formatted:1,234=1234']);
    });

    it('reads dots as group marks when told to', () => {
      expect(rawForms('1,234 and 1.234.567', { ambiguousSeparator: AmbiguousSeparator.Dot })).toEqual(['formatted:1.234.567=1234567']);
    });

    it('prefers a certain reading over an overlapping single-separator one', () => {
      expect(rawForms('1 234,567', { ambiguousSeparator: AmbiguousSeparator.Comma })).toEqual(['formatted:1 234,567=1234.567']);
    });

    it('finds no formatted number when the copy button is off', () => {
      expect(rawForms('1,234.56', { shouldShowCopyButton: false })).toEqual([]);
    });

    it('prefers the formatted reading over a raw one', () => {
      expect(rawForms('USD 1,234,567.89 and 5539 MXN')).toEqual(['formatted:1,234,567.89=1234567.89', 'raw:5539=5539']);
    });

    it('leaves alone a formatted number glued to a word', () => {
      expect(rawForms('v1,234.56 and 1,234.56x')).toEqual([]);
    });
  });
});
