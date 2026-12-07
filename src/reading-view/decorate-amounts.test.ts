import { EMPTY } from '@mnaoumov/typescript-lib/string';
import {
  describe,
  expect,
  it,
  vi
} from 'vitest';

import type { CopyRawFunction } from '../amounts/amount-elements.ts';
import type { FindAmountsSettings } from '../amounts/find-amounts.ts';

import { AmbiguousSeparator } from '../amounts/ambiguous-separator.ts';
import { AmountCssClass } from '../amounts/amount-elements.ts';
import { decorateAmounts } from './decorate-amounts.ts';

const SETTINGS: FindAmountsSettings = {
  ambiguousSeparator: AmbiguousSeparator.Skip,
  longNumberMinDigits: 5,
  shouldGroupCurrencyAmounts: true,
  shouldGroupLongNumbers: false,
  shouldShowCopyButton: true
};

function renderParagraph(text: string, copyRaw: CopyRawFunction = vi.fn()): HTMLElement {
  const el = document.body.createDiv();
  el.createEl('p', { text });
  decorateAmounts(el, SETTINGS, copyRaw);
  return el;
}

describe('decorateAmounts', () => {
  it('splits a raw amount into digit-group spans and keeps its text', () => {
    const el = renderParagraph('Paid 1234567 MXN today');
    const numberEl = el.querySelector(`.${AmountCssClass.Number}`);
    expect(numberEl?.textContent).toBe('1234567');
    expect([...el.querySelectorAll(`.${AmountCssClass.Group}`)].map((groupEl) => groupEl.textContent)).toEqual(['234', '567']);
    expect(el.textContent).toBe('Paid 1234567 MXN today');
  });

  it('adds a copy button with no text after a formatted number', () => {
    const copyRaw = vi.fn();
    const el = renderParagraph('Total 1,234.56 and 2,000.5', copyRaw);
    const buttons = el.querySelectorAll<HTMLButtonElement>(`.${AmountCssClass.CopyButton}`);
    expect(buttons).toHaveLength(2);
    expect(el.textContent).toBe('Total 1,234.56 and 2,000.5');
    expect(buttons[0]?.getAttribute('aria-label')).toBe('Copy 1234.56');

    buttons[0]?.click();
    expect(copyRaw).toHaveBeenCalledWith('1234.56');
  });

  it('leaves code, links and tags alone', () => {
    const el = document.body.createDiv();
    const paragraphEl = el.createEl('p');
    paragraphEl.createEl('code', { text: `${EMPTY}1234 USD` });
    paragraphEl.createEl('a', { href: 'https://example.com', text: `${EMPTY}1234 USD` });
    paragraphEl.createSpan({ cls: 'tag', text: '#1,234.56' });
    decorateAmounts(el, SETTINGS, vi.fn());
    expect(el.querySelector(`.${AmountCssClass.Number}`)).toBeNull();
  });

  it('does not decorate a number twice', () => {
    const el = renderParagraph('1234 USD');
    decorateAmounts(el, SETTINGS, vi.fn());
    expect(el.querySelectorAll(`.${AmountCssClass.Number}`)).toHaveLength(1);
  });

  it('leaves text with no number untouched', () => {
    const el = renderParagraph('No numbers here');
    expect(el.innerHTML).toBe('<p>No numbers here</p>');
  });
});
