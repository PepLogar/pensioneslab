import {sample,crisisFactor} from './sampling.js';
import {career} from './trial-analysis.js';
import {contracts,drawdown,rates} from './payout-options.js';
import {personalFactor,personalSurvival} from '../model-current-v10.js';

export const strategies={fixed:'Fija de la carrera',auto:'Agotar al plazo en la base',percent:'Porcentaje del saldo',gain:'Solo rendimientos',smooth:'Rendimientos a doce meses',liquid:'Rendimientos con caja',
  adaptive:'Adaptable',reserve:'Reserva heredable',life:'Vitalicia pura',guarantee:'Vitalicia garantizada',split:'Capital dividido'};
export function wilson(k,n){
  if(!n)return [null,null];
  const z=1.95996398454,p=k/n,d=1+z*z/n,m=(p+z*z/(2*n))/d,h=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/d;
  return [k===0?0:100*(m-h),k===n?100:100*(m+h)];
}
const quantiles=v=>{
  v.sort((a,b)=>a-b);
  return [.05,.25,.5,.75,.95].map(x=>v.length?v[Math.ceil(x*v.length)-1]:null);
};
const pct=(k,n)=>n?100*k/n:null;
const mean=(k,n)=>n?k/n:null;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function ledger(kind,c,p,capital,target,contract){
  const fraction=kind==='split'?c.lifeShare/100:['life','guarantee'].includes(kind)?1:0;
  const annuity=capital*fraction*(kind==='guarantee'?contract.protectedAnnual:contract.annual)/12;
  const initial=capital*(1-fraction);
  return {kind,cash:0,annuity,initial,balance:initial,paid:0,deficit:0,pv:0,months:0,first:null,empty:null,
    request:kind==='auto'&&capital?drawdown({...c,withdrawal:0},capital,rates(c,'retired',141-c.end)).sustainable:target,contractGap:0,miss:false,guaranteed:kind==='guarantee'?12*c.guarantee:0};
}
function half(s,c,p,rate,index,target,baseline){
  const month=index*6;
  if(index%2===0){
    s.start=s.balance;s.income=0;s.yearGap=0;s.yearLow=false;
    if(s.kind==='percent')s.request=s.balance*p.percent/1200;
    if(s.kind==='adaptive'){
      const proposed=s.balance*p.percent/1200;
      const bounded=clamp(proposed,s.request*(1-p.cut/100),s.request*(1+p.raise/100));
      s.request=clamp(bounded,p.floor,p.ceiling);
    }
  }
  const growth=(1+rate)**(1/12);
  for(let j=1;j<=6;j++){
    const t=month+j,inTerm=t<=12*c.term;
    let ask=inTerm?s.request:0;
    if(s.kind==='life'||s.kind==='guarantee')ask=0;
    if(s.kind==='gain'||s.kind==='split')ask=0;
    s.balance*=growth;
    if(s.kind==='gain'||s.kind==='split')ask=t%12===0?Math.max(0,s.balance-s.start):0;
    const available=s.kind==='reserve'?Math.max(0,s.balance-p.reserve):s.balance;
    let paid=Math.min(available,ask);
    if(s.kind==='smooth'||s.kind==='liquid'){
      if(t%12===0){
        const gain=Math.max(0,s.balance-s.start);
        s.cash+=gain;s.balance-=gain;
      }
      ask=0;
      paid=s.kind==='smooth'?Math.min(s.cash,s.instalment??0):Math.min(s.cash,target);
      s.cash-=paid;
      if(t%12===0)s.instalment=s.cash/12;
    }else s.balance-=paid;
    // The automatic base path uses backward reserves. Match its annual balances
    // without forcing a depleted account on stochastic paths.
    if(s.kind==='fixed'&&baseline&&inTerm){
      paid=target;
      if(t%12===0)s.balance=baseline.years[Math.floor(index/2)][2];
    }
    if(s.initial>0&&s.balance+s.cash<.005&&s.empty===null&&!(s.kind==='fixed'&&baseline&&target>0&&t<12*c.term)){s.empty=t;s.balance=0;}
    if(ask-paid>=.005){s.contractGap+=ask-paid;s.miss=true;}
    const income=paid+s.annuity;
    s.paid+=income;s.income+=income;
    const need=(p.scope==='life'||inTerm)?target:0;
    const gap=Math.max(0,need-income);
    if(gap>=.005){
      s.yearGap+=gap;s.yearLow=true;
      s.first??=t;s.months++;s.deficit+=gap;
      s.pv+=gap/(1+c.discount/100)**(t/12);
    }
  }
}
function bucket(c,kind,n){
  return {kind,c,annual:Array.from({length:n},()=>({balances:[],income:0,alive:0,empty:0,low:0,withMoney:0,current:0,cumulative:0,annuity:0,gap:0})),
    gap:0,months:0,pv:0,first:0,short:0,empty:0,ageEmpty:0,paid:0,heritage:0,terminal:0,
    missed:0,unpaid:0,bequest:0,alive:0,guarantee:0,mid:0,initial:0,early:0,reserveFail:0};
}
function settle(b,s,w,dead,c,p,t){
  b.paid+=s.paid*w;b.months+=s.months*w;b.gap+=s.deficit*w;b.pv+=s.pv*w;
  if(s.first){b.short+=w;b.first+=(c.end+Math.floor((s.first-1)/12))*w;}
  if(s.empty){
    b.empty+=w;b.ageEmpty+=(c.end+Math.floor((s.empty-1)/12))*w;
    if(s.empty<c.term*12)b.early+=w;
  }
  if(s.miss)b.missed+=w;
  b.unpaid+=w*s.contractGap;
  if(s.kind==='reserve'&&s.balance+.005<p.reserve)b.reserveFail+=w;
  if(dead){
    const guarantee=Math.max(0,s.guaranteed-t)*s.annuity;
    b.heritage+=w*(s.balance+s.cash);b.guarantee+=w*guarantee;
    if(s.balance+s.cash+guarantee>=.005)b.bequest+=w;
  }else{b.terminal+=w*(s.balance+s.cash);b.alive+=w;}
}
export async function retirement(cases,p,progress=()=>true){
  if(p.floor>p.ceiling||!Object.hasOwn(strategies,p.strategy))throw Error('Revisa la estrategia y los límites de retirada.');
  const N=p.count,kinds=[...new Set(['fixed',p.strategy])];
  const jobs=new Map(cases.map(c=>{
    const n=p.age-c.end+1;
    return [c,{contract:contracts(c,1,personalFactor,personalSurvival),n,b:kinds.map(k=>bucket(c,k,n)),
      pair:[0,0,0,0,0,0],target:0}];
  }));
  let state=(p.seed^0x9e3779b9)>>>0,u=0;
  const data=await sample(cases,p,progress,(i,c,capital,path,target,base)=>{
    if(c===cases[0]){state=(Math.imul(state,1664525)+1013904223)>>>0;u=(state+.5)/4294967296;}
    const job=jobs.get(c),{contract,n,b,pair}=job;
    job.target=target;
    const accounts=kinds.map(k=>ledger(k,c,p,capital,target,contract));
    const baseline=!p.goal&&!c.withdrawal&&n>=c.term&&(p.market==='constant'||(!p.volatility&&p.market!=='crisis'))?base:null;
    let survival=1;
    for(let h=0;h<n*2;h++){
      const y=Math.floor(h/2),step=contract.steps[h];
      const next=p.mortality==='fixed'?1:p.mortality==='joint'?Number(u<step.s-step.d):Math.max(0,step.s-step.d);
      const death=survival-next,last=h===2*n-1;
      for(const [j,s] of accounts.entries()){
        const a=b[j],priorEmpty=s.empty;
        if(!h&&s.initial>0)a.initial++;
        half(s,c,p,path[y],h,target,baseline);
        if(!priorEmpty&&s.empty)a.annual[y].cumulative+=survival;
        if(death>0)settle(a,s,death,true,c,p,(h+1)*6);
        if(last&&next>0)settle(a,s,next,false,c,p,(h+1)*6);
        if(h%2===1&&next>0){
          const row=a.annual[y];row.alive+=next;row.income+=s.income*next/12;
          row.balances.push(s.balance+s.cash);
          row.annuity+=next*s.annuity;row.gap+=s.yearGap*next/12;
          if(s.yearLow)row.current+=next;
          if(s.empty)row.empty+=next;
          if(s.first)row.low+=next;
          if(s.balance+s.cash>=.005)row.withMoney+=next;
        }
      }
      const w=death+(last?next:0);
      if(w>0&&accounts.length===2){
        const [a,d]=accounts;
        pair[0]+=w*Number(d.paid>a.paid+.005);pair[1]+=w*Number(a.paid>d.paid+.005);
        pair[2]+=w*Number(d.balance+d.cash>a.balance+a.cash+.005);
        pair[3]+=w*Number(!!d.first&&!!a.first);pair[4]+=w*Number(!!d.first&&!a.first);pair[5]+=w*Number(!d.first&&!!a.first);
      }
      survival=next;
      if(!survival)break;
    }
    if(i+1===N/2)for(const a of b)a.mid=a.short;
  });
  if(!data)return null;
  const sheets={
    Estrategias:[['Carrera','Estrategia','Cobro esperado €','Herencia cuenta €','Garantías pendientes al fallecer €','Saldo supervivientes por participante €','Fallece con legado %','Retirada prevista incumplida %','Retiradas pendientes €','Reserva incumplida %']],
    Suficiencia:[['Carrera','Estrategia','Objetivo cuenta €/mes','Brecha esperada €','VA brecha €','Meses insuficientes esperados','Edad media primer déficit si ocurre','Con déficit %','Agotan en vida %','Agotan antes del plazo %','Edad media si agotan']],
    Supervivencia:[['Carrera','Estrategia','Edad al cierre','Vivos %','Vivos con cuenta agotada %','Déficit previo entre vivos %','Con saldo entre vivos %','Ingreso medio total de vivos €/mes','Meta €/mes','Vivos observados o equivalentes','Agotamiento acumulado del total %','Déficit este año entre vivos %','Externa €/mes','Vitalicia €/mes','Cuenta €/mes','Insuficiencia media €/mes']],
    RiesgoEdad:[['Carrera','Estrategia','Edad','Saldo P5 €','P25 €','P50 €','P75 €','P95 €','Saldo base fija €']],
    Precision:[['Carrera','Estrategia','Con déficit','N','Frecuencia %','Wilson bajo %','Wilson alto %','Primera mitad %','Cambio pp','Lectura']],
    Comparacion:[['Carrera','Alternativa frente a fija','Cobra más %','Cobra menos %','Mayor saldo %','Ambas insuficientes %','Solo alternativa insuficiente %','Solo fija insuficiente %']],
    Crisis:[['Año','Factor adicional','Etapa']],
    Parametros:[['Control','Valor'],...Object.entries(p)]};
  for(const [c,{b,pair,target,n}] of jobs){
    const fixed=drawdown({...c,withdrawal:target,explicit:!!p.goal||!!c.withdrawal},career(c).summary['Capital €'],rates(c,'retired',141-c.end));
    const external=p.goal?p.base:0;
    if(b.length>1)sheets.Comparacion.push([c.title,strategies[p.strategy],...pair.map((k,i)=>i>=3&&!target?null:pct(k,N))]);
    for(const a of b){
      const key=[c.title,strategies[a.kind]],risk=target>0?pct(a.short,N):null;
      const count=a.short,weighted=p.mortality==='weighted';
      const constant=p.mortality!=='joint'&&(!p.volatility||['constant','crisis'].includes(p.market));
      const ci=constant||weighted||!target?[null,null]:wilson(count,N);
      const account=a.initial>0;
      sheets.Estrategias.push([...key,a.paid/N,a.heritage/N,a.guarantee/N,a.terminal/N,pct(a.bequest,N),
        ['life','guarantee','gain','smooth','liquid','split'].includes(a.kind)||(!target&&a.kind==='fixed')?null:pct(a.missed,N),a.unpaid/N,a.kind==='reserve'?pct(a.reserveFail,N):null]);
      sheets.Suficiencia.push([...key,target,a.gap/N,a.pv/N,a.months/N,mean(a.first,a.short),risk,
        account?pct(a.empty,N):null,account?pct(a.early,N):null,mean(a.ageEmpty,a.empty)]);
      sheets.Precision.push([...key,target?count:null,N,risk,...ci,target?pct(a.mid,N/2):null,target?risk-pct(a.mid,N/2):null,
        !target?'Sin objetivo positivo':constant?'Determinista, sin intervalo':weighted?'Casos equivalentes, sin Wilson':Math.min(count,N-count)<5?'Pocos casos en una cola':'Frecuencia simulada']);
      let cumulative=0;
      a.annual.forEach((v,y)=>{
        const id=[...key,c.end+y];cumulative+=v.cumulative;
        sheets.RiesgoEdad.push([...id,...quantiles(v.balances),fixed.years[y][2]]);
        sheets.Supervivencia.push([...id,pct(v.alive,N),account?pct(v.empty,N):null,target?pct(v.low,v.alive):null,pct(v.withMoney,v.alive),
          v.alive?external+v.income/v.alive:null,p.scope==='life'||y<c.term?p.goal||target:null,v.alive,
          account?pct(cumulative,N):null,target&&(p.scope==='life'||y<c.term)?pct(v.current,v.alive):null,
          v.alive?external:null,mean(v.annuity,v.alive),mean(v.income-v.annuity,v.alive),mean(v.gap,v.alive)]);
      });
    }
  }
  if(p.market==='crisis')for(let t=0;t<p.duration+p.reboundYears;t++){
    const year=p.crisisYear+t;sheets.Crisis.push([year,crisisFactor(year,p),p.stage]);
  }
  return {data,sheets};
}
