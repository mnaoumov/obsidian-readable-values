# Dates, sizes and durations

Some values are stored in the form a machine sorts and computes with, and read best in another. A date written `2026-12-05` sorts correctly in any file list, a size in bytes adds up exactly, and a duration in seconds subtracts cleanly. These presets show each one in the form a person reads, while a copy still gives the value as written.

They change the text you see, not only its spacing, so they are off by default.

## Dates

Turn on **Show dates in your format** to show an ISO date the way your system writes dates:

```codescript-toolkit-button
---
caption: Show dates in your format
---
await require('/demoSetup.ts').setSetting(app, 'shouldShowDates', true);
```

Manual equivalent: turn on **Show dates in your format** in the settings tab.

- The invoice is due 2026-12-05.
- The lease ran from 2024-02-29 to 2026-02-28.

A day that does not exist, such as 2026-02-30, is left alone, and so is a date that is part of something longer, such as 2026-12-05T10:30. **Date style** picks how long the date is, from `12/5/26` to `Saturday, December 5, 2026` in English.

```codescript-toolkit-button
---
caption: Show dates in full
---
await require('/demoSetup.ts').setSetting(app, 'dateStyle', 'full');
```

Manual equivalent: set **Date style** to **Full** in the settings tab.

In Live Preview, put the cursor on a date to see and edit the text as written.

## Relative dates

**Relative dates** shows how far a date is from today, such as `2 days ago` or `in 3 weeks`, in your language. It works with or without **Show dates in your format**. The dates in this note may be far from today, so the buttons also raise **Relative date limit** to 36500 days:

```codescript-toolkit-button
---
caption: Show relative dates after the date
---
await require('/demoSetup.ts').showRelativeDates(app, 'after-date');
```

Manual equivalent: set **Relative dates** to **After the date** and **Relative date limit** to 36500 in the settings tab.

```codescript-toolkit-button
---
caption: Show relative dates in place of the date
---
await require('/demoSetup.ts').showRelativeDates(app, 'in-place-of-date');
```

Manual equivalent: set **Relative dates** to **In place of the date** and **Relative date limit** to 36500 in the settings tab.

- The passport expires 2031-06-30.
- The last backup ran 2026-12-20.

A relative date alone hides which day it is, so **After the date** keeps both, and **In the tooltip only** leaves the text alone until you hover over the date. A distance is counted in days under two weeks, then in complete weeks, months and years.

- **It follows the day.** An open note is redrawn within a minute after midnight.
- **It stays out of an export.** A print or a PDF export shows the date alone, since it is read on another day. A copy gives the date as written.
- **It stops at a limit.** `4 years ago` says little, so past **Relative date limit**, 365 days by default, only the date shows.
- **It can be limited to some notes.** **Relative date scope** takes a folder, a tag or a property, the same choices a custom rule has, since a relative date suits a task list and not a contract.

## Sizes

Turn on **Show sizes in larger units** to show a size in bytes in the largest binary unit it reaches:

```codescript-toolkit-button
---
caption: Show sizes in larger units
---
await require('/demoSetup.ts').setSetting(app, 'shouldShowSizes', true);
```

Manual equivalent: turn on **Show sizes in larger units** in the settings tab.

- The backup is 1536000000 B.
- The attachment is 2621440 bytes.

The number and the unit need a space between them, and a size under 1024 B is left alone.

## Durations

Turn on **Show durations in larger units** to show a duration in seconds or milliseconds in days, hours, minutes and seconds:

```codescript-toolkit-button
---
caption: Show durations in larger units
---
await require('/demoSetup.ts').setSetting(app, 'shouldShowDurations', true);
```

Manual equivalent: turn on **Show durations in larger units** in the settings tab.

- The job took 5400 s.
- The request took 1500 ms.

A duration in seconds under a minute and one in milliseconds under a second are left alone, and so is `1990s`, because the unit needs a space before it.

```codescript-toolkit-button
---
caption: Reset the settings
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: set each row of the settings tab back to its default, listed in [06 Settings](<./06 Settings.md>).
