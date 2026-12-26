import { extractNoteSettings } from '@mnaoumov/obsidian-lib/note-settings';
import { isString } from '@mnaoumov/typescript-lib/type-guards';

import { AmbiguousSeparator } from '../amounts/ambiguous-separator.ts';

/**
 * The member of the note's `readableValues` property that names the locale a note's numbers are written in, such as `de`.
 */
export const NUMBER_LOCALE_KEY = 'numberLocale';

/**
 * The settings a note can override under its `readableValues` property.
 */
interface ReadableValuesNoteSettings {
  readonly numberLocale: string;
}

// Large enough to be grouped in every locale, including those that group only from five digits, such as Spanish.
const SAMPLE_NUMBER = 1_234_567.5;

/**
 * Reads how a number with one separator and no decimal part is read in a locale, from the locale's own group mark:
 * `1,234` is `1234` in English, and `1.234` is `1234` in German.
 *
 * @param locale - The locale, a BCP 47 tag such as `de`, or `null` when the note sets none.
 * @returns How such a number is read, or `null` when the value is not a locale the platform knows.
 */
export function getLocaleAmbiguousSeparator(locale: null | string): AmbiguousSeparator | null {
  if (locale === null) {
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

/**
 * Reads the locale a note's numbers are written in, from its `readableValues.numberLocale` property.
 *
 * @param frontmatter - The note's properties, or `undefined` when it has none.
 * @param pluginName - The plugin's name, which the property is named after.
 * @returns The locale as written, or `null` when the note sets none or sets it in the wrong shape.
 */
export function getNoteNumberLocale(frontmatter: Readonly<Record<string, unknown>> | undefined, pluginName: string): null | string {
  const noteSettings = extractNoteSettings<ReadableValuesNoteSettings>({
    frontmatter,
    pluginName,
    typeGuards: { [NUMBER_LOCALE_KEY]: isString }
  });
  return noteSettings.numberLocale ?? null;
}
