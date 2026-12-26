import type { StateField } from '@codemirror/state';
import type { MarkdownFileInfo } from 'obsidian';

import { dispatchToAllMarkdownEditorViews } from '@mnaoumov/obsidian-lib/codemirror/markdown-editor-views';
import { OpenBugReportCommandHandler } from '@mnaoumov/obsidian-lib/command-handlers/open-bug-report-command-handler';
import { OpenDemoVaultCommandHandler } from '@mnaoumov/obsidian-lib/command-handlers/open-demo-vault-command-handler';
import { PluginSettingsTabComponent } from '@mnaoumov/obsidian-lib/components/plugin-settings-tab-component';
import { PluginDataHandler } from '@mnaoumov/obsidian-lib/data-handler';
import { PluginEditorExtensionRegistrar } from '@mnaoumov/obsidian-lib/editor-extension-registrar';
import { PluginMarkdownPostProcessorRegistrar } from '@mnaoumov/obsidian-lib/markdown-post-processor-registrar';
import { rerenderPreviews } from '@mnaoumov/obsidian-lib/markdown-view';
import { PluginBase } from '@mnaoumov/obsidian-lib/plugin/plugin';
import { PluginEventSourceImpl } from '@mnaoumov/obsidian-lib/plugin/plugin-event-source';
import { invokeAsyncSafely } from '@mnaoumov/typescript-lib/async';
import { castTo } from '@mnaoumov/typescript-lib/object-utils';
import { editorInfoField } from 'obsidian';

import type { ValuesExtensionSettings } from './live-preview/values-extension.ts';
import type { NoteContext } from './notes/note-context.ts';

import {
  createValuesExtension,
  refreshValuesEffect
} from './live-preview/values-extension.ts';
import { getNoteContext } from './notes/note-context.ts';
import {
  getNoteSettings,
  getNoteSettingsSignature
} from './notes/note-settings.ts';
import { PluginSettingsComponent } from './plugin-settings-component.ts';
import { PluginSettingsTab } from './plugin-settings-tab.ts';
import {
  getToday,
  RelativeDateForm
} from './presets/relative-date.ts';
import { decorateValues } from './reading-view/decorate-values.ts';

// Obsidian's typings name `@codemirror/state` through another resolution mode than this package does, so the field is
// cast to this package's own `StateField`.
const EDITOR_INFO_FIELD = castTo<StateField<MarkdownFileInfo>>(editorInfoField);

/**
 * How often the current day is checked. A timer set for midnight would run late after the device sleeps, since timers
 * stop then.
 */
const DAY_CHECK_INTERVAL_IN_MILLISECONDS = 60_000;

export class Plugin extends PluginBase {
  protected override async onloadImpl(): Promise<void> {
    const pluginSettingsComponent = this.addChild(
      new PluginSettingsComponent({
        dataHandler: new PluginDataHandler(this),
        pluginEventSource: new PluginEventSourceImpl(this)
      })
    );
    this.pluginSettingsComponent = pluginSettingsComponent;

    this.addChild(
      new PluginSettingsTabComponent({
        gitHubRepo: 'mnaoumov/obsidian-readable-values',
        plugin: this,
        pluginSettingsTab: new PluginSettingsTab({
          plugin: this,
          pluginName: this.manifest.name,
          pluginSettingsComponent
        })
      })
    );

    // The signature of each note's settings when its values were last drawn, so a change to its properties or tags
    // redraws the open views only when it changes how they read.
    const noteSignatures = new Map<string, string>();
    const getSettings = (path: null | string): ValuesExtensionSettings => {
      const settings = pluginSettingsComponent.settings;
      let note: NoteContext | null = null;
      if (path !== null) {
        note = getNoteContext(this.app, path);
        noteSignatures.set(path, getNoteSettingsSignature(settings, note, this.manifest.name));
      }
      return getNoteSettings(settings, note, this.manifest.name);
    };

    this.registerEvent(this.app.metadataCache.on('changed', (file) => {
      const signature = noteSignatures.get(file.path);
      if (signature === undefined) {
        return;
      }
      const newSignature = getNoteSettingsSignature(pluginSettingsComponent.settings, getNoteContext(this.app, file.path), this.manifest.name);
      if (newSignature === signature) {
        return;
      }

      noteSignatures.set(file.path, newSignature);
      this.refreshViews();
    }));

    // A relative date such as `2 days ago` is out of date once the day changes, so the open views are drawn again.
    let drawnDay = getToday().getTime();
    this.registerInterval(window.setInterval(() => {
      const day = getToday().getTime();
      if (day === drawnDay) {
        return;
      }
      drawnDay = day;
      if (pluginSettingsComponent.settings.relativeDateForm !== RelativeDateForm.Off) {
        this.refreshViews();
      }
    }, DAY_CHECK_INTERVAL_IN_MILLISECONDS));

    const copyRaw = this.copyRawSafely.bind(this);

    new PluginMarkdownPostProcessorRegistrar(this).registerMarkdownPostProcessor({
      postProcessor: (el, context) => {
        if (pluginSettingsComponent.settings.shouldRenderInReadingView) {
          decorateValues(el, getSettings(context.sourcePath), copyRaw);
        }
      }
    });

    new PluginEditorExtensionRegistrar(this).registerEditorExtension(createValuesExtension({
      copyRaw,
      getSettings: (state) => getSettings(state.field(EDITOR_INFO_FIELD, false)?.file?.path ?? null)
    }));

    for (const eventName of ['loadSettings', 'saveSettings'] as const) {
      const eventRef = pluginSettingsComponent.on(eventName, () => {
        this.refreshViews();
      });
      this.register(() => {
        pluginSettingsComponent.offref(eventRef);
      });
    }
    this.register(() => {
      this.refreshViews();
    });

    await this.commandHandlerComponent.registerCommandHandlers(() => [
      // `OpenBugReportCommandHandler` opens the bug form in `.github/ISSUE_TEMPLATE/` with the plugin version, the
      // Obsidian version and the operating system already filled in, which is why it is registered only with the forms.
      new OpenBugReportCommandHandler({
        app: this.app,
        gitHubRepo: 'mnaoumov/obsidian-readable-values',
        pluginId: this.manifest.id
      }),
      new OpenDemoVaultCommandHandler({
        app: this.app,
        pluginId: this.manifest.id,
        pluginNoticeComponent: this.pluginNoticeComponent,
        pluginVersion: this.manifest.version
      })
    ]);
  }

  private async copyRaw(raw: string): Promise<void> {
    // eslint-disable-next-line n/no-unsupported-features/node-builtins -- The clipboard API is stable in Electron and on mobile; the rule incorrectly flags it as a Node builtin.
    await navigator.clipboard.writeText(raw);
    this.pluginNoticeComponent.showNotice(`Copied ${raw}`);
  }

  private copyRawSafely(raw: string): void {
    invokeAsyncSafely(() => this.copyRaw(raw));
  }

  private refreshViews(): void {
    invokeAsyncSafely(() => rerenderPreviews({ app: this.app }));
    dispatchToAllMarkdownEditorViews(this.app, { effects: refreshValuesEffect.of(null) });
  }
}
