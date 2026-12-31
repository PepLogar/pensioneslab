import test from 'node:test';
import assert from 'node:assert/strict';
import {pack,unpack} from '../src/domain/progress.js';
import {match,compareGroups} from '../src/domain/household-risk.js';
import {lifeSheets,view35} from '../src/domain/disposable.js';
const o={...view35,year:2028,birth:1985,entry:22,leave:65,voluntary:0,keep:100,liquid:0,essentials:1000,taxModel:'rates',scope35:'profile',inspectOrigin:1,origin:1,baseline:'',discount:0,access:'engine'};
const job={year:2027,h:1,wage:12000,base:12000,regular:1800,additional:0,noRetirees:true},j={...job,year:2028};
const run=(p,x,timeline=[])=>{const r={careers:[Array.from({length:10},()=>p)],years:[],timeline};return lifeSheets([r,r],{...o,...x})};

import {pairedCut} from '../src/domain/household-risk.js';

const cut={mode:'year',value:2028};
const pension={...j,noRetirees:false,pension:500,private:500,public:0};
import {mergeTables,experimentBook} from '../src/shared/excel-models-io.js';
import {medianIndicator} from '../src/domain/household-risk.js';
const path=[job,j,{...j,h:0,year:2029}];
const x={...o,year:2029,voluntary:200,liquid:1200,savingRate:10,leave:43,savingDraw:200};
test('Dos trayectorias sin sustituir el ahorro elegido',()=>{
 const t=run(path,x),[a,b]=t.ResumenTrayectorias.slice(1,3);
 assert.deepEqual([a[6],a[7],a[8],a[9],a[14]],[200,2400,3144,'Con saldo',9600]);
 assert.deepEqual([b[6],b[7],b[8],b[9],b[14]],[121,1452,0,44,10548]);
 assert.equal(run(path,{...x,houseTrack:'funded'}).ResumenTrayectorias.length,3);
 assert.equal(t.CapitalHogar[1][5],3144);
});
test('El agotamiento solo se compara hasta el último año común',()=>{
 const q={...o,year:2030,savingOpen:3600,leave:41,savingDraw:100};
 const at=y=>pairedCut([2027,2028,2029,2030].map(t=>({...pension,year:t,h:0,...(t<y?{noRetirees:true,pension:0,public:0,private:0}:{})})),q,{mode:'since',value:0,anchor:'receipt'});
 const a=at(2030),b=at(2028);
 assert.deepEqual([a.status,b.status],[2029,'Con saldo']);
 assert.equal(match(a,b).values[1],0);
 assert.equal(match(a,b).exhaustion.label,'Ambas con saldo');
 assert.equal(match(a,a).exhaustion.label,'Mismo año');
});
test('Una laguna corta la liquidez, mantiene rendimientos independientes y admite reapertura',()=>{
 const p=[job,path[2]],opts={...x,liquid:15000,savingOpen:1000,savingDraw:0,voluntary:0};
 const t=run(p,opts);
 assert.equal(t.DetalleTrayectorias[2][4],'Fila ausente');
 assert.equal(t.CapitalHogar[1][5],null);
 assert.equal(t.FinanciacionHogar[3][7],null);
 assert.equal(t.FinanciacionHogar[3][14],1331);
 assert.equal(run(p,{...opts,resetYear:2029,resetCash:15000}).CapitalHogar[1][5],4331);
});
test('El episodio se aplica a ambas cuentas sin cambiar el saldo central',()=>{
 const r=run(path,{...x,exposure:'full'},[[2028,2008,-50,'Aplicado',-50,-50]]).ResumenTrayectorias;
 assert.deepEqual(r.slice(1,5).map(v=>v[17]),[0,1200,0,600]);
 assert.equal(r[4][7],660);
 assert.equal(r[3][7],1452);
});
test('Recuentos, intensidad por signo y medianas de edades',()=>{
 const a=pairedCut([job,pension],o,cut),b=pairedCut([job,{...pension,private:300}],o,cut);
 const impact=[];compareGroups([[a,b,a]],[[b,a,a]],o,cut,[],impact);
 assert.deepEqual(impact[0].slice(22,27),[1,1,1,200,-200]);
 assert.equal(medianIndicator(19),true);
 assert.match(impact[0][33],/Pensión/);
});
test('Se detectan duplicados antes de combinar tablas y se conserva el formato 28',async()=>{
 const A=[['Caso']];
 assert.throws(()=>mergeTables({A},{A}),/duplicada/);
 assert.throws(()=>experimentBook({A,a:A}),/duplicada/);
 for(const [method,format] of [['actuarial-4.2.59',28],['actuarial-4.2.60',29]]){
  const q={method,format,source:{},settings:o,view:format===29?{houseTrack:'funded'}:{}};
  assert.deepEqual((await unpack(await pack(q,[]),method,{})).query,q);
 }
});
