import test from 'node:test';
import assert from 'node:assert/strict';
import { cohortTransitionWeights } from '../src/progressive-transition.js';
import { ledgerFailures } from './helpers/ledger.mjs';
import { salaryBands, eligibleBase, proxyBases } from '../src/salary-bands.js';
import { chartLines } from '../src/domain/chart-data.js';
import { longSeriesCSV } from '../src/domain/series-dictionary.js';
import { SENSITIVITY, sensitivityJob, measures } from '../src/domain/sensitivity.js';
import { DEFAULT_CONFIG as d, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE as prog, rememberSystem } from '../src/shared/scenario-labels.js';
import { simulate } from '../src/simulation.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { checkedAlternatives } from '../src/shared/share-link.js';
import { transitionDefaults } from '../src/shared/fund-rules.js';
import { scenarioFile, comparisonFile } from '../src/shared/export-files.js';
import { parseImportedModelFile, buildModelsXlsxBytes, extractZipTextEntries } from '../src/shared/excel-models-io.js';

const make = o => validateConfig({ ...d, ...prog, closingClause: 'off', ...o });
const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
const plan = { transitionMode: 'salary-bands', protectedSalary: 30000, transitionTargetFunded: .5 };
const haircut = [{ year: 2045, haircut: .2, termYears: 20, nominalRate: .03, fundedSovereignShare: .15, creditorDiscountRate: .03 }];
function accounts(r) {
  assert.deepEqual(ledgerFailures(r.years), []);
  let prior = 0;
  for (const p of r.years) {
    near(p.extraBalanceResidual, 0, .1);
    near(p.extraFundedAssets, prior + p.fundedExtraContributions + p.extraInvestmentReturn - p.extraLoss - p.extraBenefits - p.extraBequests, .1);
    near(p.extraActiveAssets + p.extraRetiredAssets, p.extraFundedAssets, .01);
    near(p.contributionAllocationResidual, 0, .1);
    assert.ok(p.extraFundedAssets <= p.fundedAssets + .1);
    prior = p.extraFundedAssets;
  }
}

test('Importes corrientes acumulados desde 2027, incluso en ventana parcial y con deflación', () => {
  const years = [1, 1.2, .8, 1.6].map((priceIndex, i) => ({ year: 2026+i, priceIndex, interest: i*1e6,
    cumulativeInterest: (i+1)*i/2*1e6, gdp: 100e6 }));
  const point = view => chartLines([{ key:'x', result:{years} }], { variables:['intereses_acumulados'], systems:['x'], from:2029,to:2029,view }).lines[0].points[0][1];
  near(point('nominal'), 1.2 + 2*.8 + 3*1.6);
  near(point('native'), 6);
  near(point('gdp'), 6);
  years[2].priceIndex = null;
  assert.equal(point('nominal'), null);
});

test('Exceso salarial por centil, topes, actualización y nuevas altas', () => {
  const c = make(plan), drivers = proxyBases(1), b = salaryBands(c, 1, drivers);
  near(b.eligibleRG, .18943566763);
  near(b.share, b.eligibleRG * .8557106915557366);
  for (const [pay, excess] of [[20000,0], [30000,0], [40000,10000], [80000,31214.4]])
    near(eligibleBase(pay, drivers.maximumAnnualNominal, 30000), excess);
  near(salaryBands({ ...c, protectedSalary: 0 }, 1, drivers).share, b.rg);
  near(salaryBands({ ...c, protectedSalary: 61214.4 }, 1, drivers).share, 0);
  near(salaryBands({ ...c, salaryIndexed: 1 }, 1.2, proxyBases(1.5)).floorReal, 37500);
  const weight = (entryYear, year, options = {}) => cohortTransitionWeights({ birthYear:1980, entryYear }, year,
    { ...c, salaryNewOnly: 1, salaryGradual: 1, transitionYears: 10, ...options }, c.mix, 2026, 1, b.share);
  near(weight(2026, 2036).funded, 0);
  near(weight(2027, 2027).funded, .05 * b.share);
  near(weight(2027, 2036).funded, .5 * b.share);
  near(weight(2027, 2036, { transitionTargetFunded: 0 }).funded, 0);
  near(weight(2027, 2036, { transitionTargetFunded: 1 }).funded, b.share);
  const c55 = (style, seniorMode) => cohortTransitionWeights({ birthYear:1971 }, 2027, { ...c, transitionMode:'cohort-ramp',
    seniorMode, capitalizationStyle:style }, c.mix).funded;
  for (const mode of [1,2,3]) near(c55('common-fund',mode), c55('sovereign-captive',mode));
  assert.ok(c55('common-fund',0) > c55('sovereign-captive',0));
});

test('Dos patrimonios y dos carteras con quita, retorno y pagos de rentas', () => {
  const o = { ...plan, fundedExtraContribution: .02, fundedOwnership: 2, fundedExtraOwnership: 1,
    debtRestructurings: haircut, independentAnnuity: 1, annuityRate: .03 };
  const market = simulate(make(o));
  const captive = simulate(make({ ...o, capitalizationStyle: 'sovereign-captive' }));
  for (const run of [market, captive]) {
    accounts(run);
    const p = run.years.at(-1), first = run.years[1];
    near(first.effectiveFundedWeight, .5 * first.salaryBands.share);
    assert.ok(run.years.find(x => x.year === 2045).extraLoss > 0);
    assert.ok(p.fundedPooledBalances > 0 && p.extraBequests > 0 && p.extraBenefits > 0 && p.extraRetiredAssets > 0);
    near(p.fundedBequests, p.extraBequests, .01);
    near(p.extraPooled, 0);
    assert.equal(p.ordinaryAwards, null);
    assert.equal(p.extraAwards, p.newRetirementAwards);
    assert.equal(p.fundedAwards, p.newRetirementAwards);
    near(p.capitalPerFundedAward, p.newAwardFundedCapitalPerRetiree);
  }
  near(market.years[1].fundedContributions, captive.years[1].fundedContributions, .01);
  const jobs = (key, c = captive.config) => sensitivityJob(SENSITIVITY.find(i => i.key === key), c).runs;
  assert.equal(jobs('realReturn').length, 0);
  assert.equal(jobs('annuityRate').length, 2);
  assert.equal(jobs('feeRate').length, 1);
  assert.equal(jobs('transitionTargetFunded').length, 2);
  const m = measures(captive);
  near(m.annuity2070, captive.years.at(-1).newAwardAnnuityAnnual);
  near(m.reserves2070, captive.years.at(-1).retiredFundedAssets / 1e6);
});

test('Altas con y sin capital y jubilados con cobro positivo', () => {
  const run = simulate(make({ transitionMode: 'new-entrants', transitionTargetFunded: .73 }));
  accounts(run);
  for (const p of run.years.filter(x => [2050,2070].includes(x.year))) {
    assert.ok(p.fundedAwardCoverage > 0 && p.fundedAwardCoverage < 1);
    near(p.fundedAwards / p.newRetirementAwards, p.fundedAwardCoverage);
    near(p.newAwardFundedCapitalPerRetiree, p.capitalPerFundedAward * p.fundedAwardCoverage);
    near(p.newAwardAnnuityAnnual, p.annuityPerFundedAward * p.fundedAwardCoverage);
    near(p.fundedRecipients / p.retirees, p.fundedRecipientCoverage);
  }
});

test('CSV retrospectivo y control, sin apertura ni doble 2026', () => {
  const years = [2026,2027].map(year=>({year})), historicalYears = [1984,1985,2025,2026].map(year=>({year}));
  const runs = [{key:'retro', result: {years, historicalYears, control1985:{years,historicalYears}}}];
  const rows = period => longSeriesCSV(runs,period).split('\n').filter(l=>l.includes(';capital_alta;')).map(l=>l.split(';').slice(0,2).join('/'));
  assert.deepEqual(rows(), ['2026/retro','2027/retro']);
  assert.deepEqual(rows('history'), ['1985/retro','2025/retro','1985/retro_control_reparto_1985','2025/retro_control_reparto_1985']);
  assert.equal(rows('all').length, 8);
});

test('Excel anual y comparación JSON extensa recuperan reglas, año y alternativas', async () => {
  const alt = make({ ...plan, fundedExtraContribution:.023, salaryNewOnly:1, salaryIndexed:1, salaryGradual:1, protectedSalary: 34567.89, fundedOwnership:2 });
  const preferences = rememberSystem({}, alt, 'payg');
  const config = validateConfig({ ...d, fundedExtraOwnership:1, fundedExtraContribution:.02,
    paymentAdjustments: Array.from({length:44}, (_,i)=>({year:2027+i, publicPensionCut:.01, otherSpendingCut:.02})),
    fiscalRescues: Array.from({length:44}, (_,i)=>({year:2027+i,vatGeneralRate:.21,vatReducedRate:.1,vatSuperReducedRate:.04,irpfExtraPoints:.01,irpfThreshold:30000+1000*i})) });
  const state = { config, limits:DEFAULT_LIMITS, selectedYear:2053 };
  const old = { progressive: Object.fromEntries(Object.entries(preferences.progressive).filter(([k]) => !Object.hasOwn(transitionDefaults,k))) };
  old.progressive.transitionMode = 'cohort-ramp';
  assert.equal(checkedAlternatives(old, config, validateConfig, 53).progressive.seniorMode, 0);
  assert.throws(() => checkedAlternatives(old, config, validateConfig));
  const json = comparisonFile(state, preferences);
  const parse = file => parseImportedModelFile(new TextEncoder().encode(JSON.stringify(file)), 'copia.json', d, DEFAULT_LIMITS);
  assert.equal(scenarioFile(state).preferences, undefined);
  const result = await parse(json);
  assert.deepEqual(result.preferences, preferences);
  assert.deepEqual(result.config, config);
  assert.equal(result.selectedYear, 2053);
  assert.deepEqual(result.limits, DEFAULT_LIMITS);
  await assert.rejects(parse({ ...json, preferences: { progressive: { ...preferences.progressive, retirementAge: 62 } } }));
  const book = buildModelsXlsxBytes({state:{...state,config:alt},activeResult:simulate(alt)});
  const sheets = await extractZipTextEntries(book);
  const columns = ["capital_alta","renta_alta","tasa_tecnica_alta","reservas_jubilados","ajuste_rentas","base_gasto_referencia","base_gasto_aplicada","adaptacion_gasto_primario","adaptacion_otras_pensiones","adaptacion_total","intereses_acumulados"];
  assert.ok([...sheets.values()].some(xml=>columns.every(id=>xml.includes(id + ' ['))));
  const excel = await parseImportedModelFile(book,'copia.xlsx',d,DEFAULT_LIMITS);
  assert.deepEqual(excel.config, alt);
});
