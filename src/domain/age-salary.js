import {eligibleBase} from '../salary-bands.js';

// INE, salario bruto mensual del empleo principal. La quinta banda incluye 65+.
export const source='https://www.ine.es/dyngs/Prensa/es/dsEPA2025.htm';
const ageNames=['16–24','25–34','35–44','45–54','55+'];
const index=age=>age<25?0:age<35?1:age<45?2:age<55?3:4;
const epa=[[2385.6,1372.8,2131.6,2399.8,2591.6,2680.7],
           [2497.2,1438.6,2171,2549.7,2757.9,2768.1]];
const relative=(year,i)=>epa[year][i+1]/epa[year][0];
export const validation=[['Edad','EPA 2024 €','EPA 2025 €','Índice 2024 × media 2025 €','Error €','Error %'],
 ...ageNames.map((name,i)=>{
  const predicted=relative(0,i)*epa[1][0],actual=epa[1][i+1];
  return [name,epa[0][i+1],actual,predicted,predicted-actual,100*(predicted/actual-1)];
 })];
const sum=a=>a.reduce((s,v)=>s+v,0);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
function unit(a){const n=sum(a);return a.map(v=>v/n);}

// Alternating exponential projections. Preserve national centile margins,
// target relative means normalized to the simulated age mix.
export function calibration(t,o){
 const bands=t.distributionBands,points=bands.points;
 const mass=ageNames.map(()=>0);
 for(const [b,g] of Object.entries(t.generations))mass[index(t.year-b)]+=g.workerYears;
 const shares=unit(mass),w=unit(points.map(p=>p.count)),pay=points.map(p=>p.pay);
 const mean=dot(w,pay),x=pay.map(v=>v/mean);
 const raw=shares.map((_,i)=>o.calibration==='custom'?o.factors[i]:relative(1,i));
 const target=raw.map(v=>v/dot(shares,raw));
 const m=shares.map(()=>w.slice());
 if(o.calibration!=='flat'){
  for(let n=0;n<48;n++){
   m.forEach((v,i)=>{
    const mu=dot(v,x),variance=dot(v,x.map(z=>(z-mu)**2));
    const k=Math.max(-2,Math.min(2,(target[i]-mu)/Math.max(1e-8,variance)));
    m[i]=unit(v.map((p,j)=>p*Math.exp(k*(x[j]-mu))));
   });
   const ratio=w.map((p,j)=>p/shares.reduce((s,h,i)=>s+h*m[i][j],0));
   m.forEach((v,i)=>{m[i]=unit(v.map((p,j)=>p*ratio[j]));});
   if(m.every((v,i)=>Math.abs(dot(v,x)-target[i])<1e-8))break;
  }
  // Balance margins exactly even for infeasible custom means.
  for(let n=0;n<120;n++){
   const ratio=w.map((p,j)=>p/shares.reduce((s,h,i)=>s+h*m[i][j],0));
   if(ratio.every(v=>Math.abs(v-1)<1e-9))break;
   m.forEach((v,i)=>{m[i]=unit(v.map((p,j)=>p*ratio[j]));});
   if(n===119)throw Error('No se pudieron conciliar los pesos salariales. Modera el perfil por edad.');
  }
 }
 const bins=m.map(v=>{
  const groups=Array.from({length:10},()=>[]);
  let left=0;
  v.forEach((p,j)=>{
   const right=left+p;
   for(let d=Math.min(9,Math.floor(left*10));d<10&&d/10<right;d++){
    const weight=10*(Math.min(right,(d+1)/10)-Math.max(left,d/10));
    if(weight>0)groups[d].push([pay[j],weight]);
   }
   left=right;
  });
  return groups;
 });
 const report=m.map((v,i)=>[t.year,ageNames[i],mass[i],target[i]*100,dot(v,x)*100,(dot(v,x)-target[i])*100,
  ...bins[i].map((_,j)=>100*sum(v.slice(10*j,10*j+10)))]);
 return {report,mean,at:age=>bins[index(age)]};
}

export function earnings(group,h,bands){
 const floor=bands.floorReal*(bands.scaleFloor?h:1);
 let pay=0,base=0,excess=0;
 for(const [w,p] of group){
  pay+=p*w*h;base+=p*Math.min(w*h,bands.ceiling);
  excess+=p*(bands.fullTime?h*eligibleBase(w,bands.ceiling,floor):eligibleBase(w*h,bands.ceiling,floor));
 }
 return {pay,base,excess};
}

// Same pseudo-random shocks in both systems. Identities keep their ledgers.
function draw(seed,b,age,i){
 let x=(seed^Math.imul(b,73856093)^Math.imul(age,19349663)^Math.imul(i,83492791))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296;
}
export function move(state,b,age,o){
 const a=state.map((s,i)=>({rank:s.position??i,h:1}));
 if(o.path!=='sample'||age<o.start)return a;
 const order=a.map((_,i)=>i).sort((i,j)=>a[i].rank-a[j].rank);
 for(let j=age%2;j<9;j+=2){
  if(draw(o.seed,b,age,j)<o.mobility/100){
   const u=a[order[j]],v=a[order[j+1]];
   [u.rank,v.rank]=[v.rank,u.rank];
  }
 }
 a.forEach((v,i)=>{
  const s=state[i];s.position=v.rank;
  const r=draw(o.seed,b,age,20+i);
  if(s.off?s.off>age:r<o.breaks/100){
   if(!s.off)s.off=age+o.length;
   v.h=0;
  }else{
   s.off=0;
   if(draw(o.seed,b,age,40+i)<o.partial/100)v.h=o.hours/100;
  }
 });
 if(o.life!=='on'&&!a.some(v=>v.h))throw Error('Toda la cohorte quedó inactiva. Reduce interrupciones o duración.');
 return a;
}
