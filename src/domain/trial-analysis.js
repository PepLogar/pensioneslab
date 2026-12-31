import {rates,risk,participantReturn,contracts,drawdown} from './payout-options.js';
import { centileWage } from '../salary-bands.js';

// Group using all normalized parameters. Short labels are only for display.
export function configKey(c) {
  return JSON.stringify(c,(_,v)=>v && typeof v==='object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
}
export function identify(jobs,offset,width) {
  const keys=new Map();
  return jobs.map((job,i)=>{
    const key=configKey(job.config);
    if(!keys.has(key))keys.set(key,'E'+(keys.size+1));
    const position=i<offset?'C'+(i+1):'M'+(1+Math.floor((i-offset)/width))+'-'+(1+(i-offset)%width);
    return {...job,position,ref:keys.get(key)};
  });
}
export const pairs={'B − A':[-1,1,0,0],'C − A':[-1,0,1,0],'D − B':[0,-1,0,1],'D − C':[0,0,-1,1],
  'D − A':[-1,0,0,1],'Interacción D − B − C + A':[1,-1,-1,1]};
export const columns={year:'Año',flow:'Cuota desviada',revenue:'Ingresos',publicPaid:'Jubilación pública',
  primary:'Saldo primario',interest:'Intereses',debtReal:'Deuda',cash:'Caja',years:'Deuda en años de ingresos',
  other:'Otros ajustes de deuda', assets:'Fondo privado',public:'Pensión pública €/mes',ordinaryRent:'Renta ordinaria €/mes',
  extraRent:'Renta adicional €/mes',pension:'Pensión total €/mes',totalFlow:'Desvío acumulado',totalPublic:'Jubilación pública acumulada',
  totalPrimary:'Saldo primario acumulado',totalInterest:'Intereses acumulados',totalBenefits:'Prestaciones acumuladas'};
export const periods={future:[2026,2070],history:[1984,2026],all:[1984,2070]};
export const fiscal=['inflation','writeOff','stock','baseDebt','baseInterest'];
Object.assign(columns,{inflation:'Reexpresión neta',writeOff:'Quita',stock:'Ajuste flujo-fondo',baseDebt:'Deuda base',baseInterest:'Intereses base',premium:'Deuda con prima menos base',cashChange:'Variación de caja',change:'Variación de deuda',residual:'Residuo M€'});
export function transition(jobs,pair,period='future') {
  const [start,end]=periods[period], coeff=pairs[pair], rows=[];
  const delta=(year,k)=>{
    let sum=0;
    for(let i=0;i<4;i++)if(coeff[i]){
      const x=jobs[i].rows[year]?.[k];
      if(!Number.isFinite(x))return null;
      sum+=coeff[i]*x;
    }
    return Math.abs(sum)<1e-8?0:sum;
  };
  const opening={year:start,debtReal:delta(start,'debtReal'),cash:delta(start,'cash'),assets:delta(start,'assets')};
  if(opening.debtReal==null)throw Error('Falta la apertura de este periodo.');
  const totals={totalFlow:0,totalPublic:0,totalPrimary:0,totalInterest:0,totalBenefits:0};
  let prev=opening;
  for(let year=start+1;year<=end;year++){
    const r={year};
    for(const key of [...Object.keys(columns).slice(1,15),...fiscal,'benefits'])r[key]=delta(year,key);
    r.change=r.debtReal-prev.debtReal;
    r.cashChange=r.cash-prev.cash;
    r.other=r.change+r.primary-r.interest-r.cashChange;
    r.residual=r.other-r.inflation+r.writeOff-r.stock;
    r.premium=r.debtReal-r.baseDebt;
    totals.totalFlow+=r.flow;totals.totalPublic+=r.publicPaid;totals.totalPrimary+=r.primary;
    totals.totalInterest+=r.interest;totals.totalBenefits+=r.benefits;
    rows.push({...r,...totals});prev=r;
  }
  const first=test=>rows.find(test)?.year??null;
  const stocks=[opening,...rows];
  const peak=stocks.reduce((a,b)=>a.debtReal>=b.debtReal?a:b);
  const recovery=(key,sign,sustained=false)=>{
    const cost=stocks.find(r=>r[key]*sign>1e-8)?.year;
    if(!cost)return 'Sin deterioro';
    return first((r,i)=>r.year>cost && r[key]*sign<=1e-8 &&
      (!sustained || rows.slice(i).every(s=>s[key]*sign<=1e-8)))??'No alcanzada hasta '+end;
  };
  const residual=Math.max(...rows.map(r=>Math.abs(r.residual)));
  return {opening,rows,summary:{
    ['Deuda adicional al cierre de '+start+' (M€)']:opening.debtReal,
    ['Fondo adicional al cierre de '+start+' (M€)']:opening.assets,
    'Conciliación anual':residual>.000001?'Revisar · '+(residual*1e6).toFixed(3)+' € en '+rows.find(r=>Math.abs(r.residual)===residual).year:'Residuo máximo ≤ 1 €',
    'Recuperación de prestaciones acumuladas':recovery('totalBenefits',-1),
    'Recuperación de pensión media':recovery('pension',-1),
    ['Pensión media recuperada hasta '+end]:recovery('pension',-1,true),
    'Primer ahorro público':first(r=>r.publicPaid<0),'Primera mejora primaria':first(r=>r.primary>0),
    'Máxima deuda adicional':peak.debtReal>0?peak.year+' · '+peak.debtReal.toFixed(2)+' M€':'Sin exceso',
    'Primer descenso de deuda adicional':first((r,i)=>stocks[i].debtReal>0&&r.debtReal<stocks[i].debtReal),
    'Recuperación primaria acumulada':recovery('totalPrimary',-1),'Recuperación de deuda':recovery('debtReal',1),
    ['Recuperación de deuda mantenida hasta '+end]:recovery('debtReal',1,true),
    'Años con pensión superior':rows.filter(r=>r.pension>0).length,'Años con pensión inferior':rows.filter(r=>r.pension<0).length}};
}

export const cohortHeads=['Nacimiento','Desde','Hasta','Cuotas M€','Desvío M€','Extra M€','Créditos nocionales M€','Altas','Edad media','Capital €/alta','De él extra €/alta','Pública inicial €/mes','Privada inicial €/mes','Pública prevista M€','Pública pagada M€','Privada pagada M€',
  'Años cotizante','Años pensionista','Cuotas €/año cotizante','Pensión €/mes pensionista','Pagos menos cuotas y extra M€','Cobertura','Edad inicial','Edad final','Población final','Individual M€','Colectivo M€','Nocional M€','Derechos públicos M€/año','Herencias M€','VA flujos M€','Capital altas M€','Pagos privados con derecho M€','Descuento %','Años previos desde los 16'];
export function generations(run,discount=0,evidence=null) {
  const totals=new Map();
  for(const p of [...(run.historicalYears??[]).filter(y=>y.year<2026),...run.years]){
    for(const [birth,g] of Object.entries(p.generations??{})){
      if(!totals.has(birth))totals.set(birth,{from:p.year});
      const t=totals.get(birth);t.to=p.year;
      t.pv=(t.pv??0)+(g.paid+g.privatePaid-g.contributions-g.additional)/(1+discount/100)**(p.year-2026);
      if(evidence)(t.net??=[]).push(p.year,g.paid+g.privatePaid-g.contributions-g.additional);
      t.closing=g;
      for(const [k,v] of Object.entries(g))t[k]=(t[k]??0)+v;
    }
  }
  return [...totals].sort(([a],[b])=>a-b).map(([b,g])=>{
    if(evidence)evidence[b]=[g.extraCapital,g.publicAnnual,g.privateAnnual,g.closing.living??0,
      g.closing.individual??0,g.closing.collective??0,g.closing.notional??0,g.closing.publicRights??0,g.net];
    const avg=(x,n=1)=>g.awards?x/g.awards/n:null;
    return [+b,g.from,g.to,g.contributions/1e6,g.diverted/1e6,g.additional/1e6,g.credits/1e6,g.awards,
      avg(g.ageSum),avg(g.capital),avg(g.extraCapital),avg(g.publicAnnual,12),avg(g.privateAnnual,12),
      g.scheduled/1e6,g.paid/1e6,g.privatePaid/1e6,g.workerYears,g.retireeYears,
      g.workerYears?g.contributions/g.workerYears:null,g.retireeYears?(g.paid+g.claimPaid)/g.retireeYears/12:null,
      (g.paid+g.privatePaid-g.contributions-g.additional)/1e6,
      [g.from>+b+16?'Inicio laboral fuera de ventana':'Desde edad laboral',
        g.awards?'Altas observadas':g.retireeYears?'Sin nuevas altas':'Sin jubilación observada',
        g.to>=2070?'Corte en 2070':'Fin de observación'].join(' · '),g.from-b,g.to-b,g.closing.living??0,
      (g.closing.individual??0)/1e6,(g.closing.collective??0)/1e6,(g.closing.notional??0)/1e6,
      (g.closing.publicRights??0)/1e6,g.inherited/1e6,g.pv/1e6,g.capital/1e6,g.claimPaid/1e6,discount,Math.max(0,g.from-b-16)];
  });
}

// Standalone personal account. Fixed real earnings scale and explicit user assumptions.
export function career(c) {
  const {start,end,rank,mode,path,pause,part,hours,cap,floor,rate,target,extra,gross,fee,technical,term}=c;
  if(end<=start || ![start,end,...(mode==="custom"?[]:[rank]),term].every(Number.isInteger))throw Error('Revisa las edades y los años de cobro.');
  const points=mode==='custom'?path.split(',').map(p=>p.trim().split(':').map(v=>v.trim()?Number(v):NaN)): [[start,rank]];
  if(points[0][0]!==start || points.some(([age,g,h=100,...rest],i)=>rest.length||!(h>=0&&h<=100)||!Number.isInteger(age)||!Number.isInteger(g)||
    g<1||g>100||age>=end||(i&&age<=points[i-1][0])))throw Error('Empieza por la edad inicial y ordena los tramos edad:centil[:jornada %].');
  let ordinary=0,additional=0,paid=0,saved=0,working=0,above=0;
  const rows=[];
  const returns=rates(c,'work',end-start);
  for(let age=start;age<end;age++){
    const group=mode==='limited'?Math.min(100,Math.max(1,rank+c.move*Math.floor((age-start)/5))):points.filter(p=>p[0]<=age).at(-1)[1];
    const stage=mode==='custom'?points.filter(p=>p[0]<=age).at(-1)[2]:undefined;
    const h=age>=pause&&age<pause+c.gap?0:stage!==undefined?stage/100:age>=part?hours/100:1;
    const index=(1+(c.growth??0)/100)**(age-start);
    const scale=c.indexed?index:1;
    const wage=centileWage(group)*h*index, base=Math.min(wage,cap*scale);
    const diverted=Math.max(0,base-floor*scale*(c.prorate?h:1))*rate*target/10000, saving=wage*extra/100;
    if(h)working++;
    if(diverted>0)above++;
    for(let half=0;half<2;half++){
      const factor=Math.sqrt(1+returns[age-start]);
      ordinary=ordinary*factor+diverted/2;
      additional=additional*factor+saving/2;
    }
    paid+=diverted;saved+=saving;
    rows.push([age,group,wage,base,diverted,saving,ordinary,additional,(c.year??2026)+age-start,h*100,cap*scale,floor*scale*(c.prorate?h:1),100*returns[age-start]]);
  }
  const capital=ordinary+additional;
  const divisor=Array.from({length:term*12},(_,i)=>(1+technical/100)**(-(i+1)/12)).reduce((a,b)=>a+b,0);
  const [geo,drop,years,status]=risk(returns);
  return {rows,summary:{'Rentabilidad geométrica laboral %':geo,'Rentabilidad anual del partícipe %':participantReturn(rows,capital),
    'Mayor caída del índice laboral %':drop,'Años bajo máximos (máximo)':years,'Recuperación al jubilarse':status,'Años con jornada positiva':working,'Años con desvío':above,'Años sin desvío entre los cotizados':working-above,
    'Cuotas desviadas €':paid,'Ahorro adicional €':saved,'Rendimiento neto €':capital-paid-saved,
    'Capital €':capital,'Rendimiento sobre capital final %':capital?100*(capital-paid-saved)/capital:null,'Renta temporal €/mes':capital/divisor}};
}

export function payouts(c,capital,factor){
  const year=c.year+c.end-c.start;
  const rate=c.technical/100, month=(1+rate)**(1/12)-1;
  const life=capital/factor(year,c.end,c.sex,1,c.longevityGain??0,Math.sqrt(1+rate)-1)/12;
  const fixed=capital/Array.from({length:12*c.term},(_,i)=>(1+month)**(-i-1)).reduce((a,b)=>a+b,0);
  let balance=capital, preserved=capital;
  const rows=[];
  const path=rates(c,'retired',141-c.end);
  for(let age=c.end;age<=140;age++){
    const pay=age<c.end+c.term?fixed:0;
    const gain=preserved*path[age-c.end];
    preserved+=Math.min(0,gain);
    for(let i=0;i<12;i++)balance=balance*(1+month)-pay;
    if(age>=c.end+c.term-1)balance=0;
    rows.push([age,year+age-c.end,pay,Math.max(0,balance),life,Math.max(0,gain)/12,preserved]);
  }
  return rows;
}

// Conditional annual receipts and end-of-year estates. Mortality is evaluated
// at the two half-year openings, matching the cohort conventions of the motor.
export function comparePayments(c,capital,factor,survive){
  const rows=payouts(c,capital,factor);
  const path=rates(c,'retired',141-c.end);
  const contract=contracts(c,capital,factor,survive),draw=drawdown(c,capital,path);
  const fraction=(c.lifeShare??50)/100;
  const totals=[0,0,0],expected=[0,0,0],estates=[0,0,0],crossings=[null,null,null];
  const pairs=[[0,1],[0,2],[1,2]],signs=[0,0,0];
  const disc=1+c.discount/100;
  let tail=0,temporal=capital;
  for(const [j,row] of rows.entries()){
    const [age,year,t,b,l,g,h]=row;
    const a=contract.steps[2*j],mid=contract.steps[2*j+1],end=mid.s-mid.d;
    const amounts=[t,l,g];
    for(let i=0;i<3;i++)totals[i]+=12*amounts[i];
    // Temporary account pays in arrears. Death occurs after the last monthly
    // payment of the half-year, releasing only the unspent balance.
    for(const step of [a,mid]){
      for(let m=1;m<=6;m++){
        temporal=temporal*(1+c.technical/100)**(1/12)-t;
        expected[0]+=step.s*t/disc**(step.t+m/12);
      }
      estates[0]+=step.d*Math.max(0,temporal)/disc**(step.t+.5);
      expected[1]+=step.s*l*6/disc**step.t;
    }
    expected[2]+=a.s*g*12/disc**(j+1);
    estates[2]+=(a.s-end)*h/disc**(j+1);
    pairs.forEach(([x,y],i)=>{
      const gap=totals[x]-totals[y],sign=Math.abs(gap)<1e-6?0:Math.sign(gap);
      if(signs[i]&&sign!==signs[i]&&crossings[i]==null)crossings[i]=age;
      if(sign)signs[i]=sign;
    });
    tail=contract.quote[0][2]-expected[1];
    row.push(...totals,100*end,...expected,estates[0],estates[2],tail,...draw.years[j],
      fraction*l+(1-fraction)*g,(1-fraction)*h,
      Math.max(0,(c.guarantee??10)-j-1)*contract.protectedAnnual,
      contract.returned===null?null:Math.max(0,capital-(j+1)*contract.returned)*(c.refund??50)/100);
  }
  const terminal=contract.survival*rows.at(-1)[6]/disc**rows.length;
  const split=['Capital dividido',rows[0][20],fraction*contract.quote[0][2]+(1-fraction)*expected[2],
    (1-fraction)*estates[2],null,(1-fraction)*terminal];
  const quote=[...contract.quote,['Temporal',rows[0][2],expected[0],estates[0],null,0],
    ['Rendimientos',rows[0][5],expected[2],estates[2],null,terminal],split];
  const [geo,drop,years,status]=risk(path.slice(0,c.term));
  const annuity=capital*fraction,account=capital-annuity;
  const allocations=[['Vitalicia pura',capital,0],['Garantía de pagos',capital,0],
    ['Devolución parcial',capital,0],['Temporal',0,capital],['Solo rendimientos',0,capital],
    ['Retiradas programadas',0,capital],['Capital dividido',annuity,account]];
  if(allocations.some(([,a,b])=>![a,b].every(Number.isFinite)||a<0||b<0||Math.abs(a+b-capital)>Math.max(.005,capital*1e-14)))
    throw Error('Revisa el reparto del capital.');
  return {rows,crossings,quote,allocations,review:{
    ...contract.diagnostics,'Estado de las retiradas':draw.status,'Mes de agotamiento desde jubilación':draw.emptyMonth,
    'Retiradas · capital inicial €':capital,'Total solicitado €':draw.requested,'Total pagado €':draw.total,'Retiradas incumplidas €':draw.shortfall,
    'Meses con pago insuficiente':draw.missed,'Cobertura %':draw.requested?100*draw.total/draw.requested:null,
    'Dividido · capital vitalicio €':annuity,'Dividido · cuenta individual €':account,
    'Retirada mensual que agota la cuenta al plazo €':draw.sustainable,
    'Edad de agotamiento observada':draw.empty??'No observada','Caída máxima de saldo con retiradas %':draw.loss,
    'Rentabilidad geométrica durante el plazo %':geo,'Caída máxima del índice %':drop,
    'Mayor periodo bajo máximos (años)':years,'Recuperación al plazo':status,
    'Supervivencia al cierre de los 140 años %':contract.survival*100,
    'VA vitalicio posterior a los 140 €':tail
  }};
}
