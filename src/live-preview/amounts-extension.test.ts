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

import type { AmountsExtensionSettings } from './amounts-extension.ts';

import { AmbiguousSeparator } from '../amounts/ambiguous-separator.ts';
import { AmountCssClass } from '../amounts/amount-elements.ts';
import {
  createAmountsExtension,
  refreshAmountsEffect
} from './amounts-extension.ts';

const PARSE_TIMEOUT_IN_MILLISECONDS = 1000;
const LIVE_PREVIEW_FIELD = castTo<StateField<boolean>>(editorLivePreviewField);

const SETTINGS: AmountsExtensionSettings = {
  ambiguousSeparator: AmbiguousSeparator.Skip,
  longNumberMinDigits: 5,
  shouldGroupCurrencyAmounts: true,
  shouldGroupLongNumbers: false,
  shouldRenderInLivePreview: true,
  shouldShowCopyButton: true
};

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
  readonly settings?: AmountsExtensionSettings;
}

function createView(doc: string, options: CreateViewOptions = {}): EditorView {
  currentSettings = options.settings ?? SETTINGS;
  const view = new EditorView({
    parent: document.body,
    state: EditorState.create({
      doc,
      extensions: [
        LIVE_PREVIEW_FIELD.init(() => options.isLivePreview ?? true),
        inlineCodeLanguage,
        createAmountsExtension({ copyRaw: options.copyRaw ?? vi.fn(), getSettings: () => currentSettings })
      ]
    })
  });
  forceParsing(view, view.state.doc.length, PARSE_TIMEOUT_IN_MILLISECONDS);
  views.push(view);
  return view;
}

function groupTexts(view: EditorView): string[] {
  return [...view.contentDOM.querySelectorAll(`.${AmountCssClass.Group}`)].map((el) => el.textContent);
}

describe('createAmountsExtension', () => {
  it('marks the digit groups of a raw amount and leaves the text as written', () => {
    const view = createView('Paid 1234567 MXN');
    expect(groupTexts(view)).toEqual(['234', '567']);
    expect(view.state.doc.toString()).toBe('Paid 1234567 MXN');
  });

  it('adds a copy button after a formatted number', () => {
    const copyRaw = vi.fn();
    const view = createView('Total 1,234.56', { copyRaw });
    const buttonEl = view.contentDOM.querySelector<HTMLButtonElement>(`.${AmountCssClass.CopyButton}`);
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
    view.dispatch({ selection: { anchor: 1 } });
    expect(groupTexts(view)).toEqual(['234']);
    view.dispatch({ effects: refreshAmountsEffect.of(null) });
    expect(groupTexts(view)).toEqual([]);
  });

  it('rebuilds when the editor switches mode', () => {
    const view = createView('1234 USD');
    view.dispatch({ effects: [] });
    view.setState(EditorState.create({
      doc: '1234 USD',
      extensions: [
        LIVE_PREVIEW_FIELD.init(() => false),
        createAmountsExtension({ copyRaw: vi.fn(), getSettings: () => SETTINGS })
      ]
    }));
    expect(groupTexts(view)).toEqual([]);
  });

  it('treats an equal copy button as the same widget', () => {
    const view = createView('1,234.56');
    const buttonEl = view.contentDOM.querySelector(`.${AmountCssClass.CopyButton}`);
    view.dispatch({ changes: { from: 8, insert: ' ' } });
    expect(view.contentDOM.querySelector(`.${AmountCssClass.CopyButton}`)).toBe(buttonEl);
  });
});
