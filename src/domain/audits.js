import {inCareer,windowFor} from './life-path.js';
import {MARKET_SHOCK_YEAR} from '../shared/market-shock.js';
import sample from '../../docs/evidence/research-eu-risk/eu-risk-sample-2026-09.json' with {type:'json'};
import {portfolioRealReturn} from '../../data/global-portfolio-1985-2025.js';

const fit=sample.olsExcludingBenchmark;
const slope='slopeBasisPointsPerDebtGDPPoint';
const slopes=sample.leaveOneCountryOutNonBenchmark.map(x=>x[slope]);
const metrics=t=>[t.averagePensionAnnual/12,t.fundedAssets/1e6,t.debtGDP,t.totalPublicRevenue>0?100*t.interest/t.totalPublicRevenue:null];
export function sequence(c,o){
 const returnShocks={},timeline=[];
 const years={dot:[2000,2001,2002],bank:[2008,2009],prices:[2022,2023]}[o.episode];
 if(!years)return {timeline};
 if(o.order==='reverse')years.reverse();
 years.forEach((source,i)=>{
  const y=(o.anchorYear??(o.birth+o.leave+1))+o.offset+i,r=portfolioRealReturn(source);
  const included=y>=2027&&y<=o.year;
  const delta=Math.max(-.6,Math.min(.6,r-c.realReturn-(y===MARKET_SHOCK_YEAR?c.marketShock:0)));
  if(included)returnShocks[y]=delta;
  timeline.push([y,source,100*r,included?Math.abs(delta)>=.6?'Límite ±60 pp':'Aplicado':'Fuera del periodo',included?100*delta:null]);
 });
 return {timeline,runtime:{returnShocks,joint:o.joint==='yes'}};
}
export function inspect(run,record,c,o,simulate,validate){
 const years=run.years.filter(t=>t.year>=2027&&t.year<=o.year);
 if(!o.extraOnly){
 record.debt=reconciliation(years);
 record.finance=years.map(t=>{
  const r=t.riskPremium;
  return [t.year,r?.riskModel,r?100*r.openingDebtGDP:null,r?.calibrationId?r.beyondCalibrationRange?'Fuera':'Dentro':'Sin muestra',
    r?10000*r.referenceSpreadRate:null,r?10000*(r.premiumRate-r.stressPremiumRate):null,r?10000*r.stressPremiumRate:null,
    r?100*r.nominalRate:null,r?.capped?'Sí':'No',t.debtMaturities/1e6,t.debtRefinanced/1e6,t.grossDebtIssuance/1e6,t.interest/1e6,metrics(t)[3]];
 });
 record.adjust=record.years.map(({year,rows})=>{
  let plus=0,minus=0,max=0,assets=0;
  for(const v of rows){
   plus+=Math.max(v.other,0);minus+=Math.max(-v.other,0);max=Math.max(max,Math.abs(v.other));assets+=v.own+v.pool;
  }
  return [year,...[plus,minus,plus+minus,plus-minus,max].map(x=>x/1e6),assets>0?100*(plus+minus)/assets:null];
 });
 }
 const end=years.at(-1);
 record.runs=[['Central','',null,...metrics(end),null,null]];
 const {timeline,runtime}=sequence(c,o);
 record.timeline=timeline;
 const result=(cfg,rt,label)=>{
  const run=simulate(cfg,rt,label);
  if(rt)for(const line of timeline){
   const t=run.years.find(v=>v.year===line[0]);
   const exposure=t&&t.fundedAssetsStart+(t.fundedContributions+t.fundedExtraContributions)/2;
   line.push(exposure>0?100*t.fundedInvestmentReturn/exposure:null,t?100*t.crisisHours:null,t?100*t.lafferOutput:null,t?100*t.combinedHours:null,t?t.totalPublicRevenue/1e6:null,t?t.interest/1e6:null,t?t.publicPensionContributions/1e6:null);
  }
  return metrics(run.years.find(t=>t.year===o.year));
 };
 if(runtime&&Object.keys(runtime.returnShocks).length)record.runs.push(['Episodio',o.joint==='yes'?'Combinado':'Cartera',null,...result(c,runtime,'Episodio'),null,null]);
 if(o.screening!=='yes')return;
 for(const {direction,k,level,prior,step,cfg,s} of screeningSteps(c,validate)){
  if(direction){
   const label=direction===1?'Ascendente':'Descendente';
   const values=cfg?result(cfg,undefined,k):record.runs.at(-1)[0]===label?record.runs.at(-1).slice(3,7):metrics(end);
   record.runs.push([label,k,100*level,...values,100*direction*step,100*(level-prior)]);
  }else record.runs.push(['Europa',cfg?'pb por punto':'No aplicable',cfg?s:null,...cfg?result(cfg,undefined,k):[null,null,null,null],null,null]);
 }
}
export function* screeningSteps(c,validate){
 const axes=[
  ['realWageGrowth',-.02,.04,.005],['realReturn',-.05,.08,.01],['realInterestRate',-.02,.06,.005],
  ['riskPremiumAt10pp',0,.01,.0005]
 ];
 for(const direction of [1,-1]){
  const cfg={...c};
  for(const [k,min,max,step] of direction===1?axes:[...axes].reverse()){
   const prior=cfg[k];
   cfg[k]=Math.max(min,Math.min(max,cfg[k]+direction*step));
   yield {direction,k,level:cfg[k],prior,step,cfg:cfg[k]===prior?null:validate({...cfg})};
  }
 }
 for(const s of [Math.min(...slopes),Math.max(...slopes)]){
  yield {s,k:'Pendiente europea',cfg:c.riskModel==='european-linear'?validate({...c,riskPremiumAt10pp:s/1000}):null};
 }
}
export function audits(records){
 const sheets={
 Deuda:[['Caso','Apertura real del primer año M€','Brecha estructural','Transición','Resto primario','Intereses base','Intereses adicionales','Movimiento de caja y quitas','Revaloración entre años','Cierre','Residuo','Primer año fuera','Años fuera','Pico % PIB','Primer tope','Intereses fuera M€','Cierre base M€']],
 Europa:[['País','Deuda % PIB','Tipo %','Diferencial pb','Ajuste pb','Residuo pb','Pendiente sin país'],...sample.rows.map(v=>{
  const p=v.country==='DE'?null:fit.interceptBasisPoints+fit[slope]*v.debtGDP;
  return [v.country,v.debtGDP,v.yieldPercent,v.spreadBasisPoints,p,p==null?null:v.spreadBasisPoints-p,sample.leaveOneCountryOutNonBenchmark.find(x=>x.excluded===v.country)?.[slope]??null];
 })],
 Financiacion:[['Caso','Año','Modelo','Apertura % PIB','Rango UE','Referencia pb','Recargo deuda pb','Tensión pb','Tipo nominal %','Tope deuda','Vence M€','Refinancia M€','Emite M€','Interés M€','Por 100 € ingresados']],
 Ajustes:[['Caso','Año','Positivos M€','Negativos absolutos M€','Bruto M€','Neto M€','Máximo absoluto M€','Bruto / fondo %']],
 Ensayos:[['Caso','Recorrido','Cambio','Nivel % salvo pb','Pensión €/mes','Fondo M€','Deuda % PIB','Interés por 100 €','Paso solicitado pp','Paso real pp']],
 };
 if(records[0].timeline.length)sheets.Episodio=[['Caso','Año','Origen','Retorno real %','Estado','Desviación pp','Resultado neto / exposición %','Crisis jornada %','Fiscal jornada %','Jornada conjunta %','Ingresos M€','Intereses M€','Cuotas públicas M€']];
 for(const [j,r] of records.entries()){
  const label=j?'Referencia':'Alternativa';
  sheets.Deuda.push([label,...r.debt]);
  for(const [key,field] of [['Financiacion','finance'],['Ajustes','adjust'],['Episodio','timeline']])
   for(const v of r[field])sheets[key].push([label,...v]);
 }
 const effects=new Map();
 let central,prev;
 records[0].runs.forEach((a,i)=>{
  const b=records[1].runs[i],delta=a.slice(3,7).map((x,k)=>x==null||b[k+3]==null?null:x-b[k+3]);
  sheets.Ensayos.push(['Alternativa',...a],['Referencia',...b],['Δ',a[0],a[1],null,...delta,null,null]);
  if(!i)central=delta;
  if(['Ascendente','Descendente'].includes(a[0])){
   if(a[1]===(a[0]==='Ascendente'?'realWageGrowth':'riskPremiumAt10pp'))prev=central;
   if(!effects.has(a[1]))effects.set(a[1],[]);
   const same=Math.abs(a[8]-b[8])<1e-9,step=Math.abs(a[8]);
   effects.get(a[1]).push(delta.map((x,k)=>x==null||prev[k]==null?null:{
    change:Math.abs(x-prev[k]),cross:x*prev[k]<0,touch:x===0||prev[k]===0,
    comparable:same&&step>1e-9,step,partial:step+1e-9<Math.abs(a[7])||Math.abs(b[8])+1e-9<Math.abs(b[7]),
    range:[a,b].map(v=>[v[2]-v[8],v[2]].map(n=>n.toFixed(5)).join(' → ')).join(' / ')
   }));
   prev=delta;
  }
 });
 if(effects.size)sheets.Efectos=[['Factor','Indicador','Pasos comparables','Cambio absoluto medio de Δ','Cruces estrictos','Pasos recortados o nulos','Igualdad en extremo','Cambio por punto efectivo','Intervalos comparables A / R (%)','Cruces con límite o paso desigual'],...[...effects].flatMap(([k,r])=>r[0].map((_,i)=>{
   const v=r.map(x=>x[i]).filter(Boolean),usable=v.filter(x=>x.comparable);
   const mean=f=>usable.length?usable.reduce((s,x)=>s+f(x),0)/usable.length:null;
   return [k,sheets.Ensayos[0][4+i],usable.length,mean(x=>x.change),usable.filter(x=>x.cross).length,v.filter(x=>x.partial).length,usable.filter(x=>x.touch).length,mean(x=>x.change/x.step),usable.filter(x=>x.cross).map(x=>x.range).join(' · '),v.filter(x=>x.cross&&!x.comparable).length];
 }))];
 return sheets;
}
export function reconciliation(years){
 const sum=f=>years.reduce((s,t)=>s+f(t),0);
 const last=years.at(-1),first=years[0];
 const opening=first.openingDebtReal,parts=[
  sum(t=>t.structuralPensionGap),sum(t=>t.fundedContributions),
  sum(t=>-t.primaryBalance-t.pensionGap),sum(t=>t.baseRateInterest),
  sum(t=>t.interest-t.baseRateInterest),
  sum(t=>t.cashAdded-t.cashUsed-(t.debtWrittenOff??0)),
  years.slice(1).reduce((s,t,i)=>s+t.openingDebtReal-years[i].debt,0)
 ];
 const outside=years.filter(t=>t.riskPremium?.beyondCalibrationRange);
 return [opening,...parts,last.debt,last.debt-opening-parts.reduce((a,b)=>a+b,0)].map(x=>x/1e6)
  .concat([outside[0]?.year??null,last.riskPremium?.calibrationId?outside.length:null,
   Math.max(...years.map(t=>t.debtGDP)),years.find(t=>t.riskPremium?.capped)?.year??null,
   last.riskPremium?.calibrationId?outside.reduce((s,t)=>s+t.interest,0)/1e6:null,last.baseRateDebt/1e6]);
}
export function episodeAnchor(o,reference){
 const path=reference?.careers?.[0]?.[o.origin-1]??[];
 switch(o.anchor){
  case 'calendar':return o.calendar;
  case 'close':return o.year;
  case 'pension':return path.find(v=>v.pension>0)?.year;
  case 'job':{
   const window=o.scope35?windowFor(o,o.origin-1):o;
   return path.filter(v=>v.h>0&&v.year<=o.year&&(o.birth==null||inCareer(v,window))).at(-1)?.year;
  }
  case 'groupJob':return reference?.years?.findLast(t=>t.year<=o.year&&t.rows.some(v=>v.birth===o.birth&&v.origin===o.origin&&v.workers>0))?.year;
  case 'private':return path.find(v=>v.year<=o.year&&v.private>0)?.year;
  case 'public':return path.find(v=>v.year<=o.year&&v.year>=o.birth+o.episodeAge&&v.public>0)?.year;
  case 'half':return path.find(v=>v.year<=o.year&&v.retired>0&&v.retired>=v.workers)?.year;
  default:return o.birth+o.leave+1;
 }
}
