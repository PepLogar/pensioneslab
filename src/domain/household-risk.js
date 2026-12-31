import {anchor} from './household-events.js';
import {continuous,wealth,fundedLedger,personalLedger,net,depletion,exposedOptions,fundingSummary} from './disposable.js';
import {windowFor} from './life-path.js';

export const indicators58=['Edad del primer gasto esencial sin cubrir observado','Cuenta agotada alguna vez (%)','Déficit total con ahorro (€)','Patrimonio al primer cobro (€)','Años con gasto esencial sin cubrir','Patrimonio al corte de la trayectoria (€)','Cambio de patrimonio por episodio (€)','Cambio del déficit total por episodio (€)','Gasto esencial sin cubrir (€)','Ahorro sin financiar (€)','Edad del primer gasto esencial sin cubrir confirmado','Pública bruta €/mes','Privada bruta €/mes','Pensión neta €/mes','Renta disponible del hogar €/mes','Gasto esencial sin cubrir conocido (€)','Cobertura del gasto esencial (%)','Patrimonio financiado al corte (€)','Carencia esencial alguna vez (%)','Edad de agotamiento de la cuenta'];
const valid=Number.isFinite;
export function pairedCut(path,o,cut,stress){
 path=continuous(path,o);
 const ledger=personalLedger(path,o);
 const receipt=anchor(ledger,o,'receipt');
 const event=anchor(ledger,o,cut.anchor??'receipt');
 if(cut.mode==='since'&&event.error)return event;
 const year=cut.mode==='age'?o.birth+cut.value:cut.mode==='since'?event.year+cut.value:cut.value;
 if(year>o.year||year<2027)return {error:'Horizonte insuficiente'};
 if(year<o.birth+o.entry)return {error:'Antes de la entrada'};
 const end=ledger.find(v=>v.year===year);
 if(!end||end.absent)return {error:'Sin fila al corte'};
 const from=cut.period==='event'?event.year:cut.period==='base'?2027:ledger[0].year;
 const issue=from==null?event.error:from>year?'Hito posterior al corte':null;
 const gaps=issue?null:fundingSummary(ledger,o,from,year);
 const g=gaps?.essential;
 const age=y=>valid(y)?y-o.birth:null;
 const status=depletion([...(ledger[0]?.prior??[]),...ledger].filter(v=>v.year<=year));
 const financed=fundedLedger(path,o,ledger).find(v=>v.year===year);
 const retirement=receipt.year<=year?wealth(ledger.find(v=>v.year===receipt.year)):null;
 const changed=stress?personalLedger(path,stress):[];
 const delta=(b,a)=>valid(a)&&valid(b)?b-a:null;
 const income=net(path.filter(v=>v.year<=year),{...o,year},end,ledger);
 const values=[age(g?.first),valid(status)?100:status==='Con saldo'?0:null,gaps?.all.total,retirement,g?.count,wealth(end),
  delta(wealth(changed.find(v=>v.year===year)),wealth(end)),delta(!issue&&stress?fundingSummary(changed,o,from,year).all.total:null,gaps?.all.total),
  g?.total,gaps?.saving.total,age(g?.confirmed),income[11],income[12],income[16],income[20],g?.observed,g?.years?100*g.known/g.years:null,
  wealth(financed),g?.first?100:g?.total===0?0:null,valid(status)?age(status):null];
 const reasons=values.map((v,k)=>{
  if(valid(v))return null;
  if(k===3)return receipt.error??(receipt.year>year?'Primer cobro posterior':'Patrimonio desconocido al cobrar');
  if(k===1||k===19)return status??'Saldo desconocido';
  if((k===6||k===7)&&!stress)return 'Sin episodio';
  if([0,2,4,7,8,9,10,15,16,18].includes(k)){
   if(issue)return issue;
   if(g.known<g.years)return 'Periodo incompleto';
   if(k===0||k===10)return 'Sin carencia observada';
  }
  return 'Dato no disponible';
 });
 const annual=issue?null:ledger.filter(v=>v.year>=from&&v.year<=year).map(v=>[v.year,v.essential]);
 const history=[...(ledger[0]?.prior??[]),...ledger].filter(v=>v.year<=year).map(({year,balance,opening,first})=>({year,balance,opening,first}));
 return {year,values,reasons,annual,from,status,history};
}

export function riskPool(careers,o,cut,timeline){
 return Array.from({length:5},(_,i)=>careers.flatMap(draw=>[2*i,2*i+1].map(k=>{
  const w=windowFor(o,k);
  const p=o.gaps==='zero'?draw[k].map(v=>v.hypothetical?{...v,noRetirees:true}:v):draw[k];
  return pairedCut(p,w,cut,exposedOptions({timeline},w));
 })));
}
function sharedPeriod(a,b){
 if(!a?.annual||!b?.annual)return {state:'Sin periodo',excluded:'',count:0,total:0};
 const start=Math.min(a.from,b.from),end=Math.max(a.year,b.year);
 const left=new Map(a.annual.map(v=>[v[0],v[1]])),right=new Map(b.annual.map(v=>[v[0],v[1]]));
 const excluded=[];
 let count=0,x=0,y=0;
 for(let t=start;t<=end;t++){
  const u=left.get(t),v=right.get(t);
  if(valid(u)&&valid(v)){count++;x+=u;y+=v;}
  else excluded.push(t);
 }
 return {state:!count?'No comparable':excluded.length?'Parcial':'Completa',
  count,total:end-start+1,excluded:excluded.join(', '),x:count?x:null,y:count?y:null};
}
export const medianIndicator=k=>[0,10,19].includes(k);
function median(values){
 if(!values.length)return null;
 const a=values.slice().sort((x,y)=>x-y);
 return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
}
function compareDepletion(a,b){
 if(a.error||b.error)return {issue:a.error||b.error};
 const end=Math.min(a.year,b.year);
 function status(item){
  if(item.year===end)return item.status;
  return depletion((item.history??[]).filter(v=>v.year<=end));
 }
 const x=status(a),y=status(b);
 if(x==='Sin capital'||y==='Sin capital')return {end,issue:'Sin capital'};
 if([x,y].some(s=>!valid(s)&&s!=='Con saldo'))return {end,issue:'Seguimiento insuficiente'};
 const left=valid(x),right=valid(y);
 return {end,diff:100*(Number(left)-Number(right)),age:left&&right?x-y:null,
  label:!left&&!right?'Ambas con saldo':x===y?'Mismo año':!right||left&&x<y?'Antes en A':'Antes en R'};
}
export function match(a,b){
 const exhaustion=compareDepletion(a,b);
 const period=sharedPeriod(a,b);
 const values=[],reasons=[];
 indicators58.forEach((name,k)=>{
  let error=a.error||b.error||a.reasons[k]||b.reasons[k];
  let diff=error?null:a.values[k]-b.values[k];
  if(k===15&&a.annual&&b.annual){
   error=period.count?null:'Sin años comunes conocidos';
   diff=error?null:period.x-period.y;
  }
  // Complete flow totals must span the same calendar years.
  if(!error&&[2,4,7,8,9,18].includes(k)&&a.annual&&b.annual){
   if(a.from!==b.from||a.year!==b.year)error='Periodos distintos';
   else if(k===18&&period.state!=='Completa')error='Periodo incompleto';
  }
  if(k===1||k===19){
   diff=k===1?exhaustion.diff:exhaustion.age;
   error=exhaustion.issue??(diff==null?'Sin dos agotamientos al corte común':null);
  }
  values.push(error?null:diff);reasons.push(error);
 });
 return {period,values,reasons,exhaustion};
}
export const detailHeader=['Nacimiento','Origen','Decil','Réplica','Corte A','Corte R','Periodo','Años comunes','Años unión','Años excluidos','Esencial común A €','Esencial común R €','Δ esencial común €','Δ pensión neta €/mes','Δ patrimonio financiado €','Carencia A %','Carencia R %','Cuenta A','Cuenta R','Motivo pensión','Motivo patrimonio','Cierre común','Agotamiento al cierre común'];
export const impactHeader=['Nacimiento','Origen','Pares totales','Pensión con dato','Mayor %','Menor %','En margen %','Patrimonio con dato','Δ mediana financiada €','Carencia con dato','Carencia A %','Carencia R %','Agotamiento comparable','Antes en A %','Antes en R %','Mismo año %','Completos','Parciales','Sin periodo comparable','Ambas con saldo %','Sin capital','Seguimiento insuficiente','N mayor','N menor','N en margen','Δ mediana al subir €/mes','Δ mediana al bajar €/mes','N carencias A','N carencias R','N antes A','N antes R','N mismo año','N ambas con saldo','Muestra menor de 10'];
export function compareGroups(left,right,o,cut,details,impact){
 const pairs=left.map((group,i)=>group.map((a,j)=>match(a,right[i][j])));
 const rows=summarize(left,o,cut,'Diferencia',right,pairs);
 pairs.forEach((group,i)=>{
  const origin='D'+(2*i+1)+'–D'+(2*i+2);
  let same=0,empty=0,earlier=0,later=0,comparable=0,shortA=0,shortB=0,known=0;
  group.forEach(({period:q,values:v,reasons,exhaustion},j)=>{
   const a=left[i][j],b=right[i][j];
   if(!exhaustion.issue){
    comparable++;
    if(exhaustion.label==='Antes en A')earlier++;
    if(exhaustion.label==='Antes en R')later++;
    if(exhaustion.label==='Mismo año')same++;
   }else if(exhaustion.issue==='Sin capital')empty++;
   if(valid(v[18])){known++;shortA+=a.values[18]/100;shortB+=b.values[18]/100;}
   details.push([o.birth,origin,'D'+(2*i+1+j%2),1+Math.floor(j/2),a.year??null,b.year??null,q.state,q.count,q.total,q.excluded,
    q.x??null,q.y??null,v[15],v[13],v[17],a.values?.[18]??null,b.values?.[18]??null,a.status??a.error??'Sin saldo conocido',b.status??b.error??'Sin saldo conocido',reasons[13]??'',reasons[17]??'',exhaustion.end??null,exhaustion.issue??exhaustion.label]);
  });
  const pension=rows[i*indicators58.length+13],capital=rows[i*indicators58.length+17];
  const deltas=group.map(v=>v.values[13]).filter(valid),margin=o.pairTolerance??0;
  const up=deltas.filter(v=>v>margin),down=deltas.filter(v=>v< -margin);
  const pct=(n,total)=>total?100*n/total:null;
  const full=group.filter(p=>p.period.state==='Completa').length;
  const partial=group.filter(p=>p.period.state==='Parcial').length;
  impact.push([o.birth,origin,group.length,pension[5],...[16,17,18].map(k=>pct(pension[k],pension[5])),capital[5],capital[13],
   known,pct(shortA,known),pct(shortB,known),comparable,pct(earlier,comparable),pct(later,comparable),pct(same,comparable),full,partial,group.length-full-partial,
   pct(comparable-earlier-later-same,comparable),empty,group.length-comparable-empty,up.length,down.length,deltas.length-up.length-down.length,
   median(up),median(down),shortA,shortB,earlier,later,same,comparable-earlier-later-same,
   [['Pensión',deltas.length],['Capital',capital[5]],['Carencia',known],['Agotamiento',comparable]].filter(([,n])=>n>0&&n<10).map(([k])=>k).join(', ')]);
 });
 return rows;
}
export const riskHeader=['Caso','Nacimiento','Origen','Indicador','Resultado','Con dato','Total','Primer año de corte','Último año de corte','Exclusiones','Criterio','Valor','Media','Mediana','P10','P90','Mayor','Menor','Dentro del margen','Margen','Referencia desde','Referencia hasta','Hito','Acumulación'];
export function summarize(pool,o,cut,label,reference,pairs){
 const rows=[];
 pool.forEach((group,i)=>indicators58.forEach((name,k)=>{
  const numbers=[],years=[],other=[],errors=new Map();
  group.forEach((a,j)=>{
   const b=reference?.[i][j];
   const pair=b?(pairs?.[i][j]??match(a,b)):null;
   const error=pair?pair.reasons[k]:a.error||a.reasons[k];
   if(error){errors.set(error,(errors.get(error)??0)+1);return;}
   const common=pair&&(k===1||k===19)?pair.exhaustion.end:null;
   numbers.push(pair?pair.values[k]:a.values[k]);years.push(common??a.year);
   if(b)other.push(common??b.year);
  });
  const n=numbers.length;
  numbers.sort((a,b)=>a-b);
  const mean=n?numbers.reduce((s,v)=>s+v,0)/n:null;
  function quantile(p){
   if(!n)return null;
   const x=(n-1)*p,j=Math.floor(x);
   return numbers[j]+(numbers[Math.ceil(x)]-numbers[j])*(x-j);
  }
  const median=quantile(.5);
  const t=name.includes('€')?o.pairTolerance??0:0;
  const more=numbers.filter(v=>v>t).length,less=numbers.filter(v=>v< -t).length;
  rows.push([label,o.birth,'D'+(2*i+1)+'–D'+(2*i+2),name,medianIndicator(k)?median:mean,n,group.length,
   n?Math.min(...years):null,n?Math.max(...years):null,[...errors].map(([s,c])=>s+' ('+c+')').join(' · '),cut.mode,cut.value,
   mean,median,n>=10?quantile(.1):null,n>=10?quantile(.9):null,...(reference?[more,less,n-more-less,t,other.length?Math.min(...other):null,other.length?Math.max(...other):null]:Array(6).fill(null)),cut.anchor,cut.period]);
 }));
 return rows;
}
export function riskRows(careers,o,cut,timeline,label){
 return summarize(riskPool(careers,o,cut,timeline),o,cut,label);
}
