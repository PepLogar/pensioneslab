import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate} from '../src/simulation.js';
import {DEFAULT_CONFIG} from '../src/shared/default-config.js';
import {salaryTrial} from '../src/domain/salary-trials.js';
import {allocate} from '../src/domain/distribution.js';
import {defaults} from '../src/domain/life-path.js';
import {screen,view35,profileFlows,lifeSheets} from '../src/domain/disposable.js';
import {collectLife} from '../src/domain/generations.js';
import {checkGroups,search} from '../src/domain/experiments.js';

import {copyStatus,pack,unpack} from '../src/domain/progress.js';


test('D8 · cinco salarios, hitos de exposición y perfil sin redistribución',()=>{
 const o={...defaults,...view35,life:'on',series:'annual',year:2070,origin:3,inspectOrigin:8,path:'stable',
  shift:2,start:30,length:3,hours:50,discount:0,goal:1200,calibration:'epa',prior:'career',assets:'annual',
  mobility:25,partial:10,breaks:2,seed:433,scope35:'read',taxModel:'rates',liquid:0,keep:0};

 const run=simulate(salaryTrial(DEFAULT_CONFIG),{distribution:true});
 const d=allocate(run,o),s=lifeSheets([d,d],{...o,access:'age',claim:67});
 const jobs=d.careers[0][7].filter(v=>v.h>0&&v.year<=2050);
 const bases=s.Referencias.slice(1,6);
 assert.deepEqual(bases.map(v=>v[4]),[1,1,5,1,jobs.length]);
 assert.deepEqual(bases.map(v=>v[3]),[2039,2050,2050,2050,2050]);
 for(const v of bases)assert.ok(Math.abs(v[7]*v[5]/100-d.careers[0][7].at(-1).pension)<1e-8);
 assert.equal(s.Relevo[2][12],null);
 assert.ok(s.Jubilacion[1][4]>0&&s.Jubilacion[1][4]<.005);
 for(const [i,n] of [10,25,50,75,90].entries()){
  const first=d.careers[0][7].find(v=>100*v.retired/(v.retired+v.workers)>=n);
  assert.equal(s.Jubilacion[i+3][2],first?.year??null);
 }
 const cfg={...o,scope35:'profile',leave:60,firstDue:25};
 const example=allocate(run,cfg);
 assert.deepEqual(example.years,d.years);
 assert.equal(screen(example.careers[0][7],cfg).careerEnd.year,2045);
 assert.equal(example.careers[0][7].find(v=>v.year===2046).regular,0);
 assert.throws(()=>allocate(run,{...cfg,scope35:'all'}),/Generaciones.*Edades.*Cuotas.*Solo perfiles/);
});
const row={birth:2006,origin:3,people:100,workers:10,retired:0,dues:100,saving:0,legacySum:0,paygSum:0,ndcSum:0,privateSum:0,extraRentSum:0,unclaimed:0,own:0,pool:0};
const years=Array.from({length:73},(_,i)=>({year:2028+i,rows:[{...row,dues:i?0:100,workers:i?0:10,
 people:i===72?1:100,retired:i===72?1:0,paygSum:i===72?200:0,unclaimed:i===2?3:0}]}));
const options={birth:2006,year:2100,scope35:'single',origin:3,life:'on',firstDue:22,discount:0,band:3};

test('El nacimiento consultado no cambia la TIR ni la cobertura de otro decil intervenido',()=>{
 const values=[1985,2006].map(birth=>{
  const o={...options,birth},g=collectLife(years,o);
  const a=g['2006/3'];
  assert.equal(g[2006].prior,true);
  assert.ok(Number.isFinite(a.rate));
  const compact=checkGroups(collectLife(years,o,false),o);
  return [a.rate,a.possiblePrior,a.prior,a.complete,compact['2006/3'][4]];
 });
 assert.deepEqual(values[0],values[1]);
 assert.equal(collectLife(years,{...options,birth:1985,scope35:'all'})[2006].prior,false);
 assert.equal(collectLife(years,{...options,scope35:'profile'})['2006/3'].prior,true);
});
test('Una frontera secundaria sin cambio de signo no genera cruces',()=>{
 const r={},o={axis:'realReturn',target:'lifeMean',band:3,birth:1980,year:2050,mesh:5,depth:0,budget:90,probe:'no',left:0,right:4,tolerance:.001};
 search(o,[{},{}],(c,i)=>({years:[{year:2050,averagePensionAnnual:12000}],groups:{'1980/3':[1000+i,1,0,50,1],'1981/3':c.realReturn<.02?[null,null,0,50,1]:[1000+i,1,0,50,1]}}),r);
 assert.equal(r.Precision[2][3],0);
 assert.match(r.Precision[2].at(-1),/cobertura/);
 assert.equal(r.Precision[2].at(-1),r.CrucesVitales[2].at(-1));
});
test('Una vista y evaluaciones de copias distintas no equivalen a una copia completa',async()=>{
 const copies={local:{plan:'P',view:'8',count:30},query:{plan:'P',view:'9',count:0},file:{plan:'P',view:'8',count:10}};
 assert.deepEqual(copyStatus('P','9',30,copies),{protected:false,viewSaved:true,pendingExport:20});
 assert.ok(copyStatus('P','8',30,copies).protected);
 assert.equal(copyStatus('Q','8',30,copies).pendingExport,30);
 delete copies.local;
 assert.equal(copyStatus('P','8',30,copies).protected,false);
 assert.ok(copyStatus('P','8',10,copies).protected);
 for(const [method,format] of [['actuarial-4.2.52',21],['actuarial-4.2.53',22]]){
  const q={method,format,source:{},settings:options};
  assert.deepEqual((await unpack(await pack(q,[]),method,{})).query,q);
 }
});
