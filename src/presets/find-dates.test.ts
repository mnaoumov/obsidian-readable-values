// CSpell:ignore Dezember
import {
  describe,
  expect,
  it
} from 'vitest';

import type { FindDatesSettings } from './find-dates.ts';

import {
  DateStyle,
  findDates
} from './find-dates.ts';
import {
  getToday,
  RelativeDateForm
} from './relative-date.ts';

const SETTINGS: FindDatesSettings = {
  dateStyle: DateStyle.Medium,
  locale: 'en-US',
  relativeDateForm: RelativeDateForm.Off,
  relativeDateMaxDays: 365,
  today: new Date('2026-12-07')
};

function displays(text: string, dateStyle = DateStyle.Medium): string[] {
  return findDates(text, { ...SETTINGS, dateStyle }).map((match) => `${match.raw}=${match.display}`);
}

describe('findDates', () => {
  it('shows an ISO date in the reader\'s form and keeps the ISO form as its raw form', () => {
    const [match] = findDates('Due 2026-12-05.', SETTINGS);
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
    expect(findDates('2026-12-05', { ...SETTINGS, dateStyle: DateStyle.Long, locale: 'de-DE' })[0]?.display).toBe('5. Dezember 2026');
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

  it('adds the distance from today after the date, and keeps it out of a print', () => {
    const settings = { ...SETTINGS, relativeDateForm: RelativeDateForm.AfterDate };
    expect(findDates('2026-12-05', settings)[0]).toMatchObject({ display: 'Dec 5, 2026 (2 days ago)', printDisplay: 'Dec 5, 2026', raw: '2026-12-05' });
    expect(findDates('2026-12-05', { ...settings, dateStyle: null })[0]).toMatchObject({ display: '2026-12-05 (2 days ago)', printDisplay: '2026-12-05', raw: '2026-12-05' });
  });

  it('shows the distance in place of the date, and the date in a print', () => {
    const [match] = findDates('2026-12-08', { ...SETTINGS, relativeDateForm: RelativeDateForm.InPlaceOfDate });
    expect(match).toMatchObject({ display: 'tomorrow', printDisplay: 'Dec 8, 2026', raw: '2026-12-08' });
  });

  it('shows the distance in the tooltip only', () => {
    const [match] = findDates('2026-12-05', { ...SETTINGS, relativeDateForm: RelativeDateForm.Tooltip });
    expect(match).toMatchObject({ display: 'Dec 5, 2026', tooltip: '2026-12-05 (2 days ago)' });
    expect(match?.printDisplay).toBeUndefined();
  });

  it('shows only the date past the limit, or leaves it as written when dates are not reformatted', () => {
    const settings = { ...SETTINGS, relativeDateForm: RelativeDateForm.AfterDate, relativeDateMaxDays: 1 };
    const [match] = findDates('2026-12-05', settings);
    expect(match?.display).toBe('Dec 5, 2026');
    expect(match?.printDisplay).toBeUndefined();
    expect(findDates('2026-12-05', { ...settings, dateStyle: null })).toEqual([]);
  });

  it('counts from the current day when none is given', () => {
    const { today: _today, ...settings } = SETTINGS;
    const written = getToday().toISOString().slice(0, '2026-12-05'.length);
    expect(findDates(written, { ...settings, relativeDateForm: RelativeDateForm.InPlaceOfDate })[0]?.display).toBe('today');
  });
});
