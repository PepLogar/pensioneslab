// A missing observation matters only if it can change the event.
export function anchor(rows,o,key){
 if(key==='exit'){
  const last=rows.findLast(v=>v.h>0&&v.year<=o.birth+o.leave);
  if(!last||o.year<=o.birth+o.leave)return {error:'Fin laboral sin confirmar'};
  const rest=rows.filter(v=>v.year>last.year&&v.year<=o.birth+o.leave);
  return rest.some(v=>v.h==null)||rest.length!==o.birth+o.leave-last.year?
   {error:'Laguna tras el último empleo'}:{year:last.year+1};
 }
 let previous=null;
 for(const v of rows){
  if(previous!=null&&v.year!==previous+1)return {error:'Laguna antes del hito'};
  const pay=key==='public'?v.pub:key==='private'?v.priv:
   v.pub>0||v.priv>0?1:v.pension;
  if(!(key==='full'&&v.h>0)){
   if(pay==null||key==='full'&&pay>0&&v.h==null)return {error:'Laguna antes del hito'};
   if(pay>0)return previous==null?{error:'Inicio no identificable'}:{year:v.year};
  }
  previous=v.year;
 }
 return {error:({full:'Sin pensión sin empleo',public:'Sin cobro público observado',private:'Sin cobro privado observado'})[key]??'Sin primer cobro observado'};
}
