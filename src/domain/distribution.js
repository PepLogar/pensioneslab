import {affected as targeted,windowFor,careerTerms,event,checkLife,summarizeLife} from './life-path.js';
import {calibration,earnings,move} from './age-salary.js';
// Conditional allocation of national cohort ledgers. No synthetic cell feeds the engine.
const sum=v=>v.reduce((a,b)=>a+b,0);
const weights=(v,fallback)=>{
  const n=sum(v);
  return n>0?v.map(x=>x/n):fallback;
};
const ratio=(a,b)=>b>0?a/b:null;
export const metrics={
 pension:'Pensión total €/mes',public:'Pública €/mes',legacy:'Anterior €/mes',payg:'Reparto nuevo €/mes',
 ndc:'Nocional €/mes',private:'Privada ordinaria €/mes',extraRent:'Privada adicional €/mes',initial:'Pensión al alta €/mes',
 award:'Capital al alta €',salary:'Salario representativo €',base:'Base representativa €',people:'Población de cierre',
 workers:'Cotizantes equivalentes',retired:'Pensionistas equivalentes',dues:'Cuotas M€',route:'Desvío ordinario M€',
 publicFlow:'Reparto corriente M€',credits:'Créditos nocionales M€',saving:'Ahorro adicional M€',
 own:'Saldo individual M€',pool:'Reserva colectiva M€',opening:'Fondo inicial M€',gain:'Rendimiento neto imputado M€',loss:'Pérdida por reestructuración M€',other:'Reasignación y ajustes M€',unclaimed:'Pagos fuera de la media M€',extraStock:'Del fondo, adicional M€',
 rights:'Derechos públicos M€/año',notional:'Saldo nocional M€',inherit:'Herencias M€',balance:'Saldo de flujos M€',
 pv:'VA de flujos desde 2027 M€',cum:'Flujos desde 2027 M€',cumRoute:'Desvío desde 2027 M€',
 missing:'Complemento hipotético M€/año',below:'Bajo meta %',exposure:'Años de desvío, media por perfil'
};
export const labels={stable:'Sin movilidad',sample:'Movilidad estadística experimental',up:'Ascenso',down:'Descenso',gap:'Interrupción',part:'Jornada parcial',late:'Entrada tardía',early:'Salida anticipada',custom:'Cambio personalizado'};
const ten=Array.from({length:10},(_,i)=>i);
const equal=ten.map(()=>.1);
function profile(i,age,o){
  if(o.scope35==='read')return {rank:i,h:1};
  const affected=targeted(o,i);
  const start=o.start,end=start+o.length;
  let dest=o.origin-1;
  if(age>=start){
    const shift=o.path==='custom'?o.shift:o.path==='up'?2:o.path==='down'?-2:0;
    dest=Math.max(0,Math.min(9,dest+shift));
  }
  // Exchange ranks without duplicating a bin. All history remains with the origin.
  const rank=o.scope35==='all'?i:affected?dest:i===dest?o.origin-1:i;
  const stopped=affected&&((o.path==='gap'&&age>=start&&age<end)||(o.path==='late'&&age<start)||(o.path==='early'&&age>=start));
  return {rank,h:stopped?0:affected&&o.path==='part'&&age>=start?o.hours/100:1};
}
const million=1e6;
const amounts=['opening','gain','loss','other','unclaimed','dues','route','publicFlow','credits','saving','own','pool','extraStock','rights','notional','inherit','balance','cum','pv','cumRoute','missing'];
function groupRows(g,b,t,history,o,curve,openingCurve,rate,lossRate,trace){
  const modern=o.life==='on';
  const bands=t.distributionBands.deciles;
  const age=t.year-b;
  const revised=!!curve;
  if(revised&&history[0].old==null){
    const pre=ten.map(()=>0);
    const limits=ten.map(i=>windowFor(o,i));
    for(let y=modern?Math.min(22,o.entry):22;y<=Math.min(modern?Math.max(65,o.leave):65,2026-b);y++){
      const before=o.path==='sample'?move(history,b,y,o):ten.map(i=>profile(i,y,o));
      if(modern){
        const prev=careerTerms(openingCurve,openingCurve.bands,y,b,before,o,true);
        prev.forEach((v,i)=>{if(targeted(o,i)||(y>=22&&y<=65))pre[i]+=v.base;});
        if(trace)prev.forEach((v,i)=>{
          if(y>=limits[i].entry&&y<=limits[i].leave)trace[i].push(event(b+y,v));
        });
      }else before.forEach(({rank,h},i)=>{pre[i]+=earnings(openingCurve.at(y)[rank],h,openingCurve.bands).base;});
    }
    const shares=o.prior==='career'?weights(pre,equal):equal;
    if(modern&&o.prior==='career'&&!sum(pre)&&g.legacyPaid>0)
      throw Error('Sin bases previas para atribuir derechos de '+b+'. Revisa la carrera o selecciona derechos uniformes.');
    history.forEach((s,i)=>{s.old=shares[i];});
  }
  const positions=o.path==='sample'?move(history,b,age,o):ten.map(i=>profile(i,age,o));
  const terms=modern?careerTerms(curve,t.distributionBands,age,b,positions,o,false):revised?positions.map(({rank,h})=>earnings(curve.at(age)[rank],h,t.distributionBands)):null;
  const L=revised?history.map(s=>s.old):equal;
  const activity=modern?terms:positions;
  const jobs=weights(activity.map(v=>v.h),equal);
  if(modern&&((g.workerYears>0&&!activity.some(v=>v.h))||((g.contributions>0||g.additional>0)&&!terms.some(v=>v.base>0))))
    throw Error('Sin exposición para las cuotas o el empleo de '+b+' a los '+age+' años. Revisa las interrupciones.');
  if(trace){
    terms.forEach((v,i)=>trace[i].push(event(t.year,g.workerYears?v:{...v,h:0,pay:null,base:0,source:'Sin empleo en la cohorte'})));
  }
  const bases=revised?weights(terms.map(v=>v.base),jobs):weights(positions.map(({rank,h})=>bands[rank].base*h),jobs);
  const eligible=revised?terms.map(v=>v.excess):positions.map(({rank,h})=>h===1?bands[rank].weight:
    bands[rank].base>0?bands[rank].weight*Math.max(0,bands[rank].base*h-t.distributionBands.floorReal)/(bands[rank].excess||1):0);
  if(t.salaryBands&&g.diverted>0&&!sum(eligible))throw Error('Sin base elegible en '+b+' a los '+age+' años para el desvío previsto. Revisa la hipótesis.');
  const route=t.salaryBands?weights(eligible,bases):bases;
  const ordinary=ten.map(i=>route[i]*g.diverted);
  const residual=weights(ten.map(i=>Math.max(0,g.contributions*bases[i]-ordinary[i])),bases);
  const payg=g.contributions-g.diverted-g.credits;
  if(payg<-.005)throw Error('Cuota pública negativa en '+b);
  const adjust=g.scheduled?g.paid/g.scheduled:0;
  const legacy=(g.legacyPaid||0)*adjust,ndc=(g.ndcPaid||0)*adjust;
  const work=g.workerYears>0;
  for(const i of ten){
    const a=history[i];
    a.f+=ordinary[i];a.e+=g.additional*bases[i];a.n+=g.credits*residual[i];
    a.p+=payg*residual[i];a.years+=Number(ordinary[i]>0);
    if(work&&jobs[i]>0){
      a.last=positions[i].rank+1;a.rank+=a.last;a.count++;
      a.unknown=modern&&terms[i].pay===null;
      a.salary=modern?(terms[i].pay??0):terms?.[i].pay??bands[positions[i].rank].pay*positions[i].h;
      a.base=terms?.[i].base??bands[positions[i].rank].base*positions[i].h;
    }
  }
  const share=k=>weights(history.map(a=>a[k]),equal);
  const annual=revised&&o.assets==='annual';
  // Value opening stakes and half-year flows before allocating cohort exits.
  const exposed=(stock,flow)=>Math.max(0,stock*(1+rate-lossRate)+flow*(1+rate/2));
  const f=history.map((a,i)=>exposed(a.ordinary??0,ordinary[i]));
  const e=history.map((a,i)=>exposed(a.extra??0,g.additional*bases[i]));
  const F=annual?weights(f,share('f')):share('f'),E=annual?weights(e,share('e')):share('e'),P=share('p'),N=share('n');
  const raw=weights(history.map(a=>a.f+a.e),equal);
  const W=annual?weights(f.map((v,i)=>v+e[i]),raw):raw;
  return ten.map(i=>{
    const a=history[i],r=residual[i];
    const current=(payg*r+g.credits*r)+ordinary[i],saving=g.additional*bases[i];
    const publicPay=(g.paid-legacy-ndc)*P[i],extra=(g.extraPaid||0)*E[i];
    const privatePay=(g.claimPaid-(g.extraPaid||0))*F[i];
    const old=revised?legacy*L[i]:legacy/10;
    const pub=old+publicPay+ndc*N[i],benefit=pub+extra+privatePay;
    const flow=benefit+(g.privatePaid-g.claimPaid)*W[i]-current-saving;
    a.net+=flow;a.pv+=flow/(1+o.discount/100)**(t.year-2026);
    const retired=g.retireeYears/10;
    const total=(g.individual||0)+(g.collective||0),addon=g.extraAssets||0;
    const stock=(total-addon)*F[i]+addon*E[i];
    const side=g.extraIndividual||0;
    const own=annual?((g.individual||0)-side)*F[i]+side*E[i]:total?stock*(g.individual||0)/total:0;
    a.ordinary=(total-addon)*F[i];a.extra=addon*E[i];
    const split=(all,old=0,n=0)=>revised?(all-old-n)*P[i]+old*L[i]+n*N[i]:all*P[i];
    const opening=a.stock??0;a.stock=stock;
    const h=activity[i].h;
    const heads=modern&&h?g.workerYears*jobs[i]/h:g.workerYears*jobs[i];
    const salaried=modern&&terms[i].pay===null?0:heads;
    return {heads,salaried,birth:b,origin:i+1,last:a.last,avg:a.count?a.rank/a.count:0,earn:a.unknown?null:a.salary,
      people:(g.living||0)/10,workers:g.workerYears*jobs[i],retired,
      wageSum:salaried*a.salary,baseSum:heads*a.base,
      awards:g.awards/10,issued:(g.capital-g.extraCapital)*F[i]+g.extraCapital*E[i],
      initialSum:split(g.publicAnnual,g.oldAward,g.ndcAward)+g.privateAnnual*W[i],dues:current,route:ordinary[i],
      opening,credits:g.credits*r,publicFlow:payg*r,saving,own,pool:stock-own,extraStock:addon*E[i],
      notional:(g.notional||0)*N[i],rights:split(g.publicRights||0,g.oldRights,g.ndcRights),inherit:g.inherited*W[i],
      legacySum:old,paygSum:publicPay,ndcSum:ndc*N[i],publicSum:pub,privateSum:privatePay,
      extraRentSum:extra,pensionSum:benefit,unclaimed:(g.privatePaid-g.claimPaid)*W[i],
      balance:flow,pv:a.pv,cum:a.net,cumRoute:a.f,
      missing:Math.max(0,12*retired*o.goal-benefit),low:benefit<12*retired*o.goal?retired:0,
      exposure:a.years,exposureSum:a.years*(g.living||0)/10};
  });
}
function blank(){return ten.map(()=>({f:0,e:0,n:0,p:0,net:0,pv:0,years:0,last:0,rank:0,count:0,salary:0,base:0}));}
// Check the national ledger before trying to distribute it among ten identical windows.
export function checkCollective(run,o){
 if(o.scope35!=='all'||o.life!=='on')return;
 const bad=[],ages=new Set(),births=new Set();
 let total=0;
 for(const t of run.years){
  if(t.year<2027||t.year>o.year)continue;
  for(const [b,g] of Object.entries(t.generations)){
   const age=t.year-Number(b),amount=g.contributions+g.additional;
   const stopped=age<o.entry||age>o.leave||!profile(0,age,o).h;
   if(stopped&&g.workerYears>0||(stopped||age<o.firstDue)&&amount>0){
    bad.push(t.year);ages.add(age);births.add(+b);total+=amount;
   }
  }
 }
 if(!bad.length)return;
 const list=set=>[...set].sort((a,b)=>a-b).join(', ');
 throw Error('Intervención colectiva incompatible en '+bad[0]+'–'+bad.at(-1)+
  '. Generaciones: '+list(births)+'. Edades con empleo o cuotas sin asignar: '+list(ages)+
  '. Cuotas y ahorro afectados: '+(total/million).toLocaleString('es-ES',{maximumFractionDigits:2})+
  ' M€ acumulados. Revisa entrada, primera cuota, salida e interrupciones o elige «Solo perfiles».');
}

// Overlay a hypothetical career on the unmodified reference cohort. Never redistribute its money.
function profileOverlay(paths,o,curves,opening){
 paths.forEach(({trace},index)=>{
  const settings={...o,scope35:'all',seed:(o.seed+Math.imul(index,104729))>>>0};
  const state=blank(),updated=ten.map(()=>[]);
  const rows=trace.map(p=>new Map(p.map(v=>[v.year,v])));
  for(let year=Math.min(2027,o.birth+o.entry);year<=o.year;year++){
   const past=year<2027,age=year-o.birth;
   const c=past?opening:curves.get(year);
   if(!c||past&&age>o.leave)continue;
   const positions=o.path==='sample'?move(state,o.birth,age,settings):ten.map(i=>profile(i,age,settings));
   const terms=careerTerms(c,c.bands,age,o.birth,positions,settings,past);
   for(const i of ten){
    const original=rows[i].get(year);
    if(!past&&!original&&(age<o.entry||age>o.leave))continue;
    const job=event(year,terms[i]);
    if(past){updated[i].push(job);continue;}
    if(!original){
     updated[i].push({...job,missingGroup:true,hypothetical:true,source:job.h?'Empleo hipotético sin colectivo':'Interrupción sin colectivo',
       regular:job.base?null:0,additional:job.base?null:0,perWorker:job.base?null:0});
     continue;
    }
    const relative=job.base===0?0:original.base>0?job.base/original.base:null;
    const scale=v=>relative===0?0:relative==null||v==null?null:v*relative;
    updated[i].push({...original,...job,source:relative==null?'Empleo sin base comparable':!job.h&&age>=o.entry&&age<=o.leave?'Interrupción':job.source,regular:scale(original.regular),additional:scale(original.additional),perWorker:scale(original.perWorker)});
   }
  }
  trace.splice(0,trace.length,...updated);
 });
}
export function allocate(run,o,careersOnly=false){
  checkLife(o,careersOnly);
  checkCollective(run,o);
  const overlay=o.scope35==='profile'?o:null,curves=new Map();
  if(overlay){
   if(o.life!=='on'||['up','down','custom'].includes(o.path))throw Error('Solo perfiles requiere seguimiento y una trayectoria sin intercambio de deciles.');
   o={...o,scope35:'read',path:'stable',entry:22,firstDue:22,leave:65};
  }
  const paths=o.life==='on'?Array.from({length:+o.draws},()=>({trace:ten.map(()=>[]),state:blank()})):[];
  const history=new Map(),years=[],audit=[],fit=[];
  let openingCurve;
  for(const t of run.years){
    if(t.year<2027||t.year>o.year)continue;
    const rows=[];
    const curve=o.calibration&&o.calibration!=='legacy'?calibration(t,o):null;
    if(curve){
      if(overlay)curves.set(t.year,{...curve,bands:t.distributionBands});
      openingCurve??={...curve,bands:t.distributionBands};
      fit.push(...curve.report);
    }
    const exposure=t.fundedAssetsStart+(t.fundedContributions+t.fundedExtraContributions)/2;
    const rate=exposure?t.fundedInvestmentReturn/exposure:0;
    const lossRate=t.fundedAssetsStart?t.fundedRestructuringLoss/t.fundedAssetsStart:0;
    for(const [key,g] of Object.entries(t.generations)){
      const b=+key;
      if(careersOnly&&b!==o.birth)continue;
      if(!history.has(b))history.set(b,blank());
      const selected=paths.length&&b===o.birth;
      const main=groupRows(g,b,t,history.get(b),o,curve,openingCurve,rate,lossRate,selected?paths[0].trace:null);
      rows.push(...main);
      if(selected)paths.forEach(({state,trace},index)=>{
        const cfg={...o,seed:(o.seed+Math.imul(index,104729))>>>0};
        const block=index?groupRows(g,b,t,state,cfg,curve,openingCurve,rate,lossRate,trace):main;
        for(const i of ten){
          const v=block[i],last=trace[i].at(-1);
          const gain=(v.opening+(v.route+v.saving)/2)*rate,loss=v.opening*lossRate;
          const payments=v.privateSum+v.extraRentSum+v.unclaimed;
          const other=v.own+v.pool-v.opening-v.route-v.saving-gain+payments+v.inherit+loss;
          const flow={...v,gain,loss,payments,other,stock:v.own+v.pool};
          for(const k of ['dues','publicFlow','credits','route','saving','opening','gain','loss','payments','inherit','other','own','pool','stock'])last[k]=flow[k]/million;
          last.people=v.people;
          last.retired=v.retired;
          last.workers=v.workers;
          last.regular=v.heads>0?v.dues/v.heads:v.dues===0?0:null;
          last.additional=v.heads>0?v.saving/v.heads:v.saving===0?0:null;
          last.perWorker=v.heads>0?(v.dues+v.saving)/v.heads:v.dues+v.saving===0?0:null;
          last.noRetirees=v.retired===0;last.pension=ratio(v.pensionSum,v.retired*12);
          last.public=ratio(v.publicSum,v.retired*12);
          last.private=ratio(v.privateSum+v.extraRentSum,v.retired*12);
        }
      });
    }
    if(careersOnly)continue; // Single cohort for the optional matrix. No national totals.
    // The national engine reports net investment performance. Exposure weights
    // attribute it without creating individual returns or charging fees twice.
    const cap=sum(rows.map(v=>v.opening+(v.route+v.saving)/2));
    for(const v of rows){
      const w=cap?(v.opening+(v.route+v.saving)/2)/cap:0;
      v.gain=t.fundedInvestmentReturn*w;
      v.loss=t.fundedAssetsStart?t.fundedRestructuringLoss*v.opening/t.fundedAssetsStart:0;
      v.other=v.own+v.pool-v.opening-v.route-v.saving-v.gain+v.privateSum+v.extraRentSum+v.unclaimed+v.inherit+v.loss;
    }
    const checks={opening:t.fundedAssetsStart,gain:t.fundedInvestmentReturn,loss:t.fundedRestructuringLoss,
      inherit:t.fundedBequests,credits:t.notionalCredits,notional:t.notionalBalance,extraStock:t.extraFundedAssets,
      workers:t.workers,retired:t.retirees,dues:t.retirementContributions,route:t.fundedContributions,
      saving:t.fundedExtraContributions,publicSum:t.publicRetirementBenefits,
      assets:t.fundedAssets,privateTotal:t.fundedBenefits,people:sum(Object.values(t.generations).map(g=>g.living||0))};
    const totals=aggregate(rows);
    for(const [k,value] of Object.entries(checks)){
      const allocated=k==='assets'?totals.own+totals.pool:k==='privateTotal'?totals.privateSum+totals.extraRentSum+totals.unclaimed:totals[k];
      const delta=allocated-value;
      if(!Number.isFinite(delta)||Math.abs(delta)>Math.max(.005,Math.abs(value)*1e-10))throw Error('Descuadre '+t.year+' · '+k+' · '+delta);
      audit.push([t.year,k,value,allocated,delta]);
    }
    if(!Number.isFinite(totals.other)||Math.abs(totals.other)>Math.max(.005,Math.abs(t.fundedAssets)*1e-10))throw Error('Revisar el fondo por grupos en '+t.year+' · '+totals.other);
    audit.push([t.year,'other',0,totals.other,totals.other]);
    years.push({year:t.year,rows,pooled:t.fundedPooledBalances??null});
  }
  if(overlay){profileOverlay(paths,overlay,curves,openingCurve);o=overlay;}
  if(!overlay)for(const {trace} of paths)trace.forEach((path,i)=>{
   const {entry,leave}=windowFor(o,i);
   const seen=new Set(path.map(v=>v.year));
   for(let year=Math.max(2027,o.birth+entry);year<=Math.min(o.year,o.birth+leave);year++){
    if(!seen.has(year))path.push({year,h:null,rank:0,wage:null,base:null,source:'Sin fila colectiva',missingGroup:true});
   }
   path.sort((a,b)=>a.year-b.year);
  });
  if(careersOnly)return {careers:paths.map(v=>v.trace)};
  if(paths.length&&!paths[0].trace[o.origin-1].length)throw Error('Generación ausente del motor en la ventana elegida.');
  return {years,audit,fit,...(paths.length?{life:summarizeLife(paths.map(v=>v.trace[o.origin-1]),windowFor(o,o.origin-1)),
      careers:paths.map(v=>v.trace)}:{})};
}
function aggregate(rows){
  const out={};
  for(const r of rows)for(const k in r)out[k]=(out[k]??0)+r[k];
  return out;
}
export function summarize(rows){
  if(!rows.length)return {};
  const v=aggregate(rows),out={people:v.people,workers:v.workers,retired:v.retired};
  for(const k of amounts)out[k]=v[k]/million;
  for(const k of ['pension','public','legacy','payg','ndc','private','extraRent'])out[k]=ratio(v[k+'Sum'],12*v.retired);
  out.initial=ratio(v.initialSum,v.awards*12);out.award=ratio(v.issued,v.awards);
  out.salary=ratio(v.wageSum,v.salaried??v.workers);out.base=ratio(v.baseSum,v.heads??v.workers);
  out.below=ratio(v.low*100,v.retired);out.exposure=ratio(v.exposureSum,v.people);
  return out;
}
export function inequality(rows,measure){
  const values=rows.filter(r=>r[measure==='pension'?'retired':'people']>0).map(r=>{
    const n=measure==='pension'?r.retired:r.people;
    return [measure==='pension'?r.pensionSum/(12*n):r.own/n,n];
  }).sort((a,b)=>a[0]-b[0]);
  const count=sum(values.map(v=>v[1])),total=sum(values.map(([x,n])=>x*n));
  if(!count)return Array(9).fill(null);
  let cumulative=0,gini=0,top=0,zero=0;
  const q=[];
  for(const [x,n] of values){
    for(const p of [.1,.5,.9])if(q.length<3&&cumulative<p*count&&cumulative+n>=p*count)q.push(x);
    gini+=x*n*(2*cumulative+n-count);
    top+=x*Math.max(0,cumulative+n-Math.max(cumulative,count*.9));
    if(x===0)zero+=n;
    cumulative+=n;
  }
  return [total/count,...q,ratio(q[2],q[0]),ratio(gini,count*total),ratio(100*top,total),100*zero/count,count];
}

export function partition(rows,o){
  const map=new Map();
  for(const r of rows){
    const from=Math.floor(r.birth/o.width)*o.width;
    const rank=o.rank==='initial'?r.origin:o.rank==='average'?Math.round(r.avg):r.last;
    const col=!r.last?0:o.bins==='money'?(r.earn==null?o.limits.length+2:1+o.limits.filter(x=>r.earn>=x).length):
      o.bins==='five'?Math.ceil(rank/2):rank;
    const key=from+'|'+col;
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(r);
  }
  return map;
}
export function contrast(a,b,mode){
  if(mode==='alt')return a??null;
  if(mode==='ref')return b??null;
  if(!Number.isFinite(a)||!Number.isFinite(b))return null;
  if(mode==='pct')return b===0?null:100*(a-b)/Math.abs(b);
  return a-b;
}
export function columns(o){
  return ['Sin tramo',...(o.bins==='money'?[0,...o.limits].map((x,i)=>x+' a <'+(o.limits[i]??'∞')+' €').concat('Ingreso sin determinar'):
    Array.from({length:o.bins==='five'?5:10},(_,i)=>(o.bins==='five'?'Q':'D')+(i+1)))];
}
