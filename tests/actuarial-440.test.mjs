import test from 'node:test';
import assert from 'node:assert/strict';
import {irr,reconcile,collectLife} from '../src/domain/generations.js';
import {search} from '../src/domain/experiments.js';

test('La conciliación detecta diferencias y no añade dos veces otras prestaciones',()=>{
 const y=[{year:2030,rows:[{publicSum:60,privateSum:20,extraRentSum:8,unclaimed:2}]}];
 const t={year:2030,publicBenefits:70,publicRetirementBenefits:60,otherPensionBenefits:10,fundedBenefits:30,totalBenefits:100};
 assert.equal(reconcile(y,{years:[t]}).at(-1).at(-1),0);
 assert.throws(()=>reconcile(y,{years:[{...t,totalBenefits:110}]}),/2030/);
});
test('Media ponderada, desvío incluido, cobros fuera de media y carrera truncada',()=>{
 const rows=[1,3].map((n,i)=>({year:2027+i,rows:[{birth:1960,origin:1,people:n,retired:n,dues:100,route:50,saving:10,legacySum:1200,paygSum:0,ndcSum:0,privateSum:0,extraRentSum:0,unclaimed:10}]}));
 const g=collectLife(rows,{discount:0});
 assert.equal(g[1960].monthly,50);
 assert.equal(g['1960/1'].pv,2200/1e6);
 assert.equal(g[1960].rate,null);
 assert.ok(Math.abs(irr([-100,110])-10)<1e-8);
 assert.equal(irr([-10,20,-10,5]),null);
});
test('El decil y la generación comparten la malla sin imponer un cruce',()=>{
 const reports={};let calls=0;
 search({axis:'realReturn',target:'lifeMean',left:0,right:4,mesh:3,depth:0,tolerance:.001,year:2050,birth:1980,band:3},[{},{}],(c,i)=>{
  calls++;
  return {years:[{year:2050}],groups:{1980:[i,0,0],'1980/3':[i?2:c.realReturn*100,0,0]}};
 },reports);
 assert.equal(calls,6);
 assert.equal(reports.CrucesVitales[1][5],'');
 assert.equal(reports.CrucesVitales[2][5],'2');
});