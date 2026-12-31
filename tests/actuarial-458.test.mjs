import test from 'node:test';
import assert from 'node:assert/strict';
import {pack,unpack} from '../src/domain/progress.js';
import {summarize} from '../src/domain/household-risk.js';
import {lifeSheets,view35} from '../src/domain/disposable.js';
const o={...view35,year:2028,birth:1985,entry:22,leave:65,voluntary:0,keep:100,liquid:0,essentials:1000,taxModel:'rates',scope35:'profile',inspectOrigin:1,origin:1,baseline:'',discount:0,access:'engine'};
const job={year:2027,h:1,wage:12000,base:12000,regular:1800,additional:0,noRetirees:true},j={...job,year:2028};
const run=(p,x,timeline=[])=>{const r={careers:[Array.from({length:10},()=>p)],years:[],timeline};return lifeSheets([r,r],{...o,...x})};

import {pairedCut,riskRows} from '../src/domain/household-risk.js';

const cut={mode:'year',value:2028};
const pension={...j,noRetirees:false,pension:500,private:500,public:0};
test('Ventana propia por decil, también para nacimientos posteriores a la consulta',()=>{
 const x={...o,birth:2005,entry:35,origin:3,scope35:'single',year:2030};
 const rows=riskRows([Array(10).fill([{...job,year:2030}])],x,{mode:'age',value:25},[],'A');
 const counts=rows.filter(v=>v[3].startsWith('Patrimonio al corte')).map(v=>v[5]);
 assert.deepEqual(counts,[2,1,2,2,2]);
});
test('Reapertura tras laguna, carencia observada sin fecha inicial confirmada',()=>{
 const path=[{...job,wage:null},{...j,h:0}],x={...o,resetYear:2028,resetCash:0};
 const t=run(path,x),a=pairedCut(path,x,cut);
 assert.equal(t.Autonomia[4][1],43);
 assert.deepEqual(t.Necesidades[1].slice(2),[2028,null,1,2,12000,null]);
 assert.deepEqual([0,8,10,15,16].map(k=>a.values[k]),[43,null,null,12000,50]);
});
test('La financiación del ahorro queda separada de los gastos esenciales',()=>{
 const x={...o,voluntary:200},path=[job,j],t=run(path,x);
 assert.deepEqual(t.Necesidades.slice(1,4).map(r=>r[7]),[0,4800,4800]);
 assert.equal(t.Autonomia[3][1],'Cubierto hasta el cierre');
 const a=pairedCut(path,x,cut).values;
 assert.deepEqual([a[2],a[5],a[8],a[9]],[4800,4800,0,4800]);
 const b=pairedCut(path,{...x,essentials:1050},cut).values;
 assert.deepEqual([b[2],b[8],b[9]],[6000,1200,4800]);
});
test('Hitos distintos según empleo y pensión, censura al inicio y con lagunas',()=>{
 const path=[job,pension,{...pension,h:0,year:2029,public:20,pension:520}];
 const at=(anchor,p=path)=>pairedCut(p,{...o,leave:43,year:2029,keep:0},{mode:'since',value:0,anchor,period:'event'});
 assert.deepEqual(['receipt','public','exit','full'].map(k=>at(k).year),[2028,2029,2029,2029]);
 assert.equal(at('receipt',path.slice(1)).error,'Inicio no identificable');
 assert.match(at('receipt',[{year:2027,h:null},pension]).error,/Laguna/);
 assert.equal(at('public').values[8],5760);
 assert.equal(pairedCut([j],o,{...cut,period:'base'}).values[8],null);
});
test('Solo pares válidos, años propios y tolerancia en euros',()=>{
 const group=(amount,year)=>({values:Array(17).fill(amount),reasons:[],year});
 const make=a=>[a];
 const r=summarize(make([group(10,2030),group(4,2029),group(20,2040)]),{...o,pairTolerance:1},cut,'Diferencia',make([group(9,2031),group(7,2032),{error:'Sin datos'}]));
 assert.deepEqual(r[5].slice(4,9),[-1,2,3,2029,2030]);
 assert.deepEqual(r[5].slice(14,22),[null,null,0,1,1,1,2031,2032]);
 assert.deepEqual(r[0].slice(16,19),[1,1,0]);
});
test('Progreso 27 conserva la selección sin guardar resultados de matriz',async()=>{
 const q={method:'actuarial-4.2.58',format:27,source:{},settings:o,view:{riskValue:2,riskMode:'since',riskMetric:'5',riskBirths:'1985,2010',riskAnchor:'public',riskPeriod:'event',riskCase:'Diferencia'}};
 assert.deepEqual((await unpack(await pack(q,[]),q.method,{})).query,q);
});
