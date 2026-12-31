import test from 'node:test';
import assert from 'node:assert/strict';
import {bridge,view35} from '../src/domain/disposable.js';
import {inspect,audits,episodeAnchor,reconciliation} from '../src/domain/audits.js';
import {DEFAULT_CONFIG,validateConfig} from '../src/shared/default-config.js';
import {simulate} from '../src/simulation.js';
test('Excedentes, mínimo, lagunas y saldo declarado',()=>{
 const o={...view35,birth:1985,claim:65,year:2053,entry:22,leave:65,liquid:0,bridgeAid:0,essentials:1000,taxModel:'rates'};
 const v=[18000,18000,4000,8000,null,0].map((wage,i)=>({year:2048+i,h:1,wage,noRetirees:true}));
 // Con salida a los 65, ni el salario de los 66 ni la laguna de los 67 pertenecen al perfil.
 const short=bridge(v,{...o,keep:100});
 assert.equal(short[3][1],0);
 assert.ok(Math.abs(short[3][13]-8000)<1e-8);
 assert.equal(short[4][9],0);
 assert.equal(short[4][15],null);
 const longer={...o,leave:68};
 const a=bridge(v,{...longer,keep:100,resetYear:2053,resetCash:12000});
 assert.ok(Math.abs(a[3][13])<1e-8);
 assert.ok(Math.abs(bridge(v,longer)[3][13]-12000)<1e-8);
 assert.equal(a[3][14],null);
 assert.equal(a[4][9],null);
 assert.equal(a[5][9],0);
 assert.equal(a[5][15],2052);
});
test('Un límite no diluye el efecto ni obliga a simular dos veces',()=>{
 const c={...DEFAULT_CONFIG,realReturn:.08},r={years:[]};
 const o={screening:'yes',year:2055,extraOnly:true};
 const mock=x=>({years:[{year:2055,debtGDP:x.realReturn*100,averagePensionAnnual:12000,totalPublicRevenue:1,interest:0,fundedAssets:0}]});
 inspect(mock(c),r,c,o,mock,validateConfig);
 r.finance=[];r.adjust=[];r.debt=[];
 const row=audits([r,r]).Efectos.find(v=>v[0]==='realReturn');
 assert.equal(row[2],1);assert.equal(row[5],1);
 const ref={careers:[[[{year:2040,h:1},{year:2041,pension:10}]]]};
 assert.equal(episodeAnchor({anchor:'job',year:2055,origin:1},ref),2040);
 assert.equal(episodeAnchor({anchor:'pension',year:2055,origin:1},ref),2041);
});
test('El episodio conserva la referencia fiscal y concilia deuda',()=>{
 const c={...DEFAULT_CONFIG,lafferFullResponse:1,lafferSelfFinancing:.6,contributionRate:DEFAULT_CONFIG.contributionRate+.05};
 const r=simulate(c,{joint:true,returnShocks:{2027:-.1}}),a=r.years[1];
 assert.equal(a.crisisHours,-.05);
 assert.ok(Math.abs((1+a.lafferOutput)*.95-(1+a.combinedHours))<1e-12);
 const d=reconciliation(r.years.slice(1));
 assert.ok(Math.abs(d[9])<1e-5,JSON.stringify(d));
 assert.ok(Math.abs(reconciliation([{...a,debt:a.debt+1e6}])[9]-1)<1e-5);
});
