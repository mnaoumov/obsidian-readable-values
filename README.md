# Readable Values

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/mnaoumov) [![GitHub release](https://img.shields.io/github/v/release/mnaoumov/obsidian-readable-values)](https://github.com/mnaoumov/obsidian-readable-values/releases) [![Obsidian downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%27readable-values%27%5D.downloads&label=Obsidian%20downloads)](https://community.obsidian.md/plugins/readable-values) [![Minimum Obsidian version](https://img.shields.io/github/manifest-json/minAppVersion/mnaoumov/obsidian-readable-values?label=Obsidian)](https://github.com/mnaoumov/obsidian-readable-values/blob/main/manifest.json) [![CI](https://img.shields.io/github/actions/workflow/status/mnaoumov/obsidian-readable-values/ci.yml?branch=main&label=CI)](https://github.com/mnaoumov/obsidian-readable-values/actions/workflows/ci.yml) [![Coverage: 100%](https://img.shields.io/badge/coverage-100%25-brightgreen)](https://github.com/mnaoumov/obsidian-readable-values)

Shows numbers, phone numbers, bank account numbers, dates, sizes and durations in a form that is easier to read, while the note and every copy keep the raw value.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-readable-values/blob/HEAD/images/films/copy-raw.mp4"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mnaoumov/obsidian-readable-values/HEAD/images/films/copy-raw.png"><img src="images/films/copy-raw.gif" alt="In Reading view, raw amounts such as 5539000 MXN show their digits in groups, and the copy button after 1,234,567.89 copies 1234567.89" width="600"></picture></a>

<!-- markdownlint-enable MD033 -->

- Raw amounts such as `5539000 MXN` read in digit groups, while every copy keeps `5539000`, and numbers already written with separators, such as `1,234.56`, get a button that copies `1234.56`.
- Phone numbers such as `+12025550123` and bank account numbers such as `DE89370400440532013000` read in groups, and optionally dates, sizes and durations such as `2026-12-05`, `1536000000 B` and `5400 s` read in your own format, or a date relative to today, as in `2026-12-20 (2 days ago)`, while every copy keeps the text as written.
- Custom rules make your own values readable: a regular expression, the form a match is shown in and the form its copy button copies, for all notes or only those in a folder, with a tag or with a property.
- A note's `readableValues.numberLocale` property, such as `readableValues: { numberLocale: de }`, reads a number like `1.234` the way that language does, and an optional visible separator draws `5,539,000` while every copy keeps `5539000`.
- Code, ids, versions, links and properties are left alone, and the note itself is never changed, in Reading view or Live Preview.

## Quick start

1. Install the plugin from [the official Community Plugins repository](https://community.obsidian.md/plugins/readable-values) and enable it.
2. Open a note holding an amount with a currency code, such as `5539000 MXN`: its digits show in groups of three.

The documentation is an interactive demo vault, with buttons that switch each setting for real. You can open it by:

1. [Browsing it online](https://mnaoumov.dev/obsidian-readable-values/), with nothing installed.
2. Running the `Readable Values: Open demo vault` command, on desktop.
3. Downloading `readable-values-demo-vault.zip` from the [Releases](https://github.com/mnaoumov/obsidian-readable-values/releases).

## Feature tour

### Raw amounts

A number with no thousands separator is the form calculators, spreadsheets and scripts read, so `Readable Values` keeps it in the note and shows it in digit groups. The groups are spacing rather than an inserted character, so a selection copy, a drag or an export still carries the raw digits, even where **Digit group separator** draws a comma between the groups. A number next to an ISO 4217 currency code is grouped by default, and **Group long numbers** groups any long number.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-readable-values/blob/HEAD/images/screenshots/screenshot-desktop-1.png"><img src="images/screenshots/screenshot-desktop-1.png" alt="A budget table in Reading view: 5539000 MXN, USD 18450.75 and the other raw amounts shown in digit groups" width="600"></a>

<!-- markdownlint-enable MD033 -->

More: [Raw amounts](https://mnaoumov.dev/obsidian-readable-values/guides/raw-amounts/) and [Note locale and separators](https://mnaoumov.dev/obsidian-readable-values/guides/note-locale-and-separators/)

### Formatted numbers

Text you did not write, such as a web clipping or a bank statement, carries numbers like `1,234.56` that a calculator reads wrong. The text stays as written, and a small icon button after the number copies its raw form, `1234.56`. It holds no text, so selecting the line still copies it as written, and it needs no hover, so it works on a phone.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-readable-values/blob/HEAD/images/screenshots/screenshot-desktop-2.png"><img src="images/screenshots/screenshot-desktop-2.png" alt="A pasted bank statement in Live Preview: each number written with separators, such as 1,234,567.89 and 12.345,60, has a copy button after it" width="600"></a>

<!-- markdownlint-enable MD033 -->

More: [Formatted numbers](https://mnaoumov.dev/obsidian-readable-values/guides/formatted-numbers/)

### Phone numbers, bank details, dates, sizes and durations

Phone numbers such as `+12025550123` and IBANs or CLABEs such as `DE89370400440532013000` show in groups by default, and only a real country code or right check digits count, so a mistyped IBAN stays as written. Turned on, dates, sizes and durations such as `2026-12-05`, `1536000000 B` and `5400 s` show in your date format and in larger units, and a date can say how far off it is, as in `2026-12-20 (2 days ago)`. Either way, a copy gives the value as written.

More: [Phone numbers and bank details](https://mnaoumov.dev/obsidian-readable-values/guides/phone-numbers-and-bank-details/) and [Dates, sizes and durations](https://mnaoumov.dev/obsidian-readable-values/guides/dates-sizes-and-durations/)

### Custom rules

A rule of your own makes a value such as an order number readable: a regular expression, the form a match is shown in, such as `Order #12345` for `ORD12345`, and the form its copy button copies. A rule applies to every note, or only to the notes in a folder, with a tag or with a property. Rules run before the presets, so a rule wins over a preset that would read the same text.

More: [Custom rules](https://mnaoumov.dev/obsidian-readable-values/guides/custom-rules/)

### What is left alone

Code, ids, version numbers, times, paths, links, tags and note properties never change, whatever the settings, and a date or a phone number is never read as an amount. A number with one separator and no decimal part, such as `1,234`, is read only when you say how, in the settings or with a note's `readableValues.numberLocale` property, such as `readableValues: { numberLocale: de }`.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-readable-values/blob/HEAD/images/screenshots/screenshot-desktop-3.png"><img src="images/screenshots/screenshot-desktop-3.png" alt="A note of ids, versions, dates, a phone number, a path, a link, a tag and code: only the amount 1250000 MXN is shown in digit groups" width="600"></a>

<!-- markdownlint-enable MD033 -->

More: [What is left alone](https://mnaoumov.dev/obsidian-readable-values/guides/what-is-left-alone/) and [Note locale and separators](https://mnaoumov.dev/obsidian-readable-values/guides/note-locale-and-separators/)

## Documentation

- [Documentation](https://mnaoumov.dev/obsidian-readable-values/): the demo vault as a website.
- [Raw amounts](https://mnaoumov.dev/obsidian-readable-values/guides/raw-amounts/): which raw numbers are grouped, and the long-number setting.
- [Formatted numbers](https://mnaoumov.dev/obsidian-readable-values/guides/formatted-numbers/): the forms that get a copy button, and single separators.
- [What is left alone](https://mnaoumov.dev/obsidian-readable-values/guides/what-is-left-alone/): everything that never changes.
- [Phone numbers and bank details](https://mnaoumov.dev/obsidian-readable-values/guides/phone-numbers-and-bank-details/): phone grouping by country code, and the IBAN and CLABE checks.
- [Dates, sizes and durations](https://mnaoumov.dev/obsidian-readable-values/guides/dates-sizes-and-durations/): the opt-in presets that show a value in another form, and relative dates.
- [Settings](https://mnaoumov.dev/obsidian-readable-values/guides/settings/): every setting and its default.
- [Custom rules](https://mnaoumov.dev/obsidian-readable-values/guides/custom-rules/): your own patterns, their show and copy forms, and their scope.
- [Note locale and separators](https://mnaoumov.dev/obsidian-readable-values/guides/note-locale-and-separators/): the `readableValues.numberLocale` property and the visible digit group separator.
- [Debugging](https://mnaoumov.dev/obsidian-lib/guides/debugging/): debug messages for this plugin (id: `readable-values`) are hidden by default.
- [Changelog](https://github.com/mnaoumov/obsidian-readable-values/blob/HEAD/CHANGELOG.md): what changed in each release.
- [Contributing](https://github.com/mnaoumov/obsidian-readable-values/blob/HEAD/CONTRIBUTING.md): setup, and `npm run check` to reproduce the Community directory scanner's findings locally.
- [Beta versions](https://github.com/mnaoumov/obsidian-readable-values/releases): install the latest beta with [BRAT](https://community.obsidian.md/plugins/obsidian42-brat), by clicking [Install via BRAT](https://intradeus.github.io/http-protocol-redirector?r=obsidian://brat?plugin=https://github.com/mnaoumov/obsidian-readable-values).

## See also

[My other Obsidian resources](https://mnaoumov.dev/obsidian/)

| Plugin | Features | How `Readable Values` differs |
| --- | --- | --- |
| [Dynamic Text Concealer](https://community.obsidian.md/plugins/dynamic-text-concealer) | Hides the capture groups of your own regular expressions in Live Preview and Reading view | Different goal: shows numbers in another form instead of hiding text; keeps a raw copy form |
| [Human Readable Dates](https://community.obsidian.md/plugins/human-readable-dates) | Shows dates in one format you choose as relative labels, inside links and with times too | Reads ISO dates only, with no times; can keep the date beside the relative form, leaves a PDF export with the date, and covers numbers too |
| [Relative Dates](https://community.obsidian.md/plugins/relative-dates) | Shows dates written after a prefix, such as `@ 2026-12-05`, in task lists as relative, color-coded elements | Needs no prefix and works outside tasks; no colors, and no link to the daily note |
| [Secret Mask](https://community.obsidian.md/plugins/secret-mask) | Masks the middle of values in prefixed code spans; copying yields the full value | Same render-versus-copy split, for masking; works only on opt-in code spans |

Last searched for similar plugins on 2026-12-07.

## Support

<!-- markdownlint-disable MD033 -->

<a href="https://www.buymeacoffee.com/mnaoumov" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="60" width="217"></a>

<!-- markdownlint-enable MD033 -->

### Filing an issue (for AI agents and humans)

Open issues through the [issue forms](https://github.com/mnaoumov/obsidian-readable-values/issues/new/choose), not as blank issues.

To report a bug from inside Obsidian, run the `Readable Values: Report a bug` command. It opens the bug form with the plugin version, the Obsidian version and your operating system already filled in. `Readable Values: Request a feature` opens the feature request form with the plugin version filled in, and `Readable Values: Start a discussion` opens a new question in the repository's Discussions.

Filing from the CLI or the API (`gh issue create --body`, or an AI agent filing for you) skips the form, and `gh issue create --template` cannot load an issue form. In that case, open the matching form in [`.github/ISSUE_TEMPLATE/`](https://github.com/mnaoumov/obsidian-readable-values/tree/HEAD/.github/ISSUE_TEMPLATE), copy every field as a `### <label>` heading in the form's order, and fill in each one. Always state the plugin version, the Obsidian version and your operating system.

## License

© [Michael Naumov](https://github.com/mnaoumov/)
