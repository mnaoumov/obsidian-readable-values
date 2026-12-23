import {
  evalInObsidian,
  pollInObsidian
} from 'obsidian-integration-testing';
import { getTemporaryVault } from 'obsidian-integration-testing/vitest-global-setup-plugin';
import {
  afterEach,
  describe,
  expect,
  it
} from 'vitest';

// Isolation: `npx vitest run --project integration-tests:desktop src/relative-dates.cross-platform.integration.test.ts`.

/**
 * The part of the plugin the test reaches: its settings component is protected, so the test reads it by shape.
 */
interface PluginWithSettings {
  readonly pluginSettingsComponent: SettingsHolder;
}

interface RelativeDateState {
  readonly display: string;
  readonly printDisplay: string;
  readonly printRules: readonly string[];
  readonly selectionText: string;
}

interface SettingsHolder {
  readonly settings: object;
}

const NOTE_PATH = 'rv/Relative.md';
const POLL_TIMEOUT_IN_MILLISECONDS = 60_000;

describe('relative dates', () => {
  // The suites share one Obsidian, so a setting left on would change how the next suite's dates read.
  afterEach(async () => {
    await evalInObsidian({
      callback({ app }): void {
        const plugin = app.plugins.getPlugin('readable-values') as null | PluginWithSettings;
        if (plugin) {
          Object.assign(plugin.pluginSettingsComponent.settings, { locale: undefined, relativeDateForm: 'off' });
        }
      },
      vaultPath: getTemporaryVault().path
    });
  });

  it('shows the distance after the date in Reading view, and keeps it out of a copy and a print', async () => {
    const vaultPath = getTemporaryVault().path;

    const isoDate = await evalInObsidian({
      async callback({ app, notePath }): Promise<string> {
        const plugin = app.plugins.getPlugin('readable-values') as null | PluginWithSettings;
        if (!plugin) {
          throw new Error('The plugin is not loaded.');
        }
        Object.assign(plugin.pluginSettingsComponent.settings, { locale: 'en-US', relativeDateForm: 'after-date', shouldShowDates: false });
        if (!app.vault.getFolderByPath('rv')) {
          await app.vault.createFolder('rv');
        }
        const twoDaysAgo = window.moment().subtract(2, 'days').format('YYYY-MM-DD');
        const file = app.vault.getFileByPath(notePath) ?? await app.vault.create(notePath, `Ran ${twoDaysAgo}.\n`);
        await app.workspace.getLeaf(false).openFile(file, { active: true, state: { mode: 'preview' } });
        return twoDaysAgo;
      },
      input: { notePath: NOTE_PATH },
      vaultPath
    });

    const state = await pollInObsidian({
      poll({ app }): RelativeDateState {
        const paragraphEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector(':scope .markdown-reading-view p');
        const valueEl = paragraphEl?.querySelector<HTMLElement>('.readable-values-replaced');
        if (!paragraphEl || !valueEl) {
          return { display: '', printDisplay: '', printRules: [], selectionText: '' };
        }
        const selection = activeWindow.getSelection();
        selection?.selectAllChildren(paragraphEl);
        const selectionText = selection?.toString() ?? '';
        selection?.removeAllRanges();
        // The rules for print are read rather than applied, since a page cannot switch its own media.
        const printRules = [...activeDocument.styleSheets]
          .flatMap((sheet) => [...sheet.cssRules])
          .filter((rule) => rule instanceof CSSMediaRule && rule.conditionText === 'print')
          .map((rule) => rule.cssText)
          .filter((cssText) => cssText.includes('data-print-display'));
        return {
          display: activeWindow.getComputedStyle(valueEl, '::before').content,
          printDisplay: valueEl.dataset['printDisplay'] ?? '',
          printRules,
          selectionText
        };
      },
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: 'Relative date in Reading view',
      until: (relativeDateState) => relativeDateState.display !== '',
      vaultPath
    });

    expect(state.display).toBe(`"${isoDate} (2 days ago)"`);
    expect(state.printDisplay).toBe(isoDate);
    expect(state.printRules).toHaveLength(1);
    expect(state.selectionText).toBe(`Ran ${isoDate}.`);
  });
});
