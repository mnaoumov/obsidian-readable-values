import { AmbiguousSeparator } from './amounts/ambiguous-separator.ts';

const DEFAULT_LONG_NUMBER_MIN_DIGITS = 5;

export class PluginSettings {
  /**
   * How a number with one separator and no decimal part, such as `1,234` or `1.234`, is read.
   */
  public ambiguousSeparator: AmbiguousSeparator = AmbiguousSeparator.Skip;

  /**
   * The fewest integer digits a number with no currency code needs before it is grouped, when
   * {@link shouldGroupLongNumbers} is on.
   */
  public longNumberMinDigits = DEFAULT_LONG_NUMBER_MIN_DIGITS;

  /**
   * Whether a raw number next to an ISO 4217 currency code, such as `5539 MXN` or `USD 1234.50`, is shown grouped.
   */
  public shouldGroupCurrencyAmounts = true;

  /**
   * Whether any raw number with at least {@link longNumberMinDigits} integer digits is shown grouped.
   */
  public shouldGroupLongNumbers = false;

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
}
