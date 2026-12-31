// Today's rule for automation (1.104; the author, 28/11/2026): the automated hours that are not redeployed keep their
// output, and their wages become capital income that raises every fund's return alike. The rules for financing
// automation decide only how that income is taxed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { describeAutomationParadigmEffect, STATUS_QUO_WAGE_SHARE, CAPITAL_OUTPUT_RATIO } from '../src/progressive-transition.js';
import { MIXED_GRADUAL } from '../src/shared/scenario-labels.js';

const at = (r, y) => r.years.find(p => p.year === y);
// 3.0-c: the rule of 1.104 is now `automationOutputRule` 0 (kept for the scenarios saved with it). With today's rule
// whoever is redeployed adds on top: tests/automation-30c.test.mjs.
const AI = { automationOutputRule: 0, aiAutomationShare: 0.2, automationRedeployment: 0.5 };

test('without displaced hours nothing changes; with them, today\'s rule keeps the output', () => {
  const none = describeAutomationParadigmEffect(2040, { automationRegime: 'status-quo-payroll', aiAutomationShare: 0.2, automationRedeployment: 1 }, { unredeployedShare: 0, paidWorkShare: 1 });
  assert.deepEqual([none.autonomousGdpMultiplier, none.aiCapitalReturnBoost], [1, 0]);
  const some = describeAutomationParadigmEffect(2040, { automationRegime: 'status-quo-payroll', ...AI }, { unredeployedShare: 0.1, paidWorkShare: 0.9, automatedShare: 0.2, progress: 1 });
  assert.ok(Math.abs(some.autonomousGdpMultiplier - 1 / 0.9) < 1e-12, 'the displaced hours\' output stays');
  assert.ok(Math.abs(some.aiCapitalReturnBoost - STATUS_QUO_WAGE_SHARE * 0.1 / CAPITAL_OUTPUT_RATIO) < 1e-12, 'their wages over the capital stock');
  const base = simulate(validateConfig(DEFAULT_CONFIG)), ai = simulate(validateConfig({ ...DEFAULT_CONFIG, ...AI }));
  assert.ok(Math.abs(at(ai, 2050).gdp / at(base, 2050).gdp - 1) < 0.005, 'GDP does not fall');
  assert.ok(at(ai, 2050).payrollGDP < at(base, 2050).payrollGDP - 0.02, 'the wage share does');
  // Today's rule: the machines keep the output of the 20 % they do and the half redeployed adds its own (1 + 0,2 × 0,5).
  const now = simulate(validateConfig({ ...DEFAULT_CONFIG, ...AI, automationOutputRule: 1 }));
  assert.ok(Math.abs(at(now, 2050).gdp / at(base, 2050).gdp - 1.1) < 0.033, 'with the physical rule the redeployed add');
});

test('every fund earns the same capital income: the default portfolio too', () => {
  const plain = simulate(validateConfig({ ...DEFAULT_CONFIG, ...MIXED_GRADUAL })), ai = simulate(validateConfig({ ...DEFAULT_CONFIG, ...MIXED_GRADUAL, ...AI }));
  assert.ok(at(ai, 2070).fundedAssetsGDP > at(plain, 2070).fundedAssetsGDP + 3);
});
