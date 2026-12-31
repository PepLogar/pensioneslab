import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG as c } from '../src/shared/default-config.js';
import { comparisonConfigs } from '../src/shared/scenario-labels.js';
import { trialOptions } from '../scripts/automation-series.mjs';
import { prepareTrial, compareTrial } from '../src/domain/automation-lab.js';
import { financePath, pressureSignals } from '../src/domain/automation-finance.js';
import { machineCosts } from '../src/domain/automation-residual.js';
import { rateSearch } from '../src/domain/automation-thresholds.js';
import { debtSteps } from '../src/domain/automation-bridge.js';
import { trialResults } from '../src/views/automation-results.js';

const s = trialOptions(c, { schedule: 'custom', pace: 2, privateCap: 45, publicCap: 0,
  redeploy: 0, tax: 50, machine: 100, support: 40, pass: 100 });
const near = (a,b,tol = .01) => assert.ok(Math.abs(a-b) <= Math.max(tol, 128 * Number.EPSILON *
  Math.max(Math.abs(a), Math.abs(b))), `${a} differs from ${b}`);

test('La señal de caja y el sentido de la deuda son independientes al cierre', () => {
  function flags(values) {
    const history = values.map((debt,i) => ({ year: 2067+i, debt, totalPublicRevenue: 100, interest: 10 }));
    const rows = values.map((v,i) => ({ debtYearsChange: i ? (v-values[i-1])/100 : null }));
    return pressureSignals(history, rows);
  }
  assert.deepEqual(flags([20,20,20,20]), { stress: null, pending: null, stable: true });
  assert.deepEqual(flags([20,19,19,20]), { stress: null, pending: 2070, stable: false });
  assert.deepEqual(flags([20,19,20,21]), { stress: null, pending: 2069, stable: false });
  assert.deepEqual(flags([20,21,22,23]), { stress: 2068, pending: null, stable: false });
  for (const patch of [{riskSlope: 0}, {costMode:'otro'}, {capitalBoost:'otro'}, {timing:'otro'}])
    assert.throws(() => trialOptions(c,patch),RangeError);
});

test('Prima, testigos financieros, deuda explicada y captación con y sin racha incompleta', () => {
  const run = prepareTrial(c,s);
  const t = compareTrial(run,s);
  const rates = rateSearch(run,t)(2046);
  const at = tax => financePath(run.rows,t.physical,run.config,{ ...s,tax },'net',false);
  assert.notEqual(at(rates.stress.below).stress,null);
  assert.equal(at(rates.stress.rate).stress,null);
  assert.equal(at(rates.stress.rate).pending,2069);
  assert.equal(rates.stress.pending,2069);
  assert.equal(at(rates.stable.below).stable,false);
  assert.ok(at(rates.stable.rate).years.slice(-3).every(r => r.debtYearsChange <= 0));
  assert.match(trialResults({ ...t,rates },20),/pendiente desde 2069/);
  const alt = { ...s, conversion: 50, issuance: 'indexed', riskSlope: 75, floor: 4 };
  const full = compareTrial(run,alt);
  assert.equal(full.controls.length,8);
  assert.deepEqual(full.sensitivity.map(x=>x.riskSlope),[50,75,100,150]);
  assert.ok(full.sensitivity.some(x => x.path.firstOutside != null));
  for (const path of [...full.paths,...full.controls.slice(1)]) {
    const steps = debtSteps(full,path);
    for (const [i,r] of path.years.entries()) {
      if (r.coupon != null) near(r.coupon,r.anchor+r.indexDiscount+r.tenor+r.debtSpread+r.extraSpread+r.floorLift,1e-10);
      let debt = full.paths[0].years[i].debt;
      for (const step of steps) {
        const d = step[i];
        near(d.delta,d.primary+d.adjustment+d.interest+d.cash,.25);
        debt += d.delta;
      }
      near(debt,r.debt,.25);
    }
  }
  assert.equal(c.riskPremiumAt10pp,run.config.riskPremiumAt10pp);
});

test('Solo administración · el extra de cartera exige una hipótesis expresa', () => {
  const config = comparisonConfigs(c).find(x => x.key === 'progressive').config;
  const before = structuredClone(config);
  const admin = { ...s, privateCap: 0, publicCap: 45, capitalBoost:'legacy' };
  const prior = prepareTrial(config,admin);
  const result = compareTrial(prior,admin);
  const p = result.physical.at(-1);
  near(p.net,0);
  assert.ok(p.boostPct > 0 && p.returnDelta > 0 && p.neutralFund < p.fund);
  near(result.paths[5].years.at(-1).uncoveredReturn,p.returnDelta);
  near(prior.neutral.at(-1).futureScenario.aiCapitalReturnBoost,0);
  near(p.neutralPension,prior.neutral.at(-1).averagePensionAnnual/12);
  assert.match(trialResults(result,44),/Exceso sin explicar/);
  assert.equal(s.capitalBoost,'none');
  assert.deepEqual(config,before);
});

test('Cambio sobrevenido · la historia se conserva y el MEI se reevalúa después', () => {
  const settings = { ...s,start:2040,prices:'cost',inflation:-4,timing:'surprise' };
  const run = prepareTrial(c,settings);
  const announced = prepareTrial(c,{ ...settings,timing:'announced' });
  assert.ok(announced.rows.some((r,i) => r.year<2040 && r.closingClauseRate !== announced.control[i].closingClauseRate));
  for (const [i,r] of run.rows.entries()) {
    if (r.year >= settings.start) break;
    for (const key of ['debt','primaryBalance','closingClauseRate','meiContributions','gdp','averagePensionAnnual','fundedAssets'])
      assert.equal(r[key],run.control[i][key],key+' '+r.year);
  }
  assert.ok(run.rows.some((r,i) => r.year>=settings.start && r.closingClauseRate !== run.control[i].closingClauseRate));
});

test('Un recorte de demanda distingue costes sobre producción, capacidad y la regla anterior', () => {
  const config = { ...c,paymentAdjustments:[{ year:2046,otherSpendingCut:.2,publicPensionCut:0 }] };
  const settings = { ...s,publicCap:45,operation:10,investment:20 };
  const run = prepareTrial(config,settings);
  const t = compareTrial(run,settings), p = t.physical[20], row = run.rows[20];
  assert.ok(p.publicMachine < p.publicCapacity && p.machine < p.capacity);
  near(p.publicCost / p.publicMachine,.30,1e-10);
  near((p.operating + p.investment) / p.machine,.30,1e-10);
  for (const key of ['business','state']) {
    const costs = mode => machineCosts(row.futureScenario.sectors,row.gdp,key,{...settings,costMode:mode});
    const fixed = costs('committed'), old = costs('legacy');
    near(fixed.investment,fixed.capacity*.2);
    near(fixed.operating,fixed.output*.1);
    near(old.total,(key==='state'? old.capacity : old.output)*.3);
  }
  const old = prepareTrial(config,{...settings,costMode:'legacy'});
  const oldRow = old.rows[20];
  near(oldRow.otherPrimarySpending-row.otherPrimarySpending,p.publicCapacity*.30-p.publicCost);
});
