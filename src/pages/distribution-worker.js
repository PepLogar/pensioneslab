import {collectLife,reconcile} from '../domain/generations.js';
import {checkGroups,fundLedger,annualSources,stocks,compact,impacts,search,maxPoints} from '../domain/experiments.js';
import {inspect,episodeAnchor} from '../domain/audits.js';
import {simulate} from '../simulation.js';
import {allocate,summarize} from '../domain/distribution.js';
import {validateConfig} from '../shared/default-config.js';

function stress(config,options){
  const grid=[];
  for(const w of [-.005,.005])for(const r of [-.01,.01]){
    const c=validateConfig({...config,realWageGrowth:Math.min(.04,Math.max(-.02,config.realWageGrowth+w)),
      realReturn:Math.min(.08,Math.max(-.05,config.realReturn+r))});
    const run=simulate(c,{distribution:true,horizonYear:Math.max(2070,options.year)});
    const rows=allocate(run,{...options,draws:'1',trace:1}).years.at(-1).rows;
    const t=run.years.find(v=>v.year===options.year);
    const low=summarize(rows.filter(v=>v.origin<=3&&v.last));
    grid.push([100*w,100*r,100*c.realWageGrowth,100*c.realReturn,t.averagePensionAnnual/12,
      low.pension,low.below,t.fundedAssets/1e6,t.debtGDP]);
  }
  return grid;
}
self.onmessage=({data:{configs,options,resume,restored,preview}})=>{
 try{
  const cache=new Map(),bases=resume?.bases??[];
  const records=resume?null:configs.map((config,i)=>{
   self.postMessage({step:i+1});
   const key=JSON.stringify(config);
   if(!cache.has(key)){
    if(options.year>2070&&config.europop2023)throw Error('El horizonte posterior a 2070 requiere EUROPOP2025 en ambos casos.');
    const run=simulate(config,{distribution:true,horizonYear:Math.max(2070,options.year)});
    const record=allocate(run,options);
    const end=run.years.find(t=>t.year===options.year);
    record.national=[end.debtGDP,end.totalPublicRevenue>0?100*end.interest/end.totalPublicRevenue:null,end.structuralPensionGap/1e6,run.years.filter(t=>t.year>=2027&&t.year<=options.year).reduce((s,t)=>s+t.fundedContributions,0)/1e6,...stocks(end).map(v=>v==null?null:v/1e6)];
    record.reserves=run.years.filter(t=>t.year>=2027&&t.year<=options.year).map(t=>fundLedger(t,config.system));
    record.savings=run.years.slice(1).filter(t=>t.year<=options.year).map((t,j)=>annualSources(t,run.years[j],config.system));
    record.poolAudit=run.years.filter(t=>t.year>=2027&&t.year<=options.year).map(t=>{
     const [own,pool]=stocks(t);
     const residual=t.fundedAssetsStart+t.fundedContributions+t.fundedExtraContributions+t.fundedInvestmentReturn-t.fundedBenefits-t.fundedBequests-t.fundedRestructuringLoss-t.fundedAssets;
     return [t.year,...[t.fundedAssetsStart,t.fundedContributions,t.fundedExtraContributions,t.fundedInvestmentReturn,t.fundedBenefits,t.fundedBequests,t.fundedRestructuringLoss,t.fundedAssets,own,pool,t.fundedPooledBalances??0,t.fundedMortalityCredits,residual,t.fundedAssets-own-pool].map(v=>Number.isFinite(v)?v/1e6:null)];
    });
    record.perimeter=reconcile(record.years,run);
    record.lifetime=collectLife(record.years,options);
    inspect(run,record,config,{...options,episode:'off',screening:'no'},simulate,validateConfig);
    if(options.stress==='grid')record.grid=stress(config,options);
    cache.set(key,{record,base:compact(run)});
   }
   bases.push(cache.get(key).base);
   return cache.get(key).record;
  });
  const tables=impacts(bases,[],options);
  if(options.screening!=='yes'&&options.episode==='off'&&options.axis==='off')return self.postMessage({records,tables});
  const anchorYear=resume?resume.anchorYear:episodeAnchor(options,records[1]);
  if(!resume)self.postMessage({central:records,tables,bases,anchorYear});
  if(options.episode!=='off'&&anchorYear==null)throw Error('Falta el año de referencia. Elige un año natural o activa el seguimiento de carreras.');
  if(preview)return;
  const started=performance.now(),results=new Map(resume?.entries??restored??[]);
  const previous=results.size,priorKeys=new Set(results.keys()),used=new Set();let done=0;
  const total=configs.reduce((n,c)=>n+(options.screening==='yes'?(c.riskModel==='european-linear'?10:8):0)+(options.episode==='off'?0:options.split==='yes'&&options.joint==='yes'?4:1),0)+(options.axis==='off'?0:2*maxPoints(options));
  function evaluate(i,cfg,rt,label){
   const grouped=label==='Umbral'&&options.target.startsWith('life');
   const key=JSON.stringify([cfg,rt,options.year,grouped?[options.band,options.jointBands]:null,label]);
   if(!results.has(key)){
    self.postMessage({progress:{i,done,total,label,elapsed:performance.now()-started}});
    const full=simulate(cfg,{...rt,distribution:true,horizonYear:Math.max(2070,options.year)});
    const run=compact(full);
    if(grouped)run.groups=checkGroups(collectLife(allocate(full,{...options,draws:'1',trace:1}).years,options,false),options);
    results.set(key,run);
    self.postMessage({checkpoint:[key,run]});
   }else if(priorKeys.has(key))used.add(key);
   done++;
   return results.get(key);
  }
  const experiments=[];
  const extra=configs.map((config,i)=>{
   const r={years:[]},modes={};
   const solve=(cfg,rt,label)=>{
    const run=evaluate(i,cfg,rt,label);
    if(rt){
     const years=Object.keys(rt.returnShocks);
     modes.start=+years[0];
     modes[rt.joint?'Combinado':'Cartera']=run;
     if(rt.joint&&options.split==='yes'){
      const zero=Object.fromEntries(years.map(y=>[y,0]));
      modes.Cartera=evaluate(i,cfg,{...rt,joint:false},'Cartera');
      modes.Empleo=evaluate(i,cfg,{returnShocks:zero,channel:'labour'},'Empleo');
      modes.Financiación=evaluate(i,cfg,{returnShocks:zero,channel:'finance'},'Financiación');
     }
    }
    return run;
   };
   inspect(bases[i],r,config,{...options,anchorYear,extraOnly:true},solve,validateConfig);
   experiments.push(modes);
   return {timeline:r.timeline,runs:r.runs};
  });
  const reports=impacts(bases,experiments,options);
  if(options.axis!=='off'){
   // Reuse cached values without promoting them to a new refinement grid.
   reports.Umbrales=search(options,configs,(cfg,i)=>evaluate(i,validateConfig(cfg),undefined,'Umbral'),reports);
  }
  const outside=extra[0].timeline.filter(v=>v[3]==='Fuera del periodo').length;
  self.postMessage({extra,tables:reports,elapsed:performance.now()-started,previous,computed:results.size-previous,done,hits:used.size,unused:previous-used.size,total,outside,span:extra[0].timeline.length});
 }catch(e){self.postMessage({error:e.message});}
};
