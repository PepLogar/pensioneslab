import { allowance, career, startJob } from './spanish-benefits.js';
import { coverageTypes, phaseAt, phaseLabel, annualPayment } from './unemployment.js';
import { calibration, earnings } from './age-salary.js';
import { householdFlow, view35 } from './disposable.js';

import { budgetPath, cashSummary, cashTerms, expensesAt, monthlyIncomes, orders } from './automation-savings.js';
import { careerAccount } from './automation-career.js';
export { liquidity, budgetPath } from './automation-savings.js';

export function summarize(rows) {
  const valid = rows.filter(r => r.margin != null);
  const gaps = valid.filter(r => r.margin < 0);
  const first = gaps[0]?.year ?? null;
  let recovery = null, relapses = 0, stable = null, last;
  for (const r of rows) {
    const linked = r.margin != null && last?.margin != null && last.year + 1 === r.year;
    if (linked && last.margin < 0 && r.margin >= 0) recovery ??= r.year;
    if (linked && recovery != null && last.margin >= 0 && r.margin < 0) relapses++;
    if (!linked || r.margin < 0) stable = null;
    else if (last.margin < 0) stable = r.year;
    last = r;
  }
  if (stable === last?.year) stable = null; // at least two observed years
  const cash=Object.fromEntries(orders.map(order=>[order,cashSummary(rows,order)]));
  const {firstDepleted,firstUnpaid,missing}=cash.early;
  return {firstDepleted,firstUnpaid,missing,cash,rows,first,recovery,stable,relapses,years:valid.length?gaps.length:null,covered:valid.length,
    monthsEarly:cash.early.months,monthsLate:cash.late.months,
    shortfall: valid.length ? gaps.reduce((n, r) => n - r.margin, 0) : null,
    open: rows.at(-1)?.margin == null ? null : rows.at(-1).margin < 0 };
}

// Conditional examples, not population weights. Hold each decile fixed on
// the matched age curve and compare with the same profile in the control.
// Conditional positions in the sequence of manual job losses. No probabilities.
// A withdrawal of capacity can make a job available again.
export const manualRanks=[['temprana',0],['intermedia',.5],['tardía',1]];
export const displacedAt=(fraction,rank)=>rank===0?fraction>1e-10:fraction>=rank-1e-10;

export function householdPairs(control, rows, s) {
  const curves = control.map(t => t.year > 2026 && t.distributionBands && t.generations ?
    calibration(t, { calibration: 'epa' }) : null);
  const pairs = [];
  const entry=control.find(t=>t.entryAge!=null)?.entryAge??22;
  const expenseByYear=new Map(control.map(r=>[r.year,expensesAt(s,r.year)]));
  const spanish = s.coverage === 'spain';
  // Conditional examples, with no population weights. Annual wages here
  // are the actual decile-specific path, not the aggregate insured base.
  const types = spanish ? [
    { months:s.esMonths, family:false, qualifies:false, longCareer:false },
    { months:s.esMonths, family:true, children:s.esChildren, qualifies:true, longCareer:true },
    { months:6, family:false, qualifies:true, longCareer:true },
    { months:0, family:false, qualifies:false, longCareer:false }
  ] : s.coverage === 'periods' ? coverageTypes(s) : [null];
  for (const birth of (spanish?[1970,1990,2000,2010]:[1970,1990,2000])) for (const decile of [2, 5, 9]) {
    const staged = s.schedule === 'stages';
    const trace = (path, job, manual, originalManual, type, part, rank, retry) => {
      const ledger=budgetPath(s.buffer,s.saveShare);
      let account, lostBridge=null, firstCredits=null, initialMonths=null, hadBridge=false, missingCareer=false;
      let since = null, ever = false, joblessSince = null, rights = null;
      return summarize(path.slice(1).map((t, j) => {
        const year = t.year, age = year - birth, g = t.generations?.[birth];
        const unavailable = { year, age, margin: null };
        if(age<entry) return {...unavailable,beforeEntry:true,status:'Antes de la incorporación'};
        if(!g || !curves[j+1]) {
          if(age<s.claimAge) missingCareer=true;
          ledger(null);
          return unavailable;
        }
        const retired = age >= s.claimAge;
        if(retired && !(g.retireeYears>0)) {ledger(null);return {...unavailable,status:'Sin pensión observable'};}
        const tech = t.futureScenario;
        const business = tech.sectors?.business;
        const robots=business?.robotFraction??0;
        const level=staged?(originalManual?(business?.robots>0 && displacedAt(robots,rank)?1:0):business?.ai):tech.automatedShare;
        const exposed = !retired && level > 1e-10;
        if (!exposed) {since=null;lostBridge=null;hadBridge=false;}
        else { since ??= year; ever = true; }
        const elapsed = since == null ? -1 : year - since;
        const eligible = job && elapsed >= s.wait && elapsed < s.wait + s.duration;
        const assisted = staged && eligible && year < s.autonomy;
        const available=staged && eligible && year>=s.autonomy && manual && business.manual>1e-10;
        if(available && hadBridge && displacedAt(robots,rank)) lostBridge??=year;
        const second=retry && lostBridge!=null && year-lostBridge>=s.secondWait;
        const bridge=available && (!displacedAt(robots,rank) || second);
        const relative = assisted ? s.assistedWage : bridge ? s.manualWage : eligible ? s.wage : 100;
        const hired = relative>0 && (staged ? assisted || bridge : eligible);
        if(bridge && hired) hadBridge=true;
        const working = !retired && (!exposed || hired);
        const fraction=part && hired ? s.esPartHours/100 : 1;
        const base = earnings(curves[j+1].at(age)[decile-1], 1, control[j+1].distributionBands).pay;
        const pay = base * (tech.sectors ? tech.wageBeforeReemploymentFactor : 1);
        const wage = working ? pay * (hired?relative/100:1) * fraction : 0;
        if (retired || working) joblessSince = null;
        else joblessSince ??= year;
        let phase = null, aid = 0, quota = 0, months = null, statusES = null;
        let supplement=[];
        if(!rights) {
          const monthsBefore=Math.max(0,2027-birth-entry)*12;
          const assumed=spanish?(type.longCareer?Math.max(type.months,s.esCareer*12):type.months):monthsBefore;
          const history=Math.min(monthsBefore,s.priorMonths<0?assumed:s.priorMonths);
          const months=spanish?Math.min(history,type.months):0;
          rights=career({...(spanish?type:{}),months,history,returnRate:s.esReturn,
            longCareer:spanish&&type.longCareer&&s.esLongShare>0&&s.esSenior>0,
            pastInsured:spanish?s.esInsuredYears*12:history,pastRecent:spanish?s.esRecent:history},
            age,pay/12*(spanish?s.esHours/100:1),spanish?s.esHours:100,entry);
          initialMonths=rights.pensionMonths;
          account=careerAccount(rights,birth,entry);
        }
        if(exposed && firstCredits==null) firstCredits=rights.credits;
        if (spanish && type && !retired) {
          if (working) {
            supplement=startJob(rights,age,wage/12*s.esHours/100,s.esHours*fraction,hired && s.esCae===1,wage/12);
            for(const m of supplement) { aid+=m.amount; quota+=m.employee; }
          } else {
            months = Array.from({length:12},()=>allowance(rights,age,s.esActivity));
            aid = months.reduce((n,a)=>n+a.amount,0);
            quota = months.reduce((n,a)=>n+a.employee,0);
            phase = months[0].kind;
            statusES = [...new Set(months.map(m=>phaseLabel[m.kind]))].join(' → ');
          }
        } else {
          if(!retired) {
            if(working) startJob(rights,age,wage/12,100,false);
            else rights.clock+=12;
          }
          phase = type && joblessSince !== null ? phaseAt(type, year - joblessSince) : null;
          aid = phase ? annualPayment(phase, pay, s) : joblessSince !== null ? base * s.support / 100 : 0;
        }
        if(!retired) account.accrue(t,g,wage,months,supplement);
        const estimate=retired?account.estimate(g,s,missingCareer):null;
        const personal=retired && s.pensionBasis!=='cohort';
        if(personal && !estimate.known) { ledger(null); return {...unavailable,estimate,status:'Carrera incompleta'}; }
        const p=[];
        p[11]=retired?(personal?estimate.publicPart:estimate.averagePublic)/12:0;
        p[12]=retired?(personal?estimate.funded:estimate.averagePrivate)/12:0;
        const tax = s.householdTax;
        const expense=expenseByYear.get(year);
        const flow = householdFlow({ year, wage, h: Number(working), noRetirees: !retired },
          { ...view35, birth, entry, leave: s.claimAge - 1, bridgeAid: aid / 12, essentials: expense,
            taxModel: 'rates', workTax: tax, privateTax: tax, publicTax: tax }, p);
        const pension = (p[11] + p[12]) * 12;
        const deductions = quota + (aid-quota)*tax/100;
        const taxes = flow.tax * 12 + deductions;
        const margin = wage+pension+aid-taxes-12*expense;
        if (![wage, pension, taxes, margin].every(Number.isFinite)) { ledger(null); return unavailable; }
        const netPay=(wage+pension-flow.tax*12)/12;
        const netAid=(aid-deductions)/12;
        const ratio=t.priceIndex/path[j].priceIndex;
        if(s.savingsMode!=='real'&&!(Number.isFinite(ratio)&&ratio>0)) {ledger(null);return unavailable;}
        const terms=cashTerms(s,ratio,year);
        const cash={netPay,netAid,months,supplement,aidTax:tax};
        const incomes=monthlyIncomes(cash);
        return { year, age, wage, pension, aid, taxes, expenses:expense*12, margin, netPay, netAid,
          aidTax:tax,terms,estimate,robotStart:business?.robots>1e-10,firstCredits,initialMonths,credited:rights.pensionMonths,
          ...(supplement.length ? {supplement,quota} : {}),
          ...(months ? { months, quota } : {}),
          exposed, hired, phase, status: statusES ?? (retired ? 'Pensión' : !exposed ? ever ? 'Trabajo de referencia restituido' : 'Sin exposición' :
            !hired && eligible && relative===0 ? 'Sin empleo remunerado' : assisted ? 'Empleo asistido por IA' : bridge ? second ? 'Nueva recolocación manual' : 'Trabajo manual' : hired ? 'Recolocación' :
            phase ? (job && elapsed < s.wait ? 'Espera · ' : '') + phaseLabel[phase] :
              job && elapsed < s.wait ? 'Espera' : 'Sin empleo'),
          ...ledger(incomes,expense,terms) };
      }));
    };
    const controls=new Map();
    const candidates = [];
    if (s.redeploy < 100) candidates.push([false, false, false]);
    if (s.redeploy > 0) {
      if (!staged || s.manualAccess < 100) candidates.push([true, false, false]);
      if (staged && s.manualAccess > 0) candidates.push([true, true, false]);
    }
    if (staged) candidates.push([false, false, true]);
    const seen=new Set(), labels=new Set();
    const examples=spanish?types.filter(t=>!(s.esAccess===0&&t.months>0)&&!(s.esAccess===100&&t.months===0)):types;
    const options=spanish ? examples.flatMap(t=>{
      // Extreme settings constrain even the unweighted household examples.
      const fixed=(share,otherwise)=>share<=0?false:share>=100?true:otherwise;
      const family=fixed(s.esFamily,t.family);
      t={...t,family,children:family?s.esChildren:0,qualifies:fixed(s.esMeans,t.qualifies)};
      if(!t.longCareer || !t.qualifies || !s.esLongShare || !s.esSenior) return [t];
      const choices=p=>p<=0?[false]:p>=100?[true]:[false,true];
      return choices(s.esRegistration).flatMap(registered=>choices(s.esRenew).map(renewed=>({...t,registered,renewed})));
    }) : types;
    for (const [job, manual, originalManual] of candidates) for (const type of options)
    for (const part of (!spanish || !job || !s.esPart ? [false] : s.esPart===100 ? [true] : [false,true])) {
      const variants=manual||originalManual?manualRanks:[['',0]];
      for(const [timing,rank] of variants) for(const retry of manual&&rank<1&&s.secondWait>0?[false,true]:[false]) {
        const actual=trace(rows,job,manual,originalManual,type,part,rank,retry);
        if(retry && !actual.rows.some(r=>r.status==='Nueva recolocación manual')) continue;
        const signature=actual.rows.map(r=>[r.status,r.aid,r.wage,r.taxes,r.pension,r.credited,
          r.months?.map(m=>m.amount).join(','),r.supplement?.map(m=>m.amount).join(',')].join(':')).join('|');
        if (seen.has(signature)) continue;
        seen.add(signature);
        if(!controls.has(type)) controls.set(type,trace(control,false,false,false,type,false,0,false));
        const baseline=controls.get(type);
        baseline.isControl=true;
        const exposed = actual.rows.some(r => r.exposed);
        const returned = actual.rows.some(r => r.hired);
        const jobRoute = !exposed ? 'sin exposición' : originalManual ? 'manual de origen' :
          !returned ? 'sin retorno observado' : actual.rows.some(r => r.status === 'Trabajo manual') ?
            'con paso manual' : staged ? 'con IA' : 'vuelve';
        const phases = [...new Set(actual.rows.map(r => phaseLabel[r.phase]).filter(Boolean))];
        const first=actual.rows.find(r=>r.exposed);
        const role=jobRoute+(manual||originalManual?' · sustitución '+timing:'')+(retry?' · segundo puesto':'')+(part?' · parcial':'');
        const history=first?first.firstCredits+' meses al desplazarse · '+first.initialMonths+' previos a 2027':'sin desplazamiento';
        let route = spanish ? [role, history, type.family ? 'con cargas' : 'sin cargas',
          type.qualifies ? 'cumple renta'+(type.registered?' · sigue inscrito':'')+(type.renewed===false?' · sin renovación':'') : 'sin subsidio'].join(' · ') : [role, ...phases].join(' · ');
        if(labels.has(route)) route+=' · '+(actual.rows.find(r=>r.credited!=null)?.credited??'—')+' meses al primer cierre';
        const original=route;
        for(let i=2;labels.has(route);i++) route=original+' · caso '+i;
        labels.add(route);
        const comparable = actual.rows.filter((r,i) => r.margin != null && baseline.rows[i].margin != null);
        const difference = comparable.reduce((n, r) => n + r.margin - baseline.rows[r.year - 2027].margin, 0);
        const lost = comparable.reduce((n, r) => n + Math.max(0, baseline.rows[r.year - 2027].margin - r.margin), 0);
        pairs.push({ birth, decile,
          basisLabel:({cohort:'la media generacional',career:'la carrera si se admite el derecho',screen:'la carrera con filtro de cotización'})[s.pensionBasis], job: exposed ? job : null, route, exposed, returned,
          baseline, actual, covered: comparable.length, lost: comparable.length ? lost : null,
          difference: comparable.length ? difference : null });
      }
    }
  }
  return pairs;
}
