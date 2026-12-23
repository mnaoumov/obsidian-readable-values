import type { StateField } from '@codemirror/state';

import {
  forceParsing,
  StreamLanguage
} from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { Tag } from '@lezer/highlight';
import { castTo } from '@mnaoumov/typescript-lib/object-utils';
import { editorLivePreviewField } from 'obsidian';
import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import type { ValuesExtensionSettings } from './values-extension.ts';

import { GroupSeparator } from '../amounts/group-separator.ts';
import { createCustomRule } from '../custom-rules/custom-rule.ts';
import { PluginSettings } from '../plugin-settings.ts';
import { RelativeDateForm } from '../presets/relative-date.ts';
import { NARROW_NO_BREAK_SPACE } from '../values/characters.ts';
import { ValueCssClass } from '../values/value-elements.ts';
import {
  createValuesExtension,
  refreshValuesEffect
} from './values-extension.ts';

const PARSE_TIMEOUT_IN_MILLISECONDS = 1000;
const LIVE_PREVIEW_FIELD = castTo<StateField<boolean>>(editorLivePreviewField);

const SETTINGS: ValuesExtensionSettings = Object.assign(new PluginSettings(), { locale: 'en-US', shouldShowDates: true });

// A minimal language that names backtick spans `inline-code`, the way Obsidian's Markdown mode does.
const inlineCodeLanguage = StreamLanguage.define({
  token(stream) {
    if (stream.match(/^`[^`]*`/u)) {
      return 'inline-code';
    }
    stream.next();
    return null;
  },
  tokenTable: { 'inline-code': Tag.define() }
});

let views: EditorView[] = [];
let currentSettings = SETTINGS;

afterEach(() => {
  for (const view of views) {
    view.destroy();
  }
  views = [];
  currentSettings = SETTINGS;
});

interface CreateViewOptions {
  readonly copyRaw?: (raw: string) => void;
  readonly isLivePreview?: boolean;
  readonly selection?: number;
  readonly settings?: ValuesExtensionSettings;
}

function createView(doc: string, options: CreateViewOptions = {}): EditorView {
  currentSettings = options.settings ?? SETTINGS;
  const view = new EditorView({
    parent: document.body,
    state: EditorState.create({
      doc,
      ...(options.selection !== undefined && { selection: { anchor: options.selection } }),
      extensions: [
        LIVE_PREVIEW_FIELD.init(() => options.isLivePreview ?? true),
        inlineCodeLanguage,
        createValuesExtension({ copyRaw: options.copyRaw ?? vi.fn(), getSettings: () => currentSettings })
      ]
    })
  });
  forceParsing(view, view.state.doc.length, PARSE_TIMEOUT_IN_MILLISECONDS);
  views.push(view);
  return view;
}

function groupTexts(view: EditorView): string[] {
  return [...view.contentDOM.querySelectorAll(`.${ValueCssClass.Group}`)].map((el) => el.textContent);
}

function replacedTexts(view: EditorView): string[] {
  return [...view.contentDOM.querySelectorAll(`.${ValueCssClass.Replaced}`)].map((el) => el.textContent);
}

describe('createValuesExtension', () => {
  it('marks the digit groups of a raw amount and leaves the text as written', () => {
    const view = createView('Paid 1234567 MXN');
    expect(groupTexts(view)).toEqual(['234', '567']);
    expect(view.state.doc.toString()).toBe('Paid 1234567 MXN');
  });

  it('adds a copy button after a formatted number', () => {
    const copyRaw = vi.fn();
    const view = createView('Total 1,234.56', { copyRaw });
    const buttonEl = view.contentDOM.querySelector<HTMLButtonElement>(`.${ValueCssClass.CopyButton}`);
    expect(buttonEl?.getAttribute('aria-label')).toBe('Copy 1234.56');
    buttonEl?.click();
    expect(copyRaw).toHaveBeenCalledWith('1234.56');
  });

  it('leaves inline code alone', () => {
    const view = createView('`1234 USD` and 5678 USD');
    expect(groupTexts(view)).toEqual(['678']);
  });

  it('decorates nothing in Source mode', () => {
    const view = createView('1234 USD', { isLivePreview: false });
    expect(groupTexts(view)).toEqual([]);
  });

  it('decorates nothing when Live Preview is switched off in the settings', () => {
    const view = createView('1234 USD', { settings: { ...SETTINGS, shouldRenderInLivePreview: false } });
    expect(groupTexts(view)).toEqual([]);
  });

  it('follows edits', () => {
    const view = createView('1234 USD');
    view.dispatch({ changes: { from: 0, insert: '98765 EUR and ' } });
    expect(groupTexts(view)).toEqual(['765', '234']);
  });

  it('rebuilds on a refresh after a settings change', () => {
    const view = createView('1234 USD');
    currentSettings = { ...SETTINGS, shouldGroupCurrencyAmounts: false };
    view.dispatch({ effects: [] });
    expect(groupTexts(view)).toEqual(['234']);
    view.dispatch({ effects: refreshValuesEffect.of(null) });
    expect(groupTexts(view)).toEqual([]);
  });

  it('rebuilds when the editor switches mode', () => {
    const view = createView('1234 USD');
    view.dispatch({ effects: [] });
    view.setState(EditorState.create({
      doc: '1234 USD',
      extensions: [
        LIVE_PREVIEW_FIELD.init(() => false),
        createValuesExtension({ copyRaw: vi.fn(), getSettings: () => SETTINGS })
      ]
    }));
    expect(groupTexts(view)).toEqual([]);
  });

  it('shows a replaced value in its readable form until the selection reaches it', () => {
    const view = createView('Due 2026-12-05 and 2026-12-06', { selection: 0 });
    expect(replacedTexts(view)).toEqual(['Dec 5, 2026', 'Dec 6, 2026']);
    expect(view.contentDOM.querySelector<HTMLElement>(`.${ValueCssClass.Replaced}`)?.title).toBe('2026-12-05');
    view.dispatch({ selection: { anchor: 6 } });
    expect(replacedTexts(view)).toEqual(['Dec 6, 2026']);
    expect(view.state.doc.toString()).toBe('Due 2026-12-05 and 2026-12-06');
  });

  it('treats an equal replaced value as the same widget', () => {
    const view = createView('2026-12-05 x', { selection: 12 });
    const valueEl = view.contentDOM.querySelector(`.${ValueCssClass.Replaced}`);
    view.dispatch({ changes: { from: 12, insert: 'y' } });
    expect(view.contentDOM.querySelector(`.${ValueCssClass.Replaced}`)).toBe(valueEl);
  });

  it('draws a relative date again when the day changes, in the text and in the tooltip', () => {
    const settings = { ...SETTINGS, relativeDateForm: RelativeDateForm.AfterDate, today: new Date('2026-12-07') };
    const view = createView('Due 2026-12-05', { selection: 0, settings });
    expect(replacedTexts(view)).toEqual(['Dec 5, 2026 (2 days ago)']);
    currentSettings = { ...settings, today: new Date('2026-12-08') };
    view.dispatch({ effects: refreshValuesEffect.of(null) });
    expect(replacedTexts(view)).toEqual(['Dec 5, 2026 (3 days ago)']);

    currentSettings = { ...settings, relativeDateForm: RelativeDateForm.Tooltip };
    view.dispatch({ effects: refreshValuesEffect.of(null) });
    currentSettings = { ...currentSettings, today: new Date('2026-12-08') };
    view.dispatch({ effects: refreshValuesEffect.of(null) });
    expect(view.contentDOM.querySelector<HTMLElement>(`.${ValueCssClass.Replaced}`)?.title).toBe('2026-12-05 (3 days ago)');
    expect(view.state.doc.toString()).toBe('Due 2026-12-05');
  });

  it('draws a visible separator on the groups and in place of the decimal point', () => {
    const view = createView('USD 1234567.89', { settings: { ...SETTINGS, groupSeparator: GroupSeparator.Space } });
    expect([...view.contentDOM.querySelectorAll<HTMLElement>(`.${ValueCssClass.Group}`)].map((el) => el.dataset['separator'])).toEqual([NARROW_NO_BREAK_SPACE, NARROW_NO_BREAK_SPACE]);
    expect(view.contentDOM.querySelector(`.${ValueCssClass.Decimal}`)?.textContent).toBe(',');
    expect(view.state.doc.toString()).toBe('USD 1234567.89');
  });

  it('treats an equal decimal mark as the same widget', () => {
    const view = createView('USD 1234.5 x', { settings: { ...SETTINGS, groupSeparator: GroupSeparator.Dot } });
    const decimalEl = view.contentDOM.querySelector(`.${ValueCssClass.Decimal}`);
    view.dispatch({ changes: { from: 12, insert: 'y' } });
    expect(view.contentDOM.querySelector(`.${ValueCssClass.Decimal}`)).toBe(decimalEl);
  });

  it('adds a copy button after a custom value copied in another form, and keeps it while the value is edited', () => {
    const copyRaw = vi.fn();
    const rule = createCustomRule({ copyAs: 'ORD-{1}', pattern: String.raw`ord(\d+)`, showAs: 'Order {1}' });
    const view = createView('See ord42', { copyRaw, selection: 0, settings: { ...SETTINGS, customRules: [rule] } });
    expect(replacedTexts(view)).toEqual(['Order 42']);
    expect(view.contentDOM.querySelector<HTMLElement>(`.${ValueCssClass.Replaced}`)?.title).toBe('ord42');
    view.dispatch({ selection: { anchor: 6 } });
    expect(replacedTexts(view)).toEqual([]);
    view.contentDOM.querySelector<HTMLButtonElement>(`.${ValueCssClass.CopyButton}`)?.click();
    expect(copyRaw).toHaveBeenCalledWith('ORD-42');
  });

  it('treats an equal copy button as the same widget', () => {
    const view = createView('1,234.56');
    const buttonEl = view.contentDOM.querySelector(`.${ValueCssClass.CopyButton}`);
    view.dispatch({ changes: { from: 8, insert: ' ' } });
    expect(view.contentDOM.querySelector(`.${ValueCssClass.CopyButton}`)).toBe(buttonEl);
  });
});
