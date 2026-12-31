import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';
import { captiveAllocation } from '../src/captive-portfolio.js';
import { captiveRepressionRate, cohortCapitalizationReturns } from '../src/progressive-transition.js';
import { ledgerFailures, ledgerTolerance } from './helpers/ledger.mjs';

const config = validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_PROGRESSIVE,
  capitalizationStyle: 'sovereign-captive', retirementAge: 69,
  paymentAdjustments: [{ year: 2027, publicPensionCut: 0, otherSpendingCut: 0.30 }] });
const exchange = year => [{ year, haircut: 0.2, termYears: 20, nominalRate: 0.07,
  fundedSovereignShare: 0.15, creditorDiscountRate: 0.03 }];
const run = debtRestructurings => simulate(validateConfig({ ...config, debtRestructurings })).years;
const close = (x, y) => assert.ok(Math.abs(x - y) <= ledgerTolerance(x, y), x + ' != ' + y);

test('a captive exchange is neutral without debt and capped at the surviving bonds with partial coverage', () => {
  const ordinary = run([]);
  const changed = run(exchange(2070));
  const last = changed.at(-1), before = ordinary.at(-1);
  assert.equal(ordinary.at(-2).debt, 0);
  assert.equal(last.debtRestructuring.originalPrincipalNominal, 0);
  assert.ok(last.captiveCashNominal > 0);
  assert.equal(last.captiveBondShare, 0);
  assert.equal(last.captiveSecondHalfBondShare, 0);
  for (const k of ['fundedInvestmentReturn', 'fundedAssets', 'fundedBenefits', 'averagePensionAnnual',
    'captiveInterestSaving', 'interest', 'debt', 'cash']) assert.equal(last[k], before[k], k);
  assert.deepEqual(ledgerFailures(changed), []);

  // The same path passes through partial coverage before debt runs out.
  const prior = ordinary.find(r => r.debt > 0 && r.fundedAssets > r.debt && r.year < 2070);
  assert.ok(prior);
  const partial = run(exchange(prior.year + 1));
  const p = partial.find(r => r.year === prior.year + 1);
  const debt = prior.debt * prior.priceIndex;
  close(p.fundedRestructuringLoss, prior.debt * 0.2);
  close(p.captiveHoldingsNominal, debt * 0.8);
  close(p.captiveCashNominal, (prior.fundedAssets - prior.debt) * prior.priceIndex);
  close(p.captiveCashNominal + p.captiveHoldingsNominal, (prior.fundedAssets - p.fundedRestructuringLoss) * prior.priceIndex);
  assert.ok(p.captiveBondShare > 0 && p.captiveBondShare < 1);
  close(p.captiveSecondHalfHoldingsNominal, p.debt * p.priceIndex);
  assert.ok(p.captiveSecondHalfCashNominal > 0);
  close(p.captiveInterestSaving * p.priceIndex, .5 * (p.captiveHoldingsNominal + p.captiveSecondHalfHoldingsNominal) * captiveRepressionRate(prior.debtGDP));
  assert.deepEqual(ledgerFailures(partial), []);

  // The fund owns the entire debt when it is bought back. Only the opening
  // ledger earns a coupon. Compare two actual exchanges differing only by rate.
  const payoff = ordinary.find(r => r.debt === 0).year;
  const rows = [0, .07].map(nominalRate => run([{ ...exchange(payoff)[0], nominalRate }]));
  const [a, b] = rows.map(series => series.find(r => r.year === payoff));
  for (const row of [a, b]) {
    close(row.debtBuybacks * row.priceIndex, row.debtRestructuring.remainingPrincipalNominal);
    assert.equal(row.grossDebtIssuance, 0);
    assert.equal(row.captiveSecondHalfHoldingsNominal, 0);
    assert.equal(row.captiveSecondCouponNominal, 0);
    close(row.captiveFirstCouponNominal, row.interest * row.priceIndex);
  }
  close(b.captiveFirstCouponNominal - a.captiveFirstCouponNominal, .5 * b.captiveHoldingsNominal * .07);

  // The two actual Treasury ledgers determine accrual, including rollover.
  assert.ok(ordinary.some(r => r.debtRefinanced > 0 && r.captiveSecondHalfHoldingsNominal > 0));
  for (const series of [ordinary, partial, ...rows]) {
    for (const [i, row] of series.entries()) {
      if (!i) continue;
      const previous = series[i - 1];
      const first = row.captiveHoldingsNominal, second = row.captiveSecondHalfHoldingsNominal;
      const closing = row.debtVintageLedger.reduce((s, v) => s + v.principalNominal, 0);
      assert.ok(second <= closing + .01);
      const closingCoupon = row.debtVintageLedger.reduce((s, v) => s + v.principalNominal * v.nominalRate, 0);
      const rate = closing > 0 ? closingCoupon / closing : 0;
      const repression = captiveRepressionRate(previous.debtGDP);
      close(row.captiveFirstCouponNominal, .5 * first * (row.openingEffectiveNominalRate - repression));
      close(row.captiveSecondCouponNominal, .5 * second * (rate - repression));
      close(row.captiveInterestSaving * row.priceIndex, .5 * (first + second) * repression);
      const opening = row.debtRestructuring?.remainingPrincipalNominal ?? previous.debt * previous.priceIndex;
      const otherCoupons = .5 * ((opening - first) * row.openingEffectiveNominalRate + (closing - second) * rate);
      close(row.captiveFirstCouponNominal + row.captiveSecondCouponNominal + otherCoupons, row.interest * row.priceIndex);
    }
  }
});

test('only covered bonds bear the coupon, repression and shocks, the whole portfolio bears inflation and fees', () => {
  const previousDebtGDP = 200, inflation = 0.02, previousStateRate = 0.07;
  for (const [fund, debt, haircut, bonds, cash] of [
    [150, 100, 0.2, 80, 50], [150, 0, 0, 0, 150], [150, 100, 1, 0, 50], [100, 150, 0.2, 80, 0]
  ]) {
    const { share, bonds: covered, cash: excess } = captiveAllocation(fund, debt, haircut);
    assert.deepEqual([covered, excess], [bonds, cash]);
    const options = { config: { ...config, marketShock: -0.2 }, previousDebtGDP, previousStateRate, inflation, year: 2039, captiveBondShare: share };
    const r = cohortCapitalizationReturns(options);
    const expected = (1 + (previousStateRate - captiveRepressionRate(previousDebtGDP)) * bonds / (bonds + cash)) /
      (1 + inflation) - 1 - Math.max(config.feeRate, 0.006);
    assert.ok(Math.abs(r.headlineNetReturn - expected) < 1e-12);
    assert.ok(Math.abs((1 + r.activeHalfReturn) ** 2 - 1 - (expected - 0.2 * 0.40 * share)) < 1e-12);
    assert.ok(Math.abs((1 + r.retiredHalfReturn) ** 2 - 1 - (expected - 0.2 * 0.30 * share)) < 1e-12);
  }
});
