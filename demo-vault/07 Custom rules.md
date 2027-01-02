# Custom rules

A custom rule makes a value of your own readable: an order number, a ticket id, a tax number. You give it a regular expression, the form a match is shown in and the form its copy button copies. The note keeps the text as written, as it does for every preset.

## Try it

Press the button to add a rule that shows `ORD12345` as `Order #12345` and copies the bare number:

```codescript-toolkit-button
---
caption: Add the order-number rule
---
await require('/demoSetup.ts').addOrderNumberRule(app);
```

Manual equivalent: open the settings tab, press **Add rule** under **Custom rules**, and fill in the page:

1. **Pattern**: `ORD(?<id>\d+)`
2. **Show as**: `Order #{id}`
3. **Copy as**: `{id}`

Then look at this line:

- Shipped ORD12345 on Monday, and ORD7 is still waiting.

Each order number now reads as `Order #12345`, with a copy button after it that copies `12345`. A selection copy still gives `ORD12345`, the text as written. In Live Preview, put the cursor on it to see and edit the text.

## The fields

1. **Pattern** is a JavaScript regular expression. A named group, `(?<id>...)`, is filled in with `{id}`; `{0}` is the whole match and `{1}` and on are the numbered groups.
2. **Show as** is what you see. Left empty, the text shows as written, and the rule only adds a copy button.
3. **Copy as** is what the copy button copies. Left empty, a copy gives the text as written, and no button is added.
4. **Whole words only**, on by default, keeps a match from touching a letter, a digit or an underscore on either side, so an order number glued to a longer word is left alone.
5. **Scope** limits the rule to the notes in a folder, the notes with a tag, or the notes with a property (`status` or `status=open`).
6. **Sample text** is a line to try the rule on. The **Preview** row under it lists what it matches, shows and copies, while you type.

A lookbehind, a group that starts with `(?<=` or `(?<!`, is refused, because iOS before 16.4 cannot run it. Whole words only covers the usual reason to want one.

Rules run before the presets, in the order of the list, so a rule wins over a preset that would read the same text.

```codescript-toolkit-button
---
caption: Reset the settings
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: delete the rule from the **Custom rules** list.
