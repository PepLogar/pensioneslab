import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG as c } from '../src/shared/default-config.js';
import { updateVintages, holderFlows, matchesTerms } from '../src/domain/automation-contracts.js';
import { prepareTrial, compareTrial } from '../src/domain/automation-lab.js';
import { financePath } from '../src/domain/automation-finance.js';
import { bisectTargets, thresholdSeries, rateSearch } from '../src/domain/automation-thresholds.js';
import { trialOptions } from '../scripts/automation-series.mjs';
import { thresholdTable, trialResults } from '../src/views/automation-results.js';

const near = (a, b, tol = .01) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);
const s = trialOptions(c, { schedule: 'custom', pace: 2, privateCap: 45, publicCap: 0,
  redeploy: 0, machine: 100, pass: 100, support: 40, tax: 50 });

test('El sondeo rescata un éxito aislado, avisa del retroceso y acota cada cruce', () => {
  const tried = new Set();
  const hits = bisectTargets(m => {
    assert.ok(!tried.has(m)); tried.add(m);
    return { restore: m === 112, balance: m >= 112, full: false, dynamic: m >= 231, stress: m < 115 };
  }, s);
  assert.equal(hits.restore.machine, 112);
  assert.equal(hits.restore.below, 111);
  assert.ok(hits.restore.reversal && hits.stress.reversal);
  assert.equal(hits.full, null);
  assert.equal(hits.dynamic.below, 230);
  assert.equal(hits.dynamic.machine, 231);
  assert.match(thresholdTable(hits), /Sin cruce observado/);
  assert.throws(() => trialOptions(c, { legacy: 'otro' }), /Contrato/);
  assert.throws(() => trialOptions(c, { issuance: 'otro' }), /Contrato/);
});

test('El tipo original se aplica al saldo actualizado. El canje parcial se hace una vez', () => {
  const lot = { issueYear: 2026, principalNominal: 200, nominalRate: .05, maturityYear: 2030 };
  for (const [mode, principal, coupon, loss] of [
    ['nominal-zero', 100, 0, 5], ['indexed-original', 90, .05, .5], ['indexed-zero', 90, 0, 5]
  ]) {
    const first = updateVintages([lot], 2027, 2027, 50, -.1, .02, mode);
    assert.equal(first.entries.length, 2);
    const v = first.entries[1];
    near(v.principalNominal, principal);
    near(v.nominalRate, coupon, 1e-10);
    near(holderFlows(first.entries, 2027, 0).couponLost, loss);
    const flow = holderFlows(first.entries, 2027, (100 + principal) / 2);
    near(flow.holderLoss, (100 - principal) / 2 + loss * .75);
    const next = updateVintages(first.entries, 2028, 2027, 50, .1, 0, mode);
    assert.equal(next.entries.length, 2);
    near(next.entries[0].principalNominal, 100);
    near(next.entries[1].principalNominal, mode === 'nominal-zero' ? 100 : 99);
  }
  assert.equal(lot.principalNominal, 200);
});

test('Solo Administración a igual producto · la nómina liberada no genera beneficio privado', () => {
  const admin = { ...s, privateCap: 0, publicCap: 45 };
  const run = prepareTrial(c, admin);
  const result = compareTrial(run, admin);
  for (const i of [20, 44]) {
    const p = result.physical[i], ref = result.reference[i];
    assert.ok(p.publicPay < ref.publicPay);
    near(p.privatePay, ref.privatePay);
    near(p.production, ref.production);
    near(p.corporateTax, ref.corporateTax);
    near(run.rows[i].revenueDrivers.surplusIndex, run.control[i].revenueDrivers.surplusIndex, 1e-10);
    near(p.change, 0);
    near(p.net, 0);
    near(result.paths[5].years[i].tax, 0);
  }
});

test('Tesoro dinámico · contrastar ambos lados con el libro anual y aislar el déficit privado', () => {
  const before = structuredClone(c);
  const run = prepareTrial(c, s), result = compareTrial(run, s);
  const at = tax => financePath(run.rows, result.physical, run.config, { ...s, tax }, 'net', false);
  const rates = rateSearch(run, result)(2046);
  assert.ok(result.physical[20].full > 100 && rates.close.rate < 100);
  near(rates.close.rate - rates.close.below, .01, 1e-9);
  assert.ok(at(rates.close.below).years[20].state < 0 && at(rates.close.rate).years[20].state >= 0);
  assert.ok(at(rates.stress.below).stress != null && at(rates.stress.rate).stress == null);
  near(at(100).years[20].state, rates.stateAt100);
  const alt = { ...s, conversion: 50, legacy: 'indexed-original', issuance: 'indexed' };
  const other = compareTrial(run, alt);
  const target = other.paths.find(p => matchesTerms(p, alt) && p.base === 'net');
  const controls = other.paths.find(p => matchesTerms(p, alt) && p.base === 'none');
  const search = rateSearch(run, other);
  const selected = search(2046);
  near(other.physical[20].full * other.physical[20].net / 100, Math.max(0, -controls.years[20].state));
  near(selected.stateAt100, financePath(run.rows, other.physical, run.config,
    { ...alt, tax: 100 }, 'net', true, 50, alt.legacy).years[20].state);
  const series = thresholdSeries(run, alt);
  for (const [i, r] of target.years.entries()) {
    assert.equal(series[i].dynamic, r.state >= 0);
    assert.equal(series[i].stress, target.stress == null);
    near(r.adjustedPer100, 100 * (r.interest + r.adjustment) / r.revenue, 1e-9);
    if (i) near(r.needPer100, (r.due + Math.max(0, -r.state + run.rows[i].stockFlowAdjustment)) / r.revenue * 100, 1e-8);
  }
  const output = trialResults({ ...other, rates: selected }, 20);
  assert.match(output, /Captación sostenida/);
  assert.match(output, /tipo de cupón original/);
  assert.doesNotMatch(output, /NaN|undefined|Infinity/);
  // Only private automation, so changing these two costs leaves the physical run intact.
  const costs = compareTrial(run, { ...s, operation: 30, investment: 30 });
  const gross = costs.paths[3].years[20], net = costs.paths[5].years[20];
  assert.ok(costs.physical[20].net < 0 && gross.tax > 0 && gross.privateGap > net.privateGap);
  near(gross.extraPrivateGap, gross.tax);
  near(gross.privateAfterTax, costs.physical[20].net - gross.tax);
  near(net.tax, 0);
  assert.equal(rateSearch(run, costs)(2046).close.reason, 'no-base');
  assert.match(trialResults(costs, 20), /flujo privado negativo/);
  assert.deepEqual(c, before);
});
