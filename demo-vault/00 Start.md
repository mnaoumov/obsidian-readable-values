# Start here

This is an [Obsidian](https://obsidian.md/) vault that documents the [Readable Values](https://github.com/mnaoumov/obsidian-readable-values/) plugin by demonstrating it. Every feature has a note that says what it does and why you would want it, and a button you can press to watch it happen.

Store numbers the way calculators, spreadsheets and scripts read them, with no thousands separator, and still read them easily. The plugin shows `1234567.89 USD` as 1234567.89 USD with a small gap between the digit groups, and adds a copy button to numbers already written with separators, such as 1,234.56, that copies 1234.56. Phone numbers and bank account numbers are shown in groups too, and dates, sizes and durations can be shown in the form a person reads. The note itself is never changed.

## Your first minute

Look at the amount on the next line. With the plugin enabled, its digits are spaced into groups of three:

The flat cost 5539000 MXN, paid in 2026.

Now select that line and copy it. What you paste is `5539000 MXN`: the gap is spacing, not a character, so every copy keeps the raw number. The year stays as it is, because it has no currency code.

Below this paragraph is a **code button**: a captioned rectangle. It is not a picture of a button. **Clicking it runs the code**, and the `</>` toggle beside the caption reveals the code it runs, so nothing here is a black box.

```codescript-toolkit-button
---
caption: Group every number of five or more digits
---
await require('/demoSetup.ts').setSetting(app, 'shouldGroupLongNumbers', true);
```

The population of the city is 9209944. With the setting on, that number is grouped too.

Every button in this vault also states its **manual equivalent**, so you learn the real steps rather than depending on the buttons. Here it is: turn on **Group long numbers** in the settings tab.

## Features

| Note | What it covers |
| --- | --- |
| [01 Raw amounts](<./01 Raw amounts.md>) | Raw numbers shown in digit groups, and which ones count. |
| [02 Formatted numbers](<./02 Formatted numbers.md>) | The copy button on numbers already written with separators. |
| [03 What is left alone](<./03 What is left alone.md>) | Code, ids, versions, dates and links, which never change. |
| [04 Phone numbers and bank details](<./04 Phone numbers and bank details.md>) | Phone numbers, IBANs and CLABEs shown in groups. |
| [05 Dates, sizes and durations](<./05 Dates, sizes and durations.md>) | Dates in your format or relative to today, and sizes and durations in larger units. |
| [06 Settings](<./06 Settings.md>) | Every setting, by the key it is stored under in `data.json`. |
| [07 Custom rules](<./07 Custom rules.md>) | Your own values: a pattern, the form it is shown in and the form it is copied as. |
| [08 Note locale and separators](<./08 Note locale and separators.md>) | A note's own number locale, and a visible digit separator that no copy carries. |
