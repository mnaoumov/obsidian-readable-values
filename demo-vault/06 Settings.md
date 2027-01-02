# Settings

Every setting `Readable Values` stores, listed by the **key it is written under in `data.json`** rather than by its display label. That is what you see when you open the file, hit a sync conflict, or read a support thread.

Find them in Obsidian under **Settings → Community plugins → `Readable Values`**.

## Where

- `shouldRenderInReadingView`
  - on by default, shown as **Reading view**. Shows readable values in Reading view.
- `shouldRenderInLivePreview`
  - on by default, shown as **Live Preview**. Shows readable values in Live Preview. Source mode always shows the note as written.

## Raw numbers

- `shouldGroupCurrencyAmounts`
  - on by default, shown as **Group currency amounts**. Groups a raw number next to an ISO 4217 currency code. See [01 Raw amounts](<./01 Raw amounts.md>).
- `shouldGroupLongNumbers`
  - off by default, shown as **Group long numbers**. Groups any raw number with at least `longNumberMinDigits` integer digits.
- `longNumberMinDigits`
  - 5 by default, shown as **Long number digits**. Four or more.
- `groupSeparator`
  - `gap` by default, shown as **Digit group separator**. How the digit groups of a raw amount are set apart: `gap` is spacing, and `comma`, `dot`, `apostrophe` and `space` draw a mark that no copy carries. See [08 Note locale and separators](<./08 Note locale and separators.md>).

## Formatted numbers

- `shouldShowCopyButton`
  - on by default, shown as **Copy button for formatted numbers**. See [02 Formatted numbers](<./02 Formatted numbers.md>).
- `ambiguousSeparator`
  - `skip` by default, shown as **Single separator**. How to read a number with one kind of separator and no decimal part: `skip` leaves it alone, `comma` reads a comma as a digit-group mark, and `dot` reads a dot as one. A note's own `readableValues.numberLocale` property, such as `readableValues: { numberLocale: de }`, overrides it for that note.

## Phone numbers and bank details

- `shouldGroupPhoneNumbers`
  - on by default, shown as **Group phone numbers**. Shows a phone number in the E.164 form with its country code and digit groups apart. See [04 Phone numbers and bank details](<./04 Phone numbers and bank details.md>).
- `shouldGroupBankDetails`
  - on by default, shown as **Group bank account numbers**. Shows an IBAN or a CLABE written as one run in groups of four, and adds a copy button to an IBAN written in groups.

## Dates, sizes and durations

- `shouldShowDates`
  - off by default, shown as **Show dates in your format**. Shows an ISO date such as `2026-12-05` the way your system writes dates. See [05 Dates, sizes and durations](<./05 Dates, sizes and durations.md>).
- `dateStyle`
  - `medium` by default, shown as **Date style**. How long a shown date is: `short`, `medium`, `long` or `full`.
- `relativeDateForm`
  - `off` by default, shown as **Relative dates**. Where a date's distance from today, such as `2 days ago`, is shown: `after-date`, `in-place-of-date` or `tooltip`. See [05 Dates, sizes and durations](<./05 Dates, sizes and durations.md>).
- `relativeDateMaxDays`
  - 365 by default, shown as **Relative date limit**. The most days a date may be from today to show its distance. One or more.
- `relativeDateScope`
  - `all-notes` by default, shown as **Relative date scope**. Which notes show relative dates: `all-notes`, `folder`, `tag` or `property`.
- `relativeDateScopeValue`
  - empty by default, shown as **Relative date scope value** once the scope is not all notes. The folder, the tag, or the property as `name` or `name=value`.
- `shouldShowSizes`
  - off by default, shown as **Show sizes in larger units**. Shows a size in bytes, such as `1536000000 B`, in the largest binary unit it reaches.
- `shouldShowDurations`
  - off by default, shown as **Show durations in larger units**. Shows a duration in seconds or milliseconds, such as `5400 s`, in days, hours, minutes and seconds.

## Custom rules

- `customRules`
  - empty by default, shown as the **Custom rules** list. Each rule has a `name`, `isEnabled`, a `pattern`, `showAs` and `copyAs` templates, `shouldMatchWholeWords`, `shouldIgnoreCase`, a `scope` (`all-notes`, `folder`, `tag` or `property`) with its `scopeValue`, and a `sampleText`. See [07 Custom rules](<./07 Custom rules.md>).

## Try it

```codescript-toolkit-button
---
caption: Turn off the copy buttons
---
await require('/demoSetup.ts').setSetting(app, 'shouldShowCopyButton', false);
```

Manual equivalent: turn off **Copy button for formatted numbers**.

```codescript-toolkit-button
---
caption: Reset the settings
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: set each row back to the default listed above.
