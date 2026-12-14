// CSpell:ignore Dezember
import {
  describe,
  expect,
  it
} from 'vitest';

import {
  DateStyle,
  findDates
} from './find-dates.ts';

function displays(text: string, dateStyle = DateStyle.Medium): string[] {
  return findDates(text, { dateStyle, locale: 'en-US' }).map((match) => `${match.raw}=${match.display}`);
}

describe('findDates', () => {
  it('shows an ISO date in the reader\'s form and keeps the ISO form as its raw form', () => {
    const [match] = findDates('Due 2026-12-05.', { dateStyle: DateStyle.Medium, locale: 'en-US' });
    expect(match).toEqual({
      display: 'Dec 5, 2026',
      from: 4,
      groups: [],
      kind: 'replaced',
      preset: 'date',
      raw: '2026-12-05',
      to: 14
    });
  });

  it('follows the date style and the locale', () => {
    expect(displays('2026-12-05', DateStyle.Full)).toEqual(['2026-12-05=Saturday, December 5, 2026']);
    expect(findDates('2026-12-05', { dateStyle: DateStyle.Long, locale: 'de-DE' })[0]?.display).toBe('5. Dezember 2026');
  });

  it('keeps the day the note names in every time zone', () => {
    expect(displays('2026-01-01')).toEqual(['2026-01-01=Jan 1, 2026']);
  });

  it('reads a leap day and a year before 100 as written', () => {
    expect(displays('2024-02-29 and 0099-01-01')).toEqual(['2024-02-29=Feb 29, 2024', '0099-01-01=Jan 1, 99']);
  });

  it('leaves alone a day or month that does not exist', () => {
    expect(displays('2026-02-29 2026-02-30 2026-13-01 2026-00-10 2026-12-00 2026-04-31 0000-01-01')).toEqual([]);
  });

  it('leaves alone a date that is part of something else', () => {
    expect(displays('2026-12-05T10:30 notes/2026-12-05 x2026-12-05 12026-12-05 2026-12-05-1 2026-12-051 #2026-12-05')).toEqual([]);
  });

  it('reads a date at the end of a sentence or in brackets', () => {
    expect(displays('(2026-12-05), 2026-12-06.')).toEqual(['2026-12-05=Dec 5, 2026', '2026-12-06=Dec 6, 2026']);
  });
});
