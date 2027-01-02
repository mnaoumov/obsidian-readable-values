# Formatted numbers

Text you did not write, such as a web clipping, an e-mail or a bank statement, carries numbers with separators: 1,234.56. Pasting that into a calculator or a script fails or reads it wrong. The plugin leaves the text as it is and adds a small copy button after each such number, which copies the raw form: the digits, with `.` before the decimal part.

## Forms that are always read

These forms say for certain where the integer part ends, so each gets a button:

- Comma groups, dot decimal: 1,234.56 copies as `1234.56`.
- Dot groups, comma decimal: 1.234,56 copies as `1234.56`.
- Apostrophe groups: 1'234.56 copies as `1234.56`.
- No-break, narrow no-break or thin space groups, such as those in pasted French or Swiss text, copy with the spaces removed.
- Plain space groups with a decimal part: 12 345,50 copies as `12345.50`.
- Two or more comma groups: 1,234,567 copies as `1234567`.

The button holds no text, so selecting and copying the line gives the number as written, and the button is there for the raw form. It works on a phone too: there is no hover.

## Forms that could mean two things

A number with one separator and no decimal part, such as 1,234 or 1.234, is one thousand and more in English and one and a fraction in German. These are left alone unless you say how to read them:

```codescript-toolkit-button
---
caption: Read a single comma as a digit-group mark
---
await require('/demoSetup.ts').setSetting(app, 'ambiguousSeparator', 'comma');
```

Manual equivalent: choose **Comma groups digits** under **Single separator**.

Now 1,234 has a button that copies `1234`, and 1.234 is still left alone. Choose **Dot groups digits** for the opposite reading.

```codescript-toolkit-button
---
caption: Reset the settings
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: choose **Leave alone** under **Single separator**.
