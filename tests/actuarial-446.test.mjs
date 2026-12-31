import test from 'node:test';
import assert from 'node:assert/strict';
import {fundLedger,savingsLedger,search} from '../src/domain/experiments.js';
import {composition} from '../src/domain/generations.js';

const options={axis:'realReturn',target:'pension',left:0,right:4,depth:4,budget:45,probe:'no',tolerance:.001,year:2050,limitDebt:'yes',debtLimit:150,limitCost:'yes',costLimit:20};
test('Dos restricciones distintas ocultan una zona entre extremos rechazados',()=>{
 for(const mesh of [5,9,17]){
  const r={};
  search({...options,mesh},[{},{}],c=>{
   const x=c.realReturn*100;
   return {years:[{year:2050,debtGDP:150+x-2.7,totalPublicRevenue:100,interest:20+2.3-x,averagePensionAnnual:12000}]};
  },r);
  const [,low,high,n]=r.Zonas[1];
  assert.ok(low>=2.3&&low<=2.5&&high>=2.5&&high<=2.7&&n>=3);
  assert.ok(r.Malla[1][0]<=45);
 }
});
test('VAN visible antes de jubilarse sin declarar equilibrio',()=>{
 for(const [monthly,remaining,prior,full,match] of [[null,95,1,'no',false],[300,50,1,'yes',false],[300,.5,0,'yes',true]]){
  const r={};
  search({...options,mesh:5,target:'lifePV',band:3,birth:1990,fullOnly:full},[{},{}],()=>({
    years:[{year:2050,debtGDP:90,totalPublicRevenue:100,interest:5}],groups:{'1990/3':[monthly,null,-100,remaining,prior]}
  }),r);
  assert.equal(r.VanObservado[1][2],-100);
  assert.equal(r.Zonas[1][3]>0,match);
 }
});
test('El extra debe caber en cada reserva y conciliar sus movimientos',()=>{
 const t={year:2040,activeFundedAssets:60,retiredFundedAssets:40,fundedAssets:100,extraFundedAssets:50,extraActiveAssets:30,extraRetiredAssets:20,
  generations:{a:{individual:50,collective:50,capital:8,extraAssets:50,extraIndividual:25}},
  fundedExtraContributions:12,extraInvestmentReturn:3,extraBenefits:2,extraBequests:2,extraLoss:1};
 fundLedger(t);
 const result=savingsLedger(t,40,'mixto');
 assert.equal(result.flows.at(-1),0);
 for(const [, ,a,b,c] of result.stocksBySource)assert.ok(Math.abs(a+b-c)<1e-12);
 assert.throws(()=>fundLedger({...t,extraFundedAssets:80,extraActiveAssets:70,extraRetiredAssets:10}),/extra activo/);
 assert.throws(()=>fundLedger({...t,extraActiveAssets:9,extraRetiredAssets:41}),/extra jubilado/);
 assert.throws(()=>fundLedger({...t,generations:{a:{...t.generations.a,extraIndividual:60}}}),/extra individual/);
 assert.throws(()=>savingsLedger(t,39,'mixto'),/conciliar/);
});
test('El ajuste global conserva cada año y permite variar los componentes',()=>{
 const years=[2045,2050].map(year=>({year,rows:Array.from({length:10},(_,i)=>({birth:1960,origin:i+1,people:12,retired:10,legacySum:0,ndcSum:0,paygSum:1e6*(10-i),privateSum:2e6*i,extraRentSum:0}))}));
 for(const survival of [-20,0,20]){
  const parts=[],d=composition(years,{birth:1960,survival},parts);
  assert.ok(Math.abs(d[3][1]-d[0][1])<1e-8);
  for(const {year} of years){
   const rows=parts.filter(v=>v[0]===year);
   assert.ok(Math.abs(rows.reduce((a,v)=>a+v[7],0))<1e-8);
   assert.equal(rows.some(v=>Math.abs(v[7])>.001),survival!==0);
  }
 }
});