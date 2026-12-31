import test from 'node:test';
import assert from 'node:assert/strict';
import {search,compact,checkGroups} from '../src/domain/experiments.js';
import {simulate} from '../src/simulation.js';
import {DEFAULT_CONFIG,validateConfig} from '../src/shared/default-config.js';
import {FLAGSHIP_PROGRESSIVE} from '../src/shared/scenario-labels.js';
import {collectLife} from '../src/domain/generations.js';
import {pack,unpack} from '../src/domain/progress.js';

const o={axis:'realReturn',target:'pension',year:2050,mesh:5,depth:2,budget:45,probe:'no',left:0,right:4,tolerance:.001};
test('Cuotas ordinarias iguales en ambos sentidos, extra y diferencias reales separados',()=>{
 const pair=[FLAGSHIP_PROGRESSIVE,{system:'payg'}].map(c=>compact(simulate(validateConfig({...DEFAULT_CONFIG,...c,fundedExtraContribution:0}),{distribution:true})));
 const verdict=(runs,year)=>search({...o,year,effortCheck:'yes'},[{},{}],(_,i)=>runs[i])[1][10];
 for(const year of [2050,2060,2070])for(const runs of [pair,[...pair].reverse()])assert.equal(verdict(runs,year),'');
 const t=pair[0].years.at(-1);
 t.totalContributions+=1;
 assert.equal(verdict(pair,2070),'Cuotas');
 t.fundedExtraContributions+=1;
 assert.equal(verdict(pair,2070),'Cuotas, Extra');
 delete t.totalContributions;
 assert.equal(verdict(pair,2070),'Cuotas sin dato, Extra');
});
test('Reabrir y reanudar conservan puntos, pendientes y diagnóstico incluso tras refinar',async()=>{
 const run=(settings,cache=new Map())=>{
  const reports={};
  reports.rows=search(settings,[{},{}],(c,j)=>{
   const key=c.realReturn+'/'+j;
   if(!cache.has(key))cache.set(key,{years:[{year:2050,averagePensionAnnual:12000+12*j*(c.realReturn*100-1.3)}]});
   return cache.get(key);
  },reports);
  return reports;
 };
 let settings=o;
 for(const n of [7,9,11]){
  const cache=new Map(),reports=run(settings,cache);
  assert.equal(reports.Malla[1][0],n);
  const query={method:'actuarial-4.2.50',format:19,settings,source:{}};
  const restored=await unpack(await pack(query,[]),query.method,{});
  for(let i=0;i<3;i++){
   cache.delete(cache.keys().next().value);
   assert.deepEqual(run(restored.query.settings,cache),reports);
   assert.equal(cache.size,2*n);
  }
  settings={...settings,depth:settings.depth+2,refineBase:reports.Niveles.filter(r=>r[1]==='Alternativa').map(r=>r[0])};
 }
 assert.throws(()=>run({...o,refineBase:[0,1,2,3,7]}),/Malla/);
});
test('Cobertura excluyente y coste desconocido siguen visibles a la vez',()=>{
 const r={},rows=search({...o,target:'lifeMean',birth:1980,band:3,fullOnly:'yes',limitCost:'yes',costLimit:20},[{},{}],()=>({years:[{year:2050,totalPublicRevenue:0,interest:1}],groups:{'1980/3':[1000,2,1,50,1]}}),r);
 assert.deepEqual(rows[1].slice(10),['Intereses sin dato, Cobertura','Cobertura insuficiente','No cumple']);
 assert.equal(r.Diagnostico[1][4],5);
 assert.equal(r.Diagnostico[1][6],0);
 assert.deepEqual(r.Zonas[1].slice(3,5),[0,'Coincidencia con cobertura insuficiente']);
});
test('Años-persona, pagos, población y diez orígenes, también con VAN negativo',()=>{
 const rows=Array.from({length:10},(_,i)=>({birth:1980,origin:i+1,people:100,workers:50,retired:10,dues:200000,saving:0,legacySum:120000,paygSum:0,ndcSum:0,privateSum:0,extraRentSum:0,unclaimed:0}));
 const groups=checkGroups(collectLife([{year:2050,rows}],{discount:0,birth:1980,jointBands:'yes'},false));
 const g=groups['1980/1'];
 assert.ok(g[2]<0);
 for(const [j,x] of [[0,0],[1,0],[5,11],[6,0],[7,99],[8,50],[9,0],[11,4]]){
  const copy=structuredClone(groups);copy['1980/1'][j]=x;
  assert.throws(()=>checkGroups(copy),/Grupo/);
 }
 checkGroups({1980:[0,0,-1,100,1,1,1,1,1,0,0,1]});
 for(const v of [[1000,0,1,1,1],[0,20,1,1,1]])assert.throws(()=>checkGroups({1980:v}),/Grupo/);
});
