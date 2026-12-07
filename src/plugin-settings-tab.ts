import type { ValidationMessageHolder } from '@mnaoumov/obsidian-lib/validation';
import type { SettingDefinitionItem } from 'obsidian';

import { appendCodeBlock } from '@mnaoumov/obsidian-lib/html-element';
import { PluginSettingsTabBase } from '@mnaoumov/obsidian-lib/plugin/plugin-settings-tab';

import type { PluginSettings } from './plugin-settings.ts';

import { AmbiguousSeparator } from './amounts/ambiguous-separator.ts';

const MIN_LONG_NUMBER_DIGITS = 4;

/**
 * The settings tab is declarative: return one definition per row from `getSettingDefinitionItems()` and
 * Obsidian renders them. `bind` wires a component to a settings property in both directions, so there is
 * no read/write plumbing to maintain.
 */
export class PluginSettingsTab extends PluginSettingsTabBase<PluginSettings> {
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
              componentToPluginSettingsValueConverter: parseDigitCount,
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
      })
    ];
  }
}

function parseDigitCount(value: string): number | ValidationMessageHolder {
  const count = Number(value.trim());
  return value.trim() !== '' && Number.isSafeInteger(count) && count >= MIN_LONG_NUMBER_DIGITS
    ? count
    : { validationMessage: `Enter a whole number, ${String(MIN_LONG_NUMBER_DIGITS)} or more.` };
}
