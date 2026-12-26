import type { ValuesExtensionSettings } from '../live-preview/values-extension.ts';
import type { NoteContext } from './note-context.ts';

import {
  isNoteInScope,
  RuleScope
} from '../custom-rules/custom-rule.ts';
import { RelativeDateForm } from '../presets/relative-date.ts';
import {
  getLocaleAmbiguousSeparator,
  getNoteNumberLocale
} from './number-locale.ts';

/**
 * The settings that {@link getNoteSettings} resolves for a note.
 */
export interface GlobalSettings extends ValuesExtensionSettings {
  /**
   * Which notes show a date's distance from today.
   */
  readonly relativeDateScope: RuleScope;

  /**
   * The folder, the tag or the property that {@link relativeDateScope} names.
   */
  readonly relativeDateScopeValue: string;
}

/**
 * The settings that apply to one note: the note's own `readableValues.numberLocale` picks how a number with one separator is read,
 * only the enabled custom rules whose scope takes the note run, and dates show their distance from today only in the
 * notes that setting's scope takes.
 *
 * @param settings - The plugin settings, which apply to every note.
 * @param note - The note, or `null` when the value is in no known note.
 * @param pluginName - The plugin's name, which the note's own settings property is named after.
 * @returns The settings for the note.
 */
export function getNoteSettings(settings: GlobalSettings, note: NoteContext | null, pluginName: string): ValuesExtensionSettings {
  return {
    ...settings,
    ambiguousSeparator: getLocaleAmbiguousSeparator(getNoteNumberLocale(note?.frontmatter, pluginName)) ?? settings.ambiguousSeparator,
    customRules: settings.customRules.filter((rule) => rule.isEnabled && isNoteInScope(rule, note)),
    relativeDateForm: isNoteInScope({ scope: settings.relativeDateScope, scopeValue: settings.relativeDateScopeValue }, note)
      ? settings.relativeDateForm
      : RelativeDateForm.Off
  };
}

/**
 * The part of a note's context that its settings depend on, so a change to anything else, such as a tag when nothing
 * is scoped by tag, does not redraw the open views.
 *
 * @param settings - The plugin settings, which apply to every note.
 * @param note - The note.
 * @param pluginName - The plugin's name, which the note's own settings property is named after.
 * @returns A string that changes whenever the note's settings may change.
 */
export function getNoteSettingsSignature(settings: GlobalSettings, note: NoteContext, pluginName: string): string {
  const scopes = new Set(settings.customRules.filter((rule) => rule.isEnabled).map((rule) => rule.scope));
  if (settings.relativeDateForm !== RelativeDateForm.Off) {
    scopes.add(settings.relativeDateScope);
  }
  return JSON.stringify([
    getNoteNumberLocale(note.frontmatter, pluginName),
    scopes.has(RuleScope.Property) ? note.frontmatter ?? null : null,
    scopes.has(RuleScope.Tag) ? note.tags : null
  ]);
}
