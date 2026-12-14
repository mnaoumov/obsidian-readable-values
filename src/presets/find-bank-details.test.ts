// CSpell:ignore ABNA
import {
  describe,
  expect,
  it
} from 'vitest';

import { findBankDetails } from './find-bank-details.ts';

function forms(text: string): string[] {
  return findBankDetails(text).map((match) => `${match.kind}:${text.slice(match.from, match.to)}=${match.raw}`);
}

describe('findBankDetails', () => {
  it('groups an IBAN written as one run in fours', () => {
    const [match] = findBankDetails('IBAN DE89370400440532013000.');
    expect(match).toEqual({
      display: 'DE89370400440532013000',
      from: 5,
      groups: [{ from: 4, to: 8 }, { from: 8, to: 12 }, { from: 12, to: 16 }, { from: 16, to: 20 }, { from: 20, to: 22 }],
      kind: 'raw',
      preset: 'bank-details',
      raw: 'DE89370400440532013000',
      to: 27
    });
  });

  it('adds a copy form with no spaces to an IBAN written in groups', () => {
    expect(forms('GB82 WEST 1234 5698 7654 32 and NL91 ABNA 0417 1643 00')).toEqual([
      'formatted:GB82 WEST 1234 5698 7654 32=GB82WEST12345698765432',
      'formatted:NL91 ABNA 0417 1643 00=NL91ABNA0417164300'
    ]);
  });

  it('leaves out a word of four capitals after a grouped IBAN', () => {
    expect(forms('BE68 5390 0754 7034 SENT')).toEqual(['formatted:BE68 5390 0754 7034=BE68539007547034']);
  });

  it('leaves alone an IBAN with wrong check digits, a wrong length or an unknown country', () => {
    expect(forms('DE88370400440532013000 DE8937040044053201300 XX89370400440532013000 DE88 3704 0044 0532 0130 00 ZZ12 3456 7890 1234 5'))
      .toEqual([]);
  });

  it('leaves alone an IBAN that is part of something else', () => {
    expect(forms('xDE89370400440532013000 DE89370400440532013000x path/DE89370400440532013000')).toEqual([]);
  });

  it('groups a CLABE with a right check digit in fours', () => {
    expect(findBankDetails('CLABE 002010077777777771')[0]?.groups).toEqual([
      { from: 4, to: 8 },
      { from: 8, to: 12 },
      { from: 12, to: 16 },
      { from: 16, to: 18 }
    ]);
    expect(forms('032180000118359719')).toEqual(['raw:032180000118359719=032180000118359719']);
  });

  it('leaves alone a CLABE with a wrong check digit or one that is part of something else', () => {
    expect(forms('002010077777777770 1002010077777777771 002010077777777771.5 #002010077777777771')).toEqual([]);
  });
});
