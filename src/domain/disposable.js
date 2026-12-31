import {anchor} from './household-events.js';
import {payback} from './generations.js';
import {hasBase,unknownBase,inCareer,windowFor,summarizeLife,evidenceLife} from './life-path.js';

export const view35={inspectOrigin:3,inspectDraw:1,claim:67,access:'engine',taxModel:'off',
 workTax:0,publicTax:0,privateTax:0,privateShare:100,employee:0,voluntary:0,savingMode:'account',savingOpen:0,savingRate:0,savingDraw:0,funding:'planned',accountYear:0,exposure:'none',exposurePct:50,gaps:'unknown',pairTolerance:0,historicalSaving:0,
 household:'one',partner:0,otherIncome:0,essentials:0,repStat:'mean'};
const sum=(v,k)=>v.reduce((n,x)=>n+(x[k]??0),0);
const pct=(n,d)=>d>0&&n!=null?100*n/d:null;
const avg=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
const q=(a,p)=>a.length&&!(a.length===1&&p!==.5)?a[Math.max(0,Math.ceil(p*a.length)-1)]:null;

// Age at the beginning of each calendar year. Only completed years are counted.
export function screen(path,o){
 const age=o.year-o.birth;
 const active=path.filter(v=>v.year<o.year&&inCareer(v,o));
 const paid=active.filter(hasBase);
 let first=null,unknown=false;
 const observed=path.find(v=>v.year>=2027&&v.year<=o.year&&v.pension>0)?.year;
 const firstTest=o.access==='engine'?(observed==null?Infinity:observed-o.birth):o.access==='spain'?Math.max(65,o.claim):o.claim;
 for(let a=firstTest;a<=age;a++){
   const year=o.birth+a;
   if(o.access!=='spain'){first=a;break;}
   if(year<2027){unknown=true;continue;}
   const prior=paid.filter(v=>v.year<year);
   const covered=active.filter(v=>v.year<year&&!unknownBase(v)).length;
   if(covered<Math.max(0,Math.min(a,o.leave+1)-o.entry)){unknown=true;continue;}
   if(prior.length>=15&&prior.filter(v=>v.year>=year-15).length>=2&&
      (a>=67||prior.length>=39)){first=a;break;}
 }

 const state=age<firstTest?'Antes del inicio':first!=null?'Inicio alcanzado':unknown?'Cobertura insuficiente':'No cumple el filtro';
 const splitYear=first==null?null:o.birth+first;
 const employment=path.filter(v=>v.h>0&&v.year<=o.year);
 const jobs=employment.filter(v=>inCareer(v,o));
 const publicReceipt=v=>v.public>0&&(o.access==='engine'||splitYear!=null&&v.year>=splitYear);
 const observedRows=path.filter(v=>v.year>=2027&&v.year<=o.year&&!v.noRetirees);
 const receipt=v=>v.year>=2027&&!v.noRetirees&&(o.access==='engine'?v.pension>0:v.private>0||publicReceipt(v));
 const effective=path.find(v=>v.year<=o.year&&receipt(v))?.year;
 const lastWork=jobs.filter(v=>v.year<(effective??splitYear??o.year)).at(-1);
 const closing=path.find(v=>v.year===o.year);
 const careerEnd=jobs.at(-1);
 const beforePension=observed==null?null:jobs.filter(v=>v.year<observed).at(-1);
 return {unknown:path.filter(v=>v.year<=o.year&&inCareer(v,o)&&unknownBase(v)).length,observed,careerEnd,beforePension,effective,closing,
   publicStart:observedRows.find(publicReceipt)?.year,
   privateStart:observedRows.find(v=>v.private>0)?.year,
   atReceipt:observedRows.find(receipt),
   retiredStart:path.find(v=>v.year>=2027&&v.year<=o.year&&v.retired>0)?.year,
   excluded:employment.filter(v=>!inCareer(v,o)).map(v=>v.year),
   effectiveOverlap:jobs.filter(receipt).length,
   reconstructed:paid.filter(v=>v.year<2027).length,simulated:paid.filter(v=>v.year>=2027).length,
   before:splitYear==null?null:paid.filter(v=>v.year<splitYear).length,
   after:splitYear==null?null:paid.filter(v=>v.year>=splitYear).length,
   overlap:jobs.filter(v=>v.year>=2027&&v.pension>0).length,
   state,first,paid:paid.length,recent:paid.filter(v=>v.year>=o.year-15).length,lastWork,
   gap:lastWork?Math.max(0,(effective??splitYear??o.year)-lastWork.year-1):null};
}

// LIRPF arts. 57 and 63. A second identical scale is a scenario assumption.
export function stateScale(x){
 const cuts=[0,12450,20200,35200,60000,300000,Infinity];
 return [.095,.12,.15,.185,.225,.245].reduce((s,r,i)=>s+r*Math.max(0,Math.min(x,cuts[i+1])-cuts[i]),0);
}
export function illustrativeTax(month,age){
 const minimum=5550+(age>65?1150:0)+(age>75?1400:0);
 return 2*Math.max(0,stateScale(month*12)-stateScale(minimum))/12;
}
const resetAt=(o,y,first)=>o.resetYear>0&&(o.resetYear===y||first&&o.resetYear<y);
const priorSaving=o=>12*(o.historicalSaving??0);
const totalKnown=a=>a.length&&a.every(Number.isFinite)?a.reduce((s,n)=>s+n,0):null;
const difference=(a,b)=>a==null||b==null?null:a-b;

export function reconcileHome(rows,ledger,o){
 const initial=o.liquid??0;
 const [,change]=resetInfo(rows,o);
 const start=o.savingMode==='outside'?0:o.savingOpen??0;
 const previous=ledger.length?ledger[0].priorReturn:null;
 const deposits=totalKnown(ledger.map(v=>v.deposit));
 const returns=totalKnown(ledger.map(v=>difference(v.gain,v.loss)));
 const draws=totalKnown(ledger.map(v=>v.draw));
 const retained=totalKnown(rows.map(r=>r[12])),spent=totalKnown(rows.map(r=>r[8]));
 const last=rows.at(-1),complete=last?.[0]===o.year;
 const cash=complete?last[9]:null,account=complete?ledger.at(-1)?.balance:null;
 const predicted=totalKnown([initial,change,start,previous,deposits,returns,draws==null?null:-draws,retained,spent==null?null:-spent]);
 const end=totalKnown([cash,account]);
 return [initial,change,start,previous,deposits,returns,draws,retained,spent,predicted,end,difference(end,predicted)];
}
const auditLabels=['Liquidez inicial','Ajuste por reapertura (+/−)','Saldo inicial de cuenta','Retorno anterior al seguimiento','Depósitos en cuenta','Retorno durante el seguimiento','Retiradas de cuenta (restar)','Excedente retenido','Consumo de liquidez (restar)','Cierre reconstruido','Cuenta + liquidez observadas','Diferencia sin explicar'];

// The balance brought forward is distinct from a new transfer.
export function resetInfo(rows,o){
 const n=rows.findIndex(r=>r[17]!=null);
 if(n<0)return [null,0];
 const before=n?rows[n-1][9]:o.liquid??0;
 return [before,difference(rows[n][17],before)];
}
export function fundingSummary(ledger,o,from=ledger[0]?.year,until=o.year){
 const rows=ledger.filter(v=>v.year>=from&&v.year<=until);
 const years=until-from+1;
 function summarize(key){
  const known=rows.filter(v=>Number.isFinite(v[key]));
  const first=known.find(v=>v[key]>0)?.year??null;
  const complete=years>0&&known.length===years;
  const observed=known.length?known.reduce((sum,v)=>sum+v[key],0):null;
  return {first,confirmed:first!=null&&known.filter(v=>v.year<=first).length===first-from+1?first:null,
   count:complete?known.filter(v=>v[key]>0).length:null,total:complete?observed:null,
   observed,known:known.length,years:years>0?years:0};
 }
 return {essential:summarize('essential'),saving:summarize('uncovered'),all:summarize('gap')};
}

export function autonomy(rows,ledger,o){
 const gap=fundingSummary(ledger,o).essential;
 const complete=gap.total!=null;
 const drained=rows.find(r=>r[9]!=null&&r[9]<.005&&r[8]>0);
 const exhaustion=depletion([...(ledger[0]?.prior??[]),...ledger]);
 return [exhaustion,drained?.[0]??(complete?'Sin agotamiento observado':null),
  gap.first??(complete?'Cubierto hasta el cierre':null),gap.first==null?null:gap.first-o.birth,
  gap.count,gap.total,rows.at(-1)?.[0]===o.year?rows.at(-1)[9]:null,ledger.at(-1)?.year===o.year?ledger.at(-1).balance:null];
}
const autonomyLabels=['Primer agotamiento de la cuenta','Primer consumo total de liquidez observado','Primer gasto esencial sin cubrir observado','Edad en ese ejercicio','Años con gasto esencial sin cubrir','Gasto esencial sin cubrir €','Liquidez final €','Cuenta final €'];
function profileSeries(path,ledger,annual,o){
 const prior=(ledger[0]?.prior??[]).map(v=>[v.year,'Antes del seguimiento',v.balance,null,null,null,null,null,null,null,null]);
 const jobs=new Map(path.map(v=>[v.year,v]));
 return [...prior,...annual.map((r,n)=>{
  const a=ledger[n],v=jobs.get(r[0]);
  const stage=v.h==null?'Empleo desconocido':v.h>0&&inCareer(v,o)?v.hypothetical?'Empleo hipotético':'Empleo':r[0]>o.birth+o.leave?'Tras salida':'Sin empleo';
  const pension=totalKnown([r[2],r[3]]);
  const wealth=a.year<a.first?r[9]:totalKnown([r[9],a.balance]);
  return [r[0],stage+(r[17]!=null?' · reapertura':'')+(pension>0?' · pensión':''),a.balance,r[9],wealth,r[7]==null?null:r[7]+o.essentials,o.essentials,pension,r[10],a.essential,a.uncovered];
 })];
}
export function exposedOptions(record,o){
 const episode=(record.timeline??[]).filter(row=>Number.isFinite(row[4]));
 if(!episode.length)return null;
 return {...o,personalShocks:Object.fromEntries(episode.map(row=>[row[0],row[o.exposure==='portfolio'?5:2]]))};
}
export function depletion(ledger){
 let positive=false;
 for(const v of ledger){
  if(v.balance==null&&v.year<v.first)continue;
  if(v.balance==null)return null;
  if(v.opening>0||v.balance>0)positive=true;
  if(positive&&v.balance<.005)return v.year;
 }
 return positive?'Con saldo':'Sin capital';
}
function episodeCost(rows,ledger,o){
 const start=Math.min(...Object.keys(o.personalShocks)),stop=Math.max(...Object.keys(o.personalShocks));
 const prior=ledger[0]?.prior??[];
 const all=[...prior,...ledger];
 const invested=all.filter(v=>v.year>=start&&v.year<=stop);
 const net=values=>values.length?totalKnown(values.map(v=>difference(v.gain,v.loss))):0;
 const withdrawals=totalKnown(ledger.map(v=>v.draw)),last=rows.at(-1);
 return [invested[0]?.opening??0,net(invested),net(all.filter(v=>v.year>stop)),withdrawals,
  depletion(all),o.essentials>0&&withdrawals!=null?withdrawals/o.essentials:null,
  totalKnown(rows.map(r=>r[10])),...resetInfo(rows,o),
  difference(last?.[0]===o.year?totalKnown([last[9],ledger.at(-1)?.balance]):null,resetInfo(rows,o)[1]),
  last?.[0]===o.year?totalKnown([last[9],ledger.at(-1)?.balance]):null];
}
const costLabels=['Cuenta al inicio del episodio €','Resultado en el episodio €','Resultado posterior €','Retiradas totales €','Primer agotamiento (año)','Retiradas en meses de gastos','Déficit total con ahorro €','Liquidez antes de reabrir €','Ajuste por reapertura €','Cierre menos ajuste (aritmético) €','Cuenta + liquidez al cierre €'];
// End-of-year deposits. Withdrawals are transfers to the household, never pension income.
// Never extend a career before the first observation. Inside the window
// a missing row is unknown, even when hypothetical pensions are set to zero.
export function continuous(path,o){
 const first=path.find(v=>v.year>=2027)?.year;
 if(!first||first>o.year)return path;
 const current=path.filter(v=>v.year>=first&&v.year<=o.year);
 if(current.length===o.year-first+1&&current.every((v,i)=>v.year===first+i))return path;
 const byYear=new Map(current.map(v=>[v.year,v]));
 const out=path.filter(v=>v.year<first);
 for(let year=first;year<=o.year;year++)out.push(byYear.get(year)??{
  year,h:null,wage:null,base:null,missingGroup:true,absent:true,source:'Ejercicio ausente'
 });
 return out;
}

export function householdTracks(o){
 const chosen=['Elegida',o],funded=['Financiada',o.funding==='surplus'?o:{...o,funding:'liquid'}];
 return o.houseTrack==='funded'?[funded]:o.houseTrack==='chosen'?[chosen]:[chosen,funded];
}

export function personalLedger(path,o){
 path=continuous(path,o);
 const outside=o.savingMode==='outside',rows=[];
 const limited=['surplus','liquid'].includes(o.funding);
 let balance=outside?0:o.savingOpen??0,excluded=0,cash=o.liquid??0;
 // An explicit opening may precede the first job. Only the account earns
 // returns in unobserved years. Do not invent household income or expenses.
 const first=path.find(v=>v.year>=2027)?.year;
 const rateAt=(y,capital)=>{
  if(o.exposure==='portfolio'&&Object.hasOwn(o.personalShocks??{},y)&&!Number.isFinite(o.personalShocks[y]))return capital===0?0:null;
  const shock=o.personalShocks?.[y];
  const weight=o.exposure==='full'||o.exposure==='portfolio'?1:o.exposure==='partial'?o.exposurePct/100:0;
  return shock==null?(o.savingRate??0):(1-weight)*(o.savingRate??0)+weight*shock;
 };
 const since=o.accountYear||first;
 const prior=[];
 for(let y=since;y<first&&y<=o.year;y++){
  const opening=balance,rate=rateAt(y,opening);
  const delta=opening==null||rate==null?null:opening*rate/100;
  balance=delta==null?null:opening+delta;
  prior.push({year:y,opening,rate,balance,gain:delta==null?null:Math.max(0,delta),loss:delta==null?null:Math.max(0,-delta)});
 }
 const priorReturn=difference(balance,outside?0:o.savingOpen??0);
 const access=screen(path,o);
 for(const v of path){
  if(v.year<2027||v.year>o.year)continue;
  const y=v.year,active=outside||y>=since;
  if(resetAt(o,y,!rows.length))cash=o.resetCash;
  const opening=active?balance:0,working=inCareer(v,o);
  const due=!active?0:working&&v.h==null&&o.voluntary>0?null:working&&v.h>0?12*(o.voluntary??0):0;
  const rate=rateAt(y,opening),result=opening==null||rate==null?null:opening*rate/100;
  const requested=!outside&&active&&y>o.birth+o.leave?12*(o.savingDraw??0):0;
  const draw=!requested?0:result==null?null:Math.min(Math.max(0,opening+result),requested);
  const pub=v.public??(v.noRetirees?0:null);
  const eligible=o.access==='engine'||access.first!=null&&y>=o.birth+access.first;
  const p={11:eligible?pub:access.state==='Cobertura insuficiente'&&y>=o.birth+Math.max(65,o.claim)?null:0,12:v.private??(v.noRetirees?0:null)};
  const before=householdFlow(v,o,p,{draw,paid:0}).margin;
  const resources=before==null?null:12*before;
  let paid=due;
  if(limited&&due>0){
   const reserve=o.funding==='liquid'?cash:0;
   paid=resources==null?null:resources>=due?due:reserve==null?null:Math.min(due,Math.max(0,resources+reserve));
  }
  const deposit=outside?0:paid;
  excluded=outside?(paid==null||excluded==null?null:excluded+paid):0;
  if(active)balance=result==null||deposit==null||draw==null?null:Math.max(0,opening+result+deposit-draw);
  const margin=resources==null||paid==null?null:resources-paid;
  const shortage=margin==null||cash==null?null:-margin-cash;
  const gap=shortage==null?null:shortage<.005?0:shortage>paid&&shortage-paid<.005?paid:shortage;
  const uncovered=paid===0?0:gap==null?null:Math.min(paid,gap);
  const essential=gap==null?null:gap-uncovered;
  cash=margin==null||cash==null?null:Math.max(0,cash+(margin<0?margin:margin*(o.keep??0)/100));
  rows.push({...(!rows.length?{prior,priorReturn}:{}),year:y,absent:!!v.absent,h:working?v.h:0,pub:p[11],priv:p[12],pension:p[11]==null||p[12]==null?null:p[11]+p[12],opening,deposit,gain:result==null?null:Math.max(0,result),loss:result==null?null:Math.max(0,-result),draw,balance:active?balance:null,excluded,due,paid,uncovered,essential,gap,rate,cash,annualMargin:margin,first:since});
 }
 return rows;
}
export function net(path,o,account=null,history=null){
 const ledger=history??personalLedger(path,o);
 account??=ledger.at(-1);
 const s=screen(path,o),t=path.at(-1),valid=t?.year===o.year;
 const publicGross=valid?(t.public??(t.noRetirees?0:null)):null,privateGross=valid?(t.private??(t.noRetirees?0:null)):null;
 const publicCash=o.access==='engine'||s.first!=null?publicGross:s.state==='Cobertura insuficiente'?null:0;
 const gross=publicCash==null||privateGross==null?null:publicCash+privateGross;
 const wages=s.lastWork?.wage==null?null:s.lastWork.wage/12;
 const enabled=o.taxModel==='rates',scale=o.taxModel==='scale';
 const fee=wages==null?null:wages*o.employee/100;
 const wageTax=wages==null?null:scale?illustrativeTax(wages-fee,s.lastWork.year-o.birth):enabled?wages*o.workTax/100:null;
 const contribution=s.lastWork?.year>=2027?ledger.find(r=>r.year===s.lastWork.year)?.paid:priorSaving(o);
 const workNet=wageTax==null||contribution==null?null:wages-fee-wageTax-contribution/12;
 const taxablePrivate=privateGross==null?null:privateGross*o.privateShare/100;
 const charge=gross==null?null:illustrativeTax(publicCash+taxablePrivate,o.year-o.birth);
 const pt=scale?(charge==null?null:charge*(publicCash/(publicCash+taxablePrivate||1))):enabled&&publicCash!=null?publicCash*o.publicTax/100:null;
 const ft=scale?(charge==null?null:charge-pt):enabled&&taxablePrivate!=null?taxablePrivate*o.privateTax/100:null;
 const pension=gross==null||pt==null||ft==null?null:gross-pt-ft;
 const cash=valid?householdFlow(t,o,{11:publicCash,12:privateGross},account):{};
 const household=cash.margin==null?null:cash.margin+o.essentials;
 return [o.access==='engine'?'Sin filtro':s.state,o.access==='engine'?null:s.first,s.paid,s.recent,s.lastWork?.year??null,o.access==='engine'?null:s.gap,
   wages,fee,wageTax,workNet,valid?t.pension:null,publicCash,privateGross,gross,pt,ft,pension,
   pct(gross,wages),pct(pension,workNet),pension==null||workNet==null?null:pension-workNet,
   household,cash.margin??null,pension==null?null:Math.max(0,o.goal-pension),pension==null?null:pension-o.essentials,cash.labour??null,cash.tax??null,cash.aid??null,cash.personal??null];
}
const names=['Estado del filtro público','Primera edad compatible','Años con base anteriores al cierre','Con base en los últimos 15','Último empleo previo al cobro, acceso o cierre','Años completos de espera hasta cobro, acceso o cierre',
 'Salario bruto mensual de ese empleo','Cuota del trabajador','IRPF salarial estimado','Salario disponible tras ahorro',
 'Pensión imputada por el motor','Pública tras filtro','Privada del motor','Pensión bruta del ensayo',
 'IRPF público estimado','IRPF privado estimado','Pensión neta aislada','Sustitución bruta sobre salario previo %','Sustitución disponible sobre salario previo %','Cambio disponible mensual',
 'Hogar neto mensual','Margen efectivo del hogar','Falta para meta neta sin financiar','Margen con solo pensión','Trabajo tras cuota y ahorro, antes de IRPF','Impuesto conjunto personal','Ayuda neta','Renta personal con ayuda'];

export function householdFlow(v,o,p,account){
  const age=v.year-o.birth,working=inCareer(v,o)&&v.h>0;
  const wage=v.h==null&&inCareer(v,o)?null:working?v.wage==null?null:v.wage/12:0;
  const known=o.otherIncome+(account?.draw??0)/12+(['one','single'].includes(o.household)?0:o.partner);
  const before=v.noRetirees||p[11]===0&&p[12]===0;
  const pub=p[11]??(v.noRetirees?0:null),priv=p[12]??(v.noRetirees?0:null);
  const aid=v.h==null&&o.bridgeAid>0?null:!working&&before?(o.bridgeAid??0):0;
  const base=wage==null?null:wage*(1-o.employee/100);
  const taxable=priv==null?null:priv*o.privateShare/100;
  const tax=[base,pub,priv].includes(null)?null:o.taxModel==='scale'?illustrativeTax(base+pub+taxable,age):
   o.taxModel==='rates'?(wage*o.workTax+pub*o.publicTax+taxable*o.privateTax)/100:base+pub+priv===0?0:null;
  const saved=working?(account&&'paid' in account?account.paid==null?null:account.paid/12:o.voluntary):0;
  const margin=tax==null||account?.draw===null||v.h===null||saved==null?null:
   account?.annualMargin!=null?account.annualMargin/12:known+aid+base+pub+priv-tax-saved-o.essentials;

  return {wage,pub,priv,known,aid,tax,margin,personal:margin==null?null:margin+o.essentials-known,
   labour:base==null||saved==null?null:base-saved};
}

export function bridge(path,o,ledger=personalLedger(path,o)){
 path=continuous(path,o);
 const rows=[];
 let since=null,periodGap=null,count=0,local=0;
 let cash=o.liquid,total=0,balance=0,required=0,firstGap=null,firstUnknown=null,lastKnown=cash;
 for(const [i,v] of path.entries()){
  if(v.year<2027||v.year>o.year)continue;
  const current={...o,year:v.year},account=ledger[rows.length],p=net(path.slice(0,i+1),current,account,ledger);
  const {wage,pub,priv,known,aid,tax,margin}=householdFlow(v,o,p,account);
  const reset=resetAt(o,v.year,!rows.length);
  since??=v.year;
  if(reset){since=v.year;periodGap=null;local=0;cash=lastKnown=o.resetCash;balance=required=0;}
  const annual=margin==null?null:account?.annualMargin??12*margin;
  const deficit=annual==null?null:Math.max(0,-annual);
  const saved=annual==null?null:Math.max(0,annual)*(o.keep??0)/100;
  const draw=cash==null||margin==null?null:Math.min(cash,deficit);
  if(deficit==null){firstUnknown??=v.year;cash=balance=required=null;}
  else{
   total+=deficit;
   if(cash!=null){
    cash+=saved-draw;lastKnown=cash;
    balance+=saved-deficit;required=Math.max(required,-balance);
    if(deficit-draw>=.005){firstGap??=v.year;periodGap??=v.year;count++;local++;}
   }
  }
  const other=aid==null||account?.draw===null?null:known+aid;
  rows.push([v.year,wage,pub,priv,other,other==null?null:other-o.essentials,tax,margin,draw,cash,account?account.gap:draw==null?null:deficit-draw<.005?0:deficit-draw,total,saved,required,firstGap,firstUnknown,lastKnown,reset?o.resetCash:null,since,periodGap,count,local,cash==null||margin==null?null:margin<0?cash/-margin:'Sin consumo']);
 }
 for(const [i,row] of rows.entries()){
  let future='Sin déficit hasta cierre';
  for(const next of rows.slice(i+1)){
   if(next[17]!=null){future='Nueva apertura';break;}
   if(next[10]==null){future='Sin dato';break;}
   if(next[10]>0){future=next[0];break;}
  }
  row.push(i===rows.length-1?null:future);
 }
 return rows;
}
export function profileFlows(path,o,s=screen(path,o)){
 const flows=[];
 const missing=reason=>({flows:[],result:null,reason});
 if(s.state==='Cobertura insuficiente')return missing(s.state);
 for(const v of path.filter(v=>v.year>=2027&&v.year<=o.year)){
  const access=o.access==='engine'||(s.first!=null&&v.year-o.birth>=s.first);
  const working=inCareer(v,o)&&v.h!==0;
  if(working&&(!Number.isFinite(v.regular)||!Number.isFinite(v.additional)))return missing('Cuotas sin identificar · '+v.year);
  if(!v.noRetirees&&(!Number.isFinite(v.private)||(access&&!Number.isFinite(v.public))))return missing('Prestación sin identificar · '+v.year);
  flows.push({year:v.year,dues:working?v.regular:0,saving:working?v.additional:0,legacySum:0,ndcSum:0,extraRentSum:0,unclaimed:0,
   paygSum:access&&!v.noRetirees?12*v.public:0,privateSum:v.noRetirees?0:12*v.private});
 }
 return flows.length?{flows,result:payback(flows,o.discount)}:missing('Sin años observados');
}
const householdLabels=['Salario bruto','Cuota del trabajador','Pública bruta','Privada bruta','Otros ingresos y ayudas sin retiradas','Impuestos personales','Gastos esenciales','Ahorro solicitado','Aportado o excluido','Solicitud sin aportar','Aportación sin financiación identificada','Rendimiento neto de pérdidas','Retiradas al hogar','Déficit total con ahorro','Excedente no retenido','Liquidez al cierre','Cuenta personal al cierre','Cuenta + liquidez al cierre','Años con margen conocido','Años seguidos','Salario conocido €','Cuota conocida €','Años con salario conocido','Cobertura salarial %'];
export function householdTotals(rows,ledger,o){
 const total=f=>{
  const a=rows.map((r,i)=>f(r,ledger[i]));
  return a.length&&a.every(Number.isFinite)?a.reduce((s,n)=>s+n,0):null;
 };
 const annual=k=>total(r=>r[k]==null?null:12*r[k]);
 const wage=annual(1),due=total((r,a)=>a.due),paid=total((r,a)=>a.paid);
 const last=rows.at(-1),cash=last?.[0]===o.year?last[9]:null,account=last?.[0]===o.year?ledger.at(-1)?.balance:null;
 return [wage,wage==null?null:wage*o.employee/100,annual(2),annual(3),total((r,a)=>a.draw==null||r[4]==null?null:12*r[4]-a.draw),
  annual(6),12*o.essentials*rows.length,due,paid,due==null||paid==null?null:due-paid,total((r,a)=>a.uncovered),
  total((r,a)=>a.gain==null?null:a.gain-a.loss),total((r,a)=>a.draw),total(r=>r[10]),
  total(r=>r[7]==null?null:Math.max(0,12*r[7])-r[12]),cash,account,cash==null||account==null?null:cash+account,
  rows.filter(r=>r[7]!=null).length,rows.length,
  totalKnown(rows.filter(r=>r[1]!=null).map(r=>12*r[1])),totalKnown(rows.filter(r=>r[1]!=null).map(r=>12*r[1]*o.employee/100)),
  rows.filter(r=>r[1]!=null).length,pct(rows.filter(r=>r[1]!=null).length,rows.length)];
}
export function pairedStats(a,b,tolerance=0){
 const diff=a.flatMap((x,i)=>Number.isFinite(x)&&Number.isFinite(b[i])?[x-b[i]]:[]).sort((x,y)=>x-y);
 const n=diff.length,greater=diff.filter(v=>v>tolerance).length,less=diff.filter(v=>v< -tolerance).length;
 return [n,a.length,a.length-n,avg(diff),q(diff,.1),q(diff,.5),q(diff,.9),pct(greater,n),pct(less,n),pct(n-greater-less,n)];
}
// Mirror the same career with deposits capped by actual resources.
// Retirements draw only from the capital built in this second account.
export function fundedLedger(path,o,ledger){
 return o.funding==='surplus'||o.funding==='liquid'||!o.voluntary?ledger:
  personalLedger(path,{...o,funding:'liquid'});
}
export const wealth=v=>v?.cash==null?null:v.year<v.first?v.cash:v.balance==null?null:v.balance+v.cash;

function fundingReport(sheets,label,path,o,ledger,annual){
 const funded=fundedLedger(path,o,ledger);
 let need=0,used=0,short=0;
 const add=(a,b)=>a==null||b==null?null:a+b;
 ledger.forEach((v,i)=>{
  const f=funded[i],row=annual[i],gross=v.annualMargin==null?null:Math.max(0,-v.annualMargin);
  need=add(need,gross);used=add(used,row[8]);short=add(short,v.gap);
  sheets.FinanciacionHogar.push([label,v.year,gross,row[8],v.essential,v.uncovered,v.gap,need,used,short,
   v.paid,f.paid,f.gain==null?null:f.gain-f.loss,f.draw,f.balance,f.cash,wealth(v),wealth(f)]);
 });
 const exit=anchor(ledger,o,'exit'),first=fundingSummary(ledger,o).essential;
 const exhaustion=depletion([...(ledger[0]?.prior??[]),...ledger]);
 const drained=annual.find(r=>r[9]!=null&&r[9]<.005&&r[8]>0);
 const event=(name,year,status)=>sheets.HitosHogar.push([label,name,year??null,year==null?null:year-o.birth,status??'Confirmado']);
 event('Último empleo',exit.year?exit.year-1:null,exit.error);
 for(const [key,name] of [['public','Primera pública'],['private','Primera privada'],['full','Primera pensión sin empleo']]){
  const m=anchor(ledger,o,key);event(name,m.year,m.error);
 }
 event('Agotamiento de cuenta',Number.isFinite(exhaustion)?exhaustion:null,Number.isFinite(exhaustion)?null:exhaustion??'Saldo desconocido');
 event('Consumo total de liquidez',drained?.[0],drained?'Observado':first.total==null?'Cobertura incompleta':'Sin consumo total observado');
 event('Primera carencia esencial',first.first,first.confirmed?null:first.first?'Observada tras laguna':first.total==null?'Cobertura incompleta':'Sin carencia');
 const last=ledger.at(-1),end=funded.at(-1);
 const sumPaid=items=>totalKnown(items.map(v=>v.paid));
 sheets.CapitalHogar.push([label,o.funding==='liquid'?'Excedente y liquidez':o.funding==='surplus'?'Solo excedente':'Programado',
  sumPaid(ledger),sumPaid(funded),totalKnown(ledger.map(v=>v.uncovered)),last?.year===o.year?wealth(last):null,end?.year===o.year?wealth(end):null]);
}

function compareHousehold(sheets,label,path,o,stress){
 for(const [name,settings] of householdTracks(o)){
  for(const scenario of ['Central',...(stress?['Episodio']:[])]){
   const cfg=scenario==='Central'?settings:{...settings,personalShocks:stress.personalShocks};
   const ledger=personalLedger(path,cfg),last=ledger.at(-1),complete=last?.year===o.year;
   const gap=fundingSummary(ledger,cfg).essential;
   const state=depletion([...(ledger[0]?.prior??[]),...ledger]);
   const netEnd=complete?net(path,cfg,last,ledger):[];
   const years=gap.confirmed!=null?gap.confirmed-ledger[0].year:gap.total===0?gap.years:null;
   const capital=ledger.find(v=>v.year===o.birth+o.leave+1)?.opening;
   const all=[...(ledger[0]?.prior??[]),...ledger];
   const shocks=all.filter(v=>Object.hasOwn(stress?.personalShocks??{},v.year));
   const sum=k=>totalKnown(ledger.map(v=>v[k]));
   sheets.ResumenTrayectorias.push([label,name,scenario,netEnd[11]??null,netEnd[12]??null,netEnd[16]??null,netEnd[20]??null,
    sum('draw'),complete?wealth(last):null,Number.isFinite(state)?state-o.birth:state,
    gap.first,gap.confirmed,years,gap.count,gap.total, fundingSummary(ledger,cfg).all.total,capital??null,
    shocks.length?totalKnown(shocks.map(v=>v.loss)):null,gap.known,gap.years]);
   for(const v of ledger){
    sheets.DetalleTrayectorias.push([label,name,scenario,v.year,v.absent?'Fila ausente':v.annualMargin==null?'Datos parciales':'Observado',
     v.paid,v.gain,v.loss,v.draw,v.annualMargin==null?null:v.annualMargin/12+cfg.essentials,v.essential,v.uncovered,v.cash,v.balance,wealth(v)]);
   }
  }
 }
}

export function lifeSheets(records,o){
 if(!records[0].careers)return {};
 records=records.map(r=>({...r,careers:r.careers.map(draw=>draw.map(path=>continuous(path,o)))}));
 if(o.gaps==='zero')records=records.map(r=>({...r,careers:r.careers.map(draw=>draw.map(path=>path.map(v=>
   v.hypothetical?{...v,noRetirees:true}:v)))}));
 const totals=[],samplesByCase=[],balances=[],costs=[],survival=[],independence=[];
 const i=o.inspectOrigin-1;
 const options={...windowFor(o,i),trace:o.inspectDraw};
 const paths=records.map(r=>r.careers.map(v=>v[i]));
 const chosen=paths.map(p=>p[o.inspectDraw-1]);
 const selected=paths.map(p=>({life:summarizeLife(p,options)}));
 const sheets=evidenceLife(selected);
 const exposure=v=>v?.retired+v?.workers>0?100*(v.retired/(v.retired+v.workers)):null;
 sheets.Jubilacion=[['Caso','Hito observado','Año','Edad','Exposición a jubilación %','Pensión por jubilado €/mes','Pensión por integrante al cierre del año €/mes','Salario del perfil €/mes','Pensión imputada tras filtro €/mes']];
 sheets.Referencias=[['Caso','Referencia salarial','Desde','Hasta','Empleos anuales','Bruto €/mes','Neto disponible €/mes','Sustitución bruta al cierre %','Disponible al cierre %']];
 const timelines=chosen.map(path=>screen(path,options));
 const monthly=job=>job?.wage==null?null:job.wage/12;
 sheets.HitosPerfil=[['Perfil simulado · réplica '+o.inspectDraw,'Alternativa','Referencia','Δ'],
  ...[
   ['Primera jubilación del decil (exposición positiva)',s=>s.retiredStart],
   ['Primera pensión positiva del motor',s=>s.observed],
   ['Primer cobro público positivo tras filtro',s=>s.publicStart],
   ['Primer cobro privado positivo',s=>s.privateStart],
   ['Primer cobro positivo del perfil tras el filtro público',s=>s.effective],
   ['Años de empleo y cobro tras filtro',s=>s.effectiveOverlap,true],
   ['Empleo del grupo fuera de la carrera (años)',s=>s.excluded.join(', ')||'Ninguno'],
   ['Jubilación sobre empleo y jubilación equivalentes al primer cobro %',s=>exposure(s.atReceipt),true],
   ['Jubilación sobre empleo y jubilación equivalentes al cierre %',s=>exposure(s.closing),true],
   ['Población del decil al cierre',s=>s.closing?.people,true],
   ['Capital individual agregado del decil M€',s=>s.closing?.own,true],
   ['Reserva común atribuida al decil M€',s=>s.closing?.pool,true],
   ['Patrimonio total del decil M€',s=>s.closing?.stock,true],
   ['Capital individual agregado / población del decil €',s=>s.closing?.people>0&&s.closing.own!=null?s.closing.own*1e6/s.closing.people:null,true],
   ['Último empleo previo a la primera pensión del motor',s=>s.beforePension?.year],
   ['Salario previo a la primera pensión del motor €/mes',s=>monthly(s.beforePension),true],
   ['Último empleo hasta el cierre',s=>s.careerEnd?.year],
   ['Último salario hasta el cierre €/mes',s=>monthly(s.careerEnd),true],
   ['Años con empleo y pensión positiva del motor',s=>s.overlap,true],
   ['Años sin base identificable hasta el cierre',s=>s.unknown,true],
   ['Años con base antes del acceso',s=>s.before,true],
   ['Años con base desde el acceso',s=>s.after,true],
   ['Años con base reconstruidos hasta 2026',s=>s.reconstructed,true],
   ['Años con base simulados desde 2027',s=>s.simulated,true]
  ].map(([label,f,delta])=>{
   const [a,b]=timelines.map(s=>f(s)??null);
   return [label,a,b,delta&&a!=null&&b!=null?a-b:null];
  })];
 if(o.inspectOrigin!==o.origin&&o.baseline?.trim()){
   for(const row of sheets.ContrasteAnual.slice(1))row.splice(5,3,'Referencia de otro origen',null,null);
 }
 sheets.CompararRetorno=[['Caso','Escala','Cobertura','Desde','Años aportando','Años cobrando','Cuotas €','Extra €','Pública €','Privada €','Otros pagos del grupo €','Recuperación','Mantenida','Descontada','Descontada mantenida','Solapamiento','Fase']];
 sheets.RetornoPerfil=[['Caso','Réplica','Acceso','Primer déficit recuperado','Edad','Mantenido desde','Descontado desde','Fase del perfil sintético']];
 chosen.forEach((path,j)=>{
  const s=screen(path,options);
  const {result,flows,reason}=profileFlows(path,options,s);
  const label=j?'Referencia':'Alternativa';
  const group=records[j].years.flatMap(({year,rows})=>rows.filter(v=>v.birth===o.birth&&v.origin===o.inspectOrigin).map(v=>({...v,year})));
  const peak=Math.max(0,...group.map(v=>v.people));
  const summary=(name,rows,scale,r,coverage)=>{
   const total=f=>scale?rows.reduce((n,v)=>n+f(v),0)/scale:null;
   sheets.CompararRetorno.push([label,name,coverage,rows[0]?.year??null,scale?rows.filter(v=>v.dues+v.saving>0).length:null,
    scale?rows.filter(v=>v.legacySum+v.paygSum+v.ndcSum+v.privateSum+v.extraRentSum+v.unclaimed>0).length:null,
    total(v=>v.dues),total(v=>v.saving),total(v=>v.legacySum+v.paygSum+v.ndcSum),total(v=>v.privateSum+v.extraRentSum),total(v=>v.unclaimed),
    r?.first??null,r?.sustained??null,r?.discounted??null,r?.maintained??null,r?.overlap?'Sí':r?'No':null,r?.phase??null]);
  };
  summary('D'+o.inspectOrigin+' · réplica 1',group,peak,peak?payback(group,o.discount):null,records[j].lifetime?.[o.birth+'/'+o.inspectOrigin]?.coverage??'Sin datos');
  summary('Perfil · réplica '+o.inspectDraw,flows,result?1:0,result,reason||s.state);
  sheets.RetornoPerfil.push([j?'Referencia':'Alternativa',o.inspectDraw,s.state,result?.first??null,result?.first?result.first-o.birth:null,result?.sustained??null,result?.maintained??null,result?.phase??reason]);
 });
 const [a,b]=chosen.map(p=>net(p,options));
 sheets.Disponible=[['Cierre · €/mes salvo indicación','Alternativa','Referencia','Δ'],
  ...names.map((k,j)=>[k,a[j],b[j],j>=6&&Number.isFinite(a[j])&&Number.isFinite(b[j])?a[j]-b[j]:null])];
 sheets.Puente=[['Caso','Año','Salario bruto/mes','Pública/mes','Privada/mes','Otros con retirada y ayuda/mes','Otros menos gastos','Impuesto/mes','Margen/mes','Retiro líquido anual','Liquidez final','Pendiente anual tras reservas','Necesidad conocida acumulada antes de reservas','Excedente retenido anual','Liquidez mínima inicial del tramo','Primer déficit sin cubrir observado','Primera laguna','Última liquidez conocida','Apertura declarada','Desde','Primer déficit del tramo','Años con déficit histórico','Años con déficit del tramo','Meses a margen constante al cierre','Primer déficit futuro proyectado','Margen acumulado del tramo conocido €']];
 if(o.bounds&&o.bounds!=='off')sheets.Intervalos=[['Caso','Año','Origen','Margen mínimo €/mes','Margen máximo €/mes','Liquidez inferior','Liquidez superior','Apertura necesaria · renta baja','Apertura necesaria · renta alta','Primer posible del tramo','Primer inevitable del tramo','Desde','Primer posible histórico','Primer inevitable histórico','Cuenta + liquidez inferior €','Cuenta + liquidez superior €']];
 sheets.Relevo=[['Caso','Primer cobro tras filtro','Edad solicitada','Año compatible','Primera pensión positiva simulada','Cobertura','Último año de referencia','Último empleo al cierre','Años solapados','Base salarial','N salarios','Bruto mensual medio','Sustitución al inicio %','Al cierre %','Cambio real pensión %','Neto salarial medio','Sustitución disponible al cierre %']];
 sheets.AhorroPersonal=[['Caso','Año','Apertura €','Aportado €','Ganancia €','Pérdida €','Retirada al hogar €','Saldo €','Excluido acumulado €','Liquidez €','Cuenta + liquidez €','Solicitado €','Aportado o excluido €','Sin aportar €','Aportado sin financiación €','Apertura desde']];
 sheets.ResumenTrayectorias=[['Caso','Trayectoria','Mercado','Pública €/mes','Privada €/mes','Neta €/mes','Hogar €/mes','Retiradas €','Patrimonio €','Agotamiento (edad o estado)','Primera carencia observada','Primera confirmada','Años iniciales cubiertos','Años con carencia','Esenciales pendientes €','Total pendiente €','Cuenta al salir del trabajo €','Pérdidas en años del episodio €','Años conocidos','Periodo (años)']];
 sheets.DetalleTrayectorias=[['Caso','Trayectoria','Mercado','Año','Información','Aportado o excluido €','Ganancia €','Pérdida €','Retirada €','Hogar €/mes','Esenciales pendientes €','Ahorro sin financiar €','Liquidez €','Cuenta €','Patrimonio €']];
 sheets.HitosHogar=[['Caso','Hito','Año','Edad','Situación']];
 sheets.CapitalHogar=[['Caso','Financiación','Aportado o excluido €','Con recursos €','Sin financiar €','Patrimonio teórico €','Patrimonio financiado €']];
 sheets.FinanciacionHogar=[['Caso','Año','Necesidad antes de reservas','Reservas usadas','Esenciales pendientes','Ahorro sin financiar','Total pendiente','Necesidad acumulada','Reservas usadas acumuladas','Pendiente acumulado','Aportado o excluido','Con recursos','Rendimiento financiado','Retirada financiada','Cuenta financiada','Liquidez financiada','Patrimonio teórico','Patrimonio financiado']];
 sheets.Necesidades=[['Caso','Concepto','Primero observado','Primero confirmado','Años conocidos','Años del periodo','Suma conocida €','Total completo €']];
 sheets.VidaHogar=[['Caso','Año','Etapa','Cuenta €','Liquidez €','Patrimonio €','Ingresos netos con retiradas €/mes','Gastos €/mes','Pensión bruta €/mes','Déficit total €/año','Esenciales sin cubrir €/año','Ahorro sin financiar €/año']];
 sheets.CrisisPersonal=[['Caso','Año','Retorno central %','Retorno expuesto %','Saldo central €','Saldo expuesto €','Δ saldo €','Retirada expuesta €','Liquidez expuesta €','Pendiente anual tras reservas €']];
 sheets.Pares=[['D origen','Pares válidos','Total','Δ media bruta tras filtro','P10 Δ','Mediana Δ','P90 Δ']];
 for(let d=0;d<10;d++){
  const diff=records[0].careers.flatMap((v,n)=>{
   const a=v[d],b=records[1].careers[n]?.[d],opts=windowFor(o,d);
   const x=net(a,opts)[13],y=b?net(b,opts)[13]:null;
   return Number.isFinite(x)&&Number.isFinite(y)?[x-y]:[];
  }).sort((a,b)=>a-b);
  sheets.Pares.push([d+1,diff.length,records[0].careers.length,avg(diff),q(diff,.1),q(diff,.5),q(diff,.9)]);
 }
 chosen.forEach((path,j)=>{
  const label=j?'Referencia':'Alternativa',s=screen(path,options);
  const compatible=s.first==null?null:o.birth+s.first;
  const start=s.effective??null;
  const jobs=path.filter(v=>v.h>0&&v.year<=o.year&&inCareer(v,options));
  const prior=jobs.filter(v=>v.year<(start??compatible??o.year));
  const observed=s.observed??null;
  const firstData=path.find(v=>v.year>=2027)?.year;
  const clipped=start!=null&&firstData!=null&&(start<firstData||start===firstData);
  const initial=start==null||clipped?null:net(path.filter(v=>v.year<=start),{...options,year:start})[13];
  const closing=net(path,options),end=closing[13];
  const cohort=path.filter(v=>v.year>=2027&&v.year<=o.year);
  for(const [name,v] of [
   ['Primer cobro del decil',cohort.find(v=>v.year===observed)],
   ['Primer cobro del perfil',cohort.find(v=>v.year===start)],
   ...[10,25,50,75,90].map(limit=>[limit+' % o más',cohort.find(v=>exposure(v)>=limit)]),
   ['Cierre',cohort.find(v=>v.year===o.year)]
  ]){
   const individual=v?net(path.filter(t=>t.year<=v.year),{...options,year:v.year})[13]:null;
   const perHead=v?.people>0?(v.noRetirees?0:v.pension==null?null:v.pension*v.retired/v.people):null;
   sheets.Jubilacion.push([label,name,v?.year??null,v?v.year-o.birth:null,exposure(v),v?.pension??null,perHead,
    v?(inCareer(v,options)&&v.h>0?monthly(v):0):null,individual]);
  }
  const ledger=personalLedger(path,options);
  const references=[
   ['Previo al primer cobro',start==null?[]:prior.slice(-1)],
   ['Último empleo observado',jobs.slice(-1)],
   ['Últimos cinco empleos anuales',jobs.slice(-5)],
   ['Previo al primer cobro público',s.publicStart==null?[]:jobs.filter(v=>v.year<s.publicStart).slice(-1)],
   ['Carrera hasta el cierre',jobs]
  ];
  for(const [name,w] of references){
   const salary=w.length&&w.every(v=>Number.isFinite(v.wage))?avg(w.map(v=>v.wage/12)):null;
   const paidAt=v=>v.year<2027?priorSaving(o):ledger.find(r=>r.year===v.year)?.paid;
   const available=salary==null||o.taxModel==='off'||w.some(v=>paidAt(v)==null)?null:avg(w.map(v=>{
    const gross=v.wage/12,base=gross*(1-o.employee/100);
    return base-paidAt(v)/12-(o.taxModel==='scale'?illustrativeTax(base,v.year-o.birth):gross*o.workTax/100);
   }));
   sheets.Referencias.push([label,name,w[0]?.year??null,w.at(-1)?.year??null,w.length,salary,available,pct(end,salary),pct(closing[16],available)]);
   const coverageRow=!w.length?'Sin referencia':w.some(v=>v.year<2027)?'Incluye reconstrucción':clipped?'Inicio anterior o ya en curso':'Dentro del seguimiento';
   const initialRate=start!=null&&w.at(-1)?.year<start?pct(initial,salary):null;
   sheets.Relevo.push([label,start,options.access==='engine'?null:o.claim,options.access==='engine'?null:compatible,observed,coverageRow,w.at(-1)?.year??null,jobs.at(-1)?.year??null,start==null?null:s.effectiveOverlap,name,w.length,salary,initialRate,pct(end,salary),initial>0&&end!=null?100*(end/initial-1):null,available,pct(closing[16],available)]);
  }
  const annual=bridge(path,{liquid:0,bridgeAid:0,...options},ledger);
  fundingReport(sheets,label,path,options,ledger,annual);
  totals.push(householdTotals(annual,ledger,options));
  balances.push(reconcileHome(annual,ledger,options));
  const gaps=fundingSummary(ledger,options);
  for(const [name,g] of [['Gasto esencial',gaps.essential],['Ahorro sin financiar',gaps.saving],['Total',gaps.all]]){
   sheets.Necesidades.push([label,name,g.first,g.confirmed,g.known,g.years,g.observed,g.total]);
  }
  independence.push(autonomy(annual,ledger,options));
  sheets.VidaHogar.push(...profileSeries(path,ledger,annual,options).map(r=>[label,...r]));
  const stress=exposedOptions(records[j],options);
  compareHousehold(sheets,label,path,options,stress);
  if(stress){
   const changed=personalLedger(path,stress),cash=bridge(path,stress,changed);
   const shocks=stress.personalShocks;
   costs.push([episodeCost(annual,ledger,stress),episodeCost(cash,changed,stress)]);
   for(const [n,v] of (changed[0]?.prior??[]).entries()){
    const base=ledger[0].prior[n];
    sheets.CrisisPersonal.push([label,v.year,base.rate,v.rate??'Sin serie neta completa',base.balance,v.balance,difference(v.balance,base.balance),null,null,null]);
   }
   changed.forEach((v,n)=>{
    if(v.year<Math.min(...Object.keys(shocks))||(!(v.year in shocks)&&v.year!==o.year))return;
    const base=ledger[n];
    const missing=v.rate==null||v.year>=v.first&&v.balance==null&&base.balance!=null;
    sheets.CrisisPersonal.push([label,v.year,base.rate,missing?'Sin serie neta completa':v.year<v.first?'Sin cuenta':v.opening===0?'Sin capital expuesto':v.rate,
     base.balance,v.balance,difference(v.balance,base.balance),v.draw,cash[n][9],cash[n][10]]);
   });
  }
  ledger.forEach(({year,opening,deposit,gain,loss,draw,balance,excluded,due,paid,uncovered,first},i)=>{
   const cash=annual[i][9];
   sheets.AhorroPersonal.push([label,year,opening,deposit,gain,loss,draw,balance,excluded,cash,
    year<first?cash:balance==null||cash==null?null:balance+cash,due,paid,due==null||paid==null?null:due-paid,uncovered,first]);
  });
  let accumulated=null;
  for(const row of annual){
   accumulated=row[7]==null?null:(row[0]===o.resetYear?0:accumulated??0)+12*row[7];
   sheets.Puente.push([label,...row,accumulated]);
  }
  if(sheets.Intervalos)for(const [n,row] of bounds(annual,options).entries()){
   const value=ledger[n].balance;
   sheets.Intervalos.push([label,...row,...[4,5].map(k=>row[k]==null?null:ledger[n].year<ledger[n].first?row[k]:value==null?null:value+row[k])]);
  }

 });
 sheets.Autonomia=[['Desde el primer ejercicio seguido','Alternativa','Referencia'],...autonomyLabels.map((s,k)=>[s,...independence.map(v=>v[k])])];
 sheets.ConciliacionHogar=[['Patrimonio €','Alternativa','Referencia','Δ'],...auditLabels.map((label,k)=>{
  const [a,b]=balances.map(values=>values[k]);
  return [label,a,b,difference(a,b)];
 })];
 if(sheets.CrisisPersonal.length===1)delete sheets.CrisisPersonal;
 if(costs.length===2)sheets.CosteCrisis=[['Cuenta personal','A central','A episodio','Δ A','R central','R episodio','Δ R'],...costLabels.map((label,k)=>[label,...costs.flatMap(([central,exposed])=>[central[k],exposed[k],k===4?null:difference(exposed[k],central[k])])])];
 sheets.Hogar=[['Hogar · euros del periodo salvo años','Alternativa','Referencia','Δ'],...householdLabels.map((label,k)=>{
  const [a,b]=totals.map(row=>row[k]);
  return [label,a,b,a==null||b==null?null:a-b];
 })];
 sheets.Disperse=[['Caso','Origen','Réplicas','Con dato','Media','P10','Mediana','P90','Estadístico elegido','Magnitud','Interpretación']];
 sheets.RiesgoPerfil=[['Caso','Magnitud','Con dato','Total','Media','P10','Mediana','P90','Interpretación']];
 const fixed=o.scope35==='profile';
 const explain=(a,constant)=>!a.length?'Sin datos':constant?'Constante por diseño del colectivo':a.length===1?'Una observación':a[0]===a.at(-1)?'Coinciden las réplicas':'Variación simulada';
 const ordered=a=>a.filter(Number.isFinite).sort((a,b)=>a-b);
 const measures=['Pensión del motor','Pública tras filtro','Privada','Bruta del perfil','Neta del perfil','Renta personal con trabajo y ayuda'];
 const metrics=[10,11,12,13,16,27];
 sheets.Convergencia=[['Caso','N','Magnitud','Datos','Δ media','Δ P10','Desv. entre réplicas']];
 sheets.Patrimonio=[['Caso','Año','Apertura','Cuotas al fondo','Adicional','Rendimiento','Pérdidas','Pagos','Herencias','Ajuste sin atribuir','Individual','Común','Residuo','Redistribución nacional en activo · flujo anual']];
 records.forEach((r,j)=>{
   const label=j?'Referencia':'Alternativa';
   for(let d=0;d<10;d++){
    const opts=windowFor(o,d),all=r.careers.map(v=>net(v[d],opts));
    metrics.forEach((k,m)=>{
     const values=ordered(all.map(v=>v[k]));
     const stats={mean:avg(values),median:q(values,.5),low:q(values,.1),high:q(values,.9)};
     sheets.Disperse.push([label,d+1,all.length,values.length,stats.mean,stats.low,stats.median,stats.high,stats[o.repStat],measures[m]+' €/mes',explain(values,fixed&&(k===10||k===12))]);
    });
   }
   const stress=exposedOptions(r,options),counts=[];
   const samples=paths[j].map(path=>{
    const s=screen(path,options),cash=net(path,options),salary=monthly(s.careerEnd);
    const paid=profileFlows(path,options,s);
    const span=path.filter(v=>inCareer(v,options)),years=span.filter(hasBase).length;
    const complete=span.length>0&&!span.some(unknownBase);
    const ledger=personalLedger(path,options),account=ledger.at(-1)?.balance;
    const rows=bridge(path,{liquid:0,bridgeAid:0,...options},ledger);
    const liquid=rows.at(-1)?.[0]===o.year?rows.at(-1)[9]:null;
    const completeCash=rows.length&&rows.at(-1)[0]===o.year&&rows.every(r=>r[10]!=null);
    const histories=[ledger];
    if(stress)histories.push(personalLedger(path,stress));
    counts.push(histories.map(items=>items.at(-1)?.year===o.year?depletion([...(items[0]?.prior??[]),...items]):null));
    const sustained=paid.result?.sustained;
    return [salary,complete?years:null,complete?100*years/span.length:null,
     paid.result?sum(paid.flows,'dues')+sum(paid.flows,'saving'):null,cash[13],pct(cash[13],salary),cash[27],
     account,liquid,account==null||liquid==null?null:account+liquid,sustained==null?null:sustained-o.birth,cash[16],
     completeCash?rows.reduce((s,v)=>s+v[10],0):null,completeCash?rows.filter(v=>v[7]<0).length:null];
   });
   for(const [k,scenario] of (stress?['Central','Episodio']:['Central']).entries()){
    const states=counts.map(row=>row[k]);
    survival.push([label,scenario,states.length,states.filter(Number.isFinite).length,
     states.filter(x=>x==='Con saldo').length,states.filter(x=>x==='Sin capital').length,states.filter(x=>x==null).length]);
   }
   samplesByCase.push(samples);
   const names=['Salario final €/mes','Años con base','Densidad %','Cuotas y extra del sistema desde 2027 €','Bruta tras filtro €/mes','Sustitución sobre último salario %','Renta personal €/mes','Cuenta voluntaria €','Liquidez del hogar €','Cuenta + liquidez €','Edad de recuperación mantenida','Neta del perfil €/mes','Déficit total con ahorro €','Años con margen negativo tras ahorro'];
   names.forEach((name,k)=>{
    const a=ordered(samples.map(v=>v[k]));
    sheets.RiesgoPerfil.push([label,name,a.length,samples.length,avg(a),q(a,.1),q(a,.5),q(a,.9),explain(a,fixed&&k===4&&o.access!=='spain')]);
   });
   const prior=new Map();
   for(const [n,k,count,mean,p10] of selected[j].life.scatter){
    const prev=prior.get(k),col=k.startsWith('Densidad')?8:k.startsWith('Pensión')?9:10;
    const values=selected[j].life.samples.slice(0,n).map(v=>v[col]).filter(Number.isFinite);
    sheets.Convergencia.push([label,n,k,count,mean!=null&&prev?.mean!=null?mean-prev.mean:null,
      p10!=null&&prev?.p10!=null?p10-prev.p10:null,count>1?Math.sqrt(values.reduce((s,x)=>s+(x-mean)**2,0)/(count-1)):null]);
    prior.set(k,{mean,p10});
   }
   for(const k of [4,6,9,10,11,12,13]){
    let prev=null;
    for(const n of [...new Set([1,5,20,100,samples.length])].filter(n=>n<=samples.length)){
     const a=ordered(samples.slice(0,n).map(v=>v[k])),mean=avg(a),p10=q(a,.1);
     sheets.Convergencia.push([label,n,names[k],a.length,mean==null||prev?.mean==null?null:mean-prev.mean,
      p10==null||prev?.p10==null?null:p10-prev.p10,a.length<2?null:Math.sqrt(a.reduce((s,x)=>s+(x-mean)**2,0)/(a.length-1))]);
     prev={mean,p10};
    }
   }
   const annual=chosen[j].filter(v=>v.year>=2027&&!v.missingGroup);
   for(const v of annual){
    const residual=v.opening+v.route+v.saving+v.gain-v.loss-v.payments-v.inherit+v.other-v.own-v.pool;
    const pool=r.years.find(t=>t.year===v.year)?.pooled;
    sheets.Patrimonio.push([label,v.year,v.opening,v.route,v.saving,v.gain,v.loss,v.payments,v.inherit,v.other,v.own,v.pool,residual,pool==null?null:pool/1e6]);
   }
   if(annual.length)sheets.Patrimonio.push([label,'Periodo',annual[0].opening,...['route','saving','gain','loss','payments','inherit','other'].map(k=>sum(annual,k)),annual.at(-1).own,annual.at(-1).pool,null,null]);
 });
 sheets.Agotamiento=[['Caso','Escenario','Réplicas','Agotada alguna vez','Sin agotarse','Sin capital','Sin dato'],...survival];
 sheets.ParesPerfil=[['D'+o.inspectOrigin+' · Δ alternativa − referencia','Válidos','Total','Sin par','Δ media','P10','Mediana','P90','Mayor en A %','Mayor en R %','Equivalentes %','Tolerancia']];
 for(const k of [4,11,6,9,12,10,13]){
  const tol=[10,13].includes(k)?0:o.pairTolerance??0;
  const [a,b]=samplesByCase.map(rows=>rows.map(v=>v[k]));
  sheets.ParesPerfil.push([sheets.RiesgoPerfil[k+1][1],...pairedStats(a,b,tol),tol]);
 }
 return sheets;
}
export function bounds(rows,o){
 const edge=()=>({cash:o.liquid,flow:0,minimum:0,first:null});
 let since=null,firstLow=null,firstHigh=null;
 let low=edge(),high=edge();
 function advance(s,income,y){
  if(income==null||s.cash==null){s.cash=s.minimum=null;return;}
  const move=12*(income<0?income:income*o.keep/100);
  s.flow+=move;s.minimum=Math.max(s.minimum,-s.flow);
  if(s.cash+move<=-.005)s.first??=y;
  s.cash=Math.max(0,s.cash+move);
 }
 return rows.map(row=>{
  const y=row[0],margin=row[7];
  since??=y;if(row[17]!=null||y===o.resetYear){since=y;low=edge();high=edge();low.cash=high.cash=o.resetCash;}
  const missing=margin==null;
  const min=missing?(['low','both'].includes(o.bounds)?o.minNet-o.essentials:null):margin;
  const max=missing?(['high','both'].includes(o.bounds)?o.maxNet-o.essentials:null):margin;
  advance(low,min,y);advance(high,max,y);
  firstLow??=low.first;firstHigh??=high.first;
  return [y,missing?'Hipótesis de renta total':'Calculado',min,max,low.cash,high.cash,low.minimum,high.minimum,low.first,high.first,since,firstLow,firstHigh];
 });
}
