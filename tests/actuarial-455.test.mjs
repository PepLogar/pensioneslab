import test from 'node:test';
import assert from 'node:assert/strict';
import {personalLedger,bridge,householdTotals,pairedStats,lifeSheets,view35} from '../src/domain/disposable.js';
import {saveFile} from '../src/shared/save-file.js';
import {pack,unpack} from '../src/domain/progress.js';

const o={...view35,year:2027,birth:1985,entry:22,leave:65,voluntary:200,keep:100,liquid:0,essentials:1000,taxModel:'rates'};
const job={year:2027,h:1,wage:12000,base:12000,regular:1800,additional:0,noRetirees:true};
test('Programar, limitar al excedente o reservar primero lo esencial',()=>{
 for(const [funding,liquid,paid,uncovered] of [['planned',0,2400,2400],['surplus',0,0,0],['liquid',900,900,0]]){
  const x={...o,funding,liquid},a=personalLedger([job],x),b=bridge([job],x,a);
  assert.deepEqual([a[0].balance,a[0].uncovered,b[0][9],b[0][10]],[paid,uncovered,0,uncovered]);
  const totals=householdTotals(b,a,x);
  assert.equal(totals[9],2400-paid);
  assert.equal(totals[17],paid);
 }
 const x={...o,funding:'liquid',liquid:900,essentials:1050};
 assert.equal(personalLedger([job],x)[0].paid,300);
 assert.equal(personalLedger([{...job,wage:null}],x)[0].paid,null);
});
test('La liquidez usada para ahorrar no se vuelve a gastar y se respeta la reapertura',()=>{
 const path=[job,{...job,year:2028},{...job,year:2029}];
 const x={...o,year:2029,liquid:3000,funding:'liquid',resetYear:2029,resetCash:110};
 const a=personalLedger(path,x);
 assert.deepEqual(a.map(v=>v.paid),[2400,600,110]);
 bridge(path,x,a).forEach((v,i)=>assert.ok(Math.abs(v[9]-[600,0,0][i])<1e-8));
});
test('Apertura anterior al empleo y exposición solo en la cuenta personal',()=>{
 const x={...o,year:2028,savingOpen:1000,savingRate:10,accountYear:2027,voluntary:0,personalShocks:{2027:-30}};
 const p=[{...job,year:2028}];
 for(const [exposure,end] of [['none',1210],['partial',990],['full',770]]){
  assert.ok(Math.abs(personalLedger(p,{...x,exposure})[0].balance-end)<1e-8);
 }
 assert.equal(personalLedger(p,{...x,accountYear:0})[0].balance,1100);
});
test('Pares válidos, sin dato y tolerancia simétrica',()=>{
 const a=[1,4,0,null,5],b=[1,1,1,12,null];
 const stats=pairedStats(a,b,1);
 assert.deepEqual(stats.slice(0,3),[3,5,2]);
 assert.equal(stats[7],100/3);
 assert.equal(stats[9],200/3);
 assert.equal(pairedStats(b,a,1)[8],stats[7]);
 assert.equal(pairedStats([null],[1])[7],null);
});
test('Huecos de prestaciones y de cuotas independientes, sin tocar las filas del motor',()=>{
 const v={...job,hypothetical:true,missingGroup:true,regular:null,noRetirees:undefined};
 const r={careers:[Array.from({length:10},()=>[v])],years:[],timeline:[[2027,2008,-20,'Aplicado',-25]]};
 const x={...o,scope35:'profile',inspectOrigin:1,origin:1,baseline:'',discount:0,access:'engine',bounds:'both',minNet:0,maxNet:1500,exposure:'full',savingOpen:1000};
 const t=lifeSheets([r,r],x),known=lifeSheets([r,r],{...x,gaps:'zero'});
 assert.equal(t.Puente[1][10],null);
 assert.equal(known.Puente[1][10],0);
 assert.equal(known.Trayectorias[1][9],null);
 assert.equal(t.CrisisPersonal[1][6],-200);
 assert.equal(t.Intervalos[1].at(-1),9400);
 assert.equal(v.noRetirees,undefined);
 const portfolio={...x,exposure:'portfolio'};
 const invested={...r,timeline:[[2027,2008,-20,'Aplicado',-25,-8]]};
 const paired=lifeSheets([invested,r],portfolio);
 assert.equal(paired.CrisisPersonal[1][6],-80);
 assert.equal(paired.CrisisPersonal[2][6],null);
});
test('Formato anterior y actual, cierre y relectura antes de confirmar el JSON',async()=>{
 for(const [method,format] of [['actuarial-4.2.54',23],['actuarial-4.2.55',24]]){
  const q={method,format,source:{},settings:o};
  assert.deepEqual((await unpack(await pack(q,[]),method,{})).query,q);
 }
 const prior=globalThis.window;
 try{
  let data='xx',saved=false;
  globalThis.window={showSaveFilePicker:async()=>({name:'a.json',createWritable:async()=>({write:async()=>{},close:async()=>{}}),getFile:async()=>new Blob([data])})};
  const go=()=>saveFile({name:'a.json',mime:'application/json',ext:'.json',make:()=>new Blob(['{}']),onSaved:(n,v)=>saved=v});
  await assert.rejects(go,/no coincide/);
  assert.equal(saved,false);
  data='{}';await go();assert.equal(saved,true);
 }finally{if(prior===undefined)delete globalThis.window;else globalThis.window=prior;}
});
