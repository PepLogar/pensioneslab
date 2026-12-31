// Fixes from the second part of an outside review (28/11/2026, 1.98.2): the tables say what they show.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';

const text = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('with the year at 2070, the second debt figure is 2050, never the same one twice', () => {
  const page = text('src/pages/consola.js');
  assert.match(page, /const otherYear = year => year === END_YEAR \? 2050 : END_YEAR;/);
  assert.doesNotMatch(page, /Deuda \$\{END_YEAR\}/);
});

test('the starting year already has a deficit: the report says so, not «for the first time» later', () => {
  const config = validateConfig(DEFAULT_CONFIG), run = simulate(config);
  assert.ok(run.years[0].stateBalanceGDP < 0, '2026 has a deficit');
  const report = buildScenarioReport({ config }, run);
  assert.ok(report.milestones.some(m => m.year === 2026 && /ya tiene déficit en el año de partida/.test(m.label)));
  assert.ok(!report.milestones.some(m => /por primera vez: tiene déficit/.test(m.label)));
});

test('the 1985 experiment says why its 2026 is not the real one; «Falta» says a surplus is not the State\'s', () => {
  const page = text('src/pages/consola.js');
  // Since 1.108 in the notes under the legend, one item each; since 1.110 the only notes there.
  assert.match(page, /const notes = result\.retro1985 \? retroNote\(result, reference, light, state\.limits\) : \[\];/);
  assert.match(page, /Hasta 2025 sigue la historia: tipos, inflación y crecimiento de España/); // 1.99: history, not a fixed 4 %
  // 1.113 took «Falta % PIB» out of both tables (a sub-box that does not exist in the Caja Única); this test had kept
  // the old count since then and failed (found in 2.0.0).
  assert.equal((page.match(/title="Lo que les falta a las pensiones públicas/g) ?? []).length, 0, 'gone from both tables since 1.113');
  const report = text('src/pages/informe.js');
  assert.match(report, /retro \? 'Ganadas hasta 1984' : 'Ganadas hasta 2026 e incapacidad'/);
  assert.match(report, /retro \? 'Reparto, ganado desde 1985' : 'Reparto, ganado desde 2027'/);
});

test('«Riesgo» says which system it computes, and that the first pension is not the average one', () => {
  const page = text('src/pages/riesgo.js');
  assert.match(page, /Tu escenario en la consola: .*Aquí se calcula el sistema que elijas\./);
  assert.match(page, /Primera pensión: la de quien se jubila en 2070\. La consola da la pensión media/);
});
