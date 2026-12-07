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

## Formatted numbers

- `shouldShowCopyButton`
  - on by default, shown as **Copy button for formatted numbers**. See [02 Formatted numbers](<./02 Formatted numbers.md>).
- `ambiguousSeparator`
  - `skip` by default, shown as **Single separator**. How to read a number with one kind of separator and no decimal part: `skip` leaves it alone, `comma` reads a comma as a digit-group mark, and `dot` reads a dot as one.

## Try it

```code-button
---
caption: Turn off the copy buttons
---
await require('/demoSetup.ts').setSetting(app, 'shouldShowCopyButton', false);
```

Manual equivalent: turn off **Copy button for formatted numbers**.

```code-button
---
caption: Reset the settings
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: set each row back to the default listed above.
