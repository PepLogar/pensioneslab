import {DEFAULT_LIMITS} from '../sustainability.js';
import {describeCashStress} from '../shared/cash-stress.js';
import {metrics} from './salary-trials.js';
import {cohortHeads,fiscal} from './trial-analysis.js';
export const format=4;
export function compatibility(saved,current){
  if(saved.version===current&&saved.format===format)return 'direct';
  if(saved.version==='actuarial-4.2.43'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.42'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.41'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.40'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.39'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.38'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.37'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.36'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.35'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.34'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.33'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.32'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.31'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.30'&&saved.format===4)return 'recalculate';
  if(saved.version==='actuarial-4.2.29'&&saved.format===3)return 'recalculate';
  if(['25','26','27','28'].some(v=>saved.version==='actuarial-4.2.'+v)&&
     (saved.format==null||[1,2].includes(saved.format)))return 'recalculate';
  throw Error('Formato o metodología desconocidos. Conserva el archivo y ábrelo con una versión compatible.');
}
const keys=[...Object.keys(metrics),'retirees','gapRatio','floorRate','gdpReal','earnings','contributions','revenue','publicPaid','benefits','debtReal','cash',...fiscal];
export function audit(data,config,discount=0,limits=DEFAULT_LIMITS){
  const first=config.retro1985?1984:2026, bands=config.transitionMode==='salary-bands';
  const check=(ok,k)=>{if(!ok)throw Error('Revisar '+k);};
  const finite=Number.isFinite;
  const same=(a,b,k,tol=1e-6)=>check(finite(a)&&finite(b)&&Math.abs(a-b)<=tol,k);
  const {rows,groups,cohorts}=data;
  check(Object.keys(rows).length===2071-first&&Object.keys(groups).length===45,'periodos');
  const sums={contributions:0,flow:0,extraFlow:0,publicPaid:0,paid:0,inheritance:0};
  for(let y=first;y<=2070;y++){
    const r=rows[y],p=rows[y-1];
    check(r&&finite(r.retirees)&&r.retirees>=0&&Object.keys(r).length===keys.length&&keys.every(k=>r[k]===null||finite(r[k])),y);
    check(['primary','interest','debtReal','cash','pension','flow','publicPaid','benefits','assets','private','public','paid','extraFlow','ordinaryRent','extraRent','legacy','payg','ndc','adjustment','ordinaryAssets','extraAssets','active','reserves','cost','extraCost',...fiscal].every(k=>finite(r[k])),y);
    same(r.pension,r.public+r.private,'pensión '+y);
    same(r.private,r.ordinaryRent+r.extraRent,'renta '+y);
    same(r.public,r.legacy+r.payg+r.ndc+r.adjustment,'pública '+y);
    same(r.assets,r.ordinaryAssets+r.extraAssets,'fondos '+y);
    same(r.assets,r.active+r.reserves,'reservas '+y);
    check(finite(r.gdpReal)&&r.gdpReal>0&&finite(r.earnings)&&r.earnings>0,'denominadores '+y);
    same(r.ratio,1200*r.pension/r.earnings,'salario '+y);
    same(r.debt,100*r.debtReal/r.gdpReal,'deuda/PIB '+y);
    same(r.base,100*r.baseDebt/r.gdpReal,'deuda base '+y);
    same(r.excludingExtra,r.pension-r.extraRent,'pensión sin extra '+y);
    if(r.revenue>0){
      same(r.years,r.debtReal/r.revenue,'años de ingresos '+y);
      same(r.burden,100*r.interest/r.revenue,'intereses '+y);
    }else check(r.years===null&&r.burden===null,'ingresos '+y);
    if(p){
      same(r.debtReal-p.debtReal,-r.primary+r.interest+r.cash-p.cash+r.inflation-r.writeOff+r.stock,'deuda '+y);
      same(r.cost-p.cost,r.flow,'desvío '+y);
      same(r.extraCost-p.extraCost,r.extraFlow,'ahorro '+y);
      same(r.benefits,r.publicPaid+r.paid,'pagos '+y);
      for(const k in sums)sums[k]+=r[k];
    }
    for(const k of ['personal','breach','riskYear','lowYear','recovery']){
      check(r[k]===null||(Number.isInteger(r[k])&&r[k]>=2026&&r[k]<=2070),k);
      check(r[k]===rows[first][k],k);
    }
    if(r.recovery!=null)check(r.personal!=null&&r.recovery>r.personal,'recuperación');
    if(y<2026)continue;
    const g=groups[y];
    if(!bands||!p){check(g===null,'grupos');continue;}
    check(Array.isArray(g)&&g.length===10&&g.every(d=>['people','pay','base','excess','weight'].every(k=>finite(d[k])&&d[k]>=0)&&d.excess<=d.base+1e-6&&d.weight<=1+1e-8),'deciles');
    const sum=k=>g.reduce((s,d)=>s+d[k],0);
    same(sum('people'),1,'población');
    const weighted=sum('weight');
    if(r.flow>0||weighted>0)same(weighted,1,'pesos');
    const excess=g.reduce((s,d)=>s+d.people*d.excess,0);
    if(excess>0&&weighted>0)for(const d of g)same(d.weight,d.people*d.excess/excess,'cuota');
  }
  const horizon=Array.from({length:45},(_,i)=>{
    const year=2026+i,r=rows[year];
    check(finite(r.gapRatio)&&finite(r.floorRate)&&r.floorRate===rows[2026].floorRate,'referencias '+year);
    const mask=Number(r.debt>limits.maxDebtGDP)+2*Number(r.gapRatio>limits.maxPensionGapGDP)+4*Number(r.ratio<limits.minReplacementRate);
    return {year,mask,debt:r.debtReal,interest:r.interest,totalPublicRevenue:r.revenue,low:r.ratio<100*r.floorRate};
  });
  const future=horizon.slice(1),bad=future.filter(a=>a.mask),start=bad[0]?.year??null;
  const riskYear=describeCashStress(horizon).firstSustainedHighYear;
  const lowYear=future.find(a=>a.low)?.year??null;
  const breach=[riskYear,lowYear].filter(Number.isInteger).sort((a,b)=>a-b)[0]??null;
  const recovery=start?future.find(a=>a.year>start&&!a.mask)?.year??null:null;
  for(const r of Object.values(rows)){
    check(r.personal===start&&r.reason===(bad[0]?.mask??null)&&r.duration===bad.length&&r.recovery===recovery,'límites personales');
    check(r.riskYear===riskYear&&r.lowYear===lowYear&&r.breach===breach,'semáforo');
  }
  check(Array.isArray(cohorts)&&cohorts.length>0&&cohorts.length<=250,'generaciones');
  for(const [i,g] of cohorts.entries()){
    check(Array.isArray(g)&&g.length===cohortHeads.length&&g.filter((_,k)=>k!==21).every(v=>v===null||finite(v))&&
      typeof g[21]==='string'&&/^[\p{L} ·0-9]{1,140}$/u.test(g[21])&&Number.isInteger(g[0])&&(!i||g[0]>cohorts[i-1][0])&&
      g[1]>first&&g[2]>=g[1]&&g[2]<=2070&&g[7]>=0&&g[16]>=0&&g[17]>=0,'generación');
    check([0,1,2,3,4,5,6,7,13,14,15,16,17,20].every(k=>finite(g[k]))&&
      g.slice(8,13).every(v=>g[7]>0?finite(v):v===null)&&
      (g[16]>0?finite(g[18]):g[18]===null)&&(g[17]>0?finite(g[19]):g[19]===null),'medias generacionales');
    check(g.slice(22).every(finite)&&g[22]===g[1]-g[0]&&g[23]===g[2]-g[0]&&g[33]===discount,'cobertura');
    check([3,4,5,6,7,9,10,11,12,24,25,26,27,28].every(k=>g[k]===null||g[k]>=-1e-7)&&
      g[34]===Math.max(0,g[22]-16)&&g[10]<=g[9]+.00001&&g[0]>=1800&&g[0]<=g[1],'saldos '+g[0]);
    if(config.system==='payg'&&!config.fundedExtraContribution)
      check([9,10,12,15,25,26,27].every(k=>g[k]===null||Math.abs(g[k])<1e-6),'reparto '+g[0]);
    if(data.evidence){
      const base=data.evidence[g[0]];
      check(Array.isArray(base)&&base.length===9&&base.slice(0,8).every(finite),'bases '+g[0]);
      const net=base[8];
      check(Array.isArray(net)&&net.length>0&&net.length<=172&&net.length%2===0&&net.every(finite)&&net[0]===g[1]&&net.at(-2)===g[2],'ventana');
      let pv=0,sum=0;
      for(let j=0;j<net.length;j+=2){
        check(Number.isInteger(net[j])&&(!j||net[j]>net[j-2]),'año');
        sum+=net[j+1];pv+=net[j+1]/(1+discount/100)**(net[j]-2026);
      }
      same(g[20],sum/1e6,'flujos '+g[0]);same(g[30],pv/1e6,'descuento '+g[0]);
      for(let j=3;j<=7;j++)same(g[21+j],base[j]/(j===3?1:1e6),'cierre '+g[0]);
      if(g[7])for(let j=0;j<3;j++)same(g[10+j],base[j]/g[7]/(j?12:1),'altas '+g[0]);
    }
    if(g[7])same(g[9],g[31]*1e6/g[7],'capital por alta',.001);
    if(g[17])same(g[19],(g[14]+g[32])*1e6/g[17]/12,'pensión observada',.001);
    same(g[20],g[14]+g[15]-g[3]-g[5],'balance observado');
    if(g[16])same(g[18],g[3]*1e6/g[16],'cuotas medias',.01);
  }
  for(const [k,i] of [['contributions',3],['flow',4],['extraFlow',5],['publicPaid',14],['paid',15],['inheritance',29]])
    same(sums[k],cohorts.reduce((s,g)=>s+g[i],0),'total '+k);
  same(rows[2070].assets,cohorts.reduce((s,g)=>s+g[25]+g[26],0),'stock final');
  let pv=0;
  for(let y=first+1;y<=2070;y++){
    const r=rows[y];pv+=(r.benefits-r.contributions-r.extraFlow)/(1+discount/100)**(y-2026);
  }
  same(pv,cohorts.reduce((s,g)=>s+g[30],0),'VA de flujos',Math.max(.000001,Math.abs(pv)*1e-10));
  return true;
}
