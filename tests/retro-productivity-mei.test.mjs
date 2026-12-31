import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_RETRO_1985 } from '../src/shared/scenario-labels.js';
import { HISTORIC_GROWTH } from '../src/shared/productivity-history.js';
import { settingActsOn } from '../src/shared/setting-systems.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { historicalBrake, historicalFinancing } from '../src/domain/retrospective-notes.js';
import { SENSITIVITY, variants } from '../src/domain/sensitivity.js';
import { numAtThreshold } from '../src/shared/number-format.js';
import { buildModelsXlsxBytes, extractZipTextEntries } from '../src/shared/excel-models-io.js';
import { ledgerFailures } from './helpers/ledger.mjs';

const config = patch => validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_RETRO_1985, ...patch });
const all = run => [...run.historicalYears.slice(0, -1), ...run.years];
const show = r => [r.year, r.wage, r.gdp, r.spendingGDP, r.fundedAssets, r.debt, r.cash, r.averagePensionAnnual];

test('1985 · el tope de Estancamiento español se aplica solo desde 2028 y a ambas referencias', t => {
  const base = config({ productivityHistoric: 0 });
  const control = SENSITIVITY.find(item => item.key === 'productivityHistoric');
  const [toggle] = variants(control, base);
  const capped = config(toggle.patch);
  assert.equal(capped.productivityHistoric, 1);
  assert.equal(settingActsOn('productivityHistoric', capped), true);
  const before = simulate(base), after = simulate(capped);
  for (const [a, b] of [[before, after], [before.control1985, after.control1985]]) {
    assert.deepEqual(all(a).filter(r => r.year <= 2027).map(show), all(b).filter(r => r.year <= 2027).map(show));
    assert.deepEqual(ledgerFailures(all(b)), []);
    const index = r => r.gdp / r.workers;
    for (let i = 2; i < b.years.length; i++) {
      const current = b.years[i], prior = b.years[i - 1];
      for (const measure of [index, r => r.wage]) {
        const uncappedGrowth = measure(a.years[i]) / measure(a.years[i - 1]) - 1;
        const actual = measure(current) / measure(prior) - 1;
        assert.ok(Math.abs(actual - Math.min(uncappedGrowth, HISTORIC_GROWTH)) < 1e-10,
          current.year + ' · ' + actual + ' vs ' + uncappedGrowth);
      }
    }
    const last = b.years.at(-1), original = a.years.at(-1);
    assert.ok(last.spendingGDP < original.spendingGDP);
    assert.ok(Math.abs(last.spendingGDP / original.spendingGDP - last.gdp / original.gdp) < 1e-10);
    t.diagnostic(JSON.stringify({ system: b.config.system, wage: last.wage, gdp: last.gdp,
      pension: last.averagePensionAnnual / 12, debt: last.debtGDP, break: computeVerdict(b).firstProblemYear }));
  }
  const report = buildScenarioReport({ config: capped, selectedYear: 2070 }, after);
  const note = report.assumptions.find(a => a.title === 'Productividad y deuda').text;
  for (const run of [after, after.control1985]) {
    const last = run.years.at(-1);
    for (const key of ['totalPublicRevenue', 'publicBenefits', 'otherPrimarySpending', 'primaryBalance', 'interest', 'debt', 'cash']) {
      assert.ok(note.includes(numAtThreshold(last[key] / 1e6, 2, 0) + ' M€'), key);
    }
  }
  const change = report.changes.flatMap(c => c.items).find(r => r.name.includes('Estancamiento español'));
  assert.ok(change && !change.inert);
  assert.match(report.assumptions.find(a => a.title === 'Salarios y productividad').text, /2028.*0,4\s%.*salarios y productividad/);
  assert.match(historicalBrake(after.control1985), /Freno de 2023 activado/);
  assert.match(historicalBrake(after), /desactivado/);
});

test('1985 · el recargo del control se explica a partir de los cobros efectivos, sin atribuirlos al mixto', t => {
  const c = config({ contributionRate: .15, replacementRate: .95, closingClause: 'strict', closingClauseAnySystem: 0,
    transitionMode: 'linear-ramp', transitionTargetFunded: 0, transitionNdcShare: 0, capitalizationStyle: 'balanced-standard' });
  const result = simulate(c), other = result.control1985;
  assert.equal(other.closingClause.mode, 'strict');
  const charged = other.years.filter(r => r.closingClauseRate > 0);
  assert.ok(charged.length);
  const first = charged[0].year;
  assert.equal(computeVerdict(other).journey.closingClauseYear, first);
  const collected = charged.reduce((sum, r) => sum + r.closingClauseContributions, 0);
  const notes = historicalFinancing(result);
  const text = notes.find(n => n.title === 'Sin reforma').text;
  assert.ok(text.includes('desde ' + first));
  assert.ok(text.includes(numAtThreshold(collected / 1e6, 2, 0) + ' M€'));
  assert.ok(result.years.every(r => !r.closingClauseContributions));
  assert.match(notes.find(n => n.title === 'Financiación del experimento').text, /desactivado/);
  t.diagnostic(historicalBrake(other));
});

test('1985 · los tramos inactivos no alteran las carreras de la hoja de altas ni las prestaciones', async t => {
  const run = retirementAgeStepYears => simulate(config({ retirementAge: 70, retirementAgeStepYears, closingClause: 'off' }));
  const without = run(0), withSteps = run(4);
  const fields = p => [p.year, p.careerRetirementAwards, p.careerAwardFundedCapitalPerRetiree,
    p.careerAwardInterestOnlyAnnual, p.newRetirementAwards, p.newAwardFundedCapitalPerRetiree, p.fundedAssets,
    p.averagePensionAnnual, p.debt, p.cash];
  assert.deepEqual(all(withSteps).map(fields), all(without).map(fields));
  assert.deepEqual(all(withSteps.control1985).map(fields), all(without.control1985).map(fields));
  const row = without.years.find(p => p.year === 2036);
  assert.ok(row.careerRetirementAwards > 0 && row.careerRetirementAwards < row.newRetirementAwards);
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({
    state: { config: withSteps.config, selectedYear: 2036 }, activeResult: withSteps
  }));
  const detail = [...sheets.values()].find(sheet => sheet.includes('CAPITAL AL JUBILARSE ·'));
  const cell = coord => Number(detail.match(new RegExp('<c r="' + coord + '"[^>]*>.*?</c>'))?.[0].replace(/<[^>]+>/g, ''));
  // The retrospective sheet starts in 1985, after two header rows.
  assert.equal(cell('B3'), 1985);
  assert.equal(cell('B54'), 2036);
  assert.equal(cell('D54'), row.newAwardFundedCapitalPerRetiree);
  assert.equal(cell('G54'), row.careerAwardFundedCapitalPerRetiree);
  t.diagnostic('2036 · altas ' + cell('D54') + ' · carreras ' + cell('G54'));
});

test('1985 · la tasa de la renta histórica puede cambiar manteniendo el capital al alta', t => {
  const quote = realReturn => simulate(config({ realReturn, closingClause: 'off' }));
  const low = quote(0), high = quote(.06);
  const [a, b] = [low, high].map(r => r.historicalYears.find(p => p.year === 2025));
  assert.ok(a.newAwardFundedCapitalPerRetiree > 0);
  assert.ok(Math.abs(a.newAwardFundedCapitalPerRetiree - b.newAwardFundedCapitalPerRetiree) < .01);
  assert.notEqual(a.newAwardAnnuityAnnual, b.newAwardAnnuityAnnual);
  assert.notEqual(a.fundedAssets, b.fundedAssets);
  assert.match(historicalFinancing(high).find(n => n.title === 'Renta al jubilarse').text, /1985.*6 %.*contratarla/);
  t.diagnostic('2025 · capital ' + a.newAwardFundedCapitalPerRetiree + ' · rentas ' +
    a.newAwardAnnuityAnnual + ' / ' + b.newAwardAnnuityAnnual);
});
