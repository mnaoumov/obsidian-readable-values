import { AmbiguousSeparator } from '../amounts/ambiguous-separator.ts';

/**
 * The note property that names the locale a note's numbers are written in, such as `numberLocale: de`.
 */
export const NUMBER_LOCALE_PROPERTY = 'numberLocale';

// Large enough to be grouped in every locale, including those that group only from five digits, such as Spanish.
const SAMPLE_NUMBER = 1_234_567.5;

/**
 * Reads how a number with one separator and no decimal part is read in a locale, from the locale's own group mark:
 * `1,234` is `1234` in English, and `1.234` is `1234` in German.
 *
 * @param locale - The locale, a BCP 47 tag such as `de`, as read from a note's properties.
 * @returns How such a number is read, or `null` when the value is not a locale the platform knows.
 */
export function getLocaleAmbiguousSeparator(locale: unknown): AmbiguousSeparator | null {
  if (typeof locale !== 'string') {
    return null;
  }
  let supportedLocale: string | undefined;
  try {
    [supportedLocale] = Intl.NumberFormat.supportedLocalesOf(locale.trim());
  } catch {
    return null;
  }
  if (supportedLocale === undefined) {
    return null;
  }
  const groupMark = new Intl.NumberFormat(supportedLocale).formatToParts(SAMPLE_NUMBER).find((part) => part.type === 'group')?.value;
  switch (groupMark) {
    case ',': {
      return AmbiguousSeparator.Comma;
    }
    case '.': {
      return AmbiguousSeparator.Dot;
    }
    default: {
      return AmbiguousSeparator.Skip;
    }
  }
}
