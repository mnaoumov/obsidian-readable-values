import type { PluginSettingsTabBaseConstructorParams } from '@mnaoumov/obsidian-lib/plugin/plugin-settings-tab';
import type { ValueComponentWithChangeTracking } from '@mnaoumov/obsidian-lib/setting-components/value-component-with-change-tracking';
import type { SettingEx } from '@mnaoumov/obsidian-lib/setting-ex';
import type { ValidationMessageHolder } from '@mnaoumov/obsidian-lib/validation';
import type {
  SettingDefinitionItem,
  SettingDefinitionList,
  SettingDefinitionPage
} from 'obsidian';

import { appendCodeBlock } from '@mnaoumov/obsidian-lib/html-element';
import { getNoteSettingsKey } from '@mnaoumov/obsidian-lib/note-settings-key';
import { PluginSettingsTabBase } from '@mnaoumov/obsidian-lib/plugin/plugin-settings-tab';
import { invokeAsyncSafely } from '@mnaoumov/typescript-lib/async';
import { noop } from '@mnaoumov/typescript-lib/function';
import { castTo } from '@mnaoumov/typescript-lib/object-utils';

import type { CustomRule } from './custom-rules/custom-rule.ts';
import type { PluginSettings } from './plugin-settings.ts';

import { AmbiguousSeparator } from './amounts/ambiguous-separator.ts';
import { GroupSeparator } from './amounts/group-separator.ts';
import {
  createCustomRule,
  RuleScope
} from './custom-rules/custom-rule.ts';
import {
  compileRulePattern,
  findCustomValues
} from './custom-rules/find-custom-values.ts';
import { NUMBER_LOCALE_KEY } from './notes/number-locale.ts';
import { DateStyle } from './presets/find-dates.ts';
import { RelativeDateForm } from './presets/relative-date.ts';
import { NARROW_NO_BREAK_SPACE } from './values/characters.ts';

const MIN_LONG_NUMBER_DIGITS = 4;
const MIN_RELATIVE_DATE_DAYS = 1;

/* eslint-disable perfectionist/sort-objects -- The options are listed in the order a user reads them. */
const SCOPE_OPTIONS = {
  [RuleScope.AllNotes]: 'All notes',
  [RuleScope.Folder]: 'Notes in a folder',
  [RuleScope.Tag]: 'Notes with a tag',
  [RuleScope.Property]: 'Notes with a property'
};
/* eslint-enable perfectionist/sort-objects -- Back to sorted objects. */

const SCOPE_VALUE_DESCRIPTION = 'The folder (and its subfolders), the tag (and the tags nested under it), or the property, as name or name=value.';

/**
 * Parameters for {@link PluginSettingsTab.bindRuleProperty}.
 *
 * @typeParam RulePropertyName - The rule property the component edits.
 */
interface PluginSettingsTabBindRulePropertyParams<RulePropertyName extends keyof CustomRule> {
  /**
   * The rule's position in {@link PluginSettings.customRules}.
   */
  readonly index: number;

  /**
   * Called after the rule is saved with the new value, such as to redraw the preview.
   */
  readonly onChanged?: () => void;

  /**
   * The property of that rule the component edits.
   */
  readonly rulePropertyName: RulePropertyName;

  /**
   * Whether this row shows the list's validation message, such as a pattern that is refused.
   */
  readonly shouldShowValidationMessage?: boolean;

  /**
   * The component to bind.
   */
  readonly valueComponent: ValueComponentWithChangeTracking<CustomRule[RulePropertyName]>;
}

/**
 * Parameters for creating a {@link PluginSettingsTab}.
 */
interface PluginSettingsTabConstructorParams extends PluginSettingsTabBaseConstructorParams<PluginSettings> {
  /**
   * The plugin's name, which the note property that holds a note's own settings is named after.
   */
  readonly pluginName: string;
}

/**
 * Parameters for {@link PluginSettingsTab.createRuleTextRenderer}.
 */
interface PluginSettingsTabCreateRuleTextRendererParams {
  /**
   * The rule's position in {@link PluginSettings.customRules}.
   */
  readonly index: number;

  /**
   * Called after the rule is saved with the new value.
   */
  readonly onChanged: () => void;

  /**
   * The text shown while the field is empty.
   */
  readonly placeholder: string;

  /**
   * The property of the rule the row edits.
   */
  readonly rulePropertyName: TextRulePropertyName;
}

type TextRulePropertyName = 'copyAs' | 'name' | 'pattern' | 'sampleText' | 'scopeValue' | 'showAs';

/**
 * The settings tab is declarative: return one definition per row from `getSettingDefinitionItems()` and
 * Obsidian renders them. `bind` wires a component to a settings property in both directions, so there is
 * no read/write plumbing to maintain.
 */
export class PluginSettingsTab extends PluginSettingsTabBase<PluginSettings> {
  private readonly noteSettingsKey: string;

  public constructor(params: PluginSettingsTabConstructorParams) {
    super(params);
    this.noteSettingsKey = getNoteSettingsKey(params.pluginName);
  }

  protected override getSettingDefinitionItems(): SettingDefinitionItem[] {
    return [
      this.settingEx({
        desc: 'Show readable values in Reading view.',
        name: 'Reading view',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldRenderInReadingView', valueComponent: toggle });
          });
        }
      }),
      this.settingEx({
        desc: 'Show readable values in Live Preview. Source mode always shows the note as written.',
        name: 'Live Preview',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldRenderInLivePreview', valueComponent: toggle });
          });
        }
      }),
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('Show a raw number next to an ISO 4217 currency code in digit groups, such as ');
          appendCodeBlock(f, '5539 MXN');
          f.appendText(' or ');
          appendCodeBlock(f, 'USD 1234.50');
          f.appendText('. The gap is spacing, not a character, so a copy still gives the raw number.');
        }),
        name: 'Group currency amounts',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldGroupCurrencyAmounts', valueComponent: toggle });
          });
        }
      }),
      this.settingEx({
        desc: 'Show any raw number with at least the number of integer digits below in digit groups, with or without a currency code.',
        name: 'Group long numbers',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldGroupLongNumbers', valueComponent: toggle });
          });
        }
      }),
      this.settingEx({
        desc: `The fewest integer digits a long number needs, ${String(MIN_LONG_NUMBER_DIGITS)} or more. Five keeps years such as 2026 as they are.`,
        name: 'Long number digits',
        render: (setting) => {
          setting.addText((text) => {
            text.inputEl.type = 'number';
            text.inputEl.min = String(MIN_LONG_NUMBER_DIGITS);
            this.bind({
              componentToPluginSettingsValueConverter: (value) => parseWholeNumber(value, MIN_LONG_NUMBER_DIGITS),
              pluginSettingsToComponentValueConverter: String,
              propertyName: 'longNumberMinDigits',
              valueComponent: text
            });
          });
        }
      }),
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('Add a button after a number written with separators, such as ');
          appendCodeBlock(f, '1,234.56');
          f.appendText(', that copies it as ');
          appendCodeBlock(f, '1234.56');
          f.appendText('.');
        }),
        name: 'Copy button for formatted numbers',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldShowCopyButton', valueComponent: toggle });
          });
        }
      }),
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('How to read a number with one kind of separator and no decimal part, such as ');
          appendCodeBlock(f, '1,234');
          f.appendText(' or ');
          appendCodeBlock(f, '1.234');
          f.appendText(
            ', which means one thousand and more in one language and one and a fraction in another. Leave them alone, treat a comma as the digit-group mark, or treat a dot as the digit-group mark.'
          );
        }),
        name: 'Single separator',
        render: (setting) => {
          setting.addDropdown((dropdown) => {
            /* eslint-disable perfectionist/sort-objects -- The options are listed in the order a user reads them. */
            dropdown.addOptions({
              [AmbiguousSeparator.Skip]: 'Leave alone',
              [AmbiguousSeparator.Comma]: 'Comma groups digits',
              [AmbiguousSeparator.Dot]: 'Dot groups digits'
            });
            /* eslint-enable perfectionist/sort-objects -- Back to sorted objects. */
            this.bind({ propertyName: 'ambiguousSeparator', valueComponent: dropdown });
          });
        }
      }),
      {
        desc: createFragment((f) => {
          f.appendText('A note can read such numbers its own way: set its ');
          appendCodeBlock(f, this.noteSettingsKey);
          f.appendText(' property to a mapping whose ');
          appendCodeBlock(f, NUMBER_LOCALE_KEY);
          f.appendText(' is a language tag, such as ');
          appendCodeBlock(f, `${this.noteSettingsKey}: { ${NUMBER_LOCALE_KEY}: de }`);
          f.appendText(', and the group mark of that language decides. A tag the platform does not know falls back to the setting above.');
        }),
        name: 'Per-note number locale'
      },
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('How the digit groups of a grouped raw number are set apart. A gap is spacing; a mark, such as the comma in ');
          appendCodeBlock(f, '1,234.56');
          f.appendText(', is drawn but never part of the text, so a copy, a drag or an export still gives the raw number.');
        }),
        name: 'Digit group separator',
        render: (setting) => {
          setting.addDropdown((dropdown) => {
            /* eslint-disable perfectionist/sort-objects -- The options are listed in the order a user reads them. */
            dropdown.addOptions({
              [GroupSeparator.Gap]: 'Gap: 1 234.56',
              [GroupSeparator.Comma]: 'Comma: 1,234.56',
              [GroupSeparator.Dot]: 'Dot: 1.234,56',
              [GroupSeparator.Apostrophe]: 'Apostrophe: 1’234.56',
              [GroupSeparator.Space]: `Narrow space: 1${NARROW_NO_BREAK_SPACE}234,56`
            });
            /* eslint-enable perfectionist/sort-objects -- Back to sorted objects. */
            this.bind({ propertyName: 'groupSeparator', valueComponent: dropdown });
          });
        }
      }),
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('Show a phone number written in the E.164 form, such as ');
          appendCodeBlock(f, '+12025550123');
          f.appendText(', with its country code and digit groups apart. A copy still gives the number as written.');
        }),
        name: 'Group phone numbers',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldGroupPhoneNumbers', valueComponent: toggle });
          });
        }
      }),
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('Show an IBAN or a CLABE written as one run, such as ');
          appendCodeBlock(f, 'DE89370400440532013000');
          f.appendText(
            ', in groups of four, and add a copy button to an IBAN written in groups that copies it with no spaces. Only numbers whose check digits are right count.'
          );
        }),
        name: 'Group bank account numbers',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldGroupBankDetails', valueComponent: toggle });
          });
        }
      }),
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('Show a date written as ');
          appendCodeBlock(f, '2026-12-05');
          f.appendText(' in your own format. A copy still gives the date as written.');
        }),
        name: 'Show dates in your format',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldShowDates', valueComponent: toggle });
          });
        }
      }),
      this.settingEx({
        desc: 'How long a date is shown, when dates are shown in your format.',
        name: 'Date style',
        render: (setting) => {
          setting.addDropdown((dropdown) => {
            /* eslint-disable perfectionist/sort-objects -- The options are listed from shortest to longest. */
            dropdown.addOptions({
              [DateStyle.Short]: 'Short',
              [DateStyle.Medium]: 'Medium',
              [DateStyle.Long]: 'Long',
              [DateStyle.Full]: 'Full'
            });
            /* eslint-enable perfectionist/sort-objects -- Back to sorted objects. */
            this.bind({ propertyName: 'dateStyle', valueComponent: dropdown });
          });
        }
      }),
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('Show how far a date written as ');
          appendCodeBlock(f, '2026-12-05');
          f.appendText(' is from today, such as ');
          appendCodeBlock(f, '2 days ago');
          f.appendText('. It follows the current day, a print or a PDF export keeps the date alone, and a copy still gives the date as written.');
        }),
        name: 'Relative dates',
        render: (setting) => {
          setting.addDropdown((dropdown) => {
            /* eslint-disable perfectionist/sort-objects -- The options are listed in the order a user reads them. */
            dropdown.addOptions({
              [RelativeDateForm.Off]: 'Off',
              [RelativeDateForm.AfterDate]: 'After the date',
              [RelativeDateForm.InPlaceOfDate]: 'In place of the date',
              [RelativeDateForm.Tooltip]: 'In the tooltip only'
            });
            /* eslint-enable perfectionist/sort-objects -- Back to sorted objects. */
            this.bind({ propertyName: 'relativeDateForm', valueComponent: dropdown });
          });
        }
      }),
      this.settingEx({
        desc: 'The most days a date may be from today, before or after, to show how far it is. Past it, only the date shows.',
        name: 'Relative date limit',
        render: (setting) => {
          setting.addText((text) => {
            text.inputEl.type = 'number';
            text.inputEl.min = String(MIN_RELATIVE_DATE_DAYS);
            this.bind({
              componentToPluginSettingsValueConverter: (value) => parseWholeNumber(value, MIN_RELATIVE_DATE_DAYS),
              pluginSettingsToComponentValueConverter: String,
              propertyName: 'relativeDateMaxDays',
              valueComponent: text
            });
          });
        }
      }),
      this.settingEx({
        desc: 'Which notes show relative dates.',
        name: 'Relative date scope',
        render: (setting) => {
          setting.addDropdown((dropdown) => {
            dropdown.addOptions(SCOPE_OPTIONS);
            this.bind({ propertyName: 'relativeDateScope', valueComponent: dropdown });
          });
        }
      }),
      this.settingEx({
        desc: SCOPE_VALUE_DESCRIPTION,
        name: 'Relative date scope value',
        render: (setting) => {
          setting.addText((text) => {
            this.bind({ propertyName: 'relativeDateScopeValue', valueComponent: text });
          });
        },
        visible: () => this.pluginSettingsComponent.settingsState.inputValues.relativeDateScope !== RuleScope.AllNotes
      }),
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('Show a size in bytes, such as ');
          appendCodeBlock(f, '1536000000 B');
          f.appendText(', in the largest binary unit it reaches, ');
          appendCodeBlock(f, '1.43 GiB');
          f.appendText('. A copy still gives the size as written.');
        }),
        name: 'Show sizes in larger units',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldShowSizes', valueComponent: toggle });
          });
        }
      }),
      this.settingEx({
        desc: createFragment((f) => {
          f.appendText('Show a duration in seconds or milliseconds, such as ');
          appendCodeBlock(f, '5400 s');
          f.appendText(', in days, hours, minutes and seconds, ');
          appendCodeBlock(f, '1 h 30 min');
          f.appendText('. A copy still gives the duration as written.');
        }),
        name: 'Show durations in larger units',
        render: (setting) => {
          setting.addToggle((toggle) => {
            this.bind({ propertyName: 'shouldShowDurations', valueComponent: toggle });
          });
        }
      }),
      {
        desc: 'Your own values: a regular expression, the form a match is shown in and the form its copy button copies. Rules run before the presets, in list order, and the first match wins.',
        name: 'Custom rules'
      },
      this.buildRulesList()
    ];
  }

  /**
   * Binds a component to one property of one rule. {@link PluginSettingsTabBase.bind} is keyed on a top-level
   * property, so every rule row binds the whole `customRules` list, reading one field of one rule and writing a new
   * list back.
   *
   * @typeParam RulePropertyName - The rule property the component edits.
   * @param params - The parameters.
   */
  private bindRuleProperty<RulePropertyName extends keyof CustomRule>(params: PluginSettingsTabBindRulePropertyParams<RulePropertyName>): void {
    this.bind({
      componentToPluginSettingsValueConverter: (value: CustomRule[RulePropertyName]): CustomRule[] | ValidationMessageHolder => {
        const rules = this.getRules().map((rule, index) => {
          if (index !== params.index) {
            return rule;
          }
          const copy = createCustomRule(rule);
          copy[params.rulePropertyName] = value;
          return copy;
        });
        const error = getRule(rules, params.index).isEnabled ? compileRulePattern(getRule(rules, params.index)) : null;
        return typeof error === 'string' ? { validationMessage: error } : rules;
      },
      onChanged: params.onChanged ?? noop,
      pluginSettingsToComponentValueConverter: (): CustomRule[RulePropertyName] => getRule(this.getRules(), params.index)[params.rulePropertyName],
      propertyName: 'customRules',
      // The default is the empty list, which has no field to show as a placeholder.
      shouldShowPlaceholderForDefaultValues: false,
      shouldShowValidationMessage: params.shouldShowValidationMessage ?? false,
      valueComponent: params.valueComponent
    });
  }

  /**
   * Builds the page a rule is edited on.
   *
   * @param rule - The rule.
   * @param index - Its position in {@link PluginSettings.customRules}.
   * @returns The page.
   */
  private buildRulePage(rule: CustomRule, index: number): SettingDefinitionPage {
    let previewEl: HTMLElement | null = null;
    const updatePreview = (): void => {
      if (previewEl) {
        renderPreview(previewEl, getRule(this.getRules(), index));
      }
    };
    const createTextRenderer = (rulePropertyName: TextRulePropertyName, placeholder: string): (setting: SettingEx) => void => this.createRuleTextRenderer({ index, onChanged: updatePreview, placeholder, rulePropertyName });

    return {
      displayValue: (): string => rule.isEnabled ? rule.pattern : 'Off',
      items: [
        this.settingEx({ desc: 'What the rule is called in this list.', name: 'Name', render: createTextRenderer('name', 'Order number') }),
        this.settingEx({
          desc: 'Whether the rule runs.',
          name: 'Enabled',
          render: (setting) => {
            setting.addToggle((toggle) => {
              this.bindRuleProperty({ index, onChanged: updatePreview, rulePropertyName: 'isEnabled', valueComponent: toggle });
            });
          }
        }),
        this.settingEx({
          desc: 'A JavaScript regular expression, with named groups such as (?<id>\\d+). A lookbehind is refused, since iOS before 16.4 cannot run it.',
          name: 'Pattern',
          render: createTextRenderer('pattern', String.raw`ORD(?<id>\d+)`)
        }),
        this.settingEx({
          desc: 'Whether a match must not touch a letter, a digit or an underscore on either side.',
          name: 'Whole words only',
          render: (setting) => {
            setting.addToggle((toggle) => {
              this.bindRuleProperty({ index, onChanged: updatePreview, rulePropertyName: 'shouldMatchWholeWords', valueComponent: toggle });
            });
          }
        }),
        this.settingEx({
          desc: 'Whether letter case is ignored.',
          name: 'Ignore case',
          render: (setting) => {
            setting.addToggle((toggle) => {
              this.bindRuleProperty({ index, onChanged: updatePreview, rulePropertyName: 'shouldIgnoreCase', valueComponent: toggle });
            });
          }
        }),
        this.settingEx({
          desc: 'What the reader sees: {name} for a named group, {0} for the whole match, {1} and on for numbered groups. Leave empty to show the text as written.',
          name: 'Show as',
          render: createTextRenderer('showAs', 'Order {id}')
        }),
        this.settingEx({
          desc: 'What the copy button copies, with the same placeholders. Leave empty to copy the text as written. A selection copy always gives the text as written.',
          name: 'Copy as',
          render: createTextRenderer('copyAs', '{id}')
        }),
        this.settingEx({
          desc: 'Which notes the rule applies to.',
          name: 'Scope',
          render: (setting) => {
            setting.addDropdown((dropdown) => {
              dropdown.addOptions(SCOPE_OPTIONS);
              this.bindRuleProperty({ index, rulePropertyName: 'scope', valueComponent: castTo<ValueComponentWithChangeTracking<RuleScope>>(dropdown) });
            });
          }
        }),
        this.settingEx({
          desc: SCOPE_VALUE_DESCRIPTION,
          name: 'Scope value',
          render: createTextRenderer('scopeValue', 'Projects'),
          visible: () => getRule(this.getRules(), index).scope !== RuleScope.AllNotes
        }),
        this.settingEx({
          desc: 'A text to try the rule on. What it matches, shows and copies is listed below.',
          name: 'Sample text',
          render: createTextRenderer('sampleText', 'Shipped ORD12345 today')
        }),
        this.settingEx({
          name: 'Preview',
          render: (setting) => {
            previewEl = setting.descEl;
            updatePreview();
          }
        })
      ],
      name: rule.name || 'Unnamed rule',
      type: 'page'
    };
  }

  /**
   * Builds the list of custom rules.
   *
   * @returns The list.
   */
  private buildRulesList(): SettingDefinitionList {
    const rules = this.getRules();
    return {
      addItem: {
        action: (): void => {
          this.setRules([...rules, createCustomRule()]);
        },
        name: 'Add rule'
      },
      emptyState: 'No custom rules yet.',
      items: rules.map((rule, index) => this.buildRulePage(rule, index)),
      onDelete: (index: number): void => {
        this.setRules(rules.filter((_rule, ruleIndex) => ruleIndex !== index));
      },
      onReorder: (oldIndex: number, newIndex: number): void => {
        const reordered = [...rules];
        reordered.splice(newIndex, 0, ...reordered.splice(oldIndex, 1));
        this.setRules(reordered);
      },
      type: 'list'
    };
  }

  /**
   * Creates the renderer of a text row of a rule page.
   *
   * @param params - The parameters.
   * @returns The renderer.
   */
  private createRuleTextRenderer(params: PluginSettingsTabCreateRuleTextRendererParams): (setting: SettingEx) => void {
    return (setting: SettingEx): void => {
      setting.addText((text) => {
        this.bindRuleProperty({
          index: params.index,
          onChanged: params.onChanged,
          rulePropertyName: params.rulePropertyName,
          shouldShowValidationMessage: params.rulePropertyName === 'pattern',
          valueComponent: text
        });
        text.setPlaceholder(params.placeholder);
      });
    };
  }

  /**
   * Reads the rules as typed, rather than the validated ones, so a rule that fails validation can still be fixed.
   *
   * @returns The rules.
   */
  private getRules(): readonly CustomRule[] {
    return this.pluginSettingsComponent.settingsState.inputValues.customRules;
  }

  /**
   * Replaces the whole list and re-renders the tab, since adding, deleting and reordering change its structure.
   *
   * @param rules - The new list.
   */
  private setRules(rules: readonly CustomRule[]): void {
    invokeAsyncSafely(async () => {
      await this.pluginSettingsComponent.setProperty('customRules', [...rules]);
      this.refresh();
    });
  }
}

/**
 * Reads one rule out of the list. Every index comes from mapping over the list itself, so a miss is impossible.
 *
 * @param rules - The list.
 * @param index - The position to read.
 * @returns The rule.
 */
function getRule(rules: readonly CustomRule[], index: number): CustomRule {
  const rule = rules[index];
  if (!rule) {
    throw new Error(`No rule at index ${String(index)}.`);
  }
  return rule;
}

function parseWholeNumber(value: string, min: number): number | ValidationMessageHolder {
  const count = Number(value.trim());
  return value.trim() !== '' && Number.isSafeInteger(count) && count >= min
    ? count
    : { validationMessage: `Enter a whole number, ${String(min)} or more.` };
}

/**
 * Lists what a rule matches in its sample text, with the forms each match is shown in and copied as.
 *
 * @param el - The element to list them in.
 * @param rule - The rule.
 */
function renderPreview(el: HTMLElement, rule: CustomRule): void {
  el.empty();
  const regExp = compileRulePattern(rule);
  if (typeof regExp === 'string') {
    el.setText(regExp);
    return;
  }
  const matches = findCustomValues(rule.sampleText, [rule]);
  if (matches.length === 0) {
    el.setText(rule.sampleText === '' ? 'Enter a sample text to see what the rule matches.' : 'No match in the sample text that changes how it reads.');
    return;
  }
  for (const match of matches) {
    const lineEl = el.createDiv();
    appendCodeBlock(lineEl, rule.sampleText.slice(match.from, match.to));
    lineEl.appendText(' is shown as ');
    appendCodeBlock(lineEl, match.display);
    lineEl.appendText(' and copied as ');
    appendCodeBlock(lineEl, match.raw);
  }
}
