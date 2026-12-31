import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { scenarioId, alternativeLabel, FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';
import { axis, compactTrial } from '../src/domain/salary-trials.js';
import { simulate } from '../src/simulation.js';
import { percentileFloor } from '../src/salary-bands.js';
import { experimentBook, extractZipTextEntries } from '../src/shared/excel-models-io.js';
import { ledgerFailures } from './helpers/ledger.mjs';

const config=validateConfig({...DEFAULT_CONFIG,...FLAGSHIP_PROGRESSIVE,transitionMode:'salary-bands',
  salaryRights:1,extraPortfolio:1,fundedExtraContribution:.02,protectedSalary:30000});
test('Identidad, centiles, límites del eje y hoja de cálculo',async()=>{
  const changed={...config,realReturn:.055,feeRate:.001};
  assert.notEqual(alternativeLabel(changed),alternativeLabel(config));
  assert.notEqual(scenarioId(config),scenarioId(changed));
  assert.equal(scenarioId(config),scenarioId(Object.fromEntries(Object.entries(config).reverse())));
  assert.deepEqual(axis(0,100,30,true),[0,30,60,90,100]);
  assert.equal(axis(0,199,1).length,200);
  assert.throws(()=>axis(0,199.5,1,true));
  assert.ok(percentileFloor(50)<percentileFloor(90));
  const book=await extractZipTextEntries(experimentBook({Matriz:[['Suelo'],[61214.4]]}));
  assert.match(book.get('xl/worksheets/sheet1.xml'),/61214.4/);
});
test('Cotas, dos criterios y conciliación por deciles y procedencia',()=>{
  const run=simulate(config);
  assert.deepEqual(ledgerFailures(run.years),[]);
  const a=compactTrial(run),b=compactTrial(run,{maxDebtGDP:500,maxPensionGapGDP:30,minReplacementRate:100});
  assert.equal(a[2070].breach,b[2070].breach);
  assert.equal(b[2070].personal,2027);
  assert.notEqual(a[2070].personal,b[2070].personal);
  assert.ok(a[2027].lower>90 && a[2027].lower<100 && a[2027].upper<=100);
  assert.equal(a[2050].coverage,100);
  for(const p of run.years.slice(1)){
    const r=a[p.year], near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6);
    near(r.pension,r.legacy+r.payg+r.ndc+r.adjustment+r.ordinaryRent+r.extraRent);
    near(r.assets,r.ordinaryAssets+r.extraAssets);
    near(p.salaryBands.deciles.reduce((n,d)=>n+d.weight*r.flow,0),r.flow);
    near(r.structural+r.flow,p.pensionGap/1e6);
  }
});
