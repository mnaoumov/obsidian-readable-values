# Raw amounts

A number written with no thousands separator is the form every tool reads: a calculator, a spreadsheet cell, a script, a search. The plugin keeps that form in the note and shows it in digit groups, so `12500000` reads as 12 500 000 without anyone typing a space.

## Amounts with a currency code

A raw number next to an ISO 4217 currency code is grouped, whether the code comes before or after it:

- Rent: 18500 MXN a month.
- Laptop: USD 2149.99, with the decimal part left as written.
- Refund: -125000 UAH.
- A code with a no-break space before or after the number counts too.

Select any of those lines and copy it: the paste carries the raw number, because the gap between groups is spacing, not a character.

Three letters that are not a currency code do not count: 12500 ABC stays as it is. Neither do numbers under four digits, such as 999 USD, since they have only one group.

## Long numbers with no code

Numbers with no currency code are left alone by default, so 20260815 and 12500000 stay as written. Turn on **Group long numbers** to group every number with at least five integer digits:

```codescript-toolkit-button
---
caption: Group long numbers
---
await require('/demoSetup.ts').setSetting(app, 'shouldGroupLongNumbers', true);
```

Manual equivalent: turn on **Group long numbers** in the settings tab.

The default minimum of five digits keeps years such as 2026 as they are. Lower it to four to group those too:

```codescript-toolkit-button
---
caption: Group long numbers from four digits
---
await require('/demoSetup.ts').setSetting(app, 'longNumberMinDigits', 4);
```

Manual equivalent: type 4 into **Long number digits**.

When you are done, put every setting back:

```codescript-toolkit-button
---
caption: Reset the settings
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: set each row of the settings tab back to its default, listed in [06 Settings](<./06 Settings.md>).
