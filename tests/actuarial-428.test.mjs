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
test('Plazo independiente, cobertura y prima financiada',()=>{
  const a=compare({}),b=compare({term:60});
  assert.equal(a.rows.length,b.rows.length);
  assert.deepEqual(a.quote.slice(0,3),b.quote.slice(0,3));
  for(const q of a.quote.slice(0,4))near(q[2]+q[3],240000);
  near(a.rows[35][12]+a.rows[35][16],a.quote[0][2]);
  near(a.quote[0][1],952.034605221675);
  const x=compare({guarantee:0,refund:0,lifeShare:100});
  for(const i of [1,2,5])near(x.quote[0][1],x.quote[i][1]);
  const y=compare({lifeShare:0});
  near(y.quote[4][1],y.quote[5][1]);
});
test('Secuencia invertida, retiradas y escenario constante',()=>{
  const x={...c,sequence:'retire',withdrawal:1000,term:2};
  const a=rates(x,'retired',2),b=rates({...x,reverse:true},'retired',2);
  const s=drawdown(x,200000,a),t=drawdown(x,200000,b);
  assert.ok(s.years[1][2]<t.years[1][2]);
  near(drawdown({...x,withdrawal:0},200000,b).years[1][2],0);
  assert.deepEqual(a,rates({...x,sequence:'custom',drawRates:'-20;25'},'retired',2));
  assert.throws(()=>rates({...x,sequence:'custom',drawRates:'-105'},'retired',2));
  const example={...c,rank:75,mode:'fixed',pause:35,gap:0,part:55,hours:100,cap:61214.4,floor:30000,rate:20,target:50,extra:0};
  near(career(example).summary['Capital €'],56204.3806689947);
});
test('Dominancia, equivalencia exacta y datos ausentes',()=>{
  const e=[[10,5],[11,4],[12,7],[11,4],[12,null]].map(([p,d],i)=>({name:String(i),row:{p,d}}));
  e.push({name:'5'});
  const a=frontier(e,[['p',1],['d',-1]]);
  assert.deepEqual(a.map(s=>s.state),['Dominada','Frontera','Frontera','Frontera','Sin datos suficientes','Pendiente']);
  assert.equal(a[1].peers,'3');
});
test('Ocho alteraciones aisladas y descuento generacional',()=>{
  const run=simulate(DEFAULT_CONFIG),groups=Object.fromEntries(run.years.map(p=>[p.year,null]));
  const d={groups,rows:compactTrial(run,undefined,true),cohorts:generations(run,2)};
  assert.ok(audit(d,DEFAULT_CONFIG,2));
  for(const k of ['ratio','years','burden','debt','base','excludingExtra']){
    const x=structuredClone(d);x.rows[2050][k]+=123;assert.throws(()=>audit(x,DEFAULT_CONFIG,2));
  }
  const bad=structuredClone(d);
  for(const row of Object.values(bad.rows))row.breach=row.breach===2030?2031:2030;
  assert.throws(()=>audit(bad,DEFAULT_CONFIG,2),/semáforo/);
  for(const k of [9,19]){
    const x=structuredClone(d);x.cohorts.find(g=>g[0]===1980)[k]+=1000;assert.throws(()=>audit(x,DEFAULT_CONFIG,2));
  }
});