// «Riesgo de mercado» (riesgo.html): the paths are reproducible from the seed and have the volatility asked
// for; a path of zeros gives the run without shocks; a better market gives a larger fund; the fan is a
// standalone SVG.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';
import { returnPaths, marketShockStats, percentile, summarizeMarketRun, aggregateMarketRuns } from '../src/domain/market-risk.js';
import { fanSvg } from '../src/views/fan-svg.js';

test('the paths: same seed, same draws; the volatility asked for; memory keeps it', () => {
  assert.deepEqual(returnPaths({ paths: 3, seed: 7 }), returnPaths({ paths: 3, seed: 7 }));
  assert.notDeepEqual(returnPaths({ paths: 3, seed: 7 }), returnPaths({ paths: 3, seed: 8 }));
  for (const memory of [0, 0.3]) {
    const all = returnPaths({ paths: 400, sigma: 0.1, seed: 1, memory }).flatMap(p => Object.values(p));
    const mean = all.reduce((a, b) => a + b, 0) / all.length;
    const sd = Math.sqrt(all.reduce((a, b) => a + (b - mean) ** 2, 0) / all.length);
    assert.ok(Math.abs(mean) < 0.005 && Math.abs(sd - 0.1) < 0.005, `memory ${memory}: mean ${mean}, sd ${sd}`);
  }
  assert.equal(percentile([1, 2, 3, 4, 5], 50), 3);
});

test('las desviaciones observadas respetan semilla y límite, sin volver a escalar la muestra', () => {
  // 44,000 draws per distribution, no actuarial simulations needed.
  for (const [tails, expected, hits] of [['normal', 27.39, 4069], ['fat', 25.55, 3758]]) {
    const paths = returnPaths({ sigma: .30, paths: 1000, seed: 2026, memory: .3, tails });
    const sample = marketShockStats(paths, .30);
    assert.equal(sample.requestedSigma, .30);
    assert.equal(sample.count, 44000);
    assert.equal(sample.pairs, 43000);
    assert.equal(sample.atLimit, hits);
    assert.equal(sample.limitShare, hits / 44000);
    assert.equal(Number((sample.observedSigma * 100).toFixed(2)), expected);
    assert.ok(Math.abs(sample.correlation - .3) < .02);
  }
});

test('la correlación usa solo años contiguos dentro de cada trayectoria y distingue la varianza cero', () => {
  const paths = [{ 2027: -.5, 2028: -.25 }, { 2027: .5, 2028: .25 }];
  const stats = marketShockStats(paths, .3);
  assert.equal(stats.pairs, 2);
  assert.equal(stats.correlation, 1);
  assert.equal(stats.atLimit, 2);
  assert.equal(stats.observedSigma, Math.sqrt(.15625));
  assert.ok(Math.abs(stats.mean) < Number.EPSILON);
  assert.equal(marketShockStats([{ 2027: .1, 2029: .2 }], .1).pairs, 0);
  const zero = marketShockStats(returnPaths({ paths: 2, sigma: 0 }), 0);
  assert.equal(zero.observedSigma, 0);
  assert.equal(zero.correlation, null);
  assert.equal(zero.limitShare, 0);
});

test('the engine: zeros change nothing, a better market a larger fund', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_PROGRESSIVE });
  const base = simulate(config);
  const zero = Object.fromEntries(base.years.filter(y => y.year >= 2027).map(y => [y.year, 0]));
  assert.equal(simulate(config, { returnShocks: zero }).years.at(-1).fundedAssetsGDP, base.years.at(-1).fundedAssetsGDP);
  const better = Object.fromEntries(Object.keys(zero).map(y => [y, 0.02]));
  const improved = simulate(config, { returnShocks: better });
  assert.ok(improved.years.at(-1).fundedAssetsGDP > base.years.at(-1).fundedAssetsGDP);
  const plain = summarizeMarketRun(base);
  // Preserve the actual draws until the percentile, including the 2070 summary.
  assert.deepEqual(plain.fundPath, base.years.map(y => y.fundedAssetsGDP ?? 0));
  assert.deepEqual(plain.debtPath, base.years.map(y => y.debtGDP));
  assert.equal(plain.fund2070, base.years.at(-1).fundedAssetsGDP);
  assert.equal(plain.debt2070, base.years.at(-1).debtGDP);
  const paired = [[43.49565917, 140.62880129], [65.37625350, 140.69434849]].map(([fundedAssetsGDP, debtGDP]) =>
    summarizeMarketRun({ ...base, years: base.years.map(y => y.year === 2070 ? { ...y, fundedAssetsGDP, debtGDP } : y) }));
  const medians = aggregateMarketRuns(paired, plain);
  assert.ok(Math.abs(medians.fund2070[50] - 54.435956335) < 1e-12);
  assert.ok(Math.abs(medians.debt2070[50] - 140.66157489) < 1e-12);
  assert.equal(medians.fundFan.at(-1)[50], medians.fund2070[50]);
  assert.equal(medians.debtFan.at(-1)[50], medians.debt2070[50]);
  assert.equal(plain.firstPensionPaid2070, plain.firstPension2070);
  const agg = aggregateMarketRuns([plain, summarizeMarketRun(improved)], plain);
  const svg = fanSvg(agg.fundFan, plain.fundPath, { title: 'Fondo', axis: '% del PIB', stamp: ['sello'], desc: 'cita' });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.equal((svg.match(/<path /g) ?? []).length, 4);
  assert.match(svg, /<desc>cita<\/desc>/);
});

test('Riesgo · el choque de 2035 y la desviación se limitan juntos sin perder la trayectoria', () => {
  const paths = returnPaths({ sigma: .30, seed: 2026, paths: 20 });
  const path = paths[3];
  assert.equal(path[2035], -.5);
  for (const capitalizationStyle of ['balanced-standard', 'collective-cdc', 'common-fund']) {
    const config = validateConfig({ ...DEFAULT_CONFIG, system: 'funded', realReturn: 0,
      marketShock: -.5, feeRate: .005, capitalizationStyle });
    const result = simulate(config, { returnShocks: path });
    // The common fund passes through only part of the 2035 market fall.
    const expected = capitalizationStyle === 'common-fund' ? [] : [2035];
    assert.deepEqual(result.years.filter(y => y.marketLossLimited).map(y => y.year), expected);
    assert.ok(result.years.every(y => Number.isFinite(y.fundedAssets) && y.fundedAssets >= 0
      && Number.isFinite(y.averagePensionAnnual) && Number.isFinite(y.debtGDP)));
    const summary = summarizeMarketRun(result);
    assert.equal(summary.limitedYears, expected.length);
  }
  assert.equal(path[2035], -.5);
});

test('las nuevas altas de 2070 descuentan una sola vez el recorte público vigente y conservan la renta del fondo', () => {
  const result = simulate(validateConfig({
    ...DEFAULT_CONFIG, ...FLAGSHIP_PROGRESSIVE,
    paymentAdjustments: [{ year: 2069, publicPensionCut: .2, otherSpendingCut: 0 }]
  }));
  const point = result.years.at(-1), summary = summarizeMarketRun(result);
  assert.equal(point.year, 2070);
  assert.equal(point.paymentAdjustment.policy.publicPensionCut, .2);
  assert.ok(point.newAwardPublicAnnual > 0 && point.newAwardAnnuityAnnual > 0);
  assert.equal(summary.firstPension2070, (point.newAwardPublicAnnual + point.newAwardAnnuityAnnual) / 12);
  assert.equal(summary.firstPensionPaid2070, (.8 * point.newAwardPublicAnnual + point.newAwardAnnuityAnnual) / 12);
  const aggregated = aggregateMarketRuns([summary], summary);
  assert.equal(aggregated.firstPensionPaid2070[50], summary.firstPensionPaid2070);
});
