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
test('Contrato cumplido y 192 meses posteriores insuficientes',async()=>{
 const b=await run();const row=b.Suficiencia[1];
 near(row[3],96000);near(row[5],192);near(row[6],75);near(b.Estrategias[1][7],0);
 for(const age of [70,74])near((await run({age})).Suficiencia[1][3],0);
 near((await run({scope:'term'})).Suficiencia[1][3],0);
});
test('Cuenta vacía, pérdida total y retirada con reserva',async()=>{
 const [v]=await sample([{...a,target:0}],p);
 assert.equal(v[14],100);assert.equal(v[10],0);
 const b=await run({strategy:'reserve'});near(b.Estrategias[2][5],30000*1.025**16);
 const loss=await run({market:'crisis',drop:100,duration:1});near(loss.Suficiencia[1][8],100);
});
test('Supervivencia, herencia y saldos sin duplicar, garantía pendiente',async()=>{
 const person={...a,gross:0,fee:0,guarantee:10};
 for(const mortality of ['weighted','joint']){
  const b=await run({mortality,strategy:'guarantee',goal:320},person);
  const x=b.Estrategias[1],y=b.Estrategias[2];
  near(x[2]+x[3]+x[5],career(person).summary['Capital €']);
  near(y[3],0);near(y[5],0);assert.ok(y[4]>=0);
  assert.ok(b.Supervivencia[26][3]<100);
 }
});
test('Persistencia cero, calendario común, estrategias y Wilson',async()=>{
 const q={...p,volatility:18};
 assert.deepEqual(await sample([a],q),await sample([a],{...q,market:'persistent'}));
 const crisis={...p,market:'crisis'};
 near(crisisFactor(2066,crisis)*crisisFactor(2067,crisis),.7);
 near(crisisFactor(2068,crisis)*crisisFactor(2069,crisis),1.2);
 for(const strategy of ['gain','percent','adaptive','split','life']){
   const b=await run({strategy});assert.equal(b.Comparacion.length,2);
   assert.ok(b.Estrategias[2][5]>=0);
 }
 assert.ok(wilson(0,100)[1]>3);assert.equal(wilson(100,100)[1],100);
 assert.equal(await retirement([a],p,()=>false),null);
 assert.equal(compatibility({version:'actuarial-4.2.30',format:4},'actuarial-4.2.31'),'recalculate');
});
test('Sin meta se respeta el cierre automático y el desglose de ingresos',async()=>{
 const b=await run({goal:0,base:0,strategy:'auto',market:'constant'});
 near(b.RiesgoEdad[10][5],0);near(b.Supervivencia[10][10],100);
 near(b.Suficiencia[1][9],0);
 for(const r of b.Supervivencia.slice(1))near(r[7],r[12]+r[13]+r[14]);
 const d=await run({strategy:'life',mortality:'weighted'});
 assert.equal(d.Precision[2][5],null);
 assert.ok(d.Supervivencia[27][13]>0);
});
