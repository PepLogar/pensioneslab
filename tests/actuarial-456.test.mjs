import test from 'node:test';
import assert from 'node:assert/strict';
import {lifeSheets,view35} from '../src/domain/disposable.js';
import {pack,unpack} from '../src/domain/progress.js';

const o={...view35,year:2028,birth:1985,entry:22,leave:65,voluntary:0,keep:100,liquid:0,essentials:1000,taxModel:'rates',scope35:'profile',inspectOrigin:1,origin:1,baseline:'',discount:0,access:'engine'};
const job={year:2027,h:1,wage:12000,base:12000,regular:1800,additional:0,noRetirees:true},j={...job,year:2028};
const run=(p,x,timeline=[])=>{const r={careers:[Array.from({length:10},()=>p)],years:[],timeline};return lifeSheets([r,r],{...o,...x})};

test('Apertura anterior y posterior al inicio, sin duplicar la liquidez',()=>{
 for(const [p,year] of [[[j],2027],[[job,j],2028]]){
  const t=run(p,{resetYear:year,resetCash:50000,liquid:800,voluntary:200,funding:'liquid',bounds:'both'});
  const audit=t.ConciliacionHogar;
  assert.equal(t.Intervalos[1].at(-1),year===2027?50000:800);
  assert.equal(audit[2][1],year===2027?49200:50000);
  assert.equal(audit.at(-1)[1],0);
  assert.equal(t.Hogar[17][1],year===2027?2400:3200);
 }
});
test('Retorno anterior y durante el seguimiento, sin inventar flujos del hogar',()=>{
 const t=run([j],{accountYear:2027,savingOpen:1000,savingRate:10});
 assert.deepEqual(t.ConciliacionHogar.slice(3,7).map(r=>r[1]),[1000,100,0,110]);
 assert.equal(t.ConciliacionHogar.at(-2)[1],1210);
 assert.equal(t.ConciliacionHogar.at(-1)[1],0);
 assert.equal(run([{...job,wage:null},j],{resetYear:2028,resetCash:800}).ConciliacionHogar.at(-1)[1],null);
});
test('El ahorro moderno no se imputa al salario histórico',()=>{
 const p=[{...job,year:2026},job,j],x={funding:'surplus',voluntary:200,accountYear:2028};
 const a=run(p,x),b=run(p,{...x,historicalSaving:150});
 assert.equal(a.Referencias[5][6],1000);
 assert.equal(b.Referencias[5][6],950);
 assert.deepEqual(a.AhorroPersonal,b.AhorroPersonal);
});
test('Solo se exige rentabilidad de cartera en ejercicios con capital expuesto',()=>{
 const episode=[[2027,2008,-40,'Aplicado',-45,null]],x={exposure:'portfolio'};
 for(const v of [{accountYear:2028,savingOpen:1000},{savingOpen:0,voluntary:200},{savingMode:'outside'}]){
  const t=run([job,j],{...x,...v},episode);
  assert.equal(t.CosteCrisis.at(-1)[3],0);
 }
 assert.equal(run([job,j],{...x,savingOpen:1000},episode).CosteCrisis.at(-1)[3],null);
 assert.equal(run([j],{...x,savingOpen:1000,accountYear:2027},episode).CosteCrisis.at(-1)[3],null);
});
test('Dos saldos finales iguales pueden ocultar retiradas y déficits distintos',()=>{
 const t=run([job,j],{savingOpen:2000,exposure:'full',leave:42,savingDraw:200},[[2027,2008,-40,'Aplicado',-45,-30]]);
 assert.deepEqual(t.CosteCrisis[4].slice(1,4),[2000,1200,-800]);
 assert.deepEqual(t.CosteCrisis[7].slice(1,4),[10000,10800,800]);
 assert.equal(t.CosteCrisis.at(-1)[3],0);
 assert.equal(t.Agotamiento[2][3],1);
});
test('Progreso actual y anterior conservan los parámetros originales',async()=>{
 for(const [method,format] of [['actuarial-4.2.55',24],['actuarial-4.2.56',25]]){
  const q={method,format,source:{},settings:o,view:format===25?{historicalSaving:15}:{}};
  assert.deepEqual((await unpack(await pack(q,[]),method,{})).query,q);
 }
});
