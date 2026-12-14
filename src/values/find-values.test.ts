import {
  describe,
  expect,
  it
} from 'vitest';

import type { FindValuesSettings } from './find-values.ts';

import { PluginSettings } from '../plugin-settings.ts';
import { findValues } from './find-values.ts';

const ALL_ON: FindValuesSettings = Object.assign(new PluginSettings(), {
  locale: 'en-US',
  shouldGroupLongNumbers: true,
  shouldShowDates: true,
  shouldShowDurations: true,
  shouldShowSizes: true
});

function presets(text: string, settings: FindValuesSettings = ALL_ON): string[] {
  return findValues(text, settings).map((match) => `${match.preset}:${text.slice(match.from, match.to)}`);
}

describe('findValues', () => {
  it('runs every preset and lists the values in text order', () => {
    expect(presets('5400 s on 2026-12-05 for 1234 USD, 2048 B, +12025550123, DE89370400440532013000')).toEqual([
      'duration:5400 s',
      'date:2026-12-05',
      'amount:1234',
      'size:2048 B',
      'phone-number:+12025550123',
      'bank-details:DE89370400440532013000'
    ]);
  });

  it('lets an earlier preset keep a value a later one would also take', () => {
    expect(presets('002010077777777771 and 1536000000 B')).toEqual(['bank-details:002010077777777771', 'size:1536000000 B']);
  });

  it('runs only the presets that are on', () => {
    const settings: FindValuesSettings = {
      ...ALL_ON,
      shouldGroupBankDetails: false,
      shouldGroupLongNumbers: false,
      shouldGroupPhoneNumbers: false,
      shouldShowDates: false,
      shouldShowDurations: false,
      shouldShowSizes: false
    };
    expect(presets('5400 s on 2026-12-05 for 1234 USD, 2048 B, +12025550123, DE89370400440532013000', settings)).toEqual(['amount:1234']);
  });

  it('falls back to the reader\'s locale', () => {
    const { locale: _locale, ...settings } = ALL_ON;
    expect(findValues('2026-12-05', settings)[0]?.display).toBe(
      new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 5))
    );
  });
});
