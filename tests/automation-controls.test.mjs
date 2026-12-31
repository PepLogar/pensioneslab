import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { ROWS, splitRows, EXTRA_CONTROLS, hintOf } from '../src/shared/console-rows.js';
import { settingEntry, settingHelp, SETTING_NEEDS, searchCatalog } from '../src/shared/settings-catalog.js';
import { describeScenarioStatus } from '../src/shared/scenario-labels.js';
import { limitDefs } from '../src/shared/lab-controls.js';

test('la escala heredada se conserva sin aparecer como ajuste, cambio ni condición de otro control', () => {
  const key = 'paradigmDividendScale';
  const restored = validateConfig({ ...DEFAULT_CONFIG, [key]: .35 });
  assert.equal(restored[key], .35);
  assert.equal(settingEntry(key), null);
  assert.equal(settingHelp(key), null);
  assert.equal(SETTING_NEEDS[key], undefined);
  assert.ok(!ROWS.some(row => row.entry.key === key));
  assert.deepEqual(searchCatalog('dividendo ciudadano'), []);
  assert.deepEqual(describeScenarioStatus(restored, DEFAULT_CONFIG), describeScenarioStatus(DEFAULT_CONFIG, DEFAULT_CONFIG));
  assert.deepEqual(splitRows(ROWS, restored), splitRows(ROWS, DEFAULT_CONFIG));
});

test('la automatización conserva los tres regímenes financieros y la pensión se compara con el salario efectivo', () => {
  const regime = EXTRA_CONTROLS.automationRegime;
  assert.deepEqual(regime.options.map(([id]) => id), ['status-quo-payroll', 'robot-tax-payg', 'capital-boom-dividend']);
  const saved = validateConfig({ ...DEFAULT_CONFIG, aiAutomationShare: .2, ...regime.write('capital-boom-dividend') });
  assert.equal(regime.read(saved), 'capital-boom-dividend');
  assert.match(regime.options[2][1], /rentabilidad del capital/i);
  const item = describeScenarioStatus(saved, DEFAULT_CONFIG).customItems.find(change => change.id === 'ai');
  assert.match(item.label, /rentabilidad del capital/i);
  const limit = limitDefs.find(d => d.key === 'minReplacementRate');
  assert.equal(limit.label, 'Pensión mínima de jubilación');
  assert.match(limit.hint, /salario efectivo por persona/);
  const floor = hintOf('pensionAdequacyFloor');
  assert.match(floor, /salario efectivo por persona/);
  assert.doesNotMatch([item.label, ...regime.options.map(([, title]) => title), regime.hint, floor, limit.hint].join(' '), /dividendo|fondo ciudadano/i);
  assert.match(hintOf('realReturn'), /fondo común/i);
  assert.match(hintOf('realReturn'), /cartera de dividendos/i);
});
