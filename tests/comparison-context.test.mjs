import { isDeepStrictEqual } from 'node:util';
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { comparisonContext } from '../src/shared/comparison-context.js';
import { comparisonConfigs, scenarioSystemName, rememberSystem, MIXED_GRADUAL, FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';
import { marketRiskChoices } from '../src/domain/market-risk.js';
import { decodeScenarioHash, sharedScenario } from '../src/shared/share-link.js';
import { exportStamp } from '../src/shared/citation.js';
import { buildModelsXlsxBytes, buildZipArchive, extractZipTextEntries } from '../src/shared/excel-models-io.js';
import { seriesFileText } from '../src/shared/export-files.js';
import { importModel } from '../src/shared/import-review.js';
import { settingsPatch } from '../src/shared/settings-panel.js';

const config = patch => validateConfig({ ...DEFAULT_CONFIG, ...patch });
const a = config({ ...MIXED_GRADUAL, transitionTargetFunded: .57 });
const b = config({ ...FLAGSHIP_PROGRESSIVE, transitionMode: 'cohort-ramp', transitionTargetFunded: .73 });
const prefs = rememberSystem({}, a, 'progressive');

test('la reclasificación por ritmo y pilar permite recuperar la otra alternativa', () => {
  const linear = config({ ...b, transitionMode: 'linear-ramp', transitionPublicPillar: 'system-default' });
  assert.match(scenarioSystemName(linear), /fondo común/);
  const rules = rememberSystem(prefs, b, 'mixedGradual', null);
  const recover = 'recover-mixedGradual';
  const restored = config({ ...linear, ...settingsPatch('system', recover, linear, rules) });
  assert.deepEqual(restored, a);
  const swap = rememberSystem(rules, linear, 'mixedGradual', recover);
  assert.equal(swap[recover].transitionTargetFunded, .73);
  assert.deepEqual(prefs.mixedGradual.mix, a.mix);
});

test('la misma comparación viaja en el enlace, las vistas de análisis, CSV y Excel sin mezclar escenarios', async () => {
  const preferences = rememberSystem(prefs, b, 'payg');
  const current = config({});
  const stamp = exportStamp(current, { preferences, origin: 'https://example.test' });
  const hash = new URL(stamp.link).hash;
  const decoded = decodeScenarioHash(hash, DEFAULT_CONFIG, validateConfig);
  assert.deepEqual(decoded.preferences, preferences);
  const context = comparisonContext(current, hash);
  assert.deepEqual(context.preferences, preferences);
  assert.deepEqual(comparisonContext(config({ realReturn: .045 }), hash).preferences, {});
  const bad = { progressive: { ...preferences.progressive, realReturn: .05 } };
  assert.ok(decodeScenarioHash(sharedScenario(current, DEFAULT_CONFIG, null, null, bad).hash, DEFAULT_CONFIG, validateConfig).rejected);
  const systems = comparisonConfigs(current, { includeMixedGradual: true, preferences: context.preferences });
  for (const entry of marketRiskChoices(current, context.preferences)) {
    assert.deepEqual(entry.config, systems.find(s => s.key === entry.key).config);
    if (entry.key === 'progressive') assert.equal(entry.config.transitionTargetFunded, .73);
    if (entry.key === 'mixedGradual') assert.equal(entry.config.transitionTargetFunded, .57);
  }
  assert.ok(seriesFileText([], current, stamp).includes(hash));
  const state = { config: current, selectedYear: 2070, limits: DEFAULT_LIMITS };
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({ state, preferences }));
  assert.ok([...sheets.values()].some(xml => xml.includes(hash)));
  for (const [file, bytes] of [['copia.xlsx', buildModelsXlsxBytes({ state, preferences })],
    ['todo.csv', new TextEncoder().encode(seriesFileText([], current, stamp))]]) {
    let applied;
    await importModel(bytes, file, {
      readCurrentState: () => state, sameConfig: (x, y) => JSON.stringify(x) === JSON.stringify(y),
      confirmImport: async ({ changes }) => {
        assert.match(JSON.stringify(changes), /Alternativas de comparación/);
        return true;
      },
      replaceWhole: (_, options) => { applied = options.preferences; }
    });
    assert.deepEqual(applied, preferences);
  }
});

test('4.2.21 · dos desplazamientos, el selector y el enlace mantienen las tres alternativas', () => {
  const linear = config({ ...b, transitionMode: 'linear-ramp', transitionPublicPillar: 'system-default' });
  const third = config({ ...linear, transitionTargetFunded: .81 });
  const first = rememberSystem(prefs, b, 'mixedGradual', null);
  const second = rememberSystem(first, linear, 'progressive');
  const next = rememberSystem(second, { ...b, transitionTargetFunded: .81 }, 'mixedGradual', null);
  const link = sharedScenario(third, DEFAULT_CONFIG, null, null, next);
  assert.deepEqual(decodeScenarioHash(link.hash, DEFAULT_CONFIG, validateConfig).preferences, next);
  for (const [slot, target] of [['recover-mixedGradual', .73], ['recover-2-mixedGradual', .57]]) {
    const restored = config({ ...third, ...settingsPatch('system', slot, third, next) });
    assert.equal(restored.transitionTargetFunded, target);
    assert.equal(rememberSystem(next, third, 'mixedGradual', slot)[slot].transitionTargetFunded, .81);
  }
});

test('4.2.21 · los parches conservan las alternativas y la vista previa distingue la rampa y el descarte', async () => {
  const preferences = rememberSystem({}, b, 'payg');
  const state = { config: config({}), limits: DEFAULT_LIMITS, selectedYear: 2050, preferences };
  const apply = async (data, name = 'prueba.json', confirm = true) => {
    let changes, applied;
    await importModel(name.endsWith('json') ? new TextEncoder().encode(JSON.stringify(data)) : data, name, {
      readCurrentState: () => state, sameConfig: isDeepStrictEqual,
      confirmImport: async proposal => { changes = proposal.changes; return confirm; },
      replaceWhole: (config, options) => { applied = { config, ...options }; }
    });
    return { changes, applied };
  };
  const { applied } = await apply({ retirementAge: 67 });
  assert.equal(applied.config.retirementAge, 67);
  assert.deepEqual(applied.preferences, preferences);
  const other = rememberSystem({}, { ...b, transitionYears: 12 }, 'payg');
  const comparison = await apply(buildModelsXlsxBytes({ state, preferences: other }), 'rampa.xlsx');
  const [, from, to] = comparison.changes.find(([label]) => label.includes('Alternativas'));
  assert.match(from, /73 %.*24 años/);
  assert.match(to, /73 %.*12 años/);
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({ state, preferences }));
  const sheet = 'xl/worksheets/sheet1.xml';
  sheets.set(sheet, sheets.get(sheet).replace(/(>selectedYear<.{0,300}?<v>)2050<\/v>/, '$12060</v>'));
  const book = await apply(buildZipArchive([...sheets].map(([name,data]) => ({ name,data }))), 'año.xlsx');
  assert.equal(book.applied.selectedYear, 2060);
  assert.deepEqual(book.applied.preferences, preferences);
  const opt = config({ ...b, transitionMode: 'new-entrants', independentAnnuity: 1, annuityRate: .0325 });
  const replace = buildModelsXlsxBytes({ state: { ...state, config: opt } });
  const cancel = await apply(replace, 'completo.xlsx', false);
  assert.equal(cancel.applied, undefined);
  assert.match(JSON.stringify(cancel.changes), /Sin alternativa/);
  assert.deepEqual((await apply(replace, 'completo.xlsx')).applied.config, opt);
});
