import type { ValueMatch } from '../values/value-match.ts';

import {
  NARROW_NO_BREAK_SPACE,
  RIGHT_SINGLE_QUOTATION_MARK
} from '../values/characters.ts';
import { ValuePreset } from '../values/value-match.ts';

/**
 * How the digit groups of a raw amount are set apart.
 */
export enum GroupSeparator {
  /**
   * An apostrophe groups and a dot ends the integer part: `1’234.56`.
   */
  Apostrophe = 'apostrophe',

  /**
   * A comma groups and a dot ends the integer part: `1,234.56`.
   */
  Comma = 'comma',

  /**
   * A dot groups and a comma ends the integer part: `1.234,56`.
   */
  Dot = 'dot',

  /**
   * A gap with no character, the default: `1 234.56`.
   */
  Gap = 'gap',

  /**
   * A narrow no-break space groups and a comma ends the integer part: `1 234,56`.
   */
  Space = 'space'
}

/**
 * The marks a visible separator draws.
 */
export interface SeparatorMarks {
  /**
   * The mark drawn in place of the decimal point.
   */
  readonly decimal: string;

  /**
   * The mark drawn before each digit group after the first.
   */
  readonly group: string;
}

const SEPARATOR_MARKS: Readonly<Record<Exclude<GroupSeparator, GroupSeparator.Gap>, SeparatorMarks>> = {
  [GroupSeparator.Apostrophe]: { decimal: '.', group: RIGHT_SINGLE_QUOTATION_MARK },
  [GroupSeparator.Comma]: { decimal: '.', group: ',' },
  [GroupSeparator.Dot]: { decimal: ',', group: '.' },
  [GroupSeparator.Space]: { decimal: ',', group: NARROW_NO_BREAK_SPACE }
};

/**
 * The marks a separator draws.
 *
 * @param groupSeparator - The separator.
 * @returns The marks, or `null` for {@link GroupSeparator.Gap}, which draws none.
 */
export function getSeparatorMarks(groupSeparator: GroupSeparator): null | SeparatorMarks {
  return groupSeparator === GroupSeparator.Gap ? null : SEPARATOR_MARKS[groupSeparator];
}

/**
 * The marks a value is drawn with: those of the separator for a raw amount, and none for any other value, whose
 * groups are always set apart by a gap.
 *
 * @param match - The value.
 * @param groupSeparator - The separator.
 * @returns The marks, or `null` when the value is drawn with gaps.
 */
export function getValueMarks(match: ValueMatch, groupSeparator: GroupSeparator): null | SeparatorMarks {
  return match.kind === 'raw' && match.preset === ValuePreset.Amount ? getSeparatorMarks(groupSeparator) : null;
}
