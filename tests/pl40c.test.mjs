// PL-4.0c · The three minor caveats of GPT's approval of PL-4.0b (Mesa 008, «Visto_Bueno_PL40b_y_DL02b_GPT»):
// 1. the persons the engine counts are «ocupados», and the contributors of every class (24,42 M in 2026, the actuary's
//    board) go apart; 2. «Qué se rompe» no longer names the S0 index; 3. the link kept on reload is in
//    tests/migration-copy-30f.test.mjs. The engine's figures do not change.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AR2024_DEMOGRAPHY } from '../data/official-demography.js';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { SERIES_VARIABLES, seriesContext, dictionaryCSV } from '../src/domain/series-dictionary.js';
import { actuarialRow, personAnchors, PERSONS_ANCHOR_YEAR } from '../src/domain/actuarial-board.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { sustainabilityLight } from '../src/domain/sustainability-light.js';
import { riskPathOf } from '../src/views/risk-strip.js';
import { breakStory } from '../src/domain/break-story.js';
import { selectSystemPatch, FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';

const base = validateConfig(DEFAULT_CONFIG);
const result = simulate(base);
const series = id => SERIES_VARIABLES.find(item => item.id === id);

test('PL-4.0c · the engine\'s persons are «ocupados»; the contributors of every class are the board\'s', () => {
  for (const gone of ['cotizantes', 'cotizantes_por_jubilado']) assert.equal(series(gone), undefined, gone);
  const context = seriesContext(result);
  const at = year => result.years.find(r => r.year === year);
  const anchors = personAnchors(at(PERSONS_ANCHOR_YEAR));
  for (const year of [2026, 2050]) {
    const row = at(year), board = actuarialRow(row, at(year - 1), anchors);
    assert.equal(series('ocupados').get(row, context), row.workingPersons ?? row.workers);
    assert.equal(series('ocupados_por_jubilado').get(row, context), board.workersPerRetiree);
    assert.equal(series('cotizantes_todas_clases').get(row, context), board.contributors);
    assert.equal(series('cotizantes_por_pensionista').get(row, context), board.contributorsPerPensioner);
  }
  // 22,44 M ocupados and 24,42 M contributors in 2026; 2,32 contributors per pensioner.
  assert.equal(Math.round(series('ocupados').get(at(2026), context) / 1e4) / 100, 22.44);
  assert.equal(Math.round(series('cotizantes_todas_clases').get(at(2026), context) / 1e4) / 100, 24.42);
  assert.equal(series('cotizantes_por_pensionista').get(at(2026), context).toFixed(2), '2.32');
  // The demographic proxy uses 68 % old-age coverage in 2026 and 77 % in 2050.
  const ar = year => AR2024_DEMOGRAPHY.annual.find(r => r.year === year);
  const others = (ar(2026).publicPensionersPersons - at(2026).retirees)
    * (ar(2050).publicPensionersPersons * .23) / (ar(2026).publicPensionersPersons * .32);
  const estimate = series('cotizantes_todas_clases').get(at(2050), context) / (at(2050).retirees + others);
  assert.ok(Math.abs(series('cotizantes_por_pensionista').get(at(2050), context) - estimate) < 1e-12);
  assert.doesNotMatch(dictionaryCSV(), /^cotizantes;|^cotizantes_por_jubilado;/m);
});

test('PL-4.0c · the workbook calls them «Ocupados» and adds the contributors of every class', () => {
  const source = fs.readFileSync(new URL('../src/shared/excel-models-io.js', import.meta.url), 'utf8');
  for (const header of ['Ocupados', 'Ocupados_por_Jubilado', 'Deuda_Por_Ocupado_EUR', 'Capital_Fondo_Por_Ocupado_EUR']) assert.ok(source.includes(`'${header}'`), header);
  for (const header of ['Cotizantes', 'Cotizantes_por_Jubilado', 'Deuda_Por_Cotizante_EUR', 'Capital_Fondo_Por_Cotizante_EUR']) assert.ok(!source.includes(`'${header}'`), header);
  assert.match(source, /'cotizantes_todas_clases', 'cotizantes_por_pensionista'\]/);
});

test('PL-4.0c · «Qué se rompe» names neither the S0 index nor the Commission\'s thresholds', () => {
  for (const key of ['payg', 'ndc', 'funded', 'mixed', 'progressive', 'mixedGradual']) {
    const config = validateConfig({ ...base, ...(key === 'payg' ? {} : selectSystemPatch(key, base, FLAGSHIP_PROGRESSIVE)) });
    const run = simulate(config), verdict = computeVerdict(run, { config });
    const story = breakStory({ verdict, light: sustainabilityLight(verdict, riskPathOf(verdict)), result: run, config });
    if (!story) continue;
    const text = `${story.what} ${story.why} ${story.effect}`;
    assert.doesNotMatch(text, /S0|Comisión|zona de riesgo/, key);
  }
});
