# AGENTS.md

`Readable Values` shows values in a note in a form that is easier to read, while the note and every copy keep the raw form. The first and only preset today is amounts: numbers.

## Design

1. **Detect, render, copy.** A value is detected in the text, rendered for the reader, and copied in its raw form. The note is never written to.
2. **Raw numbers are grouped visually, never with an inserted character.** Each digit group after the first is wrapped in a `readable-values-group` span (Reading view) or a CodeMirror mark (Live Preview) with a left margin from `--readable-values-group-gap`. A selection copy, a drag or an export therefore carries the raw digits. Inserting a separator character would make every copy carry it, which is the problem the plugin exists to avoid.
3. **Formatted numbers get a copy button.** A number already written with separators keeps its text and gets an icon-only button after it, which copies the raw form. The button holds no text, so a selection copy never picks it up, and it needs no hover, so it works on mobile.
4. **Detection is conservative.** A raw number is grouped only next to an ISO 4217 code (`Intl.supportedValuesOf('currency')`), or with the opt-in long-number setting. A formatted number is read only when its form is certain (both marks, an apostrophe, a no-break or thin space, a plain space with a decimal part, or two or more commas); one separator with no decimal part is read only when the user picks how. A number never starts after a letter, digit or joining character and never ends before one, so ids, versions, dates, times, phone numbers and paths are left alone. Code, math, links, tags, HTML, comments and the properties block are skipped by element (Reading view) or by syntax-tree name (Live Preview).
5. **No lookbehind in any regular expression.** iOS before 16.4 does not support it, and the community directory's review flags it, so the start boundary is checked by hand in `matchAtBoundaries`.

## Layout

- `src/amounts/find-amounts.ts`: the pure detector, with every pattern and boundary rule.
- `src/amounts/amount-elements.ts`: the DOM for a grouped number and for the copy button, shared by both views.
- `src/reading-view/decorate-amounts.ts`: the Reading view post-processor, walking text nodes outside the skipped elements.
- `src/live-preview/amounts-extension.ts`: the Live Preview view plugin. Source mode is left alone.
- `src/plugin.ts`: wiring, the clipboard write and its notice, and the refresh of open views on a settings change.

## Documentation site

`https://mnaoumov.dev/obsidian-readable-values/` is built from `demo-vault/` by `npm run docs:build` (`buildPluginDocsSite` from `@mnaoumov/obsidian-dev-toolkit/docs-site/plugin-docs-site`, configured in `scripts/docs-site-config.ts`), and deployed by `.github/workflows/build-pages.yml` on each release or a dispatch on `main`. A numbered vault-root note becomes `guides/<slug>/` with its number dropped (`01 Raw amounts.md` is `guides/raw-amounts/`), `00 Start.md` is the home page, and other notes are pages under `vault/`. Renaming a numbered note therefore moves its URL, which the README links to. The generated pages under `docs/src/content/docs/` are gitignored.

## Prior art

Searched the community directory on 2026-12-07: `Dynamic Text Concealer` hides regex groups (no render form, no copy form), `Secret Mask` masks values in prefixed code spans and copies them whole, and `Human Readable Dates` shows dates as relative labels. None groups digits or keeps a raw copy form for numbers in running text. The README's See also table carries the same list.

## Next presets

Dates, phone numbers, bank account numbers, sizes and durations, and user-defined rules (a pattern with named groups, a render template and a copy template) are planned as further presets on the same detect-render-copy model.

## Releasing

Two paths, both from `main`. On CI: `gh workflow run release.yml -f bump=patch` (add `-f dry-run=true` to rehearse), which runs the gate, makes the release commit and tag, publishes and attests. Locally: `npm run release -- patch --changelog-file=<file>` (without the file it waits on an editor), which publishes by itself; `attest-release-assets.yml` then attests its assets on `release: published`, and `gh workflow run attest-release-assets.yml -f tag=<tag>` attests a release whose run never happened. `release.yml` has no tag-push trigger on purpose: on a push the `inputs` context is empty, so `dry-run` gets `''` and `GitHub` refuses the run. The attestations are signed by the toolkit's reusable workflow, so verify with `gh attestation verify <asset> --owner mnaoumov --signer-repo mnaoumov/obsidian-dev-toolkit`.

## Screenshots

`npm run capture:screenshots` writes the three feature-tour frames, `images/screenshots/screenshot-desktop-1.png` to `-3.png` (committed), from `src/captures/screenshots.desktop-capture.integration.test.ts` (the `capture-screenshots:desktop` project, routed by file name so it never re-records the film). They are also the community directory listing's screenshots, in the same order, so a changed frame is re-uploaded there (at most 5 per form factor). Run `npm run build` first. The demo-vault suite needs `CodeScript Toolkit` in `demo-vault/.obsidian/plugins/` (ignored by `git`); a fresh checkout installs it with `npx obsidian-integration-testing bootstrap-demo-vault --demo-vault demo-vault --plugin fix-require-modules --min-version 13.8.0`.

## Demo film

`npm run capture:films` records the README hero film from `src/captures/copy-raw.desktop-capture.integration.test.ts` (the `capture-films:desktop` project in `scripts/vitest-config.ts`) and encodes it into `images/films/` (GIF, MP4 and poster, committed); its PNG frames go to the gitignored `demo-films/`. Run `npm run build` first, since the suite loads the built plugin. Obsidian's `aria-label` tooltip never shows on the off-screen capture window, so the film does not wait for it.
