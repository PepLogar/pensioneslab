// Run the actual page handlers against controlled cache and worker responses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { comparisonContext } from '../src/shared/comparison-context.js';
import { MARKET_RISK_DEFAULTS, marketExposure, marketRiskChoices, MEMORY_OPTIONS, aggregateMarketRuns, returnPaths } from '../src/domain/market-risk.js';
import { budgetAnchor, checkedBudgetPlan } from '../src/shared/budget-plan.js';
import { marketRiskOutput } from '../src/views/market-risk-output.js';
import { parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { decodeScenarioHash } from '../src/shared/share-link.js';
import { scenarioSystemName, isRetro1985Active, FLAGSHIP_RETRO_1985 } from '../src/shared/scenario-labels.js';
import { resultCacheKey, savedWhen } from '../src/shared/result-cache.js';

const source = readFileSync(new URL('../src/pages/riesgo.js', import.meta.url), 'utf8').replace(/^import .*?;$/gm, '');
const base = { firstProblemYear: null, failure: null, firstYear: 2069, fundPath: [11, 12], debtPath: [105, 110],
  debt2070: 110, fund2070: 12, firstPension2070: 2000, firstPensionPaid2070: 1800 };
const agg = aggregateMarketRuns(Array(20).fill(base), base, { paths: returnPaths({ paths: 20 }), sigma: .1 });
const cached = { value: { agg } };

function page(overrides = {}) {
  const elements = {};
  const querySelector = key => elements[key] ??= { value: '', addEventListener(type, cb) { this[type] = cb; } };
  const field = name => querySelector(`[data-rx="${name}"]`);
  field('system').value = 'progressive';
  field('tails').value = 'normal';
  const state = { config: DEFAULT_CONFIG, selectedYear: 2070 };
  let refresh;
  runInNewContext(source, {
    document: { querySelector }, getState: () => state, subscribe: cb => { refresh = cb; }, mountSiteHeader() {},
    comparisonContext, marketExposure, MARKET_RISK_DEFAULTS, MEMORY_OPTIONS, marketRiskChoices, isRetro1985Active, scenarioSystemName, resultCacheKey, savedWhen, formatNum: String,
    readResult: async () => cached, marketRiskOutput: (choice, p) => ({
      choice, agg, breakdown: [choice.key + ' ' + p.sigma], fund: 'fondo', debt: 'deuda'
    }),
    ...overrides
  });
  const control = key => querySelector('[data-rx-' + key + ']');
  return { field, state, refresh, control, edit: querySelector('.gx-controls'), run: control('run').click };
}

function checkEmpty(control) {
  for (const key of ['fund', 'debt', 'summary']) assert.equal(control(key).innerHTML, '');
  for (const key of ['csv', 'svg']) assert.equal(control(key).disabled, true);
  assert.equal(control('rerun').hidden, true);
  assert.equal(control('run').disabled, false);
  assert.match(control('status').textContent, /Ajustes cambiados/);
}

test('Riesgo descarta la caché tardía y conserva el cálculo vigente si solo se cambia el año', async () => {
  let release;
  const delayed = new Promise(resolve => { release = resolve; });
  let first = true;
  const { field, state, refresh, control, edit, run } = page({
    readResult: () => first ? delayed : cached
  });
  const old = run();
  field('system').value = 'funded';
  edit.change();
  checkEmpty(control);
  first = false;
  await run();
  release(cached);
  await old;
  state.selectedYear = 2050;
  refresh();
  assert.match(control('summary').innerHTML, /funded 0\.1/);
  assert.equal(control('csv').disabled, false);
  field('sigma').value = '20';
  edit.input();
  checkEmpty(control);
});

test('Riesgo descarta trayectorias tardías si cambia el escenario de la consola', async () => {
  let started, finish;
  const ready = new Promise(resolve => { started = resolve; });
  const pending = new Promise(resolve => { finish = resolve; });
  const { state, refresh, control, run } = page({
    readResult: async () => null, returnPaths: () => [{}],
    simulateAsync: async () => ({ years: [{ year: 2035, fundedAssetsStart: 1 }] }),
    summarizeMarketRun: r => r, simulateWithRuntime() { started(); return pending; }
  });
  const old = run();
  await ready;
  state.config = { ...DEFAULT_CONFIG, retirementAge: 69 };
  refresh();
  finish({});
  await old;
  checkEmpty(control);
});

test('1985 queda fuera de Riesgo y las alternativas de 2026 siguen disponibles', async () => {
  const { field, state, refresh, control, run } = page();
  field('system').value = 'tu_escenario';
  state.config = validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_RETRO_1985 });
  refresh();
  assert.match(field('system').innerHTML, /value="tu_escenario" disabled/);
  assert.equal(control('unavailable').hidden, false);
  assert.equal(field('system').value, 'progressive');
  await run();
  assert.match(control('summary').innerHTML, /progressive/);
  assert.equal(state.config.retro1985, 1);
  field('system').value = 'tu_escenario';
  await run();
  assert.match(control('status').textContent, /compatible/);
  assert.equal(control('csv').disabled, true);
});

test('parámetros inválidos no llegan a la caché ni se sustituyen silenciosamente', async () => {
  let reads = 0;
  const { field, control, run } = page({ readResult: async () => { reads++; return cached; } });
  for (const [key, value, message] of [
    ['sigma', '45', /volatilidad/], ['sigma', '', /volatilidad/],
    ['paths', '2', /trayectorias/], ['paths', '20.5', /trayectorias/],
    ['seed', '0', /semilla/], ['seed', '4294967296', /semilla/]
  ]) {
    const original = field(key).value;
    field(key).value = value;
    await run();
    assert.match(control('status').textContent, message);
    assert.equal(field(key).value, value);
    assert.equal(control('csv').disabled, true);
    field(key).value = original;
  }
  assert.equal(reads, 0);
  field('sigma').value = '0';
  await run();
  assert.equal(reads, 1);
  assert.match(control('summary').innerHTML, /Primera pensión cobrada/);
  assert.match(control('summary').innerHTML, /Primera pensión reconocida/);
});

test('Riesgo sustituye la caché antigua y distingue muestra, volatilidad cero y ausencia de fondo en pantalla y exportaciones', async () => {
  const old = structuredClone(agg);
  delete old.limitedPaths;
  delete old.limitedYears;
  for (const [fund, sigma] of [[true, 30], [true, 0], [false, 30]]) {
    let calls = 0, summaryKey, saved;
    const outcome = fund ? base : { ...base, fund2070: 0, fundPath: [0, 0] };
    const { field, control, run } = page({
      marketRiskOutput, aggregateMarketRuns, returnPaths,
      readResult: async key => { summaryKey = key; return { value: { agg: old } }; },
      simulateAsync: async () => ({ years: [{ year: 2035, fundedAssetsStart: fund ? 1 : 0 }] }),
      simulateWithRuntime: async () => { calls++; return {}; },
      summarizeMarketRun: () => outcome, saveResult: (key, value) => { saved = value; }
    });
    if (!fund) field('system').value = 'tu_escenario';
    field('sigma').value = String(sigma);
    field('paths').value = '20';
    await run();
    assert.match(summaryKey, /"summary":6/);
    assert.equal(control('status').textContent, '');
    assert.equal(calls, fund ? 20 : 0);
    const output = marketRiskOutput({ key: 'test', label: 'Prueba', config: DEFAULT_CONFIG },
      { ...MARKET_RISK_DEFAULTS, sigma: sigma / 100, paths: 20 }, structuredClone(saved.agg));
    for (const s of [control('summary').innerHTML, output.csv, output.svg]) {
      if (fund) {
        assert.match(s, new RegExp('volatilidad solicitada ' + sigma + '\\s%'));
        assert.match(s, /volatilidad observada .*media .*p\. p\./);
        assert.match(s, /de 880 desviaciones/);
        assert.match(s, /correlación entre años consecutivos/);
        assert.match(s, /Ninguna trayectoria necesitó el límite de pérdida combinada/);
        if (!sigma) assert.match(s, /no calculable/);
      } else {
        assert.equal(saved.agg.sample, null);
        assert.match(s, /Sin exposición al mercado/);
        assert.doesNotMatch(s, /volatilidad observada/);
      }
    }
  }
});

test('un cambio exclusivo de Partidas actualiza los sellos de Riesgo durante y después de leer la caché', async () => {
  let release, reads = 0, text;
  const pending = new Promise(resolve => { release = resolve; });
  const { field, control, state, refresh, run } = page({ Blob, marketRiskOutput,
    readResult: () => { reads++; return pending; },
    saveFile: async ({ make }) => { text = await (await make()).text(); return 'Guardado'; }
  });
  const plan = route => checkedBudgetPlan(state.config, { ...budgetAnchor(state.config), route, rate: .563 });
  field('system').value = 'tu_escenario';
  field('paths').value = '20';
  state.budgetPlan = plan(false);
  const running = run();
  state.budgetPlan = plan(true);
  refresh();
  release(cached);
  await running;
  for (const route of [true, false]) {
    state.budgetPlan = plan(route);
    refresh();
    assert.equal(control('csv').disabled, false);
    await control('csv').click();
    const parsed = await parseImportedModelFile(new TextEncoder().encode(text), 'riesgo.csv');
    assert.equal(parsed.budgetPlan.route, route);
    await control('svg').click();
    const codes = text.match(/#escenario=[\w-]+/g);
    assert.equal(codes.length, 3);
    for (const code of codes) assert.equal(decodeScenarioHash(code, DEFAULT_CONFIG, validateConfig).budgetPlan.route, route);
  }
  assert.equal(reads, 1);
});

test('Riesgo conserva fondos pequeños en la tabla, el abanico y el CSV, incluido el cero real', async () => {
  const value = .009551774493322071;
  const row = { ...base, fund2070: value, fundPath: [0, value] };
  const identical = aggregateMarketRuns(Array(20).fill(row), row, { paths: returnPaths({ paths: 20, sigma: 0 }), sigma: 0 });
  for (const q of [5, 25, 50, 75, 95]) {
    assert.equal(identical.fund2070[q], value);
    assert.equal(identical.fundFan[0][q], 0);
    assert.equal(identical.fundFan[1][q], value);
  }
  let text;
  const { field, control, run } = page({ Blob, marketRiskOutput,
    readResult: async () => ({ value: { agg: identical } }),
    saveFile: async ({ make }) => { text = await (await make()).text(); return 'Guardado'; }
  });
  field('paths').value = '20';
  field('sigma').value = '0';
  await run();
  assert.match(control('summary').innerHTML, /0,00955/);
  const lines = [...control('fund').innerHTML.matchAll(/<path d="([^"]+)"/g)];
  assert.equal(lines.length, 4);
  assert.equal(lines[2][1], lines[3][1], 'sin desviación coinciden la mediana y la línea base');
  await control('csv').click();
  const fundRows = text.split('\n').filter(line => /;fondo(_2070)?_pct_pib;2070;/.test(line));
  assert.equal(fundRows.length, 2);
  for (const line of fundRows) assert.deepEqual(line.split(';').slice(3).map(Number), Array(5).fill(value));
});

test('Riesgo reutiliza las cifras y actualiza los ajustes inactivos del CSV y de los tres enlaces del SVG', async () => {
  let text, release, reads = 0;
  const pending = new Promise(resolve => { release = resolve; });
  const { field, control, state, refresh, run } = page({ Blob, marketRiskOutput,
    readResult: () => { reads++; return pending; },
    saveFile: async ({ make }) => { text = await (await make()).text(); return 'Guardado'; }
  });
  field('system').value = 'tu_escenario';
  field('paths').value = '20';
  const running = run();
  for (const patch of [{ retroOtherSpendingCut: .215 }, { mix: { payg: .2, ndc: .2, funded: .6 }, capitalizationStyle: 'lifecycle-ap7' }]) {
    state.config = validateConfig({ ...state.config, ...patch });
    refresh();
    release(cached);
    await running;
    assert.equal(control('csv').disabled, false);
    await control('csv').click();
    const imported = await parseImportedModelFile(new TextEncoder().encode(text), 'riesgo.csv');
    assert.deepEqual(imported.config, state.config);
    await control('svg').click();
    const codes = text.match(/#escenario=[\w-]+/g);
    assert.equal(codes.length, 3);
    for (const code of codes) assert.deepEqual(decodeScenarioHash(code, DEFAULT_CONFIG, validateConfig).config, state.config);
  }
  assert.equal(reads, 1);
});

test('Riesgo conserva la descarga del clic aunque se cambie el escenario en el selector de archivos', async () => {
  let make;
  const { field, control, edit, run } = page({ marketRiskOutput, Blob, saveFile: async opts => { make = opts.make; return 'Guardado'; } });
  await run();
  await control('csv').click();
  field('sigma').value = '20';
  edit.input();
  assert.match(await make().text(), /Mixto progresivo/);
  checkEmpty(control);
});

test('la caja cautiva sin bonos no se expone a la caída y cuenta también el segundo semestre', () => {
  const config = { ...DEFAULT_CONFIG, capitalizationStyle: 'sovereign-captive', marketShock: -.2 };
  const row = { year: 2035, fundedAssetsStart: 2, captiveHoldingsNominal: 0, captiveSecondHalfHoldingsNominal: 0 };
  const exposure = marketExposure({ years: [row] }, config);
  assert.deepEqual(exposure, { exposed: false, fixed: false, hasFund: true });
  const result = marketRiskOutput({ key: 'test', label: 'Prueba', config }, MARKET_RISK_DEFAULTS, { ...agg, sample: null, exposure });
  for (const output of [result.csv, result.svg, result.breakdown.join(' ')]) {
    assert.match(output, /solo mantiene efectivo/);
    assert.match(output, /sin efecto por falta de exposición/);
  }
  assert.equal(marketExposure({ years: [{ ...row, captiveSecondHalfHoldingsNominal: 1 }] }, config).fixed, true);
  assert.equal(marketExposure({ years: [{ ...row, year: 2036, captiveHoldingsNominal: 1 }] }, config).fixed, false);
});
