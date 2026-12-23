/**
 * The kinds of value: the user's own rules and the built-in presets. `findValues` runs them in a fixed order, and when
 * two overlap the earlier one wins.
 */
export enum ValuePreset {
  Amount = 'amount',
  BankDetails = 'bank-details',
  Custom = 'custom',
  Date = 'date',
  Duration = 'duration',
  PhoneNumber = 'phone-number',
  Size = 'size'
}

/**
 * Parameters for {@link matchAtBoundaries}.
 */
export interface MatchAtBoundariesParams {
  /**
   * Matches a character that may not precede a match.
   */
  readonly beforeCharRegExp: RegExp;

  /**
   * The global regular expression.
   */
  readonly regExp: RegExp;

  /**
   * The text.
   */
  readonly text: string;
}

/**
 * A group of a value that is shown apart from the one before it.
 */
export interface ValueGroup {
  /**
   * The offset the group starts at, relative to the value's start.
   */
  readonly from: number;

  /**
   * The offset the group ends at, relative to the value's start.
   */
  readonly to: number;
}

/**
 * How a value is shown:
 *
 * - `raw`: its own text, with a gap before each of its {@link ValueMatch.groups}.
 * - `formatted`: its own text, followed by a button that copies {@link ValueMatch.raw}.
 * - `replaced`: {@link ValueMatch.display} in place of its text, while a copy still yields the text as written.
 */
export type ValueKind = 'formatted' | 'raw' | 'replaced';

/**
 * A value found in a text, with what the reader sees and what a copy yields.
 */
export interface ValueMatch {
  /**
   * The offset of a raw amount's decimal point, relative to {@link from}, which a visible separator draws in the
   * locale's form. Left out when the value has none.
   */
  readonly decimalOffset?: number;

  /**
   * The text the reader sees: for a `replaced` value its readable form, such as `Dec 5, 2026`, and for the other kinds
   * the text as written.
   */
  readonly display: string;

  /**
   * The offset the value starts at.
   */
  readonly from: number;

  /**
   * Every group after the first, with offsets relative to {@link from}. Empty for a `formatted` or `replaced` value.
   */
  readonly groups: readonly ValueGroup[];

  /**
   * How the value is shown.
   */
  readonly kind: ValueKind;

  /**
   * Which preset found the value.
   */
  readonly preset: ValuePreset;

  /**
   * The text a print or an export shows in place of {@link display}, for a form that is true only for now, such as
   * `2 days ago`. Left out when the two are the same.
   */
  readonly printDisplay?: string;

  /**
   * The raw form that the copy button of a `formatted` value copies. For the other kinds it is the text as written.
   */
  readonly raw: string;

  /**
   * The offset the value ends at.
   */
  readonly to: number;

  /**
   * The tooltip of a `replaced` value. Left out, it is the text as written.
   */
  readonly tooltip?: string;
}

/**
 * Adds a match unless it overlaps one already found, so the first preset to claim a range keeps it.
 *
 * @param matches - The matches found so far.
 * @param candidate - The new match.
 */
export function addIfFree(matches: ValueMatch[], candidate: ValueMatch): void {
  if (matches.some((match) => match.from < candidate.to && candidate.from < match.to)) {
    return;
  }
  matches.push(candidate);
}

/**
 * Turns the sizes of a value's groups into the groups that are shown apart, as offsets from the value's start.
 *
 * @param sizes - The length of each group, in order, which together cover the value.
 * @returns Every group after the first.
 */
export function groupsFromSizes(sizes: readonly number[]): ValueGroup[] {
  const groups: ValueGroup[] = [];
  let from = 0;
  for (const [index, size] of sizes.entries()) {
    if (index > 0) {
      groups.push({ from, to: from + size });
    }
    from += size;
  }
  return groups;
}

/**
 * Lists the matches of a global regular expression whose preceding character is not one that joins them to something
 * else. Checked by hand rather than with a lookbehind, which iOS before 16.4 does not support.
 *
 * @param params - The parameters.
 * @returns The matches at a boundary.
 */
export function matchAtBoundaries(params: MatchAtBoundariesParams): RegExpExecArray[] {
  const { beforeCharRegExp, regExp, text } = params;
  return [...text.matchAll(regExp)].filter((match) => match.index === 0 || !beforeCharRegExp.test(text.charAt(match.index - 1)));
}
