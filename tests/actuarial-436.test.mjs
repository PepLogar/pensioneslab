import test from 'node:test';
import assert from 'node:assert/strict';
import {net,view35,bridge} from '../src/domain/disposable.js';
import {inspect,audits,sequence} from '../src/domain/audits.js';
import {DEFAULT_CONFIG,validateConfig} from '../src/shared/default-config.js';
import {simulate} from '../src/simulation.js';
import sample from '../docs/evidence/research-eu-risk/eu-risk-sample-2026-09.json' with {type:'json'};

test('El empleo posterior no cambia el denominador y la liquidez solo cubre déficits conocidos',()=>{
 const o={...view35,birth:1985,claim:65,entry:22,leave:69,year:2055,access:'age',taxModel:'rates',liquid:900,bridgeAid:100,essentials:200};
 const path=Array.from({length:7},(_,i)=>({year:2049+i,h:1,wage:i?48000:24000,base:20000,public:1200,private:0,pension:1200}));
 assert.equal(net(path,o)[6],2000);
 const gap=[{year:2048,h:0,noRetirees:true}];
 assert.deepEqual(bridge(gap,o)[0].slice(8,12),[900,0,300,1200]);
 assert.equal(bridge([{year:2048,h:1,wage:null}],o)[0][9],null);
});
test('Muestra, recorrido emparejado, conciliación y ventana',()=>{
 const data=sample.rows.filter(v=>v.country!=='DE');
 const x=data.reduce((s,v)=>s+v.debtGDP,0)/data.length;
 const slope=data.reduce((s,v)=>s+(v.debtGDP-x)*v.spreadBasisPoints,0)/data.reduce((s,v)=>s+(v.debtGDP-x)**2,0);
 assert.ok(Math.abs(slope-sample.olsExcludingBenchmark.slopeBasisPointsPerDebtGDPPoint)<1e-10);
 const c=DEFAULT_CONFIG,o={birth:1961,leave:65,offset:0,episode:'bank',joint:'yes',year:2027,screening:'yes'};
 const r={},rt=sequence(c,o).runtime;
 assert.deepEqual(Object.keys(rt.returnShocks),['2027']);
 const run=simulate(c,rt);
 const t=run.years[1];
 assert.ok(t.riskPremium.stressPremiumRate>=.01);
 const mock=cfg=>({years:[{...t,debtGDP:cfg.realInterestRate*100}]});
 r.years=[{year:2027,rows:[2,-2].map(other=>({own:1,pool:0,other:other*1e6}))}];
 inspect(run,r,c,o,mock,validateConfig);
 const sheets=audits([r,r]);
 assert.deepEqual(sheets.Ajustes[1].slice(2,6),[2,2,4,0]);
 assert.equal(sheets.Efectos.length,17);
 assert.ok(sheets.Efectos.slice(1).every(v=>v[3]===0&&v[4]===0));
 assert.ok(r.finance[0].slice(9).every(Number.isFinite));
});
