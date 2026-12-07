import type {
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

import type { CopyRawFunction } from '../amounts/amount-elements.ts';
import type { FindAmountsSettings } from '../amounts/find-amounts.ts';

import {
  AmountCssClass,
  createCopyButton
} from '../amounts/amount-elements.ts';
import { findAmounts } from '../amounts/find-amounts.ts';

/**
 * The settings the Live Preview extension reads.
 */
export interface AmountsExtensionSettings extends FindAmountsSettings {
  readonly shouldRenderInLivePreview: boolean;
}

/**
 * Parameters for {@link createAmountsExtension}.
 */
export interface CreateAmountsExtensionParams {
  /**
   * Copies a formatted number's raw form.
   */
  readonly copyRaw: CopyRawFunction;

  /**
   * Reads the current settings.
   */
  readonly getSettings: () => AmountsExtensionSettings;
}

/**
 * Dispatched to an editor to rebuild its decorations, such as after a settings change.
 */
export const refreshAmountsEffect = StateEffect.define();

/**
 * The syntax nodes whose text is never decorated: code, math, links, URLs, tags, comments, HTML and the properties
 * block. Obsidian names its nodes after the tokens, such as `inline-code`, `hmd-codeblock`, `hmd-frontmatter`,
 * `hmd-internal-link`, `url`, `math` and `hashtag`.
 */
const SKIPPED_NODE_REG_EXP = /code|comment|frontmatter|html|link|math|tag|url/u;

interface SkippedRange {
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
 * Creates the editor extension that shows numbers in their readable form in Live Preview: raw numbers grouped by
 * marks on their digit groups, and formatted numbers followed by a copy-raw button. The document text is never changed.
 *
 * @param params - The extension parameters.
 * @returns The editor extension.
 */
export function createAmountsExtension(params: CreateAmountsExtensionParams): Extension {
  const groupMark = Decoration.mark({ class: AmountCssClass.Group });

  class AmountsPluginValue implements PluginValue {
    public decorations: DecorationSet;

    public constructor(view: EditorView) {
      this.decorations = this.buildDecorations(view);
    }

    public update(update: ViewUpdate): void {
      if (
        update.docChanged
        || update.viewportChanged
        || update.transactions.some((transaction) => transaction.reconfigured || transaction.effects.some((effect) => effect.is(refreshAmountsEffect)))
        || isLivePreview(update.startState) !== isLivePreview(update.state)
        || syntaxTree(update.startState) !== syntaxTree(update.state)
      ) {
        this.decorations = this.buildDecorations(update.view);
      }
    }

    private buildDecorations(view: EditorView): DecorationSet {
      const settings = params.getSettings();
      const state = view.state;
      if (!settings.shouldRenderInLivePreview || !isLivePreview(state)) {
        return Decoration.none;
      }

      const ranges: Range<Decoration>[] = [];
      const tree = syntaxTree(state);
      let lastLineNumber = 0;

      for (const visibleRange of view.visibleRanges) {
        const skippedRanges: SkippedRange[] = [];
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
          for (const match of findAmounts(line.text, settings)) {
            const from = line.from + match.from;
            const to = line.from + match.to;
            if (skippedRanges.some((range) => range.from < to && from < range.to)) {
              continue;
            }
            for (const group of match.groups) {
              ranges.push(groupMark.range(from + group.from, from + group.to));
            }
            if (match.kind === 'formatted') {
              ranges.push(Decoration.widget({ side: 1, widget: new CopyButtonWidget(match.raw, params.copyRaw) }).range(to));
            }
          }
        }
        lastLineNumber = endLineNumber;
      }

      return Decoration.set(ranges, true);
    }
  }

  return ViewPlugin.fromClass(AmountsPluginValue, {
    decorations: (value) => value.decorations
  });
}
