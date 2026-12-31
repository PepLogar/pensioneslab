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
import {saveFile} from '../src/shared/save-file.js';
import {pack,unpack} from '../src/domain/progress.js';

test('1985 D8 · termina el empleo individual sin recortar el colectivo ni consumir su reserva',()=>{
 const o={...defaults,...view35,life:'on',series:'annual',year:2070,origin:3,inspectOrigin:8,path:'stable',
  shift:2,start:30,length:3,hours:50,discount:0,goal:1200,calibration:'epa',prior:'career',assets:'annual',
  mobility:25,partial:10,breaks:2,seed:433,scope35:'read',taxModel:'rates',liquid:0,keep:0};
 const d=allocate(simulate(salaryTrial(DEFAULT_CONFIG),{distribution:true}),o);
 const path=d.careers[0][7],before=structuredClone(path),end=screen(path,o).careerEnd.year;
 assert.equal(end,2050);
 assert.ok(path.some(v=>v.year>end&&v.regular>0));
 assert.ok(profileFlows(path,o).flows.filter(v=>v.year>end).every(v=>!v.dues&&!v.saving));
 const t=lifeSheets([d,d],{...o,access:'age',claim:67});
 assert.ok(t.Puente.slice(1).filter(v=>v[1]>end).every(v=>v[2]===0));
 const val=name=>t.HitosPerfil.find(v=>v[0].startsWith(name))[1];
 assert.ok(val('Primer cobro público')>=o.birth+67);
 assert.equal(val('Primer cobro privado'),val('Primer cobro positivo'));
 assert.ok(val('Jubilación sobre empleo')>0&&val('Jubilación sobre empleo')<100);
 assert.equal(val('Años de empleo y cobro'),t.Relevo[1][8]);
 assert.equal(val('Primer cobro positivo'),t.Relevo[1][1]);
 assert.ok(Math.abs(val('Capital individual agregado del')+val('Reserva común')-val('Patrimonio total'))<1e-8);
 assert.deepEqual(path,before);
});

test('El filtro afecta a la pública y se cuentan solo años con cobro y empleo',()=>{
 const path=[0,5,0,20].map((p,i)=>({year:2027+i,h:1,base:100,private:p,public:10,pension:p+10}));
 const s=screen(path,{birth:1963,entry:22,leave:67,year:2030,access:'age',claim:67});
 assert.deepEqual([s.observed,s.effective,s.effectiveOverlap,s.lastWork.year],[2027,2028,2,2027]);
});

const row={birth:2006,origin:3,people:100,workers:10,retired:0,dues:100,saving:0,legacySum:0,paygSum:0,ndcSum:0,privateSum:0,extraRentSum:0,unclaimed:0,own:0,pool:0};
const years=Array.from({length:73},(_,i)=>({year:2028+i,rows:[{...row,dues:i?0:100,workers:i?0:10,
 people:i===72?1:100,retired:i===72?1:0,paygSum:i===72?200:0,unclaimed:i===2?3:0}]}));
const options={birth:2006,year:2100,scope35:'single',origin:3,life:'on',firstDue:22,discount:0,band:3};
test('La primera cuota modifica solo el origen intervenido',()=>{
 const g=collectLife(years,options),a=g['2006/3'];
 assert.ok(g[2006].prior);
 assert.deepEqual([a.possiblePrior,a.prior,a.complete],[0,false,true]);
 assert.ok(Number.isFinite(a.rate));
 assert.equal(checkGroups(collectLife(years,options,false),options)['2006/3'][4],0);
});
test('VAN · se rechazan alteraciones coordinadas incluso cuando el neto cuadra',()=>{
 for(const discount of [-5,0,10]){
  const o={...options,discount},groups=checkGroups(collectLife(years,o,false),o);
  for(const k of [12,13,14]){
   const g=structuredClone(groups),d=g['2006/3'];
   d[k]+=120;d[2]+=k===14?-120:120;
   assert.throws(()=>checkGroups(g,o),/VAN/);
  }
 }
});

test('Precisión · ausencia, frontera y presupuesto máximo',()=>{
 const o={axis:'realReturn',target:'lifeMean',band:3,birth:1980,year:2050,mesh:5,depth:0,budget:90,probe:'yes',left:0,right:4,tolerance:.001};
 const run=(fn,settings=o)=>{
  const r={};
  search(settings,[{},{}],(c,i)=>({years:[{year:2050,averagePensionAnnual:12000}],groups:{'1980/3':fn(c.realReturn*100,i)}}),r);
  return r.Precision[1][6];
 };
 assert.match(run(()=>[null,null,0,50,1]),/Sin percepción/);
 assert.match(run(x=>x<1?[null,null,0,50,1]:[2000,1,0,50,1]),/cobertura/);
 assert.match(run((x,i)=>[1000+i*(x-1.3),1,0,50,1],{...o,refineBase:Array.from({length:90},(_,j)=>j<5?j:(j-4)/100),depth:10}),/máximo/);
});

test('Solo el cierre exitoso confirma el archivo. Progreso manual y automático distinguibles',async()=>{
 const q={method:'actuarial-4.2.52',format:21,source:{},settings:options};
 for(const auto of [true,false]){
  const data=await unpack(await pack(q,[],auto),q.method,{});
  assert.equal(!!data.automatic,auto);
 }
 let saved=0;
 const opt={name:'ejemplo.json',ext:'.json',mime:'application/json',make:()=>new Blob(['{}']),onSaved:()=>saved++};
 const old=globalThis.window;
 try{
  globalThis.window={showSaveFilePicker:async()=>{throw new DOMException('','AbortError');}};
  assert.match(await saveFile(opt),/cancelado/);
  const writer={write:async()=>{},close:async()=>{throw Error('fallo');}};
  window.showSaveFilePicker=async()=>({name:opt.name,createWritable:async()=>writer});
  await assert.rejects(saveFile(opt),/cerrar/);
  assert.equal(saved,0);
  writer.close=async()=>{};
  await saveFile(opt);assert.equal(saved,1);
 }finally{if(old===undefined)delete globalThis.window;else globalThis.window=old;}
});
