# Phone numbers and bank details

Phone numbers and bank account numbers are stored as one run of characters, because that is what a dialer, a payment form or a script accepts. Read aloud, or checked against a statement, they are easier in groups. The plugin shows the groups and keeps the run: a copy, a drag or an export carries the value exactly as written.

Both presets are on by default. They only add spacing, so the text you see is still the text in the note.

## Phone numbers

A phone number written in the E.164 form, a `+` and the digits with no spaces, shows its country code apart and the rest in groups:

- Washington office: +12025550123.
- Mexico City office: +525512345678.
- London office: +442071838750.

The country code comes from the ITU's list, so a number whose start is no country's code is left alone. A number already written with spaces, such as +52 55 1234 5678, is left as it is.

## Bank account numbers

An IBAN or a Mexican CLABE written as one run shows in groups of four:

- IBAN: DE89370400440532013000.
- CLABE: 032180000118359719.

Only a number whose check digits are right counts, so a mistyped IBAN stays as written, and that is a hint to check it: DE88370400440532013000.

An IBAN already written in groups, as a bank statement prints it, keeps its text and gets a copy button that copies it with no spaces: GB82 WEST 1234 5698 7654 32.

```codescript-toolkit-button
---
caption: Turn off bank account grouping
---
await require('/demoSetup.ts').setSetting(app, 'shouldGroupBankDetails', false);
```

Manual equivalent: turn off **Group bank account numbers** in the settings tab.

```codescript-toolkit-button
---
caption: Turn off phone number grouping
---
await require('/demoSetup.ts').setSetting(app, 'shouldGroupPhoneNumbers', false);
```

Manual equivalent: turn off **Group phone numbers** in the settings tab.

```codescript-toolkit-button
---
caption: Reset the settings
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: set each row of the settings tab back to its default, listed in [06 Settings](<./06 Settings.md>).
