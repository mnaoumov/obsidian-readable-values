import type { PluginSettingsComponentBase } from '@mnaoumov/obsidian-lib/components/plugin-settings-component';
import type { ValidationMessageHolder } from '@mnaoumov/obsidian-lib/validation';
import type {
  Plugin,
  SettingDefinition,
  SettingDefinitionItem,
  SettingDefinitionList,
  SettingDefinitionPage,
  SettingGroup
} from 'obsidian';

import { PluginSettingsTabBase } from '@mnaoumov/obsidian-lib/plugin/plugin-settings-tab';
import { SettingEx } from '@mnaoumov/obsidian-lib/setting-ex';
import { noopAsync } from '@mnaoumov/typescript-lib/function';
import { castTo } from '@mnaoumov/typescript-lib/object-utils';
import { waitForAllAsyncOperations } from '@mnaoumov/typescript-test-toolkit/async-operation-tracking';
import { strictProxy } from '@mnaoumov/typescript-test-toolkit/strict-proxy';
import { App } from 'obsidian-test-mocks/obsidian';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import type { CustomRule } from './custom-rules/custom-rule.ts';

import {
  createCustomRule,
  RuleScope
} from './custom-rules/custom-rule.ts';
import { PluginSettingsTab } from './plugin-settings-tab.ts';
import { PluginSettings } from './plugin-settings.ts';

/**
 * The parts of a `bind` call this test reads back.
 */
interface CapturedBinding {
  readonly componentToPluginSettingsValueConverter?: (value: unknown) => unknown;
  readonly onChanged?: () => void;
  readonly pluginSettingsToComponentValueConverter?: (value: unknown) => unknown;
  readonly propertyName: string;
  readonly shouldShowValidationMessage?: boolean;
}

/**
 * The rule fields, in the order their rows bind them.
 */
const RULE_ROW_ORDER: (keyof CustomRule)[] = [
  'name',
  'isEnabled',
  'pattern',
  'shouldMatchWholeWords',
  'shouldIgnoreCase',
  'showAs',
  'copyAs',
  'scope',
  'scopeValue',
  'sampleText'
];

let inputValues: PluginSettings;
let setProperty: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  inputValues = new PluginSettings();
  setProperty = vi.fn(() => Promise.resolve(''));
  vi.spyOn(PluginSettingsTabBase.prototype, 'bind').mockImplementation((params) => params.valueComponent);
  vi.spyOn(PluginSettingsTab.prototype, 'refresh').mockImplementation(() => undefined);
});

describe('PluginSettingsTab relative dates', () => {
  it('asks for a scope value only when the scope needs one', () => {
    function isScopeValueVisible(): unknown {
      const definition = createTab().getSettingDefinitions().find((item) => 'name' in item && item.name === 'Relative date scope value');
      return definition && 'visible' in definition && typeof definition.visible === 'function' ? definition.visible() : undefined;
    }
    expect(isScopeValueVisible()).toBe(false);
    inputValues.relativeDateScope = RuleScope.Folder;
    expect(isScopeValueVisible()).toBe(true);
  });
});

describe('PluginSettingsTab custom rules', () => {
  it('says so when there are no rules', () => {
    expect(rulesList(createTab()).emptyState).toBe('No custom rules yet.');
    expect(rulePages(createTab())).toEqual([]);
  });

  it('names each rule\'s page and shows its pattern, or that it is off, on its row', () => {
    inputValues.customRules = [
      createCustomRule({ name: 'Orders', pattern: 'ORD\\d+' }),
      createCustomRule({ isEnabled: false })
    ];
    const pages = rulePages(createTab());
    expect(pages.map((page) => page.name)).toEqual(['Orders', 'Unnamed rule']);
    expect(pages.map((page) => displayValueOf(page))).toEqual(['ORD\\d+', 'Off']);
  });

  it('adds, deletes and reorders rules, then redraws the tab', async () => {
    inputValues.customRules = [createCustomRule({ name: 'A' }), createCustomRule({ name: 'B' }), createCustomRule({ name: 'C' })];
    const tab = createTab();

    rulesList(tab).addItem?.action(castTo<HTMLElement>(null));
    await waitForAllAsyncOperations();
    expect(lastSavedNames()).toEqual(['A', 'B', 'C', '']);

    rulesList(tab).onDelete?.(1);
    await waitForAllAsyncOperations();
    expect(lastSavedNames()).toEqual(['A', 'C']);

    rulesList(tab).onReorder?.(2, 0);
    await waitForAllAsyncOperations();
    expect(lastSavedNames()).toEqual(['C', 'A', 'B']);
    expect(vi.mocked(PluginSettingsTab.prototype.refresh)).toHaveBeenCalledTimes(3);
  });

  it('reads and writes one field of one rule, leaving the others alone', () => {
    inputValues.customRules = [createCustomRule({ name: 'A' }), createCustomRule({ name: 'B', pattern: 'b' })];
    renderRows(createTab());

    expect(ruleBinding(1, 'name').pluginSettingsToComponentValueConverter?.(null)).toBe('B');
    const written = castTo<CustomRule[]>(ruleBinding(1, 'name').componentToPluginSettingsValueConverter?.('Beta'));
    expect(written.map((rule) => rule.name)).toEqual(['A', 'Beta']);
    expect(written[1]?.pattern).toBe('b');
  });

  it('refuses a pattern that cannot be used while the rule is on, and shows why on the pattern row only', () => {
    inputValues.customRules = [createCustomRule({ pattern: 'a' }), createCustomRule({ isEnabled: false })];
    renderRows(createTab());

    const refused = castTo<ValidationMessageHolder>(ruleBinding(0, 'pattern').componentToPluginSettingsValueConverter?.('('));
    expect(refused.validationMessage).toMatch(/^Not a valid regular expression/u);
    expect(ruleBinding(1, 'pattern').componentToPluginSettingsValueConverter?.('(')).toEqual([inputValues.customRules[0], expect.objectContaining({ pattern: '(' })]);
    expect(ruleBinding(0, 'pattern').shouldShowValidationMessage).toBe(true);
    expect(ruleBinding(0, 'name').shouldShowValidationMessage).toBe(false);
    expect(ruleBinding(0, 'scope').shouldShowValidationMessage).toBe(false);
  });

  it('refuses to read a rule that is no longer there', () => {
    inputValues.customRules = [createCustomRule()];
    renderRows(createTab());
    const read = ruleBinding(0, 'name').pluginSettingsToComponentValueConverter;
    inputValues.customRules = [];
    expect(() => read?.(null)).toThrow('No rule at index 0.');
  });

  it('shows the scope value only for a scoped rule', () => {
    const rule = createCustomRule();
    inputValues.customRules = [rule];
    const row = ruleRow(createTab(), 'Scope value');
    expect(isRowVisible(row)).toBe(false);
    rule.scope = RuleScope.Tag;
    expect(isRowVisible(row)).toBe(true);
  });

  it('previews what the rule matches in its sample text, and redraws it after a change', () => {
    const rule = createCustomRule({ copyAs: '{id}', pattern: String.raw`ORD(?<id>\d+)`, sampleText: 'Shipped ORD42 and ORD7', showAs: 'Order {id}' });
    inputValues.customRules = [rule];
    const preview = renderRows(createTab()).get('Preview')?.descEl ?? createDiv();

    expect([...preview.children].map((lineEl) => lineEl.textContent)).toEqual([
      'ORD42 is shown as Order 42 and copied as 42',
      'ORD7 is shown as Order 7 and copied as 7'
    ]);

    rule.sampleText = 'Nothing here';
    ruleBinding(0, 'sampleText').onChanged?.();
    expect(preview.textContent).toBe('No match in the sample text that changes how it reads.');

    rule.sampleText = '';
    ruleBinding(0, 'isEnabled').onChanged?.();
    expect(preview.textContent).toBe('Enter a sample text to see what the rule matches.');

    rule.pattern = '';
    ruleBinding(0, 'shouldIgnoreCase').onChanged?.();
    expect(preview.textContent).toBe('Enter a pattern.');
  });

  it('draws no preview before its row is rendered', () => {
    inputValues.customRules = [createCustomRule()];
    renderRows(createTab(), (row) => row.name !== 'Preview');
    expect(() => {
      ruleBinding(0, 'shouldMatchWholeWords').onChanged?.();
    }).not.toThrow();
  });
});

function boundCalls(): CapturedBinding[] {
  return vi.mocked(PluginSettingsTabBase.prototype.bind).mock.calls
    .map((call) => castTo<CapturedBinding>(call[0]))
    .filter((params) => params.propertyName === 'customRules');
}

function createTab(): PluginSettingsTab {
  const validationMessages = castTo<Record<string, string>>({});
  const pluginSettingsComponent = strictProxy<PluginSettingsComponentBase<PluginSettings>>({
    defaultSettings: new PluginSettings(),
    on: vi.fn().mockReturnValue({ asyncEventSource: { offref: vi.fn() } }),
    revalidate: vi.fn(() => Promise.resolve(validationMessages)),
    saveToFile: vi.fn(() => noopAsync()),
    setProperty: castTo<PluginSettingsComponentBase<PluginSettings>['setProperty']>(setProperty),
    get settings() {
      return inputValues;
    },
    get settingsState() {
      return { effectiveValues: inputValues, inputValues, validationMessages };
    }
  });
  return new PluginSettingsTab({
    plugin: strictProxy<Plugin>({ app: App.createConfigured__().asOriginalType__(), manifest: { id: 'readable-values' } }),
    pluginName: 'Readable Values',
    pluginSettingsComponent
  });
}

function displayValueOf(page: SettingDefinitionPage): string {
  const { displayValue } = page;
  return typeof displayValue === 'function' ? displayValue() : displayValue ?? '';
}

function flattenRows(items: SettingDefinitionItem[]): SettingDefinition[] {
  return items.flatMap((item) => 'items' in item ? flattenRows(castTo<SettingDefinitionItem[]>(item.items ?? [])) : [castTo<SettingDefinition>(item)]);
}

function isRowVisible(row: SettingDefinition): boolean {
  const { visible } = row;
  return typeof visible === 'function' ? visible() : visible ?? true;
}

function lastSavedNames(): string[] {
  const call = setProperty.mock.calls.at(-1);
  return castTo<CustomRule[]>(call?.[1]).map((rule) => rule.name);
}

function renderRows(tab: PluginSettingsTab, shouldRender: (row: SettingDefinition) => boolean = () => true): Map<string, SettingEx> {
  const settings = new Map<string, SettingEx>();
  for (const row of flattenRows(tab.getSettingDefinitions())) {
    if (!('render' in row && shouldRender(row))) {
      continue;
    }

    const setting = new SettingEx(tab.containerEl);
    row.render(setting, castTo<SettingGroup>(null));
    settings.set(row.name, setting);
  }
  return settings;
}

function ruleBinding(index: number, rulePropertyName: keyof CustomRule): CapturedBinding {
  const rowCount = RULE_ROW_ORDER.length;
  const calls = boundCalls();
  // Each render pass binds every rule once, so the last pass is the one the test means.
  const lastPassStart = calls.length - inputValues.customRules.length * rowCount;
  const binding = calls[lastPassStart + index * rowCount + RULE_ROW_ORDER.indexOf(rulePropertyName)];
  if (!binding) {
    throw new Error(`No binding for rule ${String(index)} property ${rulePropertyName}.`);
  }
  return binding;
}

function rulePages(tab: PluginSettingsTab): SettingDefinitionPage[] {
  return castTo<SettingDefinitionPage[]>(rulesList(tab).items ?? []);
}

function ruleRow(tab: PluginSettingsTab, name: string): SettingDefinition {
  const row = castTo<SettingDefinition[]>(rulePages(tab)[0]?.items ?? []).find((candidate) => candidate.name === name);
  if (!row) {
    throw new Error(`No rule row named ${name}.`);
  }
  return row;
}

function rulesList(tab: PluginSettingsTab): SettingDefinitionList {
  return castTo<SettingDefinitionList>(tab.getSettingDefinitions().find((item) => 'type' in item && item.type === 'list'));
}
