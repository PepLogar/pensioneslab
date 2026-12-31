// The award averages are observations, never additional payments or receipts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE, comparisonConfigs } from '../src/shared/scenario-labels.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';
import { buildModelsXlsxBytes, extractZipTextEntries } from '../src/shared/excel-models-io.js';
import { numAtThreshold } from '../src/shared/number-format.js';
import { ledgerFailures } from './helpers/ledger.mjs';

const run = patch => simulate(validateConfig({ ...DEFAULT_CONFIG, ...patch }));
const amount = value => numAtThreshold(value / 1e6, 2, 0);
const cell = (xml, coord) => xml.match(new RegExp('<c r="' + coord + '"[^>]*?(?:/>|>.*?</c>)'))?.[0].replace(/<[^>]+>/g, '');

test('el mismo ahorro produce la misma mochila en todas las altas y el subgrupo conserva su media', async t => {
  const common = { fundedExtraContribution: .03, capitalizationStyle: 'balanced-standard', closingClause: 'off' };
  const payg = run({ ...common, system: 'payg', transitionMode: 'none' });
  const mix = run({ ...common, system: 'mixed', transitionMode: 'linear-ramp',
    transitionTargetFunded: 0, transitionPublicPillar: 'custom-split', transitionNdcShare: 0 });
  for (const result of [payg, mix]) assert.deepEqual(ledgerFailures(result.years), []);
  for (const [i, p] of payg.years.entries()) {
    const m = mix.years[i];
    for (const k of ['newRetirementAwards', 'newAwardFundedCapitalPerRetiree', 'newAwardInterestOnlyAnnual',
      'newAwardAnnuityAnnual', 'newAwardPublicAnnual', 'careerRetirementAwards', 'careerAwardFundedCapitalPerRetiree',
      'careerAwardInterestOnlyAnnual', 'averagePensionAnnual', 'fundedBenefits', 'fundedAssets', 'debt', 'cash']) {
      assert.equal(p[k], m[k], `${k} · ${p.year}`);
    }
  }
  const last = mix.years.at(-1);
  assert.ok(last.careerRetirementAwards > 0 && last.careerRetirementAwards < last.newRetirementAwards);
  assert.notEqual(last.careerAwardFundedCapitalPerRetiree, last.newAwardFundedCapitalPerRetiree);
  const rate = mix.config.realReturn - mix.config.feeRate;
  assert.ok(Math.abs(last.newAwardInterestOnlyAnnual - last.newAwardFundedCapitalPerRetiree * rate) < 1e-8);
  assert.ok(Math.abs(last.careerAwardInterestOnlyAnnual - last.careerAwardFundedCapitalPerRetiree * rate) < 1e-8);
  t.diagnostic(`2070 · ${last.newRetirementAwards} altas · ${last.newAwardFundedCapitalPerRetiree} € · ${last.newAwardInterestOnlyAnnual} €/año. Subgrupo · ${last.careerRetirementAwards} · ${last.careerAwardFundedCapitalPerRetiree} €`);
  const systems = [{ key: 'payg', label: 'Reparto', result: payg }, { key: 'progressive', label: 'Mixto', result: mix }];
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({ state: { config: mix.config, selectedYear: 2070 },
    activeResult: mix, systems }));
  const comparison = sheets.get('xl/worksheets/sheet3.xml');
  const annual = sheets.get('xl/worksheets/sheet4.xml');
  assert.equal(cell(comparison, 'G3'), '');
  assert.equal(cell(annual, 'H3'), '');
  assert.equal(Number(cell(comparison, 'G6')), last.newAwardFundedCapitalPerRetiree);
  assert.equal(cell(comparison, 'G6'), cell(comparison, 'G10'));
  assert.equal(cell(annual, 'H47'), cell(comparison, 'G6'));
  const detail = [...sheets.values()].find(sheet => sheet.includes('CAPITAL AL JUBILARSE ·'));
  assert.ok(detail);
  assert.equal(cell(detail, 'D3'), '');
  assert.equal(cell(detail, 'G3'), '');
  assert.equal(Number(cell(detail, 'C47')), last.newRetirementAwards);
  assert.equal(Number(cell(detail, 'F47')), last.careerRetirementAwards);
  assert.equal(Number(cell(detail, 'G47')), last.careerAwardFundedCapitalPerRetiree);
  assert.equal(Number(cell(detail, 'H47')), last.careerAwardInterestOnlyAnnual);
});

test('la hoja anual conserva su identificador y nombra la transición efectiva', async () => {
  const funded = run({ ...FLAGSHIP_PROGRESSIVE, system: 'funded' });
  const entry = comparisonConfigs(funded.config).find(s => s.key === 'progressive');
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({
    state: { config: funded.config, selectedYear: 2070 }, activeResult: funded,
    systems: [{ ...entry, result: funded }]
  }));
  assert.match(sheets.get('xl/workbook.xml'), /7_V3_Mixto_Progresivo/);
  assert.match(cell(sheets.get('xl/worksheets/sheet4.xml'), 'A1'), /Escenario Activo \(Capitalización con transición · Principal · .*comisión aplicada.*\)/);
  assert.match(cell(sheets.get('xl/worksheets/sheet5.xml'), 'A1'), /Capitalización con transición · Principal · .*comisión aplicada.* \(2027\)/);
});

const exchange = (year, share) => ({ year, haircut: .20, termYears: 20, nominalRate: .03,
  fundedSovereignShare: share, creditorDiscountRate: .03 });

for (const style of ['balanced-standard', 'sovereign-captive']) {
  test(`canje puntual, exposición previa y pérdida liquidada · ${style}`, t => {
    const captive = style === 'sovereign-captive';
    const result = run({ ...FLAGSHIP_PROGRESSIVE, capitalizationStyle: style,
      debtRestructurings: [exchange(2027, .15), exchange(2045, .15)] });
    const report = buildScenarioReport({ config: result.config, selectedYear: 2070 }, result);
    const table = report.calendars.find(c => c.exchange);
    assert.deepEqual(ledgerFailures(result.years), []);
    assert.match(table.note, /una sola vez.*deuda canjeada/);
    assert.equal(table.columns[4], 'Exposición solicitada (%)');
    assert.equal(table.rows[1][4], '15');
    assert.deepEqual(table.exchange.rows[0], ['2027', '0', '—', '0', '0', '0', '0', '0']);
    const p = result.years.find(y => y.year === 2045);
    const loss = p.creditorFundLoss;
    const displayed = table.exchange.rows[1];
    assert.ok(loss.openingFundedAssetsReal > 0);
    assert.equal(displayed[1], amount(loss.openingFundedAssetsReal));
    assert.equal(displayed[2], captive ? '100' : '15');
    assert.equal(displayed[3], amount(loss.openingFundedAssetsReal * loss.effectiveShare));
    const price = result.years.find(r => r.year === 2044).priceIndex;
    assert.equal(displayed[4], amount(loss.lossNominal / price));
    assert.ok(Math.abs(p.fundedHaircutLoss - .2 * loss.exposureMarketNominal / price) < .001);
    assert.ok(Math.abs(loss.totalHaircutNominal - loss.lossNominal - loss.remainingCreditorLossNominal) < .001);
    assert.deepEqual(displayed.slice(5), [p.fundedHaircutLoss, p.fundedTermsLoss, p.fundedRestructuringLoss].map(amount));
    assert.equal(p.fundedTermsLoss === 0, captive);
    assert.equal(result.years.find(y => y.year === 2046).fundedRestructuringLoss, 0);
    assert.match(table.exchange.note, captive ? /cupones posteriores/ : /valor de mercado/);
    t.diagnostic(displayed.join(' · '));
  });
}


test('una quita total de mercado cancela nominal y pierde el valor expuesto sin efecto de plazo o cupón', t => {
  const debtRestructurings = [{ ...exchange(2045, .15), haircut: 1, creditorDiscountRate: .08 }];
  const result = run({ ...FLAGSHIP_PROGRESSIVE, capitalizationStyle: 'balanced-standard', debtRestructurings });
  const point = result.years.find(p => p.year === 2045);
  const loss = point.creditorFundLoss, price = result.years.find(p => p.year === 2044).priceIndex;
  assert.equal(loss.lossNominal, loss.exposureNominal);
  assert.notEqual(loss.lossNominal, loss.exposureMarketNominal);
  assert.equal(point.fundedTermsLoss, 0);
  assert.equal(point.fundedHaircutLoss, point.fundedRestructuringLoss);
  assert.ok(Math.abs(point.fundedRestructuringLoss - loss.exposureMarketNominal / price) < .001);
  assert.deepEqual(ledgerFailures(result.years), []);
  const table = buildScenarioReport({ config: result.config, selectedYear: 2045 }, result).calendars.find(c => c.exchange).exchange;
  assert.deepEqual(table.rows[0].slice(4), [amount(loss.lossNominal / price), amount(point.fundedHaircutLoss), '0', amount(point.fundedRestructuringLoss)]);
  t.diagnostic(table.rows[0].join(' · '));
});

test('sin altas la mochila queda vacía y con altas sin fondo vale cero', async () => {
  const result = run({ system: 'payg', retirementAge: 70, retirementAgeStepYears: 0 });
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({ state: { config: result.config, selectedYear: 2027 },
    activeResult: result }));
  const annual = sheets.get('xl/worksheets/sheet4.xml');
  assert.equal(result.years[1].newRetirementAwards, 0);
  assert.equal(cell(annual, 'H4'), '');
  assert.ok(result.years.at(-1).newRetirementAwards > 0);
  assert.equal(cell(annual, 'H47'), '0');
});
