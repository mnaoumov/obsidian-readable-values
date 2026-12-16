import { castTo } from '@mnaoumov/typescript-lib/object-utils';

import type { GroupSeparator } from '../amounts/group-separator.ts';
import type { FindValuesSettings } from '../values/find-values.ts';
import type { CopyRawFunction } from '../values/value-elements.ts';

import { getValueMarks } from '../amounts/group-separator.ts';
import { findValues } from '../values/find-values.ts';
import {
  createValueElement,
  ValueCssClass
} from '../values/value-elements.ts';

/**
 * The elements whose text is never decorated: code, math, links, tags, the properties block, form controls, and what
 * this plugin has already added.
 */
const SKIPPED_SELECTOR = [
  'a',
  'button',
  'code',
  'input',
  'kbd',
  'math',
  'mjx-container',
  'pre',
  'script',
  'select',
  'style',
  'svg',
  'textarea',
  '.frontmatter',
  '.frontmatter-container',
  '.internal-embed',
  '.math',
  '.metadata-container',
  '.tag',
  `.${ValueCssClass.Value}`
].join(', ');

/**
 * The settings that decide which values are found and how they are drawn.
 */
export interface DecorateValuesSettings extends FindValuesSettings {
  readonly groupSeparator: GroupSeparator;
}

/**
 * Shows the values in a rendered element in their readable form.
 *
 * @param el - The rendered element, such as one section of a Reading view.
 * @param settings - The settings that decide which values count.
 * @param copyRaw - Copies a formatted value's raw form.
 */
export function decorateValues(el: HTMLElement, settings: DecorateValuesSettings, copyRaw: CopyRawFunction): void {
  const doc = el.ownerDocument;
  const textNodes: Text[] = [];
  const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => node.parentElement?.closest(SKIPPED_SELECTOR) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    textNodes.push(castTo<Text>(node));
  }

  for (const textNode of textNodes) {
    const text = textNode.data;
    const matches = findValues(text, settings);
    if (matches.length === 0) {
      continue;
    }
    const fragment = doc.win.createFragment();
    let offset = 0;
    for (const match of matches) {
      fragment.append(text.slice(offset, match.from), createValueElement(doc, text.slice(match.from, match.to), match, copyRaw, getValueMarks(match, settings.groupSeparator)));
      offset = match.to;
    }
    fragment.append(text.slice(offset));
    textNode.replaceWith(fragment);
  }
}
