import {
  describe,
  expect,
  it
} from 'vitest';

import {
  findDurations,
  findSizes
} from './find-sizes-and-durations.ts';

const SETTINGS = { locale: 'en-US' };

function durations(text: string): string[] {
  return findDurations(text, SETTINGS).map((match) => `${match.raw}=${match.display}`);
}

function sizes(text: string): string[] {
  return findSizes(text, SETTINGS).map((match) => `${match.raw}=${match.display}`);
}

describe('findSizes', () => {
  it('shows a size in bytes in the largest binary unit it reaches and keeps the text as written', () => {
    const [match] = findSizes('Disk: 1536000000 B free', SETTINGS);
    expect(match).toEqual({
      display: '1.43 GiB',
      from: 6,
      groups: [],
      kind: 'replaced',
      preset: 'size',
      raw: '1536000000 B',
      to: 18
    });
  });

  it('reads every unit word and every binary prefix', () => {
    expect(sizes('1024 B, 1536 bytes, 1048576 byte, 1099511627776 B, 1125899906842624 B, 2305843009213693952 B')).toEqual([
      '1024 B=1 KiB',
      '1536 bytes=1.5 KiB',
      '1048576 byte=1 MiB',
      '1099511627776 B=1 TiB',
      '1125899906842624 B=1 PiB',
      '2305843009213693952 B=2 EiB'
    ]);
  });

  it('leaves alone a size under 1 KiB, a glued unit and a longer word', () => {
    expect(sizes('1023 B 2048B 2048 Bytes 2048 Bx v1.2048 B')).toEqual([]);
  });
});

describe('findDurations', () => {
  it('shows seconds in days, hours, minutes and seconds', () => {
    expect(durations('5400 s, 90061 s, 60 s and 86400 s')).toEqual([
      '5400 s=1 h 30 min',
      '90061 s=1 d 1 h 1 min 1 s',
      '60 s=1 min',
      '86400 s=1 d'
    ]);
  });

  it('shows milliseconds from a second up, with the fraction of a second kept', () => {
    expect(durations('1500 ms, 1000 ms, 3723004 ms')).toEqual(['1500 ms=1.5 s', '1000 ms=1 s', '3723004 ms=1 h 2 min 3.004 s']);
  });

  it('leaves alone a duration no larger unit fits, a glued unit and a decade', () => {
    expect(durations('59 s, 999 ms, 1990s, 5400s, 5400 sec')).toEqual([]);
  });
});
