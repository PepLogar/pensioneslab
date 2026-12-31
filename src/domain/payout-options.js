// Net annual rates. A custom list begins at the start of the chosen stage.
// Reversal only permutes the specified observations, never the default tail.
export function rates(c,stage,n){
  const retired=stage==='retired';
  const base=(retired&&c.equalRate?c.technical:c.gross-c.fee)/100;
  const path=Array(n).fill(base);
  if(c.sequence==='custom'){
    const raw=retired?c.drawRates:c.workRates;
    if(!raw?.trim())return path;
    const values=raw.split(';').map(x=>x.trim()?Number(x.replace(',','.')):NaN);
    if(values.length>n||values.some(v=>!(v>=-100&&v<=200)))throw Error('Revisa la serie neta de '+(retired?'cobro':'trabajo')+'. Separa los años con ; y respeta el número de años y el intervalo de −100 a 200 %.');
    if(c.reverse)values.reverse();
    values.forEach((v,i)=>path[i]=v/100);
  }else if((retired&&['retire','slow'].includes(c.sequence))||(!retired&&['start','late'].includes(c.sequence))){
    const block=(c.sequence==='slow'?[-.3,0,.01,.02,.03]:[-.2,.25]).slice(0,n);
    if(c.reverse)block.reverse();
    path.splice(c.sequence==='late'?n-block.length:0,block.length,...block);
  }
  return path;
}

export function risk(path){
  let index=1,peak=1,worst=0,under=0,longest=0;
  for(const rate of path){
    index*=1+rate;peak=Math.max(peak,index);
    worst=Math.max(worst,1-index/peak);
    under=index<peak-1e-10?under+1:0;longest=Math.max(longest,under);
  }
  return [100*(index**(1/path.length)-1),100*worst,longest,under>0?'Pendiente':'Sin caída pendiente'];
}

// Semiannual payments in advance. The guarantee pays the missing instalments
// to beneficiaries. Refund is a different contract, based on unreturned premium.
export function contracts(c,capital,factor,survive){
  const age=c.end, year=c.year+age-c.start;
  const technical=c.technical/100,discount=c.discount/100;
  const span=141-age,guarantee=c.guarantee??10,refund=(c.refund??50)/100;
  const gain=c.longevityGain??0;
  if(!Number.isFinite(gain)||gain<0||gain>.8)throw new RangeError('Mejora de longevidad fuera de intervalo.');
  const life=r=>factor(year,age,c.sex,1,gain,Math.sqrt(1+r)-1);
  const a=life(technical),b=life(discount);
  let survival=1,guaranteed=0,heirs=0;
  const steps=[];
  for(let i=0;i<2*span;i++){
    const t=i/2, offset=Math.ceil(t);
    const next=survival*survive(year+offset,age+offset,c.sex,gain);
    if(i<2*guarantee){
      guaranteed+=.5*(1-survival)/(1+technical)**t;
      heirs+=.5*(1-survival)/(1+discount)**t;
    }
    steps.push({s:survival,d:survival-next,t});survival=next;
  }
  // Keep the displayed survival at the end of age 140. With extended
  // longevity, the beneficiary may still receive a refund after that date.
  const refunds = steps.slice();
  let tail = survival;
  const discountFloor = 1 + Math.min(0,technical,discount);
  if(gain>0)for(let i=2*span;tail/discountFloor**(i/2)>1e-14;i++){
    if(i>4000)throw new RangeError('No converge la valoración de la devolución posterior a los 140 años.');
    const t=i/2,offset=Math.ceil(t);
    const next=tail*survive(year+offset,age+offset,c.sex,gain);
    refunds.push({s:tail,d:tail-next,t});tail=next;
  }
  const deathPV=(payment,rate)=>refunds.reduce((sum,{d,t})=>sum+d*refund*Math.max(0,capital-payment*(t+.5))/(1+rate)**(t+.5),0);
  // Piecewise convex cost. Scan all knots, then solve on the ascending branch.
  const annual=capital/a,protectedAnnual=capital/(a+guaranteed);
  const cost=x=>x*a+deathPV(x,technical);
  const knots=[0,annual,...refunds.map(({t})=>capital/(t+.5)).filter(x=>x<annual)];
  let low=0,high=annual,minimum=cost(0),limit=0;
  for(const x of knots){
    const value=cost(x);
    if(value<minimum){minimum=value;low=x;}
    const full=refunds.reduce((s,{d,t})=>s+d*Math.max(0,capital-x*(t+.5))/(1+technical)**(t+.5),0);
    limit=Math.max(limit,full?(capital-x*a)/full:1);
  }
  const ok=Number.isFinite(minimum)&&minimum<=capital+1e-8;
  if(ok)for(let j=0;j<70;j++){
    const mid=(low+high)/2;
    if(cost(mid)>capital)high=mid;else low=mid;
  }
  const returned=ok&&Math.abs(cost(high)-capital)<.005?high:null;
  const status=!Number.isFinite(minimum)?'Indeterminado':!ok?'No financiable':
    returned===null?'Indeterminado':returned/12<.005||capital-minimum<.005?'En el límite':'Financiable';
  const diagnostics={'Longevidad adicional (años/año)':gain,'Devolución parcial':status,'Coste mínimo de la promesa €':minimum,
    'Déficit mínimo para esta prima €':Math.max(0,minimum-capital),'Máximo de devolución compatible %':100*Math.min(1,limit)};
  const quote=[
    ['Vitalicia pura',annual/12,annual*b,0,capital-annual*a],
    ['Garantía de pagos',protectedAnnual/12,protectedAnnual*b,protectedAnnual*heirs,capital-protectedAnnual*(a+guaranteed)],
    returned===null?['Devolución parcial',null,null,null,null]:['Devolución parcial',returned/12,returned*b,deathPV(returned,discount),capital-returned*a-deathPV(returned,technical)]
  ];
  return {diagnostics,quote,steps,annual,protectedAnnual,returned,survival};
}

export function drawdown(c,capital,path){
  const months=c.term*12;
  const factors=path.map(r=>(1+r)**(1/12));
  const reserve=Array(months+1).fill(0);
  for(let m=months-1;m>=0;m--)reserve[m]=(reserve[m+1]+1)/factors[Math.floor(m/12)];
  const sustainable=capital/reserve[0],automatic=!c.explicit&&!c.withdrawal;
  const withdrawal=automatic?sustainable:c.withdrawal;
  let account=capital,empty=capital?null:c.end,emptyMonth=capital?null:0,peak=capital,loss=0;
  let shortfall=0,missed=0,total=0;
  const years=path.map((r,i)=>{
    let paid=0;
    for(let j=0;j<12;j++){
      const m=i*12+j;
      account*=factors[i];
      if(m<months){
        const x=automatic&&sustainable>0?withdrawal:Math.min(account,withdrawal);
        if(automatic&&sustainable>0)account=reserve[m+1]*withdrawal;
        else account-=x;
        paid+=x;total+=x;
        shortfall+=withdrawal-x;
        if(withdrawal-x>=.005)missed++;
      }
      if(account<.005&&(!automatic||!sustainable||m+1>=months)){account=0;empty??=c.end+i;emptyMonth??=m+1;}
    }
    peak=Math.max(peak,account);
    if(peak)loss=Math.max(loss,1-account/peak);
    return [100*r,paid,account];
  });
  return {years,sustainable,empty,emptyMonth,loss:100*loss,requested:withdrawal*months,total,shortfall,missed,
    status:!capital?'Sin capital':automatic&&!sustainable?'Sin retirada positiva viable':
      missed?'Prestaciones incumplidas':emptyMonth===months?'Agotamiento programado':
      emptyMonth!=null?'Agotada fuera del vencimiento':'Saldo pendiente'};
}

export function participantReturn(rows,capital){
  if(!rows.some(row=>row[4]+row[5]>0))return null;
  const future=r=>rows.reduce((s,row)=>s*(1+r)+(row[4]+row[5])*(1+Math.sqrt(1+r))/2,0);
  if(future(-1)>=capital)return null;
  let lo=-1,hi=3;
  for(let i=0;i<80;i++){
    const m=(lo+hi)/2;
    if(future(m)<capital)lo=m;else hi=m;
  }
  return (lo+hi)*50;
}
