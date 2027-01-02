import type { App } from 'obsidian';

import { configureCommunityPlugin } from '@mnaoumov/obsidian-lib/community-plugins';
import { appendCodeBlock } from '@mnaoumov/obsidian-lib/html-element';
import { Notice } from 'obsidian';

// Shared code for every `codescript-toolkit-button` in this vault, so each note's button stays a one-liner instead of a
// Block copy-pasted across notes.
//
// The plugin id has to match `manifest.json` exactly: commands are keyed by it, and so is `data.json`.
const PLUGIN_ID = 'readable-values';

const DEFAULT_LONG_NUMBER_MIN_DIGITS = 5;
const DEFAULT_RELATIVE_DATE_MAX_DAYS = 365;

/**
 * A limit no date in this vault reaches, so its relative dates show whatever the day it is opened on.
 */
const DEMO_RELATIVE_DATE_MAX_DAYS = 36_500;

/**
 * The settings a fresh install starts with, so exploring this vault can leave it as you found it.
 */
const DEFAULT_SETTINGS = {
  ambiguousSeparator: 'skip',
  customRules: [] as unknown[],
  dateStyle: 'medium',
  groupSeparator: 'gap',
  longNumberMinDigits: DEFAULT_LONG_NUMBER_MIN_DIGITS,
  relativeDateForm: 'off',
  relativeDateMaxDays: DEFAULT_RELATIVE_DATE_MAX_DAYS,
  relativeDateScope: 'all-notes',
  relativeDateScopeValue: '',
  shouldGroupBankDetails: true,
  shouldGroupCurrencyAmounts: true,
  shouldGroupLongNumbers: false,
  shouldGroupPhoneNumbers: true,
  shouldRenderInLivePreview: true,
  shouldRenderInReadingView: true,
  shouldShowCopyButton: true,
  shouldShowDates: false,
  shouldShowDurations: false,
  shouldShowSizes: false
};

/**
 * A custom rule that shows an order number such as `ORD12345` as `Order #12345` and copies the bare number.
 */
const ORDER_NUMBER_RULE = {
  copyAs: '{id}',
  isEnabled: true,
  name: 'Order numbers',
  pattern: String.raw`ORD(?<id>\d+)`,
  sampleText: 'Shipped ORD12345 today',
  scope: 'all-notes',
  scopeValue: '',
  shouldIgnoreCase: false,
  shouldMatchWholeWords: true,
  showAs: 'Order #{id}'
};

/**
 * Adds the order-number rule, replacing every other custom rule.
 *
 * Manual equivalent: under **Custom rules**, press **Add rule** and fill in its page with the fields above.
 */
export async function addOrderNumberRule(app: App): Promise<void> {
  await configureCommunityPlugin({ app, pluginId: PLUGIN_ID, settings: { customRules: [ORDER_NUMBER_RULE] } });
  new Notice('The order-number rule is added. It is live -- no reload needed.');
}

/**
 * Puts every setting back to the value a fresh install starts with.
 *
 * Manual equivalent: set each row of **Settings -> Community plugins -> `Readable Values`** back to its default.
 */
export async function resetSettings(app: App): Promise<void> {
  await configureCommunityPlugin({ app, pluginId: PLUGIN_ID, settings: DEFAULT_SETTINGS });
  new Notice(createFragment((f) => {
    appendCodeBlock(f, 'Readable Values');
    f.appendText(' settings are back to their defaults.');
  }));
}

/**
 * Sets one of the plugin's settings.
 *
 * `configureCommunityPlugin` routes through the plugin's own settings component while it is loaded, so the
 * change applies live, and the open notes render again with it -- no window reload.
 *
 * Manual equivalent: change the same row in **Settings -> Community plugins -> `Readable Values`**.
 */
export async function setSetting(app: App, key: keyof typeof DEFAULT_SETTINGS, value: boolean | number | string): Promise<void> {
  await configureCommunityPlugin({ app, pluginId: PLUGIN_ID, settings: { [key]: value } });
  new Notice(`${key} is now ${JSON.stringify(value)}. It is live -- no reload needed.`);
}

/**
 * Shows how far the dates of this vault are from today, however far that is.
 *
 * Manual equivalent: set **Relative dates** to the same form and **Relative date limit** to 36500 in
 * **Settings -> Community plugins -> `Readable Values`**.
 */
export async function showRelativeDates(app: App, relativeDateForm: string): Promise<void> {
  await configureCommunityPlugin({ app, pluginId: PLUGIN_ID, settings: { relativeDateForm, relativeDateMaxDays: DEMO_RELATIVE_DATE_MAX_DAYS } });
  new Notice(`Relative dates are now ${JSON.stringify(relativeDateForm)}. It is live -- no reload needed.`);
}
