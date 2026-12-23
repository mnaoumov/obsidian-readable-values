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

// Isolation: `npx vitest run --project integration-tests:desktop src/note-number-locale.cross-platform.integration.test.ts`.

const NOTE_PATH = 'rv/German.md';
const NOTE_CONTENT = '---\nreadableValues:\n  numberLocale: de\n---\n\nThe rent is 1.250 a month.\n';
const POLL_TIMEOUT_IN_MILLISECONDS = 60_000;

describe('a note\'s readableValues.numberLocale property', () => {
  it('reads a single-separator number the way the note\'s language does, and redraws when the property changes', async () => {
    const vaultPath = getTemporaryVault().path;

    await evalInObsidian({
      async callback({ app, content, notePath }): Promise<void> {
        if (!app.vault.getFolderByPath('rv')) {
          await app.vault.createFolder('rv');
        }
        const file = app.vault.getFileByPath(notePath) ?? await app.vault.create(notePath, content);
        await app.workspace.getLeaf(false).openFile(file, { active: true, state: { mode: 'source', source: false } });
      },
      input: { content: NOTE_CONTENT, notePath: NOTE_PATH },
      vaultPath
    });

    function waitForLabels(step: string, isDone: (labels: readonly string[]) => boolean): Promise<readonly string[]> {
      return pollInObsidian({
        poll({ app }): readonly string[] {
          const containerEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector(':scope .markdown-source-view');
          return [...(containerEl?.querySelectorAll('.readable-values-copy-button') ?? [])].map((el) => el.getAttribute('aria-label') ?? '');
        },
        timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
        timeoutMessage: step,
        until: isDone,
        vaultPath
      });
    }

    expect(await waitForLabels('German note', (labels) => labels.length > 0)).toEqual(['Copy 1250']);

    await evalInObsidian({
      async callback({ app, notePath }): Promise<void> {
        const file = app.vault.getFileByPath(notePath);
        if (!file) {
          throw new Error('No note.');
        }
        await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
          frontmatter['readableValues'] = { numberLocale: 'fr' };
        });
      },
      input: { notePath: NOTE_PATH },
      vaultPath
    });

    expect(await waitForLabels('French note', (labels) => labels.length === 0)).toEqual([]);
  });
});
