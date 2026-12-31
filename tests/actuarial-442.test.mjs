import test from 'node:test';
import assert from 'node:assert/strict';
import {search} from '../src/domain/experiments.js';
import {collectLife,survival} from '../src/domain/generations.js';
test('Coincidencia matemática excluida por deuda y cobertura, por grupo',()=>{
 const reports={};
 const rows=search({axis:'realReturn',year:2050,band:3,birth:1980,target:'lifeMean',mesh:3,depth:0,left:0,right:4,tolerance:.001,fullOnly:'yes',limitDebt:'yes',debtLimit:150},[{},{}],c=>({years:[{year:2050,debtGDP:c.realReturn?100:200}],groups:{'1980/3':[1000,1,1,50,1],'1980/4':[1000,1,1,0,0]}}),reports);
 assert.equal(rows[1].at(-1),'No cumple');
 const [,a,b]=reports.CrucesVitales;
 assert.equal(a.at(-1),'Coincidencia fuera de condiciones');
 assert.match(a.at(-2),/Deuda, Cobertura/);
 assert.equal(b.at(-3),'2 · 4');
});
const row={birth:1960,origin:1,people:100,retired:0,workers:10,legacySum:0,paygSum:0,ndcSum:0,privateSum:0,extraRentSum:0,dues:100,saving:0,own:0,pool:500,unclaimed:0};
test('Flujos parciales y valor residual sin añadir reserva colectiva',()=>{
 const path=[{year:2027,rows:[row]},{year:2028,rows:[{...row,retired:5,dues:0,own:10,legacySum:110}]}];
 const g=collectLife(path,{birth:1960,discount:10})['1960/1'];
 assert.equal(g.rate,null);
 for(const [a,b] of [[g.recovery,110],[g.realRecovery,100],[g.observedRate,10],[g.residualRate,20]])assert.ok(Math.abs(a-b)<1e-6);
});
test('Ponderación de supervivencia conserva totales y permite invertir el contraste',()=>{
 const data=[{year:2050,rows:Array.from({length:10},(_,i)=>({...row,origin:i+1,retired:40,privateSum:100*i}))}];
 const original=structuredClone(data);
 for(const survivalFactor of [-50,0,50]){
  const t=survival(data,{birth:1960,survival:survivalFactor});
  for(const [a,b] of [[1,2],[3,4],[5,6]])assert.ok(Math.abs(t.reduce((s,r)=>s+r[a]-r[b],0))<1e-7);
  assert.equal(Math.sign(t[9][4]-t[0][4]),Math.sign(survivalFactor));
 }
 assert.deepEqual(data,original);
});