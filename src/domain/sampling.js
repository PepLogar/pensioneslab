import {drawdown,rates} from './payout-options.js';
import {career} from './trial-analysis.js';

// One shock per calendar year and path, shared across all strategies.
function normal(seed){
  let x=seed>>>0;
  const u=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return (x+.5)/4294967296;};
  return ()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
}
export function crisisFactor(year,p){
  const t=year-p.crisisYear;
  if(p.market!=='crisis'||t<0)return 1;
  if(t<p.duration)return (1-p.drop/100)**(1/p.duration);
  return t<p.duration+p.reboundYears?(1+p.rebound/100)**(1/p.reboundYears):1;
}
export async function sample(cases,p,progress=()=>true,observe=null){
  const {count,seed,volatility,stage,age,goal=0,base=0}=p;
  const rho=p.market==='persistent'?p.rho/100:0;
  if(![goal,base].every(x=>Number.isFinite(x)&&x>=0&&x<=100000)||!cases.length||![100,500,1000,5000,10000].includes(count)||!Number.isInteger(seed)||seed<0||seed>4294967295||
    !(volatility>=0&&volatility<=80)||!['both','work','retired'].includes(stage)||
    !Number.isInteger(age)||age>140||cases.some(c=>age<c.end))throw Error('Revisa la semilla, la volatilidad y la edad. Debe alcanzar todas las jubilaciones.');
  const rand=normal(seed),sigma=p.market==="constant"||p.market==="crisis"?0:volatility/100;
  const jobs=cases.map(c=>{
    const capital=career(c).summary['Capital €'],work=rates(c,'work',c.end-c.start),retired=rates(c,'retired',141-c.end);
    const capacity=drawdown(c,capital,retired).sustainable;
    const target=goal>0?Math.max(0,goal-base):c.withdrawal||capacity;
    return {capital,c,work,retired,target,capacity,early:0,loss:0,values:[],empty:0,missed:0};
  });
  for(let i=0;i<count;i++){
    let z=0;
    const shocks=Array.from({length:200},(_,j)=>{
      z=j?rho*z+Math.sqrt(1-rho*rho)*rand():rand();
      return Math.exp(sigma*z-.5*sigma*sigma)*crisisFactor(2026+j,p);
    });
    for(const job of jobs){
      const {c,work,retired,target}=job;
      const path=(values,year,part)=>(!sigma&&p.market!=="crisis")||stage!==part&&stage!=='both'?values:
        values.map((v,j)=>(1+v)*shocks[year+j-2026]-1);
      const net=path(work,c.year,'work');
      let capital=0;
      const rows=job.rows??=career(c).rows;
      rows.forEach((row,j)=>{
        const half=Math.sqrt(1+net[j]);
        const cash=(row[4]+row[5])/2;
        capital=(capital*half+cash)*half+cash;
      });
      const unchanged=!sigma&&p.market!=="crisis";
      if(unchanged||stage==="retired")capital=job.capital;
      const n=age-c.end+1;
      const pathRates=path(retired,c.year+work.length,'retired').slice(0,n);
      const r=drawdown({...c,term:Math.min(c.term,n),withdrawal:!goal&&unchanged&&!c.withdrawal&&n>=c.term?0:target,explicit:!!goal||!!c.withdrawal||!unchanged||n<c.term},capital,pathRates);
      observe?.(i,c,capital,pathRates,target,r);
      job.values.push([capital,r.years.at(-1)[2],r.total,Math.max(0,target*12*Math.min(n,c.term)-r.total)]);
      if(!capital)job.blank=(job.blank||0)+1;
      if(capital>0&&r.emptyMonth!==null){
        job.empty++;
        if(r.emptyMonth<c.term*12)job.early++;
      }
      if(capital-r.total-r.years.at(-1)[2]>=.005)job.loss++;
      if(r.missed)job.missed++;
    }
    if(i%20===19){
      await new Promise(resolve=>setTimeout(resolve,0));
      if(!progress(i+1))return null;
    }
  }
  return jobs.flatMap(({c,values,empty,missed,target,early,loss,capacity,blank=0})=>['Capital al jubilarse','Saldo heredable','Cobrado','Falta'].map((name,k)=>{
    const v=values.map(row=>row[k]).sort((a,b)=>a-b);
    return [c.title,name,target,...[.05,.25,.5,.75,.95].map(p=>v[Math.ceil(count*p)-1]),100*empty/count,target>0?100*missed/count:null,
      100*early/count,100*loss/count,capacity,
      target>0?(target<=capacity+.000001?'Cubierto en la base':'Supera la capacidad base'):
      goal>0?'Cubierto por la renta externa':'Sin objetivo positivo evaluable',100*blank/count];
  }));
}
