import test from 'node:test';
import assert from 'node:assert/strict';
import {pairedCut,riskRows,indicators58} from '../src/domain/household-risk.js';
import {pack,unpack} from '../src/domain/progress.js';
import {lifeSheets,view35} from '../src/domain/disposable.js';
const o={...view35,year:2028,birth:1985,entry:22,leave:65,voluntary:0,keep:100,liquid:0,essentials:1000,taxModel:'rates',scope35:'profile',inspectOrigin:1,origin:1,baseline:'',discount:0,access:'engine'};
const job={year:2027,h:1,wage:12000,base:12000,regular:1800,additional:0,noRetirees:true},j={...job,year:2028};
const run=(p,x,timeline=[])=>{const r={careers:[Array.from({length:10},()=>p)],years:[],timeline};return lifeSheets([r,r],{...o,...x})};

const crisis=[[2027,2008,-40,'Aplicado',-45,-30]];

test('Cobertura parcial no convierte una laguna de empleo en salario cero',()=>{
 const t=run([{year:2027,h:null,wage:null,base:null,missingGroup:true},j],{employee:5,bridgeAid:400});
 assert.equal(t.Puente[1][2],null);
 assert.deepEqual(t.Hogar.slice(1,3).map(r=>r[1]),[null,null]);
 assert.deepEqual(t.Hogar.slice(-4).map(r=>r[1]),[12000,600,1,50]);
 assert.equal(run([{...job,h:0},j],{}).Hogar[1][1],12000);
 assert.equal(run([{...job,h:0},j],{}).Hogar.at(-1)[1],100);
});
test('Una cuenta abierta antes del empleo conserva el año del choque sin inventar gastos',()=>{
 const t=run([j],{accountYear:2027,savingOpen:2000,exposure:'full'},crisis);
 assert.deepEqual(t.CrisisPersonal[1].slice(1,8),[2027,0,-40,2000,1200,-800,null]);
 assert.deepEqual(t.VidaHogar[1].slice(1,8),[2027,'Antes del seguimiento',2000,null,null,null,null]);
 assert.equal(t.Hogar[7][1],12000);
});
test('La reapertura distingue el ajuste de la pérdida y deja visible el saldo anterior',()=>{
 const t=run([job,j],{leave:41,savingOpen:2400,savingDraw:200,exposure:'full',liquid:30000,resetCash:30000,resetYear:2028},crisis);
 assert.deepEqual(t.CosteCrisis.at(-4).slice(1,4),[20400,19440,-960]);
 assert.deepEqual(t.CosteCrisis.at(-3).slice(1,4),[9600,10560,960]);
 assert.equal(t.CosteCrisis.at(-2)[3],-960);
 assert.equal(t.CosteCrisis.at(-1)[3],0);
});
test('Agotar la cuenta no implica agotar liquidez ni dejar gastos sin cubrir',()=>{
 const t=run([job,j],{leave:41,savingOpen:1000,savingDraw:200,liquid:100000});
 assert.equal(t.Autonomia[1][1],2027);
 assert.equal(t.Autonomia[3][1],'Cubierto hasta el cierre');
 assert.equal(t.Autonomia[7][1],77000);
 const b=run([job,j],{leave:41,liquid:12000});
 assert.deepEqual(b.Autonomia.slice(2,7).map(r=>r[1]),[2027,2028,43,1,12000]);
});
test('Cortes por año, edad y primer cobro, horizonte insuficiente y grupos sin dato',()=>{
 const p=[job,{...j,noRetirees:false,pension:500,public:500,private:0}];
 for(const [mode,value] of [['year',2028],['age',43],['since',0]]){
  assert.equal(pairedCut(p,o,{mode,value}).year,2028);
 }
 assert.equal(pairedCut(p,o,{mode:'age',value:44}).error,'Horizonte insuficiente');
 assert.equal(pairedCut([job,j],o,{mode:'since',value:0}).error,'Sin primer cobro observado');
 const rows=riskRows([Array(10).fill(p)],o,{mode:'year',value:2028},[],'A');
 assert.equal(rows.length,5*indicators58.length);
 assert.deepEqual(rows[1].slice(4,7),[null,0,2]);
 assert.deepEqual(rows[5].slice(4,7),[6000,2,2]);
});
test('Consultas y progreso conservan los formatos 25 y 26',async()=>{
 for(const [method,format] of [['actuarial-4.2.56',25],['actuarial-4.2.57',26]]){
  const q={method,format,source:{},settings:o};
  assert.deepEqual((await unpack(await pack(q,[]),method,{})).query,q);
 }
});
