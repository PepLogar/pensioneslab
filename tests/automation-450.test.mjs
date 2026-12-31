import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG as c } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';
import { personalFactor, personalSurvival } from '../src/model-current-v10.js';
import { contracts } from '../src/domain/payout-options.js';
import { fleet, splitCash } from '../src/domain/automation-equipment.js';
import { liquidity } from '../src/domain/automation-households.js';
import { trialDefaults, checkTrial } from '../src/domain/automation-work.js';
import { prepareTrial, compareTrial } from '../src/domain/automation-lab.js';
import { probes } from '../src/domain/automation-stress.js';
import { evidence, equipmentColumns } from '../src/domain/automation-export.js';
import { editableAutomationSchedule } from '../src/automation-schedule.js';
import { workPath } from '../src/domain/automation-work.js';
import { trialResults } from '../src/views/automation-results.js';
import { matchesTerms } from '../src/domain/automation-contracts.js';

const s = { ...trialDefaults(c), schedule: 'custom', equipment: 'stock', life: 2, lead: 1,
  privateCap: 20, publicCap: 10, pace: 10, machine: 100, wait: 2, redeploy: 50,
  businessBudget: 10, stateBudget: 10, distribution: 70, ownership: 40, tax: 30,
  obsolete: 50, lossYear: 2029, financeUntil: 2030, prices: 'demand', demand: 10, inflation: -1 };
const near = (x,y) => assert.ok(Math.abs(x-y)<.02, x+' ≠ '+y);

test('Calendario por hitos · horas de cada sector y total, con y sin dotación', () => {
  const schedule = { ...editableAutomationSchedule(c), mode:'milestones', interpolation:'step',
    points:[{year:2040,ai:.4, robots:0,admin:0}] };
  const rows=[2039,2040].map(year=>({year,priceIndex:1,gdp:150,
    revenueDrivers:{compensationNominal:100},fiscalComposition:{publicEmployeeCompensation:20}}));
  const options={...trialDefaults(c), machine:100};
  const run = patch => workPath(rows,{...c,automationSchedule:schedule},{...options,...patch});
  const base=run({});
  assert.equal(base.get(2039).automatedShare,0);
  assert.ok(Math.abs(base.get(2040).automatedShare-.32)<1e-10);
  const none=run({equipment:'stock',businessBudget:0}).get(2040);
  assert.equal(none.automatedShare,0);
  assert.equal(none.sectors.business.equipment.unfunded,.4);
});

test('Instalación, ocio, baja, reposición y límite de financiación', () => {
  const step = fleet(), rows = [];
  for(let y=2027;y<=2034;y++) rows.push(step(y,.2,100,.9,10,s));
  const [a,b,d,e] = rows;
  assert.equal(a.installed,0);
  assert.equal(a.purchase,10);
  assert.equal(a.depreciation,0);
  assert.equal(b.commissioned,.1);
  assert.equal(b.depreciation,5);
  near(b.demandIdle,.01);
  near(d.renewal,.05);
  near(d.writeOff,2.5);
  near(e.expired,.05);
  assert.equal(rows.at(-1).installed,0);
  assert.equal(rows.at(-1).unfunded,.2);
  near(rows.reduce((n,r)=>n+r.purchase-r.depreciation-r.writeOff,0),0);
  assert.throws(()=>checkTrial({...s, life:0}));
  assert.throws(()=>checkTrial({...s, ownership:101}));
});

test('El calendario de cobros importa aunque el total coincida', () => {
  const early = [18000,6000,...Array(10).fill(0)], late = early.slice().reverse();
  const a=liquidity(early,2000,0,false), b=liquidity(late,2000,0,false);
  assert.equal(a.months,0);
  assert.equal(b.months,10);
  assert.equal(b.balance,b.missing);
  assert.equal(liquidity(early,2000,0,true).first,1);
});

test('Atribución sin doble ingreso, sin fondo y con pérdida superior al saldo', () => {
  const p={openFund:10,net:100,investmentReturn:4};
  for(const ownership of [0,50,100]) {
    const x=splitCash(p,20,{...s,ownership});
    near(x.retained+x.otherCash+x.fundCash,80);
    near(x.outsideReturn+x.fundCash+x.lossExposure,4);
  }
  const purchase=splitCash({...p,net:-90,investment:100},0,s);
  assert.equal(purchase.accounting,10);
  assert.equal(purchase.lossExposure,0);
  assert.equal(purchase.distributed,0);
  const old=splitCash({...p,depreciation:120},0,s);
  assert.equal(old.accounting,-20);
  assert.equal(old.lossExposure,-8);
  assert.equal(old.distributed,0);
  assert.equal(splitCash({...p,openFund:0},0,s).fundCash,0);
  assert.equal(splitCash(p,150,s).lossExposure,-10);
  assert.equal(splitCash(p,150,s).distributed,0);
});

test('Vitalicia con la misma función de supervivencia que la consola', () => {
  const o = {start:41,end:65,year:2026,technical:0,discount:0,sex:'F'};
  const calc = gain => contracts({...o,longevityGain:gain},100000,personalFactor,personalSurvival);
  assert.deepEqual(calc(0),calc(undefined));
  for (const gain of [0,.3,.8]) {
    const r=calc(gain);
    near(r.annual*personalFactor(2050,65,'F',1,gain,0),100000);
    assert.ok(r.survival>=0 && r.survival<=1);
  }
});

test('Parejas de cohortes, sectores y Tesoro. El calendario de equipos caduca', {timeout:480000}, () => {
  const config={...c,...FLAGSHIP_PROGRESSIVE}, before=structuredClone(config);
  const runs=prepareTrial(config,s), result=compareTrial(runs,s);
  assert.deepEqual(config,before);
  assert.equal(result.scope.firstPurchase,2027);
  assert.equal(result.scope.firstHours,2028);
  assert.equal(result.physical.at(-1).allHours,0);
  assert.equal(result.physical[1].publicMachine,0);
  assert.ok(result.physical[1].publicCost>0);
  assert.equal(result.households.length,18);
  const example=result.households.find(h=>h.birth===1990&&h.job&&h.decile===5);
  assert.equal(example.actual.rows[1].status,'Espera');
  assert.equal(example.actual.rows[3].status,'Recolocación');
  assert.ok(example.covered>30);
  for (const [i,p] of result.physical.entries()) {
    const f=result.paths.find(t=>t.base==='net'&&matchesTerms(t,s)).years[i];
    near(p.allHours,p.privateHours+p.publicHours);
    near(p.change-p.alreadyTaxed-p.investment-p.operating,p.net);
    near(p.net,f.tax+f.retained+f.fundCash+f.otherCash);
    near(p.investmentReturn,f.outsideReturn+f.fundCash+f.lossExposure);
  }
  const report=JSON.parse(JSON.stringify(evidence(result,config)));
  assert.equal(report.version,'automatizacion-4.5.5');
  assert.equal(report.reference.length,45);
  assert.equal(report.settings.claimAge,c.retirementAge);
  const installed=equipmentColumns(report.installations[2]);
  assert.deepEqual(Object.keys(installed),Object.keys(equipmentColumns(null)));
  assert.equal(installed.business_installed_fraction,report.installations[2].business.installed);
  const view=trialResults(result,20);
  assert.match(view,/Mismo contrato y precios/);
  assert.match(view,/Resultado contable/);
  assert.doesNotMatch(view,/NaN|undefined|Infinity/);
  const plan=probes(config,s);
  assert.equal(plan.length,9);
  assert.deepEqual(plan.at(-1).change,Object.assign({},...plan.slice(1,-1).map(x=>x.change)));
  const invalid=probes(config,{...s,equipment:'annual'});
  assert.ok(invalid.at(-1).reason);
});
