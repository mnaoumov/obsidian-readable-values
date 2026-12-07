import type {
  MarkdownPostProcessorContext,
  PluginManifest
} from 'obsidian';

import { noopAsync } from '@mnaoumov/typescript-lib/function';
import { castTo } from '@mnaoumov/typescript-lib/object-utils';
import { waitForAllAsyncOperations } from '@mnaoumov/typescript-test-toolkit/async-operation-tracking';
import { Plugin as ObsidianPlugin } from 'obsidian';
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

import { AmountCssClass } from './amounts/amount-elements.ts';
import { PluginSettingsComponent } from './plugin-settings-component.ts';
import { Plugin } from './plugin.ts';

interface PluginWithSettings {
  readonly pluginSettingsComponent: PluginSettingsComponent;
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
      name: 'Test Plugin',
      version: '0.0.0'
    };
    plugin = new Plugin(App.createConfigured__().asOriginalType__(), manifest);
    await plugin.onload();
  }

  async function postProcess(text: string): Promise<HTMLElement> {
    const el = document.body.createDiv();
    el.createEl('p', { text });
    for (const postProcessor of PluginHost.fromOriginalType2__(plugin).markdownPostProcessors__) {
      await postProcessor(el, castTo<MarkdownPostProcessorContext>({}));
    }
    return el;
  }

  function getSettingsComponent(): PluginSettingsComponent {
    return castTo<PluginWithSettings>(plugin).pluginSettingsComponent;
  }

  it('extends the Obsidian Plugin class', () => {
    expect(Plugin.prototype).toBeInstanceOf(ObsidianPlugin);
  });

  it('registers the Report a bug command', () => {
    expect(PluginHost.fromOriginalType2__(plugin).commands__.has('report-bug')).toBe(true);
  });

  it('registers the Live Preview extension', () => {
    expect(PluginHost.fromOriginalType2__(plugin).editorExtensions__.length).toBeGreaterThan(0);
  });

  it('groups a raw amount in Reading view', async () => {
    const el = await postProcess('1234567 USD');
    expect(el.querySelectorAll(`.${AmountCssClass.Group}`)).toHaveLength(2);
  });

  it('copies the raw form when the copy button is clicked', async () => {
    const el = await postProcess('1,234.56');
    el.querySelector<HTMLButtonElement>(`.${AmountCssClass.CopyButton}`)?.click();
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

  it('leaves Reading view alone when that setting is off, and refreshes the views on the change', async () => {
    await getSettingsComponent().editAndSave((settings) => {
      settings.shouldRenderInReadingView = false;
    });
    await waitForAllAsyncOperations();
    const el = await postProcess('1234567 USD');
    expect(el.querySelector(`.${AmountCssClass.Number}`)).toBeNull();
  });
});
