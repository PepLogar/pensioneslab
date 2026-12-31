import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { chartLines, VARIABLES } from '../src/domain/chart-data.js';
import { summarizeMarketRun } from '../src/domain/market-risk.js';
import { dictionaryCSV, longSeriesCSV } from '../src/domain/series-dictionary.js';
import { chartSvg } from '../src/views/chart-svg.js';

const award = 'pension_publica_de_las_altas';
const graph = (result, from, to, variable = award, view = 'native') => chartLines(
  [{ key: 's', label: 'Reparto', result }], { variables: [variable], systems: ['s'], from, to, view });
const draw = (data, options) => chartSvg(data, { title: 'Prueba', systemOrder: ['s'], ...options });
const ticks = svg => [...svg.matchAll(/<text x="([\d.]+)"[^>]*text-anchor="middle">(\d+)<\/text>/g)]
  .map(([, x, year]) => ({ x: Number(x), year: Number(year) }));
const csv = result => longSeriesCSV([{ key: 's', result }]).split('\n').filter(row => row.includes(';' + award + ';'));

test('el retraso de cinco años deja la media sin dato hasta las primeras altas', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, retirementAge: 70, retirementAgeStepYears: 0 });
  const result = simulate(config);
  const first = result.years.find(p => p.newRetirementAwards > 0);
  assert.equal(first.year, 2032);
  const data = graph(result, 2026, 2032);
  const points = data.lines[0].points;
  assert.ok(points.slice(0, 6).every(([, v]) => v === null));
  assert.equal(points[6][1], first.newAwardPublicAnnual);
  assert.ok(points[6][1] > 0);
  const rows = csv(result);
  assert.ok(rows.slice(0, 6).every(row => row.endsWith(';;EUR_2026')));
  assert.equal(rows[6], `2032;s;${award};${first.newAwardPublicAnnual};EUR_2026`);
  const svg = draw(data);
  assert.equal((svg.match(/<circle /g) ?? []).length, 1);
  assert.match(svg, /<circle cx="936\.0".*2032/);
  assert.deepEqual(ticks(svg).map(t => t.year), [2026, 2030, 2032]);
  const blank = draw(graph(result, 2026, 2031));
  assert.match(blank, /Sin datos/);
  assert.doesNotMatch(blank, /<circle |<path |NaN|Infinity/);
  assert.deepEqual(ticks(blank).map(t => t.year), [2026, 2030, 2031]);
  // The missing opening stock/flow is not unique to retirement awards.
  const due = draw(graph(result, 2026, 2027, 'vencimientos_deuda'));
  assert.match(due, /<circle cx="936\.0".*2027/);
  assert.deepEqual(ticks(due).map(t => t.year), [2026, 2027]);
});

test('una media pública de cero con altas se conserva en CSV y en las vistas real y nominal', () => {
  const point = { year: 2033, newRetirementAwards: 1, newAwardPublicAnnual: 0, priceIndex: 1.2 };
  const result = { config: DEFAULT_CONFIG, years: [point] };
  assert.equal(VARIABLES.get(award).get({ ...point, newRetirementAwards: undefined }), null);
  assert.deepEqual(csv(result), [`2033;s;${award};0;EUR_2026`]);
  for (const view of ['native', 'nominal']) {
    const data = graph(result, 2032, 2034, award, view);
    assert.deepEqual(data.lines[0].points, [[2033, 0]]);
    const svg = draw(data);
    assert.match(svg, /<circle cx="504\.0".*2033 · 0,00/);
    assert.deepEqual(ticks(svg).map(t => t.year), [2032, 2034]);
    assert.doesNotMatch(svg, /Sin datos|NaN|Infinity/);
  }
  assert.deepEqual(ticks(draw(graph(result, 2033, 2033))).map(t => t.year), [2033]);
});

test('ni un año sin altas ni una fila ausente unen tramos separados', () => {
  const years = [2026, 2027, 2028, 2029, 2031, 2032].map(year => ({
    year, newRetirementAwards: year === 2028 ? 0 : 1, newAwardPublicAnnual: 20000
  }));
  const svg = draw(graph({ years }, 2026, 2032));
  assert.equal((svg.match(/<circle /g) ?? []).length, 1);
  assert.match(svg, /<circle [^>]+><title>[^<]+2029/);
  assert.equal(svg.match(/<path d="([^"]+)"/)[1].replace(/[\d.,]/g, ''), 'MLMML');
});

test('las etiquetas de ambos extremos tienen prioridad sobre marcas interiores próximas', () => {
  const years = [2029, 2061].map(year => ({ year, newRetirementAwards: 1, newAwardPublicAnnual: year }));
  const svg = draw(graph({ years }, 2029, 2061), { width: 690, height: 225, legend: false });
  const dates = ticks(svg);
  assert.deepEqual(dates.map(t => t.year), [2029, 2040, 2050, 2061]);
  assert.ok(dates.slice(1).every((t, i) => t.x - dates[i].x >= 36));
  assert.match(svg, /viewBox="0 0 690 225"/);
});

const paid = 'pension_publica_cobrada_de_las_altas';

test('altas públicas reconocidas y cobradas, sin sumar la renta del fondo ni recortarla', () => {
  const dictionary = dictionaryCSV();
  assert.match(dictionary, /pension_publica_de_las_altas;Pensiones;Pensión pública reconocida[^\n]*EUR_2026;[^\n]*anual/);
  assert.match(dictionary, /pension_publica_cobrada_de_las_altas;Pensiones;Pensión pública cobrada[^\n]*EUR_2026/);
  for (const system of ['payg', 'mixed']) {
    const result = simulate(validateConfig({ ...DEFAULT_CONFIG, system, transitionMode: 'none',
      paymentAdjustments: [{ year: 2069, publicPensionCut: .4, otherSpendingCut: 0 }] }));
    const rows = result.years.slice(-3);
    const amounts = longSeriesCSV([{ key: 's', result: { years: rows } }]).split('\n');
    const risk = summarizeMarketRun(result);
    const last = rows.at(-1);
    assert.equal(last.newAwardAnnuityAnnual > 0, system === 'mixed');
    for (const [id, field] of [[award, 'firstPension2070'], [paid, 'firstPensionPaid2070']]) {
      const expected = rows.map(r => [r.year, r.newAwardPublicAnnual * (id === paid && r.year >= 2069 ? .6 : 1)]);
      assert.deepEqual(graph(result, 2068, 2070, id).lines[0].points, expected);
      for (const [year, value] of expected) assert.ok(amounts.includes([year, 's', id, value, 'EUR_2026'].join(';')));
      assert.equal((expected.at(-1)[1] + last.newAwardAnnuityAnnual) / 12, risk[field]);
    }
  }
});

test('la nueva media cobrada conserva los huecos sin altas y los ceros con altas', () => {
  const years = [0, 3].map((n, i) => ({ year: 2030 + i, newRetirementAwards: n,
    newAwardPublicAnnual: 0, paymentAdjustment: { policy: { publicPensionCut: .4 } } }));
  const chart = graph({ years }, 2030, 2031, paid);
  assert.deepEqual(chart.lines[0].points, [[2030, null], [2031, 0]]);
  assert.equal(VARIABLES.get(paid).get({ newRetirementAwards: 1 }), null);
  const csv = longSeriesCSV([{ key: 's', result: { years } }]);
  assert.ok(csv.includes('2030;s;' + paid + ';;EUR_2026'));
  assert.ok(csv.includes('2031;s;' + paid + ';0;EUR_2026'));
});
