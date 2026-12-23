import { assertNever } from '@mnaoumov/typescript-lib/type-guards';
import { setIcon } from 'obsidian';

import type { SeparatorMarks } from '../amounts/group-separator.ts';
import type { ValueMatch } from './value-match.ts';

/**
 * The CSS classes the plugin puts on the elements it adds.
 */
export enum ValueCssClass {
  CopyButton = 'readable-values-copy-button',
  Decimal = 'readable-values-decimal',
  Formatted = 'readable-values-formatted',
  Group = 'readable-values-group',
  Replaced = 'readable-values-replaced',
  Source = 'readable-values-source',
  Value = 'readable-values-value'
}

/**
 * Copies the raw form of a value.
 *
 * @param raw - The raw form.
 */
export type CopyRawFunction = (raw: string) => void;

/**
 * Creates the button that copies a formatted value's raw form.
 *
 * @param doc - The document to create the button in.
 * @param raw - The raw form.
 * @param copyRaw - Copies the raw form.
 * @returns The button.
 */
export function createCopyButton(doc: Document, raw: string, copyRaw: CopyRawFunction): HTMLButtonElement {
  const buttonEl = doc.win.createEl('button');
  buttonEl.classList.add(ValueCssClass.CopyButton, 'clickable-icon');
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

/**
 * Creates the element that shows a value in its readable form.
 *
 * A raw value keeps its own text, split into one span per group, and the gap between groups is a margin, not a
 * character, so a selection copy still yields the raw text. A formatted value keeps its text and gets a button after it
 * that copies the raw form; the button holds no text, so a selection copy never picks it up. A replaced value shows
 * another text drawn by CSS, while its own text stays for a selection copy.
 *
 * @param doc - The document to create the elements in.
 * @param text - The value's text as written.
 * @param match - The value.
 * @param copyRaw - Copies the raw form, for a formatted value's button.
 * @param marks - The marks a raw amount is drawn with, from `getValueMarks`, or `null` for gaps.
 * @returns The element.
 */
export function createValueElement(
  doc: Document,
  text: string,
  match: ValueMatch,
  copyRaw: CopyRawFunction,
  marks: null | SeparatorMarks = null
): HTMLElement {
  const valueEl = doc.win.createSpan();
  valueEl.classList.add(ValueCssClass.Value, getPresetCssClass(match));

  switch (match.kind) {
    case 'formatted': {
      valueEl.classList.add(ValueCssClass.Formatted);
      valueEl.append(text, createCopyButton(doc, match.raw, copyRaw));
      break;
    }
    case 'raw': {
      let offset = 0;
      for (const group of match.groups) {
        valueEl.append(text.slice(offset, group.from));
        const groupEl = doc.win.createSpan();
        groupEl.classList.add(ValueCssClass.Group);
        if (marks) {
          // The mark is drawn by CSS from `data-separator`, which a selection never takes.
          groupEl.dataset['separator'] = marks.group;
        }
        groupEl.append(text.slice(group.from, group.to));
        valueEl.append(groupEl);
        offset = group.to;
      }
      const decimal = marks?.decimal;
      const decimalOffset = decimal === '.' ? undefined : match.decimalOffset;
      if (decimal === undefined || decimalOffset === undefined) {
        valueEl.append(text.slice(offset));
      } else {
        // The decimal point stays in the DOM, sized to nothing, and the locale's mark is drawn in its place.
        const decimalEl = doc.win.createSpan();
        decimalEl.classList.add(ValueCssClass.Decimal);
        decimalEl.dataset['decimal'] = decimal;
        decimalEl.append(createSourceEl(doc, text.slice(decimalOffset, decimalOffset + 1)));
        valueEl.append(text.slice(offset, decimalOffset), decimalEl, text.slice(decimalOffset + 1));
      }
      break;
    }
    case 'replaced': {
      valueEl.classList.add(ValueCssClass.Replaced);
      // The reader's form is drawn by CSS from `data-display`, which a selection never takes, and the text as written
      // stays, sized to nothing, so a selection copy still yields it. A hover shows it too.
      valueEl.dataset['display'] = match.display;
      if (match.printDisplay !== undefined) {
        valueEl.dataset['printDisplay'] = match.printDisplay;
      }
      valueEl.title = match.tooltip ?? text;
      valueEl.append(createSourceEl(doc, text));
      if (match.raw !== text) {
        // A custom rule can copy another form than the text as written, which only a button carries.
        valueEl.append(createCopyButton(doc, match.raw, copyRaw));
      }
      break;
    }
    default: {
      assertNever(match.kind);
    }
  }
  return valueEl;
}

/**
 * The CSS class that names a value's preset, such as `readable-values-date`.
 *
 * @param match - The value.
 * @returns The class.
 */
export function getPresetCssClass(match: ValueMatch): string {
  return `readable-values-${match.preset}`;
}

function createSourceEl(doc: Document, text: string): HTMLElement {
  const sourceEl = doc.win.createSpan();
  sourceEl.classList.add(ValueCssClass.Source);
  sourceEl.append(text);
  return sourceEl;
}
