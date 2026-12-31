import test from 'node:test';
import assert from 'node:assert/strict';
import { cohortTransitionWeights } from '../src/progressive-transition.js';
import { ledgerFailures } from './helpers/ledger.mjs';
import { DEFAULT_CONFIG as d, validateConfig as valid } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE as prog, FLAGSHIP_RETRO_1985 as retro } from '../src/shared/scenario-labels.js';
import { simulate } from '../src/simulation.js';

const sim = patch => simulate(valid({ ...d, ...patch }));
const last = r => r.years.at(-1);
const epsilon = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);

test('4.2.21 · cuota cero, continuidad de la base del MEI y mezcla dormida', () => {
  const review = r => r.closingClause.evaluations.find(e => e.year === 2028);
  const preset = { ...prog, closingClauseAnySystem: 1, lafferFullResponse: 0, closingClause: 'strict' };
  const zero = funded => sim({ ...preset, contributionRate: 0, mix: { payg: 1-funded, ndc: 0, funded } });
  const a = zero(0), b = zero(1), almost = sim({ ...preset, contributionRate: .000001 });
  assert.deepEqual(review(a), review(b));
  epsilon(review(a).net, review(almost).net, .000001);
  epsilon(last(a).debtGDP, last(b).debtGDP);
  epsilon(last(a).debtGDP, last(almost).debtGDP, .01);
  assert.deepEqual(ledgerFailures(a.years), []);
  for (const [i, p] of a.years.entries()) {
    assert.equal(p.fundedContributions, 0);
    assert.equal(p.fundedAssets, 0);
    epsilon(p.effectiveFundedWeight, almost.years[i].effectiveFundedWeight);
  }
  for (const mode of [retro, { ...prog, system: 'funded', transitionMode: 'cohort-ramp' }]) {
    const run = contributionRate => sim({ ...mode, contributionRate, closingClause: 'off' });
    const z = run(0), tiny = run(.000001);
    for (const [i, p] of z.years.entries()) epsilon(p.effectiveFundedWeight, tiny.years[i].effectiveFundedWeight);
    assert.deepEqual(ledgerFailures(z.years), []);
  }
});

test('4.2.21 · solo nuevas altas, sin excluir migraciones tardías ni reclasificar por edad', () => {
  const cfg = { ...prog, transitionMode: 'new-entrants', transitionPublicPillar: 'payg-bridge', closingClause: 'off' };
  const weights = (item, c=cfg) => cohortTransitionWeights(item, 2027, c, d.mix);
  const young = { birthYear: 1999, hasWorked: true };
  assert.equal(weights(young, { ...cfg, transitionMode: 'entrants-only' }).funded, .5);
  assert.equal(weights(young).payg, 1);
  assert.equal(weights({ ...young, entryYear: 2026 }).funded, 0);
  assert.equal(weights({ birthYear: 1975, entryYear: 2027 }).funded, .5);
  const r = sim(cfg);
  assert.ok(r.years[1].effectiveFundedWeight > 0 && r.years[1].effectiveFundedWeight < .5);
  assert.ok(last(r).effectiveFundedWeight > r.years[1].effectiveFundedWeight);
  assert.deepEqual(ledgerFailures(r.years), []);
});

test('4.2.21 · la tasa de alta es independiente de la cartera histórica y conserva las reservas', () => {
  const fixed = (realReturn, annuityRate) => sim({ ...retro, closingClause: 'off', independentAnnuity: 1, annuityRate, realReturn });
  const a = fixed(0, .02), b = fixed(.06, .02), c = fixed(0, 0);
  const y = r => r.historicalYears.find(p => p.year === 2025);
  for (const key of ['newAwardFundedCapitalPerRetiree', 'newAwardAnnuityAnnual', 'fundedBenefits', 'retiredFundedAssets'])
    epsilon(y(a)[key], y(b)[key], .005); // historical deviations can differ by floating-point rounding
  epsilon(y(a).newAwardTechnicalRate, .02);
  epsilon(y(c).newAwardTechnicalRate, 0);
  epsilon(y(c).newAwardFundedCapitalPerRetiree, y(a).newAwardFundedCapitalPerRetiree);
  assert.ok(y(c).newAwardAnnuityAnnual < y(a).newAwardAnnuityAnnual);
  assert.ok(y(a).fundedAnnualAdjustment !== 0);
  assert.notEqual(last(a).fundedInvestmentReturn, last(b).fundedInvestmentReturn);
  for (const run of [a, b, c]) {
    assert.deepEqual(ledgerFailures(run.historicalYears), []);
    assert.deepEqual(ledgerFailures(run.years), []);
  }
});

test('4.2.21 · desglose frente a dos trayectorias sin realimentación del freno', () => {
  const run = spendingAdaptation => sim({ productivityGrowth: -.005, spendingAdaptation, closingClause: 'off' });
  const base = run(0), chosen = run(1);
  let interest = 0;
  for (const [i, p] of chosen.years.entries()) {
    const q = base.years[i];
    if (i) interest += p.interest;
    epsilon(p.cumulativeInterest, interest, .01);
    epsilon(p.spendingReferenceGDP, q.spendingGDP, .01);
    epsilon(p.spendingOtherDelta, p.otherPrimarySpending-q.otherPrimarySpending, .01);
    epsilon(p.spendingPensionDelta, p.otherPensionBenefits-q.otherPensionBenefits, .01);
  }
});
