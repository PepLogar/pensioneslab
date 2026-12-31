// Pair both systems at identical levels. Other assumptions stay at their own central values.
const fields=['year','totalBenefits','totalContributions','publicContributions','pensionGap','pensionTaxTransfer','mutuaPensionTransfer','meiContributions','averagePensionAnnual','fundedAssets','debtGDP','totalPublicRevenue','interest','fundedInvestmentReturn','fundedAssetsStart','fundedBequests','fundedRestructuringLoss','extraFundedAssetsStart','extraFundedAssets','extraInvestmentReturn','extraBenefits','extraBequests','extraLoss','fundedContributions','fundedExtraContributions','lafferOutput','crisisHours','combinedHours','publicPensionContributions','publicBenefits','fundedBenefits','fundedPooledBalances','debt','primaryBalance','workers','structuralPensionGap','publicRetirementBenefits','otherPensionBenefits'];
export function stocks(t){
 const groups=Object.values(t.generations??{});
 if(!groups.length)return t.fundedAssets===0?[0,0]:[null,null];
 return ['individual','collective'].map(k=>groups.reduce((s,g)=>s+(g[k]??0),0));
}
export function fundLedger(t,system=''){
 const fail=k=>{throw Error('Reservas · '+system+' · '+t.year+' · '+k);};
 const tol=Math.max(.05,Math.abs(t.fundedAssets)*1e-9);
 const check=(name,x,max=Infinity)=>{
  if(!Number.isFinite(x)||x < -tol||x>max+tol)fail(name);
 };
 check('patrimonio',t.fundedAssets);
 check('activo',t.activeFundedAssets);
 check('jubilados',t.retiredFundedAssets);
 check('extra incluido',t.extraFundedAssets,t.fundedAssets);
 if(!t.generations)fail('sin cohortes');
 for(const [birth,g] of Object.entries(t.generations))
  for(const k of ['individual','collective','capital'])check(k+' · '+birth,g[k]);
 if(t.extraActiveAssets!=null||t.extraRetiredAssets!=null||t.extraIndividual!=null||Object.values(t.generations).some(g=>g.extraIndividual!=null)){
  const groups=Object.values(t.generations);
  check('extra activo',t.extraActiveAssets,t.activeFundedAssets);
  check('extra jubilado',t.extraRetiredAssets,t.retiredFundedAssets);
  for(const g of groups){
   check('extra de cohorte',g.extraAssets,g.individual+g.collective);
   check('extra individual',g.extraIndividual,Math.min(g.individual,g.extraAssets));
   check('extra colectivo',g.extraAssets-g.extraIndividual,g.collective);
  }
  const ownExtra=groups.reduce((n,g)=>n+g.extraIndividual,0);
  check('extra colectivo activo',t.extraActiveAssets-ownExtra,t.activeFundedAssets-stocks(t)[0]);
  if(Math.abs(t.extraActiveAssets+t.extraRetiredAssets-t.extraFundedAssets)>tol||
     Math.abs(groups.reduce((n,g)=>n+g.extraAssets,0)-t.extraFundedAssets)>tol)fail('origen del ahorro adicional');
 }
 const [own,collective]=stocks(t);
 const active=t.activeFundedAssets,retired=t.retiredFundedAssets;
 const converted=Object.values(t.generations).reduce((s,g)=>s+(g.capital??0),0);
 check('individual',own);
 if(t.newRetirementAwards!=null){
  const reported=t.newRetirementAwards*t.newAwardFundedCapitalPerRetiree;
  if(!Number.isFinite(reported)||Math.abs(converted-reported)>tol)fail('capital convertido frente a altas');
 }
 const split=active-own;
 const residual=t.fundedAssets-own-split-retired;
 if(!Number.isFinite(residual)||Math.max(Math.abs(residual),Math.abs(collective-split-retired),-split)>Math.max(.05,t.fundedAssets*1e-9))fail('desglose sin conciliar');
 return [t.year,...[own,split,retired,t.fundedAssets,t.extraFundedAssets??0,converted,residual].map(x=>x/1e6),
  t.workers>0?active/t.workers:null,t.fundedRecipients>0?retired/t.fundedRecipients:null,t.fundedBenefits>0?retired/t.fundedBenefits:null];
}
const cashLabels=['apertura','aportaciones','rendimientos','prestaciones','herencias','pérdidas','cierre'];
function checkCash(values,t,system,label){
 const fail=reason=>{throw Error(label+' · '+system+' · '+t.year+' · '+reason);};
 for(const [i,x] of values.entries())if(!Number.isFinite(x))fail(cashLabels[i]+' sin dato');
 const [opening,dues,gain,paid,bequests,loss,end]=values;
 const tolerance=Math.max(.05,Math.abs(opening)*1e-9,Math.abs(end)*1e-9);
 for(const [i,x] of values.entries())if(i!==2&&x < -tolerance)fail(cashLabels[i]+' con signo incompatible');
 const residual=opening+dues+gain-paid-bequests-loss-end;
 if(!Number.isFinite(residual)||Math.abs(residual)>tolerance)fail('movimientos sin conciliar');
 return residual;
}
export function checkPublic(t){
 function balance(label,total,...parts){
  const values=[total,...parts];
  const tolerance=Math.max(.05,...values.map(x=>Math.abs(x)*1e-9));
  if(!values.every(Number.isFinite)||Math.abs(total-parts.reduce((a,b)=>a+b,0))>tolerance)
   throw Error('Descuadre · '+label+' · '+t.year);
 }
 balance('prestaciones públicas',t.publicBenefits,t.publicRetirementBenefits,t.otherPensionBenefits);
 balance('prestaciones totales',t.totalBenefits,t.publicBenefits,t.fundedBenefits);
 balance('cuotas ordinarias',t.totalContributions,t.publicContributions,t.fundedContributions);
 balance('cuotas públicas',t.publicContributions,t.publicPensionContributions,t.meiContributions);
 balance('brecha pública',t.publicBenefits,t.pensionGap,t.publicPensionContributions,t.pensionTaxTransfer,t.mutuaPensionTransfer);
 balance('brecha estructural',t.pensionGap,t.structuralPensionGap,t.fundedContributions);
}
import {previousYears} from './generations.js';
export function checkGroups(groups,o={}){
 const rate=1+o.discount/100;
 const factors=[1/rate,rate**(2026-o.year)];
 const low=Math.min(...factors),high=Math.max(...factors);
 for(const [id,[monthly,paid,pv,remaining,prior]] of Object.entries(groups)){
  const data=groups[id];
  if(data.length!==5){
   const [years,work,peak,last,pub,priv,dues]=data.slice(5);
   const close=(a,b)=>Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));
   if(data.length>=15){
    const [benefitsPV,otherPV,duesPV]=data.slice(12);
    if(o.discount!=null){
     if(!(rate>0)||!Number.isFinite(high)||!Number.isFinite(low)||o.year<2027)throw Error('Horizonte o descuento incorrecto.');
     const within=(value,pos,neg=0)=>{
      const tol=1e-9*Math.max(1,(pos-neg)*high);
      return value>=pos*low+neg*high-tol&&value<=pos*high+neg*low+tol;
     };
     if(!within(benefitsPV,pub+priv)||!within(duesPV,dues)||
        data.length===17&&(data[15]<0||data[16]>0||!within(otherPV,data[15],data[16])))
      throw Error('VAN fuera de los límites del descuento · '+id);
    }
    const scale=Math.max(1,benefitsPV,Math.abs(otherPV),duesPV);
    if(!data.slice(12).every(Number.isFinite)||benefitsPV<0||duesPV<0||
       Math.abs(pv-(benefitsPV+otherPV-duesPV))>1e-9*scale||
       (benefitsPV===0)!==(pub+priv===0)||(duesPV===0)!==(dues===0))
     throw Error('Grupo con VAN incompatible · '+id);
   }
   if(![12,15,17].includes(data.length)||data.slice(5,12).some(x=>!Number.isFinite(x)||x<0)||last>peak||
     (peak===0)!==(remaining===null)||peak>0&&!close(remaining,100*last/peak)||
     (years===0)!==(monthly===null)||!close(paid??0,pub+priv)||!close((monthly??0)*12*years,(pub+priv)*1e6)||
     !peak&&(years||work||dues)||!work&&dues>0)
    throw Error('Grupo con denominadores o pagos incompatibles · '+id);
   if(!id.includes('/')){
    const parts=Array.from({length:10},(_,i)=>groups[id+'/'+(i+1)]);
    if(parts.every(Boolean)){
     const sumPV=parts.reduce((a,g)=>a+g[2],0);
     if(Math.abs(data[2]-sumPV)>1e-9*Math.max(1,...parts.map(g=>Math.abs(g[2])),...data.slice(12).map(Math.abs)))
      throw Error('Grupo con VAN sin conciliar por decil · '+id);
    }
    if(parts.every(Boolean))for(const j of [5,6,8,9,10,11,...(data.length>=15?data.length===17?[12,13,14,15,16]:[12,13,14]:[])])
     if(!close(data[j],parts.reduce((a,g)=>a+g[j],0)))throw Error('Grupo sin conciliar por decil · '+id);
   }
  }
  const birth=Number(id.split('/')[0]);
  if(!Number.isInteger(birth)||prior!==Number(previousYears(birth,Number(id.split('/')[1]??0),o.legacyPrior&&birth!==o.birth?{}:o)>0)||
     (monthly!==null&&!Number.isFinite(monthly))||(paid!==null&&!Number.isFinite(paid))||
     (monthly===0)!==(paid===0)||(monthly==null)!==(paid==null)||monthly<0||paid<0||!Number.isFinite(pv)||
     (remaining!=null&&(!Number.isFinite(remaining)||remaining<0||remaining>100)))
   throw Error('Grupo con datos incompatibles · '+id);
 }
 return groups;
}
export function checkYear(t,previous,system){
 const linked=typeof previous==='object'&&previous!==null;
 if(linked&&previous.year!==t.year-1)throw Error('Ejercicios no consecutivos · '+system+' · '+t.year);
 const opening=linked?t.extraFundedAssetsStart:previous;
 const raw=[opening,t.fundedExtraContributions,t.extraInvestmentReturn,t.extraBenefits,t.extraBequests,t.extraLoss,t.extraFundedAssets];
 const residual=checkCash(raw,t,system,'Ahorro adicional');
 const total=[t.fundedAssetsStart,t.fundedContributions+t.fundedExtraContributions,t.fundedInvestmentReturn,t.fundedBenefits,t.fundedBequests,t.fundedRestructuringLoss,t.fundedAssets];
 if(!Number.isFinite(t.fundedContributions))throw Error('Cuota ordinaria sin dato · '+system+' · '+t.year);
 const allResidual=checkCash(total,t,system,'Caja total');
 const ordinary=total.map((x,i)=>x-raw[i]);
 const ordinaryResidual=checkCash(ordinary,t,system,'Caja ordinaria derivada');
 const lines=[['Ordinario derivado',...ordinary,ordinaryResidual],['Adicional',...raw,residual],['Total',...total,allResidual]];
 for(const k of ['publicBenefits','publicRetirementBenefits','otherPensionBenefits','publicPensionContributions']){
  if(t[k]!=null&&(!Number.isFinite(t[k])||t[k]<-.05))throw Error('Flujo incompatible · '+k+' · '+t.year);
 }
 if(!linked)return {lines,links:[]}; // Single-year calculation without a previous row.
 const prior=[previous.fundedAssets-previous.extraFundedAssets,previous.extraFundedAssets,previous.fundedAssets];
 const links=lines.map(([label,start],i)=>{
  const end=prior[i],delta=start-end,tol=Math.max(.05,Math.abs(start)*1e-9,Math.abs(end)*1e-9);
  if(!Number.isFinite(delta)||end < -tol||Math.abs(delta)>tol)
   throw Error('Apertura sin conciliar · '+system+' · '+t.year+' · '+label+' · '+delta+' €');
  return [end/1e6,delta,end===0?null:100*delta/end,tol];
 });
 return {lines,links};
}
export function annualSources(t,previous,system){
 const {lines,links}=checkYear(t,previous,system);
 const extra=savingsLedger(t,lines[1][1],system);
 return {links,flows:extra.flows,stocksBySource:extra.stocksBySource,
  sources:lines.map(([name,...amounts])=>[t.year,name,...amounts.map(x=>x/1e6)])};
}
export function savingsLedger(t,opening,system){
 const groups=Object.values(t.generations);
 const [own]=stocks(t),extra=groups.reduce((s,g)=>s+g.extraIndividual,0);
 const flows=[opening,t.fundedExtraContributions,t.extraInvestmentReturn,t.extraBenefits,t.extraBequests,t.extraLoss];
 const raw=[...flows,t.extraFundedAssets];
 const residual=checkCash(raw,t,system,'Ahorro adicional');
 if(!Number.isFinite(extra))throw Error('Extra individual sin dato · '+system+' · '+t.year);
 const stocksBySource=[
  ['Individual activo',own,extra],
  ['Colectivo activo',t.activeFundedAssets-own,t.extraActiveAssets-extra],
  ['Jubilación',t.retiredFundedAssets,t.extraRetiredAssets],
  ['Total',t.fundedAssets,t.extraFundedAssets]
 ].map(([label,total,additional])=>[t.year,label,(total-additional)/1e6,additional/1e6,total/1e6]);
 return {raw,residual,stocksBySource,flows:[t.year,...[...flows,t.extraFundedAssets,residual].map(x=>x/1e6)]};
}
export const compact=run=>({years:run.years.map((t,i)=>{
 if(i){checkYear(t,run.years[i-1],run.config?.system??'Ensayo');checkPublic(t);}
 const [individual,collective]=stocks(t);
 return {...Object.fromEntries(fields.map(k=>[k,t[k]])),individual,collective};
})});
export const maxPoints=o=>o.limitDebt==='yes'||o.limitCost==='yes'||o.effortCheck==='yes'||o.minPension==='yes'||o.fullOnly==='yes'||o.probe==='yes'||o.jointBands==='yes'&&o.target?.startsWith('life')?(o.budget??80):Math.min(o.budget??80,Number(o.mesh??5)+(Number(o.mesh??5)-1)*(o.depth+2));
function indicators(run,year){
 const years=run.years.filter(t=>t.year>=2027&&t.year<=year),t=years.at(-1);
 const sum=k=>years.every(r=>Number.isFinite(r[k]))?years.reduce((a,r)=>a+r[k],0)/1e6:null;
 return [t.averagePensionAnnual/12,t.debtGDP,t.fundedAssets/1e6,t.totalPublicRevenue>0?100*t.interest/t.totalPublicRevenue:null,
  sum('interest'),sum('publicPensionContributions'),sum('fundedContributions'),sum('fundedExtraContributions'),
  sum('structuralPensionGap'),sum('publicBenefits'),sum('fundedBenefits'),(t.individual??NaN)/1e6,(t.collective??NaN)/1e6,t.debt/1e6,sum('publicRetirementBenefits'),sum('otherPensionBenefits'),sum('totalContributions')].map(x=>Number.isFinite(x)?x:null);
}
export function checkSearch(o){
 const limits={realReturn:[-5,8],realWageGrowth:[-2,4],realInterestRate:[-2,6]};
 const key=o.axis,n=Number(o.mesh??5),budget=o.budget??80;
 if(!Object.hasOwn(limits,key))throw Error('Factor de búsqueda desconocido.');
 const [lo,hi]=limits[key];
 if(![o.left,o.right].every(Number.isFinite)||o.left<lo||o.right>hi||o.left>=o.right)
  throw Error('Revisa el intervalo de '+key+' ('+lo+' a '+hi+' %). Desde debe ser menor que Hasta.');
 if(!Number.isInteger(n)||n<2||!Number.isInteger(budget)||budget<n)throw Error('El presupuesto debe cubrir los '+n+' niveles iniciales.');
 if(o.refineBase!=null&&(!Array.isArray(o.refineBase)||o.refineBase.length<n||o.refineBase.length>budget||
  new Set(o.refineBase).size!==o.refineBase.length||o.refineBase.some(x=>!Number.isFinite(x)||x<o.left||x>o.right)))
  throw Error('Malla de refinamiento incompatible.');
 return {key,n,budget};
}
export function search(o,configs,solve,reports={},priorLevels=[]){
 const {key,n,budget}=checkSearch(o);
 const rows=[['Factor','Indicador','Nivel común %','Alternativa','Referencia','Δ','Estado','Desde %','Hasta %','Cobertura','Motivos','Diagnóstico conjunto','Filtros conjuntos']];
 const lifeIndex={lifeMean:0,lifePaid:1,lifePV:2}[o.target];
 const samples=new Map(),conditions=new Map();
 function diagnose(x,status){
  const rules=[...conditions.get(x)];
  if(o.fullOnly==='yes'&&lifeIndex!=null)rules.push(['Cobertura',status==='Trayectoria casi completa']);
  const rejected=rules.filter(([,ok])=>!ok);
  return [!rules.length?'Sin filtros':rejected.some(([,ok])=>ok===false)?'No cumple':rejected.length?'Sin datos':'Cumple',
   rejected.map(([label,ok])=>label+(ok==null?' sin dato':'')).join(', '),conditions.get(x).some(([,ok])=>ok===false)];
 }
 function outcome(x,status,d){
  if(d==null)return status==='Nacional'||status==='Sin datos'?'Datos insuficientes':'Cobertura insuficiente';
  if(Math.abs(d)>o.tolerance)return 'Sin coincidencia';
  const [verdict,,economicFailure]=diagnose(x,status);
  if(economicFailure)return 'Coincidencia fuera de condiciones';
  if(verdict==='Sin datos')return 'Coincidencia sin verificar';
  if(verdict==='No cumple')return 'Cobertura insuficiente';
  return 'Equilibrio que cumple las condiciones';
 }
 const coverage=pair=>{
  if(pair.some(g=>!g))return 'Sin datos';
  if(pair.every(g=>g[0]==null))return 'Sin jubilación observada';
  if(pair.some(g=>g[0]==null))return 'Inicio de percepción diferente';
  return pair.some(g=>g[3]==null||g[3]>1||g[4])?'Comparación parcial':'Trayectoria casi completa';
 };
 const pairAt=(x,id)=>samples.get(x).map(g=>g[id]);
 function gap(x,id){
  const pair=pairAt(x,id);
  if(pair.some(g=>g?.[0]==null||g[lifeIndex]==null))return null;
  return pair[0][lifeIndex]-pair[1][lifeIndex];
 }
 const seen=new Map(),table=[['Nivel %','Caso','Pensión €/mes','Deuda % PIB','Fondo M€','Interés / 100 € ingresados','Intereses acum.','Cuotas públicas acum.','Transición acum.','Extra acum.','Brecha estructural acum.','Prestaciones públicas acum.','Privadas acum.','Individual','Común','Deuda M€','Jubilación pública acum.','Otras públicas acum.','Cuotas ordinarias con MEI acum.','Filtros conjuntos']];
 reports.Niveles=table;
 if(['minPension','limitDebt','limitCost','effortCheck'].some(k=>o[k]==='yes'))reports.Margenes=[['Nivel %','Filtro','Unidad','Alternativa','Referencia o límite','Exceso','Redondeo admitido','Estado']];
 const index={pension:0,debt:1,fund:2,burden:3,interest:4,transition:6,extra:7}[o.target];
 function point(x){
  if(seen.has(x))return seen.get(x);
  if(seen.size>=budget)return undefined;
  const runs=configs.map((cfg,i)=>solve({...cfg,[key]:x/100},i));
  const [a,b]=runs.map(r=>indicators(r,o.year));
  const id=o.band?o.birth+'/'+o.band:String(o.birth);
  const values=lifeIndex==null?[a[index],b[index]]:runs.map(r=>r.groups?.[id]?.[lifeIndex]??null);
  if(lifeIndex!=null)samples.set(x,runs.map(r=>r.groups));
  const status=lifeIndex==null?'Nacional':coverage(pairAt(x,id));
  const diff=a.map((v,j)=>v==null||b[j]==null?null:v-b[j]),d=lifeIndex!=null?gap(x,id):values.every(Number.isFinite)?values[0]-values[1]:null;
  // A positive margin is a violation. Preserve unknowns throughout diagnosis.
  const checks=[];
  function add(label,unit,left,right,sign=1){
   const valid=Number.isFinite(left)&&Number.isFinite(right);
   const excess=valid?sign*(left-right):null;
   const round=valid?8*Number.EPSILON*Math.max(1,Math.abs(left),Math.abs(right)):null;
   const ok=valid?excess<=round:null;
   checks.push([label,ok,valid&&Math.abs(excess)<=round?0:excess]);
   reports.Margenes.push([x,label,unit,left,right,excess,round,ok==null?'Sin dato':ok?'Cumple':'No cumple']);
  }
  if(o.minPension==='yes')add('Pensión nacional','€/mes',a[0],b[0],-1);
  if(o.limitDebt==='yes')add('Deuda','% PIB',a[1],o.debtLimit);
  if(o.limitCost==='yes')add('Intereses','€/100 €',a[3],o.costLimit);
  if(o.effortCheck==='yes'){
   add('Cuotas','M€',a[16],b[16]);
   add('Extra','M€',a[7],b[7]);
  }
  conditions.set(x,checks);
  const [verdict,reason]=diagnose(x,status);
  table.push([x,'Alternativa',...a,verdict],[x,'Referencia',...b,null],[x,'Δ',...diff,null]);
  rows.push([key,o.target,x,...values,d,d==null?(lifeIndex==null?'Sin dato':status):Math.abs(d)<=o.tolerance?'Dentro de tolerancia':'Evaluado',null,null,status,reason,outcome(x,status,d),verdict]);
  seen.set(x,d);return d;
 }
 const grid=Array.from({length:n},(_,i)=>o.left+(o.right-o.left)*i/(n-1));
 // Normalize the factor after converting the cached decimal back to percent.
 const norm=x=>Number(x.toPrecision(14));
 const previous=new Set((o.refineBase??priorLevels).filter(Number.isFinite).map(norm).filter(x=>x>=o.left&&x<=o.right));
 const initial=new Set([...grid.map(norm),...previous]);
 if(initial.size>budget)throw Error('El presupuesto no cubre los niveles guardados y la malla inicial.');
 initial.forEach(point);
 // Breadth-first exploration. All origin bands share each economic pair.
 const primary=o.band?o.birth+'/'+o.band:String(o.birth);
 const ids=lifeIndex!=null&&o.jointBands==='yes'?[...new Set([primary,...Array.from({length:10},(_,i)=>o.birth+'/'+(i+1))])].sort():[primary];
 if(o.focusGroup!=null){
  if(lifeIndex==null||typeof o.focusGroup!=='string'||!samples.get(initial.values().next().value).every(g=>Object.hasOwn(g,o.focusGroup)))
   throw Error('Grupo de refinamiento no disponible.');
  if(!ids.includes(o.focusGroup))ids.push(o.focusGroup);
 }
 const value=(x,id)=>lifeIndex==null?seen.get(x):gap(x,id);
 const eligible=(x,id)=>!diagnose(x,lifeIndex==null?'Nacional':coverage(pairAt(x,id)))[1];
 const spacing=(o.right-o.left)/(n-1);
 const candidates=()=>{
  const xs=[...seen.keys()].sort((a,b)=>a-b),todo=new Set(),edges=new Set(),probes=new Set();
  const byGroup=new Map(ids.map(id=>[id,new Set()])),coverageEdges=new Map(ids.map(id=>[id,new Set()]));
  for(let j=1;j<xs.length;j++){
   const a=xs[j-1],b=xs[j],mid=norm((a+b)/2);
   if(mid<=a||mid>=b)continue;
   const request=(list,group=ids)=>{list.add(mid);for(const id of group)byGroup.get(id).add(mid);};
   // Inspect the first subdivision and a second one at either boundary.
   const wide=b-a>spacing*.75||((j===1||j===xs.length-1)&&b-a>spacing*.375);
   function inspect(u,v,left,right,group){
    if(o.probe!=='yes'||u==null||v==null)return;
    if(wide&&u!==v)request(probes,group);
    // A peak may hide an exclusion, a trough may hide an admissible interval.
    const turn=(l,m,r)=>l!=null&&r!=null&&(l!==m||m!==r)&&(m-l)*(r-m)<=0;
    if(turn(left,u,v)||turn(u,v,right))request(edges,group);
   }
   conditions.get(a).forEach(([,ok,u],k)=>{
    const [,other,v]=conditions.get(b)[k];
    if(ok!==other)request(edges);
    inspect(u,v,conditions.get(xs[j-2])?.[k][2],conditions.get(xs[j+1])?.[k][2]);
   });
   for(const id of ids){
    const u=value(a,id),v=value(b,id);
    if(u==null||v==null){
     if(o.probe==='yes'&&lifeIndex!=null&&(u==null)!==(v==null)){
      request(edges,[id]);coverageEdges.get(id).add(mid);
     }
     continue;
    }
    if(u*v<0&&Math.min(Math.abs(u),Math.abs(v))>o.tolerance)request(todo,[id]);
    if(eligible(a,id)!==eligible(b,id))request(edges,[id]);
    const distance=i=>xs[i]==null?null:Math.abs(value(xs[i],id)??NaN);
    inspect(Math.abs(u),Math.abs(v),distance(j-2),distance(j+1),[id]);
   }
  }
  return {roots:[...todo],borders:[...edges].filter(x=>!todo.has(x)),gaps:[...probes].filter(x=>!todo.has(x)&&!edges.has(x)),byGroup,coverageEdges};
 };
 for(let pass=0;pass<(o.refineBase?2:Number(o.depth)+(o.probe==='yes'?1:0))&&seen.size<budget;pass++){
  const {roots,borders,gaps}=candidates(),room=budget-seen.size;
  if(!roots.length&&!borders.length&&!gaps.length)break;
  const reserve=Math.min(gaps.length,Math.floor(room/4));
  const quota=Math.min(roots.length,room-reserve),edge=Math.min(borders.length,room-reserve-quota);
  for(const [list,count] of [[roots,quota],[borders,edge],[gaps,Math.min(gaps.length,room-quota-edge)]]){
   for(let j=0;j<count;j++)point(list[Math.floor((j+.5)*list.length/count)]);
  }
 }
 const {roots,borders,gaps,byGroup,coverageEdges}=candidates();
 const pending=roots.length+borders.length+gaps.length;
 const levels=[...seen.keys()].sort((a,b)=>a-b);
 const widths=levels.slice(1).map((v,i)=>v-levels[i]);
 reports.Malla=[['Puntos','Presupuesto','Cruces pendientes %','Fronteras o extremos pendientes %','Estado','Sondeos pendientes %','Paso mínimo p. p.','Paso máximo p. p.','Niveles anteriores','Niveles nuevos'],
  [seen.size,budget,roots.join(' · '),borders.join(' · '),pending?(seen.size>=budget?'Presupuesto agotado':'Límite de refinamiento'):'Sin candidatos adicionales en la malla explorada',gaps.join(' · '),Math.min(...widths),Math.max(...widths),previous.size,seen.size-previous.size]];
 // Report contiguous sampled points, never claim that untested interiors are feasible.
 reports.Zonas=[['Grupo','Primer nivel %','Último nivel %','Puntos admisibles consecutivos','Lectura','Anterior evaluado %','Siguiente evaluado %']];
 const reasons=['Pensión nacional','Deuda','Intereses','Cuotas','Extra'];
 reports.Diagnostico=[['Grupo','Puntos','Indicador disponible','Filtros económicos completos','Falta algún filtro','Cobertura insuficiente','Coincidencias sin verificar','Admisibles',...reasons,'Dentro de tolerancia','Fronteras de cobertura pendientes %','Sin comparación','Comparación parcial','Pendientes del grupo %']];
 function summaryState(id,name){
  const count=new Map(),failures=reasons.map(()=>0);
  let known=0,missing=0,incomplete=0,near=0,partial=0;
  const outstanding=byGroup.get(id)??new Set();
  for(const x of levels){
   const status=lifeIndex==null?'Nacional':coverage(pairAt(x,id)),d=value(x,id);
   const label=outcome(x,status,d),checks=conditions.get(x);
   count.set(label,(count.get(label)??0)+1);
   if(d!=null){known++;if(status==='Comparación parcial')partial++;if(Math.abs(d)<=o.tolerance)near++;}
   if(lifeIndex!=null&&status!=='Trayectoria casi completa')incomplete++;
   if(checks.some(([,ok])=>ok==null))missing++;
   for(const [k,ok] of checks)if(ok===false)failures[reasons.indexOf(k)]++;
  }
  const n=k=>count.get(k)??0;
  if(name)reports.Diagnostico.push([name,levels.length,known,levels.length-missing,missing,incomplete,n('Coincidencia sin verificar'),n('Equilibrio que cumple las condiciones'),...failures,near,[...(coverageEdges.get(id)??[])].join(' · '),levels.length-known,partial,[...outstanding].join(' · ')]);
  for(const k of ['Equilibrio que cumple las condiciones','Coincidencia sin verificar','Coincidencia fuera de condiciones'])if(n(k))return k;
  if(coverageEdges.get(id)?.size)return 'Falta comprobar cuándo comienza el cobro';
  if(!known)return lifeIndex==null?'Datos insuficientes':'Sin percepción comparable en la muestra';
  if(n('Cobertura insuficiente')&&o.fullOnly==='yes'&&near)return 'Coincidencia con cobertura insuficiente';
  if(known<levels.length)return 'Cobertura parcial del intervalo';
  return outstanding.size?'Exploración pendiente':'Sin coincidencias en los puntos evaluados';
 }
 for(const id of ids){
  const name=lifeIndex==null?'Nacional':id;
  const conclusion=summaryState(id,name);
  let start=null,found=false;
  for(let i=0;i<=levels.length;i++){
   const x=levels[i],d=x==null?null:value(x,id);

   if(d!=null&&Math.abs(d)<=o.tolerance&&eligible(x,id)){start??=i;continue;}
   if(start==null)continue;
   reports.Zonas.push([name,levels[start],levels[i-1],i-start,i-start===1?'Punto aislado':'Zona muestreada',levels[start-1]??null,x??null]);
   found=true;start=null;
  }
  if(!found)reports.Zonas.push([name,null,null,0,conclusion,null,null]);
 }
 if(o.target==='lifePV'){
  reports.VanObservado=[['Grupo','Nivel %','VAN A M€','VAN R M€','Δ M€','Cobertura','Equilibrio']];
  for(const id of ids)for(const x of levels){
   const pair=pairAt(x,id),[a,b]=pair.map(g=>g?.[2]??null),status=coverage(pair);
   reports.VanObservado.push([id,x,a,b,a==null||b==null?null:a-b,status,gap(x,id)==null?(a==null||b==null?'Datos insuficientes':'Solo flujos observados'):outcome(x,status,gap(x,id))]);
  }
 }
 let flips=0;
 for(let i=1;i<levels.length;i++){
  const a=levels[i-1],b=levels[i],u=point(a),v=point(b);
  let state=null;
  if(u==null||v==null)state='Intervalo sin información';
  else if(Math.max(Math.abs(u),Math.abs(v))<=o.tolerance)state='Extremos dentro de tolerancia';
  else if(u*v<0&&Math.min(Math.abs(u),Math.abs(v))>o.tolerance){flips++;state=seen.size>=budget?'Pendiente por presupuesto':'Cambio de signo sin igualdad verificada';}
  if(state)rows.push([key,o.target,null,null,null,null,state,a,b]);
 }
 if(samples.size){
  const summary=[['Nacimiento / D origen','Indicador','Niveles válidos','Más próximo %','Δ mínima con signo','Dentro de tolerancia %','Intervalos con cambio de signo','Niveles sin comparación','Cobertura observada','Estado de malla','Niveles admisibles %','Más próximo admisible %','Δ admisible','Coincidencias admisibles %','Exclusiones por nivel','Dictamen conjunto']];
  reports.Precision=[['Grupo','Búsqueda','Niveles comparables','Cruces sin resolver','Menor intervalo con cruce (p. p.)','Δ absoluta más próxima','Siguiente paso','Δ absoluta admisible más próxima','Dictamen conjunto']];
  const points=[...samples.keys()].sort((a,b)=>a-b);
  const ids=new Set(points.flatMap(x=>samples.get(x).flatMap(g=>Object.keys(g))));
  for(const id of ids){
   let best=null,last=null,count=0,eligible=null;
   const allowed=[],matched=[],excluded=[];
   const near=[],cross=[],widths=[],missing=[],states=new Set();
   for(const x of points){
    states.add(coverage(pairAt(x,id)));
    const d=gap(x,id);
    if(d==null){missing.push(x);last=null;continue;}
    count++;
    const [,reason]=diagnose(x,coverage(pairAt(x,id)));
    if(reason)excluded.push(x+' % · '+reason);
    else{
     allowed.push(x);
     if(Math.abs(d)<=o.tolerance)matched.push(x);
     if(!eligible||Math.abs(d)<Math.abs(eligible.d))eligible={x,d};
    }
    if(!best||Math.abs(d)<Math.abs(best.d))best={x,d};
    if(Math.abs(d)<=o.tolerance)near.push(x);
    if(last&&d*last.d<0){
     cross.push([last.x,x].join(' – '));
     if(Math.min(Math.abs(d),Math.abs(last.d))>o.tolerance)widths.push(x-last.x);
    }
    last={x,d};
   }
   const targeted=byGroup.has(id);
   const border=missing.length&&count;
   const more=widths.length>0||byGroup.get(id)?.size||border;
   const general=summaryState(id);
   const verdict=near.length?general:
    widths.length?(targeted?'Cambio de signo pendiente de resolver':'Cruce pendiente en niveles compartidos'):
    border?'Cambio de cobertura · falta comparar parte del intervalo':general;
   for(const zone of reports.Zonas.slice(1))if(zone[0]===id&&zone[3]===0)zone[4]=verdict;
   const action=!count?'Sin percepción comparable en la muestra':
    !more?(!eligible?'Ningún nivel cumple los filtros':matched.length?'Dentro de tolerancia':'Sin cruce pendiente observado'):
    (border?'Cambio de cobertura · ':'')+(seen.size>=90?'Límite máximo · acotar el intervalo y recalcular':
     border&&o.probe!=='yes'?'Activar sondeos':seen.size>=budget?'Ampliar presupuesto al refinar':
     !targeted?'Seleccionar para refinar':matched.length&&!widths.length&&!border?'Dentro de tolerancia · revisar sondeos':'Refinar');
   reports.Precision.push([id,targeted?'Refinamiento activo':'Solo niveles compartidos',count,widths.length,
    widths.length?Math.min(...widths):null,best?Math.abs(best.d):null,action,eligible?Math.abs(eligible.d):null,verdict]);
   summary.push([id,o.target,count,best?.x??null,best?.d??null,near.join(' · '),cross.join(' · '),missing.join(' · '),[...states].join(' · '),count===0?'No evaluable':near.length?'Dentro de tolerancia matemática':widths.length?(seen.size>=budget?'Presupuesto agotado':'Cambio de signo'):missing.length?'Malla incompleta':'Sin cruce detectado',
    allowed.join(' · '),eligible?.x??null,eligible?.d??null,matched.join(' · '),excluded.join(' | '),
    verdict]);
  }
  reports.CrucesVitales=summary;
 }
 if(!flips&&rows.slice(1).every(v=>v[6]==='Evaluado')){
  const xs=[...seen.keys()].sort((a,b)=>a-b);
  if(!xs.some((x,i)=>i&&seen.get(x)*seen.get(xs[i-1])<0))rows.push([key,o.target,null,null,null,null,'Sin cruce detectado en la malla',o.left,o.right]);
 }
 return rows;
}
export function recoveryStats(values){
 let first=null,last=null,streak=0,longest=0,count=0,relapses=0,sustained=null;
 for(const [year,d] of values){
  if(d<-.005){
   if(sustained!=null){last=year;relapses++;}
   sustained=null;count++;longest=Math.max(longest,++streak);
  }else{
   if(streak){first??=year;sustained=year;}
   streak=0;
  }
 }
 return [first,sustained,last,relapses,count,longest,values.at(-1)?.[1]??null];
}
const money=['Ingresos','Cuotas públicas','Pensión pública','Prestación privada','Saldo primario','Intereses','Deuda','Individual','Colectivo','Aportaciones','Rendimiento'];
function amounts(t){
 const pool=t.collective;
 return [t.totalPublicRevenue,t.publicPensionContributions,t.publicBenefits,t.fundedBenefits,t.primaryBalance,t.interest,t.debt,t.individual,pool,t.fundedContributions+t.fundedExtraContributions,t.fundedInvestmentReturn].map(x=>x/1e6);
}
export function impacts(bases,experiments,o){
 const rows=[['Caso','Ensayo','Año',...money.map(k=>'Δ '+k+' M€'),'Δ pensión €/mes','Δ fondo/cotizante €']];
 const recovery=[['Caso','Ensayo','Pérdida máxima frente al central M€','Recupera saldo previo','Alcanza senda central tras pérdida','Δ prestaciones acumuladas M€','Δ deuda final M€','Δ aportaciones acumuladas M€','Δ rendimientos acumulados M€']];
 const tracking=[['Caso','Ensayo','Comparación','Primera recuperación','Mantenida hasta cierre','Última recaída','Recaídas','Años debajo','Mayor racha','Diferencia final en € o puntos de índice']];
 const totals=[['Caso','Públicas M€','Privadas M€','Cuotas públicas M€','Desvío M€','Extra M€','Intereses M€','Deuda final M€','Fondo final M€']];
 for(const [i,base] of bases.entries()){
  const label=i?'Referencia':'Alternativa';
  const years=base.years.filter(t=>t.year>=2027&&t.year<=o.year),end=years.at(-1);
  totals.push([label,...['publicBenefits','fundedBenefits','publicPensionContributions','fundedContributions','fundedExtraContributions','interest'].map(k=>years.reduce((s,t)=>s+t[k],0)/1e6),end.debt/1e6,end.fundedAssets/1e6]);
  const modes=experiments[i]??{};
  const start=modes.start;
  if(!start)continue;
  const ref=base.years.find(t=>t.year===start-1).fundedAssets;
  const byYear=new Map();
  for(const [name,run] of Object.entries(modes)){
   if(name==='start')continue;
   const gaps=[[],[],[],[]];
   let index=100,central=100;
   const grow=(x,t)=>{
    const exposure=t.fundedAssetsStart+(t.fundedContributions+t.fundedExtraContributions)/2;
    return exposure>0&&x!=null?x*(1+t.fundedInvestmentReturn/exposure):null;
   };
   let worst=0,prior=null,catchup=null,loss=false,below=false,paid=0,debt=0,dues=0,gains=0;
   for(const t of years.filter(t=>t.year>=start)){
    const e=run.years.find(x=>x.year===t.year),c=amounts(t);
    const diff=amounts(e).map((v,j)=>v-c[j]);
    const d=e.fundedAssets-t.fundedAssets;
    index=grow(index,e);central=grow(central,t);
    gaps[0].push([t.year,e.fundedAssets-ref]);gaps[1].push([t.year,d]);
    if(e.workers>0&&t.workers>0)gaps[2].push([t.year,e.fundedAssets/e.workers-t.fundedAssets/t.workers]);
    if(index!=null&&central!=null)gaps[3].push([t.year,index-central]);
    worst=Math.max(worst,-d/1e6);
    if(e.fundedAssets<ref)below=true;else if(below)prior??=t.year;
    if(d<-.005)loss=true;else if(loss)catchup??=t.year;
    paid+=diff[2]+diff[3];debt=diff[6];dues+=diff[9];gains+=diff[10];
    const row=[...diff,(e.averagePensionAnnual-t.averagePensionAnnual)/12,
     e.workers>0&&t.workers>0?e.fundedAssets/e.workers-t.fundedAssets/t.workers:null];
    rows.push([label,name,t.year,...row]);
    if(!byYear.has(t.year))byYear.set(t.year,[]);
    byYear.get(t.year).push(row);
   }
   gaps.forEach((g,j)=>{
    const kind=['Saldo previo','Central','Central por cotizante','Índice sin aportaciones frente al central'][j];
    tracking.push([label,name,kind,...(g.length===gaps[0].length?recoveryStats(g):Array(7).fill(null))]);
   });
   recovery.push([label,name,worst,prior??(below?'Sin recuperar':'Sin caída'),catchup??(loss?'Sin recuperar':'Sin pérdida'),paid,debt,dues,gains]);
  }
  for(const [year,v] of byYear)if(v.length===4)rows.push([label,'Interacción',year,...v[0].map((x,k)=>v.some(r=>r[k]==null)?null:x-v[1][k]-v[2][k]-v[3][k])]);
 }
 totals.push(['Δ',...totals[1].slice(1).map((v,i)=>v-totals[2][i+1])]);
 return {Acumulados:totals,...(rows.length>1?{Impactos:rows,Recuperacion:recovery,Recaidas:tracking}:{})};
}
export function cohortTotals(records){
 const groups=records.map(record=>{
  const totals=new Map();
  for(const year of record.years){
   if(year.year<2027)continue;
   for(const v of year.rows){
    const row=totals.get(v.birth)??[0,0,0];
    row[0]+=v.publicSum/1e6;
    row[1]+=(v.privateSum+v.extraRentSum)/1e6;
    row[2]+=v.unclaimed/1e6;
    totals.set(v.birth,row);
   }
  }
  return totals;
 });
 const lines=[['Nacimiento','Pública A','Privada A','Otros pagos A','Pública R','Privada R','Otros pagos R','Δ pública','Δ privada','Δ otros']];
 const years=new Set([...groups[0].keys(),...groups[1].keys()]);
 for(const y of [...years].sort((a,b)=>a-b)){
  const [a,b]=groups.map(g=>g.get(y)??[null,null,null]);
  lines.push([y,...a,...b,...a.map((v,k)=>v==null||b[k]==null?null:v-b[k])]);
 }
 return lines;
}
