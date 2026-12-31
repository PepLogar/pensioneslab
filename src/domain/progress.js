// Separate from personal scenarios. Digest detects accidental corruption only.
import {checkYear,checkPublic,checkGroups} from './experiments.js';
import {screeningSteps} from './audits.js';
import {validateConfig} from '../shared/default-config.js';
const required='fundedInvestmentReturn fundedAssetsStart fundedContributions fundedExtraContributions lafferOutput crisisHours combinedHours publicPensionContributions publicBenefits fundedBenefits primaryBalance workers structuralPensionGap publicRetirementBenefits otherPensionBenefits'.split(' ');
async function digest(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function pack(query,entries,automatic=false){
 const payload=JSON.parse(JSON.stringify({query,entries,...(automatic?{automatic:true}:{}),at:new Date().toISOString()}));
 return {kind:'progreso-distribucion',payload,checksum:await digest(payload)};
}
export async function unpack(file,method,source,partial=false){
 const {payload,checksum}=file;
 if(!payload||checksum!==await digest(payload))throw Error('Progreso dañado. No se ha cargado.');
 const {query,entries}=payload;
 if(query.method!==method||query.format!==(method==='actuarial-4.2.39'?8:method==='actuarial-4.2.40'?9:method==='actuarial-4.2.41'?10:method==='actuarial-4.2.42'?11:method==='actuarial-4.2.43'?12:method==='actuarial-4.2.44'?13:method==='actuarial-4.2.45'?14:method==='actuarial-4.2.46'?15:method==='actuarial-4.2.47'?16:method==='actuarial-4.2.48'?17:method==='actuarial-4.2.49'?18:method==='actuarial-4.2.50'?19:method==='actuarial-4.2.51'?20:method==='actuarial-4.2.52'?21:method==='actuarial-4.2.53'?22:method==='actuarial-4.2.54'?23:method==='actuarial-4.2.55'?24:method==='actuarial-4.2.56'?25:method==='actuarial-4.2.57'?26:method==='actuarial-4.2.58'?27:method==='actuarial-4.2.59'?28:29)||JSON.stringify(query.source)!==JSON.stringify(source))throw Error('Método o fuentes distintos. Abre la consulta JSON para recalcular.');
 if(!Array.isArray(entries)||entries.length>250||new Map(entries).size!==entries.length)throw Error('Lista de evaluaciones incompatible.');
 const accepted=[],errors=[];
 for(const entry of entries){
  try{
  const [key,run]=entry;
  if(query.format>=13){
   const [cfg,rt,,band,label]=JSON.parse(key),o=query.settings;
   const axes=['realReturn','realWageGrowth','realInterestRate','riskPremiumAt10pp'];
   const threshold=label==='Umbral';
   const screening=axes.includes(label)||label==='Pendiente europea';
   if(query.format>=14){
    if(screening&&!query.configs.some(c=>Array.from(screeningSteps(c,validateConfig)).some(step=>step.cfg&&step.k===label&&JSON.stringify(step.cfg)===JSON.stringify(cfg))))throw Error('Fuera del recorrido de sensibilidad.');
    if(!threshold&&band)throw Error('Agrupación ajena al ensayo.');
    if(!threshold&&!screening&&label!=='Episodio'&&(o.split!=='yes'||o.joint!=='yes'))throw Error('Canal no solicitado.');
    if(run.years.some(t=>t.year>2026&&(required.some(k=>!Number.isFinite(t[k]))||Math.min(t.individual,t.collective,t.fundedAssets)<-Math.max(.05,Math.abs(t.fundedAssets)*1e-9))))throw Error('Flujos incompletos o saldo negativo.');
   }
   const allowed=threshold?[o.axis]:screening?axes:[];
   const same=c=>Object.keys({...c,...cfg}).every(k=>allowed.includes(k)||JSON.stringify(c[k])===JSON.stringify(cfg[k]));
   if(!query.configs.some(same))throw Error('Configuración distinta.');
   if(threshold){
    const x=cfg[o.axis]*100;
    if(rt||!axes.includes(o.axis)||!Number.isFinite(x)||x<o.left-1e-9||x>o.right+1e-9)throw Error('Nivel fuera de intervalo.');
    if(o.target.startsWith('life')){
     const ids=[String(o.birth)];
     if(query.format>=20&&o.focusGroup)ids.push(o.focusGroup);
     if(o.band)ids.push(o.birth+'/'+o.band);
     if(o.jointBands==='yes')for(let d=1;d<=10;d++)ids.push(o.birth+'/'+d);
     if(!band||ids.some(id=>!run.groups?.[id]))throw Error('Faltan grupos solicitados.');
    }else if(band)throw Error('Tipo de indicador incompatible.');
   }else if(screening?o.screening!=='yes'||rt:!['Episodio','Cartera','Empleo','Financiación'].includes(label)||!rt||o.episode==='off')throw Error('Ensayo incompatible.');
  }
  if(query.format>=12){
   const [cfg,,year,band]=JSON.parse(key),o=query.settings;
   if(!cfg||year!==o.year||!query.configs.some(c=>c.system===cfg.system)||band&&(band[0]!==o.band||band[1]!==o.jointBands||!run?.groups))throw Error('Evaluación ajena a la consulta. Recupera solo los parámetros.');
   if(run?.years?.some(t=>t.year>2026&&(!Number.isFinite(t.individual)||!Number.isFinite(t.collective)||Math.abs(t.individual+t.collective-t.fundedAssets)>Math.max(.05,Math.abs(t.fundedAssets)*1e-9))))throw Error('Saldos de cierre incompatibles.');
  }
  if(run?.groups&&Object.values(run.groups).some(v=>!Array.isArray(v)||v.length!==(method==='actuarial-4.2.40'?3:query.format>=21?17:query.format>=20?15:query.format>=19?12:5)||v.some(x=>x!=null&&!Number.isFinite(x))))throw Error('Serie generacional incompleta.');
  if(typeof key!=='string'||!Array.isArray(run?.years)||run.years.length!==Math.max(2070,query.settings.year)-2025||
   run.years.some((t,i)=>t.year!==2026+i||!['averagePensionAnnual','fundedAssets','debtGDP','interest','debt','totalPublicRevenue'].every(k=>Number.isFinite(t[k]))||
    Object.values(t).some(v=>v!=null&&!Number.isFinite(v))))throw Error('Serie económica incompleta.');
  if(query.format>=17){
   const [cfg]=JSON.parse(key);
   for(let i=1;i<run.years.length;i++)checkYear(run.years[i],run.years[i-1],cfg.system);
  }
  if(query.format>=18){
   for(const t of run.years.slice(1))checkPublic(t);
   if(run.groups){
    if(query.format>=21&&!Number.isFinite(query.settings.discount))throw Error('Falta el descuento del ensayo.');
    checkGroups(run.groups,query.format>=21?{...query.settings,legacyPrior:query.format===21}:{});
   }
  }
  accepted.push(entry);
  }catch(e){if(!partial)throw e;errors.push(e.message);}
 }
 return partial?{...payload,entries:accepted,errors}:payload;
}
// A view-only file and a local copy with a different view do not make a complete copy.
export function copyStatus(plan,view,count,copies){
 const same=c=>c&&c.plan===plan&&c.view===view;
 const complete=c=>same(c)&&c.count>=count;
 const file=copies.file;
 return {protected:Object.values(copies).some(complete),
   viewSaved:Object.values(copies).some(same),
   pendingExport:Math.max(0,count-(file?.plan===plan?file.count:0))};
}
export async function localProgress(action,data,key='ultimo',expected){
 let rotate=false;
 if(action==='put'){
  const previous=await localProgress('get',null,key);
  if(expected===undefined)expected=previous?.checksum??null;
  if(previous?.payload&&previous.kind==='progreso-distribucion'){
   try{
    const q=previous.payload.query;
    await unpack(previous,q.method,q.source);
    // The first checkpoint pins the last explicit save until the next manual save.
    rotate=!previous.payload.automatic;
   }catch{/* Preserve the last readable backup. */}
  }
 }
 const db=await new Promise((ok,fail)=>{
  const req=indexedDB.open('pensiones-lab-distribucion',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('ensayos');
  req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
 });
 try{
  return await new Promise((ok,fail)=>{
   const tx=db.transaction('ensayos',['get','list','backup'].includes(action)?'readonly':'readwrite');
   const s=tx.objectStore('ensayos'),backup=['anterior',key];
   const req=action==='list'?s.getAllKeys():s.get(action==='backup'?backup:key);
   let conflict=false;
   req.onsuccess=()=>{
    if(action!=='put'&&action!=='delete')return;
    const old=req.result;
    if(expected!==undefined&&(old?.checksum??null)!==expected){conflict=true;tx.abort();return;}
    if(action==='delete'){s.delete(key);s.delete(backup);return;}
    if(old&&rotate)s.put(old,backup);
    s.put(data,key);
   };
   tx.oncomplete=()=>ok(action==='list'?req.result.filter(k=>typeof k==='string'):req.result);
   tx.onabort=()=>fail(conflict?Error('Otra pestaña cambió el progreso. Guarda con otro nombre.'):tx.error??Error('Operación interrumpida.'));
  });
 }finally{db.close();}
}
