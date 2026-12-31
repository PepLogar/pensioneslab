import test from 'node:test';
import assert from 'node:assert/strict';
import { ledgerFailures } from './helpers/ledger.mjs';
import { settingsPatch } from '../src/shared/settings-panel.js';
import {DEFAULT_CONFIG as d,validateConfig as valid} from '../src/shared/default-config.js';
import {FLAGSHIP_PROGRESSIVE as prog, FLAGSHIP_RETRO_1985 as retro} from '../src/shared/scenario-labels.js';
import {simulate} from '../src/simulation.js';

const run = patch => simulate(valid({ ...d, ...patch }));

test('el freno recuerda la lectura estricta y solo descuenta cuotas públicas en la proyección', () => {
  const paused = valid({ ...d, ...settingsPatch('closingClause', false, { ...d, closingClause: 'strict' }) });
  assert.equal(paused.closingClause, 'off-strict');
  assert.equal(settingsPatch('closingClause', true, paused).closingClause, 'strict');
  assert.equal(settingsPatch('clauseReading', 'airef', paused).closingClause, 'off');
  for (const system of [{ system: 'funded', transitionMode: 'none' }, prog]) {
    const cfg = { ...system, closingClauseAnySystem: 1, lafferFullResponse: 0 };
    const reference = run({ ...cfg, closingClause: 'off' }).years;
    const trial = run({ ...cfg, closingClause: 'strict', contributionRate: .17 });
    const review = trial.closingClause.evaluations.find(e => e.year === 2028);
    const delta = trial.years.filter(r => r.year <= 2050).reduce((sum, r, i) =>
      sum + (r.publicContributions - (r.closingClauseContributions ?? 0) - reference[i].publicContributions) / r.gdp, 0);
    assert.ok(Math.abs(review.impactAverage - (.013 + delta / 29)) < 1e-12);
    assert.deepEqual(ledgerFailures(trial.years), []);
  }
});

test('la adaptación interpola la base del gasto, sin alterar la producción ni la historia de 1985', () => {
  const results = [0, .5, 1].map(spendingAdaptation => run({ ...retro, productivityGrowth: -.005, spendingAdaptation }));
  for (const select of [r => r.years, r => r.control1985.years]) {
    const [a, b, c] = results.map(select);
    assert.notEqual(a.at(-1).spendingGDP, c.at(-1).spendingGDP);
    for (const rows of [a, b, c]) assert.deepEqual(ledgerFailures(rows), []);
    b.forEach((row, i) => {
      assert.equal(row.gdp, a[i].gdp);
      assert.equal(row.gdp, c[i].gdp);
      assert.ok(Math.abs(row.spendingGDP - (a[i].spendingGDP + c[i].spendingGDP) / 2) < .01);
      if (row.year <= 2026) assert.equal(a[i].spendingGDP, c[i].spendingGDP);
    });
  }
});
