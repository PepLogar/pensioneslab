// PL-4.2.7. The two reasons for not working are combined for the fiscal ledger alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { simulate } from '../src/simulation.js';
import { SERIES_VARIABLES, longSeriesCSV } from '../src/domain/series-dictionary.js';
import { AR2024_DEMOGRAPHY } from '../data/official-demography.js';
import { actuarialRow, personAnchors, personsOf } from '../src/domain/actuarial-board.js';

const series = new Map(SERIES_VARIABLES.map(item => [item.id, item]));
const split = row => ['desplazados_sin_recolocar', 'demora_jubilacion_sin_empleo',
  'ayuda_desplazados_automatizacion', 'ayuda_demora_jubilacion'].map(id => series.get(id).get(row));

test('demorar la jubilación sin IA ni robots deja a cero los desplazados por automatización y su ayuda', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, retirementAge: 69, retirementDelayEmployment: .7,
    aiAutomationShare: 0, robotAutomationShare: 0 });
  const result = simulate(config);
  for (const row of result.years) {
    assert.deepEqual(split(row), [0, row.displacedWorkers, 0, row.displacementSupport / 1e6], String(row.year));
  }
  const row = result.years.find(r => r.year === 2050);
  assert.ok(row.delayedOutOfWork > 0 && row.delayedSupport > 0);
  const csv = longSeriesCSV([{ key: 'payg', result }]);
  assert.match(csv, /^2050;payg;desplazados_sin_recolocar;0;personas$/m);
  assert.match(csv, /^2050;payg;ayuda_desplazados_automatizacion;0;MEUR_2026$/m);
  assert.ok(csv.includes(`2050;payg;demora_jubilacion_sin_empleo;${row.delayedOutOfWork};personas`));
  assert.ok(csv.includes(`2050;payg;ayuda_demora_jubilacion;${row.delayedSupport / 1e6};MEUR_2026`));
});

test('la suma de los dos colectivos y sus ayudas reproduce la fila fiscal con y sin demora', () => {
  const both = { displacedWorkers: 1900, delayedOutOfWork: 400, displacementSupport: 17e6, delayedSupport: 5e6 };
  const ai = { displacedWorkers: 1500, displacementSupport: 12e6 };
  assert.deepEqual(split(both), [1500, 400, 12, 5]);
  assert.deepEqual(split(ai), [1500, 0, 12, 0]);
  for (const row of [both, ai]) {
    const [automated, delayed, automationAid, delayAid] = split(row);
    assert.equal(automated + delayed, row.displacedWorkers);
    assert.equal((automationAid + delayAid) * 1e6, row.displacementSupport);
  }
});

// The AR2024 reference is independent of payment cuts and investment returns.
// Test the estimate against the published coverage dates and one intermediate year.
test('la estimación se ancla en 2026 e interpola las coberturas sin depender de las prestaciones', () => {
  const opening = { year: 2026, workers: 22e6, retirees: 7e6 };
  const anchors = personAnchors(opening);
  const ar = year => AR2024_DEMOGRAPHY.annual.find(r => r.year === year);
  const others = ar(2026).publicPensionersPersons - opening.retirees;
  for (const [year, coverage] of [[2026, 68], [2030, 69], [2035, 71], [2050, 77], [2070, 78]]) {
    const row = { year, workers: 20e6, workingPersons: 23e6, retirees: 12e6, averagePensionAnnual: 24000,
      fundedBenefits: 5e9, otherPensionBenefits: 100e9 };
    const alt = { ...row, averagePensionAnnual: 38000, fundedBenefits: 173e9, otherPensionBenefits: 75e9 };
    const expected = row.retirees + others * ar(year).publicPensionersPersons * (100 - coverage)
      / (ar(2026).publicPensionersPersons * 32);
    const people = personsOf(row, anchors);
    assert.ok(Math.abs(people.pensioners - expected) < 1e-6, String(year));
    assert.deepEqual(personsOf(alt, anchors), people);
    const board = actuarialRow(row, null, anchors);
    assert.equal(board.workersPerRetiree, 23 / 12);
    assert.equal(board.contributorsPerPensioner, people.contributors / people.pensioners);
    assert.equal(personsOf({ ...row, retirees: row.retirees + 1000 }, anchors).pensioners, people.pensioners + 1000);
  }
  assert.equal(personAnchors({ ...opening, year: 1985 }), null);
  const historical = { ...opening, year: 1985 };
  assert.ok(Number.isNaN(actuarialRow(historical, null, anchors).contributorsPerPensioner));
  const csv = longSeriesCSV([{ key: 'retro', result: { years: [historical, opening] } }]);
  assert.match(csv, /^1985;retro;cotizantes_por_pensionista;;cociente$/m);
});
