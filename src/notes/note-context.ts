import type { App } from 'obsidian';

import { getAllTags } from 'obsidian';

/**
 * What the plugin reads about the note a value is in: its path, properties and tags, which pick its number locale and
 * the custom rules that apply to it.
 */
export interface NoteContext {
  /**
   * The note's properties, or `undefined` when it has none.
   */
  readonly frontmatter: Readonly<Record<string, unknown>> | undefined;

  /**
   * The note's path in the vault.
   */
  readonly path: string;

  /**
   * The note's tags, from its properties and its text, each with its leading `#`.
   */
  readonly tags: readonly string[];
}

/**
 * Reads a note's context from the metadata cache.
 *
 * @param app - The app.
 * @param path - The note's path.
 * @returns The note's context. A note the cache does not know has no properties and no tags.
 */
export function getNoteContext(app: App, path: string): NoteContext {
  const file = app.vault.getFileByPath(path);
  const cache = file ? app.metadataCache.getFileCache(file) : null;
  const tags = cache ? getAllTags(cache) : null;
  return {
    frontmatter: cache?.frontmatter,
    path,
    tags: tags ?? []
  };
}
