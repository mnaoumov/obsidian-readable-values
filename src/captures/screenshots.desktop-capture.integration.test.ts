/**
 * @file
 *
 * Produces the desktop frames of the README feature tour and the community directory listing, driving a real
 * Obsidian and writing `images/screenshots/screenshot-desktop-N.png`:
 *
 * 1. Raw amounts in Reading view, shown in digit groups.
 * 2. Numbers written with separators in Live Preview, each with its copy button.
 * 3. A note of ids, versions, dates, code and links, where only the amount is grouped.
 *
 * Excluded from `npm run test:integration` by its file name, and routed by file to the
 * `capture-screenshots:desktop` project in `scripts/vitest-config.ts`. Capturing is an explicit operation
 * (`npm run capture:screenshots`, after `npm run build`).
 */

import {
  mkdirSync,
  writeFileSync
} from 'node:fs';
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
 * The listing frame shape: 1200x800 CSS pixels, shot at twice that so it stays sharp on a high-density screen.
 */
const WIDTH_IN_PIXELS = 1200;
const HEIGHT_IN_PIXELS = 800;
const DEVICE_SCALE_FACTOR = 2;

const IMAGES_DIRECTORY = join(process.cwd(), 'images', 'screenshots');

const RAW_AMOUNTS_NOTE_PATH = 'Moving budget.md';
const RAW_AMOUNTS_NOTE_TEXT = `Every amount is stored raw, so a calculator or a spreadsheet reads it as written.

| Item | Amount |
| --- | --- |
| Flat | 5539000 MXN |
| Furniture | USD 18450.75 |
| Movers | 126500 MXN |
| Deposit returned | -95000 UAH |
| Flights | EUR 2340.50 |

Total to transfer: 5791000 MXN.
`;

const FORMATTED_NUMBERS_NOTE_PATH = 'Bank statement.md';
const FORMATTED_NUMBERS_NOTE_TEXT = `Pasted from the bank's site, with its separators kept as written.

- Opening balance: 1,234,567.89
- Card payment: 12.345,60
- Transfer in: 98'765.40
- Rent: 45 000,00
- Closing balance: 1,180,987.69

The button after each number copies its raw form.

`;

const LEFT_ALONE_NOTE_PATH = 'Release notes.md';
const LEFT_ALONE_NOTE_TEXT = `Invoice 20261214 for build 1.15.1, paid 2026-12-14 at 09:30: 1250000 MXN.

- Order id: 4400123987
- Phone: +52 55 1234 5678
- Path: \`archive/2026/1234567.pdf\`
- Link: [ticket 1234567](https://example.com/tickets/1234567)
- Tag: #year2026

\`\`\`
total = 1250000
\`\`\`
`;

const READING_VIEW_SELECTOR = '.markdown-reading-view';
const LIVE_PREVIEW_SELECTOR = '.markdown-source-view.is-live-preview';
const GROUP_SELECTOR = '.readable-values-group';
const COPY_BUTTON_SELECTOR = '.readable-values-copy-button';

/**
 * A render settle: a poll can say the state behind a frame has arrived, never that its pixels have.
 */
const SETTLE_DELAY_IN_MILLISECONDS = 900;

const WAIT_TIMEOUT_IN_MILLISECONDS = 60_000;

interface DecorationCounts {
  readonly copyButtonCount: number;
  readonly groupCount: number;
}

beforeAll(async () => {
  const vault = getTemporaryVault();
  vault.populate({
    [FORMATTED_NUMBERS_NOTE_PATH]: FORMATTED_NUMBERS_NOTE_TEXT,
    [LEFT_ALONE_NOTE_PATH]: LEFT_ALONE_NOTE_TEXT,
    [RAW_AMOUNTS_NOTE_PATH]: RAW_AMOUNTS_NOTE_TEXT
  });
  await vault.syncToDevice();

  await applyObsidianTheme({ theme: 'dark', vaultPath: vaultPath() });

  await pollInObsidian({
    input: { notePaths: [FORMATTED_NUMBERS_NOTE_PATH, LEFT_ALONE_NOTE_PATH, RAW_AMOUNTS_NOTE_PATH] },
    poll({ app, notePaths }): boolean {
      return notePaths.every((notePath) => app.vault.getFileByPath(notePath) !== null);
    },
    start({ app }): void {
      // The note is the subject, so both sidebars give the frame to it.
      app.workspace.leftSplit.collapse();
      app.workspace.rightSplit.collapse();
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: 'the staged notes never became readable',
    until: (arePresent: boolean): boolean => arePresent,
    vaultPath: vaultPath()
  });
});

describe('desktop store screenshots', () => {
  it('1 - raw amounts in Reading view, shown in digit groups', async () => {
    await openNote(RAW_AMOUNTS_NOTE_PATH, 'preview');
    // Two groups each for `5539000` and `5791000`, one for each of the other four amounts.
    const counts = await waitForDecorations(READING_VIEW_SELECTOR, (state) => state.groupCount >= 8);
    expect(counts).toStrictEqual({ copyButtonCount: 0, groupCount: 8 });
    await shoot(1);
  });

  it('2 - numbers written with separators in Live Preview, each with a copy button', async () => {
    await openNote(FORMATTED_NUMBERS_NOTE_PATH, 'live-preview');
    // The cursor rests on the empty last line, so no decorated line is the one being edited.
    await evalInObsidian({
      callback({ app }): void {
        const editor = app.workspace.activeEditor?.editor;
        if (!editor) {
          throw new Error('No active editor.');
        }
        editor.setCursor(editor.lastLine(), 0);
      },
      vaultPath: vaultPath()
    });
    await waitForDecorations(LIVE_PREVIEW_SELECTOR, (state) => state.copyButtonCount >= 5);
    await shoot(2);
  });

  it('3 - ids, versions, dates, code and links left alone, only the amount grouped', async () => {
    await openNote(LEFT_ALONE_NOTE_PATH, 'preview');
    const counts = await waitForDecorations(READING_VIEW_SELECTOR, (state) => state.groupCount >= 2);
    // `1250000 MXN` is the one value in the note that reads as an amount: two groups, `250` and `000`.
    expect(counts).toStrictEqual({ copyButtonCount: 0, groupCount: 2 });
    await shoot(3);
  });
});

async function openNote(notePath: string, mode: 'live-preview' | 'preview'): Promise<void> {
  await evalInObsidian({
    async callback({ app, mode: modeName, notePath: path }): Promise<void> {
      const file = app.vault.getFileByPath(path);
      if (!file) {
        throw new Error(`No ${path}.`);
      }
      await app.workspace.getLeaf(false).openFile(file, {
        active: true,
        state: modeName === 'preview' ? { mode: 'preview' } : { mode: 'source', source: false }
      });
    },
    input: { mode, notePath },
    vaultPath: vaultPath()
  });
}

async function shoot(index: number): Promise<void> {
  await evalInObsidian({
    async callback({ settleDelayInMilliseconds }): Promise<void> {
      await sleep(settleDelayInMilliseconds);
    },
    input: { settleDelayInMilliseconds: SETTLE_DELAY_IN_MILLISECONDS },
    vaultPath: vaultPath()
  });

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

  mkdirSync(IMAGES_DIRECTORY, { recursive: true });
  writeFileSync(join(IMAGES_DIRECTORY, `screenshot-desktop-${String(index)}.png`), bytes);
}

function vaultPath(): string {
  return getTemporaryVault().path;
}

/**
 * Waits until the open note's view shows enough grouped digits and copy buttons.
 *
 * @param containerSelector - The view's container: Reading view or Live Preview.
 * @param isEnough - Whether the counts so far are what the frame needs.
 * @returns The counts the wait ended on.
 */
async function waitForDecorations(containerSelector: string, isEnough: (state: DecorationCounts) => boolean): Promise<DecorationCounts> {
  return await pollInObsidian({
    input: { containerSelector, copyButtonSelector: COPY_BUTTON_SELECTOR, groupSelector: GROUP_SELECTOR },
    poll({ app, containerSelector: selector, copyButtonSelector, groupSelector }): DecorationCounts {
      const containerEl = app.workspace.getMostRecentLeaf()?.view.containerEl.querySelector(selector);
      return {
        copyButtonCount: containerEl?.querySelectorAll(copyButtonSelector).length ?? 0,
        groupCount: containerEl?.querySelectorAll(groupSelector).length ?? 0
      };
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: `the decorations in ${containerSelector}`,
    until: isEnough,
    vaultPath: vaultPath()
  });
}
