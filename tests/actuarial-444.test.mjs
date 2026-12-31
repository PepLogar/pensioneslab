import test from 'node:test';
import assert from 'node:assert/strict';
import {search,fundLedger} from '../src/domain/experiments.js';
import {payback,composition} from '../src/domain/generations.js';
import {pack,unpack} from '../src/domain/progress.js';
const o={axis:'realReturn',target:'lifeMean',left:0,right:4,depth:3,budget:45,probe:'no',jointBands:'yes',tolerance:.001,year:2050,birth:1960,band:3,limitDebt:'yes',debtLimit:150};
test('Frontera fiscal y cruce de otro decil comparten la ronda',()=>{
 for(const mesh of [5,9]){
  const r={};
  search({...o,mesh},[{},{}],(c,i)=>{
   const x=c.realReturn*100;
   return {years:[{year:2050,debtGDP:150+x-2.5}],groups:{'1960/3':[1000+i*(x-.3333),0,0,50,1],'1960/4':[1000+i*Math.max(0,2.5-x),0,0,50,1]}};
  },r);
  assert.equal(r.CrucesVitales[2].at(-3),'2.5');
 }
});
const row={birth:1960,people:100,retired:100,legacySum:0,privateSum:0,ndcSum:0,extraRentSum:0,unclaimed:0,saving:0};
test('Un cobro previo y una cuota posterior no acreditan recuperación',()=>{
 const v=payback([{...row,year:2027,dues:0,paygSum:200},{...row,year:2028,dues:100,paygSum:0}]);
 assert.equal(v.first,null);assert.equal(v.discounted,null);assert.equal(v.early,true);assert.equal(v.nonnegative,2027);
});
test('Reservas y altas sin duplicar conversiones ni ahorro adicional',()=>{
 const a=fundLedger({year:2040,activeFundedAssets:60,retiredFundedAssets:40,fundedAssets:100,extraFundedAssets:12,generations:{a:{individual:50,collective:50,capital:8}},fundedBenefits:10,workers:3,fundedRecipients:2});
 assert.deepEqual(a.slice(1,8),[50,10,40,100,12,8,0].map(v=>v/1e6));
 assert.deepEqual(a.slice(-3),[20,20,4]);
});
test('Dos sensibilidades simultáneas y Gini ponderado',()=>{
 const d=composition([{year:2050,rows:Array.from({length:10},(_,i)=>({...row,origin:i+1,paygSum:1200000*(i+1)}))}],{...o,survival:20});
 assert.ok(Math.abs(d[1][2]-4.4)<1e-8&&Math.abs(d[2][3]+4.4)<1e-8);
 assert.ok(Math.abs(d[0].at(-1)-.3)<1e-8);
});
test('Solo se recuperan evaluaciones de la consulta',async()=>{
 const q={format:13,method:'actuarial-4.2.44',settings:{...o,jointBands:'no'},configs:[{system:'payg',realReturn:0}],source:'a'};
 const years=Array.from({length:45},(_,j)=>({year:2026+j,individual:0,collective:0,averagePensionAnnual:1,fundedAssets:0,debtGDP:1,interest:1,debt:1,totalPublicRevenue:1}));
 const v=[1,1,1,20,1],groups={'1960':v,'1960/3':v};
 const entry=(x,g)=>[JSON.stringify([{system:'payg',realReturn:x},null,2050,[3,'no'],'Umbral']),{years,groups:g}];
 const file=await pack(q,[entry(.02,groups),entry(.03,{}),entry(.07,groups)]);
 await assert.rejects(unpack(file,q.method,'a'));
 const r=await unpack(file,q.method,'a',true);
 assert.equal(r.entries.length,1);assert.equal(r.errors.length,2);
});