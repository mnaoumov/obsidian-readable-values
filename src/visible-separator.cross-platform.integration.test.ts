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

// Isolation: `npx vitest run --project integration-tests:desktop src/visible-separator.cross-platform.integration.test.ts`.

/**
 * The part of the plugin the test reaches: its settings component is protected, so the test reads it by shape.
 */
interface PluginWithSettings {
  readonly pluginSettingsComponent: SettingsHolder;
}

interface SeparatorState {
  readonly decimalMark: string;
  readonly groupMarks: readonly string[];
  readonly selectionText: string;
}

interface SettingsHolder {
  readonly settings: object;
}

const NOTE_PATH = 'rv/Separators.md';
const NOTE_CONTENT = 'The flat cost 5539000.50 MXN.\n';
const POLL_TIMEOUT_IN_MILLISECONDS = 60_000;

describe('a visible digit group separator', () => {
  it('draws the marks between the groups while a selection keeps the raw digits', async () => {
    const vaultPath = getTemporaryVault().path;

    await evalInObsidian({
      async callback({ app, content, notePath }): Promise<void> {
        const plugin = app.plugins.getPlugin('readable-values') as null | PluginWithSettings;
        if (!plugin) {
          throw new Error('The plugin is not loaded.');
        }
        Object.assign(plugin.pluginSettingsComponent.settings, { groupSeparator: 'dot' });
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
      poll({ app }): SeparatorState {
        const paragraphEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector(':scope .markdown-reading-view p');
        if (!paragraphEl) {
          return { decimalMark: '', groupMarks: [], selectionText: '' };
        }
        const selection = activeWindow.getSelection();
        selection?.selectAllChildren(paragraphEl);
        const selectionText = selection?.toString() ?? '';
        selection?.removeAllRanges();
        const decimalEl = paragraphEl.querySelector('.readable-values-decimal');
        return {
          decimalMark: decimalEl ? activeWindow.getComputedStyle(decimalEl, '::before').content : '',
          groupMarks: [...paragraphEl.querySelectorAll('.readable-values-group')].map((el) => activeWindow.getComputedStyle(el, '::before').content),
          selectionText
        };
      },
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: 'Reading view separators',
      until: (separatorState) => separatorState.groupMarks.length > 0,
      vaultPath
    });

    expect(state.groupMarks).toEqual(['"."', '"."']);
    expect(state.decimalMark).toBe('","');
    expect(state.selectionText).toBe('The flat cost 5539000.50 MXN.');
  });
});
