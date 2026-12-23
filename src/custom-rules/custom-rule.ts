import type { NoteContext } from '../notes/note-context.ts';

/**
 * Which notes a custom rule, or the relative form of dates, applies to.
 */
export enum RuleScope {
  /**
   * Every note.
   */
  AllNotes = 'all-notes',

  /**
   * The notes in a folder and its subfolders.
   */
  Folder = 'folder',

  /**
   * The notes that have a property, or a property with a given value.
   */
  Property = 'property',

  /**
   * The notes that have a tag, or one nested under it.
   */
  Tag = 'tag'
}

/**
 * A choice of notes, such as the ones a custom rule applies to.
 */
export interface NoteScope {
  /**
   * Which notes are chosen.
   */
  readonly scope: RuleScope;

  /**
   * The folder, the tag, or the property (`name` or `name=value`) that {@link scope} names.
   */
  readonly scopeValue: string;
}

/**
 * A value the user defines: a regular expression, the form a match is shown in and the form a copy yields.
 */
export class CustomRule {
  /**
   * What the copy button copies, with `{name}` for a named group, `{0}` for the whole match and `{1}`... for numbered
   * groups. Empty copies the text as written.
   */
  public copyAs = '';

  /**
   * Whether the rule runs.
   */
  public isEnabled = true;

  /**
   * The rule's name, shown in the settings.
   */
  public name = '';

  /**
   * The regular expression, with no lookbehind, which iOS before 16.4 cannot compile.
   */
  public pattern = '';

  /**
   * A text to try the rule on in the settings.
   */
  public sampleText = '';

  /**
   * Which notes the rule applies to.
   */
  public scope = RuleScope.AllNotes;

  /**
   * The folder, the tag, or the property (`name` or `name=value`) that {@link scope} names.
   */
  public scopeValue = '';

  /**
   * Whether letter case is ignored.
   */
  public shouldIgnoreCase = false;

  /**
   * Whether a match must not touch a letter, a digit or an underscore on either side.
   */
  public shouldMatchWholeWords = true;

  /**
   * What the reader sees, with the same placeholders as {@link copyAs}. Empty shows the text as written.
   */
  public showAs = '';
}

/**
 * Creates a rule with every field at its default.
 *
 * @param overrides - The fields to set.
 * @returns The rule.
 */
export function createCustomRule(overrides: Partial<CustomRule> = {}): CustomRule {
  return Object.assign(new CustomRule(), overrides);
}

/**
 * Whether a scope takes a note.
 *
 * @param noteScope - The scope, such as a custom rule.
 * @param note - The note, or `null` when the value is in no known note, which only the scope of all notes takes.
 * @returns Whether the scope takes the note.
 */
export function isNoteInScope(noteScope: NoteScope, note: NoteContext | null): boolean {
  if (noteScope.scope === RuleScope.AllNotes) {
    return true;
  }
  if (!note) {
    return false;
  }
  const scopeValue = noteScope.scopeValue.trim();
  if (noteScope.scope === RuleScope.Folder) {
    const folder = scopeValue.replaceAll(/^\/+|\/+$/gu, '');
    return folder === '' || note.path.startsWith(`${folder}/`);
  }
  if (noteScope.scope === RuleScope.Property) {
    return hasProperty(note, scopeValue);
  }
  const tag = scopeValue.replace(/^#/u, '').toLowerCase();
  return note.tags.some((noteTag) => {
    const name = noteTag.replace(/^#/u, '').toLowerCase();
    return name === tag || name.startsWith(`${tag}/`);
  });
}

function hasProperty(note: NoteContext, scopeValue: string): boolean {
  const separatorIndex = scopeValue.indexOf('=');
  const name = (separatorIndex === -1 ? scopeValue : scopeValue.slice(0, separatorIndex)).trim();
  const value = note.frontmatter?.[name];
  if (value === undefined || value === null) {
    return false;
  }
  if (separatorIndex === -1) {
    return true;
  }
  const expected = scopeValue.slice(separatorIndex + 1).trim();
  const values: unknown[] = Array.isArray(value) ? value : [value];
  return values.some((item) => String(item) === expected);
}
