import {setupSampling} from './sampling.js';
import {career,comparePayments,periods,cohortHeads,transition,pairs,columns} from '../domain/trial-analysis.js';
import {experimentBook} from '../shared/excel-models-io.js';
import {SIMULATION_METHODOLOGY} from '../simulation-methodology.js';
import {personalFactor,personalSurvival} from '../model-current-v10.js';
const fmt=x=>x==null?'—':typeof x==='number'?x.toLocaleString('es-ES',{maximumFractionDigits:2}):x;
const euros=v=>v===0?'0':Math.abs(v)<.005?(v<0?'entre −0,005 y 0':'entre 0 y 0,005'):v.toLocaleString('es-ES',{maximumFractionDigits:4});
const table=(heads,rows)=>'<div style="overflow:auto;max-height:28rem"><table class="sx-table"><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(x=>'<td>'+fmt(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const summary=obj=>table(['Indicador','Resultado'],Object.entries(obj));
export function showCost(el,jobs){
  const node=el('cost');
  node.hidden=jobs.length<4||jobs.slice(0,4).some(x=>!x);
  if(node.hidden)return;
  const period=el('period');
  for(const opt of period.options)opt.disabled=opt.value!=='future'&&!jobs[0].rows[1984];
  if(!jobs[0].rows[1984])period.value='future';
  const r=transition(jobs,el('pair').value,period.value);
  const keys=['change','interest','primary','inflation','cashChange','writeOff','stock'];
  const colors=['#603594','#b34e04','#007564','#355999','#ad2258','#736109','#263d39'];
  const val=(row,k)=>['primary','writeOff'].includes(k)?-row[k]:row[k];
  const title=k=>(['primary','writeOff'].includes(k)?'− ':'')+columns[k];
  const trends=el('trends');
  if(!trends.children.length)keys.forEach((k,i)=>trends.insertAdjacentHTML('beforeend','<label style="color:'+colors[i]+'"><input type="checkbox" checked> '+title(k)+'　</label>'));
  const draw=()=>{
    const active=keys.filter((k,i)=>trends.querySelectorAll('input')[i].checked);
    const max=Math.max(1,...r.rows.flatMap(row=>active.map(k=>Math.abs(row[k]))));
    el('graph').innerHTML='<p>'+r.rows[0].year+' – '+r.rows.at(-1).year+' · escala ±'+fmt(max)+' M€. Centro en cero.</p>'+
      '<svg role="img" aria-label="Componentes de la variación de deuda. Datos en la tabla" viewBox="0 0 640 160" width="100%"><path d="M0 80H640" stroke="gray"/>'+
      active.map(k=>'<polyline fill="none" stroke="'+colors[keys.indexOf(k)]+'" stroke-width="2" points="'+r.rows.map((row,j)=>j*640/(r.rows.length-1)+','+(80-76*val(row,k)/max)).join(' ')+'"/>').join('')+'</svg>';
  };
  trends.onchange=draw;draw();
  const year=el('bridgeYear'),prior=+year.value;
  year.replaceChildren(...r.rows.map(x=>new Option(x.year,x.year)));
  year.value=String(r.rows.some(x=>x.year===prior)?prior:r.rows.at(-1).year);
  year.onchange=()=>{
    const x=r.rows.find(a=>a.year===+year.value);
    let sum=x.debtReal-x.change;
    const steps=[['Apertura',0,sum]];
    for(const k of keys.slice(1)){const from=sum;sum+=val(x,k);steps.push([title(k),from,sum]);}
    steps.push(['Cierre',0,x.debtReal]);
    const lo=Math.min(0,...steps.map(s=>s[2])),hi=Math.max(0,...steps.map(s=>s[2]));
    const pos=a=>100*(a-lo)/(hi-lo||1);
    el('bridge').innerHTML=steps.map(([label,a,b])=>'<div style="display:grid;grid-template-columns: minmax(7rem,1fr) 2fr 1fr;gap:.4rem"><span>'+label+'</span><span style="background:#edf1ef"><span style="display:block;height:1rem;background:'+(b>=a?'#66418a':'#137662')+';margin-left:'+pos(Math.min(a,b))+'%;width:'+Math.abs(pos(a)-pos(b))+'%"></span></span><span>'+fmt(b-a)+' M€</span></div>').join('')+'<p>Residuo '+euros(x.residual*1e6)+' €</p>';
  };
  year.onchange();
  const worst=r.rows.reduce((a,b)=>Math.abs(a.residual)>=Math.abs(b.residual)?a:b);
  el('worst').onclick=()=>{year.value=String(worst.year);year.onchange();el('bridge').scrollIntoView({block:'center'});};
  el('costRows').innerHTML=summary(r.summary)+table(Object.values(columns).map(t=>t==='Residuo M€'?'Residuo €':t),r.rows.map(row=>Object.keys(columns).map(k=>k==='residual'?euros(row[k]*1e6):row[k])));
  const birth=+el('birth').value;
  const observed=jobs.filter(Boolean).flatMap(j=>j.cohorts.filter(g=>g[0]===birth).map(g=>[j.label,...g]));
  el('cohortRows').innerHTML=observed.length?[['Población',[0,1,2,22,23,24,34,21]],['Aportaciones',[3,4,5,6,16,18]],['Prestaciones y herencias',[7,8,11,12,13,14,15,17,19,29,20,30,33]],['Patrimonio y derechos',[9,10,25,26,27,28,31,32]]].map(([label,keys])=>'<details><summary>'+label+'</summary>'+table(['Caso',...keys.map(k=>cohortHeads[k])],observed.map(row=>[row[0],...keys.map(k=>row[k+1])]))+'</details>').join(''):'Sin datos observados para esta generación.';
  const control=jobs.find(j=>j?.label.startsWith('R ·'))??jobs[0], metric=+el('genMetric').value;
  const get=g=>metric===98?g[14]+g[15]:metric===99?(g[7]?g[11]+g[12]:null):g[metric];
  if(!jobs[0].rows[1984]&&control===jobs[0]){
    el('genChart').textContent='Falta el reparto independiente. Reanuda el ensayo para comparar generaciones.';
    return;
  }
  const diffs=jobs[3].cohorts.flatMap(g=>{
    const ref=control.cohorts.find(a=>a[0]===g[0]);
    if(!ref||get(g)==null||get(ref)==null)return [];
    const diff=get(g)-get(ref);
    return [[g[0],get(g),get(ref),diff,get(ref)?100*diff/Math.abs(get(ref)):null,g[21]]];
  });
  const scale=Math.max(1e-8,...diffs.map(d=>Math.abs(d[3])));
  el('genChart').innerHTML='<p>D frente a '+control.label+'. Diferencias observadas, sin extrapolar vidas completas. El porcentaje usa la magnitud del control.</p>'+
    (diffs.length?'<svg role="img" aria-label="Diferencia por nacimiento, de '+diffs[0][0]+' a '+diffs.at(-1)[0]+'. Datos en tabla" width="100%" viewBox="0 0 640 180"><path d="M0 80H640" stroke="gray"/>'+
      diffs.map(([b,,,v],i)=>'<rect x="'+640*i/diffs.length+'" y="'+(80-Math.max(0,v)*78/scale)+'" width="'+600/diffs.length+'" height="'+78*Math.abs(v)/scale+'" fill="'+(v>=0?'#006a60':'#724198')+'"><title>'+b+' · '+fmt(v)+'</title></rect>').join('')+
      '<text y="176">'+diffs[0][0]+'</text><text x="590" y="176">'+diffs.at(-1)[0]+'</text></svg>'+
      table(['Nacimiento','D','Control','Diferencia','Δ %','Cobertura D'],diffs):'Sin datos comparables.');
}
export function analysisTables(jobs,tables){
  tables.Generaciones=[['Caso',...cohortHeads],...jobs.filter(Boolean).flatMap(j=>j.cohorts.map(g=>[j.position,...g]))];
  if(jobs.length<4||jobs.slice(0,4).some(j=>!j))return;
  const header=['Contraste','Desde','Hasta'];
  tables.Transición=[[...header,...Object.values(columns)]];
  tables.Recuperación=[[...header,'Indicador','Valor']];
  tables.Conciliación=[[...header,'Año','Variación M€','− Primario','Intereses','Variación caja','Reexpresión','− Quita','Ajuste','Residuo M€']];
  for(const pair of Object.keys(pairs))for(const [period,[start,end]] of Object.entries(periods)){
    if(start===1984&&!jobs[0].rows[start])continue;
    const r=transition(jobs,pair,period),prefix=[pair,start+1,end];
    for(const entry of Object.entries(r.summary))tables.Recuperación.push([...prefix,...entry]);
    for(const row of r.rows){
      tables.Transición.push([...prefix,...Object.keys(columns).map(k=>row[k])]);
      tables.Conciliación.push([...prefix,row.year,row.change,-row.primary,row.interest,row.cashChange,row.inflation,-row.writeOff,row.stock,row.residual]);
    }
  }
}
export function initAnalysis(el,download,excelType,readGain=()=>0){
  const cases=[];
  const heads=['Edad','Centil','Salario','Base','Desvío','Ahorro','Saldo ordinario','Saldo extra','Año','Jornada %','Tope','Suelo','Rentabilidad neta %'];
  const payments=['Edad','Año','Temporal €/mes','Saldo final temporal €','Vitalicia €/mes','Solo rendimientos €/mes','Saldo final heredable €','Cobrado temporal €','Cobrado vitalicia €','Cobrado rendimientos €','Supervivencia al cierre %','VA esperado temporal €','VA esperado vitalicia €','VA esperado rendimientos €','VA herencia temporal €','VA herencia rendimientos €','VA restante vitalicia €','Rentabilidad cuenta %','Retiradas del año €','Saldo tras retiradas €','Dividido €/mes','Dividido heredable €','Garantía pendiente sin descuento €','Devolución al cierre €'];
  const valuation=['Modalidad','Inicial €/mes','VA cobros €','VA beneficiarios €','Residuo técnico €','VA saldo terminal €'];
  let editing=-1;
  const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const sampling=setupSampling(el,()=>cases.map(x=>x.inputs),table,safe);
  const compare=()=>{
    sampling.reset();
    el('compareRows').innerHTML=cases.length?table(['Carrera','Capital €','Temporal €/mes','Vitalicia €/mes','Rendimientos €/mes iniciales','Saldo al cerrar los 95 € (rendimientos)','Cruce temporal y vitalicia','Cruce temporal y rendimientos','Cruce vitalicia y rendimientos'],
      cases.map(({r,p,inputs,crossings})=>[safe(inputs.title),r.summary['Capital €'],p[0][2],p[0][4],p[0][5],p.find(a=>a[0]===95)[6],...crossings])):'';
    if(cases.length)el('compareRows').innerHTML+=table(['Carrera',...valuation],cases.flatMap(({inputs,quote})=>quote.map(line=>[safe(inputs.title),...line])));
    if(cases.length)el('compareRows').innerHTML+=table(['Carrera','Devolución parcial','Coste mínimo €','Déficit €','Garantía máxima %'],cases.map(({inputs,review:r})=>[safe(inputs.title),r['Devolución parcial'],r['Coste mínimo de la promesa €'],r['Déficit mínimo para esta prima €'],r['Máximo de devolución compatible %']]));
    el('book').disabled=el('caseSave').disabled=!cases.length;
    el('caseTools').replaceChildren();
    cases.forEach(({inputs,r,p},i)=>{
      const line=document.createElement('p');line.textContent=inputs.title+' ';
      for(const action of ['Ver','Editar','Duplicar','Eliminar']){
        const button=document.createElement('button');button.textContent=action;
        button.onclick=()=>{
          if(action==='Ver')return show(cases[i]);
          if(action==='Eliminar'){cases.splice(i,1);editing=-1;compare();el('careerRows').replaceChildren();return;}
          if(action==='Duplicar'&&cases.length>=4)return el('careerRows').textContent='Máximo de cuatro carreras.';
          editing=action==='Editar'?i:-1;
          for(const [k,v] of Object.entries(inputs)){
            const x=form.elements.namedItem(k);
            if(x.type==='checkbox')x.checked=v;else x.value=v;
          }
          if(editing<0)form.elements.namedItem('title').value=(inputs.title+' copia').slice(0,50);
          form.querySelector('button').textContent=editing<0?'Añadir copia':'Actualizar carrera';
          update();form.scrollIntoView({block:'center'});
        };
        line.append(button);
      }
      el('caseTools').append(line);
    });
    form.querySelector('button').textContent=editing<0?'Calcular carrera y comparar':'Actualizar carrera';
  };
  const splitReview=(review,other)=>Object.fromEntries(Object.entries(review).filter(([k])=>
    /^(Dividido|Devolución|Coste mínimo|Déficit|Máximo de devolución|Supervivencia|VA vitalicio)/.test(k)===other));
  const show=({r,p,inputs,review,quote,allocations})=>{
    el('careerRows').innerHTML='<h4>'+safe(inputs.title)+'</h4>'+summary(r.summary)+'<h4>Alternativas excluyentes · cada fila usa el mismo capital inicial</h4>'+
      table(['Modalidad','Prima €','Cuenta €'],allocations)+'<h4>Devolución y capital dividido</h4>'+summary(splitReview(review,true))+
      '<h4>Retiradas programadas sobre el capital completo</h4>'+summary(splitReview(review,false))+table(heads,r.rows)+
      '<h4>Valoración a la jubilación</h4>'+table(valuation,quote)+'<h4>Cobro por edad</h4>'+table(payments,p.filter(line=>line[0]<=inputs.viewAge));
  };
  el('clearCases').onclick=()=>{cases.length=0;editing=-1;compare();el('careerRows').replaceChildren();};
  const snapshot=()=>cases.map(c=>c.inputs);
  el('caseSave').onclick=()=>{
    try{
      const data={format:5,kind:'carreras',inputs:snapshot(),sampling:sampling.snapshot()};
      return download('carreras','.json','application/json',()=>JSON.stringify(data));
    }catch(error){el('sampleStatus').textContent=error.message;el('careerRows').textContent=error.message;}
  };
  el('caseOpen').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    try{
      if(file.size>100000)throw Error('Archivo demasiado grande.');
      const data=JSON.parse(await file.text());
      if(data.kind!=='carreras'||![1,2,3,4,5].includes(data.format))throw Error('Archivo de carreras incompatible.');
      const apply=prepareCases(data.inputs,data.sampling);
      if(!cases.length||confirm('¿Sustituir las carreras visibles por las del archivo?'))apply();
    }catch(err){el('careerRows').textContent=err.message;}
  };
  el('book').onclick=()=>download('carreras','.xlsx',excelType,()=>experimentBook({Lectura:[['Metodología','Unidad','Cobro esperado'],[SIMULATION_METHODOLOGY,'Euros de 2026','Valor actual hasta cada edad. Vitalicias completas y cuentas hasta 140 años. Saldo terminal separado.']],
    Supuestos:[['Caso','Parámetro','Valor'],...cases.flatMap(({inputs},i)=>Object.entries(inputs).map(([k,v])=>[i+1,k,v]))],
    Carreras:[['Caso',...heads],...cases.flatMap(({r},i)=>r.rows.map(row=>[i+1,...row]))],
    Valoración:[['Caso',...valuation],...cases.flatMap(({quote},i)=>quote.map(row=>[i+1,...row]))],
    ...sampling.sheets(),
    Capitales:[['Caso','Modalidad','Prima €','Cuenta €'],...cases.flatMap(({allocations},i)=>allocations.map(row=>[i+1,...row]))],
    Contratos:[['Caso','Indicador','Valor'],...cases.flatMap(({review},i)=>Object.entries(splitReview(review,true)).map(([k,v])=>[i+1,k,v]))],
    Riesgo:[['Caso','Indicador','Valor'],...cases.flatMap(({review,r},i)=>Object.entries({...r.summary,...splitReview(review,false)}).map(([k,v])=>[i+1,k,v]))],
    Cobro:[['Caso',...payments],...cases.flatMap(({p},i)=>p.map(row=>[i+1,...row]))]}));
  for(const name of Object.keys(pairs))el('pair').add(new Option(name,name));
  el('pair').value='D − A';
  const form=el('career');
  const spec=[
    ['longevityGain','Longevidad adicional (años por año)',0,0,.8,.001],
    ['year','Año de inicio',2026,2026,2070],['growth','Subida salarial real anual (%)',0,-5,5,.01],
    ['start','Edad inicial',25,16,79],['end','Edad de jubilación',65,17,80],['rank','Centil inicial',50,1,100],
    ['move','Cambio de centiles cada cinco años',2,-10,10],['pause','Inicio de interrupción (edad)',35,16,80],
    ['gap','Años de interrupción',0,0,64],['part','Jornada reducida desde (edad)',55,16,80],
    ['hours','Jornada desde esa edad (%)',100,0,100,.01],['cap','Tope anual (€)',61214.4,0,500000,.01],
    ['floor','Suelo anual (€)',30000,0,500000,.01],['rate','Tipo destinado a jubilación (%)',20,0,100,.01],
    ['target','Desvío sobre el exceso (%)',50,0,100,.01],['extra','Ahorro adicional (%)',0,0,10,.01],
    ['gross','Rentabilidad real bruta (%)',3,-20,20,.01],['fee','Comisión anual (%)',.5,0,5,.01],
    ['lifeShare','Capital dividido · parte vitalicia (%)',50,0,100,.01],['guarantee','Años garantizados',10,0,60],
    ['refund','Devolución sobre prima pendiente (%)',50,0,100,.01],['withdrawal','Retirada real mensual (€)',0,0,100000,.01],
    ['viewAge','Mostrar hasta la edad',100,17,140],
    ['discount','Descuento real anual (%)',0,-5,10,.01],['technical','Tipo técnico real (%)',2,-5,10,.01],['term','Años de renta temporal',20,1,60]];
  el('fields').innerHTML=spec.map(([k,label,value,min,max,step=1])=>'<label style="display:inline-grid;margin:.35rem">'+label+
    '<input required type="number" name="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>').join('');
  const link=document.createElement('button');
  link.type='button';
  link.textContent='Copiar longevidad de la consola';
  link.onclick=()=>{
    form.elements.longevityGain.value=String(readGain());
    update();
  };
  el('fields').append(link);
  const note=document.createElement('p');
  note.textContent='Se copia una vez para esta carrera. Cero mantiene la supervivencia de referencia. Los cobros se muestran hasta los 140 años y la vitalicia incluye el valor posterior. La edad de retiro se elige aparte.';
  el('fields').append(note);
  const update=()=>{
    const fields=form.elements;
    fields.workRates.disabled=fields.drawRates.disabled=fields.sequence.value!=='custom';
    fields.reverse.disabled=fields.sequence.value==='flat';
    fields.move.disabled=fields.mode.value!=='limited';
    fields.path.disabled=fields.mode.value!=='custom';
    fields.rank.disabled=fields.mode.value==='custom';
    el('careerRows').replaceChildren();
  };
  const make=inputs=>{
    if(inputs.viewAge<inputs.end)throw Error('La edad visible debe alcanzar la jubilación.');
    const r=career(inputs);
    const {rows:p,crossings,quote,review,allocations}=comparePayments(inputs,r.summary['Capital €'],personalFactor,personalSurvival);
    return {r,p,crossings,inputs,quote,review,allocations};
  };
  const prepareCases=(items,settings)=>{
    if(!Array.isArray(items)||items.length>4)throw Error('Número de carreras incorrecto.');
    const next=items.map(old=>{
      const v={longevityGain:0,lifeShare:50,guarantee:10,refund:50,withdrawal:0,viewAge:100,sequence:'flat',reverse:false,workRates:'',drawRates:'',...old};
      if(!['flat','start','late','retire','slow','custom'].includes(v.sequence)||typeof v.reverse!=='boolean'||
        [v.workRates,v.drawRates].some(x=>typeof x!=='string'||x.length>1500))throw Error('Trayectoria no válida.');
      if(!v||typeof v.title!=='string'||!v.title.trim()||v.title.length>50||typeof v.path!=='string'||v.path.length>2000||
        !['fixed','limited','custom'].includes(v.mode)||!['F','M'].includes(v.sex)||
        !['prorate','indexed','equalRate'].every(k=>typeof v[k]==='boolean')||
        !spec.every(([k,,,min,max,step=1])=>Number.isFinite(v[k])&&v[k]>=min&&v[k]<=max&&Math.abs(v[k]/step-Math.round(v[k]/step))<1e-6)||
        Object.keys(v).length!==spec.length+11)throw Error('Revisa los parámetros de las carreras.');
      return make(v);
    });
    const restore=sampling.prepare(settings,next.map(item=>item.inputs));
    return ()=>{editing=-1;cases.splice(0,cases.length,...next);compare();restore();el('careerRows').replaceChildren();};
  };
  form.oninput=update;update();compare();
  form.onsubmit=e=>{
    e.preventDefault();
    const f=form.elements;
    const c=Object.fromEntries(spec.map(([k,,initial])=>[k,f.namedItem(k).disabled?initial:f.namedItem(k).valueAsNumber]));
    try{
      const inputs={...c,sequence:f.sequence.value,reverse:f.reverse.checked,workRates:f.workRates.value,drawRates:f.drawRates.value,title:f.namedItem('title').value.trim()||'Carrera '+(cases.length+1),mode:f.mode.value,path:f.path.disabled?'':f.path.value,
        prorate:f.prorate.checked,indexed:f.indexed.checked,equalRate:f.equalRate.checked,sex:f.sex.value};
      if(editing<0&&cases.length>=4)throw Error('Ya hay cuatro carreras. Edita o elimina una para continuar.');
      const item=make(inputs);
      cases[editing<0?cases.length:editing]=item;editing=-1;compare();show(item);
    }catch(error){el('careerRows').textContent=error.message;}
  };
  return {snapshot,prepareCases,sampling};
}

// A single explicit checkpoint per browser. Never writes the scenario or the library.
export async function checkpoint(data,key="trial"){
  const db=await new Promise((ok,fail)=>{
    const req=indexedDB.open('pl-salary-experiment',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('snapshot');
    req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
  });
  try{return await new Promise((ok,fail)=>{
    const tx=db.transaction('snapshot',data===undefined?'readonly':'readwrite');
    const store=tx.objectStore('snapshot');
    const op=data===undefined?store.get(key):data===null?store.clear():store.get('trial');
    if(data!=null)op.onsuccess=()=>{
      if(op.result)store.put(op.result,'backup');
      store.put(data,'trial');
    };
    tx.oncomplete=()=>ok(op.result);tx.onabort=()=>fail(tx.error);
  });}finally{db.close();}
}
