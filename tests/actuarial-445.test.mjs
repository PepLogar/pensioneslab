import test from 'node:test';
import assert from 'node:assert/strict';
import {fundLedger} from '../src/domain/experiments.js';
import {composition} from '../src/domain/generations.js';
import {profileFlows} from '../src/domain/disposable.js';
import {screeningSteps} from '../src/domain/audits.js';
import {pack,unpack} from '../src/domain/progress.js';
import {DEFAULT_CONFIG,validateConfig} from '../src/shared/default-config.js';
import {saveFile} from '../src/shared/save-file.js';

test('Saldos conciliados pero imposibles y altas incoherentes',()=>{
 const t={year:2030,activeFundedAssets:60,retiredFundedAssets:40,fundedAssets:100,extraFundedAssets:10,
  generations:{a:{individual:50,collective:50,capital:8}},newRetirementAwards:2,newAwardFundedCapitalPerRetiree:4};
 assert.equal(fundLedger(t)[7],0);
 for(const patch of [{activeFundedAssets:110,retiredFundedAssets:-10},{extraFundedAssets:130},{newRetirementAwards:3},{extraFundedAssets:null}])
  assert.throws(()=>fundLedger({...t,...patch},'mixto'),/mixto · 2030/);
});
test('Perfil separa ausencia de jubilados, dato desconocido y filtro',()=>{
 const o={year:2028,birth:1960,access:'engine',discount:0};
 const rows=[{year:2027,regular:100,additional:20,noRetirees:true},{year:2028,regular:0,additional:0,public:5,private:5}];
 assert.equal(profileFlows(rows,o,{}).result.first,2028);
 rows[1].public=null;
 assert.equal(profileFlows(rows,o,{}).result,null);
 assert.equal(profileFlows(rows,{...o,access:'age'},{first:69}).result.first,null);
 assert.equal(profileFlows(rows,o,{state:'Cobertura insuficiente'}).result,null);
});
test('Presupuesto anual por origen con perturbación de ambos signos',()=>{
 const rows=Array.from({length:10},(_,i)=>({birth:1960,origin:i+1,people:12,retired:10,legacySum:10,ndcSum:20,paygSum:1e6*i,privateSum:1e5*i,extraRentSum:0}));
 for(const survival of [-20,0,20]){
  const out=[],stats=composition([{year:2050,rows}],{birth:1960,survival},out);
  assert.equal(out.length,5);
  for(const v of out)assert.ok(Math.abs(v[2]-v[5])<1e-8);
  assert.equal(Math.sign(stats[1][2]),Math.sign(survival));
 }
});
test('Solo se reutilizan pasos del recorrido con magnitudes completas',async()=>{
 const c=validateConfig({...DEFAULT_CONFIG,realWageGrowth:0,realReturn:0});
 const q={format:14,method:'actuarial-4.2.45',settings:{screening:'yes',year:2050},configs:[c,c],source:'a'};
 const steps=[...screeningSteps(c,validateConfig)];
 const years=Array.from({length:45},(_,i)=>({year:2026+i,individual:0,collective:0,averagePensionAnnual:1,fundedAssets:0,debtGDP:1,interest:1,debt:1,totalPublicRevenue:1,
 fundedInvestmentReturn:0,fundedAssetsStart:0,fundedContributions:0,fundedExtraContributions:0,lafferOutput:0,crisisHours:0,combinedHours:0,publicPensionContributions:1,publicBenefits:1,fundedBenefits:0,primaryBalance:0,workers:1,structuralPensionGap:0,publicRetirementBenefits:1,otherPensionBenefits:0}));
 const entry=({cfg,k},series=years)=>[JSON.stringify([cfg,null,2050,null,k]),{years:series}];
 const f=await pack(q,[entry(steps[1]),entry({...steps[1],cfg:{...steps[1].cfg,realWageGrowth:.01}}),entry(steps[0],years.map(t=>({...t,workers:null})))]);
 const r=await unpack(f,q.method,'a',true);
 assert.equal(r.entries.length,1);assert.equal(r.errors.length,2);
});
test('Selector antes del libro y cancelación sin construirlo',async()=>{
 const order=[];
 try{
  globalThis.window={showSaveFilePicker:async()=>{order.push('selector');throw new DOMException('Cancel','AbortError')}};
  const file={ext:'.xlsx',mime:'application/octet-stream',name:'prueba.xlsx',make:()=>order.push('libro')};
  assert.match(await saveFile(file),/cancelado/);assert.deepEqual(order,['selector']);
  window.showSaveFilePicker=async()=>({name:file.name,createWritable:async()=>({write:()=>order.push('escribir'),close:()=>order.push('cerrar')})});
  assert.match(await saveFile(file),/Guardado/);assert.deepEqual(order,['selector','libro','escribir','cerrar']);
 }finally{delete globalThis.window}
});
