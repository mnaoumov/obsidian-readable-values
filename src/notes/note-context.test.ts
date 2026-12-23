import { App } from 'obsidian-test-mocks/obsidian';
import {
  describe,
  expect,
  it
} from 'vitest';

import { getNoteContext } from './note-context.ts';

describe('getNoteContext', () => {
  it('reads the properties and tags of a note from the metadata cache', async () => {
    const app = App.createConfigured__().asOriginalType__();
    await app.vault.create('Plan.md', '---\nreadableValues:\n  numberLocale: de\ntags: [work]\n---\nText #billing\n');
    const note = getNoteContext(app, 'Plan.md');
    expect(note.path).toBe('Plan.md');
    expect(note.frontmatter?.['readableValues']).toEqual({ numberLocale: 'de' });
    expect(note.tags).toEqual(expect.arrayContaining(['#work', '#billing']));
  });

  it('gives a note the cache does not know no properties and no tags', () => {
    const app = App.createConfigured__().asOriginalType__();
    expect(getNoteContext(app, 'Missing.md')).toEqual({ frontmatter: undefined, path: 'Missing.md', tags: [] });
  });
});
