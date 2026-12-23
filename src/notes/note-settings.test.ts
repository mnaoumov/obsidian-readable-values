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
import {
  getNoteSettings,
  getNoteSettingsSignature
} from './note-settings.ts';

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
    const settings = getNoteSettings(createSettings(), NOTE);
    expect(settings.ambiguousSeparator).toBe(AmbiguousSeparator.Dot);
    expect(settings.customRules.map((rule) => rule.name)).toEqual(['all', 'folder']);
  });

  it('falls back to the global setting outside a note, or for a locale nobody knows', () => {
    expect(getNoteSettings(createSettings(), null).ambiguousSeparator).toBe(AmbiguousSeparator.Skip);
    expect(getNoteSettings(createSettings(), { ...NOTE, frontmatter: { readableValues: { numberLocale: 'xx' } } }).ambiguousSeparator).toBe(AmbiguousSeparator.Skip);
  });
});

describe('getNoteSettingsSignature', () => {
  it('changes with the note\'s locale only, while no rule is scoped by property or tag', () => {
    const settings = createSettings();
    const signature = getNoteSettingsSignature(settings, NOTE);
    expect(getNoteSettingsSignature(settings, { ...NOTE, frontmatter: { readableValues: { numberLocale: 'de' } }, tags: [] })).toBe(signature);
    expect(getNoteSettingsSignature(settings, { ...NOTE, frontmatter: undefined })).not.toBe(signature);
  });

  it('changes with the properties and tags once a rule is scoped by them', () => {
    const settings = createSettings();
    settings.customRules.push(
      createCustomRule({ scope: RuleScope.Property, scopeValue: 'status' }),
      createCustomRule({ scope: RuleScope.Tag, scopeValue: 'billing' })
    );
    const signature = getNoteSettingsSignature(settings, NOTE);
    expect(getNoteSettingsSignature(settings, { ...NOTE, frontmatter: { readableValues: { numberLocale: 'de' } } })).not.toBe(signature);
    expect(getNoteSettingsSignature(settings, { ...NOTE, tags: [] })).not.toBe(signature);
    expect(getNoteSettingsSignature(settings, { ...NOTE, frontmatter: undefined })).toBe('[null,null,["#billing"]]');
  });
});
