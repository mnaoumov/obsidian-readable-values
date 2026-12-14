import type { App } from 'obsidian';

import { configureCommunityPlugin } from '@mnaoumov/obsidian-lib/community-plugins';
import { appendCodeBlock } from '@mnaoumov/obsidian-lib/html-element';
import { Notice } from 'obsidian';

// Shared code for every `code-button` in this vault, so each note's button stays a one-liner instead of a
// Block copy-pasted across notes.
//
// The plugin id has to match `manifest.json` exactly: commands are keyed by it, and so is `data.json`.
const PLUGIN_ID = 'readable-values';

const DEFAULT_LONG_NUMBER_MIN_DIGITS = 5;

/**
 * The settings a fresh install starts with, so exploring this vault can leave it as you found it.
 */
const DEFAULT_SETTINGS = {
  ambiguousSeparator: 'skip',
  dateStyle: 'medium',
  longNumberMinDigits: DEFAULT_LONG_NUMBER_MIN_DIGITS,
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
