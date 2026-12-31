import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL, quickHash, readQuickHash, quickPair, quickTrial } from '../src/domain/quick-view.js';
import { describeCashStress } from '../src/shared/cash-stress.js';
import { trialDefaults, checkTrial, workPath } from '../src/domain/automation-work.js';
import { prepareTrial, compareTrial } from '../src/domain/automation-lab.js';
import { fleet, settleOrder } from '../src/domain/automation-equipment.js';
import { exposure, probes } from '../src/domain/automation-stress.js';
import { householdPairs, summarize } from '../src/domain/automation-households.js';
import { evidence } from '../src/domain/automation-export.js';
import { trialResults } from '../src/views/automation-results.js';

const config = quickPair(INITIAL)[1];
const base = trialDefaults(config);
const close = (x,y,eps=1e-8) => assert.ok(Math.abs(x-y)<eps, x+' vs '+y);

test('Enlaces v1 y v2 canónicos, cambios simétricos y sin campos ocultos', () => {
  const v1 = quickHash(INITIAL);
  assert.match(v1,/^#rapida=1&/);
  assert.deepEqual(readQuickHash(v1), INITIAL);
  const a = { ...INITIAL, hours: 20, recovery: 0 };
  const b = { ...INITIAL, profile: 'stages', assistedWage: 150, robotEnd: 2050 };
  for (const v of [a,b]) {
    const link = quickHash(v);
    assert.match(link,/^#rapida=2&/);
    assert.deepEqual(readQuickHash(link),v);
    for (const k of ['&hours=40','&recovery=100','&dato=pension','&inyeccion=1'])
      assert.equal(readQuickHash(link+k),null);
  }
  assert.equal(readQuickHash(quickHash({...b,robotEnd:2040,robotStart:2045})),null);
  assert.equal(readQuickHash(quickHash({...a,hours:33})),null);
  assert.equal(quickTrial(a),null);
  assert.equal(quickTrial(b).assistedWage,150);
  for (const c of quickPair(a)) assert.deepEqual([c.aiAutomationShare,c.automationTargetYear,c.automationRedeployment],[.2,2040,0]);
  for (const c of quickPair(b)) assert.equal(c.aiAutomationShare,0);
});

test('El aviso por necesidades, el umbral estricto, los huecos y la recuperación son independientes', () => {
  const point = (year, interest=10, debt=year) => ({ year, debt, interest, totalPublicRevenue:100, stateBalance:0, debtMaturities:10 });
  const first = [point(2026),point(2027),point(2028)];
  for (const missing of [[],[point(2029,NaN)],[point(2029,null)],[point(2029,10,null)],[{...point(2029),totalPublicRevenue:0}]]) {
    const r=describeCashStress([...first,...missing,point(2030)]);
    assert.equal(r.firstSustainedHighYear,null);
    assert.ok(r.path.at(-1).highRun<=1);
  }
  const r=describeCashStress([...first,point(2029),point(2030,9),{...point(2031,9),debtMaturities:41},point(2032,12,100)]);
  assert.deepEqual(r.path.map(v=>v.level),[null,'high','high','high','low','moderate','moderate']);
  assert.equal(r.firstSustainedHighYear,2027);
});

test('Reponer a tiempo sin comprar dos veces, ni prever una avería ni usar la caja pública', () => {
  const s = {...base, equipment:'stock', life:2, lead:1, machine:100};
  const trace = patch => {
    const factory=fleet();
    return Array.from({length:6},(_,i)=>factory(2027+i,.2,100,1,100,{...s,...patch}));
  };
  const normal=trace({}), planned=trace({renewal:'planned'});
  assert.equal(normal[3].used,0);
  assert.deepEqual(planned.map(e=>e.purchase),[20,0,20,0,20,0]);
  assert.equal(planned[3].used,.2);
  assert.equal(planned[2].renewal,.2);
  const shock=trace({renewal:'planned',life:8,obsolete:100,lossYear:2030});
  assert.equal(shock[2].purchase,0);
  assert.equal(shock[3].used,0);
  const e=fleet()(2027,.5,100,1,20,{...s,externalCap:.000005},7);
  close(e.budgetShort,.3);
  close(e.cashShort,.08);
  close(e.purchase,12);
  close(e.unfunded+e.delayed+e.used,e.target);
  const account=settleOrder(e,{net:10, openFund:0,investment:12,investmentReturn:0},2,{...s, distribution:50});
  // Net already deducts the order. The 4 paid out are half the post-tax flow.
  close(account.paidOut,4);
  close(account.closing,16);
  close(account.closing,e.opening+e.external-e.purchase+account.operatingCash-account.paidOut);
});

test('IA asistida, cambio de puesto y salario perdido. Los robots no sustituyen dos veces las mismas horas', () => {
  const s={...base,...quickTrial({...INITIAL,profile:'stages'}),machine:100,pass:0};
  const years=Array.from({length:20},(_,i)=>({year:2027+i,gdp:100,priceIndex:1,
    revenueDrivers:{compensationNominal:50},fiscalComposition:{publicEmployeeCompensation:10}}));
  const path=workPath(years,config,s), sector=y=>path.get(y).sectors.business;
  close(sector(2034).ai,.3);
  close(sector(2034).assisted,.15);
  close(sector(2034).human,.7 + .15*1.5);
  close(sector(2034).payroll,.7 + .15*1.25);
  close(sector(2035).manual,.09);
  close(sector(2035).payroll,.7+.09*.8);
  close(sector(2040).manual,.075);
  close(sector(2045).hired,0);
  close(sector(2045).payroll,.1);
  close(path.get(2045).automatedShare,.9*.8);
  for(const a of path.values()) {
    close(a.paidWorkShare+a.unredeployedShare,1);
    close(a.aiShare+a.robotShare,a.automatedShare);
  }
  const blocked=workPath(years,config,{...s,equipment:'stock',financing:'cash',openingCash:0,externalCap:0});
  assert.equal(blocked.get(2034).automatedShare,0);
  assert.ok(blocked.get(2034).sectors.business.equipment.cashShort>0);
  const alternative=workPath(years,config,{...s,robotLoss:0,assistedWage:100,autonomy:2071});
  close(alternative.get(2045).sectors.business.assisted,.15);
  assert.throws(()=>checkTrial({...s,robotEnd:2039}));
  assert.throws(()=>checkTrial({...s,financing:'cash'}));
});

test('La primera recuperación puede ser transitoria y los años ausentes no prueban continuidad', () => {
  const make = a => summarize(a.map((margin,i)=>({year:2027+i,margin})));
  const h=make([-1,1,-1,0,5]);
  assert.deepEqual([h.recovery,h.relapses,h.stable],[2028,1,2030]);
  assert.equal(make([-1,1,null,1]).stable,null);
  assert.equal(make([-1,1]).stable,null);
});

test('Caja a la fecha del pedido, exposición efectiva y comparación con el mismo hogar', {timeout:300000}, () => {
  const s={...base,schedule:'custom',equipment:'stock',financing:'cash',openingCash:5000,externalCap:1000,
    renewal:'planned',life:2,lead:1,machine:100,pace:20,privateCap:20,redeploy:50,distribution:30,
    businessBudget:100,financeUntil:2029,tax:20,obsolete:100,lossYear:2029};
  const before=structuredClone(config);
  const run=prepareTrial(config,s);
  const result=compareTrial(run,s);
  assert.deepEqual(config,before);
  const chosen=result.paths.find(t=>t.base==='net'&&!t.indexed);
  let balance=5e9;
  for (const [i,{business:e}] of result.installations.entries()) {
    if (!e) continue;
    close(e.opening,balance,.01);
    assert.ok(e.purchase<=Math.max(0,balance+e.external)+.01);
    close(e.purchase,result.physical[i].investment,.01);
    close(e.paidOut,chosen.years[i].distributed,.01);
    balance+=e.external+chosen.years[i].retained;
    close(e.closing,balance,.01);
  }
  close(result.installations[1].business.purchase,6e9,.01);
  assert.ok(result.installations[1].business.cashShort>0);
  assert.equal(result.scope.effectiveLossYear,2029);
  const noExposure=householdPairs(run.control,run.control,s);
  assert.equal(noExposure.length,9);
  assert.ok(noExposure.every(h=>h.job===null && h.difference===0));
  const household=result.households.find(h=>h.birth===1990&&h.decile===5&&!h.job);
  assert.equal(household.actual.rows[1].wage,0);
  assert.ok(household.actual.rows[1].aid>0);
  assert.equal(household.actual.rows.find(r => r.year === 2033).status,'Trabajo de referencia restituido');
  const combined=probes(config,s).at(-1);
  const exp=exposure(run,combined.change,combined.patch);
  assert.equal(exp.market.year,2035);
  assert.equal(exp.equipment.year,2039);
  assert.equal(exp.equipment.exposed,false);
  const doc=evidence(result,config);
  assert.deepEqual(doc.probeYears,{market:2035,obsolescence:2039});
  assert.doesNotMatch(trialResults(result,1),/NaN|undefined|Infinity/);
});
