import test from 'node:test';
import assert from 'node:assert/strict';
import {audit} from '../src/domain/trial-integrity.js';
import {compactTrial} from '../src/domain/salary-trials.js';
import {comparePayments,generations,transition} from '../src/domain/trial-analysis.js';
import {saveFile} from '../src/shared/save-file.js';
import {DEFAULT_CONFIG} from '../src/shared/default-config.js';
import {simulate} from '../src/simulation.js';

test('Reparto independiente, descuadres y recuperación por dimensión',()=>{
  const run=simulate(DEFAULT_CONFIG);
  const a={rows:compactTrial(run,undefined,true),cohorts:generations(run),groups:Object.fromEntries(run.years.map(p=>[p.year,null]))};
  assert.ok(audit(a,DEFAULT_CONFIG));
  assert.ok(a.cohorts.some(g=>g[16]>0&&g[17]>0));
  for(const key of ['pension','assets','debtReal','recovery']){
    const b=structuredClone(a);b.rows[2030][key]+=500;
    assert.throws(()=>audit(b,DEFAULT_CONFIG));
  }
  const b=structuredClone(a);
  b.rows[2030].debtReal+=.000002;
  b.rows[2030].benefits-=10;b.rows[2031].benefits+=10;
  b.rows[2030].pension-=1;b.rows[2031].pension-=1;
  const r=transition([a,b],'B − A');
  assert.match(r.summary['Conciliación anual'],/2\.000 €/);
  assert.equal(r.summary['Recuperación de prestaciones acumuladas'],2031);
  assert.equal(r.summary['Recuperación de pensión media'],2032);
});
test('Supervivencia, descuento, comparación al mismo tipo y ausencia de cruces',()=>{
  const c={year:2026,start:25,end:65,technical:0,gross:4,fee:0,term:20,discount:0,equalRate:true,sex:'F'};
  const a=comparePayments(c,240000,()=>20,()=>1);
  assert.equal(a.rows[0][5],0);assert.equal(a.rows[19][7],240000);
  assert.equal(a.rows[19][11],240000);assert.equal(a.rows[19][14],0);
  assert.equal(a.crossings[2],null);
  const b=comparePayments({...c,equalRate:false},240000,()=>20,()=>.9);
  assert.equal(b.rows[0][5],800);assert.equal(b.rows[0][10],81);
  assert.ok(b.rows[0][14]>0&&b.rows[0][11]<b.rows[0][7]);
});
test('Guardar, cancelar o fallar sin confirmar una escritura inexistente',async()=>{
  const calls=[],make=()=>{calls.push('crear');return new Blob(['prueba']);};
  const item={name:'prueba.csv',ext:'.csv',mime:'text/csv',make};
  globalThis.window={showSaveFilePicker:async()=>{calls.push('destino');return {name:item.name,createWritable:async()=>({
    write:async()=>calls.push('escribir'),close:async()=>calls.push('cerrar')
  })}}};
  try{
    assert.match(await saveFile(item),/Guardado/);
    assert.deepEqual(calls,['destino','crear','escribir','cerrar']);
    window.showSaveFilePicker=async()=>{throw new DOMException('cancelado','AbortError');};
    assert.match(await saveFile(item),/cancelado/);assert.equal(calls.length,4);
    window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async()=>{throw Error('fallo');}})});
    await assert.rejects(saveFile(item),/No se pudo escribir prueba\.csv/);
  }finally{delete globalThis.window;}
});