import {
  describe,
  expect,
  it
} from 'vitest';

import type { NoteContext } from './note-context.ts';

import { AmbiguousSeparator } from '../amounts/ambiguous-separator.ts';
import {
  createCustomRule,
  RuleScope
} from '../custom-rules/custom-rule.ts';
import { PluginSettings } from '../plugin-settings.ts';
import { RelativeDateForm } from '../presets/relative-date.ts';
import {
  getNoteSettings,
  getNoteSettingsSignature
} from './note-settings.ts';

const PLUGIN_NAME = 'Readable Values';
const NOTE: NoteContext = { frontmatter: { readableValues: { numberLocale: 'de' }, status: 'open' }, path: 'Work/Plan.md', tags: ['#billing'] };

function createSettings(): PluginSettings {
  return Object.assign(new PluginSettings(), {
    customRules: [
      createCustomRule({ name: 'all' }),
      createCustomRule({ isEnabled: false, name: 'off' }),
      createCustomRule({ name: 'folder', scope: RuleScope.Folder, scopeValue: 'Work' }),
      createCustomRule({ name: 'elsewhere', scope: RuleScope.Folder, scopeValue: 'Home' })
    ]
  });
}

describe('getNoteSettings', () => {
  it('reads single-separator numbers the way the note\'s locale does, and keeps the rules that apply', () => {
    const settings = getNoteSettings(createSettings(), NOTE, PLUGIN_NAME);
    expect(settings.ambiguousSeparator).toBe(AmbiguousSeparator.Dot);
    expect(settings.customRules.map((rule) => rule.name)).toEqual(['all', 'folder']);
  });

  it('falls back to the global setting outside a note, or for a locale nobody knows', () => {
    expect(getNoteSettings(createSettings(), null, PLUGIN_NAME).ambiguousSeparator).toBe(AmbiguousSeparator.Skip);
    expect(getNoteSettings(createSettings(), { ...NOTE, frontmatter: { readableValues: { numberLocale: 'xx' } } }, PLUGIN_NAME).ambiguousSeparator).toBe(AmbiguousSeparator.Skip);
  });
});

describe('getNoteSettings relative dates', () => {
  it('shows them only in the notes the scope takes', () => {
    const settings = Object.assign(createSettings(), { relativeDateForm: RelativeDateForm.AfterDate });
    expect(getNoteSettings(settings, null, PLUGIN_NAME).relativeDateForm).toBe(RelativeDateForm.AfterDate);
    Object.assign(settings, { relativeDateScope: RuleScope.Folder, relativeDateScopeValue: 'Work' });
    expect(getNoteSettings(settings, NOTE, PLUGIN_NAME).relativeDateForm).toBe(RelativeDateForm.AfterDate);
    expect(getNoteSettings(settings, { ...NOTE, path: 'Home/Plan.md' }, PLUGIN_NAME).relativeDateForm).toBe(RelativeDateForm.Off);
    expect(getNoteSettings(settings, null, PLUGIN_NAME).relativeDateForm).toBe(RelativeDateForm.Off);
  });
});

describe('getNoteSettingsSignature', () => {
  it('changes with the tags while relative dates are shown and scoped by tag', () => {
    const settings = Object.assign(createSettings(), { relativeDateScope: RuleScope.Tag, relativeDateScopeValue: 'billing' });
    const untagged = { ...NOTE, tags: [] };
    expect(getNoteSettingsSignature(settings, untagged, PLUGIN_NAME)).toBe(getNoteSettingsSignature(settings, NOTE, PLUGIN_NAME));
    settings.relativeDateForm = RelativeDateForm.AfterDate;
    expect(getNoteSettingsSignature(settings, untagged, PLUGIN_NAME)).not.toBe(getNoteSettingsSignature(settings, NOTE, PLUGIN_NAME));
  });

  it('changes with the note\'s locale only, while no rule is scoped by property or tag', () => {
    const settings = createSettings();
    const signature = getNoteSettingsSignature(settings, NOTE, PLUGIN_NAME);
    expect(getNoteSettingsSignature(settings, { ...NOTE, frontmatter: { readableValues: { numberLocale: 'de' } }, tags: [] }, PLUGIN_NAME)).toBe(signature);
    expect(getNoteSettingsSignature(settings, { ...NOTE, frontmatter: undefined }, PLUGIN_NAME)).not.toBe(signature);
  });

  it('changes with the properties and tags once a rule is scoped by them', () => {
    const settings = createSettings();
    settings.customRules.push(
      createCustomRule({ scope: RuleScope.Property, scopeValue: 'status' }),
      createCustomRule({ scope: RuleScope.Tag, scopeValue: 'billing' })
    );
    const signature = getNoteSettingsSignature(settings, NOTE, PLUGIN_NAME);
    expect(getNoteSettingsSignature(settings, { ...NOTE, frontmatter: { readableValues: { numberLocale: 'de' } } }, PLUGIN_NAME)).not.toBe(signature);
    expect(getNoteSettingsSignature(settings, { ...NOTE, tags: [] }, PLUGIN_NAME)).not.toBe(signature);
    expect(getNoteSettingsSignature(settings, { ...NOTE, frontmatter: undefined }, PLUGIN_NAME)).toBe('[null,null,["#billing"]]');
  });
});
