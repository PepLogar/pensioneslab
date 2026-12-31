import {annual,flows,sources} from '../../data/labour-ine-434.js';
import {earnings} from './age-salary.js';

export const defaults={life:'off',birth:1985,entry:22,firstDue:22,leave:65,series:'constant',
 sexProfile:'0',regime:'rg',selfBase:18000,draws:'1',trace:1,baseline:''};
export function checkLife(o,careersOnly=false){
 if(o.life!=='on')return;
 if(o.calibration==='legacy')throw Error('Elige un método actualizado para seguir carreras.');
 if(o.firstDue<o.entry||o.firstDue>o.leave)throw Error('La primera cotización debe estar entre la entrada y el último año laboral.');
 if(!careersOnly&&o.birth+o.entry>o.year)throw Error('El cierre precede a la entrada de la generación elegida.');
 if(o.trace>+o.draws||(+o.draws>1&&o.path!=='sample'))throw Error('Para varias réplicas elige movilidad estadística. La trayectoria debe estar dentro de las réplicas.');
 readBenchmark(o.baseline);
}
// Only aggregated, annual pairs. Compare endpoints, never quarterly stock flows.
export function readBenchmark(raw){
 if(!raw?.trim())return [];
 const seen=new Set();
 return raw.trim().split(/\r?\n/).map(line=>{
   const [label,metric,n,d,...rest]=line.trim().split(';');
   if(!/^[\p{L}\d][\p{L}\d ._–-]{1,60}$/u.test(label)||!['sigue','retorna','quintil'].includes(metric)||
     !/^\d+$/.test(n)||!/^\d+$/.test(d)||+d<1||+d>1e10||+n>+d||rest.length||seen.has(metric))
     throw Error('Contraste inválido. Usa fuente y periodo;indicador;casos;total, una vez por indicador.');
   seen.add(metric);return [label,metric,+n,+d];
 });
}
const wageIndex=(age)=>age<25?1:age<35?2:age<45?3:age<55?4:5;
export const affected=(o,i)=>o.scope35==='profile'||o.scope35==='all'||(o.scope35!=='read'&&i+1===o.origin);
export function inCareer(v,o){
 const age=v.year-o.birth;
 return age>=(o.entry??-Infinity)&&age<=(o.leave??Infinity);
}
export function windowFor(o,i){
 return affected(o,i)?o:{...o,entry:22,firstDue:22,leave:65,regime:'rg',sexProfile:'0'};
}
export function careerTerms(curve,bands,age,b,positions,o,past){
 const selected=o.life==='on';
 const ref=annual.find(v=>v[0]===Math.max(2008,Math.min(2024,b+age)));
 const j=1+3*wageIndex(age);
 return positions.map(({rank,h},i)=>{
   const focus=selected&&affected(o,i);
   const employed=focus&&(age<o.entry||age>o.leave)?0:h;
   const paid=employed&&(!focus||age>=o.firstDue);
   let factor=1;
   const observed=selected&&past&&o.series==='annual'&&ref[0]===b+age;
   const points=curve.at(age)[rank];
   if(observed){
     const avg=g=>g.reduce((s,[x,w])=>s+x*w,0);
     const local=curve.at(age).reduce((s,g)=>s+avg(g),0)/10;
     factor=ref[j]/ref[1]*curve.mean/local;
   }
   if(focus)factor*=ref[j+Number(o.sexProfile)]/ref[j];
   const term=earnings(factor===1?points:points.map(([x,w])=>[x*factor,w]),employed,bands);
   if(!paid){term.base=0;term.excess=0;}
   if(focus&&o.regime==='self'){
     term.pay=null;term.base=paid?Math.min(o.selfBase*employed,bands.ceiling):0;term.excess=0;
   }
   return {...term,h:employed,rank,source:observed?'EAES relativa':past?'Apertura':'Modelo'};
 });
}
export function event(year,term){
 return {year,rank:term.h?term.rank+1:0,h:term.h,wage:term.pay,base:term.base,source:term.source};
}
export const hasBase=v=>v.base>0&&!v.missingGroup&&(v.year<2027||v.regular!==null);
export const unknownBase=v=>v.base==null||v.base>0&&!hasBase(v);
export function summarizeLife(paths,o){
 const totals={sigue:[0,0],retorna:[0,0],quintil:[0,0]};
 const samples=paths.map((path,i)=>{
   const span=path.filter(v=>inCareer(v,o));
   let employed=0,paid=0,fte=0,partial=0,divert=0;
   span.forEach((v,j)=>{
     employed+=+(v.h>0);paid+=+hasBase(v);fte+=v.h??0;partial+=+(v.h>0&&v.h<1);divert+=+(v.route>0);
     const prior=span[j-1];if(!prior||prior.year+1!==v.year||prior.h==null||v.h==null)return;
     const count=totals[prior.h?'sigue':'retorna'];count[1]++;count[0]+=+(v.h>0);
     if(prior.h&&v.h){totals.quintil[1]++;totals.quintil[0]+=+(Math.ceil(prior.rank/2)===Math.ceil(v.rank/2));}
   });
   const last=path.at(-1),unknown=span.filter(unknownBase).length;
   return [i+1,span.length,employed,paid,fte,partial,span.length-paid-unknown,divert,span.length&&!unknown?100*paid/span.length:null,
     last?.year===o.year?last.pension??null:null,last?.year===o.year?last.stock??null:null,unknown];
 });
 const ref=readBenchmark(o.baseline);
 const validation=Object.entries(totals).map(([k,[n,d]])=>{
   const pair=ref.find(v=>v[1]===k);
   const target=pair?100*pair[2]/pair[3]:null,model=d?100*n/d:null;
   return [k,n,d,model,pair?.[0]??'Sin contraste',target,target==null||model==null?null:model-target];
 });
 const scatter=[];
 for(const n of [1,5,20,100].filter(n=>n<=samples.length)){
   for(const [name,j] of [['Densidad %',8],['Pensión del motor €/mes',9],['Patrimonio del decil M€',10]]){
     const v=samples.slice(0,n).map(x=>x[j]).filter(Number.isFinite).sort((a,b)=>a-b);
     const q=p=>v.length===1&&p!==.5?null:v[Math.max(0,Math.ceil(p*v.length)-1)]??null;
     scatter.push([n,name,v.length,v.length?v.reduce((s,x)=>s+x,0)/v.length:null,q(.1),q(.25),q(.5),q(.75),q(.9)]);
   }
 }
 const trace=paths[o.trace-1].map(v=>[v.year,v.year-o.birth,...(inCareer(v,o)?[v.source,v.rank||null,v.h==null?null:100*v.h,v.wage,v.base]:['Fuera de carrera',null,0,0,0]),
  ...['dues','publicFlow','credits','route','saving','opening','gain','loss','payments','inherit','other','own','pool','pension'].map(k=>v[k]??null)]);
 return {samples,trace,validation,scatter};
}

export function evidenceLife(records){
 if(!records[0].life)return {};
 const sheets={FuentesLaborales:[['Operación','Tabla','URL','Filtros'],...sources.map(v=>[v.operation.name,v.table.id,v.table.url,v.applied_filters.join(', ')])],
   FlujosINE:[['Trimestre','Sexo','Ocupados previos (miles)','Siguen (miles)','Continuidad trimestral %'],...flows.map(v=>[...v,100*v[3]/v[2]])]};
 for(const [name,key,header] of [
  ['Carrera','trace',['Año','Edad','Perfil','D','Jornada %','Salario €','Base €','Cuotas','Reparto','Nocional','Desvío','Extra','Apertura','Rendimiento','Pérdida','Pagos privados','Herencia','Ajustes','Individual agregado M€','Reserva común M€','Pensión del motor €/mes']],
  ['Trayectorias','samples',['Nº','Ventana','Empleo','Base positiva','Jornada equivalente','Parcial','Sin base','Desvío desde 2027','Densidad %','Pensión del motor €/mes','Patrimonio del decil M€','Base sin identificar']],
  ['ContrasteAnual','validation',['Indicador','Casos','Pares','Simulado %','Fuente y periodo','Externo %','Error pp']],
  ['Estabilidad','scatter',['Réplicas','Variable','Con dato','Media','P10','P25','P50','P75','P90']]]){
   sheets[name]=[['Caso',...header],...records.flatMap((r,i)=>r.life[key].map(v=>[i?'Referencia':'Alternativa',...v]))];
 }
 return sheets;
}
