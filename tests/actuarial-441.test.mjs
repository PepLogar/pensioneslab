import test from 'node:test';
import assert from 'node:assert/strict';
import {collectLife,lifeReports} from '../src/domain/generations.js';
import {search} from '../src/domain/experiments.js';
import {pack,unpack} from '../src/domain/progress.js';

const o={axis:'realReturn',year:2050,birth:2000,band:3,target:'lifePaid',mesh:3,depth:1,left:0,right:4,tolerance:.001,discount:0};
const run=groups=>({years:[{year:2050}],groups});
test('Cero sin jubilación, inicio desigual e intervalo sin información',()=>{
 for(const target of ['lifeMean','lifePaid','lifePV']){
  const rows=search({...o,target},[{},{}],(c,i)=>run({'2000/3':[c.realReturn&&i?1:null,0,0,100,1]}));
  assert.equal(rows[1][6],'Sin jubilación observada');
  assert.equal(rows[2][6],'Inicio de percepción diferente');
  assert.ok(rows.some(r=>r[6]==='Intervalo sin información'));
  assert.ok(!rows.some(r=>r[6]==='Dentro de tolerancia'));
 }
});
test('Refina un segundo decil con los mismos casos y respeta el presupuesto',()=>{
 let calls=0;const reports={};
 const rows=search({...o,jointBands:'yes',budget:4,fullOnly:'yes'},[{},{}],(c,i)=>{
  calls++;return run({'2000/3':[1,i,0,100,1],'2000/4':[1,i?1:c.realReturn*100,0,10,1]});
 },reports);
 assert.equal(calls,8);
 assert.equal(reports.CrucesVitales.find(r=>r[0]==='2000/4')[5],'1');
 assert.equal(rows[1].at(-1),'No cumple');
});
test('El saldo individual excluye el común y se concilian los cinco componentes',()=>{
 const record=n=>({perimeter:[],lifetime:collectLife([{year:2050,rows:[{birth:2000,origin:3,people:10,workers:5,retired:2,dues:100,route:20,saving:10,legacySum:10,paygSum:20,ndcSum:30,privateSum:n,extraRentSum:40,unclaimed:0,own:100,pool:500,low:0,inherit:0,credits:0}]}],o)});
 const a=record(24),b=record(0);
 assert.equal(a.lifetime[2000].unit[6],11.4);
 const t=lifeReports([a,b],o);
 assert.ok(Math.abs(t.Componentes[1][7]-1)<1e-8);
 assert.ok(Math.abs(t.Componentes[1][8])<1e-8);
});
test('Progreso anterior recuperable con su versión y sin reutilización directa',async()=>{
 const q={method:'actuarial-4.2.40',format:9,source:'EPA',settings:o};
 const file=await pack(q,[]);
 assert.deepEqual((await unpack(file,q.method,q.source)).query,q);
 await assert.rejects(unpack(file,'actuarial-4.2.41',q.source));
});