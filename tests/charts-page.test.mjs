// Exercise the real page, series and stamped SVG. Delay only the simulation client and file picker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { DEFAULT_CONFIG, validateConfig, BASE_YEAR, END_YEAR } from '../src/shared/default-config.js';
import { chartSvg, chartStyles, hasPoints, niceTicks } from '../src/views/chart-svg.js';
import * as chartData from '../src/domain/chart-data.js';
import * as title from '../src/domain/chart-title.js';
import { SERIES_VARIABLES, SERIES_UNITS } from '../src/domain/series-dictionary.js';
import { scenarioSystemName } from '../src/shared/scenario-labels.js';
import { exportStamp, stampLine } from '../src/shared/citation.js';
import { decodeScenarioHash } from '../src/shared/share-link.js';
import { budgetAnchor } from '../src/shared/budget-plan.js';
import { CALENDAR, squeezePatch, SQUEEZE_DEFAULTS } from '../src/domain/consola-measures.js';

const source = readFileSync(new URL('../src/pages/graficos.js', import.meta.url), 'utf8').replace(/^import .*?;$/gm, '');
const a = validateConfig(DEFAULT_CONFIG);
const b = validateConfig({ ...DEFAULT_CONFIG, system: 'ndc', retirementAge: 69 });
const tick = () => new Promise(resolve => setImmediate(resolve));
const result = (config, amount) => ({ config, years: [{ year: 2026, debtGDP: 100 }, { year: 2070, debtGDP: amount, publicPensionSpendingGDP: 16, averagePensionAnnual: 24000 }] });

function page(systems = null, { active = { config: a }, library = [], profiles = [], variables = ['deuda_pct_pib'], cards } = {}) {
  let listener, saved = library, picker;
  const jobs = [], downloads = [], writes = [], elements = new Map();
  const element = key => {
    if (!elements.has(key)) elements.set(key, {
      addEventListener(name, fn) { this[name] = fn; },
      querySelector: element
    });
    return elements.get(key);
  };
  const last = () => element('.gx-svg').innerHTML;
  const list = element('[data-gx-list]');
  const stored = JSON.stringify(cards ?? [{ variables, systems }]);
  const cardElement = (i, selector) => i ? element(i + selector) : element(selector);
  cards?.forEach((_, i) => { element('[data-chart="' + i + '"]').querySelector = key => cardElement(i, key); });
  const context = {
    BASE_YEAR, END_YEAR, chartSvg, chartStyles, hasPoints, ...chartData, ...title, SERIES_VARIABLES, SERIES_UNITS, scenarioSystemName,
    exportStamp: (config, plans) => exportStamp(config, { ...plans, origin: 'http://127.0.0.1:5180' }), stampLine, Blob, structuredClone,
    document: { querySelector: element }, mountSiteHeader() {}, subscribe(fn) { listener = fn; },
    getState: () => active, localStorage: { getItem: () => stored, setItem: (key, value) => writes.push({ key, value }) },
    getSavedCustomScenarios() { if (saved === null) throw new Error('read'); return saved; },
    REFERENCE_PROFILES: profiles, profileConfig: p => p.config,
    comparisonContext: () => ({ preferences: {}, notice: '' }),
    comparisonConfigs: config => [{ key: 'payg', label: 'Reparto', config: { ...config, system: 'payg' } }],
    simulateAsync: config => new Promise((resolve, reject) => jobs.push({ finish: n => resolve(result(config, n)), years: years => resolve({ config, years }), reject })),
    async saveFile({ make }) { await picker; downloads.push(await make().text()); return 'Guardado'; }
  };
  runInNewContext(source, context);
  const target = { closest: s => s === '[data-chart]' ? { dataset: { chart: '0' } } : s === '[data-export]' ? {} : null };
  const legend = { setAttribute(key, value) { this[key] = value; } };
  const toggleLegend = () => list.click({ target: { closest: s => s === '[data-chart]'
    ? { dataset: { chart: '0' }, querySelector: element } : s === '[data-legend]' ? legend : null } });
  return {
    jobs, downloads, writes, last, list, legend, toggleLegend, cardElement,
    highlight(value) { list.change({ target: { value, matches: s => s === '[data-highlight]',
      closest: () => ({ dataset: { chart: '0' }, querySelector: element }) } }); },
    setPicker(p) { picker = p; },
    exportSvg: () => list.click({ target }),
    change(config, library = saved) { saved = library; listener({ config }); }
  };
}

test('A → B → A descarta la vista tardía de B y bloquea la comparación incompleta', async () => {
  const ui = page();
  ui.jobs[0].finish(208);
  await tick();
  assert.match(ui.last(), /Calculando/);
  await ui.exportSvg();
  assert.equal(ui.downloads.length, 0);
  ui.jobs[1].finish(210);
  await tick();
  await ui.exportSvg();
  const svgA = ui.downloads[0];
  assert.ok(svgA.includes('<svg'));
  ui.change(b);
  assert.doesNotMatch(ui.list.innerHTML, /<svg xmlns=/); // the variable swatches are inline SVG too
  assert.match(ui.list.innerHTML, /data-export disabled/);
  await ui.exportSvg();
  assert.equal(ui.downloads.length, 1);
  ui.change(a);
  ui.jobs[4].finish(208);
  ui.jobs[5].finish(210);
  await tick();
  ui.jobs[2].finish(125);
  await tick();
  ui.jobs[3].finish(163);
  await tick();
  await ui.exportSvg();
  assert.equal(ui.downloads[1], svgA);
  const hash = svgA.match(/#escenario=[a-zA-Z0-9_-]+/)[0];
  assert.equal(decodeScenarioHash(hash, DEFAULT_CONFIG, validateConfig).config.system, a.system);
});

test('la descarga conserva los datos y el enlace del clic aunque se cambie el escenario al elegir el archivo', async () => {
  const ui = page(['tu_escenario']);
  ui.jobs[0].finish(200);
  await tick();
  assert.match(ui.last(), /<svg/);
  const before = ui.last();
  let close;
  ui.setPicker(new Promise(resolve => { close = resolve; }));
  const download = ui.exportSvg();
  ui.change(b);
  ui.jobs[2].finish(130);
  ui.jobs[3].finish(205);
  await tick();
  close();
  await download;
  assert.ok(ui.downloads[0].endsWith(before));
  assert.notEqual(ui.last(), before);
});

test('una comparación completa no espera por guardados ajenos a la selección', async () => {
  const ui = page();
  ui.change(a, [{ id: 'x', name: 'Otro', config: b }]);
  ui.jobs[2].finish(208);
  ui.jobs[3].finish(210);
  await tick();
  assert.match(ui.last(), /<svg/);
  await ui.exportSvg();
  assert.doesNotMatch(ui.downloads[0], /Guardado: Otro/);
});

test('la selección de guardados se conserva si cambian, fallan o se retiran durante la carga', async () => {
  const ui = page(['tu_escenario', 'guardado:x']);
  ui.change(a, [{ id: 'x', name: 'Uno', config: a }]);
  ui.change(a, [{ id: 'x', name: 'Dos', config: b }]);
  ui.jobs[5].finish(200);
  ui.jobs[6].finish(205);
  ui.jobs[7].finish(130);
  await tick();
  ui.jobs[2].finish(200);
  ui.jobs[3].finish(205);
  ui.jobs[4].finish(210);
  await tick();
  await ui.exportSvg();
  assert.match(ui.downloads[0], /Guardado: Dos/);
  assert.doesNotMatch(ui.downloads[0], /Guardado: Uno/);
  for (const library of [[], null, [{ id: 'x', name: 'Tres', config: b }]]) {
    const start = ui.jobs.length;
    ui.change(a, library);
    ui.jobs[start].finish(200);
    ui.jobs[start + 1].finish(205);
    ui.jobs[start + 2]?.reject(new Error('simulation'));
    await tick();
    assert.match(ui.last(), /no disponible/);
    await ui.exportSvg();
    assert.equal(ui.downloads.length, 1);
  }
});

const cited = svg => (svg.match(/#escenario=[a-zA-Z0-9_-]+/g) ?? [])
  .map(hash => decodeScenarioHash(hash, DEFAULT_CONFIG, validateConfig));

test('un guardado solo cita su configuración y sus dos desgloses, nunca los de la consola', async () => {
  const snapshot = (base, irpfExtraPoints) => {
    const squeezePlan = { ...SQUEEZE_DEFAULTS, irpfExtraPoints };
    const config = validateConfig(squeezePatch(base, squeezePlan));
    return { config, budgetPlan: budgetAnchor(config), squeezePlan };
  };
  const saved = { id: 'x', name: 'Otro & mío', ...snapshot(b, .02) };
  const ui = page(['guardado:x'], { active: snapshot(a, .05), library: [saved],
    variables: ['deuda_pct_pib', 'gasto_pensiones_publicas_pct_pib'] });
  ui.jobs[2].finish(172);
  await tick();
  await ui.exportSvg();
  const svg = ui.downloads[0];
  assert.match(svg, /Guardado: Otro &amp; mío/);
  assert.doesNotMatch(svg, /Tu escenario/);
  assert.deepEqual(cited(svg).map(({ config, budgetPlan, squeezePlan }) => ({ config, budgetPlan, squeezePlan })),
    [{ config: saved.config, budgetPlan: saved.budgetPlan, squeezePlan: saved.squeezePlan }]);
});

test('la cita separa sistema, guardado y perfil y avisa si uno precisa JSON', async () => {
  const large = validateConfig({ ...a, fiscalRescues: Array.from({ length: 44 }, (_, i) =>
    ({ ...CALENDAR.fiscalRescues.blank, year: 2027 + i })) });
  const ui = page(['payg', 'guardado:x', 'guardado:perfil'], {
    active: { config: b }, library: [{ id: 'x', name: 'Calendario', config: large }],
    profiles: [{ id: 'perfil', name: 'Perfil ajeno', config: a }]
  });
  ui.jobs.slice(1).forEach(job => job.finish(172));
  await tick();
  await ui.exportSvg();
  const svg = ui.downloads[0];
  assert.doesNotMatch(svg, /Tu escenario/);
  assert.match(svg, /Guardado: Calendario[^\n]*JSON/);
  assert.match(svg, /Perfil ajeno/);
  assert.deepEqual(cited(svg).map(s => s.config), [{ ...b, system: 'payg' }, a]);
});

test('80 series conservan su superficie, diez trazos, leyenda sin recortes y pie dentro del SVG', () => {
  const systems = Array.from({ length: 8 }, (_, i) => 's' + i);
  const lines = systems.flatMap((system, i) => Array.from({ length: 10 }, (_, j) => ({
    system, systemLabel: 'Guardado con un nombre largo ' + system,
    variable: 'v' + j, variableName: 'Importe de la cotización en el año seleccionado ' + j,
    points: [[2026, i], [2070, 10 + j]]
  })));
  const svg = chartSvg({ lines, axis: 'Millones de euros de 2026' }, {
    title: 'Evolución de todas las variables elegidas '.repeat(6).trim(), systemOrder: systems,
    stamp: ['Primera línea', 'Aviso', 'Detalle', 'Fin del pie'], desc: 'Ocho escenarios'
  });
  const height = Number(svg.match(/height="(\d+)"/)[1]);
  assert.ok(height > 560);
  assert.ok(svg.includes(`viewBox="0 0 960 ${height}"`));
  const [, top, bottom] = svg.match(/<line x1="72" x2="72" y1="(\d+)" y2="(\d+)" stroke="#333"/);
  assert.ok(bottom - top >= 300);
  const paths = [...svg.matchAll(/<path d="M[\d.]+,([\d.]+)L[\d.]+,([\d.]+)"[^>]*>/g)];
  assert.equal(paths.length, 80);
  assert.ok(paths.every(([, start, end]) => +start <= +bottom && +end >= +top && +end < +start));
  assert.equal(new Set(paths.slice(0, 10).map(([p]) => p.match(/stroke-dasharray="([^"]+)"/)?.[1] ?? '')).size, 10);
  const samples = [...svg.matchAll(/<line x1="\d+" x2="\d+" y1="(\d+)"[^>]*stroke-width="2"/g)];
  assert.equal(samples.length, 80);
  assert.ok(+samples[0][1] > +bottom);
  assert.ok(+samples[3][1] - +samples[0][1] > 18, 'se deja espacio para etiquetas de varias líneas');
  assert.doesNotMatch(svg, /…|NaN|Infinity/);
  const foot = Number(svg.match(/<text x="72" y="(\d+)"[^>]*>Fin del pie<\/text>/)[1]);
  assert.ok(foot > +samples.at(-1)[1] && foot < height);
});

test('la altura habitual y los dos formatos del informe se conservan', () => {
  const line = { system: 's', systemLabel: 'Reparto', variable: 'x', variableName: 'Pensión', points: [[2026, 10], [2070, 20]] };
  for (const [width, height, several] of [[960, 560, true], [690, 250, true], [690, 225, false]]) {
    const lines = several ? [line, { ...line, variable: 'y', variableName: 'Umbral' }] : [line];
    const svg = chartSvg({ lines, axis: '%' }, { title: 'Pensión', systemOrder: ['s'], width, height, legend: several });
    assert.ok(svg.includes(`viewBox="0 0 ${width} ${height}"`));
  }
});

test('el aviso permite plegar la leyenda sin modificar las curvas ni el SVG exportado', async () => {
  const library = Array.from({ length: 16 }, (_, i) => ({ id: 's' + i, name: 'Mi escenario ' + i, config: a }));
  const ui = page(library.map(s => 'guardado:' + s.id), { library });
  assert.match(ui.list.innerHTML, /16 series seleccionadas.*pueden parecerse/);
  ui.jobs.forEach((job, i) => job.finish(100 + i));
  await tick();
  const full = ui.last();
  const samples = svg => (svg.match(/<line [^>]+stroke-width="2"/g) ?? []).length;
  assert.equal(samples(full), 16);
  assert.match(full, /16 series seleccionadas.*pueden parecerse/);
  const colours = [...full.matchAll(/<path [^>]+stroke="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(colours).size, 16);
  assert.match(ui.list.innerHTML, /data-highlight/);
  ui.highlight(JSON.stringify(['guardado:s0', 'deuda_pct_pib']));
  assert.equal((ui.last().match(/opacity="0.15"/g) ?? []).length, 15);
  assert.match(ui.last(), /stroke-width="3.5"[^>]*><title>Guardado: Mi escenario 0/);
  await ui.exportSvg();
  assert.ok(ui.downloads.pop().endsWith(full));
  ui.highlight('');
  assert.equal(ui.last(), full);
  assert.deepEqual(ui.writes, []);
  await ui.toggleLegend();
  assert.equal(ui.legend['aria-expanded'], 'false');
  assert.equal(samples(ui.last()), 0);
  assert.equal((ui.last().match(/<path /g) ?? []).length, 16);
  await ui.exportSvg();
  assert.ok(ui.downloads[0].endsWith(full));
  assert.equal(samples(ui.last()), 0);
  await ui.toggleLegend();
  assert.equal(ui.legend['aria-expanded'], 'true');
  assert.equal(ui.last(), full);
});

test('gráfico heredado con periodos distintos, dos paneles y una sola cita sin reescribir los ajustes', async () => {
  const ui = page(['tu_escenario'], { variables: ['pension_media_anual', 'pension_media_mensual'] });
  ui.jobs[0].finish(174);
  await tick();
  await ui.exportSvg();
  const svg = ui.last();
  assert.ok(ui.downloads[0].endsWith(svg));
  assert.match(svg, /Escalas separadas/);
  assert.match(svg, /Pensión media cobrada al año · euros de 2026 \(reales\) · anual/);
  assert.match(svg, /Pensión media cobrada al mes · euros de 2026 \(reales\) · mensual/);
  assert.equal((svg.match(/<g transform="translate/g) ?? []).length, 2);
  assert.equal((svg.match(/<path /g) ?? []).length, 2);
  assert.equal(cited(svg).length, 1);
  assert.deepEqual(ui.writes, []);
  const single = page(['tu_escenario'], { variables: ['pension_media_mensual'] });
  assert.match(single.list.innerHTML, /value="pension_media_anual" disabled/);
  assert.match(single.list.innerHTML, /value="pension_prometida_mensual">/);
});

test('la posición de un perfil entre los guardados no hace coincidir su color con el activo', async () => {
  const library = Array.from({ length: 12 }, (_, i) => ({ id: 's' + i, name: 'Otro ' + i, config: a }));
  const ui = page(['tu_escenario', 'guardado:perfil'], {
    library, profiles: [{ id: 'perfil', name: 'Ageing Report', config: b }]
  });
  ui.jobs[0].finish(200);
  ui.jobs[14].finish(250);
  await tick();
  await ui.exportSvg();
  const controls = [...ui.list.innerHTML.matchAll(/gx-swatch" style="border-color:([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(controls).size, 2);
  const svg = ui.downloads[0];
  const colours = re => [...svg.matchAll(re)].map(m => m[1]);
  assert.deepEqual(colours(/<path [^>]+stroke="([^"]+)"/g), controls);
  assert.deepEqual(colours(/<line [^>]+stroke="([^"]+)" stroke-width="2"/g), controls);
});

test('once variables mantienen los trazos de los controles en las curvas, la leyenda y el SVG', async () => {
  const variables = SERIES_VARIABLES.filter(v => v.unit === 'meur2026' && v.period === 'anual').map(v => v.id);
  const styles = chartStyles(Array.from({ length: 42 }, (_, i) => i), variables);
  assert.equal(new Set(styles.colours.values()).size, 42);
  assert.equal(new Set(styles.dashes.values()).size, variables.length);
  const eleven = variables.slice(0, 11);
  const ui = page(['tu_escenario'], { variables: eleven });
  const dashes = samples => samples.map(sample => sample.match(/stroke-dasharray="([^"]+)"/)?.[1] ?? '');
  const chips = dashes(ui.list.innerHTML.match(/<line [^>]+stroke="currentColor"[^>]+>/g));
  assert.equal(new Set(chips).size, 11);
  const lines = eleven.map((variable, i) => ({ system: 's', systemLabel: 'Tu escenario',
    variable, variableName: variable, points: [[2026, i], [2027, i + 1]] }));
  const svg = chartSvg({ lines, axis: 'Millones de euros' }, { title: 'Prueba', systemOrder: ['s'] });
  assert.deepEqual(dashes(svg.match(/<path [^>]+>/g)), chips);
  assert.deepEqual(dashes(svg.match(/<line [^>]+stroke-width="2"[^>]*>/g)), chips);
  assert.match(svg, /11 series seleccionadas/);
});

test('las marcas siempre avanzan con valores contiguos, incluidos los negativos y el cero', () => {
  // A timeout also protects the test process if a floating-point loop returns.
  for (const [lo, hi] of [[30, 30.000000000000004], [-30.000000000000004, -30],
    [0, Number.MIN_VALUE], [0, 0], [1e-14, 2e-14], [0, 276.9]]) {
    const { ticks, step, digits, lo: first, hi: last } = runInNewContext('(' + niceTicks.toString() + ')(lo,hi,1e9)',
      { lo, hi }, { timeout: 500 });
    assert.ok(first <= lo && last >= hi && Number.isFinite(step) && step > 0);
    assert.ok(ticks.length >= 2 && ticks.length <= 23);
    assert.ok(ticks.every((n, i) => Number.isFinite(n) && (!i || n > ticks[i - 1])));
    assert.equal(new Set(ticks.map(n => n.toFixed(digits))).size, ticks.length);
  }
});

test('la escala ampliada mantiene los puntos reales y la selección guardada sin eje desde cero', async () => {
  const systems = ['tu_escenario', 'guardado:otro'];
  const chart = { systems, variables: ['horas_ia_pct'], from: 2069, to: 2070, zero: false };
  const ui = page(null, { cards: [chart], library: [{ id: 'otro', name: 'Otro', config: b }] });
  const points = aiShare => [2069, 2070].map(year => ({ year, futureScenario: { aiShare } }));
  const cases = [.3, .1 + .2];
  const runs = cases.map((share, i) => ({ key: systems[i], result: { years: points(share) } }));
  const data = chartData.chartLines(runs, chart);
  assert.deepEqual(data.lines.map(l => l.points[0][1]), [30, 30.000000000000004]);
  ui.jobs[0].years(points(cases[0]));
  ui.jobs[2].years(points(cases[1]));
  await tick();
  await ui.exportSvg();
  const svg = ui.last();
  assert.ok(ui.downloads[0].endsWith(svg));
  assert.equal((svg.match(/<path /g) ?? []).length, 2);
  assert.doesNotMatch(svg, /NaN|Infinity|No se puede/);
  assert.deepEqual(ui.writes, []);
});

test('sin altas en un guardado, se aclara en la vista sin incluir su nombre, trazo ni cita en el SVG', async () => {
  const card = { variables: ['pension_publica_de_las_altas'], from: 2026, to: 2031,
    systems: ['tu_escenario', 'guardado:d'] };
  const ui = page(null, { cards: [card], library: [{ id: 'd', name: 'Demora <privada>', config: b }] });
  const years = Array.from({ length: 6 }, (_, i) => ({ year: 2026 + i, newRetirementAwards: 0, newAwardPublicAnnual: 0 }));
  ui.jobs[0].years(years.map((p, i) => ({ ...p, newRetirementAwards: i, newAwardPublicAnnual: 24000 })));
  ui.jobs[2].years(years);
  await tick();
  await ui.exportSvg();
  assert.match(ui.last(), /<\/svg><p>Guardado: Demora &lt;privada&gt;.*sin altas/);
  const svg = ui.downloads[0];
  assert.match(svg, /Series con datos \(1 de 2\)/);
  assert.match(svg, /Sin altas de jubilación/);
  assert.doesNotMatch(svg, /Demora|privada/);
  assert.equal((svg.match(/<path /g) ?? []).length, 1);
  assert.equal((svg.match(/<line [^>]+stroke-width="2"/g) ?? []).length, 1);
  assert.deepEqual(cited(svg).map(s => s.config), [a]);
  assert.deepEqual(ui.writes, []);
});

test('cada panel distingue una ausencia de altas, un cero observado y una columna desconocida', async () => {
  const annual = 'pension_publica_cobrada_de_las_altas';
  const base = { systems: ['tu_escenario'], variables: [annual], from: 2026, to: 2027 };
  for (const count of [0, undefined, 1]) {
    const ui = page(null, { cards: [{ ...base, variables: [annual, 'pension_media_mensual'] }] });
    ui.jobs[0].years([2026, 2027].map(year => ({ year, newRetirementAwards: count, newAwardPublicAnnual: 0, averagePensionAnnual: 12000 })));
    await tick();
    await ui.exportSvg();
    const svg = ui.downloads[0];
    const [, first, second] = svg.split('<g transform="translate');
    assert.equal(first.includes('Sin datos'), count !== 1);
    assert.equal(first.includes('Sin altas'), count === 0);
    assert.equal(first.includes('<path '), count === 1);
    assert.match(second, /<path /);
    assert.doesNotMatch(second, /Sin (datos|altas)/);
    assert.equal(cited(svg).length, 1);
  }
  const empty = page(null, { cards: [base] });
  empty.jobs[0].years([2026, 2027].map(year => ({ year, newRetirementAwards: 0 })));
  await tick();
  await empty.exportSvg();
  assert.match(empty.downloads[0], /Sin escenarios con datos que citar/);
  assert.doesNotMatch(empty.downloads[0], /<desc>|Tu escenario|0 escenarios|#escenario=/);
});

test('el fallo de escala de una tarjeta no impide dibujar otra ni reescribe los gráficos', async () => {
  const cards = ['deuda_pct_pib', 'gasto_pensiones_publicas_pct_pib'].map(v => ({ variables: [v], systems: ['tu_escenario'] }));
  const ui = page(null, { cards });
  ui.jobs[0].years([{ year: 2026, debtGDP: -Number.MAX_VALUE, publicPensionSpendingGDP: 12 },
    { year: 2027, debtGDP: Number.MAX_VALUE, publicPensionSpendingGDP: 16 }]);
  await tick();
  assert.match(ui.cardElement(0, '.gx-svg').innerHTML, /No se puede dibujar/);
  assert.equal(ui.cardElement(0, '[data-export]').disabled, true);
  assert.match(ui.cardElement(1, '.gx-svg').innerHTML, /<path /);
  assert.equal(ui.cardElement(1, '[data-export]').disabled, false);
  await ui.exportSvg();
  assert.deepEqual(ui.downloads, []);
  assert.deepEqual(ui.writes, []);
});
