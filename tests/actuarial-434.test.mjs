import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate} from '../src/simulation.js';
import {DEFAULT_CONFIG} from '../src/shared/default-config.js';
import {salaryTrial} from '../src/domain/salary-trials.js';
import {allocate,summarize} from '../src/domain/distribution.js';
import {checkLife,defaults,readBenchmark,careerTerms} from '../src/domain/life-path.js';
import {annual,flows} from '../data/labour-ine-434.js';
const o={...defaults,life:'on',series:'annual',draws:'5',trace:2,year:2052,origin:3,path:'sample',shift:2,start:30,length:3,hours:50,discount:2,goal:1200,
 calibration:'epa',prior:'career',assets:'annual',mobility:25,partial:10,breaks:2,seed:433,baseline:'Ensayo 2020;sigue;8;10'};
test('Controles, fuentes y denominadores externos',()=>{
 assert.equal(annual.length,17);assert.equal(flows.length,12);
 assert.throws(()=>checkLife({...o,firstDue:19}));
 assert.throws(()=>readBenchmark('Fichero;retorna;5;0'));
 assert.throws(()=>readBenchmark('Fichero;sigue;5;3'));
 assert.equal(readBenchmark('').length,0);
 const curve={at:()=>[[[80000,1]]]},bands={ceiling:60000,floorReal:30000};
 const term=p=>careerTerms(curve,bands,40,1985,[{rank:0,h:.5}],{...o,origin:1,...p},false)[0];
 assert.equal(term({}).base,40000);assert.equal(term({regime:'self'}).base,9000);
 assert.equal(term({firstDue:41}).base,0);
 assert.ok(term({sexProfile:'1'}).pay!==term({sexProfile:'2'}).pay);
});
test('Carrera emparejada, conciliación y saldo por origen',()=>{
 const run=simulate(salaryTrial(DEFAULT_CONFIG),{distribution:true});
 const ledger=allocate(run,o),{trace,samples,validation}=ledger.life;
 assert.equal(samples.length,5);assert.equal(validation[0][5],80);
 assert.equal(trace[0][0],2007);assert.equal(trace.at(-1)[0],2052);
 assert.ok(trace.some(v=>v[2]==='EAES relativa'));
 assert.ok(new Set(samples.map(v=>v[4])).size>1);
 for(const row of trace.filter(v=>v[0]>=2027)){
   const [,,,,,,,dues,pub,credits,route,extra,opening,gain,loss,paid,inherit,other,own,pool]=row;
   assert.ok(Math.abs(dues-pub-credits-route)<1e-6);
   assert.ok(Math.abs(opening+gain-loss+extra+route-paid-inherit+other-own-pool)<1e-6);
   if(row[4]===0)assert.equal(dues,0);
 }
 const t=run.years.find(v=>v.year===o.year);
 assert.ok(Math.abs(summarize(ledger.years.at(-1).rows).pension-t.averagePensionAnnual/12)<1e-6);
 const short=allocate(run,{...o,year:2028,regime:'self',entry:18,firstDue:21}).life.trace;
 assert.equal(short[0][0],2003);assert.equal(short[0][6],0);
 assert.ok(short.filter(r=>r[0]>=2027).every(r=>!r[10]));
 assert.deepEqual(short.slice(-2).map(v=>v[4]),trace.filter(v=>[2027,2028].includes(v[0])).map(v=>v[4]));
});
