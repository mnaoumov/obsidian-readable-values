import { castTo } from '@mnaoumov/typescript-lib/object-utils';
import {
  describe,
  expect,
  it,
  vi
} from 'vitest';

import type { ValueKind } from './value-match.ts';

import { createValueElement } from './value-elements.ts';
import { ValuePreset } from './value-match.ts';

describe('createValueElement', () => {
  it('refuses a kind it does not know, such as one read from stale data', () => {
    expect(() =>
      createValueElement(document, '1234', {
        display: '1234',
        from: 0,
        groups: [],
        kind: castTo<ValueKind>('unknown'),
        preset: ValuePreset.Amount,
        raw: '1234',
        to: 4
      }, vi.fn())
    ).toThrow();
  });
});
