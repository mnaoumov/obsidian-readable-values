import type {
  EditorState,
  Extension,
  Range
} from '@codemirror/state';
import type {
  DecorationSet,
  EditorView,
  PluginValue,
  ViewUpdate
} from '@codemirror/view';

import { syntaxTree } from '@codemirror/language';
import { StateEffect } from '@codemirror/state';
import {
  Decoration,
  ViewPlugin,
  WidgetType
} from '@codemirror/view';
import { isLivePreview } from '@mnaoumov/obsidian-lib/codemirror/editor-mode-extension';

import type { DecorateValuesSettings } from '../reading-view/decorate-values.ts';
import type { CopyRawFunction } from '../values/value-elements.ts';
import type {
  ValueKind,
  ValueMatch
} from '../values/value-match.ts';

import { getValueMarks } from '../amounts/group-separator.ts';
import { findValues } from '../values/find-values.ts';
import {
  createCopyButton,
  getPresetCssClass,
  ValueCssClass
} from '../values/value-elements.ts';

/**
 * Parameters for {@link createValuesExtension}.
 */
export interface CreateValuesExtensionParams {
  /**
   * Copies a formatted value's raw form.
   */
  readonly copyRaw: CopyRawFunction;

  /**
   * Reads the settings that apply to the note an editor shows, such as its own number locale and custom rules.
   */
  readonly getSettings: (state: EditorState) => ValuesExtensionSettings;
}

/**
 * The settings the Live Preview extension reads.
 */
export interface ValuesExtensionSettings extends DecorateValuesSettings {
  readonly shouldRenderInLivePreview: boolean;
}

/**
 * Dispatched to an editor to rebuild its decorations, such as after a settings change.
 */
export const refreshValuesEffect = StateEffect.define();

/**
 * The syntax nodes whose text is never decorated: code, math, links, URLs, tags, comments, HTML and the properties
 * block. Obsidian names its nodes after the tokens, such as `inline-code`, `hmd-codeblock`, `hmd-frontmatter`,
 * `hmd-internal-link`, `url`, `math` and `hashtag`.
 */
const SKIPPED_NODE_REG_EXP = /code|comment|frontmatter|html|link|math|tag|url/u;

interface TextRange {
  readonly from: number;
  readonly to: number;
}

class CopyButtonWidget extends WidgetType {
  public constructor(private readonly raw: string, private readonly copyRaw: CopyRawFunction) {
    super();
  }

  public override eq(other: WidgetType): boolean {
    return other instanceof CopyButtonWidget && other.raw === this.raw;
  }

  public toDOM(view: EditorView): HTMLElement {
    return createCopyButton(view.dom.ownerDocument, this.raw, this.copyRaw);
  }
}

/**
 * Draws a visible separator's decimal mark in place of a raw amount's decimal point. The editor copies the document
 * text, so a copy still yields the point.
 */
class DecimalWidget extends WidgetType {
  public constructor(private readonly decimal: string) {
    super();
  }

  public override eq(other: WidgetType): boolean {
    return other instanceof DecimalWidget && other.decimal === this.decimal;
  }

  public toDOM(view: EditorView): HTMLElement {
    const el = view.dom.ownerDocument.win.createSpan();
    el.classList.add(ValueCssClass.Decimal);
    el.append(this.decimal);
    return el;
  }
}

/**
 * Shows a replaced value's readable form in place of its text. The editor copies the document text, so a copy that
 * spans the widget still yields the text as written.
 */
class ReplacedWidget extends WidgetType {
  private readonly tooltip: string;

  public constructor(private readonly match: ValueMatch, text: string) {
    super();
    this.tooltip = match.tooltip ?? text;
  }

  public override eq(other: WidgetType): boolean {
    return other instanceof ReplacedWidget && other.match.display === this.match.display && other.tooltip === this.tooltip;
  }

  public toDOM(view: EditorView): HTMLElement {
    const el = view.dom.ownerDocument.win.createSpan();
    el.classList.add(ValueCssClass.Value, ValueCssClass.Replaced, getPresetCssClass(this.match));
    el.title = this.tooltip;
    el.append(this.match.display);
    return el;
  }
}

/**
 * Creates the editor extension that shows values in their readable form in Live Preview: raw values grouped by marks
 * on their groups, formatted values followed by a copy-raw button, and replaced values in their readable form until the
 * selection reaches them, when their text shows for editing. The document text is never changed.
 *
 * @param params - The extension parameters.
 * @returns The editor extension.
 */
export function createValuesExtension(params: CreateValuesExtensionParams): Extension {
  const groupMark = Decoration.mark({ class: ValueCssClass.Group });

  function createCopyButtonDecoration(raw: string, range: TextRange): Range<Decoration> {
    return Decoration.widget({ side: 1, widget: new CopyButtonWidget(raw, params.copyRaw) }).range(range.to);
  }

  class ValuesPluginValue implements PluginValue {
    public decorations: DecorationSet;

    public constructor(view: EditorView) {
      this.decorations = this.buildDecorations(view);
    }

    public update(update: ViewUpdate): void {
      if (
        update.docChanged
        || update.viewportChanged
        || update.selectionSet
        || update.transactions.some((transaction) => transaction.reconfigured || transaction.effects.some((effect) => effect.is(refreshValuesEffect)))
        || isLivePreview(update.startState) !== isLivePreview(update.state)
        || syntaxTree(update.startState) !== syntaxTree(update.state)
      ) {
        this.decorations = this.buildDecorations(update.view);
      }
    }

    private buildDecorations(view: EditorView): DecorationSet {
      const state = view.state;
      const settings = params.getSettings(state);
      if (!settings.shouldRenderInLivePreview || !isLivePreview(state)) {
        return Decoration.none;
      }

      const ranges: Range<Decoration>[] = [];
      // Keyed by the kind, so a new kind fails to compile until it is handled here.
      type DecoratorsByKind = Readonly<Record<ValueKind, (match: ValueMatch, range: TextRange) => void>>;
      const decoratorsByKind: DecoratorsByKind = {
        formatted: (match, range) => {
          ranges.push(createCopyButtonDecoration(match.raw, range));
        },
        raw: (match, range) => {
          const marks = getValueMarks(match, settings.groupSeparator);
          const mark = marks
            ? Decoration.mark({ attributes: { 'data-separator': marks.group }, class: ValueCssClass.Group })
            : groupMark;
          for (const group of match.groups) {
            ranges.push(mark.range(range.from + group.from, range.from + group.to));
          }
          if (!marks || marks.decimal === '.' || match.decimalOffset === undefined) {
            return;
          }
          const decimalFrom = range.from + match.decimalOffset;
          ranges.push(Decoration.replace({ widget: new DecimalWidget(marks.decimal) }).range(decimalFrom, decimalFrom + 1));
        },
        replaced: (match, range) => {
          const text = state.sliceDoc(range.from, range.to);
          if (!isTouchedBySelection(state, range)) {
            ranges.push(Decoration.replace({ widget: new ReplacedWidget(match, text) }).range(range.from, range.to));
          }
          if (match.raw !== text) {
            ranges.push(createCopyButtonDecoration(match.raw, range));
          }
        }
      };
      const tree = syntaxTree(state);
      let lastLineNumber = 0;

      for (const visibleRange of view.visibleRanges) {
        const skippedRanges: TextRange[] = [];
        tree.iterate({
          enter: (node) => {
            if (SKIPPED_NODE_REG_EXP.test(node.name)) {
              skippedRanges.push({ from: node.from, to: node.to });
            }
          },
          from: visibleRange.from,
          to: visibleRange.to
        });

        const firstLineNumber = Math.max(state.doc.lineAt(visibleRange.from).number, lastLineNumber + 1);
        const endLineNumber = state.doc.lineAt(visibleRange.to).number;
        for (let lineNumber = firstLineNumber; lineNumber <= endLineNumber; lineNumber++) {
          const line = state.doc.line(lineNumber);
          for (const match of findValues(line.text, settings)) {
            const range = { from: line.from + match.from, to: line.from + match.to };
            if (skippedRanges.some((skippedRange) => skippedRange.from < range.to && range.from < skippedRange.to)) {
              continue;
            }
            decoratorsByKind[match.kind](match, range);
          }
        }
        lastLineNumber = endLineNumber;
      }

      return Decoration.set(ranges, true);
    }
  }

  return ViewPlugin.fromClass(ValuesPluginValue, {
    decorations: (value) => value.decorations
  });
}

/**
 * Whether a selection range, or the cursor, reaches a value, the way Live Preview shows the Markdown of a link or an
 * emphasis the cursor is in.
 *
 * @param state - The editor state.
 * @param value - The value's range in the document.
 * @returns Whether the value's text should show.
 */
function isTouchedBySelection(state: EditorState, value: TextRange): boolean {
  return state.selection.ranges.some((range) => range.from <= value.to && value.from <= range.to);
}
