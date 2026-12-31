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
import {retirement,wilson} from '../src/domain/retirement-risk.js';
import {crisisFactor} from '../src/domain/sampling.js';
const a={...c,title:'a',rank:75,mode:'fixed',pause:35,gap:0,part:55,hours:100,cap:61214.4,floor:30000,rate:20,target:50,extra:0,term:10};
const p={count:100,seed:123,volatility:0,stage:'both',age:90,goal:800,base:300,scope:'life',mortality:'fixed',strategy:'fixed',market:'independent',rho:0,percent:4,cut:10,raise:5,floor:0,ceiling:2000,reserve:30000,crisisYear:2066,duration:2,drop:30,reboundYears:2,rebound:20};
const run=async(x={},person=a)=>(await retirement([person],{...p,...x})).sheets;
import {salaryTrial} from '../src/domain/salary-trials.js';
import {allocate,partition,contrast,inequality,summarize} from '../src/domain/distribution.js';
const options={year:2050,origin:3,path:'stable',shift:2,start:40,length:5,hours:50,discount:2,goal:1200,width:5,bins:'ten',rank:'last'};
const close=(x,y)=>assert.ok(Math.abs(x-y)<Math.max(.005,Math.abs(y)*1e-10),x+' frente a '+y);
test('Desglose opcional, movilidad y conservación de cuentas',()=>{
 const cfg=salaryTrial(DEFAULT_CONFIG),r=simulate(cfg,{distribution:true});
 const ledger=allocate(r,options),rows=ledger.years.at(-1).rows,t=r.years[24];
 const m=summarize(rows);
 near(m.pension,t.averagePensionAnnual/12);
 near(m.public+m.private+m.extraRent,m.pension);
 near(m.public,m.legacy+m.payg+m.ndc);
 assert.ok(rows.every(v=>v.origin>3||v.route===0));
 for(const v of rows)close(v.dues,v.publicFlow+v.route+v.credits);
 for(const width of [1,5,10]){
   const groups=partition(rows,{...options,width});
   close([...groups.values()].reduce((s,g)=>s+summarize(g).route*1e6,0),t.fundedContributions);
 }
 for(const path of ['up','down','gap','part','late','early','custom']){
   const q=allocate(r,{...options,path,year:2031}).years.at(-1).rows;
   const k=q.find(v=>v.birth===1991&&v.origin===3);
   if(path==='up')assert.equal(k.last,5);
   if(path==='gap'){near(k.workers,0);assert.ok(k.cumRoute>=0);}
   close(summarize(q).dues*1e6,r.years[5].retirementContributions);
 }
 assert.equal(contrast(m.pension,m.pension,'diff'),0);
 assert.equal(contrast(1,0,'pct'),null);
});
test('Desigualdad ponderada y ausencia de pensionistas',()=>{
 const x=inequality([{retired:1,pensionSum:12000},{retired:1,pensionSum:36000}],'pension');
 near(x[0],2000);near(x[5],.25);near(x[6],15);
 assert.equal(summarize([{retired:0,people:1}]).pension,null);
});
test('El rendimiento realizado se conserva en caja hasta el pago',async()=>{
 const annual=await run({strategy:'gain',goal:400,age:65});
 near(annual.Suficiencia[2][5],11);
 for(const strategy of ['smooth','liquid']){
   const z=await run({strategy,goal:400,age:65});
   near(z.Estrategias[2][2]+z.Estrategias[2][5],annual.Estrategias[2][2]+annual.Estrategias[2][5]);
   near(z.Estrategias[2][2],strategy==='smooth'?0:100);
 }
 assert.equal(compatibility({version:'actuarial-4.2.31',format:4},'actuarial-4.2.32'),'recalculate');
});