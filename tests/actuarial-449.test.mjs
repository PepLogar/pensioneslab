import test from 'node:test';
import assert from 'node:assert/strict';
import {search,checkGroups,checkPublic} from '../src/domain/experiments.js';
import {pack,unpack} from '../src/domain/progress.js';
import {saveFile} from '../src/shared/save-file.js';

const settings={axis:'realReturn',target:'pension',year:2050,mesh:17,depth:4,budget:21,probe:'yes',left:0,right:4,tolerance:.001};
test('Refinar conserva las parejas y el equilibrio aislado',()=>{
 function trial(options,prior=[]){
  const r={};
  search(options,[{},{}],(c,i)=>({years:[{year:2050,averagePensionAnnual:12000+12*i*(Math.cos(600*c.realReturn)-Math.cos(6*3.125))}]}),r,prior);
  const levels=r.Niveles.filter(v=>v[1]==='Alternativa').map(v=>v[0]);
  assert.ok(r.Zonas.some(v=>v[1]===3.125));
  assert.equal(levels.length,new Set(levels).size);
  assert.ok(levels.length<=options.budget);
  assert.equal(r.Malla[1].at(-2),prior.length);
  return levels;
 }
 const a=trial(settings),b=trial({...settings,budget:31,depth:6},a);
 assert.ok(a.every(x=>b.includes(x)));
});
test('Sondear una frontera de percepción sin interpolar datos',()=>{
 const trial=(budget,probe)=>{
  const r={};
  search({...settings,mesh:5,target:'lifeMean',birth:1980,band:3,budget,probe},[{},{}],(c,i)=>{
   const x=c.realReturn*100;
   return {years:[{year:2050}],groups:{'1980/3':[x<.25?null:1000+10*i*(x-.5),1,1,1,1]}};
  },r);
  return r;
 };
 assert.equal(trial(45,'yes').Zonas[1][1],.5);
 assert.equal(trial(5,'yes').Zonas[1][4],'Cambio de cobertura · falta comparar parte del intervalo');
 assert.equal(trial(45,'no').Zonas[1][3],0);
});
const year=i=>({totalBenefits:1,totalContributions:2,publicContributions:1,pensionGap:0,pensionTaxTransfer:0,meiContributions:0,mutuaPensionTransfer:0,year:2026+i,individual:60,collective:40,averagePensionAnnual:1,fundedAssets:100,debtGDP:1,interest:1,debt:1,totalPublicRevenue:1,
 fundedInvestmentReturn:-1,fundedAssetsStart:100,fundedContributions:1,fundedExtraContributions:0,lafferOutput:0,crisisHours:0,combinedHours:0,
 publicPensionContributions:1,publicBenefits:1,fundedBenefits:0,primaryBalance:-1,workers:1,structuralPensionGap:-1,publicRetirementBenefits:1,otherPensionBenefits:0,
 fundedBequests:0,fundedRestructuringLoss:0,extraFundedAssetsStart:20,extraFundedAssets:20,extraInvestmentReturn:0,extraBenefits:0,extraBequests:0,extraLoss:0});
test('Validar identidades sin excluir déficit, pérdidas ni VAN negativo',async()=>{
 checkPublic(year(1));
 for(const k of ['totalBenefits','publicBenefits','totalContributions','publicContributions','pensionGap','structuralPensionGap'])assert.throws(()=>checkPublic({...year(1),[k]:100}),/Descuadre/);
 const valid=[1000,10,-5,50,1];
 checkGroups({1980:valid,2011:[null,null,-5,null,0]});
 for(const d of [[-1,10,5,50,1],[1,-10,5,50,1],[1,10,5,-20,1],[1,10,5,101,1],[1,10,5,50,0]])assert.throws(()=>checkGroups({1980:d}),/Grupo/);
 const c={system:'mixed',realReturn:0},q={format:18,method:'actuarial-4.2.49',settings:{...settings,target:'lifeMean',birth:1980,band:3,jointBands:'no'},configs:[c,c],source:'a'};
 const entries=[0,1,2].map(j=>{
  const years=Array.from({length:45},(_,i)=>year(i));
  if(j===1)years[1].publicBenefits=100;
  const groups={1980:valid,'1980/3':j===2?[-50,-10,5,-20,1]:valid};
  return [JSON.stringify([{...c,realReturn:j/100},null,2050,[3,'no'],'Umbral']),{years,groups}];
 });
 const data=await unpack(await pack(q,entries),q.method,'a',true);
 assert.deepEqual(data.entries,[entries[0]]);
 assert.equal(data.errors.length,2);
});
test('Solo confirmar tras cerrar y conservar el original al cancelar o fallar',async()=>{
 let content='anterior',fail='cancel',attempts=0;
 const file={ext:'.json',name:'prueba.json',mime:'application/json',make(){attempts++;return 'nuevo';}};
 try{
  globalThis.window={showSaveFilePicker:async()=>{
   if(fail==='cancel')throw new DOMException('Cancel','AbortError');
   return {name:file.name,async createWritable(){
    if(fail==='open')throw new DOMException('Locked','NoModificationAllowedError');
    let temp;
    return {async write(data){if(fail==='write')throw new DOMException('Full','QuotaExceededError');temp=data;},
     async close(){if(fail==='close')throw new DOMException('Locked','NoModificationAllowedError');content=temp;},
     async abort(){temp=null;}};
   }};
  }};
  assert.match(await saveFile(file),/cancelado/);assert.equal(attempts,0);
  for(const [phase,msg] of [['open',/abrir.*bloqueado/],['write',/escribir.*insuficiente/],['close',/cerrar.*bloqueado/]]){
   fail=phase;await assert.rejects(saveFile(file),msg);assert.equal(content,'anterior');
  }
  fail=null;assert.match(await saveFile(file),/Guardado/);assert.equal(content,'nuevo');
 }finally{delete globalThis.window;}
});
