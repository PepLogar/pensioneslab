import test from 'node:test';
import assert from 'node:assert/strict';
import {recoveryStats,search} from '../src/domain/experiments.js';
import {bridge,bounds,view35} from '../src/domain/disposable.js';
import {pack,unpack} from '../src/domain/progress.js';

test('Recaída y recuperación mantenida',()=>{
 const path=[[2027,-30],[2028,0],[2029,-60]];
 assert.deepEqual(recoveryStats(path),[2028,null,2029,1,2,1,-60]);
 assert.equal(recoveryStats([...path,[2030,1]])[1],2030);
});
test('Una apertura reinicia el tramo pero conserva la historia',()=>{
 const o={...view35,year:2050,entry:22,leave:69,birth:1985,claim:65,access:'age',taxModel:'rates',essentials:100,liquid:0,keep:0,bridgeAid:0,resetYear:2050,resetCash:5000,bounds:'both'};
 const rows=bridge([2049,2050].map(year=>({year,h:0,noRetirees:true})),o),last=rows.at(-1);
 assert.equal(last[14],2049);assert.equal(last[19],null);assert.equal(last[22],38);
 assert.deepEqual(bounds(rows,o).at(-1).slice(8),[null,null,2050,2049,2049]);
});
test('Malla fina con dos cruces, filtro y límite de evaluaciones',()=>{
 const o={axis:'realReturn',left:0,right:4,target:'debt',tolerance:.001,depth:4,year:2050,mesh:'9',budget:11,limitDebt:'yes',debtLimit:1};
 let count=0;const reports={};
 const rows=search(o,[{},{}],(c,i)=>{
  count++;const x=c.realReturn*100;
  return {years:[{year:2050,debtGDP:i?0:(x-.25)*(x-.75)}]};
 },reports);
 assert.equal(count,22);assert.equal(reports.Niveles.length,34);
 assert.equal(reports.Niveles[1].at(-1),'Cumple');
 assert.deepEqual(rows.filter(v=>v[2]!=null&&v[6]==='Dentro de tolerancia').map(v=>v[2]),[.25,.75]);
});
test('Se rechaza progreso incompleto, alterado o de otra versión',async()=>{
 const q={method:'test',format:8,source:'a'};
 const file=await pack(q,[]);
 await assert.rejects(unpack(file,'otro','a'));
 file.payload.query.method='cambio';
 await assert.rejects(unpack(file,'test','a'));
 await assert.rejects(unpack(await pack(q,[['a',{years:[]}]]),'test','a'));
});
