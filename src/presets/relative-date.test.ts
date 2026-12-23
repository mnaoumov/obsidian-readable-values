// CSpell:ignore vorgestern
import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import {
  formatRelativeDate,
  getToday
} from './relative-date.ts';

const NO_LIMIT = 100_000;

interface FormatOptions {
  readonly locale?: string;
  readonly maxDays?: number;
  readonly today?: string;
}

function format(date: string, options: FormatOptions = {}): null | string {
  return formatRelativeDate({
    date: new Date(date),
    locale: options.locale ?? 'en-US',
    maxDays: options.maxDays ?? NO_LIMIT,
    today: new Date(options.today ?? '2026-12-22')
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('formatRelativeDate', () => {
  it('counts days under two weeks, and names the nearest ones', () => {
    expect(['2026-12-22', '2026-12-21', '2026-12-23', '2026-12-20', '2026-12-09', '2027-01-04'].map((date) => format(date))).toEqual([
      'today',
      'yesterday',
      'tomorrow',
      '2 days ago',
      '13 days ago',
      'in 13 days'
    ]);
  });

  it('counts complete weeks from two weeks up to two months', () => {
    expect(['2026-12-08', '2026-12-02', '2027-01-12', '2026-10-23'].map((date) => format(date))).toEqual(['2 weeks ago', '2 weeks ago', 'in 3 weeks', '8 weeks ago']);
  });

  it('counts complete months from two months up to two years, then complete years', () => {
    expect(['2026-10-22', '2027-03-21', '2025-12-22', '2024-12-23', '2024-12-22', '2030-12-21'].map((date) => format(date))).toEqual([
      '2 months ago',
      'in 2 months',
      '12 months ago',
      '23 months ago',
      '2 years ago',
      'in 3 years'
    ]);
  });

  it('writes the distance in the locale', () => {
    expect(format('2026-12-20', { locale: 'de' })).toBe('vorgestern');
  });

  it('gives nothing past the limit, on either side', () => {
    expect(['2026-12-15', '2026-12-29', '2026-12-14', '2026-12-30'].map((date) => format(date, { maxDays: 7 }))).toEqual(['7 days ago', 'in 7 days', null, null]);
  });
});

describe('getToday', () => {
  it('is the day of the reader\'s own clock, not the day in UTC', () => {
    vi.useFakeTimers();
    for (const hour of [0, 23]) {
      vi.setSystemTime(new Date(2026, 11, 22, hour, 30));
      expect(getToday().toISOString()).toBe('2026-12-22T00:00:00.000Z');
    }
  });
});
