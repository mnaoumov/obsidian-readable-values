/**
 * How a number with one kind of separator and no decimal part is read, since `1,234` is one thousand two hundred and
 * thirty-four in English and one point two three four in German.
 */
export enum AmbiguousSeparator {
  /**
   * A comma groups digits: `1,234` is `1234`, and `1.234` is left alone.
   */
  Comma = 'comma',

  /**
   * A dot groups digits: `1.234` and `1.234.567` are `1234` and `1234567`, and `1,234` is left alone.
   */
  Dot = 'dot',

  /**
   * Such a number is left alone.
   */
  Skip = 'skip'
}
