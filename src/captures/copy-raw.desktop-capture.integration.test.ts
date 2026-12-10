/**
 * @file
 *
 * Records the README's hero film: a note of amounts in Reading view, its raw amounts shown in digit groups,
 * then the copy button of a number written with separators hovered and clicked, which copies the raw form.
 *
 * It writes PNG frames and a manifest into `demo-films/copy-raw/` through `startFilm()`, and
 * `npm run capture:films` then encodes them into `images/films/` with `encode-demo-films`. The frames are
 * ignored by git; the GIF, the MP4 and the poster are committed.
 *
 * **The film ends on the frame it began with**, so the GIF does not jump when it repeats: the last step moves
 * the pointer off the button, clears the notice and shoots again. `encode-demo-films --loop=fail` refuses the
 * film otherwise.
 *
 * Excluded from `npm run test:integration` by its file name, and routed by file to the
 * `capture-films:desktop` project in `scripts/vitest-config.ts`.
 */

import { startFilm } from '@mnaoumov/obsidian-dev-toolkit/demo-films/film-recorder';
import { join } from 'node:path';
import process from 'node:process';
import {
  applyObsidianTheme,
  captureObsidianScreenshot,
  evalInObsidian,
  pollInObsidian,
  readPngDimensions
} from 'obsidian-integration-testing';
import { getTemporaryVault } from 'obsidian-integration-testing/vitest-global-setup-plugin';
import {
  beforeAll,
  describe,
  expect,
  it
} from 'vitest';

/**
 * The README film shape: 1200x720 CSS pixels, shot at twice that and shown at width 600.
 */
const WIDTH_IN_PIXELS = 1200;
const HEIGHT_IN_PIXELS = 720;
/**
 * Twice the CSS pixels, so the film stays sharp on a high-density screen.
 */
const DEVICE_SCALE_FACTOR = 2;

const FILMS_DIRECTORY = join(process.cwd(), 'demo-films');
const FILM_NAME = 'copy-raw';

const NOTE_PATH = 'Moving budget.md';
const NOTE_TEXT = `# Moving budget

## Stored raw, read in groups

- Flat: 5539000 MXN
- Furniture: USD 18450.75
- Movers: 126500 MXN
- Deposit returned: -95000 UAH

## Pasted from the bank statement

Balance on 2026-12-01: 1,234,567.89

Card payment: 12.345,60
`;

const RAW_FORMATTED_NUMBER = '1234567.89';

const CONTAINER_SELECTOR = '.markdown-reading-view';
const GROUP_SELECTOR = '.readable-values-group';
const COPY_BUTTON_SELECTOR = `.readable-values-copy-button[data-raw="${RAW_FORMATTED_NUMBER}"]`;
const NOTICE_SELECTOR = '.notice';
const TOOLTIP_SELECTOR = '.tooltip';

/**
 * A render settle: a poll can say the state behind a frame has arrived, never that its pixels have.
 */
const SETTLE_DELAY_IN_MILLISECONDS = 900;

const WAIT_TIMEOUT_IN_MILLISECONDS = 60_000;

beforeAll(async () => {
  const vault = getTemporaryVault();
  vault.populate({ [NOTE_PATH]: NOTE_TEXT });
  await vault.syncToDevice();

  await applyObsidianTheme({ theme: 'dark', vaultPath: vaultPath() });

  await pollInObsidian({
    input: { notePath: NOTE_PATH },
    poll({ app, notePath }): boolean {
      return app.vault.getFileByPath(notePath) !== null;
    },
    start({ app }): void {
      // The note is the subject, so both sidebars give the frame to it.
      app.workspace.leftSplit.collapse();
      app.workspace.rightSplit.collapse();
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: 'the staged note never became readable',
    until: (isPresent: boolean): boolean => isPresent,
    vaultPath: vaultPath()
  });
});

describe('desktop demo film', () => {
  it('copy-raw - raw amounts in digit groups, and a formatted number copied raw', async () => {
    await openNote();
    await waitForSelector(COPY_BUTTON_SELECTOR, true);
    await waitForSelector(GROUP_SELECTOR, true);
    await settle();

    const film = await startFilm({ filmsFolder: FILMS_DIRECTORY, name: FILM_NAME, scale: DEVICE_SCALE_FACTOR, theme: 'dark' });

    await film.shot(await shoot(), { caption: 'Raw amounts read in digit groups; the note keeps the raw digits', hold: 2.5 });

    await hoverCopyButton();
    await waitForSelector(TOOLTIP_SELECTOR, true);
    await settle();
    await film.shot(await shoot(), { caption: 'A number written with separators gets a copy button', hold: 1.5 });

    const copiedTexts = await clickCopyButton();
    expect(copiedTexts).toStrictEqual([RAW_FORMATTED_NUMBER]);
    await waitForSelector(NOTICE_SELECTOR, true);
    await settle();
    await film.shot(await shoot(), { caption: `It copies the raw form, ${RAW_FORMATTED_NUMBER}`, hold: 2 });

    await resetPointerAndNotices();
    await waitForSelector(TOOLTIP_SELECTOR, false);
    await waitForSelector(NOTICE_SELECTOR, false);
    await settle();
    await film.shot(await shoot(), { caption: 'Raw amounts read in digit groups; the note keeps the raw digits', hold: 0.5 });

    const manifest = await film.finish();
    expect(manifest.frames).toHaveLength(4);
  });
});

/**
 * Clicks the copy button through an in-memory clipboard, so the owner's clipboard is left alone.
 *
 * @returns Every text the click wrote to the clipboard.
 */
async function clickCopyButton(): Promise<string[]> {
  return await evalInObsidian({
    async callback({ app, buttonSelector, containerSelector, lib: { clickElement, useInMemoryClipboard, waitUntil } }): Promise<string[]> {
      const buttonEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector<HTMLElement>(`${containerSelector} ${buttonSelector}`);
      if (!buttonEl) {
        throw new Error('No copy button.');
      }
      const clipboard = useInMemoryClipboard();
      try {
        await clickElement({ element: buttonEl });
        await waitUntil({ predicate: () => clipboard.writtenTexts.length > 0 });
        return [...clipboard.writtenTexts];
      } finally {
        clipboard.restore();
      }
    },
    input: { buttonSelector: COPY_BUTTON_SELECTOR, containerSelector: CONTAINER_SELECTOR },
    vaultPath: vaultPath()
  });
}

async function hoverCopyButton(): Promise<void> {
  await evalInObsidian({
    async callback({ app, buttonSelector, containerSelector, lib: { hoverElement } }): Promise<void> {
      const buttonEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector<HTMLElement>(`${containerSelector} ${buttonSelector}`);
      if (!buttonEl) {
        throw new Error('No copy button.');
      }
      await hoverElement({ element: buttonEl });
    },
    input: { buttonSelector: COPY_BUTTON_SELECTOR, containerSelector: CONTAINER_SELECTOR },
    vaultPath: vaultPath()
  });
}

async function openNote(): Promise<void> {
  await evalInObsidian({
    async callback({ app, notePath }): Promise<void> {
      const file = app.vault.getFileByPath(notePath);
      if (!file) {
        throw new Error(`No ${notePath}.`);
      }
      await app.workspace.getLeaf(false).openFile(file, { active: true, state: { mode: 'preview' } });
    },
    input: { notePath: NOTE_PATH },
    vaultPath: vaultPath()
  });
}

/**
 * Moves the pointer off the copy button, so its tooltip closes, and closes the copy notice, so the last frame
 * shows the state the first one did.
 */
async function resetPointerAndNotices(): Promise<void> {
  await evalInObsidian({
    async callback({ app, buttonSelector, containerSelector, lib: { unhoverElement }, noticeSelector }): Promise<void> {
      const buttonEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector<HTMLElement>(`${containerSelector} ${buttonSelector}`);
      if (!buttonEl) {
        throw new Error('No copy button.');
      }
      await unhoverElement({ element: buttonEl });
      for (const noticeEl of activeDocument.querySelectorAll<HTMLElement>(noticeSelector)) {
        noticeEl.remove();
      }
    },
    input: { buttonSelector: COPY_BUTTON_SELECTOR, containerSelector: CONTAINER_SELECTOR, noticeSelector: NOTICE_SELECTOR },
    vaultPath: vaultPath()
  });
}

async function settle(): Promise<void> {
  await evalInObsidian({
    async callback({ settleDelayInMilliseconds }): Promise<void> {
      await sleep(settleDelayInMilliseconds);
    },
    input: { settleDelayInMilliseconds: SETTLE_DELAY_IN_MILLISECONDS },
    vaultPath: vaultPath()
  });
}

async function shoot(): Promise<Uint8Array> {
  const bytes = await captureObsidianScreenshot({
    deviceScaleFactor: DEVICE_SCALE_FACTOR,
    heightInPixels: DEVICE_SCALE_FACTOR * HEIGHT_IN_PIXELS,
    vaultPath: vaultPath(),
    widthInPixels: DEVICE_SCALE_FACTOR * WIDTH_IN_PIXELS
  });

  expect(readPngDimensions(bytes)).toStrictEqual({
    heightInPixels: DEVICE_SCALE_FACTOR * HEIGHT_IN_PIXELS,
    widthInPixels: DEVICE_SCALE_FACTOR * WIDTH_IN_PIXELS
  });

  return bytes;
}

function vaultPath(): string {
  return getTemporaryVault().path;
}

/**
 * Waits until an element is in the document, or gone from it.
 *
 * @param selector - The element's selector.
 * @param shouldExist - Whether to wait for it to appear or to go.
 */
async function waitForSelector(selector: string, shouldExist: boolean): Promise<void> {
  await pollInObsidian({
    input: { selector },
    poll: ({ selector: elementSelector }): boolean => activeDocument.querySelector(elementSelector) !== null,
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: `${selector} ${shouldExist ? 'to appear' : 'to go'}`,
    until: (exists: boolean): boolean => exists === shouldExist,
    vaultPath: vaultPath()
  });
}
