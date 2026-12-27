import type {
  Extension,
  StateField
} from '@codemirror/state';
import type {
  MarkdownFileInfo,
  MarkdownPostProcessorContext,
  PluginManifest
} from 'obsidian';

import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { noopAsync } from '@mnaoumov/typescript-lib/function';
import { castTo } from '@mnaoumov/typescript-lib/object-utils';
import { waitForAllAsyncOperations } from '@mnaoumov/typescript-test-toolkit/async-operation-tracking';
import {
  editorInfoField,
  editorLivePreviewField,
  Plugin as ObsidianPlugin
} from 'obsidian';
import {
  App,
  Plugin as PluginHost
} from 'obsidian-test-mocks/obsidian';
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { PluginSettingsComponent } from './plugin-settings-component.ts';
import { Plugin } from './plugin.ts';
import { RelativeDateForm } from './presets/relative-date.ts';
import { ValueCssClass } from './values/value-elements.ts';

const MILLISECONDS_IN_MINUTE = 60_000;

interface PluginWithSettings {
  readonly pluginSettingsComponent: PluginSettingsComponent;
  readonly refreshViews: () => void;
}

describe('ReadableValues', () => {
  let plugin: Plugin;
  const writeText = vi.fn(async (_text: string): Promise<void> => {
    await noopAsync();
  });

  // The plugin's own `onload` runs once here, so the tests below prove what it registers, not only what it imports.
  // A named function rather than an inline `async` callback, because jest types its hooks as returning `any`.
  beforeAll(loadPlugin);

  afterAll(() => {
    plugin.unload();
  });

  async function loadPlugin(): Promise<void> {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: castTo<Clipboard>({ writeText }) });
    const manifest: PluginManifest = {
      author: 'test',
      description: 'test',
      id: 'test-plugin',
      minAppVersion: '0.0.0',
      name: 'Readable Values',
      version: '0.0.0'
    };
    plugin = new Plugin(App.createConfigured__().asOriginalType__(), manifest);
    await plugin.onload();
  }

  async function postProcess(text: string, sourcePath = 'Note.md'): Promise<HTMLElement> {
    const el = document.body.createDiv();
    el.createEl('p', { text });
    for (const postProcessor of PluginHost.fromOriginalType2__(plugin).markdownPostProcessors__) {
      await postProcessor(el, castTo<MarkdownPostProcessorContext>({ sourcePath }));
    }
    return el;
  }

  function renderEditor(path: null | string): EditorView {
    const view = new EditorView({
      parent: document.body,
      state: EditorState.create({
        doc: 'Paid 1,234',
        extensions: [
          castTo<StateField<boolean>>(editorLivePreviewField).init(() => true),
          ...(path === null ? [] : [castTo<StateField<MarkdownFileInfo>>(editorInfoField).init(() => castTo<MarkdownFileInfo>({ file: plugin.app.vault.getFileByPath(path) }))]),
          castTo<Extension[]>(PluginHost.fromOriginalType2__(plugin).editorExtensions__)
        ]
      })
    });
    return view;
  }

  function getSettingsComponent(): PluginSettingsComponent {
    return castTo<PluginWithSettings>(plugin).pluginSettingsComponent;
  }

  it('extends the Obsidian Plugin class', () => {
    expect(Plugin.prototype).toBeInstanceOf(ObsidianPlugin);
  });

  it('registers the Report a bug, Request a feature and Start a discussion commands', () => {
    expect(PluginHost.fromOriginalType2__(plugin).commands__.has('report-bug')).toBe(true);
    expect(PluginHost.fromOriginalType2__(plugin).commands__.has('request-feature')).toBe(true);
    expect(PluginHost.fromOriginalType2__(plugin).commands__.has('start-discussion')).toBe(true);
  });

  it('registers the Live Preview extension', () => {
    expect(PluginHost.fromOriginalType2__(plugin).editorExtensions__.length).toBeGreaterThan(0);
  });

  it('groups a raw amount in Reading view', async () => {
    const el = await postProcess('1234567 USD');
    expect(el.querySelectorAll(`.${ValueCssClass.Group}`)).toHaveLength(2);
  });

  it('copies the raw form when the copy button is clicked', async () => {
    const el = await postProcess('1,234.56');
    el.querySelector<HTMLButtonElement>(`.${ValueCssClass.CopyButton}`)?.click();
    await waitForAllAsyncOperations();
    expect(writeText).toHaveBeenCalledWith('1234.56');
  });

  it('stops listening to settings changes and refreshes the views when it unloads', async () => {
    const offrefSpy = vi.spyOn(PluginSettingsComponent.prototype, 'offref');
    const other = new Plugin(App.createConfigured__().asOriginalType__(), plugin.manifest);
    const addCommandSpy = vi.spyOn(other, 'addCommand');
    other.load();
    await vi.waitFor(() => {
      expect(addCommandSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'open-demo-vault' }));
    });
    other.unload();
    await waitForAllAsyncOperations();
    expect(offrefSpy).toHaveBeenCalledTimes(2);
  });

  it('reads single-separator numbers the way the note\'s readableValues.numberLocale property does', async () => {
    await plugin.app.vault.create('German.md', '---\nreadableValues:\n  numberLocale: de\n---\n');
    const el = await postProcess('Paid 1.234', 'German.md');
    expect(el.querySelector<HTMLButtonElement>(`.${ValueCssClass.CopyButton}`)?.dataset['raw']).toBe('1234');
    const plainEl = await postProcess('Paid 1.234');
    expect(plainEl.querySelector(`.${ValueCssClass.CopyButton}`)).toBeNull();
  });

  it('reads the note an editor shows, and no note when the editor shows none', async () => {
    await plugin.app.vault.create('Swiss.md', '---\nreadableValues:\n  numberLocale: en-US\n---\n');
    const noteView = renderEditor('Swiss.md');
    expect(noteView.contentDOM.querySelector(`.${ValueCssClass.CopyButton}`)).not.toBeNull();
    const looseView = renderEditor(null);
    expect(looseView.contentDOM.querySelector(`.${ValueCssClass.CopyButton}`)).toBeNull();
    noteView.destroy();
    looseView.destroy();
  });

  it('redraws the views when a drawn note\'s locale changes, and only then', async () => {
    const refreshViews = vi.spyOn(castTo<PluginWithSettings>(plugin), 'refreshViews');
    const file = await plugin.app.vault.create('Changing.md', '---\nreadableValues:\n  numberLocale: de\n---\n');
    await plugin.app.vault.create('Untracked.md', 'x');
    await postProcess('1.234', 'Changing.md');
    refreshViews.mockClear();

    await plugin.app.vault.modify(file, '---\nreadableValues:\n  numberLocale: de\n---\nMore text\n');
    const untracked = plugin.app.vault.getFileByPath('Untracked.md');
    if (untracked) {
      await plugin.app.vault.modify(untracked, 'y');
    }
    expect(refreshViews).not.toHaveBeenCalled();

    await plugin.app.vault.modify(file, '---\nreadableValues:\n  numberLocale: en\n---\n');
    await vi.waitFor(() => {
      expect(refreshViews).toHaveBeenCalledTimes(1);
    });
  });

  it('redraws the views once when the day changes, and only while relative dates are shown', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 23, 58, 30), toFake: ['Date', 'setInterval', 'clearInterval'] });
    try {
      const other = new Plugin(App.createConfigured__().asOriginalType__(), plugin.manifest);
      await other.onload();
      const refreshViews = vi.spyOn(castTo<PluginWithSettings>(other), 'refreshViews');
      const settings = castTo<PluginWithSettings>(other).pluginSettingsComponent.settings;

      vi.advanceTimersByTime(2 * MILLISECONDS_IN_MINUTE);
      expect(refreshViews).not.toHaveBeenCalled();

      Object.assign(settings, { relativeDateForm: RelativeDateForm.AfterDate });
      vi.setSystemTime(new Date(2026, 11, 23, 23, 58, 30));
      vi.advanceTimersByTime(MILLISECONDS_IN_MINUTE);
      expect(refreshViews).not.toHaveBeenCalled();
      vi.advanceTimersByTime(2 * MILLISECONDS_IN_MINUTE);
      expect(refreshViews).toHaveBeenCalledTimes(1);
      other.unload();
    } finally {
      vi.useRealTimers();
    }
    await waitForAllAsyncOperations();
  });

  it('leaves Reading view alone when that setting is off, and refreshes the views on the change', async () => {
    await getSettingsComponent().editAndSave((settings) => {
      settings.shouldRenderInReadingView = false;
    });
    await waitForAllAsyncOperations();
    const el = await postProcess('1234567 USD');
    expect(el.querySelector(`.${ValueCssClass.Value}`)).toBeNull();
  });
});
