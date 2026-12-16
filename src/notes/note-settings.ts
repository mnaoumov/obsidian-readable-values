import type { ValuesExtensionSettings } from '../live-preview/values-extension.ts';
import type { NoteContext } from './note-context.ts';

import {
  isRuleInScope,
  RuleScope
} from '../custom-rules/custom-rule.ts';
import {
  getLocaleAmbiguousSeparator,
  NUMBER_LOCALE_PROPERTY
} from './number-locale.ts';

/**
 * The settings that apply to one note: the note's own `numberLocale` picks how a number with one separator is read,
 * and only the enabled custom rules whose scope takes the note run.
 *
 * @param settings - The plugin settings, which apply to every note.
 * @param note - The note, or `null` when the value is in no known note.
 * @returns The settings for the note.
 */
export function getNoteSettings(settings: ValuesExtensionSettings, note: NoteContext | null): ValuesExtensionSettings {
  return {
    ...settings,
    ambiguousSeparator: getLocaleAmbiguousSeparator(note?.frontmatter?.[NUMBER_LOCALE_PROPERTY]) ?? settings.ambiguousSeparator,
    customRules: settings.customRules.filter((rule) => rule.isEnabled && isRuleInScope(rule, note))
  };
}

/**
 * The part of a note's context that its settings depend on, so a change to anything else, such as a tag when no rule
 * is scoped by tag, does not redraw the open views.
 *
 * @param settings - The plugin settings, which apply to every note.
 * @param note - The note.
 * @returns A string that changes whenever the note's settings may change.
 */
export function getNoteSettingsSignature(settings: ValuesExtensionSettings, note: NoteContext): string {
  const scopes = new Set(settings.customRules.filter((rule) => rule.isEnabled).map((rule) => rule.scope));
  return JSON.stringify([
    note.frontmatter?.[NUMBER_LOCALE_PROPERTY] ?? null,
    scopes.has(RuleScope.Property) ? note.frontmatter ?? null : null,
    scopes.has(RuleScope.Tag) ? note.tags : null
  ]);
}
