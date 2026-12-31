import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG as c } from '../src/shared/default-config.js';
import { updateVintages, holderFlows } from '../src/domain/automation-contracts.js';
import { prepareTrial, compareTrial } from '../src/domain/automation-lab.js';
import { bisectTargets, thresholdSeries } from '../src/domain/automation-thresholds.js';
import { trialOptions } from '../scripts/automation-series.mjs';
import { trialResults } from '../src/views/automation-results.js';

const near = (a,b,tol = .001) => assert.ok(Math.abs(a-b) < tol, `${a} ≠ ${b}`);
const lot = (principalNominal, maturityYear, nominalRate = 0) =>
  ({ principalNominal, maturityYear, issueYear: 2026, nominalRate });

test('Mesa 029 · el calendario decide si se desembolsan 60 o 180 de los 300', () => {
  function paid(ledger) {
    const start = updateVintages(ledger, 2027, 2027, 100, 0, 0);
    const later = updateVintages(start.entries.filter(v => v.maturityYear > 2027), 2028, 2027, 100, -.8, 0);
    return holderFlows(start.entries, 2027, 0).convertedPaid + holderFlows(later.entries, 2028, 0).convertedPaid;
  }
  near(paid([lot(300,2028)]),60);
  near(paid([lot(150,2027),lot(150,2028)]),180);
  const old = lot(300,2029,.02);
  const partial = updateVintages([old],2027,2027,50,.1,0);
  near(partial.inherited,15);
  assert.equal(old.principalNominal,300);
  assert.equal(partial.entries[0].nominalRate,.02);
  assert.equal(partial.entries[1].nominalRate,0);
  const flows = holderFlows(partial.entries,2027,0);
  near(flows.couponLost,3);
  near(flows.principalLost,0);
  near(holderFlows(partial.entries,2027,157.5).principalLost,-7.5);
  const later = updateVintages(partial.entries,2028,2027,50,0,0);
  assert.equal(later.entries.length,2);
  near(holderFlows(later.entries,2029,0).holderLoss,-13.5);
});

test('Bisección compartida, límite superior, coste y ausencia de solución', () => {
  const tried = new Set();
  const result = bisectTargets(m => {
    assert.ok(!tried.has(m)); tried.add(m);
    return { restore: true, balance: m > 125, full: false, stress: m >= 400 };
  }, { operation: 10, investment: 10 });
  assert.equal(result.restore.machine,100);
  assert.equal(result.balance.machine,126);
  near(result.balance.net,1.008);
  assert.equal(result.full,null);
  assert.equal(result.stress.machine,400);
  assert.throws(() => trialOptions(c,{ conversion: 101 }), /intervalo/);
  assert.throws(() => trialOptions(c,{ floorEnabled: 1 }), /suelo/);
  assert.throws(() => trialOptions(c,{ errata: 3 }), /desconocido/);
});

const base = trialOptions(c, { schedule: 'custom', redeploy: 0, privateCap: 45, pace: 2, tax: 50 });

test('El suelo protege la emisión, separa al tenedor y permite contrastar la deflación sin suelo', () => {
  const s = { ...base, prices: 'cost', inflation: -4, conversion: 100, tax: 0 };
  const runs = prepareTrial(c,s);
  const trial = compareTrial(runs,s);
  const old = compareTrial(runs,{ ...s, floorEnabled: false, conversion: 0 });
  // 4.4.2 isolates the private residual, including when deflation changes hours and pay.
  near(old.paths[1].years[20].burden,-6.467746);
  near(old.paths[2].years[20].years,8.571015);
  assert.equal(old.paths[1].stress,2054);
  assert.equal(old.paths[2].stress,2037);
  assert.equal(trial.paths.length,25);
  for (const [k, path] of trial.paths.entries()) {
    for (const [i, r] of path.years.entries()) {
      if (!i) continue;
      assert.ok(r.interest >= 0);
      if (r.issue > 0) assert.ok(r.realRate >= 4 && r.expectedNominal >= -1e-10);
      near(r.adjustment,r.newAdjustment+r.inheritedAdjustment);
      near(r.holderLoss,r.principalLost+r.couponLost);
      if (k < 7) near(r.holderLoss,0);
      near(r.nominal, path.years[i-1].nominal + (r.adjustment+r.issue-r.due-r.buyback)*trial.physical[i].price,
        Math.max(.02,64*Number.EPSILON*r.nominal));
    }
  }
  assert.ok(trial.paths[7].years[1].inheritedAdjustment < 0);
  const p = trial.physical[20];
  assert.ok(p.allHours < 40 && p.allHours > 0);
  near(p.privateHours+p.publicHours,p.allHours);
  assert.match(trialResults(trial,20),/precios generales/);
});

test('2046 · comparar el primario sin redondear y reutilizar el control', () => {
  const s = { ...base, machine: 124 };
  const runs = prepareTrial(c,s);
  const next = runs.atMachine(125);
  assert.equal(next.control,runs.control);
  const result = compareTrial(runs,s);
  near(result.physical[20].balance,50.743443);
  assert.ok(result.paths[5].years[20].primary < 0);
  assert.ok(thresholdSeries(next,{ ...s, machine: 125 })[20].balance);
  assert.ok(!thresholdSeries(next,{ ...s, machine: 125, operation: 10, investment: 10 })[20].balance);
});
