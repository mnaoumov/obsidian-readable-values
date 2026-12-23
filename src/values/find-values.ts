import type { FindAmountsSettings } from '../amounts/find-amounts.ts';
import type { CustomRule } from '../custom-rules/custom-rule.ts';
import type { DateStyle } from '../presets/find-dates.ts';
import type { ValueMatch } from './value-match.ts';

import { findAmounts } from '../amounts/find-amounts.ts';
import { findCustomValues } from '../custom-rules/find-custom-values.ts';
import { findBankDetails } from '../presets/find-bank-details.ts';
import { findDates } from '../presets/find-dates.ts';
import { findPhoneNumbers } from '../presets/find-phone-numbers.ts';
import {
  findDurations,
  findSizes
} from '../presets/find-sizes-and-durations.ts';
import { RelativeDateForm } from '../presets/relative-date.ts';
import { addIfFree } from './value-match.ts';

/**
 * The settings that decide which values are found and how they are shown.
 */
export interface FindValuesSettings extends FindAmountsSettings {
  /**
   * The user's own rules that apply to the text, in order.
   */
  readonly customRules: readonly CustomRule[];

  readonly dateStyle: DateStyle;

  /**
   * The locale to show dates, sizes and durations in. Left out, it is the reader's own.
   */
  readonly locale?: string;

  /**
   * Where a date's distance from today is shown, whether or not {@link shouldShowDates} is on.
   */
  readonly relativeDateForm: RelativeDateForm;

  /**
   * The most days a date may be from today for its distance to be shown.
   */
  readonly relativeDateMaxDays: number;

  readonly shouldGroupBankDetails: boolean;
  readonly shouldGroupPhoneNumbers: boolean;
  readonly shouldShowDates: boolean;
  readonly shouldShowDurations: boolean;
  readonly shouldShowSizes: boolean;

  /**
   * The day distances are counted from, as its midnight in UTC. Left out, it is the current day.
   */
  readonly today?: Date;
}

/**
 * Finds the values in a text that are shown in a readable form, running the custom rules first, then every enabled preset in order: dates, phone
 * numbers, bank details, sizes, durations, then amounts. When two overlap, the earlier rule keeps its match, so the
 * more specific rule wins over the general one, such as a user's own rule over any preset, or a CLABE over a long number.
 *
 * @param text - The text, such as one line of a note.
 * @param settings - The settings that decide which values count.
 * @returns The values, in text order, never overlapping.
 */
export function findValues(text: string, settings: FindValuesSettings): ValueMatch[] {
  const quantitySettings = { locale: settings.locale };
  const presets: (() => ValueMatch[])[] = [];
  if (settings.customRules.length > 0) {
    presets.push(() => findCustomValues(text, settings.customRules));
  }
  if (settings.shouldShowDates || settings.relativeDateForm !== RelativeDateForm.Off) {
    presets.push(() => findDates(text, { ...settings, dateStyle: settings.shouldShowDates ? settings.dateStyle : null, locale: settings.locale }));
  }
  if (settings.shouldGroupPhoneNumbers) {
    presets.push(() => findPhoneNumbers(text));
  }
  if (settings.shouldGroupBankDetails) {
    presets.push(() => findBankDetails(text));
  }
  if (settings.shouldShowSizes) {
    presets.push(() => findSizes(text, quantitySettings));
  }
  if (settings.shouldShowDurations) {
    presets.push(() => findDurations(text, quantitySettings));
  }
  presets.push(() => findAmounts(text, settings));

  const matches: ValueMatch[] = [];
  for (const preset of presets) {
    for (const match of preset()) {
      addIfFree(matches, match);
    }
  }
  return matches.sort((a, b) => a.from - b.from);
}
