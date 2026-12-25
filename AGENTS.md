# AGENTS.md

`Readable Values` shows values in a note in a form that is easier to read, while the note and every copy keep the raw form. Its presets are amounts (numbers), phone numbers, bank details (IBAN and CLABE), dates, sizes and durations, and the user adds custom rules of their own.

## Design

1. **Detect, render, copy.** A value is detected in the text, rendered for the reader, and copied in its raw form. The note is never written to.
2. **Raw numbers are grouped visually, never with an inserted character.** Each digit group after the first is wrapped in a `readable-values-group` span (Reading view) or a CodeMirror mark (Live Preview) with a left margin from `--readable-values-group-gap`. A selection copy, a drag or an export therefore carries the raw digits. Inserting a separator character would make every copy carry it, which is the problem the plugin exists to avoid.
3. **Formatted numbers get a copy button.** A number already written with separators keeps its text and gets an icon-only button after it, which copies the raw form. The button holds no text, so a selection copy never picks it up, and it needs no hover, so it works on mobile.
4. **Detection is conservative.** A raw number is grouped only next to an ISO 4217 code (`Intl.supportedValuesOf('currency')`), or with the opt-in long-number setting. A formatted number is read only when its form is certain (both marks, an apostrophe, a no-break or thin space, a plain space with a decimal part, or two or more commas); one separator with no decimal part is read only when the user picks how. A number never starts after a letter, digit or joining character and never ends before one, so ids, versions, dates, times, phone numbers and paths are left alone. Code, math, links, tags, HTML, comments and the properties block are skipped by element (Reading view) or by syntax-tree name (Live Preview).
5. **No lookbehind in any regular expression.** iOS before 16.4 does not support it, and the community directory's review flags it, so the start boundary is checked by hand in `matchAtBoundaries` (`src/values/value-match.ts`).
6. **Three ways to show a value, one per `ValueKind`.** `raw`: its own text with a margin before each group (amounts, phone numbers, IBAN and CLABE as one run). `formatted`: its own text and a copy button (amounts with separators, an IBAN in groups). `replaced`: another text in its place (dates, sizes, durations). In Reading view a replaced value keeps its text in a `readable-values-source` span sized to nothing and draws the reader's form from `data-display` with `::before`, which a selection never takes, so a selection copy yields the text as written. In Live Preview it is a replace widget, dropped while the selection touches the value so its text shows for editing; the editor copies document text, so a copy is exact there by construction.
7. **Custom rules run first, then the presets in a fixed order, and the first match wins** (`src/values/find-values.ts`): the user's rules in list order, then dates, phone numbers, bank details, sizes, durations, then amounts last, as the most general rule, so a CLABE is never grouped as a long number. Presets that only add spacing (phone numbers, bank details) are on by default; those that replace the text (dates, sizes, durations) are off, so an update never changes how an existing note reads.
8. **Every preset has a real check.** A date must exist (`2026-02-30` does not); a phone number's country code must be on the ITU list (`COUNTRY_CODE_TABLE`, prefix-free); an IBAN must match its country's length and pass mod 97; a CLABE must pass its 3-7-1 weighted check digit. Phone grouping is generic (3-3-4 for `+1`, else threes ending on fours), not `libphonenumber`'s national formats, to keep the bundle small; the copy form is exact either way.
9. **A visible separator is drawn, never written.** The **Digit group separator** setting (`src/amounts/group-separator.ts`) puts the mark in a `data-separator` attribute on each group span, drawn by `::before`, and a decimal comma in a `readable-values-decimal` span whose `.` stays sized to nothing (Reading view) or is a one-character replace widget (Live Preview). It applies to raw amounts only (`getValueMarks`), so a phone number keeps its gaps. Chosen over a `copy` event hook because a drag, a share or an export bypasses that hook.
10. **Settings are resolved per note.** `getNoteSettings` (`src/notes/note-settings.ts`) reads the note's context from the metadata cache (`ctx.sourcePath` in Reading view, `editorInfoField` in Live Preview): its `readableValues.numberLocale` property (one mapping named after the plugin in camelCase, for every per-note setting; `getNoteNumberLocale` in `src/notes/number-locale.ts`, where a wrong shape is no override) picks `ambiguousSeparator` from `Intl.NumberFormat(tag).formatToParts`'s group mark, and only the enabled custom rules whose scope takes the note run. `findValues` stays pure. A metadata change redraws the open views only when `getNoteSettingsSignature` changes, so typing a tag redraws nothing unless a rule is scoped by tag.
11. **Custom rules** (`src/custom-rules/`): `findCustomValues` maps the templates to the kinds: shown as written and copied otherwise is `formatted`; shown otherwise is `replaced`, with a copy button too when the copy form differs from the text; shown and copied as written is skipped. A lookbehind is refused by `compileRulePattern`, and whole words are checked by hand. The `obsidianmd/regex-lookbehind` lint rule flags even a string holding `(?<=`, so the refusal builds that token from parts.

12. **Relative dates** (`src/presets/relative-date.ts`) are part of the dates preset, on without `shouldShowDates` too, where the ISO form stays (`dateStyle: null` in `findDates`). Off by default. The date can stay beside the distance because the distance alone hides the day. `numeric: 'auto'` is for days only: `last month` names a calendar month, so weeks, months and years are complete units counted from two up. `today` is the reader's local calendar day held as a UTC midnight, like every parsed date; it defaults to the clock in `findDates` and is injected in tests. The plugin checks the day every minute rather than with a timer set for midnight, which runs late after a sleep, and redraws the open views when it changes. A print and Obsidian's PDF export show `ValueMatch.printDisplay` through `@media print`, so no post-processor has to detect an export. The scope reuses the custom rules' `NoteScope` and is resolved in `getNoteSettings`.

## Layout

- `src/values/value-match.ts`: `ValueMatch`, `ValueKind`, `ValuePreset` and the shared helpers (`addIfFree`, `groupsFromSizes`, `matchAtBoundaries`).
- `src/values/find-values.ts`: runs the enabled presets in order and drops overlaps.
- `src/amounts/find-amounts.ts`: the amounts detector, with every pattern and boundary rule.
- `src/presets/`: one pure detector per other preset (`find-dates.ts`, `find-phone-numbers.ts`, `find-bank-details.ts`, `find-sizes-and-durations.ts`).
- `src/values/value-elements.ts`: the DOM for each kind and for the copy button, shared by both views.
- `src/reading-view/decorate-values.ts`: the Reading view post-processor, walking text nodes outside the skipped elements.
- `src/live-preview/values-extension.ts`: the Live Preview view plugin. Source mode is left alone.
- `src/custom-rules/`: `CustomRule`, its scope check and the detector.
- `src/notes/`: the note context, the `numberLocale` reader and the per-note settings.
- `src/plugin.ts`: wiring, the clipboard write and its notice, and the refresh of open views on a settings change.

## Documentation site

`https://mnaoumov.dev/obsidian-readable-values/` is built from `demo-vault/` by `npm run docs:build` (`buildPluginDocsSite` from `@mnaoumov/obsidian-dev-toolkit/docs-site/plugin-docs-site`, configured in `scripts/docs-site-config.ts`), and deployed by `.github/workflows/build-pages.yml` on each release or a dispatch on `main`. A numbered vault-root note becomes `guides/<slug>/` with its number dropped (`01 Raw amounts.md` is `guides/raw-amounts/`), `00 Start.md` is the home page, and other notes are pages under `vault/`. Renaming a numbered note therefore moves its URL, which the README links to. The generated pages under `docs/src/content/docs/` are gitignored.

## Prior art

Searched the community directory on 2026-12-07: `Dynamic Text Concealer` hides regex groups (no render form, no copy form), `Secret Mask` masks values in prefixed code spans and copies them whole, and `Human Readable Dates` shows dates as relative labels. None groups digits or keeps a raw copy form for numbers in running text. The README's See also table carries the same list.

## Next presets

ISO 8601 durations such as `PT1H30M` fit a custom rule rather than the durations preset.

## Adding a preset

Write a pure detector under `src/presets/` that returns `ValueMatch[]` (use `matchAtBoundaries` with its own before-character set, and a negative lookahead for the end), add its value to `ValuePreset`, its toggle to `PluginSettings`, its row to `PluginSettingsTab`, its slot in `findValues`'s order, and its key to `DEFAULT_SETTINGS` in `demo-vault/_assets/CodeScriptToolkit/demoSetup.ts`. The demo-vault coverage suite fails until the new setting is documented in `demo-vault/06 Settings.md`. A new guide note's docs-site page exists only after the next pages deploy, and `lint:md` checks the README's links to `mnaoumov.dev`, so link a new guide from the README only once it is live. The same lint caps the README's `## Feature tour` at 5 `###` sections of at most 3 sentences and one picture each, and it is full: a new guide joins an existing section, whose `More:` line can carry several links (`More: [A](...) and [B](...)`), as the phone, date, custom-rule and note-locale guides do.

## Dependency check

`npm run check:dependencies` (`assertCleanDependencies` from `@mnaoumov/typescript-dev-toolkit/check-dependencies`) runs first in the gate, under `--throw-deprecation`. It fails on any `npm audit` advisory and on any warning `npm ci` prints. Every override that clears an advisory has an entry in `pinned-versions.json` saying when it can go. The `minimatch` override is nested under `eslint-plugin-n` on purpose: a global one would move `eslint-plugin-import`, `eslint-plugin-react` and `readdir-glob` off minimatch 3 and 5, whose default-export function 11 drops. The `glob` override brings minimatch 11 to the glob consumers by itself. `allowScripts` denies every blocked install script, because the tools run from their prebuilt platform packages. An advisory that no override can clear gets a dated entry in `dependency-check-exceptions.json`: `domutils` 3.x is there because forcing 4 breaks `cheerio` (`adapter.isTag is not a function`), so never override it.

Two holds keep `update-npm-deps.ps1` resolvable, each with its lift condition in `pinned-versions.json`: `obsidian-integration-testing` at `~18.4.0`, and `sass-embedded` at `~1.109.0`, because `vite` 8 peers on `^1.70.0`. A tilde range is how a hold is written: the sweep floats carets only. The pins check matches an entry by its top-level key, so the nested `minimatch` override is recorded under `eslint-plugin-n`.

The toolkit's `plugin-readme-shape` lint rule refuses a `## Changelog` README section. The changelog is linked from `## Documentation` instead.

## Releasing

Two paths, both from `main`. On CI: `gh workflow run release.yml -f bump=patch` (add `-f dry-run=true` to rehearse), which runs the gate, makes the release commit and tag, publishes and attests. Locally: `npm run release -- patch --changelog-file=<file>` (without the file it waits on an editor), which publishes by itself; `attest-release-assets.yml` then attests its assets on `release: published`, and `gh workflow run attest-release-assets.yml -f tag=<tag>` attests a release whose run never happened. `release.yml` has no tag-push trigger on purpose: on a push the `inputs` context is empty, so `dry-run` gets `''` and `GitHub` refuses the run. The attestations are signed by the toolkit's reusable workflow, so verify with `gh attestation verify <asset> --owner mnaoumov --signer-repo mnaoumov/obsidian-dev-toolkit`.

## Screenshots

`npm run capture:screenshots` writes the three feature-tour frames, `images/screenshots/screenshot-desktop-1.png` to `-3.png` (committed), from `src/captures/screenshots.desktop-capture.integration.test.ts` (the `capture-screenshots:desktop` project, routed by file name so it never re-records the film). They are also the community directory listing's screenshots, in the same order, so a changed frame is re-uploaded there (at most 5 per form factor). Run `npm run build` first. The demo-vault suite needs `CodeScript Toolkit` in `demo-vault/.obsidian/plugins/` (ignored by `git`); a fresh checkout installs it with `npx obsidian-integration-testing bootstrap-demo-vault --demo-vault demo-vault --plugin fix-require-modules --min-version 13.8.0`.

## Demo film

`npm run capture:films` records the README hero film from `src/captures/copy-raw.desktop-capture.integration.test.ts` (the `capture-films:desktop` project in `scripts/vitest-config.ts`) and encodes it into `images/films/` (GIF, MP4 and poster, committed); its PNG frames go to the gitignored `demo-films/`. Run `npm run build` first, since the suite loads the built plugin. Obsidian's `aria-label` tooltip never shows on the off-screen capture window, so the film does not wait for it.
