// The experiment since 1985 follows history to 2025 and carries its control (1.99; the author, 28/11/2026, after an
// outside review): Spain's 10-year yield, inflation and real GDP growth, a 70/30 portfolio for its fund, and the same
// world without the reform to compare with. The historical cut and the dated payment calendar are independent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ledgerFailures } from './helpers/ledger.mjs';
import { configForStateVersion } from '../src/risk-state-migration.js';
import { simulate } from '../src/simulation.js';
import { historicalFinancing } from '../src/domain/retrospective-notes.js';
import { DEFAULT_CONFIG } from '../src/shared/default-config.js';
import { comparisonConfigs } from '../src/shared/scenario-labels.js';
import { HISTORICAL_RATES_SPAIN as RATES } from '../data/historical-rates-spain.js';
import { GLOBAL_PORTFOLIO, portfolioRealReturn } from '../data/global-portfolio-1985-2025.js';
import { CUTTABLE_SHARE_2026, generalOtherCut } from '../src/retrospective-model-1985.js';
import { otherSpendingEligibleOf } from '../src/payment-spending-adjustment.js';

const retro = comparisonConfigs(DEFAULT_CONFIG, { includeRetro1985: true }).find(e => e.key === 'retro1985').config;
const run = simulate(retro);
const at = (r, y) => r.years.find(p => p.year === y);

test('the series are complete and as published at their ends', () => {
  for (let y = 1984; y <= 2025; y++) for (const k of ['bond10y', 'cpi', 'gdpReal']) assert.ok(Number.isFinite(RATES.years[y][k]), `${y} ${k}`);
  assert.equal(RATES.years[1984].bond10y, 16.5225);
  assert.equal(RATES.years[2020].gdpReal, -10.9400706350371);
  assert.deepEqual([GLOBAL_PORTFOLIO.years[2024].stocks, GLOBAL_PORTFOLIO.years[2024].bonds, GLOBAL_PORTFOLIO.years[2025].stocks, GLOBAL_PORTFOLIO.years[2025].bonds], [24.88, -1.64, 17.78, 7.8]);
  assert.deepEqual([GLOBAL_PORTFOLIO.years[2024].usInflation, GLOBAL_PORTFOLIO.years[2025].usInflation].map(v => v.toFixed(2)), ['2.89', '2.68']);
  const all = Array.from({ length: 41 }, (_, i) => portfolioRealReturn(1985 + i));
  const geo = all.reduce((p, r) => p * (1 + r), 1) ** (1 / all.length) - 1;
  assert.ok(geo > 0.07 && geo < 0.08, `70/30 real ${geo}`);
});

test('the control is pay-as-you-go without the reform, in the same world; the transition is paid with debt', () => {
  const control = run.control1985;
  assert.equal(control.config.system, 'payg');
  assert.equal(control.config.transitionMode, 'none');
  assert.equal(at(control, 2026).fundedAssetsGDP, 0);
  assert.ok(at(run, 2026).debtGDP > at(control, 2026).debtGDP + 40, 'the transition leaves more debt in 2026');
  assert.ok(at(run, 2026).fundedAssetsGDP > 150, 'and a fund');
  assert.ok(at(run, 2070).debtGDP < at(control, 2070).debtGDP, 'but less debt by 2070');
  // The 1984 interest is the 1984 yield on the opening debt.
  const first = run.historicalYears[0];
  assert.equal(first.year, 1984);
  assert.ok(Math.abs(first.interest / first.gdp - 0.40 * 0.165225) < 0.002, `${first.interest / first.gdp}`);
});

test('1985–2025 is explicit, shared with the control and independent of adding a payment row in 2050', () => {
  const row = { year: 2027, publicPensionCut: 0, otherSpendingCut: .05, routeSavings: true };
  const old = { ...retro, paymentAdjustments: [row] };
  delete old.retroOtherSpendingCut;
  const legacy = configForStateVersion(old, 50);
  assert.equal(generalOtherCut(legacy), .05);
  assert.equal(generalOtherCut(old), 0);
  const two = [row, { ...row, year: 2050 }];
  assert.equal(generalOtherCut(configForStateVersion({ ...old, paymentAdjustments: two }, 50)), 0);
  const cut = simulate(legacy);
  const repeated = simulate({ ...legacy, paymentAdjustments: two });
  const calendar = simulate({ ...retro, paymentAdjustments: [row] });
  for (const part of [r => r, r => r.control1985]) {
    const history = part(cut);
    assert.deepEqual(part(calendar).historicalYears, part(run).historicalYears);
    assert.deepEqual(part(repeated).historicalYears, history.historicalYears);
    assert.deepEqual(part(repeated).years.filter(p => p.year < 2050), history.years.filter(p => p.year < 2050));
    const atYear = (result, year) => part(result).historicalYears.find(p => p.year === year);
    assert.equal(atYear(cut, 1984).otherPrimarySpending, atYear(run, 1984).otherPrimarySpending);
    for (const year of [1985, 2025]) {
      const expected = atYear(run, year).otherPrimarySpending * (1 - .05 * CUTTABLE_SHARE_2026);
      assert.ok(Math.abs(atYear(cut, year).otherPrimarySpending - expected) < .01);
    }
    assert.deepEqual(ledgerFailures([...history.historicalYears.filter(r => r.year < 2026), ...history.years]), []);
  }
  // The share is the current model's own measure of 2026.
  const today = simulate(DEFAULT_CONFIG).years.find(p => p.year === 2026);
  assert.ok(Math.abs(otherSpendingEligibleOf(today) / today.otherPrimarySpending - CUTTABLE_SHARE_2026) < 0.005);
});

test('the console shows the control beside the experiment and says why its 2026 is not the real one', () => {
  const page = readFileSync(new URL('../src/pages/consola.js', import.meta.url), 'utf8');
  assert.match(page, /Sin reforma: deuda % PIB/);
  assert.match(page, /historicalFinancing\(result, limits\)/);
  const notes = historicalFinancing(run).map(item => item.text).join(' ');
  assert.match(notes, /Su control, el reparto sin reforma en ese mismo mundo/);
  assert.match(notes, /70 % de bolsa y un 30 % de bonos/);
  assert.match(notes, /se refinanciaron .*deuda adicional/);
  assert.match(notes, /la bolsa de EE\. UU\. lo hizo mejor que la mundial desde 2010/);
  assert.doesNotMatch(page, /tipo fijo del 4 %/);
});
