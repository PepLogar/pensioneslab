import {householdTracks} from '../domain/disposable.js';
import {simulate} from '../simulation.js';
import {allocate} from '../domain/distribution.js';
import {riskPool,riskHeader,summarize,compareGroups,detailHeader,impactHeader} from '../domain/household-risk.js';

self.onmessage=({data:{configs,options,cut,timelines}})=>{
 try{
  const births=options.riskBirths==='auto'?[1965,1975,1985,1995,2005,2010,options.birth]:options.riskBirths.split(',').map(Number);
  const header=h=>[...h,'Trayectoria'];
  const rows=[header(riskHeader)],details=[header(detailHeader)],impact=[header(impactHeader)],first=new Map();
  configs.forEach((config,i)=>{
   const run=simulate(config,{distribution:true,horizonYear:Math.max(2070,options.year)});
   const label=i?'Referencia':'Alternativa';
   for(const birth of [...new Set(births)].sort((a,b)=>a-b)){
    self.postMessage({step:label+' · '+birth});
    const o={...options,birth};
    const {careers}=allocate(run,o,true);
    for(const [name,settings] of householdTracks(o)){
     const key=birth+name,pool=riskPool(careers,settings,cut,timelines[i]);
     const add=(dest,data)=>data.forEach(row=>dest.push([...row,name]));
     add(rows,summarize(pool,settings,cut,label));
     if(i){
      const samples=[],groups=[];
      add(rows,compareGroups(first.get(key),pool,settings,cut,samples,groups));
      add(details,samples);add(impact,groups);first.delete(key);
     }else first.set(key,pool);
    }
   }
  });
  self.postMessage({rows,details,impact});
 }catch(e){self.postMessage({error:e.message});}
};
