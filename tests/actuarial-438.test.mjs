import test from 'node:test';
import assert from 'node:assert/strict';
import {net,bridge,bounds,view35,illustrativeTax} from '../src/domain/disposable.js';
import {audits} from '../src/domain/audits.js';
import {search,impacts,cohortTotals} from '../src/domain/experiments.js';
import {saveFile} from '../src/shared/save-file.js';

const o={...view35,entry:22,leave:69,year:2050,birth:1985,claim:65,access:'age',taxModel:'rates',essentials:1500,liquid:0,bridgeAid:100,keep:100};
test('Hogar, pensión aislada y tributación simultánea',()=>{
 const path=[{year:2050,h:1,wage:24000,public:1200,private:0,pension:1200}];
 assert.equal(net(path,o)[23],-300);
 assert.equal(net(path,o)[21],1700);
 const scaled={...o,taxModel:'scale'};
 assert.equal(net(path,scaled)[21],bridge(path,scaled)[0][7]);
 assert.equal(net(path,scaled)[25],illustrativeTax(3200,65));
 const gap=[{year:2050,h:0,noRetirees:true,public:null,private:null,pension:null}];
 assert.equal(net(gap,o)[21],-1400);
 assert.equal(net(gap,o)[21],bridge(gap,o)[0][7]);
});
test('Límites de renta total sin sumar datos parciales',()=>{
 const x={...o,liquid:20000,bounds:'both',minNet:1000,maxNet:2000,otherIncome:400};
 const rows=bridge([{year:2050,h:1,wage:null,noRetirees:true}],x);
 assert.equal(rows[0][9],null);
 assert.deepEqual(bounds(rows,x)[0].slice(4,6),[14000,26000]);
 assert.equal(bounds(rows,{...x,bounds:'low'})[0][5],null);
});
test('Paso asimétrico y dos equilibrios con nivel común',()=>{
 const r=(x,y,d)=>({timeline:[],finance:[],adjust:[],debt:[],runs:[['Central','',null,x,0,0,0,null,null],['Ascendente','realWageGrowth',4,y,0,0,0,.5,d]]});
 const v=audits([r(100,100,0),r(99,101,.5)]).Efectos[1];
 assert.equal(v[4],0);assert.equal(v.at(-1),1);
 const rows=search({...o,axis:'realReturn',target:'debt',left:0,right:4,tolerance:.001,depth:3},[{},{}],(c,i)=>{
  const x=c.realReturn*100;return {years:[{year:o.year,debtGDP:i?0:(x-.5)*(x-2.5)}]};
 });
 assert.deepEqual(rows.filter(v=>v[2]!=null&&v[6]==='Dentro de tolerancia').map(v=>v[2]),[.5,2.5]);
});
test('La interacción recoge solo la diferencia entre el conjunto y la suma aislada',()=>{
 function run(d){
  return {years:[2026,2027,2028].map(year=>({year,fundedAssets:100,workers:1,publicBenefits:0,fundedBenefits:0,publicPensionContributions:0,fundedContributions:0,fundedExtraContributions:0,interest:0,averagePensionAnnual:0,totalPublicRevenue:0,primaryBalance:0,fundedInvestmentReturn:0,debt:year===2027?d*1e6:0}))};
 }
 const data=impacts([run(0),run(0)],[{start:2027,Combinado:run(12),Cartera:run(2),Empleo:run(3),Financiación:run(4)}],{year:2028});
 assert.equal(data.Impactos.find(r=>r[1]==='Interacción')[9],3);
});
test('No se inicia una descarga alternativa tras denegar permisos o bloquear el archivo',async()=>{
 globalThis.window={showSaveFilePicker:async()=>{throw new DOMException('no','NotAllowedError')}};
 try{
  const file={name:'prueba.csv',ext:'.csv',mime:'text/csv',make:()=>new Blob(['prueba'])};
  await assert.rejects(saveFile(file),/denegado/);
  window.showSaveFilePicker=async()=>({createWritable:async()=>{throw new DOMException('no','NoModificationAllowedError')}});
  await assert.rejects(saveFile(file),/bloqueado/);
 }finally{delete globalThis.window;}
});

test('Prestaciones por generación sin duplicar la privada adicional',()=>{
 const r=x=>({years:[{year:2027,rows:[{birth:1960,publicSum:x*1e6,privateSum:2e6,extraRentSum:1e6,unclaimed:500000}]}]});
 assert.deepEqual(cohortTotals([r(2),r(1)])[1],[1960,2,3,.5,1,3,.5,1,0,0]);
});
