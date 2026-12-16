import {
  describe,
  expect,
  it
} from 'vitest';

import { AmbiguousSeparator } from '../amounts/ambiguous-separator.ts';
import { getLocaleAmbiguousSeparator } from './number-locale.ts';

describe('getLocaleAmbiguousSeparator', () => {
  it('reads the group mark of the locale', () => {
    expect(getLocaleAmbiguousSeparator('en-US')).toBe(AmbiguousSeparator.Comma);
    expect(getLocaleAmbiguousSeparator(' de ')).toBe(AmbiguousSeparator.Dot);
    expect(getLocaleAmbiguousSeparator('es')).toBe(AmbiguousSeparator.Dot);
    expect(getLocaleAmbiguousSeparator('fr')).toBe(AmbiguousSeparator.Skip);
  });

  it('knows nothing of a value that is not a locale the platform knows', () => {
    expect(getLocaleAmbiguousSeparator(42)).toBeNull();
    expect(getLocaleAmbiguousSeparator('not a tag!')).toBeNull();
    expect(getLocaleAmbiguousSeparator('xx')).toBeNull();
  });
});
