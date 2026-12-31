export function frontier(entries,criteria){
  const valid=entries.filter(e=>criteria.length&&criteria.every(([k])=>Number.isFinite(e.row?.[k])));
  const dominates=(a,b)=>criteria.every(([k,d])=>(a.row[k]-b.row[k])*d>=0)&&
    criteria.some(([k,d])=>(a.row[k]-b.row[k])*d>0);
  return entries.map(e=>{
    if(!valid.includes(e))return {...e,state:e.row?'Sin datos suficientes':'Pendiente'};
    const better=valid.find(a=>dominates(a,e));
    const peers=valid.filter(a=>a!==e&&criteria.every(([k])=>a.row[k]===e.row[k]));
    return {...e,state:better?'Dominada':'Frontera',by:better?.name,peers:peers.map(a=>a.name).join(', ')};
  });
}
export function periodMetrics(rows,from,to,control,limits,hold=1){
  if(!rows)return null;
  const years=Array.from({length:to-from+1},(_,i)=>i+from),series=years.map(y=>rows[y]);
  if(!series.length||series.some(r=>!r))return null;
  const out={...series.at(-1)};
  const reduce=(key,fn)=>series.every(r=>Number.isFinite(r[key]))?fn(series.map(r=>r[key])):null;
  const sum=v=>v.reduce((a,b)=>a+b,0);
  for(const k of ['pension','public','excludingExtra','coverage','eligible','top10'])out[k]=reduce(k,v=>sum(v)/v.length);
  for(const k of ['years','burden','debt'])out[k]=reduce(k,v=>Math.max(...v));
  const exposure=reduce('retirees',sum);
  out.weighted=exposure>0&&out.pension!=null?sum(series.map(r=>r.pension*r.retirees))/exposure:null;
  out.minimum=reduce('pension',v=>Math.min(...v));
  for(const k of ['benefits','extraFlow','flow'])out[k]=reduce(k,sum);
  out.duration=years.filter(y=>y>2026&&(rows[y].debt>limits.maxDebtGDP||rows[y].gapRatio>limits.maxPensionGapGDP||(rows[y].ratio!=null&&rows[y].ratio<limits.minReplacementRate))).length;
  out.firstBack=out.stableBack=null;
  out.relapse=out.stableEnd=out.confirmed=null;
  if(control){
    const dates=rows[from-1]?[from-1,...years]:years;
    const worse=y=>rows[y].debtReal-control[y].debtReal>1e-8;
    const first=dates.find(worse);
    const back=years.filter(y=>y>first&&!worse(y));
    out.firstBack=back[0]??null;
    out.stableBack=back.find(y=>years.every(t=>t<y||!worse(t)))??null;
    const horizon=Math.min(2070,Math.max(...Object.keys(rows).map(Number)),Math.max(...Object.keys(control).map(Number)));
    const future=Array.from({length:horizon-from+1},(_,i)=>from+i);
    out.relapse=future.find(y=>out.firstBack!=null&&y>out.firstBack&&worse(y))??null;
    out.stableEnd=back.find(y=>future.every(t=>t<y||!worse(t)))??null;
    out.confirmed=back.find(y=>y+hold-1<=to&&years.every(t=>t<y||t>=y+hold||!worse(t)))??null;
    out.recoveryStatus=!first?'Sin exceso en la ventana y su apertura':out.stableBack?'Recuperada hasta '+to:out.firstBack?'Recaída':'Sin recuperación';
  }
  return out;
}
