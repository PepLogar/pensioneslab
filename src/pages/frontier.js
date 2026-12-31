import {frontier,periodMetrics} from '../domain/frontier.js';
import {metrics} from '../domain/salary-trials.js';
export function setupFrontier(el,refresh){
  const names={...metrics,weighted:'Pensión ponderada por jubilados €/mes',confirmed:'Inicio del retorno con duración exigida',minimum:'Pensión mínima €/mes',benefits:'Prestaciones M€',firstBack:'Primer retorno de deuda frente a A',stableBack:'Retorno mantenido frente a A'};
  const keys=['pension','minimum','public','excludingExtra','years','burden','debt','assets','reserves','flow','extraFlow','eligible','coverage','top10','benefits','duration','firstBack','stableBack','weighted','confirmed'];
  const controls=el('objectives'),fields=[];
  for(const key of keys){
    const label=document.createElement('label');
    label.style.cssText='display:inline-grid;margin:.4rem;max-width:16rem';
    label.innerHTML=names[key]+'<select data-key="'+key+'"><option value="0">Ignorar</option><option value="1">Mayor</option><option value="-1">Menor</option></select><input type="number" step="any" placeholder="Límite opcional"><input aria-label="Orden de '+names[key]+'" type="number" min="1" required max="20" value="'+(fields.length+1)+'">';
    controls.append(label);fields.push([key,...label.querySelectorAll('select,input')]);
  }
  const opts=['rangeMode','rangeFrom','rangeTo','filterFront'].map(el);
  const elements=[...opts,...fields.flatMap(a=>a.slice(1)),el('holdYears')];
  const snapshot=()=>elements.map(x=>x.type==='checkbox'?x.checked:x.value);
  const defaults=snapshot();
  const restore=values=>{
    values??=defaults;
    if(Array.isArray(values)&&values.length===defaults.length-7)values=values.concat(defaults.slice(-7));
    if(values[0]==='range'&&+values[1]>+values[2])throw Error('Revisa el orden de las fechas.');
    if(!Array.isArray(values)||values.length!==elements.length)throw Error('Criterios incompatibles.');
    const setters=elements.map((e,i)=>{
      const x=e.cloneNode(true),k=x.type==='checkbox'?'checked':'value';x[k]=values[i];
      if(x[k]!==values[i]||!x.checkValidity())throw Error('Objetivos incompatibles.');
      return ()=>e[k]=values[i];
    });
    return ()=>setters.forEach(fn=>fn());
  };
  for(const x of elements)x.onchange=refresh;
  const render=(cells,year,control,limits)=>{
    const node=el('frontView');
    const active=fields.filter(([,x])=>+x.value).sort((a,b)=>+a[3].value-b[3].value);
    const criteria=active.map(([k,d])=>[k,+d.value]);
    const [mode,start,end]=opts;
    const from=mode.value==='year'?+year:mode.value==='full'?(control?.[1984]?1985:2027):+start.value;
    const to=mode.value==='year'?+year:mode.value==='full'?2070:+end.value;
    const period=from===to?String(to):from+'–'+to;
    if(elements.some(e=>!e.checkValidity())||from>to){node.textContent='Revisa el periodo y los límites.';return null;}
    if(!cells.length||criteria.length<2){node.textContent='Calcula una matriz y elige al menos dos objetivos.';return null;}
    const entries=cells.map((cell,i)=>({name:cell?.position??'Pendiente '+(i+1),row:periodMetrics(cell?.rows,from,to,control,limits,+el("holdYears").value),i}));
    const reasons=e=>!e.row?'':active.flatMap(([k,d,x])=>{
      const v=e.row[k];
      if(!Number.isFinite(v))return [names[k]+' sin dato'];
      if(x.value===''||+d.value*(v-Number(x.value))>=0)return [];
      return [names[k]+(+d.value===1?' por debajo del mínimo en ':' por encima del máximo en ')+
        Math.abs(v-Number(x.value)).toLocaleString('es-ES',{maximumSignificantDigits:6})];
    }).join(' · ');
    const excluded=e=>e.row&&active.some(([k,d,x])=>x.value!==''&&Number.isFinite(e.row[k])&&+d.value*(e.row[k]-Number(x.value))<0);
    const eligible=frontier(entries.filter(e=>!excluded(e)),criteria);
    const data=entries.map(e=>eligible.find(x=>x.i===e.i)??{...e,state:'Fuera de límites'});
    const columns=active.map(([k,d,x])=>names[k]+(+d.value===1?' ↑':' ↓')+(x.value!==''?' (límite '+x.value+')':''));
    const explain=e=>{
      const winner=data.find(a=>a.name===e.by);
      return winner?criteria.map(([k])=>names[k]+' Δ '+(winner.row[k]-e.row[k]).toLocaleString('es-ES',{maximumSignificantDigits:8})).join(' · '):'';
    };
    const output=[['Periodo','Posición','Estado','Superada por','Equivalentes',...columns,'Deuda frente a A','Diferencia de la alternativa superior','Exclusiones o datos ausentes','Primer retorno','Mantenido hasta '+to,'Mantenido hasta 2070 desde','Primera recaída hasta 2070','Duración exigida (años)','Inicio que cumple la duración'],
      ...data.map(e=>[period,e.name,e.state,e.by??'',e.peers??'',...criteria.map(([k])=>e.row?.[k]??null),e.row?.recoveryStatus??'',explain(e),reasons(e),e.row?.firstBack??null,e.row?.stableBack??null,e.row?.stableEnd??null,e.row?.relapse??null,+el("holdYears").value,e.row?.confirmed??null])];
    const visible=data.filter(e=>!el('filterFront').checked||e.state==='Frontera');
    const points=visible.filter(e=>e.state==='Frontera'||e.state==='Dominada');
    const axes=criteria.slice(0,2).map(([k])=>{
      const v=points.map(e=>e.row[k]),lo=Math.min(...v),hi=Math.max(...v);
      return e=>hi===lo?.5:(e.row[k]-lo)/(hi-lo);
    });
    const pos=e=>[20+560*axes[0](e),217-195*axes[1](e)];
    node.innerHTML='<p>'+(cells.includes(null)?'Provisional · ':'')+period+' · '+data.filter(e=>e.state==='Frontera').length+' de '+data.length+' posiciones en la frontera. X · '+columns[0]+' | Y · '+columns[1]+'. Los demás objetivos también cuentan. Las posiciones coincidentes se pueden abrir en la tabla.</p>'+
      '<svg viewBox="0 0 600 240" width="100%" role="img" aria-label="Dispersión de las posiciones de la matriz. Tabla accesible debajo"><path d="M12 8V228H595" stroke="gray" fill="none"/>'+
      points.map(e=>'<circle style="cursor:pointer" data-front="'+e.i+'" cx="'+pos(e)[0]+'" cy="'+pos(e)[1]+'" r="6" fill="'+(e.state==='Frontera'?'#146856':'#8c7d99')+'"><title>'+e.name+' · '+e.state+'</title></circle>').join('')+'</svg>'+
      '<div style="overflow:auto;max-height:24rem"><table class="sx-table"><thead><tr>'+output[0].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+
      visible.map(e=>'<tr>'+output[e.i+1].map((v,i)=>'<td>'+(i===1&&e.row?'<button data-front="'+e.i+'">'+v+'</button>':v?.toLocaleString('es-ES')??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
    node.onclick=e=>{
      const i=e.target.closest('[data-front]')?.dataset.front;
      if(i!=null)el('results').querySelectorAll('[data-pick]')[Array.from(cells.slice(0,+i)).filter(Boolean).length]?.click();
    };
    return output;
  };
  return Object.assign(render,{snapshot:()=>{
    const values=snapshot();
    if(elements.some(e=>!e.checkValidity()))throw Error('Revisa los criterios antes de guardar.');
    restore(values);return values;
  },restore});
}