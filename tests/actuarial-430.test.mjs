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
import {comparison,brief,tabText} from '../src/domain/report.js';
test('Cada alternativa asigna la prima una sola vez',()=>{
 for(const lifeShare of [0,50,100]){
   const r=compare({lifeShare});
   for(const [,premium,account] of r.allocations)near(premium+account,240000);
   near(r.allocations.at(-1)[2],240000*(1-lifeShare/100));
   near(r.review['Retiradas · capital inicial €'],240000);
 }
});
test('Objetivos independientes, pérdida total y ausencia de objetivo positivo',async()=>{
 const a={...c,title:'a',rank:75,mode:'fixed',pause:35,gap:0,part:55,hours:100,cap:61214.4,floor:30000,rate:20,target:50,extra:0,sequence:'custom',drawRates:'-100'};
 const p={count:100,seed:123,volatility:15,stage:'both',age:90};
 const [z]=await sample([a],p);
 assert.equal(z[9],null);assert.equal(z[10],100);assert.equal(z[11],100);
 const [x]=await sample([a],{...p,goal:800,base:300});
 assert.equal(x[2],500);assert.equal(x[9],100);
 const [zero]=await sample([{...a,target:0}],p);
 assert.equal(zero[5],0);assert.equal(zero[9],null);
 assert.deepEqual(await sample([a],p),await sample([a],p));
});
test('Media ponderada, recaída posterior y confirmación de dos años',()=>{
 const rows=Object.fromEntries([11,9,11,9,9].map((debtReal,i)=>[2029+i,{debtReal,pension:i===1?2000:1500,retirees:i===1?10:20}]));
 const ref=Object.fromEntries(Object.keys(rows).map(y=>[y,{debtReal:10}]));
 const a=periodMetrics(rows,2030,2030,ref,{},2);
 assert.equal(a.stableBack,2030);assert.equal(a.relapse,2031);assert.equal(a.stableEnd,null);assert.equal(a.confirmed,null);
 const b=periodMetrics(rows,2030,2031,ref,{});near(b.pension,1750);near(b.weighted,5000/3);
 const full=periodMetrics(rows,2030,2033,ref,{},2);assert.equal(full.confirmed,2032);assert.equal(full.stableEnd,2032);
});
test('Informe comparativo, copia tabulada y formato anterior',()=>{
 const job={rows:{2050:{pension:1500,flow:45}},label:'D'},ref={rows:{2050:{pension:1700,flow:0}},label:'R'};
 const grid=comparison(job,ref,2050);
 assert.equal(grid[3][3],-200);assert.equal(grid.at(-1)[3],45);assert.ok(tabText(grid).includes('\t-200'));
 assert.equal(brief([['Pensión','texto'],['Parámetros reproducibles','anexo']]).length,1);
 assert.equal(compatibility({version:'actuarial-4.2.29',format:3},'actuarial-4.2.30'),'recalculate');
});