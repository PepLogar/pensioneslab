// Run the actual click handlers. Pause the file picker while another tab
// changes the scenario, and pause the sensitivity cache during recalculation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as sensitivity from '../src/domain/sensitivity.js';
import { DEFAULT_CONFIG } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { scenarioFile } from '../src/shared/export-files.js';
import { exportStamp, stampLine, stampCommentLines } from '../src/shared/citation.js';
import { num as formatNum } from '../src/shared/number-format.js';
import { scenarioSystemName } from '../src/shared/scenario-labels.js';
import { tornadoSvg } from '../src/views/tornado-svg.js';

const page = name => readFileSync(new URL('../src/pages/' + name + '.js', import.meta.url), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
const other = { ...DEFAULT_CONFIG, system: 'ndc' };
function picker() {
  let release;
  const wait = new Promise(resolve => { release = resolve; });
  const files = new Map();
  return { files, release, async saveFile({ name, make }) {
    await wait;
    files.set(name, await (await make()).text());
    return 'Guardado';
  } };
}

test('la consola exporta el escenario y los guardados del clic aunque cambien al elegir el archivo', async () => {
  const pageJs = page('consola');
  const source = pageJs.slice(pageJs.indexOf('const today = () =>'), pageJs.indexOf('// A scrollable list'));
  const { files, release, saveFile } = picker();
  let active = { config: DEFAULT_CONFIG, selectedYear: 2039, limits: DEFAULT_LIMITS };
  let saved = [{ name: 'Uno', ...active }], click;
  const calls = [];
  const initialRules = { progressive: { transitionTargetFunded: .57 } };
  const pageContext = {
    systemPreferences: initialRules,
    Blob, saveFile, scenarioFile, exportStamp, say() {}, showLibraryError: assert.fail,
    $: () => ({ addEventListener(event, fn) { click = fn; } }),
    readCurrentState: () => active, savedLibraryNotice: () => null, LIBRARY_READ_ERROR: 'error',
    exportSavedScenarios: about => ({ about, scenarios: saved }),
    simulateAsync: config => ({ config }), loadComparison: (config, limits, options) => { assert.equal(options.preferences, initialRules); return []; },
    seriesFileText: (runs, config) => (calls.push(runs[0].result.config), config.system),
    dictionaryFileText: config => config.system,
    buildModelsXlsxBytes: ({ state, activeResult }) => (calls.push(activeResult.config), String(state.selectedYear))
  };
  runInNewContext(source, pageContext);
  const work = ['json', 'library', 'series', 'seriesAll', 'dictionary', 'excel'].map(kind =>
    click({ target: { closest: () => ({ dataset: { export: kind } }) } }));
  pageContext.systemPreferences = {};
  active = { config: other, selectedYear: 2055, limits: DEFAULT_LIMITS };
  saved = [{ name: 'Dos', ...active }];
  release();
  await Promise.all(work);
  assert.equal(files.size, 6);
  for (const [name, text] of files) {
    if (name.endsWith('.csv')) assert.equal(text, DEFAULT_CONFIG.system);
    else if (name.endsWith('.xlsx')) assert.equal(text, '2039');
    else if (name.includes('biblioteca')) assert.equal(JSON.parse(text).scenarios[0].name, 'Uno');
    else {
      assert.equal(JSON.parse(text).selectedYear, 2039);
      assert.equal(JSON.parse(text).config.system, DEFAULT_CONFIG.system);
    }
  }
  assert.deepEqual(calls, Array(3).fill(DEFAULT_CONFIG));
});

test('Sensibilidad retira los datos anteriores y conserva el CSV y SVG elegidos antes del recálculo', async () => {
  const source = page('sensibilidad').replace(/^import .*?;$/gm, '');
  const elements = {};
  const node = k => elements[k] ??= { value: 'pension2050', addEventListener(e, fn) { this[e] = fn; } };
  const item = sensitivity.SENSITIVITY.find(i => i.key === 'productivityGrowth');
  const base = { debt2070: 180, breakYear: 2050, pension2050: 40, gap2050: 2 };
  let config = DEFAULT_CONFIG, change, finish;
  const kept = pct => ({ value: { base: { ...base, pension2050: pct },
    ms: sensitivity.variants(item, config).map(() => ({ ...base, pension2050: pct + 1 })) } });
  const { files, release, saveFile } = picker();
  runInNewContext(source, {
    ...sensitivity, SENSITIVITY: [item], formatNum, tornadoSvg, scenarioSystemName,
    stampLine, stampCommentLines, exportStamp, Blob, saveFile,
    getState: () => ({ config }), subscribe(fn) { change = fn; }, document: { querySelector: node },
    mountSiteHeader() {}, resultCacheKey: () => '', savedWhen: () => 'hoy',
    readResult: async () => config === DEFAULT_CONFIG ? kept(40) : new Promise(resolve => { finish = resolve; })
  });
  await tick();
  const el = key => node('[data-sx-' + key + ']');
  const svg = el('chart').innerHTML;
  assert.match(svg, /<svg/);
  const pending = [el('csv').click(), el('svg').click()];
  el('idle').textContent = 'antiguo';
  config = other;
  change();
  for (const key of ['table', 'chart']) assert.equal(el(key).innerHTML, '');
  assert.equal(el('idle').textContent, '');
  for (const key of ['csv', 'svg']) assert.equal(el(key).disabled, true);
  finish(kept(60));
  await tick();
  assert.match(el('table').innerHTML, /60,0/);
  const current = el('status').textContent;
  release();
  await Promise.all(pending);
  assert.equal(el('status').textContent, current);
  assert.equal(files.size, 2);
  for (const [name, text] of files) {
    if (name.endsWith('.svg')) assert.ok(text.endsWith(svg));
    else {
      assert.match(text, /;paso;cota_delta_anios;renta_alta_2070_eur_2026;delta_renta_alta;reserva_2070_meur_2026;delta_reserva;valor_escenario_numerico;variante_numerica;realWageGrowth_escenario;realWageGrowth_variante$/m);
      assert.match(text, /^tu_escenario;{5}180;;2050;;40;;2;{11}$/m);
      const product = text.split('\n').filter(line => line.includes(';productivityGrowth;'));
      const expected = sensitivity.variants(item, DEFAULT_CONFIG).map(v =>
        [DEFAULT_CONFIG.productivityGrowth, v.value, DEFAULT_CONFIG.realWageGrowth, v.patch.realWageGrowth]);
      assert.deepEqual(product.map(row => row.split(';').slice(-4).map(Number)), expected);
    }
  }
});
