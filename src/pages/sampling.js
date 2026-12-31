import {riskCharts} from './risk-charts.js';
const algorithm='riesgo-vital-v2';
export function setupSampling(el,inputs,table,escape){
  const form=el('samples'),status=el('sampleStatus');
  let worker=null,book=null,previous=null;
  const fields=Array.from(form.elements).filter(f=>f.name);
  const parse=f=>f.type==='number'||f.name==='count'?Number(f.value):f.value;
  const read=()=>Object.fromEntries(fields.map(f=>[f.name,parse(f)]));
  const defaults=read();
  const visibility=()=>{
    for(const key of ['market','strategy'])for(const node of form.querySelectorAll('[data-'+key+'-options]'))
      node.hidden=!node.getAttribute('data-'+key+'-options').split(' ').includes(read()[key]);
  };
  visibility();
  const prepare=(saved,items)=>{
    if(!saved)return ()=>{};
    const old=saved.method==='calendario-lognormal-v1';
    const keys=['count','volatility','seed','age','stage','goal','base'];
    if(!saved.params||(old?!keys.every(k=>Object.hasOwn(saved.params,k))||Object.keys(saved.params).length!==7:
      saved.method!==algorithm||Object.keys(saved.params).length!==fields.length))throw Error('Método de muestreo incompatible.');
    const params=old?{...defaults,...saved.params}:saved.params;
    for(const f of fields){
      const x=f.cloneNode(true);x.value=params[f.name];
      if(!x.value||!x.checkValidity()||parse(x)!==params[f.name])throw Error('Revisa el campo '+f.name+' del muestreo.');
    }
    if(params.floor>params.ceiling||items.some(c=>c.end>params.age))throw Error('Revisa la edad final y los límites de retirada.');
    return ()=>{
      for(const f of fields)f.value=params[f.name];
      visibility();status.textContent='Parámetros recuperados. Pulsa Simular para repetir el experimento.';
    };
  };
  const snapshot=()=>{
    if(!form.checkValidity())throw Error('Corrige los parámetros de muestreo antes de guardar.');
    const saved={method:algorithm,params:read()};
    prepare(saved,inputs());return saved;
  };
  const stale=()=>book?' Se conserva el último cálculo en pantalla y en Excel.':'';
  const stop=()=>{worker?.terminate();worker=null;};
  form.oninput=()=>{stop();visibility();status.textContent='Cambios sin calcular.'+stale();};
  el('sampleStop').onclick=()=>{stop();status.textContent='Cancelado.'+stale();};
  function show({data,sheets},c){
    const headers=['Carrera','Magnitud €','Objetivo cuenta €/mes','P5','P25','P50','P75','P95','Agotada %','Algún impago %','Agotada antes %','Pérdida neta % de casos','Capacidad base €/mes','Viabilidad','Sin capital %'];
    const stage=({both:'Ambas',work:'Trabajo',retired:'Cobro'})[c.stage];
    const key=JSON.stringify([inputs(),{...c,seed:null}]);
    if(previous?.key===key&&previous.seed!==c.seed){
      sheets.Semillas=[['Carrera','Estrategia','Semilla anterior','Semilla actual','Déficit anterior %','Déficit actual %','Cambio pp'],
        ...sheets.Suficiencia.slice(1).map((row,i)=>{
          const a=previous.risk[i],b=row[7];
          return [row[0],row[1],previous.seed,c.seed,a,b,a==null||b==null?null:b-a];
        })];
    }
    previous={key,seed:c.seed,risk:sheets.Suficiencia.slice(1).map(row=>row[7])};
    sheets.Parametros.push(['Método',algorithm]);
    sheets.Trayectorias=[[...headers,'Trayectorias','Semilla','Volatilidad %','Edad','Etapa','Meta €/mes','Renta externa €/mes','Método'],
      ...data.map(r=>[...r,c.count,c.seed,c.volatility,c.age,stage,c.goal,c.base,algorithm])];
    const visible=(rows)=>table(rows[0],rows.slice(1).map(r=>r.map(v=>typeof v==='string'?escape(v):v)));
    const names={Semillas:'Comparación con la semilla anterior',Suficiencia:'Ingresos y brechas',Estrategias:'Cobros, legado y saldo',Comparacion:'Comparación emparejada',Precision:'Precisión de la frecuencia de déficit',Supervivencia:'Supervivencia e ingresos por edad',RiesgoEdad:'Saldo por edad',Crisis:'Calendario de crisis',Parametros:'Parámetros del último cálculo',Trayectorias:'Cuenta fija si se vive hasta el final · solo plazo contratado'};
    el('sampleRows').innerHTML='<p>'+c.count+' trayectorias · semilla '+c.seed+' · hasta '+c.age+' años · '+stage+' · '+(c.scope==='life'?'necesidades hasta el final':'necesidades durante el plazo')+' · '+({fixed:'edad fija',joint:'fallecimiento simulado',weighted:'ponderación actuarial'})[c.mortality]+'</p>'+
      '<h4>Ingresos y brechas</h4>'+visible(sheets.Suficiencia)+riskCharts(sheets,escape)+
      Object.entries(names).filter(([k])=>k!=='Suficiencia'&&sheets[k]?.length>1).map(([k,label])=>'<details><summary>'+label+'</summary>'+visible(sheets[k])+'</details>').join('');
    book=sheets;status.textContent='Simulación terminada. Incluida en el Excel de carreras.';
  }
  form.onsubmit=e=>{
    e.preventDefault();stop();
    try{
      const cases=inputs(),params=snapshot().params;
      if(!cases.length)throw Error('Calcula al menos una carrera.');
      const w=new Worker(new URL('./retirement-worker.js',import.meta.url),{type:'module'});
      worker=w;status.textContent='Calculando…';
      w.onerror=()=>{if(worker===w){stop();status.textContent='No se pudo completar la simulación.'+stale();}};
      w.onmessage=({data})=>{
        if(w!==worker)return;
        if(data.n){status.textContent=data.n+' de '+params.count;return;}
        stop();
        if(data.error)status.textContent=data.error+stale();
        else show(data.result,params);
      };
      w.postMessage({cases,params});
    }catch(error){stop();status.textContent=error.message+stale();}
  };
  return {snapshot,prepare,reset(){stop();previous=null;book=null;el('sampleRows').replaceChildren();status.textContent='';},
    sheets:()=>book??{}};
}