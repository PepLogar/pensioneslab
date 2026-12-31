import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate} from '../src/simulation.js';
import {DEFAULT_CONFIG} from '../src/shared/default-config.js';
import {salaryTrial} from '../src/domain/salary-trials.js';
import {allocate} from '../src/domain/distribution.js';
import {defaults} from '../src/domain/life-path.js';
import {screen,view35,profileFlows,lifeSheets,personalLedger,bridge} from '../src/domain/disposable.js';
import {episodeAnchor,sequence} from '../src/domain/audits.js';
import {pack,unpack} from '../src/domain/progress.js';
import {saveFile} from '../src/shared/save-file.js';

const o={...defaults,...view35,life:'on',series:'annual',draws:'1',trace:1,year:2070,origin:3,inspectOrigin:8,path:'stable',shift:2,start:30,length:3,hours:50,discount:0,goal:1200,calibration:'epa',prior:'career',assets:'annual',mobility:25,partial:10,breaks:2,seed:433,scope35:'read',taxModel:'rates',liquid:0,keep:0};

let base;
const sample=cfg=>allocate(base??=simulate(salaryTrial(DEFAULT_CONFIG),{distribution:true}),cfg);
test('2010 D8 · faltan cinco bases del colectivo, sin borrar ejercicios ni asegurar el retorno',()=>{
 const x={...o,birth:2010,scope35:'profile',entry:16,firstDue:16},d=sample(x),p=d.careers[0][7];
 assert.deepEqual(p.map(v=>v.year),Array.from({length:45},(_,i)=>2026+i));
 assert.equal(screen(p,x).unknown,5);
 assert.equal(profileFlows(p,x).result,null);
 const t=lifeSheets([d,d],x);
 assert.equal(t.Trayectorias[1][9],null);
 assert.equal(t.Puente[1][1],2027);
 assert.ok(p[1].wage>0&&p[1].regular===null);
});
test('Las fechas de empleo, cobro y exposición proceden de una referencia común',()=>{
 const x={...o,origin:8,episodeAge:67,episode:'bank',offset:-3},d=sample(x);
 const at=anchor=>episodeAnchor({...x,anchor},d);
 assert.deepEqual(['job','groupJob','private','public','half'].map(at),[2050,2058,2040,2052,2052]);
 assert.deepEqual(sequence(DEFAULT_CONFIG,{...x,anchorYear:at('job')}).timeline.map(v=>v[0]),[2047,2048]);
});
test('Cuenta personal · conservación, exclusión, pérdida y retirada limitada',()=>{
 const p=Array.from({length:26},(_,i)=>({year:2027+i,h:i<24?1:0,wage:24000,noRetirees:true}));
 const x={...o,voluntary:200,keep:100,year:2052};
 assert.equal(bridge(p,{...x,year:2070}).at(-1)[9],null);
 const end=personalLedger(p,x).at(-1);
 assert.equal(end.balance,57600);
 assert.equal(end.balance+bridge(p,x).at(-1)[9],576000);
 const outside=personalLedger(p,{...x,savingMode:'outside'}).at(-1);
 assert.deepEqual([outside.balance,outside.excluded],[0,57600]);
 const y={...x,savingOpen:4000,savingRate:-5,savingDraw:100000};
 const ledger=personalLedger(p,y);
 for(const a of ledger)assert.ok(Math.abs(a.balance-a.opening-a.deposit-a.gain+a.loss+a.draw)<1e-6);
 assert.equal(ledger.at(-1).balance,0);
 assert.equal(bridge(p,y)[24][7],ledger[24].draw/12);
 assert.equal(personalLedger(p,{...x,savingRate:5,savingOpen:1000})[0].gain,50);
});
test('Réplicas · prestación fija, filtro y salario final variable',()=>{
 const x={...o,scope35:'profile',path:'sample',draws:'5',breaks:10,start:40,year:2045,access:'age',claim:67};
 const d=sample(x),t=lifeSheets([d,d],x);
 const rows=t.Disperse.filter(v=>v[0]==='Alternativa'&&v[1]===8);
 assert.equal(rows[1][4],0);
 assert.ok(rows[0][4]>rows[3][4]&&rows[3][4]>0);
 assert.match(rows[0].at(-1),/diseño/);
 assert.ok(t.RiesgoPerfil[1][5]<t.RiesgoPerfil[1][7]);
 assert.equal(t.Pares[8][3],0);
});
test('Intercambio · versiones anteriores y nombre efectivo solo al cerrar',async()=>{
 for(const [method,format] of [['actuarial-4.2.53',22],['actuarial-4.2.54',23]]){
  const q={method,format,source:{},settings:o};
  assert.deepEqual((await unpack(await pack(q,[]),method,{})).query,q);
 }
 const prior=globalThis.window,steps=[];
 try{
  globalThis.window={showSaveFilePicker:async()=>({name:'elegido.json',createWritable:async()=>({write:async()=>steps.push('write'),close:async()=>steps.push('close')})})};
  await saveFile({name:'inicial.json',mime:'application/json',ext:'.json',make:()=>new Blob(['{}']),onSaved:name=>steps.push(name)});
  assert.deepEqual(steps,['write','close','elegido.json']);
 }finally{if(prior===undefined)delete globalThis.window;else globalThis.window=prior;}
});
