import test from 'node:test';
import assert from 'node:assert/strict';
import {personalFactor} from '../src/model-current-v10.js';
import {transition,generations,career,payouts} from '../src/domain/trial-analysis.js';
import {compactTrial,salaryTrial,contrastCases} from '../src/domain/salary-trials.js';
import {DEFAULT_CONFIG as d,validateConfig as valid} from '../src/shared/default-config.js';
import {FLAGSHIP_PROGRESSIVE as prog, FLAGSHIP_RETRO_1985 as retro, MIXED_GRADUAL as gradual} from '../src/shared/scenario-labels.js';
import {simulate} from '../src/simulation.js';
const mk=o=>valid({...d,...o}), sim=o=>simulate(mk(o)); const n=x=>Math.round(x*1e5)/1e5;const pick=(run,y)=>run.years.find(p=>p.year===y);

test('Apertura heredada, primera reducción y recaída',()=>{
  const job=v=>({rows:Object.fromEntries(Array.from({length:45},(_,i)=>[2026+i,new Proxy({debtReal:v[i]??0},{get:(t,k)=>t[k]??0})]))});
  const t=transition([job([]),job([12,3,0,4])],'B − A');
  assert.equal(t.summary['Primer descenso de deuda adicional'],2027);
  assert.match(t.summary['Máxima deuda adicional'],/^2026/);
  assert.equal(t.summary['Recuperación de deuda mantenida hasta 2070'],2030);
});
test('Carrera por etapas y tres usos incompatibles del capital',()=>{
  const c={year:2026,start:25,end:65,mode:'custom',rank:NaN,path:'25:50:100,26:50:0,28:50:50',part:60,hours:100,
    cap:60000,floor:0,rate:20,target:50,extra:2,gross:-1,fee:0,technical:0,term:20,sex:'F'};
  const r=career(c);assert.equal(r.summary['Años con jornada positiva'],38);
  const a=payouts(c,240000,personalFactor);
  assert.equal(a[0][2],1000);assert.equal(a[20][2],0);assert.ok(a[30][4]>0);
  assert.equal(a[0][5],0);assert.equal(a[0][6],237600);
  assert.throws(()=>career({...c,path:'25:30:110'}));
});
test('1985–2070 sin duplicar 2026, conciliación y altas ponderadas',()=>{
 const jobs=contrastCases(salaryTrial(mk(retro))).filter((_,i)=>i===0||i===3).map(({config})=>{
  const r=simulate(config), groups=generations(r), rows=compactTrial(r,undefined,true);
  const years=[...r.historicalYears.filter(p=>p.year>1984&&p.year<2026),...r.years];
  for(const [k,i] of [['fundedContributions',4],['publicRetirementBenefits',14],['fundedBenefits',15]]){
    const err=groups.reduce((s,g)=>s+g[i],0)*1e6-years.reduce((s,p)=>s+p[k],0);
    assert.ok(Math.abs(err)<1,k+' '+err);
  }
  assert.ok(groups.some(g=>g[7]>0&&g[8]>0));
  return {rows};
 });
 const a=transition(jobs,'B − A','all'),h=transition(jobs,'B − A','history'),f=transition(jobs,'B − A');
 assert.equal(a.rows.length,86);assert.equal(h.rows.at(-1).debtReal,f.opening.debtReal);
 for(const r of a.rows)assert.ok(Math.abs(r.residual)<1e-6,r.year+' '+r.residual);
});