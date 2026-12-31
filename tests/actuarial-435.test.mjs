import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate} from '../src/simulation.js';
import {DEFAULT_CONFIG} from '../src/shared/default-config.js';
import {salaryTrial} from '../src/domain/salary-trials.js';
import {allocate,partition,columns} from '../src/domain/distribution.js';
import {defaults} from '../src/domain/life-path.js';
import {screen,net,lifeSheets,view35,stateScale,illustrativeTax} from '../src/domain/disposable.js';
const o={...defaults,...view35,life:'on',series:'annual',draws:'1',trace:1,year:2055,origin:3,path:'stable',shift:2,start:30,length:3,hours:50,discount:2,goal:1200,
 calibration:'epa',prior:'career',assets:'annual',mobility:25,partial:10,breaks:2,seed:433,scope35:'read'};
test('Filtro, renta mensual y tarifa por tramos',()=>{
 const path=Array.from({length:49},(_,i)=>({year:2007+i,h:i<43?1:0,wage:36000,base:i<43?30000:0,public:1500,private:500,pension:2000}));
 const x={...o,access:'spain',claim:65,employee:5,taxModel:'rates',workTax:10,publicTax:12,privateTax:20,privateShare:50,household:'two',partner:800,essentials:500};
 assert.equal(screen(path,x).first,65);
 const v=net(path,x);
 assert.deepEqual([v[9],v[13],v[14],v[15],v[16],v[20],v[21]],[2550,2000,180,50,1770,2570,2070]);
 const short=path.map((r,i)=>({...r,base:i===28?30000:0}));
 assert.equal(net(short,x)[13],500);
 assert.equal(net(short,{...x,access:'engine'})[13],2000);
 assert.equal(net(path,o)[16],null);
 assert.equal(stateScale(60000),8950.75);
 assert.equal(illustrativeTax(400,70),0);
 const scaled=net(path,{...x,taxModel:'scale'});
 assert.ok(Math.abs(scaled[16]-2000+illustrativeTax(1750,70))<1e-8);
});
test('Consultar diez orígenes sin alterar cuotas, matriz o patrimonio',()=>{
 const run=simulate(salaryTrial(DEFAULT_CONFIG),{distribution:true});
 const d=allocate(run,o),rows=d.years.at(-1).rows;
 const before=JSON.stringify(rows);
 for(let inspectOrigin=1;inspectOrigin<=10;inspectOrigin++){
  const tables=lifeSheets([d,d],{...o,inspectOrigin});
  assert.equal(tables.Disponible[11][1],d.careers[0][inspectOrigin-1].at(-1).pension);
  assert.ok(tables.Patrimonio.slice(1).every(v=>Math.abs(v[12])<1e-6));
 }
 assert.equal(JSON.stringify(rows),before);
 const b=allocate(run,{...o,origin:4});
 assert.deepEqual(b.years.at(-1).rows,rows);
 const options={...o,scope35:'single',regime:'self',width:1,rank:'last',limits:[20000],bins:'money'};
 const self=allocate(run,options).years.at(-1).rows.find(v=>v.birth===1985&&v.origin===3);
 assert.equal(self.earn,null);
 assert.equal(columns(options)[2+options.limits.length],'Ingreso sin determinar');
 assert.ok(partition([self],options).has('1985|3'));
 assert.ok(partition([{...self,earn:0}],options).has('1985|1'));
});
