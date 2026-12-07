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

const NOTE_PATH = 'rv/Amounts.md';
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
});
