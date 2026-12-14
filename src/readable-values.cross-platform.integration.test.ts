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

// Isolation: `npx vitest run --project integration-tests:desktop src/readable-values.cross-platform.integration.test.ts`, or `integration-tests:android` for a phone.
//
// Each step is its own short closure, and every wait runs in Node through `pollInObsidian`.

interface AmountsState {
  readonly copyButtonLabels: readonly string[];
  readonly groupTexts: readonly string[];
  readonly text: string;
}

interface DateState {
  readonly display: string;
  readonly selectionText: string;
  readonly sourceWidth: number;
}

/**
 * The part of the plugin the date test reaches: its settings component is protected, so the test reads it by shape.
 */
interface PluginWithDateSettings {
  readonly pluginSettingsComponent: SettingsHolder;
}

interface SettingsHolder {
  readonly settings: ShowDatesSettings;
}

interface ShowDatesSettings {
  readonly shouldShowDates: boolean;
}

const NOTE_PATH = 'rv/Amounts.md';
const DATE_NOTE_PATH = 'rv/Dates.md';
const DATE_NOTE_CONTENT = 'Due 2026-12-05.\n';
const NOTE_CONTENT = 'Paid 1234567 MXN on 2026-12-05.\n\nTotal 1,234.56 in `9876543 USD`.\n';
const POLL_TIMEOUT_IN_MILLISECONDS = 60_000;

describe('readable values', () => {
  it('groups raw amounts and adds copy buttons in Reading view and Live Preview, and the button copies the raw form', async () => {
    const vaultPath = getTemporaryVault().path;

    async function openNote(mode: string): Promise<void> {
      await evalInObsidian({
        async callback({ app, content, mode: modeName, notePath }): Promise<void> {
          let file = app.vault.getFileByPath(notePath);
          if (file) {
            await app.vault.modify(file, content);
          } else {
            if (!app.vault.getFolderByPath('rv')) {
              await app.vault.createFolder('rv');
            }
            file = await app.vault.create(notePath, content);
          }
          const leaf = app.workspace.getLeaf(false);
          await leaf.openFile(file, { active: true, state: modeName === 'preview' ? { mode: 'preview' } : { mode: 'source', source: false } });
        },
        input: { content: NOTE_CONTENT, mode, notePath: NOTE_PATH },
        vaultPath
      });
    }

    async function waitForAmounts(step: string, containerSelector: string): Promise<AmountsState> {
      return pollInObsidian({
        input: { containerSelector },
        poll({ app, containerSelector: selector }): AmountsState {
          const containerEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector(selector);
          return {
            copyButtonLabels: [...(containerEl?.querySelectorAll('.readable-values-copy-button') ?? [])].map((el) => el.getAttribute('aria-label') ?? ''),
            groupTexts: [...(containerEl?.querySelectorAll('.readable-values-group') ?? [])].map((el) => el.textContent),
            text: containerEl?.textContent ?? ''
          };
        },
        timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
        timeoutMessage: step,
        until: (state) => state.groupTexts.length > 0 && state.copyButtonLabels.length > 0,
        vaultPath
      });
    }

    // Reading view: the raw amount is grouped, the code span is not, and the text is unchanged.
    await openNote('preview');
    const reading = await waitForAmounts('Reading view', '.markdown-reading-view');
    expect(reading.groupTexts).toEqual(['234', '567']);
    expect(reading.copyButtonLabels).toEqual(['Copy 1234.56']);
    expect(reading.text).toContain('Paid 1234567 MXN on 2026-12-05.');

    // The copy button copies the raw form and says so.
    await evalInObsidian({
      async callback({ app, lib: { clickElement } }): Promise<void> {
        const buttonEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector<HTMLElement>(':scope .markdown-reading-view .readable-values-copy-button');
        if (!buttonEl) {
          throw new Error('No copy button.');
        }
        buttonEl.scrollIntoView({ block: 'center' });
        await clickElement({ element: buttonEl });
      },
      vaultPath
    });
    const noticeText = await pollInObsidian({
      poll(): string {
        return [...activeDocument.querySelectorAll('.notice')].map((el) => el.textContent).join('\n');
      },
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: 'Copied notice',
      until: (text) => text.includes('Copied 1234.56'),
      vaultPath
    });
    expect(noticeText).toContain('Copied 1234.56');

    // Live Preview: the same, through editor decorations, with the document left as written.
    await openNote('live-preview');
    const livePreview = await waitForAmounts('Live Preview', '.markdown-source-view');
    expect(livePreview.groupTexts).toEqual(['234', '567']);
    expect(livePreview.copyButtonLabels).toEqual(['Copy 1234.56']);
    const noteText = await evalInObsidian({
      async callback({ app, notePath }): Promise<string> {
        const file = app.vault.getFileByPath(notePath);
        return file ? await app.vault.read(file) : '';
      },
      input: { notePath: NOTE_PATH },
      vaultPath
    });
    expect(noteText).toBe(NOTE_CONTENT);
  });

  it('shows a date in the reader\'s form in Reading view while a selection keeps the ISO text', async () => {
    const vaultPath = getTemporaryVault().path;

    await evalInObsidian({
      async callback({ app, content, notePath }): Promise<void> {
        const plugin = app.plugins.getPlugin('readable-values') as null | PluginWithDateSettings;
        if (!plugin) {
          throw new Error('The plugin is not loaded.');
        }
        Object.assign(plugin.pluginSettingsComponent.settings, { shouldShowDates: true });
        if (!app.vault.getFolderByPath('rv')) {
          await app.vault.createFolder('rv');
        }
        const file = app.vault.getFileByPath(notePath) ?? await app.vault.create(notePath, content);
        await app.workspace.getLeaf(false).openFile(file, { active: true, state: { mode: 'preview' } });
      },
      input: { content: DATE_NOTE_CONTENT, notePath: DATE_NOTE_PATH },
      vaultPath
    });

    const state = await pollInObsidian({
      poll({ app }): DateState {
        const paragraphEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector(':scope .markdown-reading-view p');
        const valueEl = paragraphEl?.querySelector('.readable-values-replaced');
        if (!paragraphEl || !valueEl) {
          return { display: '', selectionText: '', sourceWidth: -1 };
        }
        const selection = activeWindow.getSelection();
        selection?.selectAllChildren(paragraphEl);
        const selectionText = selection?.toString() ?? '';
        selection?.removeAllRanges();
        return {
          display: activeWindow.getComputedStyle(valueEl, '::before').content,
          selectionText,
          sourceWidth: valueEl.querySelector('.readable-values-source')?.getBoundingClientRect().width ?? -1
        };
      },
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: 'Reading view date',
      until: (dateState) => dateState.display !== '',
      vaultPath
    });

    const expectedDisplay = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 5));
    expect(state.display).toBe(JSON.stringify(expectedDisplay));
    expect(state.sourceWidth).toBe(0);
    expect(state.selectionText).toBe('Due 2026-12-05.');
  });
});
