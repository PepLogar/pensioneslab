// 2.2.0 (Mesa 006, task 6.1b) · The common verdict without GDP and the four engine fixes of the canonical Demarquía.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { selectSystemPatch, FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';
import { simulate } from '../src/simulation.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { sustainabilityLight } from '../src/domain/sustainability-light.js';
import { riskPathOf } from '../src/views/risk-strip.js';
import { describeCashStress, interestPer100, debtYearsOfRevenue, CASH_STRESS_INTEREST_PER_100, CASH_STRESS_YEARS } from '../src/shared/cash-stress.js';
import { hotRules, hotAttrs } from '../src/domain/hot-cells.js';

const base = validateConfig(DEFAULT_CONFIG);
const lightOf = config => { const result = simulate(config), verdict = computeVerdict(result, { config }); return { result, verdict, light: sustainabilityLight(verdict, riskPathOf(verdict)) }; };
const at = (result, year) => result.years.find(r => r.year === year);
const point = (year, interest, debt, revenue = 100) => ({ year, interest, debt, totalPublicRevenue: revenue, totalPublicSpending: revenue, stateBalance: 0, debtMaturities: 10 });

test('the rule: interest above 9 per 100 of revenue three years in a row, with the debt in years of revenue rising each year', () => {
  assert.deepEqual([CASH_STRESS_INTEREST_PER_100, CASH_STRESS_YEARS], [9, 3]);
  const rising = [point(2026, 5, 200), point(2027, 9.5, 210), point(2028, 10, 220), point(2029, 11, 230), point(2030, 12, 240)];
  assert.equal(describeCashStress(rising).firstSustainedHighYear, 2027, 'the first of the three years');
  const falling = [point(2026, 12, 400), point(2027, 12, 390), point(2028, 12, 380), point(2029, 12, 370)];
  const f = describeCashStress(falling);
  assert.equal(f.firstSustainedHighYear, null, 'a high bill with the debt falling warns, it does not break');
  assert.equal(f.firstInheritedFallingYear, 2027);
  const broken = [point(2026, 5, 200), point(2027, 10, 210), point(2028, 10, 220), point(2029, 8.9, 230), point(2030, 10, 240)];
  assert.equal(describeCashStress(broken).firstSustainedHighYear, null, 'two years and a pause do not make three in a row');
  // Both yardsticks are euros of the same year: scaling every price leaves them untouched.
  const scaled = rising.map(r => ({ ...r, interest: r.interest * 0.6, debt: r.debt * 0.6, totalPublicRevenue: r.totalPublicRevenue * 0.6 }));
  assert.ok(Math.abs(interestPer100(scaled[2]) - interestPer100(rising[2])) < 1e-12 && Math.abs(debtYearsOfRevenue(scaled[2]) - debtYearsOfRevenue(rising[2])) < 1e-12);
});

