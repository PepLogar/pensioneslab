import test from 'node:test';
import assert from 'node:assert/strict';
import {search,stocks} from '../src/domain/experiments.js';
import {payback,survival} from '../src/domain/generations.js';
const o={axis:'realReturn',target:'lifeMean',left:0,right:4,mesh:5,depth:3,budget:45,probe:'yes',jointBands:'yes',tolerance:.001,year:2050,birth:1960};
test('Mínimo tangente entre extremos iguales con D3 o D4 activo',()=>{
 for(const band of [3,4]){
  const reports={};
  search({...o,band},[{},{}],(c,i)=>({years:[{year:2050}],groups:{'1960/3':[1000+i,0,0,50,1],'1960/4':[1000+i*(100*c.realReturn-1.5)**2,0,0,50,1]}}),reports);
  assert.equal(reports.CrucesVitales[2][5],'1.5');
 }
});
const row={birth:1960,people:100,retired:100,legacySum:0,privateSum:0,ndcSum:0,extraRentSum:0,unclaimed:0,saving:0};
test('Separación del coste de supervivencia y la normalización',()=>{
 const data=[{year:2050,rows:Array.from({length:10},(_,i)=>({...row,origin:i+1,paygSum:1200000*(i+1)}))}];
 for(const [survivalMode,total,first] of [['fixed',70.4,1000],['budget',66,937.5]]){
  const t=survival(data,{...o,survival:20,survivalMode});
  assert.ok(Math.abs(t.reduce((s,v)=>s+v[6],0)-total)<1e-8);
  assert.ok(Math.abs(t[0][8]-first)<1e-8);
 }
});
test('Recuperación seguida de recaída y recuperación mantenida',()=>{
 const p=[-100,110,-40,40].map((x,i)=>({...row,year:2027+i,paygSum:Math.max(x,0),dues:Math.max(-x,0)}));
 assert.equal(payback(p.slice(0,1)).phase,'En acumulación sin cobros');
 const a=payback(p,10);
 assert.deepEqual([a.first,a.sustained,a.relapses,a.discounted,a.maintained],[2028,2030,1,2028,null]);
});
test('Los créditos anuales no sustituyen a los saldos de cierre',()=>{
 assert.deepEqual(stocks({fundedAssets:100,fundedPooledBalances:3,generations:{a:{individual:40,collective:60}}}),[40,60]);
});