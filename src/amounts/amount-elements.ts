import { setIcon } from 'obsidian';

import type { AmountMatch } from './find-amounts.ts';

/**
 * The CSS classes the plugin puts on the elements it adds.
 */
export enum AmountCssClass {
  CopyButton = 'readable-values-copy-button',
  FormattedNumber = 'readable-values-formatted-number',
  Group = 'readable-values-group',
  Number = 'readable-values-number'
}

/**
 * Copies the raw form of a number.
 *
 * @param raw - The raw form.
 */
export type CopyRawFunction = (raw: string) => void;

/**
 * Creates the element that shows a number in its readable form.
 *
 * A raw number keeps its own text, split into one span per digit group, and the gap between groups is a margin, not a
 * character, so a selection copy still yields the raw digits. A formatted number keeps its text and gets a button
 * after it that copies the raw form; the button holds no text, so a selection copy never picks it up.
 *
 * @param doc - The document to create the elements in.
 * @param text - The number's text as written.
 * @param match - The number.
 * @param copyRaw - Copies the raw form, for a formatted number's button.
 * @returns The element.
 */
export function createAmountElement(doc: Document, text: string, match: AmountMatch, copyRaw: CopyRawFunction): HTMLElement {
  const numberEl = doc.win.createSpan();
  numberEl.classList.add(AmountCssClass.Number);

  if (match.kind === 'formatted') {
    numberEl.classList.add(AmountCssClass.FormattedNumber);
    numberEl.append(text, createCopyButton(doc, match.raw, copyRaw));
    return numberEl;
  }

  let offset = 0;
  for (const group of match.groups) {
    numberEl.append(text.slice(offset, group.from));
    const groupEl = doc.win.createSpan();
    groupEl.classList.add(AmountCssClass.Group);
    groupEl.append(text.slice(group.from, group.to));
    numberEl.append(groupEl);
    offset = group.to;
  }
  numberEl.append(text.slice(offset));
  return numberEl;
}

/**
 * Creates the button that copies a formatted number's raw form.
 *
 * @param doc - The document to create the button in.
 * @param raw - The raw form.
 * @param copyRaw - Copies the raw form.
 * @returns The button.
 */
export function createCopyButton(doc: Document, raw: string, copyRaw: CopyRawFunction): HTMLButtonElement {
  const buttonEl = doc.win.createEl('button');
  buttonEl.classList.add(AmountCssClass.CopyButton, 'clickable-icon');
  buttonEl.type = 'button';
  buttonEl.ariaLabel = `Copy ${raw}`;
  buttonEl.dataset['raw'] = raw;
  setIcon(buttonEl, 'copy');
  buttonEl.addEventListener('click', ($event) => {
    $event.preventDefault();
    $event.stopPropagation();
    copyRaw(raw);
  });
  return buttonEl;
}
