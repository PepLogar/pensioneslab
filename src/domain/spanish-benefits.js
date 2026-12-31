import { fit, flows, reservedFlows, movements, prd25, prd26, EDITION, sources } from '../../data/unemployment-es-2026.js';

// Months of 30 days. The calendar of jobs remains annual. All monetary limits
// are frozen in 2026 purchasing power, not forecasts of future legislation.
export const esDefaults = Object.freeze({
  esMonths: 36, esHours: 100, esAccess: 90, esMeans: 50, esFamily: 40, esChildren: 1,
  esSenior: 100, esPay: 100, esActivity: 100, esPart: 0,
  esPartHours:50, esCae:0, esRegistration:0, esCareer:20, esInsuredYears:20, esRenew:100, esReturn:100,
  esLongShare:90.32, esRecent:24
});
export const esRanges = {
  esMonths: [12,72,1], esHours: [1,100], esAccess: [0,100], esMeans: [0,100],
  esFamily: [0,100], esChildren: [1,2,1], esSenior: [0,120], esPay: [10,300], esActivity: [0,200], esPart: [0,100],
  esPartHours:[1,99], esCae:[0,1,1], esRegistration:[0,100], esCareer:[0,55,1], esInsuredYears:[0,55,1],
  esRenew:[0,100], esReturn:[0,200], esLongShare:[0,100], esRecent:[0,180,1]
};
export const iprem = 600, minimum = 1424.4, maximum = 5101.2;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const duration = months => months < 12 ? 0 : 2 * Math.floor(Math.min(72, months) / 6);
export function benefit(base, month, children, hours = 100) {
  const scale = iprem * 7 / 6 * hours / 100;
  return clamp(base * (month < 6 ? .70 : .60), scale * (children ? 1.07 : .80),
    scale * [1.75,2,2.25][Math.min(2, children)]);
}
export const subsidy = (month, senior) => iprem * (senior ? .80 : month < 6 ? .95 : month < 12 ? .90 : .80);
export function assistance(reason, months, age, family) {
  if (reason === 'short') return months < 3 ? 0 : months < 6 ? months : family ? 21 : 6;
  return family ? (months >= 6 ? 30 : 24) : age >= 45 || months >= 12 ? 6 : 0;
}

// Conditional mix among two classes of first admissions. Neither the published
// coverage rate nor the fraction of resumption events is a personal probability.
export const insuredMix = fit.initial / (fit.initial + fit.insufficient);
export const seniorMix = fit.seniorStock / fit.subsidies52;
// Equivalent base for a full-time 12-month benchmark without dependants.
// The two reference IPREMs are equal. No future benefit is forced to this mean.
export const base30 = fit.gross30 / .65;
// A profile retains its household assumptions after entering work. The
// previous award mix is only used for the FIRST loss, never for a return.
export function profiles(s, entrant = false) {
  const result = [];
  const families = s.esFamily / 100, means = s.esMeans / 100;
  const long = Math.min(1,s.esLongShare/100*s.esSenior/100);
  const register = s.esRegistration/100, renew = s.esRenew/100;
  const initial = entrant ? [[0,1]] : [[s.esMonths, insuredMix*s.esAccess/100],
    [6,(1-insuredMix)*s.esAccess/100],[0,1-s.esAccess/100]];
  for (const [months,mix] of initial) {
    if (!mix) continue;
    for (const family of [false,true]) {
      const w = mix * (family ? families : 1-families);
      // The right to claim after a gap is evaluated only once per person.
      for (const [qualifies,longCareer,registered,renewed,p] of [
        [false,false,false,false,(1-means)*(1-long)], [false,true,false,false,(1-means)*long],
        [true,false,false,false,means*(1-long)],
        [true,true,false,false,means*long*(1-register)*(1-renew)],
        [true,true,true,false,means*long*register*(1-renew)],
        [true,true,false,true,means*long*(1-register)*renew],
        [true,true,true,true,means*long*register*renew]]) {
        const weight=w*p;
        if (weight) result.push({weight,months,family,children:family?s.esChildren:0,qualifies,
          longCareer,registered,renewed,entrant,returnRate:s.esReturn,
          history:months && longCareer ? s.esCareer*12 : 0, pastInsured:s.esInsuredYears*12, pastRecent:s.esRecent});
      }
    }
  }
  return result;
}

export function career(profile, age, wage, hours = 100, entryAge = 18) {
  const months = Math.min(profile.months, Math.max(0, (age-entryAge)*12));
  const base = clamp(wage, minimum * hours/100, maximum);
  const history = Math.min(Math.max(0,age-entryAge)*12, Math.max(months,profile.history ?? (profile.longCareer ? 240 : 0)));
  const recentHistory = Math.min(history,Math.max(months,profile.pastRecent ?? 24));
  return { pensionMonths:history, insuredMonths:Math.min(history,Math.max(months,profile.pastInsured??history)),
    // At most the last 24 dated months are needed for the two-in-fifteen test.
    recentHistory:Array.from({length:Math.min(24,recentHistory)},(_,i)=>i-Math.min(24,recentHistory)+1),
    lastPay:hours, seniorUsed:0,
    caeUsed:0, qualifyingEvent:false, children:+profile.family, ...profile, credits: months, clock:0, stamps:Array.from({length:months},(_,i)=>i-months+1), recent: Array(6).fill(base),
    term: 0, used: 0, left: 0, aidUsed: 0, aidLeft: 0, reason: null, worked: 0,
    onJob: true, base, hours, inactive: 0, gap: 0, elapsed: 0 };
}

// Accrue unused months only. Short returns can resume an existing right.
// When there is a choice, retain the larger remaining gross amount, disclosing
// that convention. In neither case can the same months fund two new awards.
export function workMonths(c, n, wage, hours=c.hours) {
  if (!(wage>0 && hours>0 && n>0)) return;
  c.lastPay = hours;
  c.insuredMonths += n;
  c.pensionMonths += n;
  for(let i=1;i<=n;i++) pensionStamp(c,c.clock+i);
  if (!c.onJob) c.worked = 0;
  c.onJob = true;
  c.gap = 0;
  c.inactive = c.elapsed = 0;
  c.worked += n;
  for (let i=0;i<n;i++) c.stamps.push(++c.clock);
  expire(c);
  const base = clamp(wage, minimum * hours / 100, maximum);
  c.recent = c.recent.slice(Math.min(n,6)).concat(Array(Math.min(n,6)).fill(base));
}
function expire(c) {
  while (c.stamps.length && c.stamps[0] <= c.clock-72) c.stamps.shift();
  c.credits = c.stamps.length;
}
function consume(c) { c.credits = c.stamps.length = 0; }
function assistanceStart(c, reason, months, age) {
  c.late=false;
  c.reason = reason;
  c.trigger = reason === 'exhausted' || months >= 3;
  // Test past service at the qualifying event. Months receiving ordinary
  // assistance cannot create a qualifying career by waiting.
  c.qualifyingEvent = c.pensionMonths>=180 && c.insuredMonths>=72 && recentEnough(c);
  c.seniorUsed = 0;
  c.caeUsed = 0;
  c.aidUsed = 0;
  c.aidLeft = c.qualifies ? assistance(reason, months, age, c.family) : 0;
  if (c.aidLeft && reason === 'short') consume(c);
}
function loseJob(c, age) {
  c.onJob = false;
  const term = duration(c.credits);
  const base = c.recent.reduce((a,b) => a+b, 0) / 6;
  const gross = (b, from, n, hours) => {
    const high = clamp(6-from, 0, n);
    return high * benefit(b,0,c.children,hours) + (n-high) * benefit(b,6,c.children,hours);
  };
  if (c.left && (!term || gross(c.base,c.used,c.left,c.hours) >= gross(base,0,term,c.lastPay))) {
    if (term) consume(c);
    return 'resumed';
  }
  if (term) {
    c.caeUsed = 0;
    c.hours = c.lastPay;
    c.term = c.left = term;
    c.base = base;
    consume(c);
    c.used = c.aidLeft = c.aidUsed = 0;
    c.trigger = c.qualifyingEvent = false;
    c.seniorUsed = 0;
    c.reason = null;
    return 'opened';
  }
  if (c.aidLeft && c.worked < 12) return 'continued';
  c.caeUsed = 0;
  c.term = 0;
  assistanceStart(c, 'short', c.credits, age);
  return null;
}
function pensionStamp(c,month) {
  c.recentHistory.push(month);
  if(c.recentHistory.length>24) c.recentHistory.shift();
}
export const recentEnough=c=>c.recentHistory.length>=24 && c.recentHistory[0]>c.clock-180;
function seniorEligible(c,age) {
  return age >= 52 && c.longCareer && c.qualifies && c.trigger && c.qualifyingEvent &&
    (c.seniorUsed < 12 || c.renewed !== false);
}

// LGSS art. 282.3 and DA 59. Only a new compatible contract, and only
// unused months. Jobs in this experiment start on January 1.
const caeRates = [[80,75,70,60],[60,50,45,40],[40,35,30,25],[30,25,20,15],[20,15,10,5]];
export function startJob(c, age, pay, hours, compatible, gross=pay) {
  const payments = [];
  if (!(pay>0 && hours>0)) return payments;
  const insured = c.left>0;
  const senior = !insured && seniorEligible(c,age);
  if (compatible && !c.onJob && (insured ? c.term>12 && c.used>=9 && gross<=3.75*iprem : senior || c.aidLeft && !c.seniorUsed)) {
    const column = hours>=100?0:hours>=75?1:hours>=50?2:3;
    const limit = insured && c.used<12 ? c.used-8 : 6;
    while (c.caeUsed<limit && (insured ? c.left : senior ? seniorEligible(c,age) : c.aidLeft)) {
      const elapsed = insured ? c.used-12 : (senior?c.seniorUsed:c.aidUsed)+Math.max(0,c.term-12);
      const amount=iprem*caeRates[clamp(Math.floor(elapsed/3),0,4)][column]/100;
      const base = (insured ? c.base : senior ? minimum*1.25 : 0)*(1-hours/100);
      payments.push({amount,base,employee:insured ? base*.0485 : 0,agency:base*(insured ? .2435 : .283*.8+.009)});
      if (insured) { c.left--; c.used++; }
      else if (senior) c.seniorUsed++;
      else { c.aidLeft--; c.aidUsed++; }
      c.caeUsed++;
    }
  }
  workMonths(c,12,pay,hours);
  return payments;
}

export function allowance(c, age, activity = 100) {
  const event = c.onJob ? loseJob(c, age) : null;
  c.gap++;
  c.clock++;
  expire(c);
  let amount = 0, base = 0, kind = 'uncovered', employee = 0, agency = 0;
  if (c.left) {
    kind = 'contributory';
    base = c.base;
    amount = benefit(base,c.used++,c.children,c.hours);
    employee = base * .0485;
    agency = base * .2435;
    c.pensionMonths++;
    pensionStamp(c,c.clock);
    if (!--c.left) assistanceStart(c,'exhausted',c.term,age);
  } else {
    // Requires a qualifying event and assumed prior pension history.
    if (seniorEligible(c,age)) {
      c.seniorUsed++;
      c.pensionMonths++;
      pensionStamp(c,c.clock);
      kind = 'senior';
      if (c.reason === 'short' && c.credits >= 3) consume(c);
      amount = subsidy(0,true);
      base = minimum * 1.25;
      agency = base * (.283*.80 + .009);
    } else if (c.aidLeft && !c.seniorUsed) {
      kind = c.reason;
      amount = subsidy(c.aidUsed++,false);
      c.aidLeft--;
    }
  }
  // Employment is already determined by the work path. Condition on not
  // working. Keep recipients registered; inactivity is a separate sensitivity.
  if (!amount) {
    if (++c.elapsed % 3 === 0) {
      const [,pp,pi,ip,ii] = flows.find(([upper]) => upper > age);
      c.inactive += (1-c.inactive)*Math.min(1, activity/100*ip/(pp+ip)) - c.inactive*Math.min(1,(c.returnRate??100)/100*pi/(pi+ii));
    }
    // Do not infer uninterrupted registration through an uncovered gap.
    if (!c.registered) c.trigger = false;
    else if(c.trigger && age<52) c.late=true;
  } else c.inactive = c.elapsed = 0;
  return { kind, amount, base, employee, agency, event, inactive:c.inactive };
}

export function benchmark() {
  const rows = prd26.map((observed,i) => {
    const prior = prd25[i];
    return { month:i+1, prior, observed, error:observed.map((x,j)=>prior[j]-x) };
  });
  const mae = rows[0].error.map((_,j)=>rows.reduce((v,r)=>v+Math.abs(r.error[j]),0)/rows.length);
  // Conditional transport of the fitted moments into the withheld period.
  // Exposure totals from 2026 are denominators only; no refit or feedback.
  const checks = [
    ['Altas contributivas iniciales entre dos vías · ene–oct', insuredMix*(1449738+213788),1449738],
    ['Mayores de 52 en subsidio · octubre', seniorMix*(86905*.6+186705+284472),467063],
    ['Bruto mensual de referencia · octubre (€)', (benefit(base30,0,0)+benefit(base30,6,0))/2,prd26.at(-1)[4]]
  ].map(([label,estimate,actual])=>({label, estimate, actual, error:estimate-actual}));
  const transitions=flows.map(([until,pp,pi,ip,ii],i)=>{
    const [,a,b,d,e]=reservedFlows[i];
    return {until,out:ip/(pp+ip),back:pi/(pi+ii),observedOut:d/(a+d),observedBack:b/(b+e)};
  });
  return { edition:EDITION, sources, movements, transitions, fit, insuredMix, seniorMix, base30, rows, mae, checks,
    units:['total','contributivo','asistencial','gasto M€ nominales con cuotas','bruto contributivo €/30 días'],
    method:'Persistencia del mismo mes de 2025 frente a 2026. Error firmado = anterior − observado. Sin inferencia causal sobre automatización.' };
}
