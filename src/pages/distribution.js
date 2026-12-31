import {indicators58,medianIndicator} from '../domain/household-risk.js';
import {pack,unpack,localProgress,copyStatus} from '../domain/progress.js';
import {lifeReports,profile,previousYears} from '../domain/generations.js';
import {cohortTotals,checkSearch} from '../domain/experiments.js';
import {audits,sequence} from '../domain/audits.js';
import {view35,lifeSheets} from '../domain/disposable.js';
import {defaults,checkLife} from '../domain/life-path.js';
import {source,validation} from '../domain/age-salary.js';
import {metrics,labels,inequality,partition,columns,summarize,contrast} from '../domain/distribution.js';
import {getState,getSavedCustomScenarios} from '../shared/scenario-store.js';
import {validateConfig} from '../shared/default-config.js';
import {FLAGSHIP_PROGRESSIVE,isRetro1985Active,alternativeLabel} from '../shared/scenario-labels.js';
import {salaryTrial} from '../domain/salary-trials.js';
import {experimentBook,mergeTables} from '../shared/excel-models-io.js';
import {SIMULATION_METHODOLOGY as method} from '../simulation-methodology.js';

const fmt=v=>v==null?'—':typeof v==='number'?(Math.abs(v)<.005?0:v).toLocaleString('es-ES',{maximumFractionDigits:2}):String(v);
const keys=Object.keys(metrics);
const indicators=['Media €','P10 €','Mediana €','P90 €','P90/P10','Gini entre grupos','10 % superior · %','Media nula · %','Peso total'];
function table(lines,precise=false){
  const scroll=document.createElement('div'),t=document.createElement('table');
  scroll.style.cssText='overflow:auto;max-height:29rem;margin:.75rem 0';
  t.className='sx-table';scroll.append(t);
  lines.forEach((line,i)=>{
    const row=(i?t.tBodies[0]??t.createTBody():t.createTHead()).insertRow();
    const exposureRow=String(line[0]).startsWith('Jubilación sobre empleo');
    for(const v of line){
      const cell=document.createElement(i?'td':'th');
      if(typeof v==='number'&&v!==0&&Math.abs(v)<.005&&(exposureRow||lines[0][4]==='Exposición a jubilación %')){
        cell.textContent=Math.abs(v)<.000001?v.toExponential(3).replace('.',','):v.toLocaleString('es-ES',{maximumFractionDigits:7});
      }else if(v instanceof Node)cell.append(v);
      else if(precise&&typeof v==='number'&&v!==0&&Math.abs(v)<1e-6)cell.textContent=v.toExponential(5).replace('.',',');
      else cell.textContent=precise&&typeof v==='number'?v.toLocaleString('es-ES',{maximumFractionDigits:10}):fmt(v);
      row.append(cell);
    }
  });
  return scroll;
}
const text=(tag,v)=>{const e=document.createElement(tag);e.textContent=v;return e;};
const values=f=>Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,f.elements.namedItem(k).type==='number'&&v!==''?Number(v):v]));
function checkView(o){
    if(o.riskBirths!=='auto'){
     const list=o.riskBirths.split(',').map(s=>s.trim());
     if(list.length>12||new Set(list).size!==list.length||list.some(s=>!/^\d{4}$/.test(s)||+s<1930||+s>2054))throw Error('Indica auto o hasta 12 nacimientos distintos de 1930 a 2054.');
    }
    if(!Number.isInteger(o.riskValue)|| (o.riskMode==='year'?o.riskValue<2027:o.riskValue<0||o.riskValue>130))throw Error('Revisa el corte de la matriz de hogares.');
    o.limits=o.bins==='money'?o.cuts.split(';').map(v=>Number(v.trim().replace(',','.'))):[];
    if(o.bounds==='both'&&o.minNet>o.maxNet)throw Error('El mínimo supera al máximo.');
    if(o.accountYear&&(o.accountYear<2027||o.accountYear>o.year))throw Error('Indica 0 o un año de apertura entre 2027 y el cierre.');
    if(o.resetYear&&(o.resetYear<2027||o.resetYear>o.year))throw Error('La apertura conocida debe caer entre 2027 y el cierre.');
    if(o.taxModel==='rates'&&o.workTax+o.employee>100)throw Error('La cuota y el impuesto salarial superan el 100 %.');

    if(o.life==='on'&&o.inspectDraw>+o.draws)throw Error('La réplica elegida supera las disponibles.');
    if(o.bins==='money'&&(o.limits.length>12||o.limits.some((x,i)=>!Number.isFinite(x)||x<=(o.limits[i-1]??0))))
      throw Error('Usa hasta doce cortes positivos en orden creciente.');

}
const title=(y,w)=>w===1?String(y):y+'–'+(y+w-1);

function incomeActions(section,lines,o,names,configs,stage){
  const labels={system:'Sistema',realReturn:'Rentabilidad real',realInterestRate:'Interés real',realWageGrowth:'Crecimiento salarial',riskPremiumAt10pp:'Prima por diez puntos',transitionMode:'Transición',feeRate:'Comisión'};
  const differences=Object.keys(configs[0]).filter(k=>JSON.stringify(configs[0][k])!==JSON.stringify(configs[1][k]))
    .map(k=>[labels[k]??k,...configs.map(c=>typeof c[k]==='object'?JSON.stringify(c[k]):String(c[k]))]);
  const title='Renta disponible · '+o.year+' · nacimiento '+o.birth+' · D'+o.inspectOrigin+' · réplica '+o.inspectDraw;
  const note=()=>['Pensiones Lab · '+new Date().toLocaleDateString('es-ES')+' · Ventana 2027–'+o.year+' · Edad al cierre '+(o.year-o.birth)+' años. '+(previousYears(o.birth,o.inspectOrigin,o)>0?'Puede faltar carrera previa. ':'')+'La jubilación puede ser parcial.','Tabla para Excel en formato numérico español y hasta 14 cifras significativas.',names.join(' / '),Object.entries(stage()).map(([k,v])=>k+' '+v).join(' · '),method+' · semilla '+o.seed+' · '+o.scope35+' D'+o.origin,
    'Acceso · '+({engine:'Sin filtro',age:'Solo edad',spain:'Filtro español'})[o.access]+(o.access==='engine'?'':' · edad '+o.claim)+' · meta '+o.goal+' €',
    'Fiscalidad · '+({off:'Sin estimación',rates:'Tipos efectivos % (trabajo, pública, privada) '+[o.workTax,o.publicTax,o.privateTax].join(' / '),scale:'Doble escala estatal ilustrativa'})[o.taxModel]+' · cuota '+o.employee+' % · privada sujeta '+o.privateShare+' % · ahorro mensual '+o.voluntary+' €',
    'Hogar · '+o.household+' · pareja, otros y gastos (€/mes) '+[o.partner,o.otherIncome,o.essentials].join(' / ')+' · liquidez inicial '+o.liquid+' € · ahorro de excedentes '+o.keep+' %'+(o.resetYear?' · apertura '+o.resetYear+' de '+o.resetCash+' €':''),
    'Euros de 2026. Estimación de perfiles. No acredita derechos ni liquida impuestos.'];
  const assumptions=[['Diferencias de configuración','Alternativa','Referencia'],...differences];
  const excel=text('button','Copiar tabla para Excel');excel.type='button';
  const copy=text('button','Copiar comparación documentada'),print=text('button','Imprimir comparación neta'),status=text('p','');
  status.setAttribute('role','status');
  copy.type=print.type='button';
  copy.onclick=excel.onclick=async e=>{
    const forExcel=e.currentTarget===excel;
    if(forExcel&&stage().aviso&&!confirm(stage().aviso+' ¿Copiar solo la tabla numérica del cálculo mostrado?'))return;
    const copyLines=lines;
    const str=forExcel?copyLines.map(row=>row.map(v=>v==null?'':typeof v==='number'?Number(v.toPrecision(14)).toString().replace('.',','):String(v).replace(/[\t\r\n]+/g,' ')).join('\t')).join('\n'):[title,...note(),...[...lines,...assumptions].map(v=>v.map(x=>typeof x==='string'?x.replace(/[\t\r\n]+/g,' '):fmt(x)).join('\t'))].join('\n');
    try{await navigator.clipboard.writeText(str);status.textContent=forExcel?((copyLines.length-1)+' filas de datos más cabecera y '+lines[0].length+' columnas copiadas para Excel.'):'Comparación documentada copiada con sus supuestos.';}
    catch{
      const area=document.createElement('textarea');area.value=str;area.readOnly=true;
      area.setAttribute('aria-label',forExcel?'Tabla para copia manual en Excel':'Comparación para copia manual');
      status.replaceChildren('Sin acceso al portapapeles. Pulsa Ctrl+C para copiar la selección.',area);area.select();
    }
  };
  print.onclick=()=>{
    const w=window.open('','_blank');
    if(!w){status.textContent='Permite la ventana de impresión.';return;}
    const doc=w.document;
    doc.title=title;
    doc.head.append(text('style','@page{size:A4 portrait;margin:14mm;@bottom-center{content:counter(page) " / " counter(pages)}}body{font:10pt Arial;color:#123132}h1{font-size:15pt}table{border-collapse:collapse;width:100%}td,th{padding:5px;border-bottom:1px solid #bbb;text-align:right}td:first-child,th:first-child{text-align:left}tr{break-inside:avoid}td,th,p{overflow-wrap:anywhere}thead{display:table-header-group}h2{break-after:avoid}table{table-layout:fixed}'));
    doc.body.append(text('h1',title),...note().map(v=>text('p',v)),table(lines).firstChild,text('h2','Supuestos que cambian'),table(assumptions).firstChild);
    try{w.print();}catch{status.textContent='No se pudo imprimir. Usa la ventana del informe.';}
  };
  section.append(copy,excel,print,status);
}

function householdCharts(part,data,names){
 const svg=(tag,attrs,content)=>{
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
  if(content!=null)e.textContent=content;
  return e;
 };
 const years=[...new Set(data.slice(1).map(r=>r[1]))].sort((a,b)=>a-b);
 if(!years.length)return;
 const x=y=>92+600*(y-years[0])/Math.max(1,years.at(-1)-years[0]);
 for(const [title,lines] of [['Patrimonio disponible (€)',[[0,5],[1,5]]],['Ingresos del hogar y gastos esenciales (€/mes)',[[0,6],[1,6],[0,7]]]]){
  const graph=svg('svg',{viewBox:'0 0 720 218',role:'img','aria-label':title+' · cifras en la tabla anual',width:'100%'});
  const groups=lines.map(([j,k])=>data.slice(1).filter(r=>r[0]===(j?'Referencia':'Alternativa')).map(r=>[r[1],r[k]]));
  const values=groups.flat().map(p=>p[1]).filter(Number.isFinite);
  part.append(text('h5',title));
  if(!values.length){part.append(text('p','Sin datos para esta gráfica.'));continue;}
  const lo=Math.min(0,...values),hi=Math.max(1,...values),y=v=>176-152*(v-lo)/(hi-lo);
  for(const v of [hi,(hi+lo)/2,lo]){
   graph.append(svg('line',{x1:92,x2:692,y1:y(v),y2:y(v),stroke:'#c8d6d2'}),svg('text',{x:87,y:y(v)+5,'text-anchor':'end',fill:'currentColor','font-size':13},fmt(v)));
  }
  for(const year of new Set([years[0],years.at(-1)]))graph.append(svg('text',{x:x(year),y:202,'text-anchor':'middle',fill:'currentColor'},year));
  const colors=['#7847b6','#087868','#ab5419'];
  groups.forEach((g,i)=>{
   let previous=null;
   for(const [year,v] of g){
    if(!Number.isFinite(v)){previous=null;continue;}
    const attrs={stroke:colors[i],'stroke-width':2.5,'stroke-dasharray':['','8 4','3 4'][i]};
    if(previous&&year===previous[0]+1)graph.append(svg('line',{...attrs,x1:x(previous[0]),y1:y(previous[1]),x2:x(year),y2:y(v)}));
    const dot=svg('circle',{cx:x(year),cy:y(v),r:2,fill:colors[i]});
    dot.append(svg('title',{},year+' · '+fmt(v)));graph.append(dot);previous=[year,v];
   }
  });
  part.append(text('p','Continua · '+names[0]+' | Discontinua · '+names[1]+(lines.length===3?' | Puntos · gastos':'')),graph);
 }
}
export function setupDistribution(el,download,mime,selected){
  const form=el('dform'),view=el('dview'),matrix=el('dmatrix'),detail=el('ddetail');
  const message=t=>el('dstatus').textContent=t;
  const add=(node,list)=>Object.entries(list).forEach(([k,v])=>node.add(new Option(v,k)));
  add(form.elements.path,labels);add(view.elements.metric,metrics);
  let lastElapsed=0,priorTime=0,started=null,restored=null,snapshot=null,reports={},stage={},worker=null,records=null,spec=null,model=null,options=null,choices={},imported=null;
  let updateEstimate=()=>{},riskJob=null,riskResult=null,riskImpact=null,riskDetails=null;
  function clearRisk(){
   riskJob?.terminate();riskJob=null;riskResult=riskImpact=riskDetails=null;
   el('driskout').replaceChildren();el('driskstatus').textContent='';
   el('driskstop').disabled=true;el('driskgo').disabled=false;updateEstimate();
  }
  function selectedRisk(){
   return riskResult.slice(1).filter(r=>r[3]===indicators58[options.riskMetric]&&
    (options.riskCase==='Ambos'?r[0]!=='Diferencia':r[0]===options.riskCase));
  }
  function riskTitle(){
   return (medianIndicator(+options.riskMetric)?'Mediana':'Media')+' · '+['riskMode','riskAnchor','riskPeriod','riskMetric','riskCase'].map(k=>view.elements[k].selectedOptions[0].textContent+(k==='riskMode'?' '+options.riskValue:'')).join(' · ');
  }
  function drawRisk(){
   if(!riskResult)return;
   const rows=selectedRisk();
   const lines=[['Nacimiento','Trayectoria','Caso','D1–D2','D3–D4','D5–D6','D7–D8','D9–D10']];
   for(const track of new Set(rows.map(r=>r.at(-1))))for(const b of new Set(rows.map(r=>r[1])))for(const c of new Set(rows.map(r=>r[0]))){
    const cells=rows.filter(r=>r[0]===c&&r[1]===b&&r.at(-1)===track);
    lines.push([b,track,c,...cells.map(r=>(r[4]==null?r[9]:fmt(r[4]))+' · '+r[5]+'/'+r[6])]);
   }
   const result=el('driskout'),detail=text('div','');
   const groups=riskImpact.slice(1).map(row=>{
    const button=text('button',row[1]);button.type='button';
    button.setAttribute('aria-label','Ver réplicas de '+row[0]+' '+row[1]+' '+row.at(-1));
    button.onclick=()=>{
     const chosen=riskDetails.filter((r,i)=>!i||r[0]===row[0]&&r[1]===row[1]&&r.at(-1)===row.at(-1));
     const title=text('h5',row.at(-1)+' · '+row[0]+' · '+row[1]+' · '+(chosen.length-1)+' parejas');
     title.tabIndex=-1;
     detail.replaceChildren(title,table(chosen));title.focus();
    };
    return [row.at(-1),row[0],button,...row.slice(2,-1)];
   });
   updateEstimate();
   result.replaceChildren(text('h4',riskTitle()),table(lines),
    text('h4','¿A cuántos hogares les cambia la situación?'),
    text('p','A = alternativa y R = referencia. Pulsa un tramo para ver sus réplicas y los años excluidos. Cada porcentaje usa solo pares con dato para esa medida. Son perfiles simulados, sin ponderación poblacional.'),
    table([['Trayectoria',...riskImpact[0].slice(0,-1)],...groups]),detail,text('h5','Años de corte y cobertura por indicador'),table([riskResult[0],...rows]));
  }
  indicators58.forEach((s,i)=>el('driskmetric').add(new Option(s,String(i))));
  el('driskstop').onclick=clearRisk;
  for(const field of view.elements){
   if(!field.name.startsWith('risk'))continue;
   field.oninput=field.onchange=()=>{
    if(field.name==='riskMode')el('driskvalue').value=({year:options?.year??2050,age:70,since:10})[field.value];
    if(!['riskMetric','riskCase'].includes(field.name))clearRisk();
    if(options)options={...options,...Object.fromEntries(Object.entries(values(view)).filter(([k])=>k.startsWith('risk')))};
    refreshView();drawRisk();
   };
  }
  el('driskgo').onclick=()=>{
   clearRisk();
   const status=el('driskstatus');
   if(!records||worker||checking||options?.life!=='on'||!el('dedited').hidden||viewError()){
    status.textContent='Completa primero un cálculo con seguimiento de carreras y sin ediciones pendientes.';return;
   }
   if(!Object.entries(values(view)).every(([k,v])=>String(options[k])===String(v))){status.textContent='Aplica primero la vista actual.';return;}
   const mode=el('driskmode').value,value=el('driskvalue').valueAsNumber;
   if(!Number.isInteger(value)||value<(mode==='year'?2027:0)||value>(mode==='year'?options.year:130)){
    status.textContent=mode==='year'?'Elige un año desde 2027 hasta el cierre.':'Introduce un número entero de 0 a 130.';return;
   }
   const w=riskJob=new Worker(new URL('./household-worker.js',import.meta.url),{type:'module'});
   el('driskgo').disabled=true;el('driskstop').disabled=false;
   status.textContent='Preparando las generaciones…';
   w.onerror=()=>{if(w===riskJob){clearRisk();status.textContent='No se pudo completar la matriz.';}};
   w.onmessage=({data})=>{
    if(w!==riskJob)return;
    if(data.step){status.textContent=data.step;return;}
    clearRisk();if(data.error){status.textContent=data.error;return;}
    riskResult=data.rows;riskImpact=data.impact;riskDetails=data.details;status.textContent=spec.names.join(' / ')+' · Matriz incluida en el Excel de esta vista.';drawRisk();
   };
   w.postMessage({configs:spec.configs,options,cut:{mode,value,anchor:options.riskAnchor,period:options.riskPeriod},timelines:records.map(r=>r.timeline)});
  };
  function choicesForRun(){
    const active=getState().config;
    const base={...active,retro1985:0};
    choices={};
    const option=(id,label,c)=>{if(c&&!isRetro1985Active(c))choices[id]={label,config:c};};
    option('bands','Mixto por tramos',salaryTrial(base));
    for(const [system,label] of Object.entries({payg:'Reparto',ndc:'Cuentas nocionales',funded:'Capitalización',mixed:'Mixto fijo'}))
      option(system,label,{...base,system,transitionMode:'none'});
    option('progressive','Mixto progresivo',{...base,...FLAGSHIP_PROGRESSIVE});
    option('active','Escenario activo',active);
    option('pick','Posición seleccionada en la matriz',selected()?.config);
    for(const s of getSavedCustomScenarios())option('saved-'+s.id,'Guardado · '+s.name,s.config);
    for(const [i,s] of (imported??[]).entries())option('import'+i,'JSON · '+s.label,s.config);
    for(const k of ['alternative','reference']){
      const node=form.elements.namedItem(k),before=node.value;
      node.replaceChildren();
      for(const [id,s] of Object.entries(choices))node.add(new Option(s.label,id));
      node.value=Object.hasOwn(choices,before)?before:k==='alternative'?'bands':'payg';
    }
  }
  el('dist').ontoggle=()=>{if(el('dist').open)choicesForRun();};
  function stop(){
    if(started!=null){stage=stateNow();lastElapsed=stage.segundosSesión;priorTime=stage.segundosTotales;started=null;}
    worker?.terminate();worker=null;
  }
  const enable=v=>{el('dbook').disabled=el('dsave').disabled=!v;};
  let lastInputs=null,storedView=null;
  const viewDirty=()=>storedView!==null&&storedView!==JSON.stringify(values(view))&&!copyState().viewSaved;
  function viewError(){
   if(!view.checkValidity())return 'Edición incompleta. Revisa los campos de la consulta.';
   try{checkView({...spec?.settings,...values(view)});return '';}catch(error){return error.message;}
  }
  function refreshView(){
   showCopies();
   const error=spec?viewError():'';
   el('dviewdirty').textContent=error||'Vista modificada. Guarda el progreso para conservarla sin recalcular.';
   el('dviewdirty').hidden=!error&&!viewDirty();
   if(error)enable(false);
   else if(records&&options&&Object.entries(values(view)).every(([k,v])=>String(options[k])===String(v)))enable(true);
  }
  function warning(){
   return [!el('dsource').hidden?'Escenario general cambiado. Se usa el cálculo anterior.':'',
    !el('dedited').hidden?'Parámetros modificados sin aplicar.':'',viewDirty()?'Vista actual distinta de la guardada.':''].filter(Boolean).join(' ');
  }
  const edited=()=>{el('dedited').hidden=!lastInputs||JSON.stringify(values(form))===JSON.stringify(lastInputs);};
  el('dundo').onclick=()=>{
   if(!lastInputs)return;
   for(const [k,v] of Object.entries(lastInputs))form.elements.namedItem(k).value=v;
   edited();
  };
  function reset(){
    clearRisk();
    storedView=null;refreshView();lastInputs=null;el('dsource').hidden=true;el('dedited').hidden=true;
    suspendAuto('Sin destino activo');clearDelivery();stop();copies={};manualAt=autoAt=null;el('dcopies').hidden=true;savedPlan=null;originNote='';confirmedKey=null;confirmed=0;autoKey=null;el('dsaved').textContent='';lastElapsed=0;priorTime=0;restored=null;el('dfocuswrap').hidden=el('dmore').hidden=true;snapshot=null;reports={};stage={};el('dresume').hidden=true;spec=records=model=null;enable(false);matrix.replaceChildren();detail.replaceChildren();message('');
    if(el('dist').open)choicesForRun();
  }
  form.oninput=e=>{if(e.target.name)edited();};
  el('duntil').onclick=()=>{
    const age=el('dage').valueAsNumber,y=+form.elements.birth.value+age;
    if(!Number.isInteger(age)||!el('dage').checkValidity()||y<2027||y>2100)return message('La edad elegida requiere un cierre fuera de 2027–2100 o no es válida.');
    form.elements.year.value=y;edited();
  };
  el('dresume').onclick=()=>{if(!el('dedited').hidden)return message('Recupera los parámetros anteriores antes de reanudar.');if(snapshot&&!worker&&!checking)launch(snapshot);};
  el('dcancel').onclick=()=>{if(checking)return checking();if(!worker)return;stop();stage.estado='Cancelado';el('dresume').hidden=!snapshot;if(records)render();message(records?'Análisis detenido. Se conserva el cálculo central.':'Cálculo cancelado.');};
  function stateNow(){
    const elapsed=started==null?0:Math.round((performance.now()-started)/100)/10;
    return {...stage,segundosSesión:started==null?lastElapsed:elapsed,segundosTotales:Math.round((priorTime+elapsed)*10)/10};
  }
  function query(){return {...spec,originNote,view:values(view),execution:{...stateNow(),aviso:warning(),edicionPendiente:!el('dedited').hidden}};}
  let confirmedKey=null,autoKey=null,writing=Promise.resolve(),revision=null,confirmed=0;
  const slot=()=>el('dname').value.trim()||'ultimo';
  async function describeSlot(){
   const key=el('dlist').value;
   if(!key){el('dlibrary').textContent='';return;}
   const p=(await localProgress('get',null,key))?.payload,q=p?.query,o=q?.settings;
   if(el('dlist').value===key)el('dlibrary').textContent=o?[q.names?.join(' / '),o.birth+' · origen D'+o.origin+' · ficha D'+(q.view?.inspectOrigin??o.origin)+' · réplica '+(q.view?.inspectDraw??o.trace)+' · '+(+o.band?'umbral D'+o.band:'umbral de generación'),'Cierre '+o.year,o.axis,'Profundidad '+o.depth+' · presupuesto '+o.budget+(o.focusGroup?' · grupo '+o.focusGroup:''),q.originNote||'Cálculo nuevo',p.entries.length+' evaluaciones',p.automatic?'Actualización automática':'Guardado manual o anterior',q.execution?.estado??'Sin estado',(await localProgress('backup',null,key))?'Con copia anterior':'Sin copia anterior',new Date(p.at).toLocaleString('es-ES'),q.method,q.method===method?'Mismo método':'Recalcular'].join(' · '):'Sin metadatos legibles';
  }
  async function listSlots(selected){
    const keys=await localProgress('list');
    const list=el('dlist');
    list.replaceChildren(...keys.map(k=>new Option(k==='ultimo'?'Último':k,k)));
    if(selected&&keys.includes(selected))list.value=selected;
    await describeSlot();
    el('dbackup').disabled=el('drestore').disabled=el('dforget').disabled=!keys.length;
  }
  listSlots().catch(()=>{el('dsaved').textContent='Almacenamiento no disponible. Usa Descargar progreso.';});
  function suspendAuto(reason){
   autoKey=null;el('dauto').checked=false;el('dreactivate').hidden=true;
   el('dautostate').textContent='Autoguardado suspendido · '+reason;
  }
  function showAuto(){
   const active=autoKey&&autoKey===slot()&&el('dauto').checked;
   const samePlan=spec&&savedPlan===planKey(spec);
   const pendingCount=Math.max(0,(snapshot?.entries.length??0)-(samePlan?confirmed:0));
   const v=values(view);
   const viewState=samePlan&&storedView===JSON.stringify(v)?'vista guardada en '+confirmedKey:'vista sin guardar con este plan en local';
   const state=active?'Activo · '+autoKey:el('dauto').checked?'Pendiente de guardar manualmente':!el('dreactivate').hidden?'Pendiente de reactivación · '+confirmedKey:'Suspendido';
   el('dautostate').textContent='Autoguardado · '+state+' · '+pendingCount+' evaluaciones pendientes en local'+(snapshot?' · '+viewState+' · '+spec.settings.birth+' · D'+v.inspectOrigin+' · réplica '+v.inspectDraw+' · '+v.voluntary+' €/mes de ahorro solicitado':'')+(autoAt?' · Última escritura automática en '+confirmedKey+' · '+stamp(autoAt):'');
  }
  el('dname').oninput=()=>{suspendAuto('Nombre cambiado');showAuto();};
  el('dlist').onchange=()=>{
   describeSlot().catch(e=>message(e.message));
   suspendAuto('Selección cambiada');
   el('dname').value=el('dlist').value==='ultimo'?'':el('dlist').value;
  };
  let savedPlan=null,originNote='',copies={},manualAt=null,autoAt=null;
  const stamp=at=>at?new Date(at).toLocaleString('es-ES'):'—';
  function copyState(){
   return spec&&snapshot?copyStatus(planKey(spec),JSON.stringify(values(view)),snapshot.entries.length,copies):{};
  }
  function showCopies(){
   showAuto();
   const out=el('dcopies');
   out.hidden=!snapshot||!spec;
   if(out.hidden)return;
   const v=values(view),state=copyState(),plan=planKey(spec);
   const detail=c=>c?(c.name?c.name+' · ':'')+(c.integrity?c.integrity+' · ':'')+c.count+' evaluaciones · D'+JSON.parse(c.view).inspectOrigin+' · '+stamp(c.at)+
    (c.plan!==plan?' · otro plan':c.view!==JSON.stringify(v)?' · otra vista':''):'—';
   out.textContent=[
    spec.settings.birth+' · D'+v.inspectOrigin+' · cierre '+spec.settings.year+' · '+method+' · formato '+spec.format,
    snapshot.entries.length+' evaluaciones en memoria',
    'Local '+(confirmedKey??'')+' · '+detail(copies.local),
    'Manual · '+stamp(manualAt)+' · automática · '+stamp(autoAt),
    'Progreso en archivo · '+detail(copies.file),
    'Consulta sin evaluaciones · '+detail(copies.query),
    'Pendientes de exportar con el plan actual · '+state.pendingExport,
    state.protected?'Hay una copia completa de esta vista y plan':'Falta guardar juntos la vista, el plan y sus evaluaciones'
   ].join(' | ');
  }
  const planKey=q=>JSON.stringify([q.settings,q.configs]);
  function localPending(){return snapshot&&(snapshot.entries.length>confirmed||savedPlan!==planKey(spec));}
  function pending(){return snapshot&&!copyState().protected;}
  function showRefinement(){
   const select=el('dfocus');
   const groups=reports.Precision?.slice(1)??[];
   select.replaceChildren(new Option('Solo grupos principales',''));
   for(const [id,,count,crosses,,,action] of groups){
    if((!count&&id!==spec.settings.focusGroup)||id===String(spec.settings.birth)||id===spec.settings.birth+'/'+spec.settings.band)continue;
    if(spec.settings.jointBands==='yes'&&id.startsWith(spec.settings.birth+'/'))continue;
    select.add(new Option(id.replace('/',' · D')+' · '+(crosses?crosses+' cruces pendientes':action),id));
   }
   select.value=spec.settings.focusGroup??'';
   el('dfocuswrap').hidden=el('dmore').hidden||select.options.length<2;
  }
  window.addEventListener('beforeunload',event=>{
   if(pending()||viewDirty()||!el('dedited').hidden){event.preventDefault();event.returnValue=true;}
  });
  el('dauto').onchange=()=>{showAuto();if(localPending())checkpoint();};
  function checkpoint(){
   showCopies();
   el('dsaved').textContent=autoKey?confirmed+' confirmadas · '+(snapshot.entries.length-confirmed)+' pendientes':'Evaluaciones sin guardar';
   if(autoKey&&el('dauto').checked)saveProgress(true,true);
  }
  function saveProgress(local,auto=false){
    if(spec&&viewError())return message(viewError());
    if(auto&&snapshot&&records&&spec&&el('dsave').disabled){el('dsaved').textContent='Guardado pendiente. Revisa la vista.';return;}
    if(!snapshot||!records||el('dsave').disabled)return message('Calcula primero una consulta válida.');
    const key=slot(),current=snapshot,q=structuredClone(query()),entries=snapshot.entries.slice();
    writing=writing.then(async()=>{
      if(snapshot!==current||auto&&(autoKey!==key||!el('dauto').checked||current.entries.length>entries.length))return;
      const existing=auto?null:await localProgress('get',null,key);
      if(local&&!auto&&existing&&!confirm('¿Sustituir «'+key+'»? Actual: '+(existing.payload?.entries?.length??'—')+' evaluaciones · '+stamp(existing.payload?.at)+'. Nueva: D'+q.view.inspectOrigin+' · '+entries.length+' evaluaciones. '+(existing.payload?.automatic?'Se conserva la copia manual anterior.':'El guardado actual, si es legible, pasará a copia anterior.')))return;
      const data=await pack(q,entries,auto);
      if(local){
       if(auto&&(snapshot!==current||autoKey!==key||!el('dauto').checked))return;
       el('dsaved').textContent='Guardando '+key+'…';
       await localProgress('put',data,key,auto?revision:existing?.checksum??null);
       if(snapshot!==current)return;
       savedPlan=planKey(q);storedView=JSON.stringify(q.view);revision=data.checksum;confirmedKey=key;confirmed=entries.length;
       copies.local={plan:savedPlan,view:storedView,count:confirmed,at:data.payload.at,integrity:'Guardado con suma de control'};
       if(auto)autoAt=data.payload.at;else{manualAt=data.payload.at;autoAt=null;}
       refreshView();
       await listSlots(key);
       if(snapshot!==current)return;
       if(!auto&&slot()===key){autoKey=key;el('dreactivate').hidden=true;}
       showAuto();
       el('dsaved').textContent='Local · '+context(q)+' · '+key+' · '+new Date(data.payload.at).toLocaleString('es-ES')+' · '+(entries.length?entries.length+(entries.length===1?' evaluación guardada':' evaluaciones guardadas'):'Consulta guardada sin ensayos adicionales')+' · '+(current.entries.length-entries.length)+' pendientes';
       if(!auto&&localPending())checkpoint();
       if(!auto)message(entries.length?'Progreso guardado en este navegador · '+entries.length+' evaluaciones.':'Consulta guardada en este navegador sin ensayos adicionales.');
      }
    }).catch(e=>{if(snapshot!==current)return;suspendAuto('Error de escritura');el('dsaved').textContent=e.message;message('No se pudo guardar el progreso. Prueba a descargarlo. '+e.message);});
  }
  el('dstore').onclick=()=>saveProgress(true);
  el('dbundle').onclick=()=>{
    if(!snapshot||!records||el('dsave').disabled)return message('Calcula primero un ensayo válido.');
    const q=structuredClone(query()),entries=snapshot.entries.slice();
    deliver('Progreso','progreso','.json','application/json',async()=>JSON.stringify(await pack(q,entries)));
  };
  el('dbackup').onclick=el('drestore').onclick=async event=>{
    const backup=event.currentTarget===el('dbackup');
    try{
      await writing;
      const readStart=performance.now();
      const key=el('dlist').value,data=await localProgress(backup?'backup':'get',null,key);
      if(!data)return message('Sin progreso local.');
      if(await restore(data,readStart,(backup?'Copia anterior':'Progreso local')+' · '+key+' · '+new Date(data.payload.at).toLocaleString('es-ES'),true)){
       el('dname').value=key==='ultimo'?'':key;
       if(copies.local){
        confirmedKey=key;
        if(!backup){
         revision=data.checksum;
         el('dreactivate').hidden=false;
        }
        if(data.payload.automatic){
         autoAt=data.payload.at;
         const current=snapshot;
         const prev=await localProgress('backup',null,key);
         if(snapshot!==current)return;
         manualAt=prev?.payload?.automatic?null:prev?.payload?.at;
        }else manualAt=data.payload.at;
        showCopies();
       }
      }
    }catch(e){message(e.message);}
  };
  el('dreactivate').onclick=()=>{
    if(!confirmedKey||slot()!==confirmedKey)return message('Recupera primero el progreso del mismo nombre.');
    if(!confirm('¿Actualizar las próximas evaluaciones de «'+confirmedKey+'» y conservar la última copia manual?'))return;
    autoKey=confirmedKey;el('dauto').checked=true;el('dreactivate').hidden=true;
    showAuto();message('Autoguardado reanudado · '+confirmedKey);
    if(localPending())checkpoint();
  };
  el('dforget').onclick=async()=>{
    const key=el('dlist').value;
    if(!key)return;
    try{suspendAuto('Revisa el destino');await writing;
     const existing=await localProgress('get',null,key);
     if(!existing||!confirm('¿Eliminar el progreso «'+key+'» y su copia anterior de este navegador?'))return;
     await localProgress('delete',null,key,existing.checksum);if(confirmedKey===key){storedView='';savedPlan=null;confirmed=0;confirmedKey=null;revision=null;
      el('dreactivate').hidden=true;delete copies.local;manualAt=autoAt=null;refreshView();}
     await listSlots();el('dsaved').textContent=pending()?'Copia eliminada · evaluaciones en memoria sin guardar':'Progreso local eliminado.';}catch(e){message(e.message);}
  };
  el('dmore').onclick=()=>{
    if(!el('dedited').hidden)return message('Recupera los parámetros anteriores o recalcula antes de refinar.');
    if(!snapshot||worker||checking||spec.settings.axis==='off')return;
    const s=spec.settings;
    if(!reports.Niveles)return;
    if(el('dfocus').value)s.focusGroup=el('dfocus').value;else delete s.focusGroup;
    s.refineBase=reports.Niveles.filter(row=>row[1]==='Alternativa').map(row=>row[0]);
    s.depth=Math.min(10,s.depth+2);s.budget=Math.min(90,s.budget+10);
    form.elements.depth.value=s.depth;form.elements.budget.value=s.budget;lastInputs=values(form);
    reports={Acumulados:reports.Acumulados};
    records=records.map(r=>({...r,runs:r.runs.slice(0,1),timeline:[]}));
    el('dsaved').textContent='Refinamiento sin guardar';
    launch(snapshot);
  };
  function prepare(settings,display,pair){
    if(settings.axis!=='off')checkSearch(settings);
    settings.trace=1;
    // The external counts stay attached to the intervention origin.
    if(settings.scope35==='read'){
      if(!['stable','sample'].includes(settings.path))throw Error('Selecciona modificar un origen o todos para intervenir en una carrera.');
      Object.assign(settings,{entry:22,firstDue:22,leave:65,sexProfile:'0',regime:'rg'});
    }
    if(settings.scope35==='profile'&&(settings.life!=='on'||settings.calibration==='legacy'))throw Error('Solo perfiles requiere el seguimiento de carreras actualizado.');
    if(['all','profile'].includes(settings.scope35)&&['up','down','custom'].includes(settings.path))throw Error('El intercambio de posiciones necesita un origen concreto.');
    settings.factors=Array.from({length:5},(_,i)=>settings['age'+i]);
    if(settings.calibration==='legacy'){
      if(settings.path==='sample')throw Error('La movilidad estadística requiere un método actualizado.');
      settings.life='off';
      settings.prior='equal';settings.assets='sum';

    }
    if(settings.target.startsWith('life')&&settings.axis!=='off'&&settings.birth>settings.year)throw Error('Elige una generación nacida antes del cierre.');
    checkLife(settings);checkView({...settings,...display});
    const configs=pair.map(item=>validateConfig(item.config));
    if(settings.year>2070&&configs.some(c=>c.europop2023))throw Error('El horizonte posterior a 2070 requiere EUROPOP2025 en ambos casos.');
    if(settings.effort!=='own')for(let i=0;i<2;i++)configs[i]=validateConfig({...configs[i],
      fundedExtraContribution:settings.effort==='zero'?0:configs[1].fundedExtraContribution});
    const names=pair.map(item=>item.label.replace(/^(JSON · )+/, ''));
    return {kind:'distribucion',format:29,method,source,settings,configs,names};
  }
  function start(preview=false){
    if(checking)throw Error('Cancela la importación antes de recalcular.');
    choicesForRun();
    if(!view.checkValidity())throw Error('Edición incompleta. Revisa la vista.');
    const settings=values(form);
    const next=prepare(settings,values(view),[choices[settings.alternative],choices[settings.reference]]);
    if((pending()||viewDirty())&&!confirm('Hay cambios de consulta o evaluaciones sin guardar. ¿Sustituir el cálculo?'))return;
    if(preview&&settings.episode==='off')throw Error('Selecciona antes un episodio.');
    activate(next,null,null,preview);
  }
  function activate(next,saved=null,events=null,preview=false){
    if(next.settings.calibration==='legacy')for(const k of ['life','prior','assets'])form.elements[k].value=next.settings[k];
    reset();lastInputs=values(form);storedView=JSON.stringify(values(view));refreshView();
    spec=next;
    originNote=next.originNote??'';
    savedPlan=null;
    if(originNote)el('dsaved').textContent=originNote;
    if(saved){
     restored=saved.entries;
     const local=next.localSource;
     const name=next.fileName;
     delete next.localSource;delete next.fileName;
     const sourceCopy={plan:planKey(next),view:storedView,count:restored.length,at:saved.at,name,integrity:saved.errors?.length?'Recuperación parcial':'Suma verificada'};
     copies[local?'local':'file']=sourceCopy;
     if(local){savedPlan=sourceCopy.plan;confirmed=restored.length;}
     const prior=saved.query.execution?.segundosTotales;
     priorTime=Number.isFinite(prior)&&prior>=0?prior:0;
    }
    launch(null,events,preview);
  }
  function launch(resume,events=null,preview=false){
    const {configs,settings,names}=spec;
    el('dresume').hidden=true;
    el('dfocuswrap').hidden=el('dmore').hidden=true;
    started=events?.start??performance.now();
    const previous=resume?.entries.length??restored?.length??0;
    const timing=events?events.timing:{};
    stage={...timing,estado:'En curso',evaluaciones:0,anteriores:previous,nuevas:0};
    if(resume)render();
    const w=worker=events?{terminate(){}}:new Worker(new URL('./distribution-worker.js',import.meta.url),{type:'module'});
    w.onerror=()=>{if(worker===w){stop();stage.estado='Fallido';if(records)render();el('dresume').hidden=!snapshot;message('No se pudo completar el desglose.');}};
    w.onmessage=({data})=>{
      if(worker!==w)return;
      if(data.step){message('Calculando '+data.step+' de 2 · '+names[data.step-1]);return;}
      if(data.checkpoint){snapshot.entries.push(data.checkpoint);stage.nuevas=snapshot.entries.length-previous;if(!events)checkpoint();return;}
      if(data.central){snapshot={bases:data.bases,anchorYear:data.anchorYear,entries:restored??[]};restored=null;reports=data.tables;records=data.central;if(events)return;render();
       if(preview&&data.anchorYear!=null){stop();stage.estado='Calendario preparado';el('dresume').hidden=false;message('Fechas preparadas · pulsa Reanudar ensayos para aplicar el episodio.');return;}
       message('Cálculo central disponible. Preparando ensayos…');return;}
      if(data.progress){
        const {i,done,total,label,elapsed}=data.progress;
        Object.assign(stage,{evaluaciones:done,máximo:total});
        const factor=({realWageGrowth:'Salario',realReturn:'Retorno',realInterestRate:'Interés real',riskPremiumAt10pp:'Prima'})[label]??label;
        message(names[i]+' · '+factor+' · paso '+(done+1)+' de hasta '+total+' · '+Math.round(elapsed/1000)+' s'+(done?' · quedan aprox. '+Math.round(elapsed*(total-done)/done/1000)+' s':''));
        return;
      }
      stop();
      if(data.extra){
        el('dmore').hidden=settings.axis==='off'||(settings.budget>=90&&data.tables.Malla?.[1]?.[0]>=90);reports=data.tables;showRefinement();
        stage={...timing,estado:data.outside?(data.outside===data.span?'Episodio fuera del horizonte':'Episodio parcial'):'Completo',evaluaciones:data.done,anteriores:data.previous,nuevas:data.computed,disponiblesSinUsar:data.unused,reutilizadas:data.hits,máximo:data.total,añosFuera:data.outside};
        records=records.map((r,i)=>({...r,...data.extra[i]}));render();
        if(autoKey&&el('dauto').checked&&localPending())checkpoint();
        message((data.outside?stage.estado:'Análisis completo')+' · '+data.computed+' simulaciones nuevas · '+data.hits+(data.hits===1?' reutilizada · ':' reutilizadas · ')+(data.elapsed/1000).toFixed(1)+' s · '+names.join(' / '));return;
      }
      if(data.error){stage.estado=records?'Parcial':'Fallido';if(records)render();el('dresume').hidden=!snapshot;message(data.error);return;}
      snapshot={entries:[]};stage.estado='Central completo';reports=data.tables;records=data.records;render();
    };
    if(events){
     if(events.central){
      w.onmessage({data:events.central});
      for(const entry of events.entries)snapshot.entries.push(entry);
     }
     w.onmessage({data:events.final});
    }
    else w.postMessage({configs,options:settings,resume,restored,preview});
  }
  el('ddates').onclick=()=>{if(form.reportValidity())try{start(true);}catch(e){message(e.message);}};
  form.onsubmit=e=>{e.preventDefault();try{start();}catch(e){message(e.message);}};
  view.onsubmit=e=>{e.preventDefault();render();};view.oninput=()=>{clearRisk();refreshView();};view.onchange=()=>{refreshView();render();};
  function collect(o){
    const maps=records.map(r=>partition(r.years.at(-1).rows,o));
    const groups=new Map();
    for(const id of new Set(maps.flatMap(m=>[...m.keys()]))){
      const [y,d]=id.split('|').map(Number);
      groups.set(id,{y,d,stats:maps.map(m=>summarize(m.get(id)??[]))});
    }
    return groups;
  }
  function line(a,b,k){return [metrics[k],a[k],b[k],contrast(a[k],b[k],'diff'),contrast(a[k],b[k],'pct')];}
  function inspect(id){
    const {y,d,stats}=model.get(id),o=options;
    const header=['Indicador','Alternativa','Referencia','Δ','Δ %'];
    detail.replaceChildren(text('h4',title(y,o.width)+' · '+columns(o)[d]),text('p','El rendimiento neto se imputa según el fondo de apertura y media aportación. Las reasignaciones y ajustes explican el cambio de pesos y transferencias. El saldo adicional está incluido en el individual y colectivo. Los pagos fuera de la media no se imputan a pensionistas contributivos.'),table([header,...keys.map(k=>line(...stats,k))]));
    const lines=[['Año','Grupo','Alternativa','Referencia','Δ']];
    for(let i=0;i<records[0].years.length;i++){
      const rows=records.map(r=>r.years[i].rows);
      const parts=rows.map(v=>partition(v,o));
      for(const [name,fn] of [['Celda',k=>k===id],['Generación',k=>k.startsWith(y+'|')],['Tramo',k=>k.endsWith('|'+d)]]){
        const [a,b]=parts.map(m=>summarize([...m].filter(([k])=>fn(k)).flatMap(([,v])=>v))[o.metric]);
        lines.push([2027+i,name,a,b,contrast(a,b,'diff')]);
      }
    }
    detail.append(text('h4','Evolución anual · '+metrics[o.metric]),text('p','Se reclasifica cada año según la vista elegida. La composición puede variar.'),table(lines));
    detail.scrollIntoView({block:'nearest'});
  }
  function summary(){
    return [['Caso','Magnitud',...indicators],...records.flatMap((r,i)=>['pension','own'].map(k=>[i?'Referencia':'Alternativa',
      k==='pension'?'Pensión mensual':'Individual por persona al cierre',...inequality(r.years.at(-1).rows,k)]))];
  }
  function evidence(){
    const sheets=mergeTables(lifeReports(records,options,spec.configs),{PorGeneracion:cohortTotals(records)},lifeSheets(records,options),audits(records),reports,{Ejecucion:[['Análisis',method],...Object.entries(stateNow()),['Casos',spec.names.join(' / ')],['Consulta',options.year+' · '+options.birth+' · D'+options.inspectOrigin+' · semilla '+options.seed+' · réplica '+options.inspectDraw]]});
    if(records[0].fit.length){
      sheets.ContrasteEPA=validation;
      sheets.PerfilEdad=[['Caso','Año','Edad','Cotizantes equiv.','Objetivo relativo','Ajustado','Error pp',...Array.from({length:10},(_,i)=>'D'+(i+1)+' %')]];
      for(const [i,r] of records.entries())for(const row of r.fit)sheets.PerfilEdad.push([i?'Referencia':'Alternativa',...row]);
    }
    if(records[0].grid){
      sheets.Sensibilidad=[['Caso','Δ salario solicitado pp','Δ retorno solicitado pp','Salario %','Retorno %','Pensión €/mes','D1–3 €/mes','D1–3 bajo meta %','Fondos M€','Deuda % PIB']];
      records[0].grid.forEach((v,j)=>{
        const b=records[1].grid[j];
        sheets.Sensibilidad.push(['Alternativa',...v],['Referencia',...b],['Diferencia',...v.map((x,k)=>k<2||x==null||b[k]==null?null:x-b[k])]);
      });
    }
    Object.assign(sheets,profile(records,options));
    sheets.Reservas=[['Caso','Año','Individual activo M€','Colectivo activo M€','Jubilación M€','Total M€','Extra incluido M€','Capital al jubilarse M€','Residuo M€','Activo €/cotizante equivalente','Reserva €/perceptor equivalente','Años de pagos'],...records.flatMap((r,i)=>r.reserves.map(row=>[i?'Referencia':'Alternativa',...row]))];
    sheets.OrigenFondo=[['Caso','Año','Reserva','Ordinario M€','Adicional M€','Total M€'],...records.flatMap((r,i)=>r.savings.flatMap(t=>t.stocksBySource.map(row=>[i?'Referencia':'Alternativa',...row])))];
    sheets.CajaOrigen=[['Caso','Año','Origen','Apertura','Cuotas','Rendimiento','Pagos','Herencias','Pérdidas','Cierre','Residuo','Cierre previo M€','Salto €','Salto %','Tolerancia €'],...records.flatMap((r,i)=>r.savings.flatMap(t=>t.sources.map((row,j)=>[i?'Referencia':'Alternativa',...row,...t.links[j]])))];
    sheets.CajaExtra=[['Caso','Año','Apertura','Cuotas extra','Rendimiento','Pagos','Herencias','Pérdidas','Cierre','Residuo'],...records.flatMap((r,i)=>r.savings.map(t=>[i?'Referencia':'Alternativa',...t.flows]))];
    sheets.Ejecucion.push(['Procedencia',originNote||'Cálculo nuevo']);
    sheets.Ejecucion.push(['Aviso de vigencia',warning()||'Sin cambios pendientes de vista ni de escenario']);
    sheets.Ejecucion.push(['Parámetros editados sin aplicar',el('dedited').hidden?'No':'Sí · se exporta el cálculo anterior']);
    sheets.FondoComun=[['Caso','Año','Apertura','Cuotas al fondo','Extra','Rendimiento','Pagos','Herencias efectivas','Pérdidas','Cierre','Individual final','Colectivo final','Redistribución en activo','Créditos de mortalidad','Residuo de caja','Residuo de saldos'],...records.flatMap((r,i)=>r.poolAudit.map(row=>[i?'Referencia':'Alternativa',...row]))];
    sheets.Ficha.push(['Contexto nacional','Alternativa','Referencia','Δ']);
    ['Deuda al cierre % PIB','Interés por 100 € ingresados','Brecha estructural al cierre M€','Desvío acumulado M€','Individual final M€','Común final M€'].forEach((label,i)=>{
     const [a,b]=records.map(r=>r.national[i]);
     sheets.Ficha.push([label,a,b,a==null||b==null?null:a-b]);
    });
    if(sheets.HitosPerfil)sheets.Ficha.push(...sheets.HitosPerfil);
    if(sheets.AhorroPersonal){
     const rows=sheets.AhorroPersonal.filter(r=>r[1]===options.year);
     sheets.Ficha.push(['Ahorro personal al cierre · €','Alternativa','Referencia','Δ']);
     for(const k of [7,8,9,10]){
      const [a,b]=['Alternativa','Referencia'].map(name=>rows.find(r=>r[0]===name)?.[k]??null);
      sheets.Ficha.push([sheets.AhorroPersonal[0][k],a,b,a==null||b==null?null:a-b]);
     }
    }
    if(sheets.Disponible)sheets.Ficha.push(['Perfil al cierre · réplica '+options.inspectDraw,'Alternativa','Referencia','Δ'],...sheets.Disponible.slice(1));
    return sheets;
  }
  // Print preferences live only for this page session, outside the scenario.
  let printPrefs={};
  function quality(){
    const sheets=evidence();
    if(sheets.Carrera){
      const o=options;
      matrix.append(text('h4','Vida laboral · '+o.birth+' · D'+o.inspectOrigin+' de origen · réplica '+o.inspectDraw+' de '+o.draws),
        text('p','Matriz y sensibilidad de la primera réplica. Los años con base positiva son aproximaciones. En la tabla anual, salario y base en euros de 2026, movimientos y saldos del colectivo en M€, pensión por pensionista. El patrimonio del decil suma capital individual agregado y reserva común. La reserva no es rescatable por el perfil. La media individual divide entre toda la población del decil al cierre, incluidos quienes no tienen capital. La exposición a jubilación se calcula sobre años equivalentes de empleo y jubilación. No identifica el porcentaje de personas distintas que cobran. Los ajustes incluyen reasignaciones y no miden por sí solos solidaridad.'));
      for(const [k,name] of Object.entries({ResumenTrayectorias:'Economía del hogar · resumen por trayectoria y mercado',DetalleTrayectorias:'Movimientos de cada trayectoria por año',CapitalHogar:'Patrimonio teórico y financiado',FinanciacionHogar:'Necesidad, reservas y financiación anual en euros',HitosHogar:'Empleo, pensiones y agotamiento de reservas',Necesidades:'Gastos esenciales y ahorro sin financiar',Autonomia:'¿Cuánto tiempo cubro mis gastos? · financiación elegida',VidaHogar:'Evolución anual del patrimonio, ingresos y gastos',ConciliacionHogar:'De dónde procede el patrimonio',CosteCrisis:'¿Cuánto cuesta la crisis al hogar?',Agotamiento:'Agotamiento de la cuenta por réplica',Hogar:'¿Con cuánto dinero termino? · flujos y saldos',ParesPerfil:'Mismas carreras en ambos sistemas',CrisisPersonal:'Episodio y cuenta personal',Disponible:'Jubilación y dinero disponible',Intervalos:'Liquidez condicionada a la renta declarada',Referencias:'¿Qué parte del salario conserva la pensión?',Jubilacion:'¿Cuándo se extiende la jubilación?',Relevo:'Detalle de la sustitución al inicio y al cierre',Puente:'Hogar y liquidez anual',AhorroPersonal:'Ahorro voluntario · cuenta y liquidez',RiesgoPerfil:'Variación del perfil entre réplicas',Pares:'Diferencia de pensión bruta tras filtro por réplica emparejada',Disperse:'Del motor a la renta personal · por decil y réplica',Convergencia:'Cambios al aumentar la muestra',Patrimonio:'Auditoría del fondo · M€',Carrera:'Seguir una vida laboral',Trayectorias:'Empleo y densidad',Estabilidad:'Dispersión entre semillas',ContrasteAnual:'Contraste anual con agregados aportados',FlujosINE:'INE · continuidad entre trimestres',FuentesLaborales:'Fuentes laborales'})){
        if(!sheets[k])continue;
        const part=document.createElement('details');
        part.append(text('summary',name));
        if(k==='Relevo'||k==='Referencias')part.append(text('p','La misma pensión de cierre se compara con cinco bases salariales, incluidos los años reconstruidos. El primer cobro puede ser privado. Se usan hasta cinco ejercicios trabajados para la media reciente. Al inicio solo se comparan salarios anteriores al cobro. La tasa disponible requiere estimar los impuestos.'));
        if(k==='Jubilacion')part.append(text('p','Primer año observado que alcanza cada umbral. El porcentaje usa jubilación sobre empleo y jubilación equivalentes. Las medias del decil se calculan antes del filtro personal. Los hitos son descriptivos y no activan prestaciones. Una celda vacía indica que el dato falta o el hito no se ha observado.'));
        if(k==='ResumenTrayectorias'){
         part.open=true;
         part.append(text('p','Retiradas y carencias acumuladas durante el seguimiento. Los años iniciales cubiertos terminan con la primera carencia confirmada. La cuenta al salir se mide al inicio del año posterior al último año laboral configurado. Los apartados históricos de autonomía y crisis conservan la financiación elegida.'));
        }
        if(k==='CapitalHogar')part.append(text('p','Se vuelve a calcular la cuenta limitando el ahorro programado al excedente y la liquidez disponibles. Se mantienen los saldos iniciales, la rentabilidad, las pérdidas y las reglas de retirada. El ahorro excluido sigue fuera del patrimonio.'));
        if(k==='VidaHogar')householdCharts(part,sheets.VidaHogar,spec.names);
        if(k==='Autonomia')part.append(text('p','Se separa el primer agotamiento de la cuenta del uso de toda la liquidez y de una falta de dinero. Los años sin datos no acreditan cobertura. El gasto esencial tiene prioridad. El déficit total incluye también el ahorro sin financiar. Solo se confirma la primera carencia si se conocen todos los años previos del periodo.'));
        if(k==='ConciliacionHogar')part.append(text('p','Se suma el cambio de liquidez al reabrir, no el saldo entero. Los rendimientos anteriores al seguimiento se separan. Una diferencia vacía indica datos insuficientes.'));
        if(k==='CosteCrisis')part.append(text('p','Δ es episodio menos central. A es alternativa y R referencia. Las retiradas se expresan también en meses equivalentes de gastos esenciales. Las pensiones y el empleo permanecen centrales. Restar el ajuste de reapertura es una comparación aritmética. No supone una transferencia ni simula el futuro sin reapertura.'));
        if(k==='Agotamiento')part.append(text('p','Primer cierre sin saldo tras haber tenido capital, aunque se vuelva a ahorrar. La cuenta personal y la liquidez del hogar se miden por separado.'));
        if(k==='Hogar')part.append(text('p','Ejercicios seguidos desde 2027 o la primera fila disponible. Un total incompleto queda en blanco. La suma de cuenta y liquidez excluye derechos de pensión y puede depender de financiación sin identificar. Los déficits no se convierten automáticamente en deuda.'));
        if(k==='ParesPerfil')part.append(text('p','A es alternativa y R referencia. Frecuencias sobre pares válidos de la misma réplica. Mayor indica una cifra superior, también en déficit o edad. En años se exige igualdad exacta. La recuperación compara solo pares que la alcanzan.'));
        if(k==='CrisisPersonal')part.append(text('p','Simulación separada sobre el saldo de apertura. La exposición histórica combina el rendimiento personal y el de mercado antes de comisiones. La opción de cartera usa el resultado neto por exposición del sistema y solo requiere datos cuando hay capital expuesto. Se mantienen los salarios y las pensiones centrales.'));
        if(k==='AhorroPersonal')part.append(text('p','Euros por año. La retirada pasa al hogar una sola vez. El patrimonio mostrado excluye los fondos de pensiones y los importes externos. El ahorro programado puede requerir financiación si hay déficit sin cubrir.'));
        if(k==='RiesgoPerfil'||k==='Disperse')part.append(text('p','Percentiles descriptivos de réplicas con dato. El salario final corresponde al último empleo. La recuperación exige un déficit previo y mantenerse hasta el cierre. En Solo perfiles la prestación del colectivo permanece fija por diseño. Las carreras y el filtro pueden variar.'));
        if(k==='Puente')part.append(text('p','Desde 2027 o la primera fila disponible. Solo se incluye empleo dentro de la carrera. Las pensiones son medias condicionadas a percibirlas y pueden coincidir con el salario. Se ahorra el porcentaje indicado del excedente. Una apertura conocida sustituye el saldo y reinicia el mínimo necesario del tramo. Las lagunas interrumpen el saldo, la necesidad conocida acumulada suma solo los ejercicios observados antes de utilizar reservas. No se rescatan fondos de pensiones. Los otros ingresos se muestran por separado.'));
        if(k==='Patrimonio')part.append(text('p','El saldo nacional de fallecidos redistribuido antes de la jubilación ya está en los fondos. No se suma ni se imputa como transferencia del perfil. El residuo comprueba la aritmética después del ajuste.'));
        if(k==='Disponible')part.append(text('p','La pensión aislada excluye el trabajo. El margen efectivo incluye trabajo y ayudas, con tributación personal conjunta si se usa la escala. La espera cuenta años completos. Importes mensuales en euros de 2026. Sin tipo efectivo indicado con la estimación activa, el cero es una hipótesis. No se financian complementos ni se altera la caja pública.'));
        if(k==='FlujosINE')part.append(text('p','Población de 16 años o más. El trimestre y el año tienen distinta exposición. No se calcula un error anual con estos datos.'));
        if(k==='Estabilidad')part.append(text('p','Percentiles de las primeras réplicas disponibles. La dispersión de escenarios no predice probabilidades reales.'));
        if(k==='Disponible')incomeActions(part,sheets[k],o,spec.names,spec.configs,()=>({...stateNow(),aviso:warning()}));
        part.append(table(sheets[k],['Precision','Umbrales','Margenes','Niveles','Perimetro','CrucesVitales'].includes(k)));matrix.append(part);
      }
    }
        for(const [k,name] of Object.entries({
      HitosPerfil:'Carrera y pensión del perfil simulado',Precision:'Precisión y cruces por grupo',Diagnostico:'Cobertura y motivos por nivel',CajaOrigen:'Caja anual por origen · M€',Zonas:'Coincidencias admisibles por grupo',VanObservado:'VAN de los flujos observados',OrigenFondo:'Procedencia de las reservas',CajaExtra:'Movimientos del ahorro adicional · M€',CompararRetorno:'¿Cuándo recupero lo aportado?',ComposicionAnual:'Composición por año',GastoOrigen:'Gasto anual por origen',BrechaDeciles:'Brechas anuales y acumuladas',RetornoPerfil:'Recuperación del perfil sintético',Reservas:'Patrimonio activo y reservas de jubilación',Composicion:'Supervivencia y distribución · tres supuestos',FondoComun:'Auditoría del fondo y mutualización · M€',Malla:'Niveles evaluados y presupuesto de búsqueda',Ficha:'Qué aporta y qué recibe esta generación',Supervivencia:'Ensayo de supervivencia por decil',Ejecucion:'Estado del cálculo',PorPersona:'Balance por persona y cobertura',Componentes:'¿De dónde sale la diferencia? · generación y decil',Reglas:'Reglas de transición por caso',Perimetro:'Conciliación de prestaciones · M€',Trayectoria:'Balance por generación y deciles del nacimiento elegido',MapaVital:'Diferencia mensual durante la percepción · D1–D10',Corte:'Generaciones próximas a la edad elegida',CrucesVitales:'Equilibrios por generación y decil',PorGeneracion:'Prestaciones acumuladas por generación · M€',Acumulados:'Acumulados reales y saldos al cierre',Impactos:'Diferencias anuales frente al central',Recuperacion:'Recuperación y efecto acumulado',Recaidas:'Recaídas y recuperación mantenida',Margenes:'Márgenes de los filtros económicos',Niveles:'Pensiones, deuda y esfuerzo en cada nivel',Umbrales:'Búsqueda de equilibrio',Deuda:'Conciliación de deuda · M€ reales y extrapolación',
      Ensayos:'Comparación nacional al cierre · alternativa menos referencia',
      Efectos:'Sensibilidad por paso · cruces de signo de la diferencia',
      Episodio:'Secuencia de cartera · EE. UU. 70/30, sin cambio de moneda',
      Europa:'BCE septiembre 2026 y Eurostat T2 · nueve países frente a Alemania',
      Financiacion:'Financiación anual · rango europeo de apertura 43,7–140,8 % del PIB',
      Ajustes:'Reasignaciones y ajustes entre grupos · primera réplica'
    })){
      if(!sheets[k])continue;
        const part=document.createElement('details');
      part.append(text('summary',name));
      const note={
        HitosPerfil:'El acceso público sigue el filtro elegido. La jubilación equivalente mide exposición, no personas distintas. Los años con base son ejercicios completos anteriores al cierre. El empleo y la pensión positiva del motor incluyen el cierre y pueden coincidir. Los años previos a 2027 se reconstruyen.',Precision:'Solo los grupos activos guían la búsqueda. Puedes añadir otro grupo al refinar. La anchura mínima indica la separación de dos niveles de signo opuesto, sin garantizar una solución.',PorPersona:'Denominador común para cada grupo: máximo de población observado desde 2027. Los años-persona son totales. No se estiman cotizaciones previas. La reserva común no se suma al patrimonio individual. VAN del periodo observado, sin herencias.',Componentes:'Alternativa menos referencia, primera réplica. Primeros cinco importes en €/mes por jubilado. D0 agrupa la generación. La privada ordinaria incluye los pagos mutualizados sin volver a sumar el fondo común. Los años con desvío son del grupo.',Reglas:'El corte se expresa como edad en 2026. Si no se aplica se conserva la edad manual para la ventana.',Diagnostico:'La cobertura parcial se cuenta incluso si falla el importe. Solo excluye por trayectoria parcial cuando se exige cobertura casi completa. Los pendientes se atribuyen a cada grupo. Una frontera de cobertura separa un nivel comparable de otro sin comparación. Nunca se interpolan prestaciones ausentes. Los motivos pueden solaparse. La ausencia de información impide verificar una condición. Consulta Malla para ver los refinamientos pendientes.',CajaOrigen:'El ordinario se calcula restando el adicional al total de cada movimiento. Es un desglose derivado. Rendimientos con signo, pagos y pérdidas se restan. Salto = apertura menos cierre previo, en euros y en porcentaje del cierre previo (vacío si era cero).',Zonas:'Solo puntos evaluados consecutivos dentro de tolerancia y filtros. Los extremos no garantizan la validez del interior ni descartan otras soluciones. Consulta la malla pendiente.',VanObservado:'Flujos desde 2027, sin patrimonio ni derechos futuros. Antes del cobro en ambos sistemas se informa del VAN sin buscar equilibrio. La cobertura casi completa se exige solo si está seleccionada.',OrigenFondo:'El extra está incluido en el total. La conversión al jubilarse es interna.',CajaExtra:'Apertura más cuotas y rentabilidad menos pagos, herencias y pérdidas. La redistribución interna no crea patrimonio.',CompararRetorno:'Grupo por persona sobre población máxima, con otros pagos privados. Perfil anual por trabajador y perceptor, sin esos pagos. Desde 2027, sin reconstrucción previa ni prorrateo de años parciales. El solapamiento puede incluir personas distintas.',ComposicionAnual:'Cada año por separado. El presupuesto por componente conserva cada partida. El global ajusta todas las prestaciones por el mismo factor anual. El ensayo no altera la financiación.',GastoOrigen:'Una diferencia positiva requiere financiación adicional. Una negativa reduce el gasto. El cambio global por origen exigiría financiación o liberaría recursos. No se transfieren fondos en el motor. Millones de euros de 2026.',BrechaDeciles:'Cuotas ordinarias y ahorro extra. Brecha de medias mensuales y diferencia de pagos totales. Gini entre medias frente al original del mismo periodo.',RetornoPerfil:'Ejemplo anual de la réplica elegida desde 2027. Combina cuota media por trabajador del perfil y 12 mensualidades por pensionista cuando hay percepción. Aplica la edad de acceso pública. No reconstruye la historia de una persona ni prorratea años parciales.',Reservas:'Saldos de cierre. El extra está incluido. El capital al jubilarse pasa de activos a jubilados sin crear recursos. Años de pagos = reserva de jubilados / pagos privados del año. Es una relación estática. Sin recuento conocido se omite la media.',Composicion:'Ensayo independiente de composición para '+options.birth+'. Gini de medias por decil ponderadas por años-persona jubilados. Los efectos de gasto se suman al original. No son datos observados ni una simulación longitudinal de fallecimientos.',FondoComun:'Los saldos incluyen la reserva de rentas en jubilación. La redistribución y los créditos de mortalidad son flujos internos, no nuevos ingresos. No se identifica una transferencia neta entre deciles.',Malla:'Abrir y reanudar reproducen el plan guardado. Calcular empieza desde la malla inicial. Refinar añade hasta dos rondas y conserva los niveles compatibles ya calculados. Un nivel previo puede necesitar completar uno de los dos casos. Los pasos indican la separación entre niveles evaluados. Una separación amplia puede ocultar zonas. Los sondeos exploran extremos e interiores con el presupuesto compartido.',Ficha:'El colectivo se refiere al decil elegido. La generación completa incluye los diez deciles. El perfil representa una trayectoria simulada. Las diferencias se calculan antes de redondear. Otros cobros privados cuentan para recuperar lo aportado, pero no adelantan la primera pensión positiva. La recuperación corresponde a los flujos colectivos del decil y requiere déficit previo. No indica la edad individual de equilibrio. Primera réplica salvo el perfil al cierre. Importes por persona sobre población máxima observada. Solo flujos desde 2027, sin reconstruir derechos anteriores ni pagos futuros. La TIR parcial no mide rentabilidad vital. La reserva común queda aparte. Añadir capital individual sin valorar derechos públicos futuros crea una comparación asimétrica.',Supervivencia:'Ensayo independiente de '+options.survival+' % en '+options.birth+'. '+(options.survivalMode==='fixed'?'Se mantiene la prestación de cada decil y año. La diferencia de gasto queda sin financiar en este ensayo.':options.survivalMode==='global'?'Se conserva el gasto anual total. El cambio entre partidas es hipotético.':'Se mantiene el presupuesto anual de cada componente y se ajustan las prestaciones individuales.')+' No modifica los fondos, el buscador ni el resto de informes.',Ejecucion:'La consulta JSON recalcula. Guardar o descargar progreso conserva las evaluaciones terminadas para otro día.',Perimetro:'Total nacional menos jubilación atribuida, pagos privados y otras públicas. El residuo se calcula antes del redondeo.',Trayectoria:'Desde 2027, primera réplica. Flujos colectivos en M€ reales. El VAN usa el descuento elegido. TIR solo con trayectoria casi completa y un cambio de signo. Saldo sin herencias, patrimonio final ni créditos nocionales. El porcentaje vivo se refiere al máximo observado.',MapaVital:'Alternativa menos referencia por decil de origen, ponderada por años-persona de jubilación. Una celda vacía indica falta de percepción comparable.',Corte:'Cinco generaciones a cada lado. El salto mide el cambio de la diferencia al pasar al nacimiento siguiente. No atribuye causalidad a la regla de edad.',CrucesVitales:'La búsqueda refina el grupo elegido y opcionalmente los diez deciles de ese nacimiento. El presupuesto es compartido. Las demás filas comparten los niveles calculados. Un intervalo no prueba igualdad. La tolerancia se expresa en unidades del indicador generacional.',PorGeneracion:'Jubilación desde 2027, primera réplica. A es alternativa y R referencia. La privada incluye el ahorro adicional. Otros pagos privados quedan fuera de la media. Importes colectivos reales sin descuento.',Acumulados:'Flujos sumados desde 2027, sin descuento. Deuda y fondo son saldos finales.',Impactos:'Cada fila resta el central del mismo sistema. Interacción es el efecto conjunto menos los tres aislados. El fondo por cotizante usa empleo equivalente.',Recuperacion:'Primera recuperación tras una caída. El saldo previo incluye aportaciones. Alcanzar el central es una prueba diferente.',Recaidas:'Mantenida solo hasta el último año simulado. El índice parte de 100 y encadena resultados sobre exposición sin añadir cuotas. Sin serie completa queda vacío.',Margenes:'Un exceso positivo por encima del redondeo incumple el filtro. En pensión se mide lo que falta. Las cuotas ordinarias incluyen el MEI y se comparan por separado del ahorro extra. La tolerancia del indicador es independiente.',Niveles:'Flujos desde 2027 sin descuento y saldos al cierre en M€ reales salvo unidad indicada. Los filtros se aplican a la alternativa en cada punto. No se interpolan resultados.',Umbrales:'Niveles comunes más refinamientos en intervalos con cambio de signo. La tolerancia se expresa en unidades del indicador.',Deuda:'Desde la apertura de 2027 en euros reales. La transición ya está separada de la brecha. Se contabilizan el movimiento neto de caja y las quitas. La refinanciación no añade deuda neta. El cierre base es comparativo. Los intereses fuera de muestra son todos los pagados en esos años.',
        Europa:'Regresión descriptiva en puntos básicos por punto de deuda. Las pendientes omiten un país cada vez. Fuera de muestra se extrapola.',
        Financiacion:'La referencia ya está en el tipo base. El tope afecta al recargo por deuda. Los intereses pagados incluyen emisiones anteriores.',
        Efectos:'Pasos acumulados de 0,5 puntos de salario, 1 de retorno, 0,5 de interés real y 5 pb de prima por diez puntos. Orden inverso al bajar. Se excluyen del promedio los pasos nulos o distintos entre casos. Los cruces son intervalos entre extremos, sin interpolar. Dos recorridos exploratorios, sin probabilidades.',
        Ajustes:'El bruto suma valores absolutos y puede contar ambas caras de un movimiento. Incluye ajustes de imputación. No mide solidaridad.',
        Ensayos:'Los cambios se aplican a ambos casos. Los niveles efectivos son porcentajes salvo la pendiente europea. El recorrido descendente vuelve a partir del central.',
        Episodio:'El episodio solo se aplica dentro del horizonte. La desviación incluye la compensación del choque programado.'
      };
      if(k==='Ficha'){
       const print=text('button','Imprimir ficha generacional');print.type='button';
       const toggles={};
       for(const [id,title,available] of [
        ['base','Ficha generacional',true],['stock','Incluir reservas y ahorro adicional',true],
        ['profile','Recuperación, salarios, jubilación, hogar, episodio y riesgo del perfil',sheets.CompararRetorno],
        ['summary','Composición y supervivencia',sheets.Composicion],
        ['years','Evolución anual y brechas',sheets.ComposicionAnual],
        ['sources','Gasto anual por origen',sheets.GastoOrigen],
        ['search','Equilibrios y límites',sheets.Malla],['method','Supuestos y metodología',true]
       ]){
        if(!available)continue;
        const input=toggles[id]=document.createElement('input');input.type='checkbox';input.checked=printPrefs[id]??(id==='base');
        const label=document.createElement('label');label.append(input,' '+title+' ');part.append(label);
       }
       function yearInput(label,value){
        const node=document.createElement('input');
        Object.assign(node,{type:'number',min:2027,max:options.year,value,required:true});
        const wrap=text('label',label+' ');wrap.append(node);part.append(wrap);return node;
       }
       const from=yearInput('Anexos desde',2027),until=yearInput('Anexos hasta',options.year);
       const separate=document.createElement('input');separate.type='checkbox';
       from.value=Math.min(options.year,printPrefs.from??2027);
       until.value=Math.min(options.year,printPrefs.until??options.year);
       separate.checked=printPrefs.separate??false;
       const defaultsButton=text('button','Restablecer impresión');defaultsButton.type='button';
       defaultsButton.onclick=()=>{
        printPrefs={};from.value=2027;until.value=options.year;separate.checked=false;
        for(const [id,input] of Object.entries(toggles))input.checked=id==='base';
        estimate();
       };
       part.append(defaultsButton);
       const choice=text('label','');choice.append(separate,' Separar casos en los anexos anuales');part.append(choice);
       const volume=text('p','');volume.setAttribute('role','status');part.append(volume);
       const on=id=>toggles[id]?.checked;
       const landscape=()=>Object.keys(toggles).some(id=>id!=='base'&&on(id));
       const css='h2,h2+p,thead{break-after:avoid}tr,thead,section.short{break-inside:avoid}thead{display:table-header-group}td,th{overflow-wrap:anywhere;font-size:8pt;vertical-align:top;padding:4px;border-bottom:1px solid #ccc;font-variant-numeric:tabular-nums}table{width:100%;border-collapse:collapse;table-layout:fixed}h1{font-size:14pt}h2{font-size:12pt}p{overflow-wrap:anywhere}section.newCase{break-before:page}';
       function annexes(){
        const result=[];
        for(const [key,title,enabled] of [['ComposicionAnual','Composición anual',on('years')],['BrechaDeciles','Brechas por año',on('years')],['GastoOrigen','Gasto por origen',on('sources')]]){
         if(!enabled)continue;
         const [head,...all]=sheets[key],rows=all.filter(r=>Number.isFinite(r[1])&&r[1]>=from.valueAsNumber&&r[1]<=until.valueAsNumber);
         const cases=separate.checked?[...new Set(rows.map(r=>r[0]))]:[null];
         for(const name of cases){
          const selected=name==null?rows:rows.filter(r=>r[0]===name);
          if(selected.length)result.push({key,title:title+(name?' · '+name:''),rows:[head,...selected],newCase:name!=null&&result.length>0});
         }
        }
        return result;
       }
       function estimate(){
        const annual=on('sources')||on('years');
        from.disabled=until.disabled=separate.disabled=!annual;
        const valid=!annual||from.checkValidity()&&until.checkValidity()&&from.valueAsNumber<=until.valueAsNumber;
        const tables=valid?annexes():[];
        print.disabled=!valid||annual&&!tables.length;
        if(!valid){volume.textContent='Revisa el intervalo de los anexos (2027–'+options.year+').';return;}
        if(annual&&!tables.length){volume.textContent='No hay filas para los ejercicios seleccionados.';return;}
        const orientation=landscape()?'horizontal':'vertical';
        const summary=Object.keys(toggles).filter(id=>on(id)&&!['years','sources'].includes(id)).length;
        const prefix='A4 '+orientation+' · '+summary+' secciones adicionales al margen de los anexos. ';
        const riskRows=riskResult?2*selectedRisk().length+5*(riskImpact.length-1):0;
        const extra=(sheets.ResumenTrayectorias?.length??1)-1;
        const profilePages=on('profile')?10+Number(!!sheets.CosteCrisis)+Math.ceil((3*extra+riskRows)/(landscape()?22:32)):0;
        const summaryPages=profilePages+Number(on('base'))*3;
        const estimateText=summaryPages?'Estimación de ficha y/o perfil · unas '+summaryPages+' páginas, sin otros resúmenes. ':'';
        if(!annual){volume.textContent=prefix+estimateText;return;}
        // Measure the selected rows at the printable width using the same styles as the popup.
        const host=document.createElement('div');
        host.style.cssText='position:fixed;visibility:hidden;left:-200vw;top:0;width:273mm;font:10pt Arial';
        const root=host.attachShadow({mode:'closed'});root.append(text('style',css));document.body.append(host);
        let count=0,pages=0;
        try{
         for(const {rows} of tables){
          const t=table(rows).firstChild;root.append(t);
          count+=rows.length-1;
          const available=178*96/25.4-t.tHead.offsetHeight-20;
          pages+=Math.ceil((t.tBodies[0].offsetHeight+80)/Math.max(1,available));
          t.remove();
         }
        }finally{host.remove();}
        volume.textContent=prefix+estimateText+'Anexos anuales · '+count+' filas. Aproximadamente '+pages+' páginas de anexos. Comprueba los saltos y la escala en la vista previa.';
       }
       function remember(){
        for(const [id,input] of Object.entries(toggles))printPrefs[id]=input.checked;
        printPrefs.separate=separate.checked;
        if(from.checkValidity()&&until.checkValidity()&&from.valueAsNumber<=until.valueAsNumber){
         printPrefs.from=from.valueAsNumber;printPrefs.until=until.valueAsNumber;
        }
        estimate();
       }
       for(const input of [...Object.values(toggles),from,until,separate])input.onchange=remember;
       from.oninput=until.oninput=remember;updateEstimate=estimate;estimate();
       print.onclick=()=>{
        if(!Object.values(toggles).some(v=>v.checked))return message('Selecciona al menos una sección.');
        const w=window.open('','_blank');if(!w)return message('Permite la ventana de impresión.');
        const d=w.document;d.title='Pensiones Lab · '+method;
        const heading=method+' · '+options.birth+' D'+options.inspectOrigin+' · réplica '+options.inspectDraw+' · '+options.year;
        const cases=JSON.stringify(spec.names.map(n=>n.replace(/[\x00-\x1f<>]/g,' ').slice(0,32)).join(' / '));
        d.head.append(text('style','@page{size:A4 '+(landscape()?'landscape':'portrait')+';margin:16mm 12mm;@top-left{font:8pt Arial;content:"'+heading+'"}@top-right{font:8pt Arial;content:'+cases+'}@bottom-center{content:counter(page) " / " counter(pages)}}body{font:10pt Arial;color:black}'+css+' .profilePage{break-before:page}td,th{line-height:1.18}tr{break-inside:avoid}th{background:#edf4f2}td{font-variant-numeric:tabular-nums}'));
        d.body.append(text('h1',d.title+' · '+options.birth+' D'+options.inspectOrigin),text('p',spec.names.join(' / ')+' · 2027–'+options.year+' · descuento '+options.discount+' %'));
        if(warning())d.body.append(text('p',warning()));
        function section(key,title,rows=sheets[key],annual=false,newCase=false){
         if(!rows)return;
         if(key==='CajaOrigen'){
          const format=v=>typeof v!=='number'?v:v!==0&&(Math.abs(v)<.01||Math.abs(v)>=1e8)
           ?v.toExponential(3).replace('.',','):fmt(v);
          const split=indices=>rows.map((r,j)=>indices.map(i=>i===10
           ?j?format(r[i]*1e6):'Residuo €':j?format(r[i]):r[i]));
          section('Movimientos',title,split([0,1,2,3,4,5,6,7,8,9]));
          section('Enlace','Continuidad de caja · apertura y cierre previo en M€',split([0,1,2,11,3,12,13,10,14]));
          return;
         }
         const block=d.createElement('section');
         if(rows.length<=11||key==='Jubilacion')block.className='short';
         if(['RetornoPerfil','Jubilacion','RiesgoPerfil','Hogar','ParesPerfil','ConciliacionHogar','CosteCrisis'].includes(key))block.classList.add('profilePage');
         const precise=['CrucesVitales','Zonas','VanObservado','Malla','Margenes','Precision'].includes(key);
         block.append(text('h2',title));
         if(key==='Movimientos')block.append(text('p',note.CajaOrigen));
         if(note[key])block.append(text('p',note[key]));
         const grid=table(rows,precise).firstChild;
         if(key==='RiesgoPerfil'||key==='ParesPerfil')grid.style.tableLayout='auto';
         if(key==='Movimientos'||key==='Enlace'){
          grid.style.tableLayout='auto';grid.style.whiteSpace='nowrap';
         }
         if(annual){
          const label=grid.tHead.insertRow(0),cell=d.createElement('th');
          cell.colSpan=rows[0].length;
          cell.textContent=title+' · '+from.value+'–'+until.value;
          label.append(cell);
          if(newCase)block.classList.add('newCase');
         }
         block.append(grid);
         d.body.append(block);
        }
        if(on('base')){
         // Repeat the actual scope on each page, even when the profile spans two pages.
         const blocks=[];
         for(const row of sheets.Ficha){
          if(!blocks.length||row[1]==='Alternativa'&&row[2]==='Referencia')blocks.push([]);
          blocks.at(-1).push(row);
         }
         blocks.forEach((rows,i)=>section(i?'DetalleFicha':'Ficha',i?rows[0][0]:'Ficha generacional',rows));
        }
        if(on('stock'))for(const [key,title] of [['Reservas','Reservas'],['OrigenFondo','Origen del patrimonio'],['CajaExtra','Ahorro adicional · M€'],['CajaOrigen','Caja por origen · M€']])
         section(key,title+' · '+options.year,sheets[key].filter((v,j)=>!j||v[1]===options.year));
        if(on('profile')){
         const rows=sheets.CompararRetorno;
         section('CompararRetorno','¿Cuándo recupero lo aportado?',rows[0].map((name,i)=>[name,...rows.slice(1).map(r=>r[i])]));
         section('RetornoPerfil','Perfil simulado');
         if(sheets.Referencias)section('Referencias','Salarios de referencia y sustitución al cierre',sheets.Referencias);
         if(sheets.Jubilacion)section('Jubilacion','Primer año observado por exposición equivalente · sin modificar prestaciones',sheets.Jubilacion);
         if(sheets.Hogar)section('Hogar','Flujos del hogar y saldos finales · financiación pendiente separada',sheets.Hogar);
         if(sheets.ConciliacionHogar)section('ConciliacionHogar','De dónde procede el patrimonio · euros',sheets.ConciliacionHogar);
         if(sheets.ResumenTrayectorias){
          const pick=cols=>sheets.ResumenTrayectorias.map(row=>cols.map(j=>row[j]));
          section('Rentas','Economía del hogar · pensiones y renta al cierre',pick([0,1,2,3,4,5,6,7,8]));
          section('CoberturaHogar','Autonomía · desde el primer año seguido',pick([0,1,2,9,10,11,12,13,14,15]));
          section('ReservasHogar','Cuenta al salir, pérdidas y cobertura temporal',pick([0,1,2,16,17,18,19]));
         }
         if(sheets.Autonomia)section('Autonomia','Reservas y gastos esenciales · financiación elegida',sheets.Autonomia);
         if(sheets.CapitalHogar)section('CapitalHogar','Patrimonio teórico y financiado · euros · el saldo inicial se considera financiado',sheets.CapitalHogar);
         if(sheets.FinanciacionHogar){
          const cols=[0,1,7,8,9,16,17];
          section('FinanciacionHogar','Necesidad y reservas acumuladas al cierre · euros',sheets.FinanciacionHogar.filter((r,i)=>!i||r[1]===options.year).map(r=>cols.map(j=>r[j])));
         }
         if(sheets.HitosHogar)section('HitosHogar','Hitos observados y cobertura',sheets.HitosHogar);
         if(sheets.Necesidades)section('Necesidades','Necesidades sin financiar',sheets.Necesidades);
         if(sheets.VidaHogar){
          const charts=d.createElement('section');charts.className='profilePage';
          householdCharts(charts,sheets.VidaHogar,spec.names);
          for(const svg of charts.querySelectorAll('svg'))svg.style.maxHeight='60mm';
          d.body.append(charts);
         }
         if(riskResult){
          const subset=(data,cols)=>data.map(r=>[r.at(-1),...cols.map(k=>r[k])]);
          const selected=[riskResult[0],...selectedRisk()];
          section('Matriz',riskTitle()+' · Δ alternativa menos referencia',subset(selected,[0,1,2,4,5,6,7,8,20,21,9]));
          section('Dispersion','Dispersión de la magnitud elegida · P10 y P90 desde diez valores',subset(selected,[0,1,2,12,13,14,15,16,17,18,19]));
          section('Impacto','Pensión neta y patrimonio · A menos R · pares con dato',subset(riskImpact,[0,1,2,3,4,5,6,7,8]));
          section('Carencias','Carencias y agotamiento · A alternativa y R referencia',subset(riskImpact,[0,1,9,10,11,12,13,14,15,19]));
          section('Importes','Diferencia de pensión por sentido · recuentos y medianas',subset(riskImpact,[0,1,22,23,24,25,26,33]));
          section('Recuentos','Perfiles · carencia y agotamiento',subset(riskImpact,[0,1,27,28,29,30,31,32,20,21]));
          section('Cobertura','Gasto esencial conocido · solo años comunes · pares por cobertura',subset(riskImpact,[0,1,2,16,17,18]));
         }
         if(sheets.ParesPerfil)section('ParesPerfil','Mismas réplicas · mayor importe o edad entre pares con dato',sheets.ParesPerfil);
         if(sheets.CrisisPersonal)section('CrisisPersonal','Exposición de la cuenta · empleo y pensiones centrales',sheets.CrisisPersonal);
         if(sheets.CosteCrisis)section('CosteCrisis','Coste de la crisis · episodio menos central · A alternativa y R referencia',sheets.CosteCrisis);
         if(sheets.Agotamiento)section('Agotamiento','Cuenta personal · primer agotamiento por réplica',sheets.Agotamiento);
         if(sheets.RiesgoPerfil)section('RiesgoPerfil','Variación entre réplicas · percentiles entre casos con dato',sheets.RiesgoPerfil);
        }
        if(on('summary')){
         section('Composicion','Composición');
         section('Supervivencia','Supervivencia');
         section('BrechaDeciles','Brechas acumuladas',sheets.BrechaDeciles.filter((v,j)=>!j||v[1]==='Acumulado'));
        }
        for(const item of annexes())section(item.key,item.title,item.rows,true,item.newCase);
        if(on('search')){
         const subset=(key,indices)=>sheets[key].map(row=>indices.map(i=>row[i]));
         section('Malla','Niveles evaluados · '+options.axis+' · '+options.target,subset('Malla',[0,1,4,6,7,8,9]));
         section('Pendientes','Intervalos pendientes',subset('Malla',[2,3,5]));
         section('Zonas','Niveles admisibles');
         section('Diagnostico','Cobertura y coincidencias',subset('Diagnostico',[0,1,2,3,4,5,6,7,13]));
         section('Motivos','Incumplimientos por filtro',subset('Diagnostico',[0,8,9,10,11,12]));
         section('Fronteras','Cobertura pendiente por grupo',subset('Diagnostico',[0,14,15,16,17]));
         section('Margenes','Márgenes de los filtros económicos');
         section('Precision','Precisión y cruces por grupo',sheets.Precision?.filter((row,i)=>!i||row[1]==='Refinamiento activo'||row[3]>0||row[6]?.includes('cobertura')));
         section('VanObservado','Valor actual neto del periodo analizado');
         if(sheets.CrucesVitales)section('CrucesVitales','Cruces por decil',sheets.CrucesVitales.filter((row,i)=>!i||String(row[0]).split('/')[0]===String(options.birth)).map(row=>[row[0],row[3],row[4],row[11],row[13],row.at(-1)]));
        }
        if(on('method')){
         const methodBlock=d.createElement('section');methodBlock.className='short';
         methodBlock.append(text('h2','Supuestos y metodología'),text('p','Tolerancia '+options.tolerance+' · presupuesto '+options.budget+' · sensibilidad '+options.survival+' % · semilla '+options.seed+' · réplica '+options.inspectDraw),text('p',note.Ficha));
         d.body.append(methodBlock);section('Ejecucion','Estado del ensayo');methodBlock.append(d.body.lastElementChild);
        }
        try{w.print();}catch{message('No se pudo imprimir. Usa la ventana de la ficha.');}
       };part.append(print);
      }
      part.append(text('p',note[k]),table(sheets[k],['Precision','Umbrales','Margenes','Niveles','Perimetro','CrucesVitales'].includes(k)));matrix.append(part);
    }
    if(sheets.ContrasteEPA){
      const section=text('details','');
      section.append(text('summary','Calidad del ajuste y contraste temporal · EPA 2024–2025'),
        text('p','Se aplica el perfil relativo de 2024 a la media nacional conocida de 2025. El error mide su estabilidad entre años. La proyección EPA utiliza el perfil actualizado de 2025. Salario mensual bruto del empleo principal, en euros de cada año.'),
        table(sheets.ContrasteEPA),text('p','Composición reconstruida antes de cambios de jornada y movilidad. D1–D10 son tramos nacionales en esta tabla. El objetivo EPA se normaliza al empleo simulado (media 100). En modo uniforme se muestra la distancia al perfil EPA. Las trayectorias y las pensiones por tramo quedan sin contraste longitudinal.'),
        table(sheets.PerfilEdad.filter((v,i)=>!i||v[1]===spec.settings.year)));
      const a=text('a','INE · Salario del empleo principal, EPA 2025');a.href=source;a.target='_blank';a.rel='noopener';section.append(a);
      matrix.append(section);
    }
    if(sheets.Sensibilidad)matrix.append(text('h4','Sensibilidad conjunta · escenarios sin probabilidades'),
      text('p','Las dos tasas se muestran tras aplicar límites. D1–3 agrupa los tres primeros deciles de origen con empleo en la ventana. Las diferencias se calculan frente a la referencia en cada combinación.'),table(sheets.Sensibilidad));
  }
  function render(){
    clearRisk();
    el('dexport').textContent='';
    if(!records)return;
    const o={...spec.settings,...values(view)};o.width=+o.width;

    enable(false);matrix.replaceChildren();detail.replaceChildren();
    o.inspectOrigin=+o.inspectOrigin;
    try{checkView(o);}catch(error){refreshView();return message(error.message);}
    if(!view.checkValidity())return message('Revisa los campos incompletos de la consulta.');
    options=o;model=collect(o);
    const get=cell=>cell?contrast(cell.stats[0][o.metric],cell.stats[1][o.metric],o.mode):null;
    const scale=Math.max(.0000001,...[...model.values()].map(v=>Math.abs(get(v)??0)));
    const columnsNow=columns(o),lines=[['Nacimiento',...columnsNow]];
    for(const y of [...new Set([...model.values()].map(c=>c.y))].sort((a,b)=>a-b)){
      lines.push([title(y,o.width),...columnsNow.map((name,d)=>{
        const id=y+'|'+d,c=model.get(id),v=get(c);
        if(!c)return '—';
        const btn=text('button',fmt(v));btn.type='button';btn.title=title(y,o.width)+' · '+name+' · abrir desglose';
        btn.style.cssText='width:100%;color:#142c39;background:'+(v==null?'#eee':'rgba('+(v<0?'220,127,33':'52,157,191')+','+(.06+.52*Math.abs(v)/scale)+')');
        btn.onclick=()=>inspect(id);return btn;
      })]);
    }
    message('Estimación · '+o.year+' · '+spec.names.join(' frente a ')+' · '+labels[o.path]);
    matrix.append(text('p',spec.configs.map((c,i)=>(i?'Referencia':'Alternativa')+' · '+alternativeLabel(c)+' · ahorro adicional '+fmt(100*c.fundedExtraContribution)+' %').join(' | ')),
      text('h4',metrics[o.metric]+(o.mode==='pct'?' · diferencia porcentual':'')),
      text('p','Azul para valores positivos, naranja para negativos. Intensidad proporcional al valor absoluto. Pulsa una celda para ver todos los importes y su evolución.'),table(lines),
      text('h4','Distribución estimada entre perfiles · '+o.year),table(summary()),
      text('p','Gini y percentiles aproximados mediante medias de perfiles. Media nula indica el peso de grupos con media cero. El patrimonio individual excluye las reservas colectivas. La matriz muestra importes brutos. La estimación fiscal opcional se consulta en el detalle de la carrera.'));
    if(o.scope35==='profile')matrix.prepend(text('p','Solo perfiles · La matriz y las prestaciones mantienen el colectivo estable. El empleo y el salario son hipotéticos. Cuotas del perfil proporcionales a la base, sin imputación cuando falta referencia.'));
    if(o.episode!=='off'&&snapshot?.anchorYear!=null){
     const {timeline}=sequence(spec.configs[1],{...o,anchorYear:snapshot.anchorYear});
     matrix.prepend(text('p','Episodio común · referencia D'+o.origin+' · réplica 1 · ancla '+snapshot.anchorYear+' · '+timeline.map(([y,source,,state])=>source+' → '+y+(state==='Fuera del periodo'?' (fuera)':'')).join(' · ')));
    }
    quality();enable(true);showCopies();
  }
  function book(){
    const o=options,cols=columns(o);
    const result={FuentesSupuestos:[['Base','Estimación por perfiles · '+method],['Distribución','Centiles de contribution-bases-v5 y cohortes desde 2027. Sin fichero conjunto.'],
      ['Perfil EPA',source],['Contraste','Perfil 2024 por media 2025. Composición nacional reconstruida antes de movilidad. Deciles de la matriz dentro de cada generación.'],['Alcance','Brutos en euros de 2026. Matriz bruta. Disponible aplica hipótesis personales sin modificar las cuentas del motor. Reservas colectivas separadas.'],
      ...Object.entries(o).map(([k,v])=>[k,String(v)]),...spec.configs.map((v,i)=>[spec.names[i],JSON.stringify(v)])],
      Distribución:summary(),Diferencias:[['Nacimiento','Tramo','Indicador','Alternativa','Referencia','Δ','Δ %']],
      ConciliaciónGrupos:[['Caso','Año','Indicador','Nacional o suma de cohortes','Asignado','Residuo']],
      Movilidad:[['Caso','Nacimiento','Origen','Último decil','Rango medio','Salario último','Años con desvío']]};
    const blocks={GeneracionesSalarios:'people workers retired salary base',CotizacionesGrupo:'dues route publicFlow credits saving cumRoute',
      PensionesGrupo:'pension public legacy payg ndc private extraRent initial',PatrimonioGrupo:'award opening gain loss other own pool extraStock inherit unclaimed',
      DerechosGrupo:'rights notional balance cum pv',SuficienciaGrupo:'missing below exposure'};
    for(const [sheet,k] of Object.entries(blocks))result[sheet]=[['Caso','Nacimiento','Tramo',...k.split(' ').map(x=>metrics[x])]];
    for(const {y,d,stats} of model.values()){
      const id=[title(y,o.width),cols[d]];
      for(const k of keys)result.Diferencias.push([...id,...line(...stats,k)]);
      stats.forEach((s,i)=>{for(const [sheet,k] of Object.entries(blocks))result[sheet].push([i?'Referencia':'Alternativa',...id,...k.split(' ').map(x=>s[x]??null)]);});
    }
    records.forEach((r,i)=>{
      const name=i?'Referencia':'Alternativa';
      for(const row of r.audit)result.ConciliaciónGrupos.push([name,...row]);
      for(const v of r.years.at(-1).rows)result.Movilidad.push([name,v.birth,v.origin,v.last||null,v.avg||null,v.last?v.earn:null,v.exposure]);
    });
    if(riskResult){
     result.RiesgoGeneraciones=riskResult;
     result.ImpactoHogares=riskImpact;
     result.ParesHogares=riskDetails;
    }
    return experimentBook(mergeTables(evidence(),result));
  }
  const exportName=kind=>[kind,...spec.configs.map(c=>c.system),options.birth,'D'+options.inspectOrigin,options.year].join('-');
  let lastDelivery=0;
  function clearDelivery(){lastDelivery++;el('dexport').textContent='';}
  const context=q=>[q.names.join(' / '),q.settings.birth,'D'+q.view.inspectOrigin,q.settings.year,'réplica '+q.view.inspectDraw,q.method].join(' · ');
  async function deliver(type,kind,ext,mimeType,make){
    const captured=options,ticket=++lastDelivery,label=[type,context(query()),new Date().toLocaleTimeString('es-ES')].join(' · ');
    const update=msg=>{if(ticket===lastDelivery)el('dexport').textContent=(captured===options?'':'Vista anterior · ')+label+' · '+msg;};
    update('Preparando destino…');
    const current=snapshot,plan=planKey(spec),display=JSON.stringify(values(view));
    const count=kind==='progreso'?snapshot.entries.length:0;
    const saved=(name,verified)=>{
      if(kind==='distribucion'&&ext!=='.json'||ticket!==lastDelivery||current!==snapshot||plan!==planKey(spec)||display!==JSON.stringify(values(view)))return;
      copies[kind==='progreso'?'file':'query']={plan,view:display,count,name,at:new Date().toISOString(),integrity:verified?'Contenido releído y verificado':'Escritura confirmada · sin releer'};
      refreshView();
      el('dsaved').textContent='Archivo externo guardado · '+type+' · '+count+' evaluaciones incluidas'+(pending()?' · Quedan evaluaciones sin guardar':'');
    };
    const result=await download(exportName(kind),ext,mimeType,()=>make(update),false,saved);
    update(result);
  }
  el('dbook').onclick=()=>{
    const current=spec,currentOptions=options,currentRecords=records,exportRisk=riskResult,currentCount=snapshot?.entries.length;
    return deliver('Excel','distribucion','.xlsx',mime,async update=>{
     update('Generando Excel…');
     await new Promise(resolve=>setTimeout(resolve,35));
     if(current!==spec||currentOptions!==options||currentRecords!==records||riskResult!==exportRisk||currentCount!==snapshot?.entries.length)throw Error('Cambió el cálculo. Vuelve a exportar.');
     const result=book();update('Entregando el libro…');return result;
    });
  };
  el('dsave').onclick=()=>{
    const json=JSON.stringify(query());
    return deliver('Consulta','distribucion','.json','application/json',()=>json);
  };
  el('dopen').onchange=async e=>{
    const readStart=performance.now();
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{
      if(f.size>64000000)throw Error('Archivo demasiado grande.');
      await restore(JSON.parse(await f.text()),readStart,'Archivo importado · '+f.name,false,f.name);
    }catch(error){message(error.message);}
  };
  // Stage a complete import in a separate worker. Never clear a good result on failure.
  let checking=null;
  function verifyImport(next,saved,readMS){
    const computing=performance.now();
    const events={start:computing-readMS,entries:[],timing:{segundosLecturaValidación:readMS/1000,descartadas:saved?.errors?.length??0}};
    let centralEnd;
    const w=new Worker(new URL('./distribution-worker.js',import.meta.url),{type:'module'});
    return new Promise((resolve,reject)=>{
      function finish(error){
        w.terminate();checking=null;
        if(error)reject(new Error(error));else resolve(events);
      }
      checking=()=>finish('Importación cancelada. Se mantiene la consulta anterior.');
      w.onerror=()=>finish('Falló la importación. Se mantiene la consulta anterior.');
      w.onmessage=({data})=>{
        if(data.error)return finish(data.error);
        if(data.step||data.progress){
          message('Comprobando consulta · se conserva la vista anterior · '+(data.step?'caso '+data.step+' de 2':'ensayo '+(data.progress.done+1)+' de hasta '+data.progress.total));
          return;
        }
        if(data.checkpoint){events.entries.push(data.checkpoint);return;}
        const now=performance.now();
        if(data.central){
         centralEnd=now;
         events.central={central:data.central,bases:data.bases,anchorYear:data.anchorYear};
         return;
        }
        if(data.records||data.extra){
         events.timing.segundosCentral=((centralEnd??now)-computing)/1000;
         events.timing.segundosEnsayos=centralEnd==null?0:(now-centralEnd)/1000;
         events.final=data;
         finish();
        }
      };
      try{w.postMessage({configs:next.configs,options:next.settings,restored:saved?.entries});}
      catch(e){finish(e.message);}
    });
  }
  async function restore(file,readStart=performance.now(),origin='Archivo importado',localSource=false,fileName=''){
    let waiting=0;
    function ask(question){
     const start=performance.now();
     try{return confirm(question);}finally{waiting+=performance.now()-start;}
    }
    try{
      await writing;
      const priorMethod=file.payload?.query?.method;
      const past=file.kind==='progreso-distribucion'&&['actuarial-4.2.39','actuarial-4.2.40','actuarial-4.2.41','actuarial-4.2.42','actuarial-4.2.43','actuarial-4.2.44','actuarial-4.2.45','actuarial-4.2.46','actuarial-4.2.47','actuarial-4.2.48','actuarial-4.2.49','actuarial-4.2.50','actuarial-4.2.51','actuarial-4.2.52','actuarial-4.2.53','actuarial-4.2.54','actuarial-4.2.55','actuarial-4.2.56','actuarial-4.2.57','actuarial-4.2.58','actuarial-4.2.59'].includes(priorMethod);
      let saved=null;
      if(file.kind==='progreso-distribucion'){
       try{saved=await unpack(file,past?priorMethod:method,source,!past);}
       catch(error){
        if(!file.payload?.query||!ask(error.message+' ¿Intentar abrir solo los parámetros y comprobarlos antes de recalcular?'))return;
        file=file.payload.query;
       }
      }
      if(saved?.errors?.length&&!ask(saved.entries.length+' evaluaciones compatibles. Se descartarán '+saved.errors.length+' y se recalcularán las necesarias. '+[...new Set(saved.errors)].join(' ')))return;
      const x=saved?.query??file;
      const old=x.format===1&&x.method==='actuarial-4.2.32';
      if(old)x.settings={...x.settings,calibration:'legacy',prior:'equal',assets:'sum',stress:'off',seed:433,mobility:20,breaks:2,partial:10,age0:58,age1:87,age2:102,age3:110,age4:111};
      const previous=x.format===2&&x.method==='actuarial-4.2.33';
      if(old||previous)x.settings={...x.settings,...defaults};
      const prior=x.format===3&&x.method==='actuarial-4.2.34';
      if(old||previous||prior){
        x.view={...x.view,...view35,inspectOrigin:x.settings.origin,inspectDraw:x.settings.trace};
        Object.assign(x.settings,{scope35:'single',trace:1});
      }
      const v35=x.format===4&&x.method==='actuarial-4.2.35';
      if(old||previous||prior||v35){
        Object.assign(x.settings,{episode:'off',order:'normal',joint:'no',offset:-3,screening:'no'});
        Object.assign(x.view,{liquid:0,bridgeAid:0});
      }
      const v36=x.format===5&&x.method==='actuarial-4.2.36';
      if(old||previous||prior||v35||v36){
        Object.assign(x.settings,{anchor:'leave',calendar:2040});
        Object.assign(x.view,{keep:0,resetYear:0,resetCash:0});
      }
      const v37=x.format===6&&x.method==='actuarial-4.2.37';
      if(old||previous||prior||v35||v36||v37){
        Object.assign(x.settings,{split:'no',axis:'off',target:'pension',left:0,right:4,tolerance:.01,depth:2});
        Object.assign(x.view,{bounds:'off',minNet:0,maxNet:0});
      }
      const v38=x.format===7&&x.method==='actuarial-4.2.38';
      if(old||previous||prior||v35||v36||v37||v38)
        Object.assign(x.settings,{mesh:'5',budget:45,probe:'no',minPension:'no',limitDebt:'no',limitCost:'no',debtLimit:200,costLimit:20});
      const v39=x.format===8&&x.method==='actuarial-4.2.39';
      if(old||previous||prior||v35||v36||v37||v38||v39)Object.assign(x.settings,{band:0,cutAge:48});
      const v40=x.format===9&&x.method==='actuarial-4.2.40';
      if(old||previous||prior||v35||v36||v37||v38||v39||v40)Object.assign(x.settings,{jointBands:'no',center:'manual',effortCheck:'no',fullOnly:'no'});
      const v41=x.format===10&&x.method==='actuarial-4.2.41';
      if(old||previous||prior||v35||v36||v37||v38||v39||v40||v41)x.settings.survival=0;
      const v42=x.format===11&&x.method==='actuarial-4.2.42';
      if(old||previous||prior||v35||v36||v37||v38||v39||v40||v41||v42)x.settings.survivalMode='budget';
      const v43=x.format===12&&x.method==='actuarial-4.2.43';
      const v44=x.format===13&&x.method==='actuarial-4.2.44';
      const v45=x.format===14&&x.method==='actuarial-4.2.45';
      const v46=x.format===15&&x.method==='actuarial-4.2.46';
      const v47=x.format===16&&x.method==='actuarial-4.2.47';
      const v48=x.format===17&&x.method==='actuarial-4.2.48';
      const v49=x.format===18&&x.method==='actuarial-4.2.49';
      const v50=x.format===19&&x.method==='actuarial-4.2.50';
      const v51=x.format===20&&x.method==='actuarial-4.2.51';
      const v52=x.format===21&&x.method==='actuarial-4.2.52';
      const v53=x.format===22&&x.method==='actuarial-4.2.53';
      const v54=x.format===23&&x.method==='actuarial-4.2.54';
      const v59=x.format===28&&x.method==='actuarial-4.2.59';
      if(x.format<29)x.view.houseTrack='both';
      const v58=x.format===27&&x.method==='actuarial-4.2.58';
      const v57=x.format===26&&x.method==='actuarial-4.2.57';
      if(x.format<27)Object.assign(x.view,{riskMode:'year',riskValue:2050,riskAnchor:'receipt',riskPeriod:'start',riskBirths:'auto',riskCase:'Ambos',riskMetric:'0'});
      const v56=x.format===25&&x.method==='actuarial-4.2.56';
      const v55=x.format===24&&x.method==='actuarial-4.2.55';
      if(x.format<25)x.view.historicalSaving=0;
      if(x.format<24)Object.assign(x.view,{funding:'planned',accountYear:0,exposure:'none',exposurePct:50,gaps:'unknown',pairTolerance:0});
      if(x.format<23){
       x.settings.episodeAge=67;
       Object.assign(x.view,{savingMode:'outside',savingOpen:0,savingRate:0,savingDraw:0});
      }
      if(x.kind!=='distribucion'||(!old&&!previous&&!prior&&!v35&&!v36&&!v37&&!v38&&!v39&&!v40&&!v41&&!v42&&!v43&&!v44&&!v45&&!v46&&!v47&&!v48&&!v49&&!v50&&!v51&&!v52&&!v53&&!v54&&!v55&&!v56&&!v57&&!v58&&!v59&&(x.method!==method||x.format!==29))||x.configs?.length!==2||!Array.isArray(x.names))throw Error('Consulta incompatible.');
      const list=x.configs.map((c,i)=>{
        if(isRetro1985Active(c)||typeof x.names[i]!=='string')throw Error('Referencia incompatible.');
        return {label:x.names[i].slice(0,120),config:validateConfig(c)};
      });
      const updates=[];
      for(const [node,obj] of [[form,x.settings],[view,x.view]])for(const k of Object.keys(values(node))){
        if(['alternative','reference'].includes(k))continue;
        const field=node.elements.namedItem(k),test=field.cloneNode(true);test.value=obj[k];
        if(!test.checkValidity()||test.value!==String(obj[k])||(!test.value&&k!=='baseline'&&k!=='cuts'))throw Error('Campo incompatible · '+k);
        updates.push(()=>field.value=obj[k]);
      }
      if(worker||checking)throw Error('Termina o cancela el cálculo en curso antes de importar.');
      const settings={alternative:'import0',reference:'import1'},display={};
      for(const [node,obj,dest] of [[form,x.settings,settings],[view,x.view,display]]){
       for(const k of Object.keys(values(node))){
        if(['alternative','reference'].includes(k))continue;
        dest[k]=node.elements[k].type==='number'?Number(obj[k]):String(obj[k]);
       }
      }
      if(x.format>=19&&settings.axis!=='off'&&x.settings.refineBase!=null)settings.refineBase=x.settings.refineBase;
      if(x.format>=20&&x.settings.focusGroup!=null){
       if(!settings.refineBase||!settings.target.startsWith('life')||typeof x.settings.focusGroup!=='string')throw Error('Grupo adicional incompatible.');
       settings.focusGroup=x.settings.focusGroup;
      }
      const next=prepare(settings,display,list);
      next.originNote=origin+' · '+x.method+(past?' · parámetros recalculados':'');
      if(!ask(past?'Progreso anterior. ¿Recalcular los parámetros sin reutilizar las series antiguas?':'¿Recuperar la consulta y recalcular sin modificar tu escenario?'))return;
      if((pending()||viewDirty()||!el('dedited').hidden)&&!ask('Hay cambios de vista, evaluaciones sin guardar o parámetros editados. ¿Sustituir la consulta actual?'))return;
      const before=JSON.stringify([values(form),values(view)]),current=spec;
      const progress=past?null:saved;
      const events=await verifyImport(next,progress,performance.now()-readStart-waiting);
      if(worker||current!==spec||before!==JSON.stringify([values(form),values(view)]))
       throw Error('Cambió la consulta durante la comprobación. Se conservan tus cambios.');
      if(progress){next.localSource=localSource;next.fileName=fileName;}
      imported=list;choicesForRun();updates.forEach(fn=>fn());
      form.elements.alternative.value='import0';form.elements.reference.value='import1';activate(next,progress,events);return true;
    }catch(error){message(error.message);}
  };
  return ()=>{
    if(spec&&(worker||pending()||viewDirty()||!el('dedited').hidden)){
     message('Cambió el escenario general. Se conserva el ensayo anterior. Guarda el progreso antes de recalcular.');
     el('dsource').hidden=false;
     return;
    }
    reset();
  };
}
