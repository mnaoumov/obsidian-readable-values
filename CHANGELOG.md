# CHANGELOG

## 2.0.0

This release has 1 breaking change, 2 new features, 2 fixes and 6 documentation changes. 10 maintenance commits (tests, build, CI, refactoring, dependencies) are not listed.

### Breaking changes

- read a note's number locale from `readableValues.numberLocale`
  - replace `numberLocale: de` in a note's properties with `readableValues: { numberLocale: de }`.

### New

- **commands:** add `Request a feature` and `Start a discussion`
- show how far a date is from today

### Fixed

- **settings:** never save the defaults over settings that could not be read
- **notices:** keep plugin notices until read, close update notice on any button

### Documentation

- add .env.example with every key of .env
- **agents:** drop the lifted `dprint` hold
- **readme:** link the changelog from Documentation
- note the feature tour section cap for new guides
- **readme:** link the guides for the new presets, custom rules and note locale
- record the dependency holds and the README changelog rule

## 1.1.0

### New

- Phone numbers: a number written as `+` and its digits with no spaces, such as `+525512345678`, shows its country code apart and the rest in groups. Only a country code on the ITU list counts. On by default.
- Bank account numbers: an IBAN or a Mexican CLABE written as one run shows in groups of four, when its check digits are right, so a mistyped number stays as written. On by default.
- Dates, sizes and durations: an ISO date such as `2026-12-05` can show the way your system writes dates, a size in bytes in the largest binary unit it reaches, and a duration in seconds or milliseconds in days, hours, minutes and seconds. A copy still gives the value as written. Each is off by default, so an existing note reads as before.
- Custom rules: make a value of your own readable, such as an order number or a ticket id, with a regular expression, the form a match is shown in and the form its copy button copies. A rule can be limited to some notes.
- A note's `numberLocale` property, such as `de` or `en-US`, decides how a number with one separator and no decimal part is read in that note.
- **Digit group separator** draws a comma, a dot, an apostrophe or a narrow space between the digit groups of an amount. The mark is drawn, never written, so a copy still carries the raw digits.
- The update notice links straight to this changelog.

## 1.0.0

The first release.

### New

- A raw number next to an ISO 4217 currency code, such as `5539000 MXN` or `USD 1234.50`, is shown in digit groups, in Reading view and Live Preview. The groups are spacing, not an inserted character, so a selection copy, a drag or an export still carries the raw digits.
- A number already written with separators, such as `1,234.56`, `1.234,56`, `1'234.56` or `1 234,56`, gets an icon-only button that copies its raw form, `1234.56`.
- Code, math, links, tags, HTML, comments, note properties, ids, versions, dates, times, phone numbers and paths are left alone. The note itself is never changed.
- Settings: group any long number, choose how a single separator such as `1,234` is read, turn the copy button off, and turn either view off.
