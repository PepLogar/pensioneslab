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
test('La diferencia conocida usa solo años comunes y conserva los totales individuales',()=>{
 const a=pairedCut([job,{...j,h:0}],o,cut),b=pairedCut([job,{year:2028,h:null}],o,cut);
 assert.deepEqual([a.values[15],b.values[15]],[12000,0]);
 const p=match(a,b);
 assert.deepEqual([p.period.state,p.period.count,p.period.total,p.period.excluded,p.values[15],p.values[8]],['Parcial',1,2,'2028',0,null]);
 const z=match(pairedCut([j],o,cut),b);
 assert.equal(z.period.state,'No comparable');
 assert.equal(z.values[15],null);
});
test('El patrimonio financiado capitaliza y permite retirar solo sus propios recursos',()=>{
 const x={...o,year:2029,voluntary:200,liquid:1200,savingRate:10,leave:43,savingDraw:200};
 const path=[job,j,{...j,year:2029,h:0}];
 const sheets=run(path,x),row=sheets.FinanciacionHogar[3];
 assert.deepEqual(sheets.CapitalHogar[1].slice(2,5),[4800,1200,3600]);
 assert.equal(row[13],1452);
 assert.equal(row[17],0);
 assert.equal(row[16],3144);
 assert.equal(pairedCut(path,x,{...cut,value:2029}).values[17],0);
 const loss=run([job,j],{voluntary:200,liquid:1200,savingRate:-50});
 assert.equal(loss.CapitalHogar[1][6],600);
});
test('Las reservas cubren la necesidad antes de declarar importes pendientes',()=>{
 const t=run([job,j],{liquid:4800,voluntary:200});
 assert.deepEqual(t.FinanciacionHogar[2].slice(2,10),[2400,2400,0,0,0,4800,4800,0]);
 assert.equal(t.CapitalHogar[1][5],t.CapitalHogar[1][6]);
});
test('El empleo desconocido sin pensión no impide identificar el primer cobro sin empleo',()=>{
 const path=[{...job,h:null},{...pension,h:0}];
 const a=pairedCut(path,o,{mode:'since',value:0,anchor:'full'});
 assert.equal(a.year,2028);
 assert.equal(a.reasons[3],'Patrimonio desconocido al cobrar');
 assert.equal(run(path,o).HitosHogar.find(r=>r[1]==='Primera privada')[2],2028);
 assert.match(pairedCut([{...job,h:null,noRetirees:false},pension],o,{mode:'since',value:0,anchor:'full'}).error,/Laguna/);
});
test('Frecuencias por pares, tolerancia y orden de las réplicas',()=>{
 const a=pairedCut([job,pension],o,cut),b=pairedCut([job,{...pension,private:300}],o,cut);
 const detail=[],impact=[];
 compareGroups([[a,b,a,b]],[[b,a,a,b]],o,cut,detail,impact);
 assert.deepEqual(impact[0].slice(2,7),[4,4,25,25,50]);
 assert.deepEqual(detail.map(v=>v.slice(2,4)),[['D1',1],['D2',1],['D1',2],['D2',2]]);
 assert.equal(impact[0][13],null);
 const equal=[];
 compareGroups([[a]],[[b]],{...o,pairTolerance:200},cut,[],equal);
 assert.equal(equal[0][6],100);
});
test('Consulta 28 y lectura del método anterior con su formato original',async()=>{
 for(const [method,format] of [['actuarial-4.2.58',27],['actuarial-4.2.59',28]]){
  const q={method,format,source:{},settings:o,view:{riskMetric:'15',riskBirths:'1985'}};
  assert.deepEqual((await unpack(await pack(q,[]),method,{})).query,q);
 }
});
