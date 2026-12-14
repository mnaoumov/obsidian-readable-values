import {
  describe,
  expect,
  it
} from 'vitest';

import { findPhoneNumbers } from './find-phone-numbers.ts';

function grouped(text: string): string[] {
  return findPhoneNumbers(text).map((match) => {
    const value = text.slice(match.from, match.to);
    const starts = [0, ...match.groups.map((group) => group.from), value.length];
    return starts.slice(1).map((end, index) => value.slice(starts[index], end)).join(' ');
  });
}

describe('findPhoneNumbers', () => {
  it('groups a North American number 3-3-4 and keeps the E.164 form as its raw form', () => {
    const [match] = findPhoneNumbers('Call +12025550123 now');
    expect(match).toEqual({
      display: '+12025550123',
      from: 5,
      groups: [{ from: 2, to: 5 }, { from: 5, to: 8 }, { from: 8, to: 12 }],
      kind: 'raw',
      preset: 'phone-number',
      raw: '+12025550123',
      to: 17
    });
  });

  it('sets the country code apart and groups the rest in threes ending on fours', () => {
    expect(grouped('+525512345678 +442071838750 +380441234567 +4930123456 +3726123456')).toEqual([
      '+52 551 234 5678',
      '+44 207 183 8750',
      '+380 441 234 567',
      '+49 3012 3456',
      '+372 612 3456'
    ]);
  });

  it('splits a short national number without a group shorter than two digits', () => {
    expect(grouped('+35312345 +3531234 +79991234567')).toEqual(['+353 12 345', '+353 1234', '+7 999 123 4567']);
  });

  it('keeps a North American number of another length in threes', () => {
    expect(grouped('+1202555012')).toEqual(['+1 202 555 012']);
  });

  it('leaves alone a number with no country code the ITU assigned', () => {
    expect(grouped('+2591234567 +2801234567')).toEqual([]);
  });

  it('leaves alone what is not an E.164 number', () => {
    expect(grouped('+0123456789 +123456 +1234567890123456 1+2025550123 a+12025550123 +12025550123x +12025550123-1')).toEqual([]);
  });
});
