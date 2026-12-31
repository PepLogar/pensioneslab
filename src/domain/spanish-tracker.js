import { EDITION } from '../../data/unemployment-es-2026.js';
import { allowance, base30, career, profiles, startJob, workMonths, recentEnough } from './spanish-benefits.js';
import { resizeVintages } from './unemployment.js';

// One unit is one equivalent of exposed work per year. Within a group the
// birth mix is that year's eligible population, not a closed panel of people.
export function emptySpanish() {
  return { edition:EDITION, contributory:0, subsidy:0, uncovered:0, benefits:0, subsidies:0,
    cae:0, caeWorkers:0, caeBase:0, partLoss:0, restored:0, firstJob:0, relost:0,
    outOfBenefit:0, outOfSubsidy:0, enteringSubsidy:0, entryYears:0, inactiveFirst:0, retirementSample:0, shortCareer:0, seniorLate:0,
    senior:0, short:0, exhausted:0, seniorAid:0, shortAid:0, exhaustedAid:0,
    opened:0, resumed:0, continued:0, firstEntry:0, inactive:0, seeking:0, partTime:0,
    employee:0, agency:0, insuredBase:0, seniorBase:0, sepe:0, consolidated:0,
    netProxy:0, lostPay:0, replaced:null, annualRights:0 };
}

export function spanishAccount(policy, eligible) {
  const account = emptySpanish();
  for (const [k,v] of Object.entries(policy.perEligible)) account[k] = v * eligible;
  account.replaced = account.lostPay ? (account.benefits + account.subsidies)/account.lostPay : null;
  return account;
}

// Split a vintage only where an actual vacancy starts or ends. A restored
// vintage shrinks proportionally. Keep the working share first as in workPath.
function allocation(v, fraction, part) {
  const groups = v.groups ??= [{size:1-part},{size:part,partial:true}].filter(g=>g.size>0)
    .map(g=>({...g,hired:false,people:{}}));
  for(const partial of [false,true]) allocate(groups,fraction,partial);
  return groups;
}
function allocate(groups,fraction,partial) {
  const selected=groups.filter(g=>!!g.partial===partial);
  const target=fraction*selected.reduce((sum,g)=>sum+g.size,0);
  let change = target - selected.reduce((n,g)=>n + (g.hired ? g.size : 0),0);
  for (const g of selected.reverse()) {
    if (Math.abs(change) < 1e-12) break;
    if (g.hired === (change>0)) continue;
    const take = Math.min(g.size,Math.abs(change));
    if (g.size-take > 1e-12) {
      groups.push({ ...g, size:g.size-take, people:structuredClone(g.people) });
      g.size = take;
    }
    g.hired = change>0;
    change += g.hired ? -take : take;
  }
}

export function spanishTracker(s, initialWage, priorWage) {
  const manual = [], established=profiles(s), entering=profiles(s,true);
  let previousBase = base30 * s.esPay/100 * s.esHours/100 * (priorWage ?? initialWage)/initialWage;
  return (year, queues, business, state, publicShare, row, factor) => {
    const {edition, replaced, ...out} = emptySpanish();
    const protectedBase = {};
    const base = base30 * s.esPay/100 * s.esHours/100 * row.wage / initialWage * factor;
    const population = Object.entries(row.exposureByBirth).filter(([,n])=>n>0);
    function account(v, group, weight, relative, restored=false) {
      const size = v.size*weight*group.size;
      if (!size) return;
      const employed=restored||group.hired;
      const factorHours=group.partial && !restored ? s.esPartHours/100 : 1;
      if (restored) out.restored+=size;
      if (group.hired && group.partial && !restored) {
        out.partTime+=size;
        out.partLoss+=size*(1-factorHours);
      }
      for (const [birth, count] of population) {
        const age = year - Number(birth), share = size*count/row.eligibleWorkers;
        // No prior history can be borrowed from an earlier occupant of
        // these hours. Use the actual entry age of the cohort model.
        const first = row.entryAge ?? 18;
        const entrants = age <= first || year > v.year;
        const cases = group.people[birth] ??= (entrants ? entering : established)
          .map(p=>{
            // A new displacement takes the history of the job actually worked
            // since 2027. A new entrant into an older vintage inherits nothing.
            const years=entrants?0:Math.min(year-2027,Math.max(0,age-first));
            const c=career(p,age-years,previousBase,s.esHours,first);
            if(years>0) workMonths(c,years*12,previousBase,s.esHours);
            return c;
          });
        const firstJob=cases[0].entrant && !cases[0].worked;
        if(firstJob) out[employed?'firstJob':'firstEntry']+=share;
        if (!employed && cases[0].returned && cases[0].onJob) out.relost+=share;
        if (!employed) out.lostPay += share * row.wage * factor;
        function contributions(c,a,n) {
          if(!a.base) return;
          protectedBase[birth]=(protectedBase[birth]??0)+size*c.weight*a.base;
          out.employee+=n*a.employee;
          out.agency+=n*a.agency;
        }
        for(const c of cases) {
          const n=share*c.weight;
          if (employed) {
            c.returned=true;
            const payments=startJob(c,age,base*relative*factorHours,s.esHours*factorHours,
              !restored && s.esCae===1,row.wage*factor*relative*factorHours/12);
            for(const a of payments) {
              out.cae+=n*a.amount;
              out.caeBase+=n*a.base;
              out.caeWorkers+=n/12;
              contributions(c,a,n);
            }
          } else {
            if(firstJob) out.entryYears+=n*(age-first+1);
            for(let m=0;m<12;m++) {
              const a=allowance(c,age,s.esActivity);
              if(a.event) out[a.event]+=n;
              if(a.kind==='contributory') {
                if(!c.left) out.outOfBenefit+=n;
                out.contributory+=n/12;
                out.benefits+=n*a.amount;
                out.insuredBase+=n*a.base;
              } else if(a.kind==='uncovered') {
                out.uncovered+=n/12;
                out.inactive+=n*a.inactive/12;
                if(firstJob) out.inactiveFirst+=n*a.inactive/12;
              } else {
                if(a.kind==='senior'?c.seniorUsed===1:c.aidUsed===1) out.enteringSubsidy+=n;
                if(a.kind!=='senior' && !c.aidLeft) out.outOfSubsidy+=n;
                out.subsidy+=n/12;
                out[a.kind]+=n/12;
                out.subsidies+=n*a.amount;
                out[a.kind+'Aid']+=n*a.amount;
                out.seniorBase+=n*a.base;
                if(a.kind==='senior' && c.late) out.seniorLate+=n/12;
              }
              contributions(c,a,n);
            }
          }
          if(age===s.retirementAge-1) {
            out.retirementSample+=n;
            if(c.pensionMonths<180 || !recentEnough(c)) out.shortCareer+=n;
          }
        }
      }
      // A person who retires cannot return to this exposure with stale rights.
      for (const birth in group.people) if (!row.exposureByBirth[birth]) delete group.people[birth];
    }
    function sector(queue, part, weight, office) {
      const canHire = v => year-v.year >= s.wait && year-v.year < s.wait+s.duration;
      const pool = queue.reduce((n,v)=>canHire(v) ? n+v.size : n,0);
      const relative = office ? (year<s.autonomy ? s.assistedWage : s.manualWage) : s.wage;
      for (const v of queue) {
        const fraction = pool && canHire(v) ? Math.min(1,part.hired/pool) : 0;
        for (const group of allocation(v,fraction,s.esPart/100)) account(v,group,weight,relative/100);
      }
      for (const v of queue.restored??[]) for(const group of v.groups)
        account(v,group,weight,1,true);
    }
    sector(queues[0],business,1-publicShare,s.schedule==='stages');
    sector(queues[1],state,publicShare,false);
    if (s.schedule==='stages') {
      resizeVintages(manual,year,business.robots);
      sector(manual,{hired:0},1-publicShare,false);
    }
    previousBase = base;
    const displaced = (business.level-business.hired)*(1-publicShare)+(state.level-state.hired)*publicShare;
    if (Math.abs(out.contributory+out.subsidy+out.uncovered-displaced)>1e-9)
      throw new Error('No cuadra el empleo equivalente en '+year);
    out.seeking = displaced-out.inactive;
    out.sepe = out.benefits+out.subsidies+out.cae+out.agency;
    out.consolidated = out.benefits+out.subsidies+out.cae-out.employee;
    out.netProxy = out.consolidated*(1-s.householdTax/100);
    return { edition, protectedBase, perEligible:out };
  };
}
