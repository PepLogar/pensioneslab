// «Gráficos» (graficos.html): a chart shows the CSV's figures. The % of GDP view of an amount is the engine's
// own ratio, the nominal view multiplies by the price index, a chart keeps one unit, and the SVG stands alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE, FLAGSHIP_RETRO_1985 } from '../src/shared/scenario-labels.js';
import { longSeriesCSV, dictionaryCSV } from '../src/domain/series-dictionary.js';
import { chartLines, VARIABLES, sameAxis } from '../src/domain/chart-data.js';
import { chartSvg, niceTicks, PALETTE } from '../src/views/chart-svg.js';

const result = simulate(DEFAULT_CONFIG);
const runs = [{ key: 'tu_escenario', label: 'Tu escenario', result }];
const spec = patch => ({ variables: ['deuda'], systems: ['tu_escenario'], from: 2026, to: 2070, view: 'native', ...patch });

test('el saldo inicial nominal usa el precio del cierre previo fuera del intervalo y en 2025', () => {
  for (const [mode, year] of [[FLAGSHIP_PROGRESSIVE, 2050], [FLAGSHIP_RETRO_1985, 2026]]) {
    const result = simulate({ ...DEFAULT_CONFIG, ...mode, inflationRate: .1 });
    const data = [{ ...runs[0], result }];
    const opening = result.years.find(p => p.year === year);
    const previous = (result.historicalYears ?? result.years).find(p => p.year === year - 1);
    const points = (view, from, to) => chartLines(data, spec({ from, to, view, variables: ['fondos_inicio', 'fondos'] })).lines;
    const [start, end] = points('nominal', year, year);
    assert.ok(previous.fundedAssets > 0);
    assert.notEqual(previous.priceIndex, opening.priceIndex);
    assert.equal(start.points[0][1], previous.fundedAssets / 1e6 * previous.priceIndex);
    assert.equal(end.points[0][1], opening.fundedAssets / 1e6 * opening.priceIndex);
    assert.equal(points('native', year, year)[0].points[0][1], opening.fundedAssetsStart / 1e6);
    if (year === 2050) assert.equal(start.points[0][1], points('nominal', year - 1, year)[1].points[0][1]);
  }
});

test('the views of an amount: % of GDP is the engine ratio, nominal is times the price index', () => {
  const gdp = chartLines(runs, spec({ view: 'gdp' })).lines[0].points;
  const nominal = chartLines(runs, spec({ view: 'nominal' })).lines[0].points;
  const native = chartLines(runs, spec()).lines[0].points;
  result.years.forEach((p, i) => {
    assert.ok(Math.abs(gdp[i][1] - p.debtGDP) < 1e-9, `${p.year} % PIB`);
    assert.ok(Math.abs(nominal[i][1] - native[i][1] * p.priceIndex) < 1e-6, `${p.year} nominal`);
  });
});

test('a chart keeps one unit, its years and its systems', () => {
  const data = chartLines(runs, spec({ variables: ['deuda', 'pension_media_mensual'], from: 2030, to: 2040, systems: ['tu_escenario', 'otro'] }));
  assert.deepEqual(data.lines.map(l => l.variable), ['deuda']);
  assert.deepEqual([data.lines[0].points[0][0], data.lines[0].points.at(-1)[0]], [2030, 2040]);
  assert.equal(VARIABLES.get('pension_media_mensual').unit, 'eur2026');
});

test('the SVG stands alone: its title, a path per line, round ticks and the citation', () => {
  const svg = chartSvg(chartLines(runs, spec({ view: 'gdp' })), { title: 'Deuda & más', systemOrder: ['tu_escenario'], stamp: ['sello'], desc: 'cita' });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /<title>Deuda &amp; más<\/title><desc>cita<\/desc>/);
  assert.equal((svg.match(/<path /g) ?? []).length, 1);
  assert.doesNotMatch(svg, /class=|style=/, 'every style inline, as attributes');
  assert.deepEqual(niceTicks(0, 276.9).ticks, [0, 50, 100, 150, 200, 250, 300]);
  // The scenario, seven systems and a few saved scenarios, each with its own colour.
  assert.ok(new Set(PALETTE).size >= 12);
});

test('las vistas real y nominal separan mensualidad, anualidad y saldo sin convertir el CSV', () => {
  const variables = ['pension_media_anual', 'pension_media_mensual', 'residuo_fondos'];
  const p = { year: 2030, averagePensionAnnual: 24000, fundedBalanceResidual: 123, priceIndex: 1.2 };
  const demo = [{ ...runs[0], result: { years: [p] } }];
  assert.equal(sameAxis(VARIABLES.get(variables[0]), VARIABLES.get(variables[1])), false);
  assert.equal(sameAxis(VARIABLES.get(variables[0]), VARIABLES.get('salario_medio')), true);
  assert.equal(sameAxis(VARIABLES.get('deuda'), VARIABLES.get('intereses')), false);
  assert.equal(sameAxis(VARIABLES.get('deuda_pct_pib'), VARIABLES.get('fondos_pct_pib')), true);
  assert.equal(sameAxis(VARIABLES.get('deuda_pct_pib'), VARIABLES.get('coste_transicion_pct_pib')), false);
  for (const view of ['native', 'nominal']) {
    const data = chartLines(demo, spec({ variables, view }));
    assert.equal(data.panels.length, 3);
    const unit = view === 'native' ? 'euros de 2026 (reales)' : 'euros de cada año';
    assert.deepEqual(data.panels.map(p => p.axis.split(' · ').slice(-2)), ['anual', 'mensual', 'saldo'].map(period => [unit, period]));
    assert.deepEqual(data.panels.map(p => p.lines[0].points[0][1]), [24000, 2000, 123].map(v => view === 'native' ? v : v * 1.2));
  }
  const csv = longSeriesCSV(demo);
  assert.match(csv, /;pension_media_anual;24000;EUR_2026/);
  assert.match(csv, /;pension_media_mensual;2000;EUR_2026/);
  assert.match(dictionaryCSV(), /pension_media_mensual;[^\n]+EUR_2026;[^;]+mensual;/);
  const gdp = chartLines(runs, spec({ variables: ['deuda', 'intereses'], view: 'gdp' }));
  assert.match(gdp.panels[0].axis, /% del PIB del mismo año · saldo/);
  assert.match(gdp.panels[1].axis, /% del PIB del mismo año · anual/);
});
