import {
  evalInObsidian,
  pollInObsidian
} from 'obsidian-integration-testing';
import { getTemporaryVault } from 'obsidian-integration-testing/vitest-global-setup-plugin';
import {
  describe,
  expect,
  it
} from 'vitest';

// Isolation: `npx vitest run --project integration-tests:desktop src/custom-rules.cross-platform.integration.test.ts`.

interface CustomValueState {
  readonly copyButtonLabel: string;
  readonly display: string;
  readonly selectionText: string;
}

/**
 * The part of the plugin the test reaches: its settings component is protected, so the test reads it by shape.
 */
interface PluginWithSettings {
  readonly pluginSettingsComponent: SettingsHolder;
}

interface SettingsHolder {
  readonly settings: object;
}

const NOTE_PATH = 'rv/Custom rules.md';
const NOTE_CONTENT = 'Shipped ORD12345 today.\n';
const POLL_TIMEOUT_IN_MILLISECONDS = 60_000;

describe('custom rules', () => {
  it('shows a match in the rule\'s form with a button that copies the copy form, while a selection keeps the text', async () => {
    const vaultPath = getTemporaryVault().path;

    await evalInObsidian({
      async callback({ app, content, notePath }): Promise<void> {
        const plugin = app.plugins.getPlugin('readable-values') as null | PluginWithSettings;
        if (!plugin) {
          throw new Error('The plugin is not loaded.');
        }
        Object.assign(plugin.pluginSettingsComponent.settings, {
          customRules: [{
            copyAs: '{id}',
            isEnabled: true,
            name: 'Orders',
            pattern: String.raw`ORD(?<id>\d+)`,
            sampleText: '',
            scope: 'all-notes',
            scopeValue: '',
            shouldIgnoreCase: false,
            shouldMatchWholeWords: true,
            showAs: 'Order #{id}'
          }]
        });
        if (!app.vault.getFolderByPath('rv')) {
          await app.vault.createFolder('rv');
        }
        const file = app.vault.getFileByPath(notePath) ?? await app.vault.create(notePath, content);
        await app.workspace.getLeaf(false).openFile(file, { active: true, state: { mode: 'preview' } });
      },
      input: { content: NOTE_CONTENT, notePath: NOTE_PATH },
      vaultPath
    });

    const state = await pollInObsidian({
      poll({ app }): CustomValueState {
        const paragraphEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector(':scope .markdown-reading-view p');
        const valueEl = paragraphEl?.querySelector('.readable-values-custom');
        if (!paragraphEl || !valueEl) {
          return { copyButtonLabel: '', display: '', selectionText: '' };
        }
        const selection = activeWindow.getSelection();
        selection?.selectAllChildren(paragraphEl);
        const selectionText = selection?.toString() ?? '';
        selection?.removeAllRanges();
        return {
          copyButtonLabel: valueEl.querySelector('.readable-values-copy-button')?.getAttribute('aria-label') ?? '',
          display: activeWindow.getComputedStyle(valueEl, '::before').content,
          selectionText
        };
      },
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: 'Reading view custom value',
      until: (valueState) => valueState.display !== '',
      vaultPath
    });

    expect(state.display).toBe(JSON.stringify('Order #12345'));
    expect(state.copyButtonLabel).toBe('Copy 12345');
    expect(state.selectionText).toBe('Shipped ORD12345 today.');
  });
});
