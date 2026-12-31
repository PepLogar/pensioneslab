import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, BASE_YEAR } from '../src/shared/default-config.js';
import { pensionToWage, describeSustainability } from '../src/sustainability.js';
import { describePensionAdequacy } from '../src/shared/crisis-narrative.js';
import { firstOutsideYear } from '../src/domain/consola-measures.js';

const NO_LIMIT = { maxDebtGDP: 500, maxPensionGapGDP: 30 };

test('pensionToWage ignores both legacy transfers, even when present in a row', () => {
  assert.equal(pensionToWage({ replacementRate: 0.5, wage: 30000 }), 0.5);
  // PL-4.0: the pension bonus of the Demarquía regime left with it; a stray one in an old row is not read.
  const future = { citizenDividendEffectiveMonthly: 250, citizenDividendMonthly: 999, demarquiaPensionBonusAnnual: 1800 };
  assert.ok(Math.abs(pensionToWage({ replacementRate: 0.3, wage: 30000, futureScenario: future }) - 0.3) < 1e-12);
  assert.ok(Math.abs(pensionToWage({ replacementRate: 0.3, wage: 12000, futureScenario: { citizenDividendMonthly: 100 } }) - 0.3) < 1e-12);
  assert.equal(pensionToWage({ replacementRate: 0.3, wage: 0, futureScenario: future }), 0.3);
  assert.equal(pensionToWage({ wage: 30000 }), null);
});

test('default run: the dividend is zero, so the measure is the replacement rate', () => {
  const run = simulate({ ...DEFAULT_CONFIG });
  for (const p of run.years) assert.equal(pensionToWage(p), p.replacementRate, String(p.year));
});

test('selecting the original capital regime keeps the replacement rate unchanged', () => {
  const run = simulate({ ...DEFAULT_CONFIG, automationRegime: 'capital-boom-dividend' });
  for (const p of run.years) {
    assert.equal(p.futureScenario.citizenDividendMonthly, 0, String(p.year));
    assert.equal(p.futureScenario.citizenDividendEffectiveMonthly, 0, String(p.year));
    assert.equal(pensionToWage(p), p.replacementRate, String(p.year));
  }
});

test('with automation, adequacy, personal limits and sustainability use only the paid pension', () => {
  const run = simulate({ ...DEFAULT_CONFIG, automationRegime: 'capital-boom-dividend', aiAutomationShare: .2 });
  const late = run.years.at(-1);
  assert.equal(run.years[1].futureScenario.citizenDividendMonthly, 0);
  assert.equal(late.futureScenario.citizenDividendEffectiveMonthly, 0);
  const floor = late.replacementRate + 0.01;
  assert.equal(describePensionAdequacy(run.years, { floor }).path.at(-1).adequate, false);
  const limits = { ...NO_LIMIT, minReplacementRate: floor * 100 };
  assert.equal(describeSustainability(run, limits).years.at(-1).breaches.adequacy, true);
  const lastOnly = { years: [{ ...late, year: BASE_YEAR + 1, debtGDP: 0, pensionGapGDP: 0 }] };
  assert.equal(firstOutsideYear(lastOnly, limits), BASE_YEAR + 1);
  // Every year the three agree on the breach of the same floor.
  const adequacy = describePensionAdequacy(run.years, { floor }).path;
  const sustainability = describeSustainability(run, limits).years;
  run.years.forEach((p, k) => {
    assert.equal(adequacy[k].rate, pensionToWage(p), String(p.year));
    assert.equal(sustainability[k].breaches.adequacy, !adequacy[k].adequate, String(p.year));
    const one = { years: [{ ...p, year: BASE_YEAR + 1, debtGDP: 0, pensionGapGDP: 0 }] };
    assert.equal(firstOutsideYear(one, limits) !== null, !adequacy[k].adequate, String(p.year));
  });
});
