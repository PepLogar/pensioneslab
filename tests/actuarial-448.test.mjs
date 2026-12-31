import test from 'node:test';
import assert from 'node:assert/strict';
import {checkYear,checkSearch,search} from '../src/domain/experiments.js';
import {pack,unpack} from '../src/domain/progress.js';

const settings={axis:'realReturn',target:'pension',year:2050,mesh:5,depth:4,budget:45,probe:'yes',left:0,right:4,tolerance:.001,limitDebt:'yes',debtLimit:150};
function trial(opts,debt,groups){
 const r={};
 search({...settings,...opts},[{},{}],(c,i)=>{
  const x=c.realReturn*100;
  return {years:[{year:2050,averagePensionAnnual:12000,debtGDP:debt(x)}],groups:groups?.(x,i)};
 },r);
 return r;
}
test('Exploración de ambos extremos, exclusión interior y presupuesto',()=>{
 for(const center of [.25,3.75]){
  const debt=x=>149.98+(x-center)**2;
  for(const mesh of [5,9,17]){
   const r=trial({mesh},debt);
   assert.ok(r.Zonas[1][1]<=center&&r.Zonas[1][2]>=center);
   assert.ok(r.Malla[1][0]<=45);
  }
  assert.equal(trial({probe:'no'},debt).Zonas[1][3],0);
  assert.equal(trial({budget:6},debt).Malla[1][0],6);
 }
 const r=trial({},x=>150.16-(x-2.5)**2);
 assert.equal(r.Zonas.length,3);
 assert.ok(r.Zonas[1][2]<=2.1&&r.Zonas[2][1]>=2.9);
});
test('Cobertura parcial y cruce de otro decil independientes',()=>{
 const r=trial({target:'lifeMean',birth:1980,band:3,jointBands:'yes',depth:0,probe:'no',fullOnly:'yes'},()=>90,
  (x,i)=>({'1980/3':[1000+i*10,1,1,50,1],'1980/4':[1000+i*(x-1.5),1,1,0,0]}));
 const row=(sheet,d)=>r[sheet].find(a=>a[0]==='1980/'+d);
 assert.equal(row('Diagnostico',3)[5],5);
 assert.equal(row('Diagnostico',3).at(-1),'');
 assert.equal(row('Diagnostico',4).at(-1),'1.5');
 assert.match(row('Zonas',3)[4],/Sin coincidencias/);
 assert.equal(row('Zonas',4)[4],'Cambio de signo pendiente de resolver');
});
test('Intervalo y presupuesto se comprueban antes de calcular',()=>{
 for(const opt of [{left:3,right:1},{left:0,right:0},{axis:'realWageGrowth',right:5},{budget:5,mesh:9}]){
  assert.throws(()=>checkSearch({...settings,...opt}),/intervalo|presupuesto/);
 }
});
const year=i=>({year:2026+i,individual:60,collective:40,averagePensionAnnual:1,fundedAssets:100,debtGDP:1,interest:1,debt:1,totalPublicRevenue:1,
 fundedInvestmentReturn:-1,fundedAssetsStart:100,fundedContributions:1,fundedExtraContributions:0,lafferOutput:0,crisisHours:0,combinedHours:0,
 publicPensionContributions:1,publicBenefits:1,fundedBenefits:0,primaryBalance:-1,workers:1,structuralPensionGap:-1,publicRetirementBenefits:1,otherPensionBenefits:0,
 fundedBequests:0,fundedRestructuringLoss:0,extraFundedAssetsStart:20,extraFundedAssets:20,extraInvestmentReturn:0,extraBenefits:0,extraBequests:0,extraLoss:0});
test('Las aperturas deben enlazar aunque los ejercicios cuadren por separado',()=>{
 assert.deepEqual(checkYear(year(1),year(0),'test').links.map(v=>v[1]),[0,0,0]);
 for(const patch of [{fundedAssets:120,fundedAssetsStart:120},{extraFundedAssets:15,extraFundedAssetsStart:15}]){
  assert.throws(()=>checkYear({...year(1),...patch},year(0),'test'),/Apertura/);
 }
 assert.throws(()=>checkYear(year(2),year(0),'test'),/consecutivos/);
});
test('El progreso conserva el ensayo válido y descarta signos, saltos y flujos ausentes',async()=>{
 const c={system:'mixed',realReturn:0},q={format:17,method:'actuarial-4.2.48',settings,configs:[c,c],source:'a'};
 const entries=[{},{fundedBenefits:-1},{fundedAssetsStart:120,fundedAssets:120,individual:80},{extraLoss:null}].map((patch,j)=>{
  const years=Array.from({length:45},(_,i)=>year(i));Object.assign(years[3],patch);
  return [JSON.stringify([{...c,realReturn:j/100},null,2050,null,'Umbral']),{years}];
 });
 const data=await unpack(await pack(q,entries),q.method,'a',true);
 assert.deepEqual(data.entries,[entries[0]]);
 assert.equal(data.errors.length,3);
});
