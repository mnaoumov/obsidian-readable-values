# Readable Values

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/mnaoumov) [![GitHub release](https://img.shields.io/github/v/release/mnaoumov/obsidian-readable-values)](https://github.com/mnaoumov/obsidian-readable-values/releases) [![GitHub downloads](https://img.shields.io/github/downloads/mnaoumov/obsidian-readable-values/total)](https://github.com/mnaoumov/obsidian-readable-values/releases)

Shows numbers with digit grouping and adds a copy-raw button to formatted ones, while the note and every copy keep the raw value.

Store amounts the way calculators, spreadsheets and scripts read them, with no thousands separator, and still read them at a glance. In Reading view and Live Preview, `5539000 MXN` shows its digits in groups of three, with spacing rather than an inserted character, so a copy still gives `5539000`. A number already written with separators, such as `1,234.56` in a web clipping, gets a small button that copies `1234.56`. Code, ids, versions, dates, links and properties are left alone, and the note itself is never changed.

## Demo vault

**The documentation is a demo vault.** Every feature has a note that explains what it does and why you would want it, with a button you can press to watch it happen.

**[Start reading here](<./demo-vault/00 Start.md>)** — it is plain markdown, so it works on `GitHub` with nothing installed.

A copy of the vault ships with every release. You can access it via any of the following:

1. Running the `Readable Values: Open demo vault` command.
2. Downloading `readable-values-demo-vault.zip` from the [Releases](https://github.com/mnaoumov/obsidian-readable-values/releases). It unzips into a single `readable-values-demo-vault-<version>` folder.
3. Browsing its source in [`demo-vault/`](./demo-vault/README.md) in this repository.

## See also

[My other Obsidian resources](https://mnaoumov.dev/obsidian/)

| Plugin | Features | How `Readable Values` differs |
| --- | --- | --- |
| [Dynamic Text Concealer](https://community.obsidian.md/plugins/dynamic-text-concealer) | Hides the capture groups of your own regular expressions in Live Preview and Reading view | Different goal: shows numbers in another form instead of hiding text; keeps a raw copy form |
| [Human Readable Dates](https://community.obsidian.md/plugins/human-readable-dates) | Shows dates in a set format as relative labels in Live Preview | Same idea for numbers: the note keeps the raw value, the reader sees a readable one |
| [Secret Mask](https://community.obsidian.md/plugins/secret-mask) | Masks the middle of values in prefixed code spans; copying yields the full value | Same render-versus-copy split, for masking; works only on opt-in code spans |

Last searched for similar plugins on 2026-12-07.

## Installation

The plugin is not available in [the official Community Plugins repository](https://community.obsidian.md) yet.

### Beta versions

To install the latest beta release of this plugin (regardless if it is available in [the official Community Plugins repository](https://community.obsidian.md) or not), follow these steps:

1. Ensure you have the [BRAT plugin](https://community.obsidian.md/plugins/obsidian42-brat) installed and enabled.
2. Click [Install via BRAT](https://intradeus.github.io/http-protocol-redirector?r=obsidian://brat?plugin=https://github.com/mnaoumov/obsidian-readable-values).
3. An Obsidian pop-up window should appear. In the window, click the `Add plugin` button once and wait a few seconds for the plugin to install.

## Development checks

Run `npm run check` to run release checks and reproduce the Community directory scanner's findings locally with `check-plugin --scanner`. See [CONTRIBUTING](./CONTRIBUTING.md) for setup. The scanner needs network access and installs its linters on each run, which can take a few minutes.

## Debugging

By default, debug messages for this plugin (id: `readable-values`) are hidden.

If you need to enable them refer to the [documentation](https://mnaoumov.dev/obsidian-lib/guides/debugging/).

## Contributing

Contributions are welcome — see [CONTRIBUTING](./CONTRIBUTING.md) to get set up.

## Support

<!-- markdownlint-disable MD033 -->

<a href="https://www.buymeacoffee.com/mnaoumov" target="_blank">Support this plugin</a>

<!-- markdownlint-enable MD033 -->

### Filing an issue (for AI agents and humans)

Open issues through the [issue forms](https://github.com/mnaoumov/obsidian-readable-values/issues/new/choose), not as blank issues.

To report a bug from inside Obsidian, run the `Readable Values: Report a bug` command. It opens the bug form with the plugin version, the Obsidian version and your operating system already filled in.

Filing from the CLI or the API (`gh issue create --body`, or an AI agent filing for you) skips the form, and `gh issue create --template` cannot load an issue form. In that case, open the matching form in [`.github/ISSUE_TEMPLATE/`](https://github.com/mnaoumov/obsidian-readable-values/tree/HEAD/.github/ISSUE_TEMPLATE), copy every field as a `### <label>` heading in the form's order, and fill in each one. Always state the plugin version, the Obsidian version and your operating system.

## License

© [Michael Naumov](https://github.com/mnaoumov/)
