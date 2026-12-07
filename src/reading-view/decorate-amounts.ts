import { castTo } from '@mnaoumov/typescript-lib/object-utils';

import type { CopyRawFunction } from '../amounts/amount-elements.ts';
import type { FindAmountsSettings } from '../amounts/find-amounts.ts';

import {
  AmountCssClass,
  createAmountElement
} from '../amounts/amount-elements.ts';
import { findAmounts } from '../amounts/find-amounts.ts';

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
  `.${AmountCssClass.Number}`
].join(', ');

/**
 * Shows the numbers in a rendered element in their readable form.
 *
 * @param el - The rendered element, such as one section of a Reading view.
 * @param settings - The settings that decide which numbers count.
 * @param copyRaw - Copies a formatted number's raw form.
 */
export function decorateAmounts(el: HTMLElement, settings: FindAmountsSettings, copyRaw: CopyRawFunction): void {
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
    const matches = findAmounts(text, settings);
    if (matches.length === 0) {
      continue;
    }
    const fragment = doc.win.createFragment();
    let offset = 0;
    for (const match of matches) {
      fragment.append(text.slice(offset, match.from), createAmountElement(doc, text.slice(match.from, match.to), match, copyRaw));
      offset = match.to;
    }
    fragment.append(text.slice(offset));
    textNode.replaceWith(fragment);
  }
}
