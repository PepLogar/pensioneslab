import {setupDistribution} from './distribution.js';
import {trialReport,reportText,reportHTML,brief,comparison,tabText} from '../domain/report.js';
import {setupFrontier} from './frontier.js';
import { configKey,identify,generations } from '../domain/trial-analysis.js';
import {audit,format,compatibility} from '../domain/trial-integrity.js';
import {APP_VERSION} from '../shared/app-version.js';
import { checkpoint,initAnalysis,showCost,analysisTables } from './trial-analysis.js';
import { experimentBook } from '../shared/excel-models-io.js';
import { SIMULATION_METHODOLOGY } from '../simulation-methodology.js';
import { percentileFloor } from '../salary-bands.js';
import { validateConfig } from '../shared/default-config.js';
import { saveCustomScenario,getSavedCustomScenarios,getState, subscribe, updateScenario } from '../shared/scenario-store.js';
import { simulateAsync } from '../shared/sim-client.js';
import { bandDescription } from '../shared/fund-rules.js';
import { alternativeLabel,scenarioId } from '../shared/scenario-labels.js';
import { scenarioFile } from '../shared/export-files.js';
import { saveFile } from '../shared/save-file.js';
import { salaryTrial, contrastCases, axis, reasons, metrics, compactTrial } from '../domain/salary-trials.js';

const root = document.querySelector('#tramos');
const el = key => root.querySelector('[data-' + key + ']');
const dates=['breach','personal','riskYear','lowYear','recovery'];
const label=(v,key)=>key==='reason'?reasons[v??0]:
  !Number.isFinite(v)?(key==='recovery'?'—':dates.includes(key)?'Sin problema':'—'):
  dates.includes(key)?String(v):numberText(v);
const cache = new Map();
let source, base, ticket = 0, selected, contrast = [], cells = [], goals = [], floors = [];
for (let y=2026;y<=2070;y++) el('year').add(new Option(String(y),String(y)));
el('year').value = String(getState().selectedYear ?? 2050);
for (const [k,v] of Object.entries(metrics)) el('metric').add(new Option(v,k));
el('metric').value='pension';
const message = text => el('progress').textContent = text;
function busy(working) {
  el('stop').disabled = !working;
  running=working;
  el('excel').disabled=el('file').disabled=working || !completed.some(Boolean);
  el('resume').disabled=working || !plan || !completed.includes(null);
  for (const input of el('grid').querySelectorAll('input,button:not([type="button"]),[data-four]')) input.disabled = working;
  if(!working)updateFields();
}
function reset() {
  const c = getState().config, key = JSON.stringify([c,getState().limits]);
  if (key === source) return;
  source = key;
  resetDistribution();
  ticket++;
  cache.clear();
  const invalidated=Boolean(plan);
  plan=null;completed=[];
  base = salaryTrial(c);
  contrast = []; cells = []; selected = null;
  el('base').textContent = (c.system === 'mixed' && c.transitionMode === 'salary-bands' ? 'Escenario activo. ' :
    'Ensayo mixto por tramos a partir de tus supuestos. ') + alternativeLabel(base) + '. ' + bandDescription(base);
  message(invalidated?'Han cambiado el escenario o los límites. Vuelve a calcular.':'El cálculo no cambia tu escenario. Máximo de 200 combinaciones por consulta.');
  busy(false); render(); estimate();
}
function row(item) { return item.rows[el('year').value]; }
let frontTable;
const renderFront=setupFrontier(el,()=>{frontTable=renderFront(cells,el('year').value,contrast[0]?.rows,getState().limits);});
let report=[],gridReport=[],titleReport='';
const fullReport=()=>el('annex').checked?report:report.slice(0,-1);
const notice=text=>el('notice').textContent=text;
function showReport(){
  const j=selected??contrast[3];
  const independent=contrast.find(x=>x?.label==='R · Reparto independiente');
  el('reference').options[1].disabled=!independent;
  if(!independent)el('reference').value='A';
  const ref=el('reference').value==='R'?independent:contrast[0];
  notice('');el('manual').hidden=true;el('manual').value='';
  titleReport=(j?.position??'')+' · '+el('year').value+' · frente a '+el('reference').value;
  gridReport=comparison(j,ref,+el('year').value);
  report=trialReport(j,ref,+el('year').value,j?alternativeLabel(j.config):'',getState().limits);
  el('report').hidden=!report.length;
  const node=el('reading');node.replaceChildren();
  if(!report.length)return;
  const detail=document.createElement('details'),head=document.createElement('summary');
  head.textContent='Detalle y anexo técnico';detail.append(head);
  for(const [k,v] of brief(report)){
    const h=document.createElement('h4'),p=document.createElement('p');
    h.textContent=k;p.textContent=v;node.append(h,p);
  }
  const wrap=document.createElement('div'),table=document.createElement('table');
  wrap.style.overflow='auto';table.className='sx-table';
  gridReport.forEach((line,i)=>{
    const tr=table.insertRow();
    for(const v of line){
      const cell=document.createElement(i?'td':'th');
      cell.textContent=typeof v==='number'?v.toLocaleString('es-ES',{maximumFractionDigits:2}):v??'—';
      tr.append(cell);
    }
  });
  for(const entry of report.filter(x=>!brief(report).includes(x))){
    const h=document.createElement('h4'),p=document.createElement('p');
    h.textContent=entry[0];p.textContent=entry[1];detail.append(h,p);
  }
  wrap.append(table);node.append(wrap,detail);
}
function render() {
  showReport();
  frontTable=renderFront(cells,el('year').value,contrast[0]?.rows,getState().limits);
  const key = el('metric').value;
  const value = item => item?row(item)[key]:null;
  const numeric=!dates.includes(key)&&key!=='reason';
  const button = (item, i) => '<button type="button" data-pick="' + i + '">' + label(value(item),key) + '</button>';
  const table = (heads, body) => '<table class="sx-table"><thead><tr>' + heads.map(h=>'<th scope="col">'+h+'</th>').join('') +
    '</tr></thead><tbody>' + body + '</tbody></table>';
  el('contrast').innerHTML = '';
  el('results').innerHTML = '';
  el('preview').replaceChildren();
  showCost(el,contrast);
  if (!contrast.length) return;
  const vals = contrast.map(value);
  const [a,b,c,d] = vals;
  el('contrast').innerHTML = table(['Contraste',metrics[key],'Diferencia con A'],contrast.map((entry,i)=>!entry?'<tr><th>'+plan.jobs[i].label+'</th><td>…</td><td>—</td></tr>':
    '<tr><th scope="row">'+entry.label+'</th><td>'+button(entry,i)+'</td><td>'+
    (numeric && Number.isFinite(a) && Number.isFinite(vals[i]) ? label(vals[i]-a,key) : '—') + '</td></tr>').join('')) +
    (numeric && vals.slice(0,4).every(Number.isFinite) ?
      '<p>Interacción de ambas reformas (D − B − C + A) · '+label(d-b-c+a,key)+'. Las diferencias entre porcentajes se expresan en puntos.</p>' : '');
  if (cells.length) el('results').innerHTML = table(['Suelo / objetivo', ...goals.map(v=>v+' %')], floors.map((floor,i)=>
    '<tr><th scope="row">'+floor+' €</th>'+goals.map((v,j)=>{
      const index=i*goals.length+j;
      return '<td>'+(cells[index] ? button(cells[index],plan.offset+index) : '…')+'</td>';
    }).join('')+'</tr>').join(''));
  if (!selected) return;
  const preview=el('preview');
  const title=document.createElement('h3');
  title.textContent = selected.id + " · " + selected.label + ' · ' + el('year').value + ' · ' + alternativeLabel(selected.config);
  preview.append(title);
  preview.insertAdjacentHTML('beforeend',table(['Indicador','Valor'],Object.entries(metrics).map(([k,name])=>
    '<tr><th scope="row">'+name+'</th><td>'+label(row(selected)[k],k)+'</td></tr>').join('')));
  const stats=row(selected);
  if(stats.cap!=null && stats.floor>=stats.cap)preview.insertAdjacentHTML('beforeend','<p>El suelo alcanza o supera el tope de cotización. Puede haber salarios superiores sin exceso cotizable.</p>');
  const groups=deciles(selected,el('year').value);
  if(groups.length) {
    const bars=groups.map(([i,,,,,,weight])=>'<div>Decil '+i+' <meter min="0" max="100" value="'+(weight??0)+'"></meter> '+label(weight,'')+' %</div>').join('');
    preview.insertAdjacentHTML('beforeend','<h3>Distribución de las aportaciones ordinarias</h3>'+(row(selected).flow>0?bars:'Sin desvío de cuota este año.'));
    const trend=Object.entries(selected.rows).filter(([,r])=>Number.isFinite(r.eligible)).map(([y,r])=>
      '<tr><th>'+y+'</th><td>'+label(r.floor,'')+'</td><td><meter min="0" max="100" value="'+(100-r.eligible)+'"></meter> '+label(100-r.eligible,'')+'</td><td>'+label(r.share,'')+'</td></tr>').join('');
    preview.insertAdjacentHTML('beforeend','<details><summary>Protección a lo largo del tiempo</summary>'+table(['Año','Suelo €','Sin exceso RG · %','Cuota al fondo · %'],trend)+'</details>');
  }
  if(groups.length)preview.insertAdjacentHTML('beforeend','<h3>¿Quién capitaliza realmente?</h3><p>Régimen General · diez grupos de diez centiles. Importes anuales de 2026. La cuota se distribuye según el exceso cotizable. Es una estimación transversal, sin carreras individuales.</p>'+
    table(headers,groups.map(values=>'<tr>'+values.map(v=>'<td>'+label(v,'')+'</td>').join('')+'</tr>').join('')));
  for (const [action,title] of [['library','Guardar en mis escenarios para comparar'],['save','Guardar escenario JSON'],['use','Aplicar conservando mi reloj'],['useYear','Aplicar y consultar este año'],['close','Descartar vista previa']]) {
    const b=document.createElement('button'); b.dataset.action=action; b.textContent=title; preview.append(b);
  }
}
const number = name => el('grid').elements.namedItem(name).valueAsNumber;
const checked = name => el('grid').elements.namedItem(name).checked;
let plan=null, completed=[], running=false;
function prepare(grid) {
  const discount=number('genDiscount');
  if(!el('grid').elements.genDiscount.checkValidity())throw Error('Revisa el descuento generacional.');
  const end=checked('includeEnd'), centile=grid && checked('centile');
  const salaries=!grid ? [] : centile ? [percentileFloor(number('rank'))] : axis(number('lo'),number('hi'),number('stepSalary'),end);
  const targets=grid ? axis(number('start'),number('end'),number('increment'),end) : [];
  if (salaries.length*targets.length>200) throw Error('Reduce la matriz a 200 combinaciones o menos.');
  const jobs=contrastCases(base);
  if (checked('effort')) {
    if(base.retro1985) throw Error('El contraste de ahorro requiere un ensayo desde 2026. Desmarca la comparación adicional.');
    const extra=number('extra')/100;
    if(!(extra>0)) throw Error('Introduce un ahorro positivo.');
    for(const system of ['payg','mixed']) for(const rate of [0,extra]){
      const config=validateConfig({...base,system,fundedExtraContribution:rate,...(system==='payg'?{transitionMode:'none'}:{})});
      if(Math.abs(config.fundedExtraContribution-rate)>1e-10) throw Error('Revisa el porcentaje de ahorro.');
      jobs.push({label:(system==='payg'?'Reparto':'Progresivo')+' · extra '+numberText(rate*100)+' %',config});
    }
  }
  if(!base.retro1985)jobs.push({label:'R · Reparto independiente',config:validateConfig({...base,system:'payg',transitionMode:'none'})});
  const offset=jobs.length;
  for(const f of salaries) for(const g of targets) jobs.push({
    rank:centile?number('rank'):null,
    label:(centile?'Centil '+number('rank')+' · ':'')+f+' € · '+g+' %',
    config:validateConfig({...base,protectedSalary:f,transitionTargetFunded:g/100,
      ...(centile?{salaryIndexed:1,salaryHours:base.salaryHours?2:0}:{})})
  });
  return {discount,jobs:identify(jobs,offset,targets.length),offset,salaries,targets,grid,fields:capture(),inputs:JSON.stringify([...new FormData(el('grid'))])};
}
function numberText(value){return value.toLocaleString('es-ES',{maximumFractionDigits:2});}
function updateFields(){
  const controls=el('grid').elements;
  for(const name of ['lo','hi','stepSalary'])controls.namedItem(name).disabled=checked('centile');
  controls.namedItem('rank').disabled=!checked('centile');
  controls.namedItem('extra').disabled=!checked('effort');
}
function estimate(){
  if(running) return;
  updateFields();
  try {
    const {jobs,offset,salaries,targets}=prepare(true);
    const keys=new Set(jobs.map(j=>number('genDiscount')+'|'+configKey(j.config)));
    const pending=[...keys].filter(k=>!cache.has(k)).length;
    el('estimate').textContent=salaries.length+' × '+targets.length+' = '+(jobs.length-offset)+' celdas y '+offset+
      ' contrastes · '+keys.size+' configuraciones únicas. Últimos valores · '+salaries.at(-1)+' € y '+targets.at(-1)+' %. Hasta '+pending+' cálculos nuevos.';
  } catch(e){el('estimate').textContent=e.message;}
}
function deciles(item,year) {
  const data=item.groups[year];
  if(!data) return [];
  return data.map((d,i)=>[i+1,d.pay,d.base,d.base-d.excess,d.excess,d.weight*item.rows[year].flow,
    item.rows[year].flow>0 ? d.weight*100 : null]);
}
const headers=['Decil','Salario medio €','Base €','Protegida €','Exceso €','Cuota al fondo M€','Peso %'];
function showCompleted(){
  contrast=completed.slice(0,plan.offset);
  cells=completed.slice(plan.offset);
  render();
}
async function calculate(grid,resume=false){
  if(running) return;
  if(!resume&&plan&&completed.some(Boolean)&&completed.includes(null)&&!confirm('¿Sustituir el ensayo parcial visible? Puedes guardar el progreso antes de continuar.'))return;
  const id=++ticket;
  if(!resume){
    try{plan=prepare(grid);}catch(e){message(e.message);return;}
    completed=Array(plan.jobs.length).fill(null);
    floors=plan.salaries; goals=plan.targets;
  }
  selected=null;
  busy(true); showCompleted();
  const jobs=plan.jobs;
  const grouped=new Map();
  jobs.forEach((job,i)=>{
    const key=plan.discount+"|"+configKey(job.config);
    if(!grouped.has(key))grouped.set(key,[]);
    grouped.get(key).push(i);
  });
  const queue=[...grouped].filter(([,indices])=>indices.some(i=>!completed[i]));
  const started=performance.now();
  let next=0,done=0,errors=0;
  const discount=plan.discount;
  const limits=getState().limits;
  const report=()=>{
    const secs=(performance.now()-started)/1000;
    message(completed.filter(Boolean).length+' de '+jobs.length+' posiciones · '+grouped.size+' configuraciones · '+
      (jobs.length-grouped.size)+' repetidas · '+errors+' errores · '+secs.toFixed(1)+' s'+
      (done>=3?' · '+(secs/done).toFixed(2)+' s por configuración pendiente al inicio · '+Math.round(secs/done*(queue.length-done))+' s restantes estimados':''));
  };
  async function worker(){
    while(id===ticket && next<queue.length){
      const [key,indices]=queue[next++], job=jobs[indices[0]];
      try{
        if(!cache.has(key)){
          if(cache.size>=240)cache.delete(cache.keys().next().value);
          const pending=simulateAsync(job.config).then(run=>{const evidence={};return {evidence,
            cohorts:generations(run,discount,evidence),rows:compactTrial(run,limits,true),groups:Object.fromEntries(run.years.map(p=>[p.year,p.salaryBands?.deciles??null]))
          };}).catch(err=>{if(cache.get(key)===pending)cache.delete(key);throw err;});
          cache.set(key,pending);
        }
        const result=await cache.get(key);
        if(id!==ticket)return;
        for(const i of indices)completed[i]={...jobs[i],...result,id:scenarioId(jobs[i].config)};
      }catch(error){
        if(id!==ticket)return;
        errors++;
        el('errors').textContent+=job.position+' · '+error.message+' ';
      }
      done++;report();
    }
  }
  el('errors').textContent='';
  message('Calculando…');
  await Promise.all([worker(),worker()]);
  if(id===ticket){showCompleted();busy(false);estimate();report();}
}
const excelType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const download = async (kind,ext,mime,make,notify=true,onSaved) => {
  try { const result=await saveFile({name:'pensiones-lab-'+kind+'-'+APP_VERSION+ext, mime, ext, onSaved, make:async()=>new Blob([await make()],{type:mime})}); if(notify)message(result);return result; }
  catch (error) { if(notify)message(error.message);return error.message; }
};
function exportTrial(excel){
  const current=completed,year=el('year').value,unique=excel||el('unique').checked;
  const currentPlan=plan;
  return download(excel?'experimento':'series',excel?'.xlsx':'.csv',excel?excelType:'text/csv',()=>{
    if(current!==completed||currentPlan!==plan||running)throw Error('Cambió el ensayo. Vuelve a descargarlo.');
    return buildTrial(excel,year,unique);
  });
}
function buildTrial(excel,year,unique){
  const keys=Object.keys(metrics);
  const state=completed.every(Boolean)?'Completo':'Parcial';
  const limits=JSON.stringify(getState().limits);
  const seen=new Set();
  const fields=['configuración','posición','caso','id','suelo_2026','objetivo_pct','año',...Object.values(metrics)];
  const head=[...fields,'estado','metodología','límites','hipótesis','inicio','consulta','ejes','modo','posiciones_asociadas'];
  const tables={Experimento:[['Metodología','Estado','Posiciones previstas','Posiciones terminadas','Configuraciones terminadas','Consulta','Ejes'],
    [SIMULATION_METHODOLOGY,state,completed.length,completed.filter(Boolean).length,new Set(completed.filter(Boolean).map(j=>j.ref)).size,+year,plan.inputs]],
    Posiciones:[['Posición','Configuración','Id','Caso','Estado'],...plan.jobs.map((j,i)=>[j.position,j.ref,scenarioId(j.config),j.label,completed[i]?'Terminada':'Pendiente'])],
    Supuestos:[['Configuración','Id','Clave','Valor']],Contraste:[fields],Matriz:[fields],Series:[head],
    Fondos:[['Configuración','Id','Año','Ordinario M€','Adicional M€','Total M€','Activos M€','Jubilados M€']],
    Criterios:[['Criterio','Valor'],['Estado',state],['Metodología',SIMULATION_METHODOLOGY],['Límites',limits],['Ejes',plan.inputs],
      ['Estructural','Tensión persistente de caja o insuficiencia de la pensión'],['Personal','Deuda, brecha o suficiencia. Se excluye la apertura.'],
      ['Importes','Euros de 2026. La renta adicional se resta sin recalcular el escenario.']],
    Deciles:[['Configuración','Id','Año',...headers]]};
  completed.forEach((job,i)=>{
    if(!job)return;
    const c=job.config, desc=alternativeLabel(c);
    const repeat=seen.has(job.ref);
    seen.add(job.ref);
    if(excel&&!repeat)for(const [k,v] of Object.entries(c))tables.Supuestos.push([job.ref,job.id,k,JSON.stringify(v)]);
    for(const [y,r] of Object.entries(job.rows)){
      if(+y<2026)continue;
      const line=[job.ref,job.position,job.label,job.id,c.protectedSalary,c.system==='payg'?0:100*c.transitionTargetFunded,+y,
        ...keys.map(k=>k==='reason'?reasons[r[k]??0]:r[k]??'')];
      if(excel && y===year)tables[i<plan.offset?'Contraste':'Matriz'].push(line);
      if(unique && repeat)continue;
      tables.Series.push([...line,state,SIMULATION_METHODOLOGY,limits,desc,c.retro1985?1985:2027,+year,plan.inputs,unique?'única':'posición',plan.jobs.filter(j=>j.ref===job.ref).map(j=>j.position).join(',')]);
      if(!excel)continue;
      tables.Fondos.push([job.ref,job.id,+y,r.ordinaryAssets,r.extraAssets,r.assets,r.active,r.reserves]);
      if(y===year)for(const values of deciles(job,y))tables.Deciles.push([job.ref,job.id,+y,...values]);
    }
  });
  if(excel&&report.length){
    tables.Informe=[['Apartado','Lectura'],...report.slice(0,-1)];
    tables.Resumen=gridReport;
    tables.Hipótesis=[['Ensayo',titleReport],report[1],report.at(-3),report.at(-2)];
  }
  if(excel&&frontTable)tables.Frontera=frontTable;
  if(excel)analysisTables(completed.slice(0,plan.offset),tables);
  if(excel)return experimentBook(tables);
  const escape=v=>/[;"\n]/.test(String(v))?'"'+String(v).replaceAll('"','""')+'"':v;
  return '\uFEFF'+tables.Series.map(line=>line.map(escape).join(';')).join('\n');
}
el('file').onclick=()=>exportTrial(false);
el('excel').onclick=()=>exportTrial(true);
function originOf(job){
  return {position:job.position,source:scenarioId(base),method:SIMULATION_METHODOLOGY,
    centile:job.rank??null,floor:job.config.protectedSalary,reference:scenarioId(plan.jobs[0].config)};
}
function capture(){
  return [...el('grid').elements].filter(x=>x.name).map(x=>[x.name,x.type==='checkbox'?x.checked:x.value]);
}
function fill(values){
  for(const [name,value] of values){
    const x=el('grid').elements.namedItem(name);
    if(!x)throw Error('Ejes incompatibles.');
    if(x.type==='checkbox')x.checked=value===true;else x.value=value;
  }
  updateFields();
}
const ensure=ok=>{if(!ok)throw Error('Copia incompleta o incompatible. Se conserva la consulta visible.');};
async function storage(action,file){
  if(running)return message('Cancela antes de gestionar el progreso.');
  const initial=ticket;
  try{
    if(action==='forget'){
      if(confirm('¿Borrar las dos copias locales del experimento?')){await checkpoint(null);message('Progreso borrado.');}
      return;
    }
    const version=SIMULATION_METHODOLOGY;
    if(action==='keep'||action==='portable'){
      if(!plan||!completed.some(Boolean))return message('No hay resultados para guardar.');
      if(action==='keep'&&await checkpoint()&&!confirm('¿Guardar el ensayo y conservar la última copia como respaldo? Se reemplazará el respaldo anterior.'))return;
      if(running||!plan||ticket!==initial)return;
      const results=new Map();
      for(const {config,rows,groups,cohorts,evidence} of completed.filter(Boolean))results.set(configKey(config),{rows,groups,cohorts,evidence});
      const data={source,version,front:renderFront.snapshot(),reference:el("reference").value,sampling:el("withCases").checked?careers.sampling.snapshot():undefined,picked:selected?.position??null,app:APP_VERSION,format,careers:el('withCases').checked?careers.snapshot():undefined,results,grid:plan.grid,fields:plan.fields,year:el('year').value,metric:el('metric').value,date:Date.now()};
      if(action==='portable')return download('progreso','.json','application/json',()=>{const json=JSON.stringify({...data,results:[...results]});if(new Blob([json]).size>128*1024*1024)throw Error('Supera 128 MB. Reduce la matriz para exportar.');return json;});
      await checkpoint(data);
      return message('Progreso guardado en este navegador.');
    }
    if(file)ensure(file.size<=128*1024*1024);
    const saved=file?JSON.parse(await file.text()):await checkpoint(undefined,action==='backup'?'backup':'trial');
    if(!saved)throw Error('No hay copia.');
    if(running||ticket!==initial)return;
    const previous=compatibility(saved,version)==='recalculate';
    ensure((previous||saved.source===source)&&typeof saved.grid==='boolean');
    let applyFront,warning='';
    try{applyFront=renderFront.restore(saved.front);}
    catch{applyFront=renderFront.restore();warning='Criterios visuales incompatibles. Se usarán los iniciales. ';}
    let sampleSettings=saved.sampling;
    if(saved.careers&&sampleSettings)try{careers.sampling.prepare(sampleSettings,saved.careers);}
    catch{sampleSettings=undefined;warning+='Muestreo incompatible. Revisa sus parámetros antes de repetir. ';}
    const applyCases=saved.careers?careers.prepareCases(saved.careers,sampleSettings):null;
    const broken=new Map();
    ensure([...el('year').options].some(o=>o.value===saved.year)&&Object.hasOwn(metrics,saved.metric)&&Number.isFinite(saved.date));
    const before=capture();
    if(previous&&!saved.fields.some(([k])=>k==="genDiscount"))saved.fields.push(["genDiscount","0"]);
    let restored,snapshot;
    try{
      ensure(saved.fields.length===before.length&&saved.fields.every(([k,v],i)=>k===before[i][0]&&typeof v===typeof before[i][1]));
      fill(saved.fields);
      ensure(JSON.stringify(saved.fields)===JSON.stringify(capture())&&el('grid').checkValidity());
      restored=prepare(saved.grid);
      if(!previous){
        const map=file?new Map(saved.results):saved.results;
        ensure(map instanceof Map&&map.size&&(!file||map.size===saved.results.length));
        const needed=new Map(restored.jobs.map(j=>[configKey(j.config),j.config]));
        for(const [key,data] of map){
          ensure(needed.has(key));
          try{if(!data.evidence||Object.keys(data.evidence).length!==data.cohorts.length)throw Error("Faltan bases por generación");audit(data,needed.get(key),restored.discount,getState().limits);}catch(e){broken.set(key,e.message);}
        }
        snapshot=restored.jobs.map(job=>{
          const key=configKey(job.config),data=broken.has(key)?null:map.get(key);
          return data?{...job,rows:data.rows,groups:data.groups,cohorts:data.cohorts,evidence:data.evidence,id:scenarioId(job.config)}:null;
        });
      }
    }finally{fill(before);}
    const info=saved.version+' · '+new Date(saved.date).toLocaleString('es-ES');
    const notice=previous?'Recuperar solo los ejes y recalcular con tus supuestos actuales.':(broken.size?
      'Resultados incoherentes en '+broken.size+' configuraciones. '+[...broken.values()][0]+'. Se descartarán solo esas cifras. Pulsa Reanudar para calcular lo pendiente.':
      'Comprobación contable superada para las configuraciones guardadas.')+' '+snapshot.filter(Boolean).length+' de '+snapshot.length+' posiciones utilizables.';
    if(!confirm(warning+info+'\n'+notice+'\n¿Sustituir la consulta visible'+(applyCases?' y las carreras':'')+'?'))return;
    applyFront();if(applyCases)applyCases();
    if(previous){plan=null;completed=[];}
    for(const key of broken.keys())cache.delete(restored.discount+"|"+key);
    fill(saved.fields);
    el('year').value=saved.year;el('metric').value=saved.metric;
    if(previous)return calculate(saved.grid);
    el('reference').value=saved.reference==='R'?'R':'A';
    plan=restored;completed=snapshot;selected=completed.find(j=>j&&j.position===saved.picked)??null;floors=plan.salaries;goals=plan.targets;
    showCompleted();busy(false);estimate();message(warning+'Recuperadas '+completed.filter(Boolean).length+' de '+completed.length+' posiciones. '+(broken.size?'Incoherencias descartadas. Pulsa Reanudar.':completed.includes(null)?'Comprobación parcial.':'Cuentas comprobadas.'));
  }catch(error){message('Progreso local · '+error.message);}
}
el('upload').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)storage('upload',file);};
for(const action of ['keep','restore','backup','forget','portable'])el(action).onclick=()=>storage(action);
const careers=initAnalysis(el,download,excelType,()=>getState().config.longevityGain);
el('genMetric').onchange=el('birth').oninput=el('period').onchange=el('pair').onchange=()=>showCost(el,contrast);

function saveLibrary(job){
  try{
    const name=prompt('Nombre para comparar (máximo 60 caracteres)',job.label)?.trim().slice(0,60);
    if(!name)return;
    const list=getSavedCustomScenarios({strict:true});
    const same=list.find(s=>s.name.toLowerCase()===name.toLowerCase());
    if(!same?.compare && list.filter(s=>s.compare).length>=3)return message('Ya hay tres escenarios marcados para comparar. Desmarca uno en la biblioteca.');
    if(same && !confirm('¿Sustituir el escenario «'+same.name+'»?'))return;
    saveCustomScenario(name,job.config,{compare:true,selectedYear:+el('year').value,trial:originOf(job)});
    message('Guardado para comparar · '+name);
  }catch(e){message(e.message);}
}
root.addEventListener('click',e=>{
  const { pick, action }=e.target.dataset;
  if (pick != null) {
    selected=[...contrast,...cells][Number(pick)]; render();
    el('preview').scrollIntoView({block:'nearest'});
  }
  if (!selected || !action) return;
  if (action === 'library') saveLibrary(selected);
  if(action==='save'){
    const data={...scenarioFile({selectedYear:+el('year').value,limits:getState().limits,config:selected.config}),trial:originOf(selected)};
    download('escenario','.json','application/json',()=>JSON.stringify(data,null,1));
  }
  if (action === 'close') { selected=null; render(); }
  if(action==='useYear' && confirm('¿Aplicar la variante y cambiar el reloj a '+el('year').value+'?'))
    updateScenario({config:selected.config,selectedYear:+el('year').value});
  if (action === 'use' && confirm('¿Aplicar esta variante al escenario activo? El año, los límites y la biblioteca se conservan.'))
    updateScenario({config:selected.config});
});
el('metric').onchange=el('year').onchange=render;
el('four').onclick=()=>calculate(false);
el('grid').onsubmit=e=>{e.preventDefault();calculate(true);};
el('stop').onclick=()=>{ticket++;showCompleted();busy(false);estimate();message('Parcial · '+completed.filter(Boolean).length+' trayectorias. Puedes reanudar esta consulta.');};
el('resume').onclick=()=>calculate(plan.grid,true);
el('grid').oninput=()=>{
  estimate();
  if(plan)message('Resultados del ensayo anterior. Reanudar usa sus parámetros originales.');
};
el('reference').onchange=showReport;
el('htmlReport').onclick=()=>{
  const html=reportHTML(fullReport(),gridReport,titleReport);
  download('informe-'+titleReport.replace(/[^A-Za-z0-9]+/g,'-'),'.html','text/html',()=>html);
};
async function copyText(text){
  const area=el('manual');area.hidden=true;
  try{await navigator.clipboard.writeText(text);notice('Contenido copiado.');}
  catch{
    area.value=text;area.hidden=false;area.focus();area.select();
    notice('Seleccionado para copiar. Usa Ctrl+C o ⌘C, o mantén pulsado el texto.');
  }
}
el('copyReport').onclick=()=>copyText(reportText(fullReport())+'\n\n'+tabText(gridReport));
el('copyBrief').onclick=()=>copyText(reportText(brief(report)));
el('copyGrid').onclick=()=>copyText(tabText(gridReport));
function printReport(short){
  const w=window.open('','_blank');if(!w)return notice('Permite ventanas emergentes para imprimir.');
  w.document.write(reportHTML(short?brief(report):fullReport(),short?[]:gridReport,titleReport));
  w.document.close();w.print();
}
el('printReport').onclick=()=>printReport(false);
el('printBrief').onclick=()=>printReport(true);
const resetDistribution=setupDistribution(el,download,excelType,()=>selected);
subscribe(reset); reset();
