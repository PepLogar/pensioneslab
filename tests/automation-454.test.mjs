import test from 'node:test';
import assert from 'node:assert/strict';
import { allowance, career, startJob, profiles, benchmark } from '../src/domain/spanish-benefits.js';
import { spanishAccount } from '../src/domain/spanish-tracker.js';
import { workPath, trialDefaults, checkTrial } from '../src/domain/automation-work.js';
import { budgetPath, summarize } from '../src/domain/automation-households.js';
import { drawHousehold } from '../src/views/household-chart.js';
import { INITIAL, quickPair } from '../src/domain/quick-view.js';
import { physicalColumns } from '../scripts/automation-series.mjs';

const cfg=quickPair(INITIAL)[1];
const base={...trialDefaults(cfg),coverage:'spain',schedule:'custom',privateCap:20,publicCap:20,
  pace:20,wait:0,duration:1,redeploy:100,esAccess:0,esFamily:0,esMeans:100,wage:100};
function run(over={},birth=1980) {
  const timeline=Array.from({length:7},(_,i)=>({year:2027+i,wage:30000,eligibleWorkers:100,entryAge:21,
    exposureByBirth:{[birth]:100},gdp:100,priceIndex:1,revenueDrivers:{compensationNominal:50},
    fiscalComposition:{publicEmployeeCompensation:10}}));
  const options={...base,...over};
  checkTrial(options);
  const steps=workPath(timeline,cfg,options);
  return y=>({...steps.get(y),u:spanishAccount(steps.get(y).coverage,100)});
}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y);

test('Una oferta sin salario no da trabajo, cotización ni prestación nueva',()=>{
  for(const s of [{wage:0},{schedule:'stages',officeYear:2027,autonomy:2028,assistedWage:0,manualWage:0}]) {
    const path=run(s);
    near(path(2027).redeployedShare,0);
    assert.ok(path(2027).paidWorkShare<1);
    near(path(2028).u.opened,0);
    near(path(2028).u.insuredBase,0);
  }
  assert.ok(run()(2028).u.benefits>0);
});

test('El trabajo recuperado sobrevive a dos ciclos de sustitución',()=>{
  const path=run({equipment:'stock',life:1,lead:1,renewal:'reactive',businessBudget:100,stateBudget:100,purchase:1,redeploy:0});
  // No hay cotizaciones de partida. La instalación tarda un año y en 2027
  // se trabajan doce meses. La primera pérdida abre cuatro meses por persona.
  near(path(2027).u.opened,0);
  near(path(2028).u.opened,20);
  near(path(2028).u.contributory,20*4/12);
  near(path(2028).u.relost,0);
  near(path(2029).u.restored,20);
  near(path(2030).u.opened,20);
  near(path(2030).u.relost,20);
  near(path(2031).u.benefits,0);
  near(path(2032).u.opened,20);
  near(path(2032).u.benefits,path(2030).u.benefits);
  const partial=run({equipment:'stock',life:1,lead:1,businessBudget:15,stateBudget:15,machine:100,purchase:100,redeploy:0});
  near(partial(2029).u.restored,10);
  near(partial(2030).u.opened,10);
});

test('Inscripción, carrera previa y renta son condiciones separadas',()=>{
  const path=patch=>run({esAccess:100,esMonths:12,esLongShare:100,esRegistration:100,redeploy:0,...patch},1978);
  assert.ok(path({})(2030).u.seniorLate>0);
  for(const options of [{esInsuredYears:3},{esCareer:10},{esRegistration:0},{esRenew:0},{esSenior:0}])
    near(path(options)(2031).u.senior,0);
  const p=profiles({...base,esAccess:80,esRegistration:55,esRenew:74});
  near(p.reduce((n,r)=>n+r.weight,0),1);
});

test('Primer empleo, acceso posterior a subsidio y falta de carrera previa',()=>{
  const young=run({duration:3},2006), other=run({duration:3},2005);
  near(young(2027).u.firstJob,20);
  near(young(2030).u.firstEntry,0);
  near(young(2031).u.subsidies,other(2031).u.subsidies);
  assert.ok(young(2031).u.subsidies>0);
  const no=run({redeploy:0},2006);
  near(no(2031).u.entryYears,100);
  near(no(2031).u.benefits,0);
  const nearRetirement=run({redeploy:0},2027-cfg.retirementAge+1)(2027).u;
  near(nearRetirement.shortCareer,20);
});

test('Trabajo parcial, complemento y cuotas sin duplicar al perceptor',()=>{
  const options={esAccess:100,esMonths:54,wait:1,esPart:100,esPartHours:50,esCae:1};
  const step=run(options)(2028),u=step.u;
  near(step.sectors.business.payroll,.9);
  near(step.sectors.business.human,.9);
  near(u.partTime,20);
  near(u.partLoss,10);
  near(u.uncovered+u.contributory+u.subsidy,0);
  assert.ok(u.cae>0 && u.caeWorkers>0 && u.caeBase>0);
  near(u.cae-u.employee,u.consolidated);
  near(u.sepe-u.agency-u.employee,u.consolidated);
  near(physicalColumns({unemployment:u}).cae_EUR2026,u.cae);
  near(run({...options,esCae:0})(2028).u.cae,0);
  const person=career({months:54,family:false},40,1800);
  for(let m=0;m<12;m++) allowance(person,40);
  const cae=startJob(person,41,900,50,true);
  assert.deepEqual(cae.map(m=>m.amount),[420,420,420,270,270,270]);
  assert.equal(person.left,0);
  const short=career({months:6,family:true,qualifies:true},35,1500);
  allowance(short,35);
  const paid=startJob(short,35,1000,100,true);
  assert.equal(paid.length,6);
  assert.equal(short.aidLeft,14);
  assert.ok(paid.every(p=>p.base===0));
  assert.equal(startJob(short,36,1000,100,true).length,0);
});

test('Los periodos de contraste quedan fuera del ajuste y cuadran los flujos',()=>{
  const {movements,transitions}=benchmark();
  for(const m of movements) near(m.opening+m.initial+m.resumed-m.exitResidual,m.closing);
  assert.equal(transitions.length,6);
  assert.notEqual(transitions[0].out,transitions[0].observedOut);
  for(const r of transitions) for(const key of ['out','back','observedOut','observedBack'])
    assert.ok(r[key]>0 && r[key]<1);
});

test('El ahorro dura 24 meses, el hueco queda desconocido y el mapa distingue los tres estados',()=>{
  const ledger=budgetPath(24000,100);
  const rows=Array.from({length:44},(_,i)=>({year:2027+i,margin:-12000,netPay:0,netAid:0,expenses:12000,
    ...ledger(Array(12).fill(0),1000)}));
  const path=summarize(rows);
  assert.equal(path.firstDepleted,'2028-12');
  assert.equal(path.firstUnpaid,'2029-01');
  assert.equal(rows[1].early.heat,'A'.repeat(12));
  assert.equal(rows[2].early.heat,'R'.repeat(12));
  const html=drawHousehold(path,2029,'early');
  assert.equal(html.match(/<rect x="[^"]+" y="[^"]+" width="15"/g).length,528);
  assert.doesNotMatch(html,/NaN|undefined|Infinity/);
  const enough=budgetPath(0,50);
  const r=enough(Array(12).fill(1200),1000);
  assert.equal(r.early.heat,'G'.repeat(12));
  near(r.early.balance,1200);
  assert.equal(r.late.first,1);
  enough(null);
  assert.deepEqual(enough([1000],1000),{});
});
