import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL, quickHash, readQuickHash, quickPair, quickTrial, quickSeries } from '../src/domain/quick-view.js';
import { trialDefaults, checkTrial, workPath } from '../src/domain/automation-work.js';
import { coverageAccount } from '../src/domain/unemployment.js';
import { prepareTrial, compareTrial } from '../src/domain/automation-lab.js';
import { physicalColumns } from '../scripts/automation-series.mjs';
import { evidence } from '../src/domain/automation-export.js';
import { trialResults } from '../src/views/automation-results.js';

const mobile = { ...INITIAL, profile:'stages', coverage:'periods' };
const config = quickPair(mobile)[1];
const base = trialDefaults(config);
const periods = { ...base, ...quickTrial(mobile) };
const close = (x,y,tolerance=1e-8) => assert.ok(Math.abs(x-y)<tolerance, x+' vs '+y);
const timeline = Array.from({length:20},(_,i)=>({year:2027+i,gdp:100,priceIndex:1,
  revenueDrivers:{compensationNominal:50},fiscalComposition:{publicEmployeeCompensation:10}}));
const pathFor = changes => workPath(timeline,config,{...periods,schedule:'custom',pace:20,
  privateCap:20,publicCap:20,redeploy:0,...changes});
const checkShares = (p,year,...expected) => {
  const {coverage:c,unredeployedShare:lost} = p.get(year);
  [c.contributory,c.subsidy,c.uncovered].forEach((value,i)=>close(value,expected[i]));
  close(c.contributory+c.subsidy+c.uncovered,lost);
};

test('Cobertura optativa, enlaces anteriores intactos y supuesto móvil explícito', () => {
  assert.equal(base.coverage,'flat');
  const hash=quickHash(mobile);
  assert.match(hash,/^#rapida=3&/);
  assert.deepEqual(readQuickHash(hash),mobile);
  assert.equal(readQuickHash(hash.replace('rapida=3','rapida=2')),null);
  assert.equal(readQuickHash(hash.replace('&cobertura=periodos','')),null);
  assert.equal(readQuickHash(hash+'&subsidyMonthly=10'),null);
  assert.equal(quickHash({...mobile,coverage:'flat'}).includes('cobertura'),false);
  for (const patch of [{coverage:'invented'},{insuredShare:101},{subsidyYears:1.5},{subsidyMonthly:-1},{benefitYears:45}])
    assert.throws(()=>checkTrial({...periods,...patch}),RangeError);
});

test('Prestación, acceso directo o tras agotamiento, exclusión y agotamiento total', () => {
  const p=pathFor({});
  checkShares(p,2027,.16,.02,.02);
  checkShares(p,2028,0,.10,.10);
  checkShares(p,2029,0,.08,.12);
  checkShares(p,2030,0,0,.20);
  const a=coverageAccount(p.get(2027).coverage,1000,30000);
  close(a.benefits,160*18000);
  close(a.subsidies,20*12*500);
  checkShares(pathFor({benefitYears:0,subsidyShare:100}),2027,0,.2,0);
  checkShares(pathFor({benefitRate:0,subsidyMonthly:0}),2027,0,0,.2);
  checkShares(pathFor({insuredShare:0,subsidyShare:0}),2027,0,0,.2);
  checkShares(pathFor({redeploy:100}),2027,0,0,0);
});

test('La pérdida de una recolocación inicia solo el periodo de los que trabajaron', () => {
  const p=pathFor({insuredShare:100,subsidyShare:100,wait:1,duration:1,redeploy:50});
  checkShares(p,2027,.2,0,0);
  checkShares(p,2028,0,.1,0);
  checkShares(p,2029,.1,.1,0);
  checkShares(p,2030,0,.1,.1);
  // 20 % of private hours lost in the office, 50 % initially hired.
  // Manual work of origin is lost in two steps, separate from the bridge.
  const stages=pathFor({schedule:'stages',officeShare:40,officeLoss:50,officeYear:2027,autonomy:2028,
    manualAccess:50,robotStart:2029,robotEnd:2030,robotLoss:100,redeploy:50,insuredShare:100,subsidyShare:100});
  checkShares(stages,2027,.08,0,0);
  checkShares(stages,2028,.04,.08,0);
  checkShares(stages,2029,.26,.12,0);
  checkShares(stages,2030,.26,.30,.08);
  checkShares(stages,2033,0,0,.64);
});

test('Una baja de equipo retira el desplazamiento y evita prestaciones fantasma', () => {
  const p=pathFor({equipment:'stock',lead:0,life:1,financeUntil:2027,businessBudget:100,stateBudget:100,purchase:1});
  assert.ok(p.get(2027).unredeployedShare>0);
  checkShares(p,2028,0,0,0);
});

test('Misma trayectoria laboral, caja conciliada, hogares separados y exportación anual', {timeout:300000}, t => {
  const before=structuredClone(config);
  const flat=prepareTrial(config,{...periods,coverage:'flat',support:40});
  const run=prepareTrial(config,periods);
  const result=compareTrial(run,periods);
  const phone=quickSeries({config:run.config,years:run.rows});
  assert.deepEqual(config,before);
  const saved=evidence(result,config);
  assert.equal(saved.version,'automatizacion-4.5.5');
  assert.equal(saved.settings.coverage,'periods');
  assert.equal(Object.hasOwn(config,'coverage'),false);
  for (const [i,r] of run.rows.entries()) {
    const b=flat.rows[i], p=saved.physical[i], u=p.unemployment;
    close(u.contributory+u.subsidy+u.uncovered,p.displaced,1e-6);
    close(u.benefits+u.subsidies,p.aid,.01);
    const csv=physicalColumns(p);
    assert.ok(Object.values(csv).every(v=>v==null || typeof v!=='object'));
    assert.equal('unemployment' in csv,false);
    close(csv.contributory_persons+csv.subsidy_persons+csv.uncovered_persons,p.displaced,1e-6);
    close(csv.benefits_EUR2026+csv.subsidies_EUR2026,p.aid,.01);
    assert.deepEqual(physicalColumns({aid:p.aid,unemployment:null}),{aid:p.aid});
    close(r.workers,b.workers,1e-6);
    if (!i) continue;
    assert.deepEqual(phone.rows[i].unemployment,u);
    close(r.revenueDrivers.supportedWorkers,u.contributory+u.subsidy,1e-6);
    close((r.totalPublicRevenue-r.primaryBalance)-(b.totalPublicRevenue-b.primaryBalance),
      p.aid-b.displacementSupport,.02);
    if ([2034,2035,2045,2050].includes(r.year)) t.diagnostic(JSON.stringify({year:r.year,
      flat:b.displacementSupport,periods:p.aid,...u,deltaDebt:r.debt-b.debt}));
  }
  const example=result.households.filter(h=>h.birth===1990&&h.decile===5&&h.job===false);
  for (const phase of ['contributory','subsidy','uncovered'])
    assert.ok(example.some(h=>h.actual.rows[0].phase===phase));
  assert.ok(example.some(h=>h.actual.rows[0].aid===6000));
  assert.ok(example.some(h=>h.actual.rows[0].aid===0));
  for (const h of result.households) for (const r of h.actual.rows) {
    if (r.margin==null) continue;
    if (r.hired || r.status==='Pensión' || r.phase==='uncovered') assert.equal(r.aid,0);
    close(r.margin,r.wage+r.pension+r.aid-r.expenses-r.taxes,.001);
  }
  const html=trialResults(result,9);
  assert.match(html,/Prestación contributiva/);
  assert.match(html,/Sin cobertura/);
  assert.doesNotMatch(html,/NaN|undefined|Infinity/);
});
