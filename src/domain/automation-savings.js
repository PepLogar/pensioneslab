// Household cash only. All balances are expressed in purchasing power of 2026.
// A return applies to the opening balance, never to the pension fund or a gap.
export function cashTerms(s, priceRatio, year) {
  const nominal=s.savingsMode!=='real';
  const annual=nominal ? (1+(s.savingsMode==='cash'?0:s.depositRate)/100)/priceRatio : 1;
  return { factor:annual**(1/12), shock:s.savingsMode==='invested' && year===s.savingsLossYear ? s.savingsLoss/100 : 0,
    reserve:s.reserveMonths, save:s.saveShare, priceRatio };
}

export function expensesAt(s,year) {
  const years=year-2027;
  if(s.expenseMode!=='basket') return s.essentials*(1+s.essentialsChange/100)**years;
  return ['housing','food','energy','travel','other'].reduce((sum,k)=>
    sum+s[k+'Cost']*(1+s[k+'Change']/100)**years,0);
}

export function liquidity(incomes, expense, opening, paymentFirst, saveShare=100, terms={}, detail=null) {
  let balance=opening, missing=0, months=0, first=null, peak=0, heat='', drawn=0, depleted=null;
  let discretionary=0, gain=0, advance=0, dueGap=0, lateMonths=0, deposited=0, firstDraw=null;
  const eps=1e-8, defer=paymentFirst==='deferred';
  for(const [i,income] of incomes.entries()){
    const start=balance;
    const before=start*(terms.factor??1)*(i===0?1-(terms.shock??0):1);
    gain+=before-start;
    if(start>eps && before<=eps) depleted??=i+1;
    const due=paymentFirst?Math.max(0,expense-before):0;
    const delayed=defer?Math.min(due,Math.max(0,income)):0;
    const gap=Math.max(0,expense-before-(paymentFirst?delayed+Math.min(0,income):income));
    if(due>eps) {dueGap+=due;lateMonths++;}
    if(gap>eps) {
      first??=i+1;months++;missing+=gap;peak=Math.max(peak,gap);
    }
    const optional=Math.max(0,income-expense)*(1-saveShare/100);
    discretionary+=optional;
    balance=Math.max(0,before+income-expense+gap-optional);
    const used=Math.max(0,before-balance), saved=Math.max(0,balance-before);
    const bridge=paymentFirst?Math.max(0,Math.min(before,expense)-used):0;
    advance+=bridge;
    drawn+=used;
    deposited+=saved;
    if(used>eps) {
      firstDraw??=i+1;
      if(balance<eps) depleted??=i+1;
    }
    const code=gap>eps?'R':used>eps?(balance+eps<expense*(terms.reserve??0)?'O':'A'):
      bridge+delayed>eps?'B':'G';
    heat+=code;
    detail?.push({month:i+1,start,gain:before-start,income,expense,due,delayed,bridge,used,saved,optional,gap,balance,code});
  }
  return {opening,balance,missing,months,peak,first,drawn,depleted,heat,discretionary,
    gain,advance,dueGap,lateMonths,deposited,firstDraw};
}

// Rebuild the selected year only on demand. No duplicate 528-row ledger per profile.
export function monthlyIncomes(row) {
  return Array.from({length:12},(_,i)=>{
    const a=row.months?.[i]??row.supplement?.[i];
    return row.netPay+(a?(a.amount-a.employee)*(1-row.aidTax/100):
      row.months||row.supplement?.length?0:row.netAid);
  });
}
export function monthlyDetails(row,order) {
  const detail=[];
  if(row?.[order] && row.terms) liquidity(monthlyIncomes(row),row.expenses/12,row[order].opening,
    order==='early'?false:order==='late'?true:'deferred',row.terms.save,row.terms,detail);
  return detail;
}

export const orders=['early','late','deferred'];
export function budgetPath(opening,saveShare) {
  const balances={early:opening,late:opening,deferred:opening};
  let broken=false;
  return (incomes,expense,terms={})=>{
    if(!incomes) broken=true;
    if(broken) return {};
    const result={};
    for(const order of orders) {
      const mode=order==='early'?false:order==='late'?true:'deferred';
      const r=liquidity(incomes,expense,balances[order],mode,saveShare,terms);
      balances[order]=r.balance;
      result[order]=r;
    }
    return result;
  };
}

export function cashSummary(rows,order) {
  const eligible=rows.filter(r=>!r.beforeEntry);
  const known=eligible.filter(r=>r[order]);
  const complete=eligible.length>0&&known.length===eligible.length;
  const stamp=key=>{
    const row=known.find(r=>r[order][key]);
    return row?row.year+'-'+String(row[order][key]).padStart(2,'0'):null;
  };
  const total=key=>known.length?known.reduce((sum,r)=>sum+r[order][key],0):null;
  return {complete,observedMonths:known.length*12,expectedMonths:eligible.length*12,
    lastKnown:known.at(-1)?.year??null,firstUnknown:eligible.find(r=>!r[order])?.year??null,
    firstDraw:stamp('firstDraw'),firstDepleted:stamp('depleted'),firstUnpaid:stamp('first'),
    observedMissing:total('missing'),observedFailures:total('months'),
    missing:complete?total('missing'):null,months:complete?total('months'):null};
}
