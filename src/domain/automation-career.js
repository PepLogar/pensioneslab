import { recentEnough } from './spanish-benefits.js';

// Conditional household estimate. Use payments and pillar weights from the same
// simulated generation. Never write these illustrative rights into the State.
export function careerAccount(person,birth,entry) {
  const prior=person.pensionMonths, possible=Math.max(0,2027-birth-entry)*12;
  const legacyShare=possible?Math.min(1,prior/possible):0;
  let worked=0, protectedMonths=0, gaps=0, protectedPay=0, capital=0;
  const own={payg:0,ndc:0,fund:0}, mean={payg:0,ndc:0,fund:0};
  let accessible=true;
  function accrue(t,g,wage,benefits,supplement) {
    const months=benefits?.filter(x=>x.base>0).length??0;
    const insured=[...(benefits??[]),...supplement].reduce((n,x)=>n+x.base,0);
    const isPaid=wage>0;
    worked+=isPaid?12:0;
    protectedMonths+=isPaid?0:months;
    gaps+=isPaid?0:12-months;
    protectedPay+=insured;
    // Scale each year's allocations separately. The protected base only
    // earns PAYG rights. A compatible job contributes once per calendar month.
    const payroll=t.wage*g.workerYears;
    const rate=key=>payroll>0?g[key]/payroll:0;
    const rates={payg:Math.max(0,rate('contributions')-rate('diverted')-rate('credits')),
      ndc:rate('credits'),fund:rate('diverted')+rate('additional')};
    if(!(payroll>0) && (isPaid || insured)) accessible=false;
    const paidShare=t.futureScenario.paidWorkShare??1;
    const ref=t.wage*paidShare;
    const avgProtected=t.futureScenario.coverage?.protectedBase?.[birth]??0;
    const base=Math.min(wage,t.distributionBands.ceiling??Infinity);
    for(const k of Object.keys(rates)) {
      own[k]+=rates[k]*(base+(k==='payg'?insured:0));
      mean[k]+=rates[k]*(ref+(k==='payg'?avgProtected:0));
    }
    const avgAssets=(g.individual??0)+(g.collective??0);
    capital=g.living>0 && mean.fund>0 ? avgAssets/g.living*own.fund/mean.fund : 0;
  }
  function estimate(g,s,missingCareer=false) {
    const averagePublic=g.paid/g.retireeYears, averagePrivate=g.claimPaid/g.retireeYears;
    const adjust=g.scheduled?g.paid/g.scheduled/g.retireeYears:0;
    const legacy=(g.legacyPaid??0)*adjust, ndc=(g.ndcPaid??0)*adjust;
    const payg=Math.max(0,averagePublic-legacy-ndc);
    const scaled=(amount,k)=>amount<.000001?0:mean[k]>0?amount*own[k]/mean[k]:null;
    const old=legacy*legacyShare, current=scaled(payg,'payg');
    const notional=scaled(ndc,'ndc'), funded=scaled(averagePrivate,'fund');
    const meets=person.pensionMonths>=180 && recentEnough(person);
    const known=!missingCareer && accessible && [current,notional,funded].every(Number.isFinite);
    // Failing this limited screen does not prove a denial. Only an explicit
    // stress case suppresses the conventional contributory component.
    const excluded=s.pensionBasis==='screen'&&!meets;
    const conventional=known?(excluded?0:old+current):null;
    const extra=!known?null:meets&&conventional>0?
      Math.max(0,s.pensionTarget*12-conventional-notional-funded):0;
    const annual=known?conventional+notional+funded+extra:null;
    return {prior,worked,protectedMonths,gaps,protectedPay,capital,credited:person.pensionMonths,
      recent:recentEnough(person),meets,known,excluded,old,current,notional,funded,extra,annual,
      averagePublic,averagePrivate,publicPart:known?conventional+notional+extra:null};
  }
  return {accrue,estimate};
}
