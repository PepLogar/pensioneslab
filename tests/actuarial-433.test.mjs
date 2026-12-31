import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate} from '../src/simulation.js';
import {DEFAULT_CONFIG} from '../src/shared/default-config.js';
import {salaryTrial} from '../src/domain/salary-trials.js';
import {allocate,summarize} from '../src/domain/distribution.js';
import {earnings,validation,move} from '../src/domain/age-salary.js';
import {compatibility} from '../src/domain/trial-integrity.js';
import {SIMULATION_METHODOLOGY} from '../src/simulation-methodology.js';
const options={year:2050,origin:3,path:'sample',shift:2,start:30,length:3,hours:50,discount:2,goal:1200,
  calibration:'epa',prior:'career',assets:'annual',mobility:25,partial:10,breaks:2,seed:433};
const close=(a,b)=>assert.ok(Math.abs(a-b)<Math.max(.005,Math.abs(b)*1e-9),a+' ≠ '+b);
test('Jornada y tope por centil antes de agrupar',()=>{
 const b={ceiling:60000,floorReal:30000};
 const points=[[80000,1]];
 close(earnings(points,.5,b).excess,10000);
 close(earnings(points,.5,{...b,scaleFloor:true}).excess,25000);
 close(earnings(points,.5,{...b,fullTime:true}).excess,15000);
 close(earnings([[20000,.5],[40000,.5]],1,b).excess,5000);
 close(earnings(points,0,b).excess,0);
});
test('Contraste reservado y movilidad reproducible',()=>{
 close(validation[1][3],1372.8/2385.6*2497.2);
 assert.ok(validation.slice(1).every(v=>v[4]!==0));
 const trial=()=>{const s=Array.from({length:10},()=>({}));
 return Array.from({length:30},(_,j)=>move(s,1990,30+j,options));};
 const result=trial();assert.deepEqual(result,trial());
 assert.ok(result.every(v=>new Set(v.map(x=>x.rank)).size===10));
 assert.ok(result.some(v=>v.some(x=>x.h===0)));
 assert.equal(compatibility({version:'actuarial-4.2.32',format:4},SIMULATION_METHODOLOGY),'recalculate');
});
test('Márgenes, saldos anuales, derechos, ahorro y referencia anterior',()=>{
 const run=simulate({...salaryTrial(DEFAULT_CONFIG),fundedExtraContribution:.01},{distribution:true});
 const ledger=allocate(run,options);
 for(const [j,{rows}] of ledger.years.entries()){
   const t=run.years[j+1],m=summarize(rows);
   close(m.pension,t.averagePensionAnnual/12);
   close(m.own*1e6,Object.values(t.generations).reduce((s,g)=>s+(g.individual||0),0));
   close(m.rights*1e6,Object.values(t.generations).reduce((s,g)=>s+(g.publicRights||0),0));
   const fit=ledger.fit.slice(j*5,j*5+5);
   for(const v of fit){close(v[5],0);close(v.slice(6).reduce((a,b)=>a+b),100);}
   for(let i=0;i<10;i++)close(fit.reduce((s,v)=>s+v[2]*v[6+i],0)/t.workers,t.distributionBands.deciles[i].people*100);
   const previous=new Map(ledger.years[j-1]?.rows.map(v=>[v.birth*10+v.origin,v]));
   for(const v of rows){
     assert.ok(Object.values(v).every(Number.isFinite));
     const p=previous.get(v.birth*10+v.origin);
     close(v.opening,p?p.own+p.pool:0);
     close(v.dues,v.publicFlow+v.route+v.credits);
   }
 }
 const end=ledger.years.at(-1).rows;
 const uniform=allocate(run,{...options,prior:'equal',assets:'sum'}).years.at(-1).rows;
 assert.ok(end.some((v,i)=>Math.abs(v.legacySum-uniform[i].legacySum)>1));
 assert.ok(end.some((v,i)=>Math.abs(v.own-uniform[i].own)>1));
 const old={...options,year:2027,path:'part',calibration:undefined};
 assert.deepEqual(allocate(run,old),allocate(run,{...old,calibration:'legacy'}));
});
