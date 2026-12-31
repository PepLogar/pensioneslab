import test from 'node:test';
import assert from 'node:assert/strict';
import {search,annualSources,savingsLedger} from '../src/domain/experiments.js';
import {saveFile} from '../src/shared/save-file.js';

const o={axis:'realReturn',target:'pension',year:2050,mesh:5,depth:4,budget:45,probe:'yes',left:0,right:4,tolerance:.001,limitDebt:'yes',debtLimit:150};
function trial(settings,make){
 const r={};
 r.Umbrales=search({...o,...settings},[{},{}],(c,i)=>({years:[{year:2050,averagePensionAnnual:12000,...make(c.realReturn*100,i)}]}),r);
 return r;
}
test('Explorar el margen de un solo límite sin inventar una solución',()=>{
 for(const mesh of [5,9,17]){
  const r=trial({mesh},x=>({debtGDP:149.84+(x-2.5)**2}));
  const [,low,high,n]=r.Zonas[1];
  assert.ok(low>=2.1&&low<=2.5&&high>=2.5&&high<=2.9&&n>=3);
  assert.ok(r.Malla[1][0]<=45);
 }
 assert.equal(trial({},x=>({debtGDP:151+(x-2.5)**2})).Zonas[1][3],0);
 assert.equal(trial({probe:'no'},x=>({debtGDP:149.84+(x-2.5)**2})).Zonas[1][3],0);
});
test('Separar filtros desconocidos de condiciones incumplidas y contar los solapamientos',()=>{
 const r=trial({limitCost:'yes',costLimit:20},()=>({debtGDP:100,interest:1,totalPublicRevenue:0}));
 assert.equal(r.Umbrales[1][11],'Coincidencia sin verificar');
 assert.equal(r.Zonas[1][4],r.Umbrales[1][11]);
 assert.equal(r.Diagnostico[1][4],5);
 const both=trial({limitCost:'yes',costLimit:20},()=>({debtGDP:200,interest:21,totalPublicRevenue:100}));
 assert.equal(both.Zonas[1][4],'Coincidencia fuera de condiciones');
 assert.deepEqual(both.Diagnostico[1].slice(9,11),[5,5]);
});
test('Caja ordinaria derivada, pérdidas reales y datos ausentes',()=>{
 const t={year:2031,generations:{a:{individual:50,collective:50,extraIndividual:15}},extraActiveAssets:25,extraRetiredAssets:15,activeFundedAssets:60,retiredFundedAssets:40,
  fundedExtraContributions:10,extraInvestmentReturn:-5,extraBenefits:3,extraBequests:1,extraLoss:1,extraFundedAssets:40,
  fundedAssetsStart:100,fundedContributions:10,fundedInvestmentReturn:-8,fundedBenefits:8,fundedBequests:2,fundedRestructuringLoss:2,fundedAssets:100};
 const result=annualSources(t,40,'test');
 assert.deepEqual(result.sources.map(v=>v.at(-1)),[0,0,0]);
 assert.throws(()=>savingsLedger({...t,extraBenefits:null},37,'test'),/sin dato/);
 assert.throws(()=>savingsLedger({...t,extraBenefits:-2},35,'test'),/signo/);
 assert.throws(()=>annualSources({...t,fundedBenefits:2,fundedAssets:106},40,'test'),/ordinaria/);
});
test('Selector denegado y fichero bloqueado no confirman guardado',async()=>{
 const file={ext:'.json',mime:'application/json',name:'test.json',make:()=>new Blob(['{}'])};
 try{
  globalThis.window={showSaveFilePicker:async()=>{throw new DOMException('Denied','NotAllowedError')}};
  await assert.rejects(saveFile(file),/Permiso denegado/);
  window.showSaveFilePicker=async()=>({createWritable:async()=>{throw new DOMException('Locked','NoModificationAllowedError')}});
  await assert.rejects(saveFile(file),/bloqueado/);
 }finally{delete globalThis.window;}
});
