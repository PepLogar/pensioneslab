// «Sensibilidad» (sensibilidad.html): every assumption it moves is a setting of the catalogue, its variants sit
// around the scenario's value inside the setting's range, and the ranking puts the largest change first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as sensitivity from '../src/domain/sensitivity.js';
import { num as formatNum } from '../src/shared/number-format.js';
import { scenarioSystemName } from '../src/shared/scenario-labels.js';
import { exportStamp, stampLine, stampCommentLines } from '../src/shared/citation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { settingEntry } from '../src/shared/settings-catalog.js';
import { SENSITIVITY, variants, rankEffects, sensitivityValue, sensitivityStep } from '../src/domain/sensitivity.js';
import { tornadoSvg } from '../src/views/tornado-svg.js';

test('each assumption is a setting, and its variants are valid scenarios around the open one', () => {
  assert.equal(new Set(SENSITIVITY.map(s => s.id)).size, SENSITIVITY.length);
  for (const item of SENSITIVITY) {
    assert.ok(settingEntry(item.key), `${item.key} is in the catalogue`);
    const vs = variants(item, DEFAULT_CONFIG);
    if (item.key === 'transitionTargetFunded') {
      assert.deepEqual(vs, []);
      assert.equal(variants(item, { ...DEFAULT_CONFIG, system: 'mixed', transitionMode: 'salary-bands' }).length, 2);
      continue;
    }
    assert.ok(vs.length >= 1 && vs.length <= 2, item.id);
    for (const v of vs) {
      assert.notEqual(v.value, DEFAULT_CONFIG[item.key], `${item.id}: a variant differs from the scenario`);
      assert.doesNotThrow(() => validateConfig({ ...DEFAULT_CONFIG, ...v.patch }), item.id);
    }
  }
  // A switch gives its other value; a step stops at the edge of its range.
  assert.deepEqual(variants(SENSITIVITY.find(s => s.key === 'stressPremium'), DEFAULT_CONFIG).map(v => v.value), [1]);
  assert.deepEqual(variants(SENSITIVITY.find(s => s.key === 'longevityGain'), DEFAULT_CONFIG).map(v => v.value), [0.3]);
  assert.deepEqual(Object.keys(variants(SENSITIVITY[0], DEFAULT_CONFIG)[0].patch), ['productivityGrowth', 'realWageGrowth']);
});

test('productividad y salario conservan la diferencia y comparten el paso efectivo hasta el primer límite', () => {
  const item = SENSITIVITY.find(s => s.id === 'productividad');
  const scenario = (p, w) => validateConfig({ ...DEFAULT_CONFIG, productivityGrowth: p, realWageGrowth: w });
  const steps = (p, w) => {
    const base = scenario(p, w);
    const runs = variants(item, base);
    for (const { patch } of runs) {
      validateConfig({ ...base, ...patch });
      assert.ok(Math.abs((patch.productivityGrowth - patch.realWageGrowth) - (p - w)) < 1e-10);
    }
    return runs.map(({ patch }) => [patch.productivityGrowth, patch.realWageGrowth]);
  };
  assert.deepEqual(steps(0, -.01), [[-.005, -.015], [.005, -.005]]);
  assert.deepEqual(steps(.009, -.019), [[.008, -.02], [.01, -.018]]);
  assert.deepEqual(steps(.01, 0), [[.005, -.005]]);
  assert.deepEqual(steps(.01, -.02), []);
  assert.deepEqual(steps(.04, .03), [[.035, .025]]);
  assert.deepEqual(steps(-.02, -.02), [[-.015, -.015]]);
  const base = scenario(0, .014);
  const up = variants(item, base).at(-1);
  assert.equal(sensitivityValue(item, base), 'Productividad 0 %, salario 1,4 %');
  assert.equal(sensitivityValue(item, up.patch), 'Productividad 0,1 %, salario 1,5 %');
  assert.equal(sensitivityStep(item, base, up), '+0,1 p. p.');
});

test('the ranking: largest change in debt first, then in the year it breaks; idle ones flagged', () => {
  const base = { debt2070: 100, breakYear: 2050, pension2050: 60, gap2050: 3 };
  const m = (debt2070, breakYear = 2050) => ({ debt2070, breakYear, pension2050: 60, gap2050: 3 });
  const rows = rankEffects(base, [
    { item: { id: 'a' }, runs: [{ value: 1, m: m(110) }] },
    { item: { id: 'b' }, runs: [{ value: 1, m: m(70) }, { value: 2, m: m(120) }] },
    { item: { id: 'c' }, runs: [{ value: 1, m: m(100, 2045) }] },
    { item: { id: 'd' }, runs: [{ value: 1, m: m(100) }] }
  ]);
  assert.deepEqual(rows.map(r => r.item.id), ['b', 'a', 'c', 'd']);
  assert.deepEqual(rows.map(r => r.idle), [false, false, false, true]);
  assert.equal(rows[2].effects[0].delta.breakYear, -5);
});

test('aguanta hasta 2070 solo se conoce la diferencia mínima en los dos sentidos', () => {
  const base = { debt2070: 110, breakYear: 2049, pension2050: 45, gap2050: 1 };
  const compare = (from, to) => rankEffects({ ...base, breakYear: from }, [{ runs: [{ m: { ...base, breakYear: to } }] }])[0];
  for (const [from, to, bound] of [[2049, null, 22], [null, 2049, -22], [2070, null, 1], [null, null, null]]) {
    const row = compare(from, to);
    assert.equal(row.effects[0].delta.breakYear, null);
    assert.equal(row.effects[0].breakBound, bound);
    assert.equal(row.idle, bound == null);
  }
  assert.equal(compare(2049, 2050).effects[0].delta.breakYear, 1);
});

test('the tornado is a standalone SVG with a bar per variant', () => {
  const svg = tornadoSvg([{ label: 'Interés', base: 277, bars: [{ value: 206, text: '0,4 %', low: true }, { value: 389, text: '2,4 %', low: false }] }],
    { title: 'Qué supuesto decide', axis: '% del PIB', stamp: ['sello'], desc: 'cita' });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.equal((svg.match(/<rect [^>]*fill-opacity/g) ?? []).length, 2);
  assert.match(svg, /<desc>cita<\/desc>/);
});

test('el tornado separa barras y etiquetas hacia el mismo lado aunque las dos variantes bajen el plazo', () => {
  for (const [base, years] of [[2042, [2052, 2048]], [2058, [2052, 2048]], [2042, [2052, 2052]]]) {
    const bars = years.map((value, i) => ({ value, text: ['7 años', '12 años'][i], low: true }));
    const svg = tornadoSvg([{ label: 'Plazo', base, bars }], { title: 'Ruptura', axis: 'año', horizon: 2070 });
    const rects = [...svg.matchAll(/<rect x="[^"]+" y="([^"]+)" width="[^"]+" height="([^"]+)"/g)];
    assert.equal(rects.length, 2);
    assert.ok(Number(rects[0][1]) + Number(rects[0][2]) < Number(rects[1][1]));
    const labels = [...svg.matchAll(/<text x="[^"]+" y="([^"]+)" [^>]+>(7|12) años<\/text>/g)];
    assert.equal(labels.length, 2);
    assert.notEqual(labels[0][1], labels[1][1]);
  }
});

test('desde fuera del intervalo se avanza a lo sumo un paso y al alcanzar el borde se muestra el cambio efectivo', () => {
  for (const [key, start, levels, steps] of [
    ['realReturn', -.05, [-.04], ['+1 p. p.']],
    ['realReturn', .08, [.07], ['−1 p. p.']],
    ['entrantGrowth', -.02, [-.015], ['+0,5 p. p.']],
    ['entrantGrowth', .02, [.015], ['−0,5 p. p.']],
    ['realReturn', .058, [.048, .06], ['−1 p. p.', '+0,2 p. p.']],
    ['longevityGain', .75, [.45, .8], ['−0,3 años/año', '+0,05 años/año']],
    ['riskPremiumAt10pp', .008, [.004, .01], ['−40 pb', '+20 pb']],
    ['riskPremiumAt10pp', 0, [], []]
  ]) {
    const item = SENSITIVITY.find(i => i.key === key);
    const config = validateConfig({ ...DEFAULT_CONFIG, [key]: start });
    const runs = variants(item, config);
    assert.deepEqual(runs.map(r => r.value), levels, key);
    assert.deepEqual(runs.map(r => sensitivityStep(item, config, r)), steps, key);
    for (const { patch } of runs) validateConfig({ ...config, ...patch });
  }
  for (const item of SENSITIVITY.filter(i => i.kind === 'set' || i.kind === 'flip')) {
    const expected = item.kind === 'flip' ? [DEFAULT_CONFIG[item.key] ? 0 : 1] : [item.low, item.high];
    const runs = variants(item, DEFAULT_CONFIG);
    assert.deepEqual(runs.map(r => r.value), expected.filter(n => n !== DEFAULT_CONFIG[item.key]));
    for (const run of runs) assert.equal(sensitivityStep(item, DEFAULT_CONFIG, run), item.show(run.value));
  }
});

async function renderSensitivity(config, jobs, base, ms) {
  const source = readFileSync(new URL('../src/pages/sensibilidad.js', import.meta.url), 'utf8').replace(/^import .*?;$/gm, '');
  const elements = {}, files = {};
  const node = k => elements[k] ??= { value: 'debt2070', addEventListener(e, fn) { this[e] = fn; } };
  runInNewContext(source, {
    ...sensitivity, SENSITIVITY: jobs, formatNum, tornadoSvg, scenarioSystemName, stampLine, stampCommentLines, exportStamp, Blob,
    getState: () => ({ config }), subscribe() {}, document: { querySelector: node }, mountSiteHeader() {},
    resultCacheKey: () => '', savedWhen: () => 'hoy', saveFile: async ({ ext, make }) => { files[ext] = await make().text(); },
    readResult: async () => ({ value: { base, ms } })
  });
  await new Promise(resolve => setImmediate(resolve));
  const el = key => node('[data-sx-' + key + ']');
  return { files, el };
}

test('la tabla y el SVG distinguen niveles cercanos y el CSV conserva primas positivas pequeñas', async () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, system: 'funded', transitionMode: 'none', riskPremiumAt10pp: .000003, riskDebtThreshold: .6 });
  const item = SENSITIVITY.find(i => i.id === 'prima');
  const base = { debt2070: 359.1206, breakYear: 2049, pension2050: 62, gap2050: 1 };
  const { files, el } = await renderSensitivity(config, [item], base, [358.8675, 359.374].map(debt2070 => ({ ...base, debt2070 })));
  await el('csv').click();
  await el('svg').click();
  for (const level of ['358,9', '359,1', '359,4']) {
    assert.ok(el('table').innerHTML.includes(level));
    assert.ok(files['.svg'].includes(level));
  }
  for (const label of ['0,015 pb', '0,03 pb', '0,045 pb']) assert.ok(el('table').innerHTML.includes(label));
  const rows = files['.csv'].split('\n').filter(line => line.includes(';riskPremiumAt10pp;'));
  assert.deepEqual(rows.map(row => row.split(';').slice(-4, -2).map(Number)), [[.000003, .0000015], [.000003, .0000045]]);
});

test('la página, el CSV y el SVG identifican los pasos acortados y la prima sin variante', async () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, system: 'funded', riskPremiumAt10pp: 0, realReturn: .058 });
  const base = { debt2070: 160, breakYear: 2049, pension2050: 62, gap2050: 1 };
  const jobs = ['rentabilidad', 'prima', 'prima-crisis'].map(id => SENSITIVITY.find(item => item.id === id));
  const rows = rankEffects(base, [{ item: jobs[1], runs: [] }]);
  assert.equal(rows[0].idle, false);
  const { files, el } = await renderSensitivity(config, jobs, base, [{ ...base, debt2070: 170, breakYear: null }, { ...base, debt2070: 159 }, base]);
  assert.match(el('idle').textContent, /Sin evaluar · Prima por deuda.*0 pb.*Sin efecto en las seis medidas/);
  assert.match(el('table').innerHTML, /\+0,2 p\. p\./);
  await el('csv').click();
  await el('svg').click();
  for (const ext of ['.csv', '.svg']) {
    assert.match(files[ext], /Sin evaluar · Prima por deuda/);
    assert.match(files[ext], /\+0,2 p\. p\./);
  }
  assert.doesNotMatch(files['.csv'], /;riskPremiumAt10pp;/);
  assert.match(files['.csv'], /;realReturn;.*;6 %;.*;\+0,2 p\. p\.;;;;;;0\.058;0\.06;;$/m);
  el('metric').value = 'breakYear';
  el('metric').change();
  assert.match(el('table').innerHTML, /Aguanta hasta 2070.*al menos 22 años más/);
  const censored = files['.csv'].split('\n').find(line => line.includes(';realReturn;') && line.includes('al menos 22 años más'));
  assert.ok(censored);
  assert.deepEqual(censored.split(';').slice(7, 9), ['', '']);
  assert.equal(el('svg').disabled, false);
  await el('svg').click();
  assert.match(files['.svg'], /aguanta hasta 2070/);
  assert.doesNotMatch(files['.svg'], /→ 2071/);
  el('metric').value = 'gap2050';
  el('metric').change();
  assert.equal(el('svg').disabled, true, 'evita exportar una línea de base falsa al faltar barras');
});

test('1985 separa los supuestos que no aplican de los que se evalúan con resultado cero', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, system: 'mixed', retro1985: 1, transitionMode: 'pension-runoff' });
  const steps = key => variants(SENSITIVITY.find(item => item.key === key), config);
  for (const key of ['airefShortRunEmployment', 'europop2023', 'retirementAgeExitPath', 'retirementDelayEmployment', 'stressPremium']) {
    assert.deepEqual(steps(key), [], key);
  }
  assert.deepEqual(steps('spendingAdaptation').map(v => v.value), [0]);
});

test('4.2.21 · controles pendientes se omiten hasta que puedan actuar', () => {
  const jobs = SENSITIVITY.map(i => sensitivity.sensitivityJob(i, DEFAULT_CONFIG));
  const pending = jobs.filter(j => j.pending);
  assert.equal(pending.reduce((n,j) => n + variants(j.item, DEFAULT_CONFIG).length, 0), 12);
  assert.ok(pending.every(j => !j.runs.length));
  const rate = pending.find(j => j.item.key === 'realReturn').item;
  assert.equal(sensitivity.sensitivityJob(rate, { ...DEFAULT_CONFIG, fundedExtraContribution: .01 }).runs.length, 2);
});
