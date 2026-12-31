// The progressive chart slot can contain a funded transition. Test the actual
// scenario identity, and edit only weights the selected system can use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { importModel } from '../src/shared/import-review.js';
import { buildModelsXlsxBytes, extractZipTextEntries, buildZipArchive, parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { scenarioFile } from '../src/shared/export-files.js';
import { activeSystemKey, comparisonConfigs, describeScenarioStatus, FLAGSHIP_PROGRESSIVE,
  MIXED_GRADUAL, scenarioSystemName } from '../src/shared/scenario-labels.js';
import { settingActsOn } from '../src/shared/setting-systems.js';
import { ROWS, shown, fixedText } from '../src/shared/console-rows.js';
import { settingsPatch } from '../src/shared/settings-panel.js';
import { mixPatch, mixEditor } from '../src/domain/consola-measures.js';
import { systemDescription } from '../src/domain/report-assumptions.js';
import { weightsFor } from '../src/config-core.js';
import { cohortTransitionWeights } from '../src/progressive-transition.js';

const config = patch => validateConfig({ ...DEFAULT_CONFIG, ...patch });
const scenario = c => ({ config: c, selectedYear: 2042, limits: DEFAULT_LIMITS });
const control = key => ROWS.find(r => r.entry.key === key);
const gradual = config(MIXED_GRADUAL);
const funded = config({ ...FLAGSHIP_PROGRESSIVE, system: 'funded', transitionTargetFunded: .3375 });
const label = 'Capitalización con transición';
const annual = c => cohortTransitionWeights({ birthYear: 2003 }, 2070, c, weightsFor(c));
const bytes = file => new TextEncoder().encode(JSON.stringify(file));
const identity = (c, patch, confirm) => {
  const state = scenario(c), writes = [], reviews = [];
  const actions = { sameConfig: isDeepStrictEqual, readCurrentState: () => state,
    confirmImport: view => { assert.equal(writes.length, 0); reviews.push(view); return confirm; },
    replaceWhole: (config, options) => writes.push({ config, ...options }) };
  return importModel(bytes(patch), 'prueba.json', actions).then(message => ({ writes, reviews, message }));
};

test('revisar, cancelar y aceptar un cambio de sistema aunque ambos compartan la columna progresiva', async () => {
  const mixed = config({ ...funded, system: 'mixed' });
  assert.equal(activeSystemKey(mixed), activeSystemKey(funded));
  for (const [from, to] of [[mixed, funded], [funded, mixed]]) {
    const withAge = await identity(from, { system: to.system, retirementAge: 69 }, true);
    assert.deepEqual(withAge.reviews[0].changes.map(r => r[0]), ['Sistema', 'Objetivo de la transición al fondo', 'Edad de referencia para jubilarse']);
    assert.deepEqual(withAge.writes[0].config, { ...to, retirementAge: 69 });
    for (const accept of [false, true]) {
      const { writes, reviews, message } = await identity(from, { system: to.system }, accept);
      assert.equal(reviews.length, 1);
      const rows = reviews[0].changes;
      assert.deepEqual(rows[0], ['Sistema', scenarioSystemName(from), scenarioSystemName(to)]);
      assert.match(rows[1].join(' '), /100 % de objetivo.*33,75 % guardado/);
      assert.equal(writes.length, Number(accept));
      if (accept) assert.deepEqual(writes[0].config, to);
      else assert.match(message, /cancelada/);
    }
  }
});

test('la preferencia inactiva sobrevive a edición y copia completa sin mover el objetivo real', async () => {
  const { writes, reviews } = await identity(funded, { transitionTargetFunded: .1234 }, true);
  assert.match(reviews[0].changes[0][2], /100 % de objetivo.*12,34 % guardado/);
  const c = writes[0].config;
  assert.equal(c.transitionTargetFunded, .1234);
  const copy = await identity(DEFAULT_CONFIG, scenarioFile(scenario(c)), true);
  assert.deepEqual(copy.writes[0].config, c);
  assert.equal(settingActsOn('transitionTargetFunded', c), false);
  assert.equal(settingActsOn('mix', c), false);
  assert.match(shown(control('transitionTargetFunded'), c), /100 % de objetivo.*12,34 % guardado/);
  const restored = config({ ...c, ...settingsPatch('system', 'progressive', c) });
  assert.equal(restored.transitionTargetFunded, .1234);
  assert.equal(restored.system, 'mixed');
});

test('la capitalización con transición conserva su nombre y su objetivo en el selector, la tabla y el informe', () => {
  for (const c of [funded, config({ ...gradual, system: 'funded' })]) {
    const entry = comparisonConfigs(c, { includeMixedGradual: true }).find(e => e.key === 'progressive');
    assert.equal(entry.label, label);
    assert.deepEqual(entry.config, c);
    assert.equal(shown(control('system'), c), label);
    assert.equal(scenarioSystemName(c), label);
    assert.equal(describeScenarioStatus(c, DEFAULT_CONFIG).systemLabel, label);
    assert.match(describeScenarioStatus(c, DEFAULT_CONFIG).customItems[0].label, /100 % fondo/);
    const description = systemDescription(c, null, true);
    assert.equal(description.name, label);
    assert.match(description.contribution, /objetivo para el fondo es el 100\s%.*guardado para el mixto/);
    assert.equal(scenarioSystemName({ ...c, ...settingsPatch('system', 'progressive', c) }), 'Mixto progresivo');
    assert.deepEqual(mixPatch(c, 'payg', 100), {});
  }
});

test('el mixto de golpe edita tres pesos y el gradual solo el reparto interno de la parte pública', () => {
  const fixed = config({ ...gradual, transitionMode: 'none' });
  assert.equal(mixEditor(fixed).mode, 'whole');
  assert.deepEqual(mixPatch(fixed, 'funded', 100).mix, { payg: 0, ndc: 0, funded: 1 });
  assert.equal(mixEditor(gradual).mode, 'public');
  assert.deepEqual(mixEditor(gradual).fields.map(([id]) => id), ['payg', 'ndc']);
  assert.deepEqual(mixPatch(gradual, 'funded', 100), {});
  const changed = config({ ...gradual, ...mixPatch(gradual, 'ndc', 75) });
  assert.equal(changed.mix.funded, gradual.mix.funded);
  assert.equal(changed.transitionTargetFunded, gradual.transitionTargetFunded);
  assert.ok(Math.abs(annual(changed).ndc - .67 * .75) < 1e-12);
  assert.match(fixedText(control('mix').entry, changed), /Parte pública.*25 %.*75 %/);
  const other = config({ ...changed, ...settingsPatch('system', 'payg', changed) });
  const returned = config({ ...other, ...settingsPatch('system', 'mixedGradual', other) });
  assert.deepEqual(returned.mix, changed.mix);
  const compared = comparisonConfigs(other, { includeMixedGradual: true }).find(e => e.key === 'mixedGradual');
  assert.deepEqual(compared.config, returned);
  const linear = config({ ...changed, system: 'funded', transitionTargetFunded: .57 });
  const restored = config({ ...linear, ...settingsPatch('system', 'mixedGradual', linear) });
  assert.deepEqual(restored.mix, changed.mix);
  assert.equal(restored.transitionTargetFunded, .57);
  for (const p of [0, 100]) {
    const extreme = config({ ...changed, ...mixPatch(changed, 'payg', p) });
    assert.equal(mixEditor(extreme).values.payg, p / 100);
    assert.equal(extreme.mix.funded, .33);
  }
  for (const c of [DEFAULT_CONFIG, config(FLAGSHIP_PROGRESSIVE), config({system: 'ndc'})]) {
    assert.equal(mixEditor(c).mode, 'saved');
    assert.deepEqual(mixPatch(c, 'payg', 0), {});
  }
});

test('una mezcla gradual heredada sin peso público conserva su regla y sus datos', () => {
  const c = config({ ...gradual, mix: { payg: 0, ndc: 0, funded: 1 } });
  const before = structuredClone(c);
  assert.equal(mixEditor(c).mode, 'fallback');
  assert.deepEqual(mixEditor(c).values, { payg: 1, ndc: 0 });
  assert.equal(annual(c).ndc, 0);
  assert.deepEqual(mixPatch(c, 'payg', 50), {});
  assert.deepEqual(c, before);
});

test('Excel conserva la capitalización con transición tanto en los libros anteriores como en los nuevos', async () => {
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({ state: scenario(funded) }));
  const file = 'xl/worksheets/sheet1.xml';
  const original = sheets.get(file);
  assert.ok(original.includes('Meta guardada para el mixto (0 a 1). Objetivo actual del 100 %'));
  const mixed = original.replace(/(<c r="C3"[^>]*><is><t[^>]*>)personalizado/, '$1mixto_progresivo_2027');
  assert.ok(mixed !== original);
  const legacy = mixed.replace(/(?:&quot;|")fundedTransitionPreset(?:&quot;|"):true,/, '');
  assert.ok(legacy !== mixed);
  for (const xml of [original, legacy, mixed]) {
    sheets.set(file, xml);
    const book = buildZipArchive([...sheets].map(([name, data]) => ({ name, data })));
    const copy = await parseImportedModelFile(book, 'prueba.xlsx', DEFAULT_CONFIG);
    if (xml === mixed) {
      assert.equal(copy.config.system, 'mixed');
      assert.equal(copy.edits, 1);
    } else {
      assert.deepEqual(copy.config, funded);
      assert.equal(copy.edits, 0);
    }
  }
});
