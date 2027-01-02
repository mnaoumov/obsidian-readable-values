---
readableValues:
  numberLocale: de
---

# Note locale and separators

This note is written in German style, and its `readableValues` property says so. That property decides how a number with one separator and no decimal part is read in this note, and a setting can draw a visible separator between digit groups that no copy ever carries.

## A note's own number locale

`1.234` is one thousand two hundred and thirty-four in German, and one point two three four in English. Outside this note, the **Single separator** setting leaves such a number alone by default. Here, `numberLocale` inside the `readableValues` property reads the dot as a digit-group mark:

```yaml
---
readableValues:
  numberLocale: de
---
```

- The rent is 1.250 a month.

That number has a copy button that copies `1250`. Set `numberLocale` to any language tag, such as `en-US` or `fr`, and the group mark of that language decides: a comma for English, a dot for German, and neither for French, whose group mark is a space. A tag the platform does not know, or a `readableValues` property of another shape, falls back to the **Single separator** setting.

## A visible separator

A gap between digit groups is the default, because it is spacing and never text. If you would rather see the marks you are used to, pick one in **Digit group separator**:

```codescript-toolkit-button
---
caption: Show commas between digit groups
---
await require('/demoSetup.ts').setSetting(app, 'groupSeparator', 'comma');
```

Manual equivalent: set **Digit group separator** to **Comma** in the settings tab.

- The flat cost 5539000.50 MXN.

The amount now reads `5,539,000.50`, yet a copy still gives `5539000.50`: the marks are drawn by the theme, not written into the text. The dot and narrow space styles also draw a decimal comma, so `5.539.000,50` or `5 539 000,50`, and a copy still gives the decimal point.

The separator applies to raw amounts only. Phone numbers and bank account numbers keep their gaps.

```codescript-toolkit-button
---
caption: Reset the settings
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: set **Digit group separator** back to **Gap**.
