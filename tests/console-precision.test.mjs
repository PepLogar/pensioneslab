import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { readConsoleNumber, ROWS, shown } from '../src/shared/console-rows.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { importModel } from '../src/shared/import-review.js';
import { settingsPatch } from '../src/shared/settings-panel.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';
import { simulate } from '../src/simulation.js';

test('a blank or invalid console number fails the finite check; an explicit zero applies', () => {
  for (const raw of ['', '  ', '-', '1,2.3']) assert.equal(Number.isFinite(readConsoleNumber(raw)), false);
  assert.equal(readConsoleNumber('0'), 0);
  assert.equal(readConsoleNumber('0,4'), 0.4);
  assert.equal(readConsoleNumber('2.5'), 2.5);
});

test('fractional tax surcharges agree in the box, summary, report and import review', async () => {
  const values = { vatSurcharge: 0.4, irpfSurcharge: 2.5, otherTaxSurcharge: 7.125 };
  const config0 = validateConfig(DEFAULT_CONFIG);
  let config = config0;
  const expected = [];
  for (const [key, value] of Object.entries(values)) {
    const row = ROWS.find(r => r.entry.key === key);
    config = validateConfig(settingsPatch(key, value, config));
    assert.equal(config[key], value / 100);
    assert.equal(row.control.read(config), value);
    const text = String(value).replace('.', ',');
    assert.equal(shown(row, config), text);
    expected.push([row.entry.name, 'Sin recargo', '+' + text + ' % sobre lo que se paga hoy']);
  }
  const changes = buildScenarioReport({ config }, simulate(config)).changes.flatMap(group => group.items);
  for (const [name, start, value] of expected) {
    const item = changes.find(i => i.name === name);
    assert.equal(item?.start, start);
    assert.equal(item?.value, value);
  }
  const patch = Object.fromEntries(Object.keys(values).map(key => [key, config[key]]));
  let review;
  await importModel(new TextEncoder().encode(JSON.stringify(patch)), 'recargos.json', {
    readCurrentState: () => ({ config: config0, selectedYear: 2050 }),
    sameConfig: isDeepStrictEqual,
    confirmImport: v => { review = v; return false; },
    replaceWhole: () => assert.fail('cancelled preview must not modify the scenario')
  });
  for (const item of expected) assert.deepEqual(review.changes.find(([name]) => name === item[0]), item);
});

test('un 77,4 % y el IPC menos 0,04 puntos coinciden en la consola, el informe y la vista previa', async () => {
  const start = validateConfig(DEFAULT_CONFIG);
  const input = {
    ...settingsPatch('replacementRate', 77.4, start),
    ...settingsPatch('pensionRevaluationRate', -.04, start),
    ...settingsPatch('paymentAdjustments', .004, start),
    ...settingsPatch('productivityGrowth', .004, start),
    // The calibrated share reads 33.89 but is not exactly that number.
    taxRevenueGDP: .3389
  };
  const config = validateConfig({ ...start, ...input });
  assert.equal(config.replacementRate, .774);
  assert.equal(config.pensionRevaluationRate, -.0004);
  const first = ROWS.find(r => r.entry.key === 'replacementRate');
  const rise = ROWS.find(r => r.entry.key === 'pensionRevaluationRate');
  const tax = ROWS.find(r => r.entry.key === 'taxRevenueGDP');
  assert.equal(shown(first, config), '77,4');
  assert.equal(shown(rise, config), '−0,04');
  assert.notEqual(shown(tax, start, config), shown(tax, config, start));
  const report = buildScenarioReport({ config }, simulate(config));
  const items = report.changes.flatMap(group => group.items);
  const change = row => items.find(i => i.name === row.entry.name);
  assert.notEqual(change(tax).start, change(tax).value);
  assert.equal(change(first).value, '77,4 % del sueldo');
  assert.equal(change(rise).value, '0,04 puntos menos que los precios, cada año');
  assert.ok(report.calendars[0].rows[0].includes('0,004'));
  const before = { config: start, selectedYear: 2042 };
  let preview;
  await importModel(new TextEncoder().encode(JSON.stringify(input)), 'prueba.json', {
    readCurrentState: () => before, sameConfig: isDeepStrictEqual,
    confirmImport: proposal => { preview = proposal; return false; },
    replaceWhole: () => assert.fail('cancelar no debe aplicar el escenario')
  });
  assert.doesNotMatch(JSON.stringify(preview.changes), /cambios internos|cpi-points/);
  for (const row of [first, rise]) {
    const { name, start, value } = change(row);
    assert.deepEqual(preview.changes.find(([label]) => label === name), [name, start, value]);
  }
});

test('la precisión de la casilla es independiente del paso y se conserva la referencia al volver', () => {
  const initial = validateConfig(DEFAULT_CONFIG);
  const values = { contributionRate: .001, pensionRevaluationRate: -.0001, paymentAdjustments: .004,
    realReturn: 2.535, feeRate: .004, productivityGrowth: .004, entrantGrowth: -.003, longevityGain: .001,
    transitionTargetFunded: 65.1245, automationRedeployment: 99.87, lafferExemptContribution: .004 };
  for (const [key, value] of Object.entries(values)) {
    const row = ROWS.find(r => r.entry.key === key);
    const config = validateConfig({ ...initial, ...row.control.write(value, initial) });
    assert.equal(row.control.read(config), value, key);
    assert.equal(shown(row, config), String(value).replace('.', ',').replace('-', '−'), key);
    assert.deepEqual(row.control.write(row.control.read(initial), config)[key], initial[key], key);
  }
  assert.equal(settingsPatch('productivityGrowth', .004, initial).realWageGrowth, .00004);
  const rise = ROWS.find(r => r.entry.key === 'pensionRevaluationRate');
  const fixed = { ...initial, pensionRevaluationMode: 'manual', pensionRevaluationRate: .0196, inflationRate: .02 };
  assert.equal(rise.control.read(fixed), -.04);
  assert.equal(shown(rise, fixed), '1,96 % nominal fijo al año');
  assert.equal(shown(rise, { ...fixed, pensionRevaluationRate: .02 }), '2 % nominal fijo al año');
  assert.deepEqual(settingsPatch('pensionRevaluationRate', 0, fixed), { pensionRevaluationMode: 'cpi', pensionRevaluationRate: 0 });
});
