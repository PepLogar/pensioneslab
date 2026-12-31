import test from 'node:test';
import assert from 'node:assert/strict';
import { allowance, workMonths, career, duration, benefit, assistance, subsidy, benchmark, base30, profiles, esDefaults } from '../src/domain/spanish-benefits.js';
import { INITIAL, quickPair, quickTrial, quickHash, readQuickHash, quickSeries } from '../src/domain/quick-view.js';
import { trialDefaults, checkTrial, workPath } from '../src/domain/automation-work.js';
import { compareTrial, prepareTrial } from '../src/domain/automation-lab.js';
import { evidence } from '../src/domain/automation-export.js';
import { physicalColumns } from '../scripts/automation-series.mjs';
import { trialResults } from '../src/views/automation-results.js';

const close = (x,y,tol=1e-6) => assert.ok(Math.abs(x-y)<=tol, x+' vs '+y);
const v={...INITIAL,profile:'stages',coverage:'spain'};
const cfg=quickPair(v)[1], settings={...trialDefaults(cfg),...quickTrial(v)};
const person=(months,over={})=>career({months,qualifies:true,longCareer:false,family:false,...over},40,1500);
const run=(c,n,age=40)=>Array.from({length:n},()=>allowance(c,age));

test('Escala de 30 días, topes, hijos, jornada y dos signos del ajuste',()=>{
  assert.deepEqual([0,11,12,17,18,24,30,36,42,48,54,60,66,72,78].map(duration),[0,0,4,4,6,8,10,12,14,16,18,20,22,24,24]);
  close(benefit(1500,5,0),1050);
  close(benefit(1500,6,0),900);
  close(benefit(3000,0,1),1400);
  close(benefit(3000,0,2),1575);
  close(benefit(3000,0,0,50),612.5);
  close(benefit(400,0,0),560);
  for(const [w,total] of [[1500,11700],[3000,14700]]) close(6*(benefit(w,0,0)+benefit(w,6,0)),total);
  close(6*(benefit(base30,0,0)+benefit(base30,6,0))/12,1008.421);
});
test('Subsidios, jubilación protegida, rentas y falta de continuidad',()=>{
  assert.deepEqual([0,5,6,11,12].map(i=>subsidy(i,false)),[570,570,540,540,480]);
  assert.deepEqual([2,3,4,5,6].map(m=>assistance('short',m,30,true)),[0,3,4,5,21]);
  assert.equal(assistance('exhausted',4,43,false),0);
  assert.equal(assistance('exhausted',4,46,false),6);
  assert.equal(assistance('exhausted',6,35,true),30);
  const c=person(6,{longCareer:true});
  assert.equal(allowance(c,52).kind,'senior');
  const late=run(c,48,56).at(-1);
  close(late.amount,480);
  close(late.base,1780.5);
  const gap=person(6,{longCareer:true});
  assert.equal(run(gap,7,49).at(-1).kind,'uncovered');
  assert.equal(allowance(gap,52).kind,'uncovered');
  assert.equal(allowance(person(6,{qualifies:false}),42).kind,'uncovered');
  assert.equal(run(person(36),13).at(-1).kind,'exhausted');
});
test('Reanudación sin recargar meses, opción y bases anteriores',()=>{
  const c=person(72);
  run(c,7);
  workMonths(c,3,3000);
  const res=allowance(c,40);
  assert.equal(res.event,'resumed');
  close(res.amount,900);
  assert.equal(c.left,16);
  workMonths(c,12,1200);
  assert.equal(allowance(c,42).event,'resumed');
  assert.equal(c.credits,0);
  const d=person(36);
  run(d,12);
  workMonths(d,9,1800);
  workMonths(d,3,2200);
  assert.equal(allowance(d,42).event,'opened');
  close(d.base,2000);
  assert.equal(d.left,3);
  const no=person(0);
  run(no,3);
  assert.equal(no.left,0);
  assert.ok(no.inactive>0);
});
test('Datos reservados y pesos, enlaces y escenarios anteriores',()=>{
  const b=benchmark();
  assert.equal(b.rows.length,10);
  close(b.mae[3],95.9904);
  assert.equal(b.checks[1].actual,467063);
  for (const esChildren of [1,2]) {
    const mix=profiles({...esDefaults,esChildren});
    close(mix.reduce((a,p)=>a+p.weight,0),1);
    assert.ok(mix.some(x=>x.family && x.children===esChildren));
  }
  assert.match(quickHash(v),/^#rapida=4&/);
  assert.deepEqual(readQuickHash(quickHash(v)),v);
  assert.equal(readQuickHash(quickHash(v).replace('espana','periodos')),null);
  assert.equal(trialDefaults(cfg).coverage,'flat');
  assert.throws(()=>checkTrial({...settings,esHours:0}),RangeError);
});
test('Reapertura de vacantes, salidas, equipo retirado y exposición nula',()=>{
  const timeline=Array.from({length:5},(_,i)=>({year:2027+i,wage:30000,eligibleWorkers:100,
    exposureByBirth:{1980:100},gdp:100,priceIndex:1,revenueDrivers:{compensationNominal:50},fiscalComposition:{publicEmployeeCompensation:10}}));
  const options={...settings,schedule:'custom',privateCap:20,publicCap:20,pace:20,wait:1,duration:1,redeploy:100,esMonths:72};
  const p=workPath(timeline,cfg,options);
  assert.ok(p.get(2027).coverage.perEligible.opened>0);
  assert.equal(p.get(2028).coverage.perEligible.benefits,0);
  assert.ok(p.get(2029).coverage.perEligible.resumed>0);
  const older=timeline.map(r=>({...r,exposureByBirth:{1970:100}}));
  const later=esSenior=>workPath(older,cfg,{...options,redeploy:0,esSenior}).get(2031).coverage.perEligible;
  assert.ok(later(100).senior>0);
  close(later(0).senior,0);
  const fresh = timeline.map((r,i)=>({...r,entryAge:21,exposureByBirth:i?{2007:100}:{1980:100}}));
  const early = workPath(fresh,cfg,{...options,redeploy:0});
  for(const year of [2028,2029,2030]) {
    const x=early.get(year).coverage.perEligible;
    close(x.firstEntry,.2);
    close(x.uncovered,.2);
    close(x.benefits+x.subsidies,0);
  }
  const drop=workPath(timeline,cfg,{...options,equipment:'stock',lead:0,life:1,financeUntil:2027,businessBudget:100,stateBudget:100,purchase:1});
  assert.equal(drop.get(2028).coverage.perEligible.benefits,0);
});
test('España · control intacto, suma mensual, cotizaciones, hogares, móvil y exportación',{timeout:240000},t=>{
  const before=structuredClone(cfg);
  const prepared=prepareTrial(cfg,settings);
  const result=compareTrial(prepared,settings);
  const report=evidence(result,cfg);
  assert.deepEqual(cfg,before);
  assert.equal(report.unemploymentCalibration.checks.length,3);
  const phone=quickSeries({config:prepared.config,years:prepared.rows});
  for (const [i,p] of report.physical.entries()) {
    const u=p.unemployment;
    close(u.short+u.exhausted+u.senior,u.subsidy,1e-4);
    close(u.contributory+u.subsidy+u.uncovered,p.displaced,1e-4);
    close(u.seeking+u.inactive,p.displaced,1e-4);
    close(u.shortAid+u.exhaustedAid+u.seniorAid,u.subsidies,.01);
    close(u.benefits+u.subsidies,p.aid,.01);
    close(u.sepe-u.agency-u.employee,u.consolidated,.01);
    close(u.sepe-u.agency,p.aid,.01);
    assert.ok(u.inactive<=u.uncovered+1e-5);
    assert.ok(!report.reference[i].unemployment.benefits);
    if(i) {
      assert.deepEqual(phone.rows[i].unemployment,u);
      const r=prepared.rows[i];
      close(r.revenueDrivers.displacementSupportNominal/r.priceIndex,u.consolidated+(r.delayedSupport??0),.01);
    }
    assert.ok(Object.values(physicalColumns(p)).every(x=>x==null||typeof x!=='object'));
    if([2035,2050].includes(p.year)) t.diagnostic(JSON.stringify({year:p.year,...u}));
  }
  assert.ok(prepared.rows.some(r=>r.unemployment?.annualRights>0));
  for (const h of result.households) for(const r of h.actual.rows) {
    if(r.months) {
      close(r.months.reduce((n,m)=>n+m.amount,0),r.aid);
      close(r.margin,r.wage+r.pension+r.aid-r.expenses-r.taxes,.001);
      assert.equal(r.wage,0);
    }
  }
  const html=trialResults(result,9);
  assert.match(html,/Del SEPE al hogar/);
  assert.doesNotMatch(html,/NaN|undefined|Infinity/);
});
