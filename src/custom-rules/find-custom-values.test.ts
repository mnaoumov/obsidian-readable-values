import {
  describe,
  expect,
  it
} from 'vitest';

import { createCustomRule } from './custom-rule.ts';
import {
  compileRulePattern,
  expandTemplate,
  findCustomValues
} from './find-custom-values.ts';

function execOnce(pattern: string, text: string): RegExpExecArray {
  const match = new RegExp(pattern, 'u').exec(text);
  if (!match) {
    throw new Error('No match.');
  }
  return match;
}

function forms(text: string, ...rules: Parameters<typeof createCustomRule>[0][]): string[] {
  return findCustomValues(text, rules.map((rule) => createCustomRule(rule))).map((match) => `${match.kind}:${text.slice(match.from, match.to)}=${match.display}|${match.raw}`);
}

describe('compileRulePattern', () => {
  it('compiles a pattern once and reuses it', () => {
    const regExp = compileRulePattern({ pattern: 'a+', shouldIgnoreCase: true });
    expect(regExp).toBeInstanceOf(RegExp);
    expect(String(regExp)).toBe('/a+/giu');
    expect(compileRulePattern({ pattern: 'a+', shouldIgnoreCase: true })).toBe(regExp);
  });

  it('refuses an empty pattern, a lookbehind and an invalid expression', () => {
    expect(compileRulePattern({ pattern: '', shouldIgnoreCase: false })).toBe('Enter a pattern.');
    expect(compileRulePattern({ pattern: ['(?<', '=a)b'].join(''), shouldIgnoreCase: false })).toMatch(/^A lookbehind/u);
    expect(compileRulePattern({ pattern: ['(?<', '!a)b'].join(''), shouldIgnoreCase: false })).toMatch(/^A lookbehind/u);
    expect(compileRulePattern({ pattern: '(', shouldIgnoreCase: false })).toMatch(/^Not a valid regular expression: /u);
  });
});

describe('expandTemplate', () => {
  it('fills named and numbered groups and the whole match', () => {
    const match = execOnce(String.raw`(?<code>[A-Z]+)-(\d+)(x)?`, 'ORD-42');
    expect(expandTemplate('{code}/{2}/{0}/{3}/{4}/{other}', match)).toBe('ORD/42/ORD-42//{4}/{other}');
  });

  it('fills a named group that took no part with nothing, and leaves a template with no groups alone', () => {
    expect(expandTemplate('[{a}]', execOnce('(?<a>x)?y', 'y'))).toBe('[]');
    expect(expandTemplate('{a}', execOnce('y', 'y'))).toBe('{a}');
  });
});

describe('findCustomValues', () => {
  it('shows a value in another form and copies the text as written', () => {
    expect(forms('Ref ORD42.', { pattern: String.raw`ORD(?<id>\d+)`, showAs: 'Order {id}' })).toEqual(['replaced:ORD42=Order 42|ORD42']);
  });

  it('keeps a value as written and gives it a copy form', () => {
    expect(forms('Ref ORD42.', { copyAs: '{1}', pattern: String.raw`ORD(\d+)` })).toEqual(['formatted:ORD42=ORD42|42']);
  });

  it('leaves alone a match shown and copied as written, and an empty match', () => {
    expect(forms('Ref ORD42.', { pattern: String.raw`ORD\d+` }, { pattern: 'z*', shouldMatchWholeWords: false, showAs: 'Z' })).toEqual([]);
  });

  it('matches whole words only unless told otherwise', () => {
    const rule = { pattern: 'ab', showAs: 'X' };
    expect(forms('ab xab abx ab', rule)).toEqual(['replaced:ab=X|ab', 'replaced:ab=X|ab']);
    expect(forms('xab', { ...rule, shouldMatchWholeWords: false })).toEqual(['replaced:ab=X|ab']);
  });

  it('ignores case when asked', () => {
    expect(forms('AB', { pattern: 'ab', shouldIgnoreCase: true, showAs: 'X' })).toEqual(['replaced:AB=X|AB']);
  });

  it('lets the earlier rule keep an overlapping match, skips a refused pattern, and sorts by position', () => {
    expect(forms(
      'b1 a1',
      { pattern: '(' },
      { pattern: String.raw`a\d`, showAs: 'A' },
      { pattern: String.raw`\w\d`, showAs: 'W' }
    )).toEqual(['replaced:b1=W|b1', 'replaced:a1=A|a1']);
  });
});
