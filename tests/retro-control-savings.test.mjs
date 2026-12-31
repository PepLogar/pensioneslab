import test from 'node:test';
import assert from 'node:assert/strict';
import { portfolioRealReturn } from '../data/global-portfolio-1985-2025.js';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE, FLAGSHIP_RETRO_1985 } from '../src/shared/scenario-labels.js';
import { describeTrainJourney } from '../src/train-journey.js';
import { ledgerFailures } from './helpers/ledger.mjs';

const allYears = run => [...run.historicalYears.slice(0, -1), ...run.years];
const savings = { fundedExtraContribution: .03 };

// A null reform keeps the whole ordinary retirement contribution in PAYG.
// Turning the statutory brake off avoids comparing two different MEI rules.
for (const capitalizationStyle of ['balanced-standard', 'sovereign-captive']) {
  test(`1985 · reforma nula con 3 puntos de ahorro extra, ${capitalizationStyle}`, t => {
    const config = validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_RETRO_1985, ...savings, capitalizationStyle,
      transitionMode: 'linear-ramp', transitionTargetFunded: 0, transitionNdcShare: 0, closingClause: 'off' });
    const run = simulate(config);
    const control = run.control1985;
    assert.equal(control.config.system, 'payg');
    assert.equal(control.config.transitionMode, 'none');
    assert.equal(control.config.retro1985, 0);
    assert.equal(control.config.capitalizationStyle, capitalizationStyle);
    assert.equal(control.config.fundedExtraContribution, config.fundedExtraContribution);
    const a = allYears(run), b = allYears(control);
    assert.equal(a.length, 2070 - 1984 + 1);
    assert.equal(b.length, a.length);
    assert.deepEqual(ledgerFailures(a), []);
    assert.deepEqual(ledgerFailures(b), []);
    for (const [i, row] of a.entries()) {
      assert.equal(row.year, b[i].year);
      assert.equal(row.fundedContributions, 0);
      if (row.year > 1984) assert.ok(row.fundedExtraContributions > 0);
      for (const field of ['fundedContributions', 'fundedExtraContributions', 'fundedInvestmentReturn',
        'averagePensionAnnual', 'fundedAssets', 'debt', 'debtGDP', 'cash']) {
        assert.equal(row[field], b[i][field], `${row.year} ${field}`);
      }
    }
    const marketYear = b.find(row => row.year === 2008);
    if (capitalizationStyle === 'sovereign-captive') {
      assert.equal(run.assumptions.historicalPortfolio, null);
      assert.ok(marketYear.captiveFirstCouponNominal > 0 && marketYear.captiveSecondCouponNominal > 0);
    } else {
      assert.equal(Math.sign(marketYear.fundedInvestmentReturn), Math.sign(portfolioRealReturn(2008) - config.feeRate));
    }
    const first = control.years[0];
    assert.equal(first.year, 2026);
    assert.ok(first.debtAdded > 0 && first.debtRefinanced > 0);
    const journey = describeTrainJourney(control);
    assert.equal(journey.stations[0].status, 'historical');
    assert.equal(journey.stations[0].fundingDecision, false);
    assert.equal(journey.firstFundingYear, first.year);
    assert.equal(journey.firstRefinancingYear, first.year);
    t.diagnostic(`2026 · ${(first.averagePensionAnnual / 12).toFixed(2)} €/mes, fondo ${(first.fundedAssets / 1e6).toFixed(2)} M€, deuda ${first.debtGDP.toFixed(4)} % del PIB`);
  });
}

test('la aportación extra entra una vez en el fondo y queda fuera de las cuotas ordinarias', () => {
  for (const patch of [{ system: 'ndc' }, FLAGSHIP_PROGRESSIVE]) {
    const { years } = simulate(validateConfig({ ...DEFAULT_CONFIG, ...patch, ...savings }));
    assert.deepEqual(ledgerFailures(years), []);
    // The runoff transition initially invests only the extra savings. Check
    // both inflows together once part of the ordinary contribution moves.
    const mixed = patch.system === 'mixed';
    const index = mixed ? years.findIndex(p => p.fundedContributions > 0) : 1;
    assert.ok(index > 0);
    const row = years[index];
    assert.ok(row.fundedExtraContributions > 0);
    assert.equal(row.fundedContributions > 0, mixed);
    const changed = delta => ledgerFailures([years[index - 1], { ...row, ...delta }]);
    assert.match(changed({ fundedExtraContributions: 0 }).join(' '), /fund ledger/);
    assert.match(changed({ totalContributions: row.totalContributions + row.fundedExtraContributions }).join(' '), /one allocation/);
  }
});
