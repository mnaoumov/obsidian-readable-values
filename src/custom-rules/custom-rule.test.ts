import {
  describe,
  expect,
  it
} from 'vitest';

import type { NoteContext } from '../notes/note-context.ts';

import {
  createCustomRule,
  CustomRule,
  isRuleInScope,
  RuleScope
} from './custom-rule.ts';

const NOTE: NoteContext = {
  frontmatter: { client: ['Acme', 'Umbrella'], draft: null, status: 'open' },
  path: 'Projects/Acme/Plan.md',
  tags: ['#Work/Billing']
};

function isInScope(scope: RuleScope, scopeValue: string, note: NoteContext | null = NOTE): boolean {
  return isRuleInScope(createCustomRule({ scope, scopeValue }), note);
}

describe('createCustomRule', () => {
  it('fills every field the overrides leave out with its default', () => {
    const rule = createCustomRule({ name: 'Orders' });
    expect(rule).toBeInstanceOf(CustomRule);
    expect(rule).toMatchObject({ isEnabled: true, name: 'Orders', scope: RuleScope.AllNotes, shouldMatchWholeWords: true });
  });
});

describe('isRuleInScope', () => {
  it('applies a rule for all notes everywhere, even outside any note', () => {
    expect(isInScope(RuleScope.AllNotes, '', null)).toBe(true);
  });

  it('applies no scoped rule outside a note', () => {
    expect(isInScope(RuleScope.Folder, '', null)).toBe(false);
  });

  it('takes a folder and its subfolders, with or without slashes around the name', () => {
    expect(isInScope(RuleScope.Folder, 'Projects')).toBe(true);
    expect(isInScope(RuleScope.Folder, '/Projects/Acme/')).toBe(true);
    expect(isInScope(RuleScope.Folder, 'Proj')).toBe(false);
    expect(isInScope(RuleScope.Folder, ' ')).toBe(true);
  });

  it('takes a tag and the tags nested under it, ignoring case and the leading #', () => {
    expect(isInScope(RuleScope.Tag, '#work')).toBe(true);
    expect(isInScope(RuleScope.Tag, 'work/billing')).toBe(true);
    expect(isInScope(RuleScope.Tag, 'billing')).toBe(false);
  });

  it('takes a property that is set, or one with a given value, list values included', () => {
    expect(isInScope(RuleScope.Property, 'status')).toBe(true);
    expect(isInScope(RuleScope.Property, 'status = open')).toBe(true);
    expect(isInScope(RuleScope.Property, 'status=closed')).toBe(false);
    expect(isInScope(RuleScope.Property, 'client=Umbrella')).toBe(true);
    expect(isInScope(RuleScope.Property, 'draft')).toBe(false);
    expect(isInScope(RuleScope.Property, 'missing')).toBe(false);
    expect(isInScope(RuleScope.Property, 'status', { ...NOTE, frontmatter: undefined })).toBe(false);
  });
});
