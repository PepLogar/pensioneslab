import test from 'node:test';
import assert from 'node:assert/strict';
import {salaryBands,proxyBases,percentileFloor,centileWage} from '../src/salary-bands.js';
import {identify,transition,career,columns} from '../src/domain/trial-analysis.js';
import {libraryEntry} from '../src/shared/scenario-library.js';
import {DEFAULT_CONFIG, STATE_VERSION} from '../src/shared/default-config.js';
import {DEFAULT_LIMITS} from '../src/sustainability.js';

test('Centiles completos, salarios y topes a distintas jornadas',()=>{
  for(let rank=1;rank<=100;rank++)for(const h of [1,.75]){
    const p=salaryBands({salaryHours:2,salaryIndexed:1,protectedSalary:percentileFloor(rank)},1,proxyBases(1.2),h);
    assert.equal(Math.round(p.wageAbove*100),100-rank);
    assert.ok(p.workersAbove<=p.wageAbove);
    if(p.floorReal>=p.ceiling)assert.equal(p.share,0);
  }
});
test('Identidad estable, posición y año independientes',()=>{
  const [a,b]=identify([{config:{x:1,y:2}},{config:{y:2,x:1}}],1,1);
  assert.equal(a.ref,b.ref);assert.notEqual(a.position,b.position);
  const entry=libraryEntry({id:'1',name:'ensayo',config:DEFAULT_CONFIG,limits:DEFAULT_LIMITS,selectedYear:2067,
    stateVersion:STATE_VERSION,trial:{position:b.position,centile:50}});
  assert.equal(entry.selectedYear,2067);assert.equal(entry.trial.centile,50);
});
test('Recuperación, recaída y deuda sin recuperación forzada',()=>{
  const job=fn=>({rows:Object.fromEntries(Array.from({length:45},(_,i)=>[2026+i,{
    ...Object.fromEntries(Object.keys(columns).map(k=>[k,0])),benefits:0,debtReal:fn(i)}]))});
  const a=job(()=>0), b=job(i=>[0,10,0,20][i]??0), c=job(i=>i);
  const t=transition([a,b,a,c],'B − A');
  assert.equal(t.summary['Recuperación de deuda'],2028);
  assert.equal(t.summary['Recuperación de deuda mantenida hasta 2070'],2030);
  assert.equal(transition([a,b,a,c],'D − A').summary['Recuperación de deuda'],'No alcanzada hasta 2070');
});
test('Cuenta individual a rendimiento nulo con una interrupción',()=>{
  const r=career({start:25,end:30,rank:50,mode:'fixed',move:0,pause:26,gap:1,part:29,hours:50,
    cap:60000,floor:0,rate:20,target:50,extra:2,gross:0,fee:0,technical:0,term:20});
  const paid=centileWage(50)*3.5*.12;
  assert.ok(Math.abs(r.summary['Capital €']-paid)<1e-6);
  assert.ok(Math.abs(r.summary['Renta temporal €/mes']-paid/240)<1e-6);
});
