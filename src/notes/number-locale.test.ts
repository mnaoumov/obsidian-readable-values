import {
  describe,
  expect,
  it
} from 'vitest';

import { AmbiguousSeparator } from '../amounts/ambiguous-separator.ts';
import {
  getLocaleAmbiguousSeparator,
  getNoteNumberLocale
} from './number-locale.ts';

describe('getLocaleAmbiguousSeparator', () => {
  it('reads the group mark of the locale', () => {
    expect(getLocaleAmbiguousSeparator('en-US')).toBe(AmbiguousSeparator.Comma);
    expect(getLocaleAmbiguousSeparator(' de ')).toBe(AmbiguousSeparator.Dot);
    expect(getLocaleAmbiguousSeparator('es')).toBe(AmbiguousSeparator.Dot);
    expect(getLocaleAmbiguousSeparator('fr')).toBe(AmbiguousSeparator.Skip);
  });

  it('knows nothing of a value that is not a locale the platform knows', () => {
    expect(getLocaleAmbiguousSeparator(null)).toBeNull();
    expect(getLocaleAmbiguousSeparator('not a tag!')).toBeNull();
    expect(getLocaleAmbiguousSeparator('xx')).toBeNull();
  });
});

describe('getNoteNumberLocale', () => {
  it('reads the locale inside the plugin\'s own property', () => {
    expect(getNoteNumberLocale({ readableValues: { numberLocale: 'de' } })).toBe('de');
  });

  it('reads no locale from a note that sets none, or sets it in the wrong shape', () => {
    expect(getNoteNumberLocale(undefined)).toBeNull();
    expect(getNoteNumberLocale({ numberLocale: 'de' })).toBeNull();
    expect(getNoteNumberLocale({ readableValues: null })).toBeNull();
    expect(getNoteNumberLocale({ readableValues: 'de' })).toBeNull();
    expect(getNoteNumberLocale({ readableValues: ['de'] })).toBeNull();
    expect(getNoteNumberLocale({ readableValues: {} })).toBeNull();
    expect(getNoteNumberLocale({ readableValues: { numberLocale: 42 } })).toBeNull();
  });
});
