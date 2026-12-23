import type { CustomRule } from './custom-rules/custom-rule.ts';

import { AmbiguousSeparator } from './amounts/ambiguous-separator.ts';
import { GroupSeparator } from './amounts/group-separator.ts';
import { RuleScope } from './custom-rules/custom-rule.ts';
import { DateStyle } from './presets/find-dates.ts';
import { RelativeDateForm } from './presets/relative-date.ts';

const DEFAULT_LONG_NUMBER_MIN_DIGITS = 5;
const DEFAULT_RELATIVE_DATE_MAX_DAYS = 365;

export class PluginSettings {
  /**
   * How a number with one separator and no decimal part, such as `1,234` or `1.234`, is read.
   */
  public ambiguousSeparator: AmbiguousSeparator = AmbiguousSeparator.Skip;

  /**
   * The user's own rules, in the order they run, before every preset.
   */
  public customRules: CustomRule[] = [];

  /**
   * How long the reader's form of a date is, when {@link shouldShowDates} is on.
   */
  public dateStyle: DateStyle = DateStyle.Medium;

  /**
   * How the digit groups of a raw amount are set apart: a gap with no character, or a visible mark that a copy never
   * carries.
   */
  public groupSeparator: GroupSeparator = GroupSeparator.Gap;

  /**
   * The fewest integer digits a number with no currency code needs before it is grouped, when
   * {@link shouldGroupLongNumbers} is on.
   */
  public longNumberMinDigits = DEFAULT_LONG_NUMBER_MIN_DIGITS;

  /**
   * Where the distance of an ISO 8601 date from today, such as `2 days ago`, is shown.
   */
  public relativeDateForm: RelativeDateForm = RelativeDateForm.Off;

  /**
   * The most days a date may be from today for its distance to be shown. Past it, only the date shows.
   */
  public relativeDateMaxDays = DEFAULT_RELATIVE_DATE_MAX_DAYS;

  /**
   * Which notes show a date's distance from today.
   */
  public relativeDateScope: RuleScope = RuleScope.AllNotes;

  /**
   * The folder, the tag, or the property (`name` or `name=value`) that {@link relativeDateScope} names.
   */
  public relativeDateScopeValue = '';

  /**
   * Whether an IBAN or a CLABE written as one run, such as `DE89370400440532013000`, is shown in groups of four, and
   * one written in groups gets a button that copies it with no spaces.
   */
  public shouldGroupBankDetails = true;

  /**
   * Whether a raw number next to an ISO 4217 currency code, such as `5539 MXN` or `USD 1234.50`, is shown grouped.
   */
  public shouldGroupCurrencyAmounts = true;

  /**
   * Whether any raw number with at least {@link longNumberMinDigits} integer digits is shown grouped.
   */
  public shouldGroupLongNumbers = false;

  /**
   * Whether a phone number in the E.164 form, such as `+12025550123`, is shown with its country code and digit groups
   * apart.
   */
  public shouldGroupPhoneNumbers = true;

  /**
   * Whether Live Preview shows readable values.
   */
  public shouldRenderInLivePreview = true;

  /**
   * Whether Reading view shows readable values.
   */
  public shouldRenderInReadingView = true;

  /**
   * Whether a number already written with separators, such as `1,234.56`, gets a button that copies its raw form.
   */
  public shouldShowCopyButton = true;

  /**
   * Whether an ISO 8601 date, such as `2026-12-05`, is shown in the reader's form.
   */
  public shouldShowDates = false;

  /**
   * Whether a duration in seconds or milliseconds, such as `5400 s`, is shown in days, hours, minutes and seconds.
   */
  public shouldShowDurations = false;

  /**
   * Whether a size in bytes, such as `1536000000 B`, is shown in the largest binary unit it reaches.
   */
  public shouldShowSizes = false;
}
