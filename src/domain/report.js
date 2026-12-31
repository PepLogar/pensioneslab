import {transition} from './trial-analysis.js';
import {SIMULATION_METHODOLOGY} from '../simulation-methodology.js';
export function trialReport(job,reference,year,description,limits,date=new Date()){
  if(!job||!reference)return [];
  const p=job.rows[year],base=reference.rows[year],start=job.rows[1984]?1985:2027;
  const {summary}=transition([reference,job],'B − A',start===1985?'all':'future');
  const first=job.rows[start],last=job.rows[2070];
  const fmt=v=>v==null?'sin dato':v.toLocaleString('es-ES',{maximumFractionDigits:2});
  const groups=job.cohorts.flatMap(g=>{
    const ref=reference.cohorts.find(r=>r[0]===g[0]);
    return ref&&g[19]!=null&&ref[19]!=null?[{birth:g[0],diff:g[19]-ref[19]}]:[];
  }).sort((a,b)=>a.diff-b.diff);
  const describe=g=>g?g.birth+' ('+fmt(g.diff)+' €/mes)':'sin generación comparable';
  return [
    ['Experimento',job.position+' · '+job.label+' · '+job.id+' · '+SIMULATION_METHODOLOGY+' · '+date.toISOString()],
    ['Supuestos',description+'. Periodo '+start+'–2070. Euros reales de 2026. Referencia · '+(reference.label??"A del mixto")+" · "+reference.id+'.'],
    ['Pensión',start+' → 2070 · '+fmt(first.pension)+' → '+fmt(last.pension)+' €/mes. En '+year+' se cobran '+fmt(p.pension)+' €/mes, con '+fmt(p.public)+' públicos y '+fmt(p.private)+' privados. Diferencia frente a la referencia de '+fmt(p.pension-base.pension)+' €/mes.'],
    ['Salario efectivo',year+' · la pensión representa el '+fmt(p.ratio)+' %. Primera insuficiencia estructural hasta 2070 · '+(p.lowYear??'sin incumplimiento')+'.'],
    ['Financiación',year+' · de '+fmt(p.contributions)+' M€ de cuotas de jubilación se desvían '+fmt(p.flow)+' M€ al fondo. Ahorro adicional '+fmt(p.extraFlow)+' M€. Saldo primario '+fmt(p.primary)+' M€. Intereses '+fmt(p.interest)+' M€.'],
    ['Deuda',year+' · '+fmt(p.debtReal)+' M€, equivalentes a '+fmt(p.years)+' años de ingresos. Intereses por 100 € ingresados · '+fmt(p.burden)+' €.'],
    ['Fondos','Cierre de 2070 · '+fmt(last.assets)+' M€, con '+fmt(last.extraAssets)+' M€ del ahorro adicional. Rendimientos acumulados ordinarios y adicionales · '+fmt(last.ordinaryGain+last.extraGain)+' M€. El patrimonio privado no amortiza la deuda pública.'],
    ...['Máxima deuda adicional','Recuperación de deuda','Recuperación de prestaciones acumuladas','Recuperación de pensión media'].map(k=>[k+' frente a la referencia',String(summary[k])]),
    ['Generaciones','Diferencias extremas de pensión observada frente a la referencia, entre '+groups.length+' generaciones comparables. Inferior · '+describe(groups[0])+'. Superior · '+describe(groups.at(-1))+'.'],
    ['Límites personales','Deuda máxima '+fmt(limits.maxDebtGDP)+' % PIB, brecha máxima '+fmt(limits.maxPensionGapGDP)+' % PIB, pensión mínima '+fmt(limits.minReplacementRate)+' % del salario.'],
    ['Alcance','La ventana puede dejar fuera cuotas o pagos. Rentabilidades, salarios, empleo y longevidad condicionan el resultado. No hay previsión de mercado ni garantía de cobro.'],
    ['Parámetros reproducibles',JSON.stringify({alternativa:job.config,referencia:reference.config,limits,year})]
  ];
}

const fmt=v=>v==null?'—':v.toLocaleString('es-ES',{maximumFractionDigits:2});
export function comparison(job,reference,year){
  if(!job||!reference)return [];
  const metrics=[['public','Pensión pública €/mes'],['private','Renta privada €/mes'],['pension','Pensión total €/mes'],
    ['extraFlow','Ahorro adicional M€/año'],['assets','Fondo M€'],['years','Deuda en años de ingresos'],
    ['burden','Intereses por 100 € ingresados'],['debtReal','Deuda M€'],['flow','Cuotas desviadas M€/año']];
  const pair=(label,a,b)=>[label,a,b,a!=null&&b!=null?b-a:null];
  const diverted=j=>Object.entries(j.rows).reduce((s,[y,r])=>s+(+y>(j.rows[1984]?1984:2026)&&+y<=year?r.flow:0),0);
  return [['Indicador · '+year,reference.label,job.label,'Diferencia'],
    ...metrics.map(([k,label])=>pair(label,reference.rows[year][k],job.rows[year][k])),
    pair('Desvío acumulado M€ desde '+(job.rows[1984]?1985:2027),diverted(reference),diverted(job))];
}
export const brief=rows=>rows.filter(([k])=>['Experimento','Supuestos','Pensión','Financiación','Deuda','Fondos','Generaciones','Alcance'].includes(k));
export const reportText=rows=>rows.map(([k,v])=>k+'\n'+v).join('\n\n');
export const tabText=grid=>grid.map(row=>row.map(x=>typeof x==='number'?String(x).replace('.',','):x??'').join('\t')).join('\n');
export function reportHTML(rows,grid=[],title='Informe'){
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const cell=v=>esc(typeof v==='number'||v==null?fmt(v):v);
  const table=grid.length?'<h2>Comparación · alternativa menos referencia</h2><table><thead><tr>'+grid[0].map(v=>'<th>'+cell(v)+'</th>').join('')+'</tr></thead><tbody>'+
    grid.slice(1).map(r=>'<tr>'+r.map(v=>'<td>'+cell(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'';
  return '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pensiones Lab · '+esc(title)+'</title><style>'+
    'body{font:16px/1.45 system-ui;max-width:52rem;margin:3vw auto;padding:1rem;overflow-wrap:anywhere}h2{font-size:1.1em;color:#146856;break-after:avoid}table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{border-bottom:1px solid #bbb;padding:.4em;text-align:right}td:first-child,th:first-child{text-align:left;width:32%}tr,section{break-inside:avoid}aside{font:9pt monospace}'+
    '@page{size:A4;margin:16mm}@media print{body{margin:0;padding:0;font:10pt/1.32 Arial}h1{font-size:15pt}h2{margin:.65em 0 .2em}p{margin:.2em 0}aside{break-before:page}}'+
    '</style><h1>Pensiones Lab · '+esc(title)+'</h1>'+rows.map(([k,v],i)=>{
      const tag=k==='Parámetros reproducibles'?'aside':'section';
      return (i===3?table:'')+'<'+tag+'><h2>'+esc(k)+'</h2><p>'+esc(v)+'</p></'+tag+'>';
    }).join('')+'</html>';
}
