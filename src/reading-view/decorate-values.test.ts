import { EMPTY } from '@mnaoumov/typescript-lib/string';
import {
  describe,
  expect,
  it,
  vi
} from 'vitest';

import type { CopyRawFunction } from '../values/value-elements.ts';
import type { DecorateValuesSettings } from './decorate-values.ts';

import { GroupSeparator } from '../amounts/group-separator.ts';
import { createCustomRule } from '../custom-rules/custom-rule.ts';
import { PluginSettings } from '../plugin-settings.ts';
import { RelativeDateForm } from '../presets/relative-date.ts';
import { ValueCssClass } from '../values/value-elements.ts';
import { decorateValues } from './decorate-values.ts';

const SETTINGS: DecorateValuesSettings = Object.assign(new PluginSettings(), { locale: 'en-US', shouldShowDates: true });

interface RenderParagraphOptions {
  readonly copyRaw?: CopyRawFunction;
  readonly settings?: Partial<DecorateValuesSettings>;
}

function renderParagraph(text: string, options: RenderParagraphOptions = {}): HTMLElement {
  const el = document.body.createDiv();
  el.createEl('p', { text });
  decorateValues(el, { ...SETTINGS, ...options.settings }, options.copyRaw ?? vi.fn());
  return el;
}

describe('decorateValues', () => {
  it('splits a raw amount into digit-group spans and keeps its text', () => {
    const el = renderParagraph('Paid 1234567 MXN today');
    const numberEl = el.querySelector(`.${ValueCssClass.Value}`);
    expect(numberEl?.textContent).toBe('1234567');
    expect([...el.querySelectorAll(`.${ValueCssClass.Group}`)].map((groupEl) => groupEl.textContent)).toEqual(['234', '567']);
    expect(el.textContent).toBe('Paid 1234567 MXN today');
  });

  it('adds a copy button with no text after a formatted number', () => {
    const copyRaw = vi.fn();
    const el = renderParagraph('Total 1,234.56 and 2,000.5', { copyRaw });
    const buttons = el.querySelectorAll<HTMLButtonElement>(`.${ValueCssClass.CopyButton}`);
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
    decorateValues(el, SETTINGS, vi.fn());
    expect(el.querySelector(`.${ValueCssClass.Value}`)).toBeNull();
  });

  it('does not decorate a number twice', () => {
    const el = renderParagraph('1234 USD');
    decorateValues(el, SETTINGS, vi.fn());
    expect(el.querySelectorAll(`.${ValueCssClass.Value}`)).toHaveLength(1);
  });

  it('shows a replaced value in its readable form and keeps its text as written', () => {
    const el = renderParagraph('Due 2026-12-05.');
    const valueEl = el.querySelector<HTMLElement>(`.${ValueCssClass.Replaced}`);
    expect(valueEl?.dataset['display']).toBe('Dec 5, 2026');
    expect(valueEl?.title).toBe('2026-12-05');
    expect(valueEl?.classList.contains('readable-values-date')).toBe(true);
    expect(valueEl?.querySelector(`.${ValueCssClass.Source}`)?.textContent).toBe('2026-12-05');
    expect(el.textContent).toBe('Due 2026-12-05.');
  });

  it('draws a relative date with its print form apart, and keeps its text as written', () => {
    const el = renderParagraph('Due 2026-12-05.', { settings: { relativeDateForm: RelativeDateForm.AfterDate, shouldShowDates: false, today: new Date('2026-12-07') } });
    const valueEl = el.querySelector<HTMLElement>(`.${ValueCssClass.Replaced}`);
    expect(valueEl?.dataset['display']).toBe('2026-12-05 (2 days ago)');
    expect(valueEl?.dataset['printDisplay']).toBe('2026-12-05');
    expect(el.textContent).toBe('Due 2026-12-05.');
  });

  it('shows a relative date in the tooltip only', () => {
    const el = renderParagraph('Due 2026-12-05.', { settings: { relativeDateForm: RelativeDateForm.Tooltip, today: new Date('2026-12-07') } });
    const valueEl = el.querySelector<HTMLElement>(`.${ValueCssClass.Replaced}`);
    expect(valueEl?.dataset['display']).toBe('Dec 5, 2026');
    expect(valueEl?.title).toBe('2026-12-05 (2 days ago)');
  });

  it('adds a copy button after an IBAN written in groups', () => {
    const el = renderParagraph('IBAN DE89 3704 0044 0532 0130 00');
    expect(el.querySelector<HTMLButtonElement>(`.${ValueCssClass.CopyButton}`)?.dataset['raw']).toBe('DE89370400440532013000');
    expect(el.querySelector(`.${ValueCssClass.Formatted}`)?.classList.contains('readable-values-bank-details')).toBe(true);
  });

  it('draws a visible separator from data attributes and keeps the raw digits as text', () => {
    const el = renderParagraph('USD 1234567.89', { settings: { groupSeparator: GroupSeparator.Dot } });
    expect([...el.querySelectorAll<HTMLElement>(`.${ValueCssClass.Group}`)].map((groupEl) => groupEl.dataset['separator'])).toEqual(['.', '.']);
    const decimalEl = el.querySelector<HTMLElement>(`.${ValueCssClass.Decimal}`);
    expect(decimalEl?.dataset['decimal']).toBe(',');
    expect(decimalEl?.querySelector(`.${ValueCssClass.Source}`)?.textContent).toBe('.');
    expect(el.textContent).toBe('USD 1234567.89');
  });

  it('keeps the decimal point as it is when the separator ends the integer part with a dot', () => {
    const el = renderParagraph('USD 1234.5', { settings: { groupSeparator: GroupSeparator.Comma } });
    expect(el.querySelector<HTMLElement>(`.${ValueCssClass.Group}`)?.dataset['separator']).toBe(',');
    expect(el.querySelector(`.${ValueCssClass.Decimal}`)).toBeNull();
  });

  it('draws no mark on the groups of a value other than an amount', () => {
    const el = renderParagraph('Call +12025550123', { settings: { groupSeparator: GroupSeparator.Comma } });
    expect([...el.querySelectorAll<HTMLElement>(`.${ValueCssClass.Group}`)].some((groupEl) => groupEl.dataset['separator'] !== undefined)).toBe(false);
  });

  it('adds a copy button to a custom value shown and copied in other forms than its text', () => {
    const copyRaw = vi.fn();
    const rule = createCustomRule({ copyAs: 'ORD-{id}', pattern: String.raw`#(?<id>\d+)`, shouldMatchWholeWords: false, showAs: 'Order {id}' });
    const el = renderParagraph('See #42.', { copyRaw, settings: { customRules: [rule] } });
    const valueEl = el.querySelector<HTMLElement>(`.${ValueCssClass.Replaced}`);
    expect(valueEl?.dataset['display']).toBe('Order 42');
    valueEl?.querySelector<HTMLButtonElement>(`.${ValueCssClass.CopyButton}`)?.click();
    expect(copyRaw).toHaveBeenCalledWith('ORD-42');
  });

  it('leaves text with no number untouched', () => {
    const el = renderParagraph('No numbers here');
    expect(el.innerHTML).toBe('<p>No numbers here</p>');
  });
});
