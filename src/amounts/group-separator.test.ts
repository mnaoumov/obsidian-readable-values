import {
  describe,
  expect,
  it
} from 'vitest';

import { ValuePreset } from '../values/value-match.ts';
import {
  getSeparatorMarks,
  getValueMarks,
  GroupSeparator
} from './group-separator.ts';

const RAW_AMOUNT = { display: '1234', from: 0, groups: [], kind: 'raw', preset: ValuePreset.Amount, raw: '1234', to: 4 } as const;

describe('getSeparatorMarks', () => {
  it('draws no mark for a gap, and the locale\'s marks otherwise', () => {
    expect(getSeparatorMarks(GroupSeparator.Gap)).toBeNull();
    expect(getSeparatorMarks(GroupSeparator.Dot)).toEqual({ decimal: ',', group: '.' });
  });
});

describe('getValueMarks', () => {
  it('draws the marks on a raw amount only', () => {
    expect(getValueMarks(RAW_AMOUNT, GroupSeparator.Comma)).toEqual({ decimal: '.', group: ',' });
    expect(getValueMarks({ ...RAW_AMOUNT, preset: ValuePreset.PhoneNumber }, GroupSeparator.Comma)).toBeNull();
    expect(getValueMarks({ ...RAW_AMOUNT, kind: 'formatted' }, GroupSeparator.Comma)).toBeNull();
  });
});
