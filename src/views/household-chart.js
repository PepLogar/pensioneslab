import { cashSummary, monthlyDetails } from '../domain/automation-savings.js';
// Monthly solvency is evaluated from the cash ledger, never from the
// annual average. Stocks and monthly flows have independent scales.
const num=new Intl.NumberFormat('es-ES',{maximumFractionDigits:0,useGrouping:'always'});
const money=n=>Number.isFinite(n)?num.format(n)+' €':'—';
const codes={G:['#177461','Cubierto'],B:['#4485cd','Desfase'],A:['#e8c344','Usa ahorro'],O:['#e37b20','Reserva baja'],R:['#c04347','Falta dinero'],X:['#d6dee2','Sin dato']};
const series=[['net','Ingreso neto','#1864a5'],['cost','Esenciales','#b2530c'],
  ['stock','Ahorro','#127565'],['other','Ahorro sin automatización','#727993'],['unpaid','Falta acumulada','#ba3943']];
const label=h=>h.birth+' · D'+h.decile+' · '+h.route;
const escape=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const stamp=(s,full)=>s?s.slice(5)+'/'+s.slice(0,4):full?'No ocurre':'Sin determinar';
const months=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const cents=n=>n.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
function detail(r,order,month) {
  const rows=monthlyDetails(r,order);
  if(!rows.length) return '<p>Sin saldo observable en este año.</p>';
  const labels=['Mes','Inicio','Ajuste real','Ingresos','Esenciales','Anticipo','Aplazado','Retirada neta','Ahorro añadido','Otros gastos','Falta','Cierre'];
  return `<details data-months ${month?'open':''}><summary>Detalle mensual de ${r.year} · € de 2026</summary>
    <p>Inicio + ajuste real + ingresos − esenciales − otros gastos + falta = cierre. Los anticipos y aplazamientos se resuelven al cobrar. El ajuste incluye precios, rendimiento y posibles pérdidas.</p>
    <div tabindex="0" role="region" aria-label="Detalle mensual en euros" class="at-table">
    <table><thead><tr>${labels.map(l=>'<th scope="col">'+l+'</th>').join('')}</tr></thead><tbody>
    ${rows.map(m=>`<tr ${month===m.month?'aria-current="true"':''}><th scope="row"><i style="background:${codes[m.code][0]}"></i>${months[m.month-1]} · ${codes[m.code][1]}</th>${[m.start,m.gain,m.income,m.expense,m.bridge,m.delayed,m.used,m.saved,m.optional,m.gap,m.balance].map(n=>'<td>'+cents(n)+'</td>').join('')}</tr>`).join('')}
    </tbody></table></div></details>`;
}

function pensionInfo(path) {
  const row=path.rows.find(r=>r.estimate);
  if(!row) return '<p>Sin cobro de pensión observable en el horizonte.</p>';
  const e=row.estimate, monthly=n=>n==null?'—':money(n/12);
  return `<details><summary>Pensión de ${row.year} · media ${monthly(e.averagePublic+e.averagePrivate)} · carrera ${monthly(e.annual)} al mes</summary>
    <p>Meses anteriores a 2027 · ${e.prior}. Trabajados después · ${e.worked}. Protegidos sin trabajar · ${e.protectedMonths}. Sin cotización · ${e.gaps}. Total cotizado · ${e.credited} meses.</p>
    <p>${e.meets?'Supera el filtro de meses.':e.excluded?'En esta variante se excluye el reparto al no superar el filtro.':'No supera el filtro de meses. El importe por carrera supone que se admite el derecho.'}
    ${e.known?'':'No hay base para atribuir todos los pilares.'} La renta, la residencia y las excepciones legales no se verifican.</p>
    <p>Importes brutos al mes antes del filtro · previos ${monthly(e.old)}, reparto nuevo ${monthly(e.current)}, nocional ${monthly(e.notional)}, capitalización ${monthly(e.funded)}. Complemento supuesto ${monthly(e.extra)}. Capital de referencia atribuido antes del retiro ${money(e.capital)}. No es ahorro líquido.</p></details>`;
}
function events(rows){
  const events=[];
  for(const [i,r] of rows.entries()){
    if(r.margin==null) continue;
    const prev=rows[i-1];
    if(r.robotStart && r.status!=='Pensión' && !events.some(e=>e.label==='Robots')) events.push({year:r.year,label:'Robots'});
    if(r.status==='Pensión'&&prev?.status!=='Pensión') events.push({year:r.year,label:'Jubilación'});
    else if(r.wage>0 && r.status!==prev?.status && r.status!=='Sin exposición')
      events.push({year:r.year,label:r.status});
    else if(r.exposed && !r.hired && (!prev?.exposed||prev?.hired)) events.push({year:r.year,label:'Sin empleo'});
    if(r.months?.some((m,k)=>!m.amount&&(k?r.months[k-1].amount:prev?.months?.at(-1)?.amount))) events.push({year:r.year,label:'Fin de ayuda'});
  }
  return events;
}

export function householdChart(homes,year) {
  if(!homes.length) return '';
  const pick=homes.findIndex(h=>h.birth===1990&&h.decile===5&&h.job&&h.exposed);
  const i=Math.max(0,pick);
  return `<article class="at-life" data-life>
    <h3>¿Hasta cuándo alcanza el ahorro?</h3>
    <p>Euros de 2026 · Compara el mismo hogar con y sin automatización. Los importes del hogar son ejemplos condicionados. Para la pensión se usa ${homes[i].basisLabel??'la media generacional'}.</p>
    <div class="at-life-tools">
      <label>Nacimiento <select data-birth>${[...new Set(homes.map(h=>h.birth))].map(y=>`<option ${homes[i].birth===y?'selected':''}>${y}</option>`).join('')}</select></label>
      <label>Decil salarial <select data-decile>${[...new Set(homes.map(h=>h.decile))].map(d=>`<option ${homes[i].decile===d?'selected':''}>${d}</option>`).join('')}</select></label>
    </div>
    <label>Trayectoria de ejemplo
      <select data-profile>${homes.map((h,j)=>`<option value="${j}" ${j===i?'selected':''}>${escape(label(h))}</option>`).join('')}</select>
    </label>
    <div class="at-life-tools">
      <select aria-label="Recorrido" data-path><option value="actual">Con automatización</option><option value="baseline">Sin automatización</option></select>
      <select aria-label="Fecha de cobro" data-order><option value="early">Cobro antes del pago</option><option value="late">Cobro posterior · pago estricto</option><option value="deferred">Pago aplazable hasta el cobro</option></select>
      <label>Año <input type="range" min="2027" max="2070" step="1" value="${year}" data-life-year></label>
    </div>
    <div data-plot>${drawHousehold(homes[i].actual,year,'early',homes[i].baseline)}</div>
    <p>Las líneas superiores son medias mensuales netas. El ahorro se mide en diciembre. Cada columna del mapa contiene doce meses, de enero a diciembre. Los gastos vencen el día 15 y los ingresos llegan el día 1 o el 28. El azul identifica anticipos repuestos al cobrar o pagos aplazados. El rojo suma lo que faltó al vencimiento elegido, aunque después haya ingresos. El naranja avisa cuando una retirada deja menos meses de reserva que el umbral elegido. Cada casilla abre el detalle de su mes. Una laguna interrumpe el saldo.</p>
  </article>`;
}

export function drawHousehold(path,year,order,other=null,month=null) {
  const summary=path.cash?.[order]??cashSummary(path.rows,order);
  const changes=events(path.rows);
  const overlay=other && other!==path;
  const tracks=series.map(a=>[...a]);
  if(overlay && path.isControl) tracks[3][1]='Ahorro con automatización';
  let cumulative=0;
  const values=path.rows.map((r,i)=>({...r,cost:r.margin==null||!Number.isFinite(r.expenses)?null:r.expenses/12,
    net:r.margin==null||![r.netPay,r.netAid].every(Number.isFinite)?null:r.netPay+r.netAid,other:overlay?other.rows[i]?.[order]?.balance:null,
    unpaid:r[order]?cumulative+=r[order].missing:null,
    stock:r[order]?.balance,heat:r[order]?.heat??'XXXXXXXXXXXX'}));
  const w=704, left=74, step=w/44, x=y=>left+(y-2027+.5)*step;
  const scale=top=> {
    const n=Math.max(1,top), unit=10**Math.floor(Math.log10(n));
    return Math.max(2,Math.ceil(n/unit*2)*unit/2);
  };
  const maxFlow=scale(Math.max(...values.flatMap(r=>[r.cost??0,r.net??0])));
  const maxStock=scale(Math.max(...values.flatMap(r=>[r.stock??0,r.other??0,r.unpaid??0])));
  const axis=(bottom,height,limit)=>[0,.5,1].map(f=>`<path d="M${left} ${bottom-height*f}h${w}" stroke="currentColor" opacity=".14"/>
    <text x="66" y="${bottom-height*f+4}" text-anchor="end">${num.format(f*limit)}</text>`).join('');
  const selected=values.find(r=>r.year===year);
  const lines=tracks.map(([key,title,color],i)=>{
    const stock=i>=2, bottom=stock?314:182, limit=stock?maxStock:maxFlow;
    let down=false,d='',dot='';
    for(const r of values) {
      if(!Number.isFinite(r[key])) {down=false;continue;}
      const y=bottom-r[key]/limit*(stock?82:150);
      d+=(down?'L':'M')+x(r.year)+' '+y.toFixed(2);
      down=true;
      if(r.year===year) dot=`<circle cx="${x(year)}" cy="${y}" r="4" fill="${color}" stroke="white"/>`;
    }
    return `<path fill="none" stroke="${color}" stroke-width="2.8" ${key==='cost'?'stroke-dasharray="6 4"':key==='other'?'stroke-dasharray="3 5"':''} d="${d}"><title>${title}</title></path>${dot}`;
  }).join('');
  const heat=values.map(r=>`<g>${[...r.heat].map((c,m)=>`<rect x="${x(r.year)-7.5}" y="${362+m*6}" width="15" data-month="${m+1}" data-period="${r.year}" height="5.6" fill="${codes[c][0]}"><title>${m+1}/${r.year} · ${codes[c][1]}</title></rect>`).join('')}</g>`).join('');
  const marks=[2027,2035,2040,2045,2050,2055,2060,2065,2070].map(y=>
    `<text x="${x(y)}" y="454" text-anchor="middle">${y}</text>`).join('');
  const m=selected?.[order];
  const status=!m?'Sin saldo observable':m.months?m.months+(m.months===1?' mes':' meses')+' sin cubrir · '+money(m.missing):
    m.drawn>1e-8?'Retira '+money(m.drawn)+' de ahorro':m.advance>1e-8||m.lateMonths?'Desfase resuelto al cobrar':'Gastos cubiertos';
  const ticks=[...new Set(changes.map(r=>r.year))].map(y=>
    `<path d="M${x(y)} 24V318" stroke="currentColor" opacity=".17" stroke-dasharray="2 3"/><circle cx="${x(y)}" cy="23" r="3" fill="currentColor"/>`).join('');
  const jump=changes.map(e=>`<button type="button" data-jump="${e.year}">${e.year} · ${escape(e.label)}</button>`).join('');
  return `<div class="at-life-focus" aria-live="polite"><strong>${year} · ${escape(selected?.status??'Sin dato')}</strong><span>${status}</span></div>
    <p>Trabajo o pensión ${money(selected?.netPay)} + ayudas ${money(selected?.netAid)} al mes · Saldo en diciembre ${money(selected?.stock)}.</p>
    <div class="at-life-legend">${tracks.filter(([k])=>overlay||k!=='other').map(([key,label,c])=>`<span style="--swatch:${c}">${label} <b>${money(selected?.[key])}</b></span>`).join('')}</div>
    <div class="at-life-scroll"><svg viewBox="0 0 806 466" role="img" aria-label="Ingresos y esenciales mensuales, saldo con y sin automatización, falta acumulada y mapa de cobertura por mes de 2027 a 2070" data-life-svg>
    <text x="74" y="16">Ingresos y gastos · €/mes</text>
    ${axis(182,150,maxFlow)}
    <text x="74" y="216">Ahorro y falta acumulada · €</text>${axis(314,82,maxStock)}
    <rect x="${x(year)-8}" y="24" width="16" height="294" fill="currentColor" opacity=".07"/>
    <path d="M${x(year)} 24V318" stroke="currentColor" stroke-dasharray="3 4" opacity=".55"/>${ticks}${lines}
    <text x="74" y="347">Cobertura mes a mes</text><text x="66" y="370" text-anchor="end">Ene</text>
    <text x="66" y="433" text-anchor="end">Dic</text>${heat}${marks}
    <rect pointer-events="none" x="${x(year)-8}" y="360" width="16" height="75" fill="none" stroke="currentColor" stroke-width="2"/>
    </svg></div>
    <div class="at-life-legend">${Object.values(codes).map(([color,label])=>`<span style="--swatch:${color}">${label}</span>`).join('')}</div>
    ${summary.complete?'':`<p class="at-gap" role="status">Saldo incompleto · ${summary.observedMonths} de ${summary.expectedMonths} meses. ${summary.lastKnown?'Último cierre observado en '+summary.lastKnown+'.':''} El total del periodo es desconocido.</p>`}
    <div class="at-life-focus"><span>Primera retirada <b>${stamp(summary.firstDraw,summary.complete)}</b></span><span>Primer agotamiento del ahorro <b>${stamp(summary.firstDepleted,summary.complete)}</b></span>
    <span>Primera falta <b>${stamp(summary.firstUnpaid,summary.complete)}</b></span><span>Meses sin cubrir <b>${summary.months??'—'}</b></span><span>Falta acumulada <b>${money(summary.missing)}</b></span></div>
    <div class="at-events">${jump}</div>
    ${detail(selected,order,month)}${pensionInfo(path)}`;
}

// This local inspection does not move the console clock or rerun the model.
export function bindHouseholdChart(output,households,state) {
  const root=output.querySelector('[data-life]');
  if(!root) return;
  const find=name=>root.querySelector('[data-'+name+']');
  const profile=find('profile'), path=find('path'), order=find('order'), year=find('life-year');
  const birth=find('birth'), decile=find('decile');
  function filter() {
    const matches=households.map((h,i)=>({h,i})).filter(({h})=>h.birth===+birth.value&&h.decile===+decile.value);
    const previous=+profile.value;
    profile.replaceChildren(...matches.map(({h,i})=>new Option(h.route,String(i),false,previous===i)));
    if(profile.selectedIndex<0) profile.selectedIndex=0;
  }
  if(state.profile!=null && households[state.profile]) {
    birth.value=households[state.profile].birth;
    decile.value=households[state.profile].decile;
    profile.value=state.profile;
    path.value=state.path;
    order.value=state.order;
  }
  function update(month=null){
    Object.assign(state,{profile:profile.value,path:path.value,order:order.value});
    const h=households[+profile.value];
    const other=path.value==='actual'?h.baseline:h.actual;
    find('plot').innerHTML=drawHousehold(h[path.value],+year.value,order.value,other,month);
  }
  filter();
  if(state.profile!=null) update();
  root.addEventListener('input',e=>{
    if(e.target===birth||e.target===decile) filter();
    update();
  });
  root.addEventListener('click',e=>{
    const marker=e.target.closest('[data-jump]');
    if(marker) {year.value=marker.dataset.jump;update();year.focus({preventScroll:true});return;}
    const cell=e.target.closest('[data-month]');
    if(cell) {
      year.value=cell.dataset.period;
      update(+cell.dataset.month);
      find('months')?.scrollIntoView({block:'nearest'});
      return;
    }
    const svg=e.target.closest('[data-life-svg]');
    if(!svg) return;
    const px=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
    year.value=2027+Math.floor((px-74)/16);
    update();
  });
}
