import test from 'node:test';
import assert from 'node:assert/strict';
import {collectLife,profile} from '../src/domain/generations.js';
import {screen,view35} from '../src/domain/disposable.js';
import {checkGroups,search} from '../src/domain/experiments.js';
import {pack,unpack} from '../src/domain/progress.js';

const row={birth:1980,origin:1,people:100,workers:0,retired:10,dues:0,saving:0,legacySum:0,paygSum:0,ndcSum:0,privateSum:0,extraRentSum:0,unclaimed:0,own:0,pool:0};
const opt={birth:1980,discount:2,jointBands:'yes',inspectOrigin:1};
const years=other=>[{year:2045,rows:[{...row,retired:0,workers:10,dues:1000}]},{year:2046,rows:[{...row,unclaimed:other}]},{year:2047,rows:[{...row,paygSum:2000}]}];
test('Jubilación sin pensión y recuperación en el año del primer cobro o antes por otros ingresos',()=>{
 for(const amount of [0,1500]){
  const r={lifetime:collectLife(years(amount),opt)},g=r.lifetime['1980/1'];
  assert.equal(g.start,2046);assert.equal(g.firstPension,2047);
  assert.equal(g.firstOther,amount?2046:null);
  const rows=profile([r,r],opt).Ficha;
  assert.equal(rows.find(r=>r[0].startsWith('Años desde la primera'))[1],amount?null:0);
  assert.equal(rows.find(r=>r[0].startsWith('Recuperación anterior'))[1],amount?'Sí':'No');
 }
});
test('VAN y sus componentes por decil, también con descuentos negativos y VAN negativo',()=>{
 for(const discount of [-5,0,10]){
  const path=years(15).map(t=>({...t,rows:Array.from({length:10},(_,i)=>({...t.rows[0],origin:i+1,saving:900}))}));
  const groups=checkGroups(collectLife(path,{...opt,discount},false));
  assert.ok(groups[1980][2]<0);
  for(const k of [2,12,13,14]){
   const g=structuredClone(groups);g['1980/1'][k]+=991;
   assert.throws(()=>checkGroups(g),/VAN|decil/);
  }
  const g=structuredClone(groups);g['1980/1'][2]+=991;g['1980/1'][13]+=991;
  assert.throws(()=>checkGroups(g),/decil/);
 }
});
test('Perfil con empleo posterior al primer cobro y trayectoria reconstruida',()=>{
 const path=Array.from({length:64},(_,i)=>({year:2007+i,h:i<44?1:0,base:i<44?1000:0,pension:i>=33?100:0,wage:12000+i}));
 const s=screen(path,{...view35,year:2070,birth:1985,entry:22,leave:65});
 assert.deepEqual([s.beforePension.year,s.careerEnd.year,s.before,s.after,s.reconstructed,s.simulated,s.overlap],[2039,2050,33,11,20,24,11]);
});
test('Un grupo secundario puede dirigir dos rondas sobre los mismos niveles y repetirlas',async()=>{
 const o={axis:'realReturn',target:'lifeMean',band:3,birth:1980,year:2050,mesh:5,depth:2,budget:45,probe:'no',left:0,right:4,tolerance:.001};
 const trial=options=>{
  const r={};
  search(options,[{},{}],(c,i)=>({years:[{year:2050,averagePensionAnnual:12000}],groups:{'1980/3':[1000+i,1,1,50,1],'1981/3':[1000+i*(c.realReturn*100-1.3),1,1,50,1]}}),r);
  return r;
 };
 const before=trial(o);
 assert.match(before.CrucesVitales[2].at(-1),/Cruce pendiente/);
 assert.equal(before.Precision[2][4],1);
 const settings={...o,refineBase:[0,1,2,3,4],focusGroup:'1981/3'};
 const after=trial(settings);
 assert.deepEqual(after.Precision[2].slice(1,5),['Refinamiento activo',7,1,.25]);
 const query={method:'actuarial-4.2.51',format:20,source:{},settings};
 const saved=await unpack(await pack(query,[]),query.method,{});
 assert.deepEqual(trial(saved.query.settings),after);
 assert.throws(()=>trial({...settings,focusGroup:'1960/1'}),/Grupo/);
});
