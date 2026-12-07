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

import type { PluginSettings } from './plugin-settings.ts';

import {
  createAmountsExtension,
  refreshAmountsEffect
} from './live-preview/amounts-extension.ts';
import { PluginSettingsComponent } from './plugin-settings-component.ts';
import { PluginSettingsTab } from './plugin-settings-tab.ts';
import { decorateAmounts } from './reading-view/decorate-amounts.ts';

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
        plugin: this,
        pluginSettingsTab: new PluginSettingsTab({
          plugin: this,
          pluginSettingsComponent
        })
      })
    );

    function getSettings(): PluginSettings {
      return pluginSettingsComponent.settings;
    }

    const copyRaw = this.copyRawSafely.bind(this);

    new PluginMarkdownPostProcessorRegistrar(this).registerMarkdownPostProcessor({
      postProcessor: (el) => {
        const settings = getSettings();
        if (settings.shouldRenderInReadingView) {
          decorateAmounts(el, settings, copyRaw);
        }
      }
    });

    new PluginEditorExtensionRegistrar(this).registerEditorExtension(createAmountsExtension({ copyRaw, getSettings }));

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
    dispatchToAllMarkdownEditorViews(this.app, { effects: refreshAmountsEffect.of(null) });
  }
}
