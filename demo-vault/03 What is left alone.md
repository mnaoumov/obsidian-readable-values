# What is left alone

A plugin that decorates every run of digits would decorate things that are not amounts. These never change as amounts, whatever the settings:

- Code: `12500 USD` in a code span, and anything in a code block.
- Ids that start with letters: AB12345 USD.
- Version numbers: 1.16.0.
- Dates and times: 2026-12-05 and 10:30:45.
- Phone numbers: +52 55 1234 5678.
- Paths: folder/12345.
- Links and tags: [12500 USD](https://example.com) and #12500.
- Note properties.

Even with **Group long numbers** on, none of the lines above changes. A date and a phone number have presets of their own, which never read them as amounts: see [04 Phone numbers and bank details](<./04 Phone numbers and bank details.md>) and [05 Dates, sizes and durations](<./05 Dates, sizes and durations.md>).

```codescript-toolkit-button
---
caption: Group long numbers, to check
---
await require('/demoSetup.ts').setSetting(app, 'shouldGroupLongNumbers', true);
```

Manual equivalent: turn on **Group long numbers** in the settings tab.

```codescript-toolkit-button
---
caption: Reset the settings
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: turn **Group long numbers** off again.

Source mode always shows the note exactly as written, so you can edit any number as plain text.
