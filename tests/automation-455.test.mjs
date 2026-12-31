import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetPath, cashTerms, expensesAt, liquidity, monthlyDetails, orders } from '../src/domain/automation-savings.js';
import { householdPairs, summarize } from '../src/domain/automation-households.js';
import { drawHousehold } from '../src/views/household-chart.js';
import { trialDefaults, checkTrial } from '../src/domain/automation-work.js';
import { prepareTrial } from '../src/domain/automation-lab.js';
import { INITIAL, quickPair } from '../src/domain/quick-view.js';

const c=quickPair({...INITIAL,system:'progressive'})[1];
const s={...trialDefaults(c),schedule:'stages',redeploy:50,coverage:'spain',buffer:24000,saveShare:50};
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y);

test('Caja en euros constantes, efectivo, depósito, caída única y cesta por partidas',()=>{
  const balance=(mode,year=2035,ratio=1.02)=>liquidity(Array(12).fill(0),0,1000,false,100,
    cashTerms({...s,savingsMode:mode,depositRate:2,savingsLoss:30,savingsLossYear:2035},ratio,year)).balance;
  close(balance('real'),1000);
  close(balance('cash'),1000/1.02);
  close(balance('cash',2035,.99),1000/.99);
  close(balance('deposit'),1000);
  close(balance('invested'),700);
  close(balance('invested',2036),1000);
  const loss=liquidity([1500],1000,2500,false,100,{shock:1});
  assert.equal(loss.depleted,1);
  close(loss.balance,500);
  assert.equal(loss.firstDraw,null);
  close(expensesAt({...s,expenseMode:'basket',foodChange:10,housingChange:-5,essentials:5000},2028),1205);
  for(const patch of [{savingsMode:'n/a'},{pensionBasis:'n/a'},{reserveMonths:-1},{savingsLoss:101}])
    assert.throws(()=>checkTrial({...s,...patch}));
});

test('El día de cobro distingue anticipo, aplazamiento y falta. Las lagunas interrumpen la caja',()=>{
  const ledger=budgetPath(0,50);
  const a=ledger(Array(12).fill(1200),1000);
  assert.equal(a.early.heat,'G'.repeat(12));
  assert.equal(a.late.heat[0],'R');
  assert.equal(a.deferred.heat,'B'.repeat(12));
  close(a.deferred.balance,a.early.balance);
  close(a.deferred.missing,0);
  close(a.late.missing,1000);
  assert.equal(liquidity([0,0,0,0,0],1000,4000,false,100,{reserve:3}).heat,'AOOOR');
  const path=summarize([{year:2027,beforeEntry:true},{year:2028,margin:2400,...a},
    {year:2029,margin:null,...ledger(null)},{year:2030,margin:0,...ledger([1000],1000)}]);
  assert.equal(path.cash.early.expectedMonths,36);
  assert.equal(path.cash.early.observedMonths,12);
  assert.equal(path.cash.early.observedMissing,0);
  assert.equal(path.missing,null);
  assert.equal(path.monthsLate,null);
  assert.equal(path.cash.late.firstUnpaid,'2028-01');
  assert.equal(path.cash.early.firstUnknown,2029);
  const html=drawHousehold(path,2030,'late');
  assert.match(html,/Saldo incompleto/);
  assert.match(html,/Sin determinar/);
  assert.doesNotMatch(html,/NaN|undefined|Infinity/);
});

test('La carrera anterior a la sustitución, el relevo manual y la pensión se pueden contrastar con el control',()=>{
  const saved=JSON.stringify([s,c]);
  const {control,rows}=prepareTrial(c,s);
  const variants=patch=>householdPairs(control,rows,{...s,...patch}).filter(h=>h.decile===5);
  const group=variants({secondWait:1});
  for(const birth of [1990,2010]) {
    const list=group.filter(h=>h.birth===birth);
    assert.equal(new Set(list.map(h=>h.route)).size,list.length);
  }
  const young=group.filter(h=>h.birth===2010&&h.route.startsWith('manual de origen · sustitución temprana')&&h.route.includes('sin subsidio'));
  assert.equal(young.length,1);
  const cut=young[0].actual.rows.find(r=>r.exposed);
  assert.equal(cut.initialMonths,0);
  assert.equal(cut.firstCredits,72);
  assert.ok(cut.aid>0);
  const manual=group.filter(h=>h.birth===1990&&h.route.startsWith('con paso manual')&&h.route.includes('sin subsidio')&&h.route.includes('36 previos'));
  const unique=manual.filter(h=>!h.route.includes('segundo puesto'));
  assert.equal(unique.length,3);
  assert.equal(new Set(unique.map(h=>h.actual.rows.filter(r=>r.status==='Trabajo manual').length)).size,3);
  assert.ok(manual.some(h=>h.actual.rows.some(r=>r.status==='Nueva recolocación manual')));
  const path=list=>list.find(h=>h.birth===1990&&h.route.startsWith('con IA')&&h.route.includes('sin subsidio')&&h.route.includes('36 previos')).actual;
  const retired=p=>p.rows.find(r=>r.estimate);
  const avg=retired(path(group));
  close(avg.pension,avg.estimate.averagePublic+avg.estimate.averagePrivate);
  const personal=retired(path(variants({pensionBasis:'career'})));
  const e=personal.estimate;
  assert.equal(e.credited,e.prior+e.worked+e.protectedMonths);
  assert.equal(e.worked+e.protectedMonths+e.gaps,(personal.year-2027)*12);
  close(personal.pension,e.old+e.current+e.notional+e.funded+e.extra);
  assert.equal(e.meets,false);
  const filtered=retired(path(variants({pensionBasis:'screen',pensionTarget:1500})));
  close(filtered.pension,e.notional+e.funded);
  assert.equal(filtered.estimate.extra,0);
  const gap=path(variants({claimAge:50}));
  assert.equal(gap.cash.early.firstUnknown,2040);
  assert.equal(gap.missing,null);
  for(const order of orders) for(const r of path(group).rows) {
    const details=monthlyDetails(r,order);
    assert.equal(details.length,12);
    close(details.at(-1).balance,r[order].balance);
    close(details.reduce((sum,m)=>sum+m.income-m.expense,0),r.margin);
    for(const m of details) close(m.start+m.gain+m.income-m.expense-m.optional+m.gap,m.balance);
  }
  assert.equal(JSON.stringify([s,c]),saved);
});
