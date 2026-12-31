import test from 'node:test';
import assert from 'node:assert/strict';
import { ledgerFailures } from './helpers/ledger.mjs';
import { salaryBands, proxyBases } from '../src/salary-bands.js';
import { SENSITIVITY, sensitivityJob } from '../src/domain/sensitivity.js';
import { DEFAULT_CONFIG as d, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE as prog } from '../src/shared/scenario-labels.js';
import { simulate } from '../src/simulation.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { scenarioFile } from '../src/shared/export-files.js';
import { parseImportedModelFile, buildModelsXlsxBytes } from '../src/shared/excel-models-io.js';

const make = o => validateConfig({ ...d, ...prog, closingClause: 'off', ...o });
const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
const plan = { transitionMode: 'salary-bands', protectedSalary: 30000, transitionTargetFunded: .5 };
const haircut = [{ year: 2045, haircut: .2, termYears: 20, nominalRate: .03, fundedSovereignShare: .15, creditorDiscountRate: .03 }];

import { salaryTrial, axis, contrastCases, compactTrial } from '../src/domain/salary-trials.js';
import { newDefaults, chargedFee } from '../src/shared/fund-rules.js';

test('Cuatro contrastes sin mutar el escenario y con suelo por jornada', () => {
  const c = make(plan);
  const a = salaryBands(c,1,proxyBases(1),.75);
  const b = salaryBands({...c,salaryHours:1},1,proxyBases(1),.75);
  const p = salaryBands({...c,salaryHours:2},1,proxyBases(1),.75);
  assert.ok(b.share < a.share && b.share < p.share);
  assert.equal(p.floorReal,22500);
  assert.deepEqual(axis(0,.3,.1),[0,.1,.2,.3]);
  assert.throws(()=>axis(0,200,1));
  const fee = {...SENSITIVITY.find(i=>i.key==='feeRate'),key:'extraFee'};
  const separate=make({...plan,extraPortfolio:2,fundedExtraContribution:.02,extraFee:.005});
  const steps=sensitivityJob(fee,separate).runs;
  assert.equal(steps.length,1);
  near(steps[0].patch.extraFee,.0005);
  near(steps[0].appliedBase,.0015);
  const jobs = contrastCases(salaryTrial(c));
  assert.deepEqual(jobs.map(j=>j.config.transitionTargetFunded),[0,0,.5,.5]);
  assert.deepEqual(jobs.map(j=>j.config.salaryRights),[1,0,1,0]);
  assert.deepEqual(c,make(plan));
  for (const style of ['common-fund','sovereign-captive']) {
    const cfg=make({...plan,capitalizationStyle:style,feeRate:.005});
    const runs=sensitivityJob(SENSITIVITY.find(i=>i.key==='feeRate'),cfg).runs;
    assert.ok(runs.length);
    for(const run of runs) near(Math.abs(run.value-chargedFee(cfg)),.001);
  }
});

test('Carteras separadas, exposición del Tesoro y conciliación con quita', () => {
  for (const capitalizationStyle of ['common-fund','sovereign-captive']) {
    const r=simulate(make({...plan,capitalizationStyle,extraPortfolio:4,extraFee:.009,
      fundedExtraContribution:.02,fundedExtraOwnership:1,salaryRights:1,debtRestructurings:haircut}));
    assert.deepEqual(ledgerFailures(r.years),[]);
    const rows=compactTrial(r);
    for(const p of r.years) {
      near(p.extraBalanceResidual,0,.1);
      const v=rows[p.year];
      near(v.private+v.public,v.pension);
      for (const [k,value] of Object.entries(v)) assert.ok(value===null || Number.isFinite(value),p.year+' '+k);
    }
    const p=r.years.at(-1);
    assert.ok(p.extraBenefits>0 && p.extraRetiredAssets>0 && p.extraAwards>0);
    assert.equal(p.ordinaryAwards,null);
    assert.ok(r.years.find(p=>p.year===2045).extraLoss>0);
  }
});

test('Cero conocido, cobertura solo extra, Excel y JSON de versión anterior', async () => {
  const c=make({...plan,protectedSalary:500000,salaryIndexed:1});
  const z=simulate(c).years.at(-1);
  assert.equal(z.fundedAwardCoverage,0);
  assert.equal(z.fundedRecipientCoverage,0);
  assert.equal(z.capitalPerFundedAward,null);
  const config=make({...c,extraPortfolio:5,extraFee:.007,extraReturn:.035,fundedExtraContribution:.02,
    salaryHours:2,salaryRights:3,protectedNdc:.62});
  const result=simulate(config), end=result.years.at(-1);
  assert.equal(end.ordinaryAwards,0);
  assert.ok(end.extraAwards>0 && end.fundedAwardCoverage>0);
  const state={config,limits:DEFAULT_LIMITS,selectedYear:2053};
  const book=buildModelsXlsxBytes({state,activeResult:result});
  const excel=await parseImportedModelFile(book,'copia.xlsx',d,DEFAULT_LIMITS);
  assert.deepEqual(excel.config,config);
  const file=scenarioFile({...state,config:{...c}});
  for (const key of Object.keys(newDefaults)) delete file.config[key];
  file.version=54;
  const old=await parseImportedModelFile(new TextEncoder().encode(JSON.stringify(file)),'anterior.json',d,DEFAULT_LIMITS);
  assert.deepEqual(old.config,c);
  assert.equal(old.selectedYear,2053);
});
