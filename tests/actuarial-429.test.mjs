import test from 'node:test';
import assert from 'node:assert/strict';
import {frontier} from '../src/domain/frontier.js';
import {rates,drawdown} from '../src/domain/payout-options.js';
import {comparePayments,career,generations} from '../src/domain/trial-analysis.js';
import {personalFactor,personalSurvival} from '../src/model-current-v10.js';
import {compactTrial} from '../src/domain/salary-trials.js';
import {audit} from '../src/domain/trial-integrity.js';
import {DEFAULT_CONFIG} from '../src/shared/default-config.js';
import {simulate} from '../src/simulation.js';
const c={year:2026,start:25,end:65,technical:2,gross:3,fee:.5,term:20,discount:2,sex:'F',guarantee:10,refund:50,lifeShare:50};
const compare=x=>comparePayments({...c,...x},240000,personalFactor,personalSurvival);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' vs '+y);
import {contracts} from '../src/domain/payout-options.js';
import {sample} from '../src/domain/sampling.js';
import {periodMetrics} from '../src/domain/frontier.js';
import {trialReport,reportHTML} from '../src/domain/report.js';
import {compatibility} from '../src/domain/trial-integrity.js';
test('Coste y viabilidad de la devolución',()=>{
 for(const technical of [-5,-1,0,2])for(const refund of [0,50,100]){
   const x=contracts({...c,technical,refund},240000,personalFactor,personalSurvival);
   if(technical<0&&refund===100)assert.equal(x.returned,null);
   if(x.returned===null)assert.ok(x.diagnostics['Coste mínimo de la promesa €']>240000);
   else assert.ok(Math.abs(x.quote[2][4])<.005);
 }
});
test('Reserva automática y déficit manual',()=>{
 for(const rate of [.1,2,-.01]){
   const x=drawdown({...c,term:60},240000,Array(60).fill(rate));
   assert.equal(x.emptyMonth,720);assert.equal(x.years.at(-1)[2],0);
 }
 assert.equal(drawdown(c,240000,Array(20).fill(-1)).sustainable,0);
 assert.equal(drawdown({...c,withdrawal:1000},0,Array(20).fill(0)).missed,240);
});
test('Muestreo común y reproducible',async()=>{
 const a={...c,title:'a',rank:75,mode:'fixed',pause:35,gap:0,part:55,hours:100,cap:61214.4,floor:30000,rate:20,target:50,extra:0};
 const b={...a,title:'b',rank:85},p={count:100,seed:123,volatility:15,stage:'both',age:90};
 const x=await sample([a,b],p);
 assert.deepEqual(x.slice(0,4),(await sample([b,a],p)).slice(4));
 const z=await sample([a],{...p,volatility:0});near(z[0][5],career(a).summary['Capital €']);near(z[1][5],0);
 assert.equal(await sample([a],p,()=>false),null);
});
test('Bases, informe, intervalos y lectura anterior',()=>{
 const run=simulate(DEFAULT_CONFIG),groups=Object.fromEntries(run.years.map(p=>[p.year,null])),evidence={};
 const d={groups,config:DEFAULT_CONFIG,rows:compactTrial(run,undefined,true),cohorts:generations(run,2,evidence),evidence};
 assert.ok(audit(d,DEFAULT_CONFIG,2));
 for(const k of [10,11,12,24,27,28,34,25]){
   const x=structuredClone(d),g=x.cohorts.find(g=>g[0]===1980);g[k]+=1000;if(k===25)g[30]-=1000;
   assert.throws(()=>audit(x,DEFAULT_CONFIG,2),undefined,'columna '+k);
 }
 const m=periodMetrics(d.rows,2049,2050,d.rows,{});
 near(m.pension,(d.rows[2049].pension+d.rows[2050].pension)/2);
 assert.equal(m.stableBack,null);
 assert.ok(!reportHTML(trialReport(d,d,2050,'<demo>',{},new Date(0))).includes('<demo>'));
 assert.equal(compatibility({version:'actuarial-4.2.28'},'actuarial-4.2.29'),'recalculate');
});