import type { ValueMatch } from '../values/value-match.ts';
import type { CustomRule } from './custom-rule.ts';

import {
  addIfFree,
  matchAtBoundaries,
  ValuePreset
} from '../values/value-match.ts';

// A whole-word match never touches a letter, a digit or an underscore. Checked by hand rather than with a lookbehind,
// which iOS before 16.4 does not support.
const WORD_CHAR_REG_EXP = /[\p{L}\p{N}_]/u;
// The openings of a lookbehind, built from parts so this file holds none of them.
const LOOKBEHIND_OPENINGS = ['=', '!'].map((mark) => `(?<${mark}`);
const PLACEHOLDER_REG_EXP = /\{(?<key>[^{}]+)\}/gu;
const NUMBER_REG_EXP = /^\d+$/u;

const compiledPatterns = new Map<string, RegExp | string>();

/**
 * Compiles a rule's pattern, or explains why it cannot be used.
 *
 * @param rule - The rule.
 * @returns The global regular expression, or the reason the pattern is refused.
 */
export function compileRulePattern(rule: Pick<CustomRule, 'pattern' | 'shouldIgnoreCase'>): RegExp | string {
  const flags = rule.shouldIgnoreCase ? 'giu' : 'gu';
  const key = `${flags}/${rule.pattern}`;
  let compiled = compiledPatterns.get(key);
  if (compiled === undefined) {
    compiled = compile(rule.pattern, flags);
    compiledPatterns.set(key, compiled);
  }
  return compiled;
}

/**
 * Fills a template with the parts of a match: `{name}` with a named group, `{0}` with the whole match and `{1}`... with
 * the numbered groups. A group that took no part gives nothing, and a placeholder that names no group stays as written.
 *
 * @param template - The template.
 * @param match - The match.
 * @returns The filled template.
 */
export function expandTemplate(template: string, match: RegExpExecArray): string {
  return template.replaceAll(PLACEHOLDER_REG_EXP, (placeholder, key: string) => {
    if (NUMBER_REG_EXP.test(key)) {
      const index = Number(key);
      return index < match.length ? match[index] ?? '' : placeholder;
    }
    const groups = match.groups;
    return groups && Object.hasOwn(groups, key) ? groups[key] ?? '' : placeholder;
  });
}

/**
 * Finds the values the user's own rules define, running the rules in order: when two overlap, the earlier rule keeps
 * its match. A rule whose pattern is refused finds nothing.
 *
 * - A match shown as written and copied in another form is `formatted`: it gets a copy button.
 * - A match shown in another form is `replaced`, and it gets a copy button too when its copy form differs from the text.
 * - A match shown and copied as written is left alone.
 *
 * @param text - The text, such as one line of a note.
 * @param rules - The rules that apply, in order.
 * @returns The values, in text order, never overlapping.
 */
export function findCustomValues(text: string, rules: readonly CustomRule[]): ValueMatch[] {
  const matches: ValueMatch[] = [];
  for (const rule of rules) {
    const regExp = compileRulePattern(rule);
    if (typeof regExp === 'string') {
      continue;
    }
    const candidates = rule.shouldMatchWholeWords
      ? matchAtBoundaries({ beforeCharRegExp: WORD_CHAR_REG_EXP, regExp, text }).filter((match) => !WORD_CHAR_REG_EXP.test(text.charAt(match.index + match[0].length)))
      : [...text.matchAll(regExp)];
    for (const match of candidates) {
      const written = match[0];
      if (written === '') {
        continue;
      }
      const display = expandTemplate(rule.showAs || '{0}', match);
      const raw = expandTemplate(rule.copyAs || '{0}', match);
      if (display === written && raw === written) {
        continue;
      }
      addIfFree(matches, {
        display,
        from: match.index,
        groups: [],
        kind: display === written ? 'formatted' : 'replaced',
        preset: ValuePreset.Custom,
        raw,
        to: match.index + written.length
      });
    }
  }
  return matches.sort((a, b) => a.from - b.from);
}

function compile(pattern: string, flags: string): RegExp | string {
  if (pattern === '') {
    return 'Enter a pattern.';
  }
  if (LOOKBEHIND_OPENINGS.some((opening) => pattern.includes(opening))) {
    return `A lookbehind, ${LOOKBEHIND_OPENINGS.join(' or ')}, cannot run on iOS before 16.4. Turn on whole words only instead, or match the text before and leave it out of the templates.`;
  }
  try {
    return new RegExp(pattern, flags);
  } catch (error) {
    return `Not a valid regular expression: ${(error as Error).message}`;
  }
}
