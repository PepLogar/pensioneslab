import {transitionGoal} from '../shared/scenario-labels.js';
// The unit is a birth cohort (or an origin decile), never a synthetic individual.
const million=1e6;
export function previousYears(birth,origin,o={}){
 const edited=o.life==='on'&&(o.scope35==='all'||(o.scope35==='single'&&origin>0&&origin===o.origin));
 return Math.max(0,2027-birth-(edited?o.firstDue:16));
}
const fields=['people','retired','dues','route','saving','legacySum','paygSum','ndcSum','privateSum','extraRentSum','unclaimed','own','pool','inherit','missing','low','credits','workers'];
const payments=v=>v.legacySum+v.paygSum+v.ndcSum+v.privateSum+v.extraRentSum;
export function irr(flows){
 const signs=flows.filter(x=>Math.abs(x)>.005).map(Math.sign);
 if(signs[0]!==-1||signs.at(-1)!==1||signs.some((x,i)=>x<0&&signs[i-1]>0))return null;
 const value=r=>flows.reduceRight((s,x)=>x+s/(1+r),0);
 let a=-.9,b=10;
 if(value(a)<0||value(b)>0)return null;
 for(let i=0;i<60;i++){
  const m=(a+b)/2;
  if(value(m)>0)a=m;else b=m;
 }
 return 50*(a+b);
}
export function payback(path,discount=0){
 let negative=false,negativePV=false,early=false,overlap=false,nonnegative=null;
 let net=0,present=0,first=null,sustained=null,discounted=null,maintained=null,paid=false,received=false,relapses=0;
 for(const v of path){
  const expense=v.dues+v.saving,cash=payments(v)+v.unclaimed;
  early ||= !paid&&expense<=0&&cash>0;
  overlap ||= expense>0&&cash>0;
  paid ||= expense>0;received ||= cash>0;
  net+=cash-expense;
  present+=(cash-expense)/(1+discount/100)**(v.year-2026);
  if((paid||received)&&net>=-.005)nonnegative??=v.year;
  negative ||= net<-.005;negativePV ||= present<-.005;
  if(!paid||!received)continue;
  if(negative&&net>=-.005){first??=v.year;sustained??=v.year;}
  else if(sustained!=null){sustained=null;relapses++;}
  if(negativePV&&present>=-.005){discounted??=v.year;maintained??=v.year;}
  else maintained=null;
 }
 return {early,overlap,nonnegative,first,sustained,discounted,maintained,relapses,phase:!paid?'Sin aportaciones observadas':!received?'En acumulación sin cobros':sustained?'Recuperación mantenida al cierre':first?'Recaída al cierre':!negative?'Sin déficit previo · recuperación no identificable':'Recuperación en curso'};
}
export function collectLife(years,o,details=true){
 const groups=new Map();
 for(const {year,rows} of years){
  const annual=new Map();
  for(const v of rows){
   const keys=[String(v.birth)];
   if(details||v.origin===o.band||(o.jointBands==='yes'&&v.birth===o.birth))keys.push(v.birth+'/'+v.origin);
   for(const k of keys){
    if(!annual.has(k))annual.set(k,{year,birth:v.birth,origin:k.includes('/')?v.origin:0,last:v.last,...Object.fromEntries(fields.map(f=>[f,0]))});
    const a=annual.get(k);
    for(const f of fields)a[f]+=v[f];
   }
  }
  for(const [k,v] of annual){
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push(v);
  }
 }
 const result={};
 for(const [key,path] of groups){
  const last=path.at(-1),first=path[0];
  const sum=f=>path.reduce((s,v)=>s+f(v),0);
  const paid=sum(payments),pyears=sum(v=>v.retired),total=sum(v=>v.dues+v.saving);
  const flow=v=>payments(v)+v.unclaimed-v.dues-v.saving;
  const pv=sum(v=>flow(v)/(1+o.discount/100)**(v.year-2026));
  const monthly=pyears>0?paid/(12*pyears):null;
  const balance=sum(flow);
  const peak=Math.max(...path.map(v=>v.people));
  const remaining=peak>0?last.people/peak:null;
  const possiblePrior=previousYears(first.birth,first.origin,o);
  if(!details){
   result[key]=[monthly,pyears?paid/million:null,pv/million,remaining==null?null:100*remaining,possiblePrior>0?1:0,
    pyears,sum(v=>v.workers),peak,last.people,sum(v=>v.legacySum+v.paygSum+v.ndcSum)/million,
    sum(v=>v.privateSum+v.extraRentSum)/million,total/million,
    ...[payments,v=>v.unclaimed,v=>v.dues+v.saving].map(f=>sum(v=>f(v)/(1+o.discount/100)**(v.year-2026))/million),
    sum(v=>Math.max(v.unclaimed,0))/million,sum(v=>Math.min(v.unclaimed,0))/million];
   continue;
  }
  const work=path.filter(v=>v.workers>0);
  const start=path.find(v=>v.retired>0)?.year??null,end=path.findLast(v=>v.retired>0)?.year??null;
  const firstPension=path.find(v=>payments(v)>0)?.year??null;
  const firstOther=path.find(v=>v.unclaimed>0)?.year??null;
  const coverage=remaining==null?'Sin población':!start?'Sin jubilación observada':!firstPension?'Jubilación sin pensión positiva':remaining<=.01?'≤1 % del máximo vivo':firstPension===first.year?'Ya en pago al inicio':'Seguimiento parcial';
  const complete=remaining!=null&&remaining<=.01&&possiblePrior===0&&pyears>0;
  const per=x=>peak>0?x/peak:null;
  const contributions=v=>v.dues+v.saving;
  const receipts=v=>payments(v)+v.unclaimed;
  const discount=v=>(1+o.discount/100)**(v.year-2026);
  const invested=sum(v=>contributions(v)/discount(v));
  const observed=path.map(flow),residual=observed.slice();
  residual[residual.length-1]+=last.own;
  const why=flows=>!total?'Sin aportaciones':!flows.some(x=>x>.005)?'Sin flujo neto positivo':!flows.some(x=>x<-.005)?'Sin flujo neto negativo':flows.some((x,i)=>x<-.005&&flows.slice(0,i).some(n=>n>.005))?'Secuencia no convencional':'Fuera del intervalo';
  result[key]={why:first.birth===o.birth?(pyears?why(observed):'Sin percepción'):null,whyResidual:first.birth===o.birth?why(residual):null,complete,payback:payback(path,o.discount),pvDues:per(invested),pvReceipts:per(sum(v=>receipts(v)/discount(v))),pvStock:per(last.own/discount(last)),possiblePrior,contributing:path.filter(v=>v.dues>0).length,
   recovery:total>0?100*sum(receipts)/total:null,realRecovery:invested>0?100*sum(v=>receipts(v)/discount(v))/invested:null,
   observedRate:first.birth===o.birth&&total>0&&pyears?irr(observed):null,residualRate:first.birth===o.birth&&total>0?irr(residual):null,
   workStart:work[0]?.year??null,workEnd:work.at(-1)?.year??null,peak,
   prior:possiblePrior>0,workYears:sum(v=>v.workers),routeYears:path.filter(v=>v.route>0).length,
   unit:[total,paid,pv,last.own,last.pool,balance,balance+last.own,pv+last.own/(1+o.discount/100)**(last.year-2026)].map(per),
   birth:first.birth,origin:first.origin,last:last.last,monthly,pyears,start,end,firstPension,firstOther,coverage,
   remaining:remaining==null?null:100*remaining,living:last.people,paid:paid/million,dues:total/million,
   balance:balance/million,pv:pv/million,rate:complete?irr(path.map(flow)):null,
   below:pyears?100*sum(v=>v.low)/pyears:null,
   parts:['dues','route','saving','legacySum','paygSum','ndcSum','privateSum','extraRentSum','unclaimed','inherit','credits'].map(f=>sum(v=>v[f])/million),
   own:last.own/million,pool:last.pool/million};
 }
 return result;
}
export function reconcile(years,run){
 const national=new Map(run.years.map(t=>[t.year,t]));
 const out=[];
 for(const {year,rows} of years){
  const t=national.get(year);
  const sum=k=>rows.reduce((s,v)=>s+v[k],0);
  const pub=sum('publicSum'),ordinary=sum('privateSum'),extra=sum('extraRentSum'),other=sum('unclaimed');
  const assigned=pub+ordinary+extra+other;
  const gap=t.totalBenefits-assigned-t.otherPensionBenefits;
  if(!Number.isFinite(gap)||Math.abs(gap)>Math.max(.005,Math.abs(t.totalBenefits)*1e-10))throw Error('Prestaciones descuadradas en '+year);
  out.push([year,...[t.publicBenefits,t.publicRetirementBenefits,pub,t.otherPensionBenefits,t.fundedBenefits,ordinary,extra,other,assigned,t.totalBenefits,gap].map(v=>v/million)]);
 }
 out.push(['Acumulado',...out[0].slice(1).map((_,j)=>out.reduce((s,v)=>s+v[j+1],0))]);
 return out;
}
export const cutoff=c=>['cohort-ramp','two-stage-relay','entrants-only','salary-cap-shield','pension-runoff','baby-boom-shield'].includes(c.transitionMode)?Math.min(65,Math.max(25,c.transitionCutoffAge??48)):null;
const delta=(a,b)=>a==null||b==null?null:a-b;
export function lifeReports(records,o,configs=[]){
 const unit=[['Caso','Nacimiento','D origen','Primer empleo observado','Último empleo observado','Empleo anterior posible','Población máxima observada','Años-persona cotizados','Años-persona jubilados','Ejercicios con desvío','Cobertura jubilación','Aportado €/persona','Pensión acumulada €/persona','VAN €/persona','Individual final €/persona','Reserva común de referencia €/persona','Caja €/persona','Caja + individual €/persona','VAN + individual descontado €/persona']];
 const components=[['Nacimiento','D origen','Anterior','Reparto nuevo','Nocional','Privada ordinaria','Extra','Δ total €/mes','Residuo €/mes','Δ %','Δ cuotas M€','Δ pagos M€','Δ individual M€','Δ VAN M€','Años con desvío A','Años con desvío R','Cobertura A','Cobertura R']];
 const rules=[['Caso','Modo','Corte en 2026','Nacimiento límite','Rampa configurada (años)','Objetivo configurado %']];
 configs.forEach((c,i)=>{
  const mode=c.transitionMode,age=cutoff(c),ramp=['cohort-ramp','linear-ramp','two-stage-relay','salary-cap-shield','baby-boom-shield'].includes(mode)||(mode==='salary-bands'&&c.salaryGradual);
  rules.push([i?'Referencia':'Alternativa',mode,age,age==null?null:2026-age,ramp?c.transitionYears:null,mode&&mode!=='none'?100*transitionGoal(c):null]);
 });
 const audit=[['Caso','Año','Pública total','Jubilación nacional','Jubilación atribuida','Otras públicas sin atribuir','Privada nacional','Ordinaria','Extra','Otros pagos privados','Total atribuido','Total nacional','Residuo']];
 const ledger=[['Caso','Nacimiento','D origen (0 todos)','Último D','Edad al cierre','Primer pago','Último pago','Años-persona','Vivos al cierre','% del máximo vivo','Cobertura','Media €/mes','Pagos computables','Cuotas con desvío','Desvío incluido','Ahorro extra','Anterior','Reparto nuevo','Nocional pagado','Privada ordinaria','Privada extra','Otros pagos','Herencias aparte','Créditos nocionales aparte','Fondo propio final','Común final','Saldo','VAN 2026','TIR %','Bajo meta %']];
 const cut=[['Nacimiento','Edad 2026','A €/mes','R €/mes','Δ €/mes','Salto de Δ al siguiente nacimiento','Δ desvío M€','Δ VAN M€']];
 const matrix=[['Nacimiento','Δ media €/mes',...Array.from({length:10},(_,i)=>'D'+(i+1))]];
 const [a,b]=records.map(r=>r.lifetime);
 const births=Object.keys(a).filter(k=>!k.includes('/')).map(Number).sort((x,y)=>x-y);
 records.forEach((r,i)=>{
  const label=i?'Referencia':'Alternativa';
  for(const row of r.perimeter)audit.push([label,...row]);
  for(const v of Object.values(r.lifetime)){
   if(!v.origin||v.birth===o.birth)unit.push([label,v.birth,v.origin,v.workStart,v.workEnd,v.prior?'Sí, sin reconstruir':'Sin años previos posibles',v.peak,v.workYears,v.pyears,v.routeYears,v.coverage,...v.unit]);
   if(v.origin&&v.birth!==o.birth)continue;
   ledger.push([label,v.birth,v.origin,v.origin?v.last||null:null,o.year-v.birth,v.start,v.end,v.pyears,v.living,v.remaining,v.coverage,v.monthly,v.paid,...v.parts,v.own,v.pool,v.balance,v.pv,v.rate,v.below]);
  }
 });
 const diff=k=>delta(a[k]?.monthly,b[k]?.monthly);
 for(const [key,x] of Object.entries(a)){
  const r=b[key];if(!r)continue;
  const d=diff(key);
  const parts=[3,4,5,6,7].map(j=>d==null?null:1e6/12*(x.parts[j]/x.pyears-r.parts[j]/r.pyears));
  const gap=d==null?null:d-parts.reduce((s,n)=>s+n,0);
  if(gap!=null&&Math.abs(gap)>1e-6)throw Error('Componentes sin conciliar en '+key);
  components.push([x.birth,x.origin,...parts,d,gap,d!=null&&r.monthly>0?100*d/r.monthly:null,x.parts[0]-r.parts[0],x.paid-r.paid,x.own-r.own,x.pv-r.pv,x.routeYears,r.routeYears,x.coverage,r.coverage]);
 }
 const age=o.center==='manual'||!o.center?o.cutAge:cutoff(configs[o.center==='ref'?1:0])??o.cutAge;
 for(const y of births){
  matrix.push([y,diff(y),...Array.from({length:10},(_,i)=>diff(y+'/'+(i+1)))]);
  if(Math.abs(2026-y-age)<=5&&b[y])cut.push([y,2026-y,a[y].monthly,b[y].monthly,diff(y),delta(diff(y+1),diff(y)),a[y].parts[1]-b[y].parts[1],a[y].pv-b[y].pv]);
 }
 return {PorPersona:unit,Componentes:components,Reglas:rules,Perimetro:audit,Trayectoria:ledger,MapaVital:matrix,Corte:cut};
}

// Counterfactual reweighting only. No mutation of the national accounts or individual stocks.
const paymentKeys=['legacySum','paygSum','ndcSum','privateSum','extraRentSum'];
export function survival(years,o,components=null){
 const totals=new Map();
 for(const {year,rows} of years){
  const group=rows.filter(v=>v.birth===o.birth);
  if(!group.length)continue;
  const weights=group.map(v=>1+o.survival/100*Math.min(1,Math.max(0,(year-v.birth-60)/30))*(v.origin-5.5)/4.5);
  const sum=f=>group.reduce((s,v,i)=>s+f(v,i),0);
  const distribute=f=>{
   const base=sum(f),weighted=sum((v,i)=>f(v)*weights[i]);
   const values=group.map((v,i)=>weighted?f(v)*weights[i]*base/weighted:f(v));
   if(Math.abs(values.reduce((a,b)=>a+b,0)-base)>Math.max(.001,Math.abs(base)*1e-10))throw Error('Revisar ponderación '+year);
   return values;
  };
  const columns=[v=>v.people,v=>v.retired,v=>v.legacySum,v=>v.paygSum,v=>v.ndcSum,v=>v.privateSum,v=>v.extraRentSum].map(distribute);
  const fixedAmount=(v,i,k)=>v.retired?v[k]*columns[1][i]/v.retired:v[k];
  const fixedTotal=sum((v,i)=>paymentKeys.reduce((n,k)=>n+fixedAmount(v,i,k),0));
  const originalTotal=sum(payments);
  const factor=fixedTotal?originalTotal/fixedTotal:1;
  if(!Number.isFinite(factor)||(!fixedTotal&&originalTotal))throw Error('Presupuesto global sin base en '+year);
  if(components)paymentKeys.forEach((k,j)=>{
   const original=sum(v=>v[k]),fixed=sum((v,i)=>v.retired?v[k]*columns[1][i]/v.retired:v[k]);
   components.push([year,['Anterior','Reparto','Nocional','Privada ordinaria','Privada adicional'][j],original/million,fixed/million,(fixed-original)/million,columns[j+2].reduce((s,x)=>s+x,0)/million,fixed*factor/million,(fixed*factor-original)/million]);
  });
  group.forEach((v,i)=>{
   const a=totals.get(v.origin)??[0,0,0,0,0,0];
   const fixed=o.survivalMode==='fixed';
   const amount=o.survivalMode==='global'?factor*paymentKeys.reduce((n,k)=>n+fixedAmount(v,i,k),0):fixed?(v.retired?payments(v)*columns[1][i]/v.retired:payments(v)):columns.slice(2).reduce((s,c)=>s+c[i],0);
   const amounts=[v.people,columns[0][i],v.retired,columns[1][i],payments(v),amount];
   totals.set(v.origin,amounts.map((x,j)=>x+a[j]));
  });
 }
 return [...totals].map(([d,[p,q,r,s,x,y]])=>[d,p,q,r,s,x/1e6,y/1e6,r?x/(12*r):null,s?y/(12*s):null]);
}
export function composition(years,o,components=null){
 const fixed=survival(years,{...o,survivalMode:'fixed'},components);
 const budget=survival(years,{...o,survivalMode:'budget'});
 const global=survival(years,{...o,survivalMode:'global'});
 const sum=(rows,j)=>rows.reduce((s,v)=>s+v[j],0);
 const base=sum(fixed,5),cost=sum(fixed,6),adjusted=sum(budget,6);
 const stats=(rows,n,p)=>{
  const total=sum(rows,p),weight=sum(rows,n);
  const mean=v=>v[n]>0?v[p]/v[n]:null;
  const low=rows.filter(v=>v[0]<=2),high=rows.filter(v=>v[0]>=9);
  const d1=rows.find(v=>v[0]===1),d10=rows.find(v=>v[0]===10);
  if(!total||!weight||rows.length!==10||rows.some(v=>!v[n]))return [null,null,null,null];
  const distance=rows.reduce((s,v)=>s+rows.reduce((a,w)=>a+v[n]*w[n]*Math.abs(mean(v)-mean(w)),0),0);
  return [mean(d1)>0?mean(d10)/mean(d1):null,100*sum(low,p)/total,100*sum(high,p)/total,distance/(2*weight*total)];
 };
 return [['Original',base,0,0,...stats(fixed,3,5)],['Prestación fija',cost,cost-base,0,...stats(fixed,4,6)],['Por componente',adjusted,cost-base,adjusted-cost,...stats(budget,4,6)],['Global',sum(global,6),cost-base,sum(global,6)-cost,...stats(global,4,6)]];
}
export function profile(records,o){
 const key=o.birth+'/'+o.inspectOrigin;
 const pair=records.map(r=>r.lifetime[key]);
 const sheet=[['Colectivo '+o.birth+' · D'+o.inspectOrigin+' · réplica 1','Alternativa','Referencia','Δ A − R']];
 const add=(name,f,compare=true)=>{
  const [a,b]=pair.map(v=>v?f(v)??null:null);
  sheet.push([name,a,b,compare&&Number.isFinite(a)&&Number.isFinite(b)?a-b:null]);
 };
 add('Cobertura de jubilación',v=>v.coverage);
 add('Años previos posibles desde la edad mínima',v=>v.possiblePrior);
 add('Primer empleo observado',v=>v.workStart,false);
 add('Último empleo observado',v=>v.workEnd,false);
 add('Ejercicios con cuotas',v=>v.contributing);
 add('Años-persona cotizados',v=>v.workYears);
 add('Años-persona jubilados',v=>v.pyears);
 add('Vivos / máximo observado %',v=>v.remaining);
 add('Población máxima observada',v=>v.peak);
 add('Pensión bruta €/mes',v=>v.monthly);
 add('Cuotas ordinarias €/persona',v=>v.peak?v.parts[0]*million/v.peak:null);
 add('Ahorro adicional €/persona',v=>v.peak?v.parts[2]*million/v.peak:null);
 ['Aportado','Pensiones cobradas','Valor actual neto del periodo','Individual final','Común informativo','Caja','Caja + individual','VAN + individual descontado'].forEach((label,i)=>add(label+' €/persona',v=>v.unit[i]));
 add('Otros cobros €/persona',v=>v.peak?v.parts[8]*million/v.peak:null);
 add('Fase del periodo observado',v=>v.payback.phase);
 add('Cobro previo a la primera cuota',v=>v.payback.early?'Sí':'No');
 add('Cuotas y cobros en el mismo ejercicio',v=>v.payback.overlap?'Sí':'No');
 add('Primer cierre no negativo con actividad',v=>v.payback.nonnegative,false);
 add('Primera recuperación',v=>v.payback.first,false);
 add('Edad en primera recuperación',v=>v.payback.first?v.payback.first-v.birth:null);
 add('Primera jubilación observada',v=>v.start,false);
 add('Primer cobro de pensión positiva',v=>v.firstPension,false);
 add('Primer cobro privado distinto de la pensión',v=>v.firstOther,false);
 add('Años desde la primera pensión positiva hasta recuperar',v=>v.firstPension!=null&&v.payback.first!=null&&v.payback.first>=v.firstPension?v.payback.first-v.firstPension:null);
 add('Recuperación anterior a la primera pensión positiva',v=>v.payback.first==null?null:v.firstPension==null||v.payback.first<v.firstPension?'Sí':'No',false);
 add('Recuperación mantenida desde',v=>v.payback.sustained,false);
 add('Recaídas observadas',v=>v.payback.relapses);
 add('Primera recuperación descontada',v=>v.payback.discounted,false);
 add('Descontada mantenida desde',v=>v.payback.maintained,false);
 add('Aportaciones descontadas €/persona',v=>v.pvDues);
 add('Cobros descontados €/persona',v=>v.pvReceipts);
 add('Saldo individual descontado €/persona',v=>v.pvStock);
 add('Cobros por 100 € aportados',v=>v.recovery);
 add('Cobros actualizados por 100 € aportados',v=>v.realRecovery);
 add('TIR del periodo observado %',v=>v.observedRate);
 add('TIR del periodo con saldo individual %',v=>v.residualRate);
 add('TIR con criterio estricto %',v=>v.rate);
 add('TIR observada sin calcular',v=>v.observedRate==null?v.why:null);
 add('TIR residual sin calcular',v=>v.residualRate==null?v.whyResidual:null);
 add('TIR estricta sin calcular',v=>v.rate!=null?null:v.prior?'Posible carrera previa':!v.pyears?'Sin percepción':!v.complete?'Jubilación incompleta':v.why);
 const whole=records.map(r=>r.lifetime[String(o.birth)]);
 if(whole.every(Boolean)){
  sheet.push(['Generación '+o.birth+' · todos los deciles','Alternativa','Referencia','Δ A − R']);
  for(const [label,f] of [['Pensión media durante la percepción €/mes',g=>g.monthly],['Aportado €/persona',g=>g.unit[0]],['Valor actual neto del periodo €/persona',g=>g.unit[2]]]){
   const [a,b]=whole.map(f);
   sheet.push([label,a,b,a!=null&&b!=null?a-b:null]);
  }
 }
 const out={Ficha:sheet};
 if(o.survival)out.Composicion=[['Caso','Supuesto','Gasto M€','Efecto composición M€','Ajuste M€','Media D10/D1','Cuota D1–2 %','Cuota D9–10 %','Gini entre perfiles'],...records.flatMap((r,i)=>composition(r.years,o).map(v=>[i?'Referencia':'Alternativa',...v]))];
 if(o.survival){
  out.GastoOrigen=[['Caso','Año','Origen','Original M€','Prestación fija M€','Δ sin financiar M€','Por componente M€','Global M€','Δ global por origen M€']];
  out.ComposicionAnual=[['Caso','Año',...out.Composicion[0].slice(1)]];
  out.BrechaDeciles=[['Caso','Periodo','Supuesto','Deciles con percepción','D10 − D1 €/mes','D10 − D1 pagos M€','D1–2 cuotas %','D9–10 cuotas %','Δ Gini']];
  records.forEach((r,i)=>{
   const label=i?'Referencia':'Alternativa';
   for(const y of [...r.years,null]){
    const years=y?[y]:r.years,components=[];
    const stats=composition(years,o,components);
    if(y){
     for(const row of components)out.GastoOrigen.push([label,...row]);
     for(const row of stats)out.ComposicionAnual.push([label,y.year,...row]);
    }
    const group=years.flatMap(t=>t.rows.filter(v=>v.birth===o.birth));
    const dues=f=>group.reduce((n,v)=>n+(f(v.origin)?v.dues+v.saving:0),0),all=dues(()=>true);
    const fixed=survival(years,{...o,survivalMode:'fixed'});
    [fixed,fixed,survival(years,{...o,survivalMode:'budget'}),survival(years,{...o,survivalMode:'global'})].forEach((rows,j)=>{
     const lo=rows.find(v=>v[0]===1),hi=rows.find(v=>v[0]===10),n=j?4:3;
     const gap=k=>lo?.[n]&&hi?.[n]?hi[k]-lo[k]:null;
     const g=stats[j].at(-1),base=stats[0].at(-1);
     out.BrechaDeciles.push([label,y?.year??'Acumulado',stats[j][0],rows.filter(v=>v[n]>0).length,gap(j?8:7),gap(j?6:5),
       all?100*dues(d=>d<=2)/all:null,all?100*dues(d=>d>=9)/all:null,g==null||base==null?null:g-base]);
    });
   }
  });
 }
 if(o.survival)out.Supervivencia=[['Caso','D origen','Personas-año base','Personas-año ensayo','Jubilación años-persona base','Jubilación años-persona ensayo','Pagos base M€','Pagos ensayo M€','Base €/mes','Ensayo €/mes','Δ gasto M€','Constante'],...records.flatMap((r,i)=>survival(r.years,o).map(row=>[i?'Referencia':'Alternativa',...row,row[6]-row[5],o.survivalMode==='fixed'?'Prestación anual por persona':o.survivalMode==='global'?'Presupuesto global anual':'Presupuesto por componente']))];
 return out;
}
