import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { importModel } from '../src/shared/import-review.js';
import { DEFAULT_CONFIG as base, validateConfig, PENSION_SHARE_SCALE } from '../src/shared/default-config.js';
import { REVENUE_BASES_V4 as D } from '../data/revenue-bases-v4.js';
import { simulate } from '../src/simulation.js';
import { CALENDAR, calendarPatch, departmentsPatch, DEPARTMENTS } from '../src/domain/consola-measures.js';
import { budgetAfterEdit, checkedBudgetPlan } from '../src/shared/budget-plan.js';
import { budgetShareAfter } from '../src/shared/budget-share-rule.js';
import { buildModelsXlsxBytes, parseImportedModelFile, extractZipTextEntries, buildZipArchive } from '../src/shared/excel-models-io.js';
import { longSeriesCSV } from '../src/domain/series-dictionary.js';

const policy = (year, share, options = {}) => ({ year, ...CALENDAR.fiscalRescues.blank,
  irpfExtraPoints: .05, irpfPensionShare: share, ...options });
const change = (config, patch, plan) => budgetAfterEdit(config, validateConfig({ ...config, ...patch }), plan);
const approx = (x, y) => assert.ok(Math.abs(x - y) < .01, x + ' frente a ' + y);
const json = (obj, prior = base, plan) => parseImportedModelFile(new TextEncoder().encode(JSON.stringify(obj)), 'prueba.json', prior, undefined, plan);

test('IRPF marginal anual: el IVA simultáneo no se atribuye al IRPF. Cada euro cambia de caja una vez', () => {
  const policies = [policy(2027, 1, { irpfThreshold: 1e6, vatGeneralRate: .25 }),
    policy(2030, .4, { irpfThreshold: 150000, vatGeneralRate: .25 }),
    policy(2033, 1, { irpfExtraPoints: 0 }), policy(2045, 1)];
  const config = change(base, { fiscalRescues: policies,
    paymentAdjustments: [{ year: 2027, otherSpendingCut: .02, publicPensionCut: 0, routeSavings: true }] }).config;
  assert.equal(config.pensionBudgetShare, base.pensionBudgetShare);
  const a = simulate(config);
  const b = simulate({ ...config, fiscalRescues: policies.map(p => ({ ...p, irpfPensionShare: 0 })) });
  for (const [i, r] of a.years.entries()) {
    if (r.year < 2027) continue;
    const other = b.years[i], tax = r.fiscalRescue;
    const free = Math.max(0, tax.irpfNetRevenue) * (1 - base.pensionBudgetShare * PENSION_SHARE_SCALE);
    const transfer = free * tax.policy.irpfPensionShare;
    approx(r.irpfAvailable ?? 0, free);
    approx(r.irpfToPensions ?? 0, transfer);
    approx(r.pensionTaxTransfer - other.pensionTaxTransfer, transfer);
    approx(other.otherPublicBudget - r.otherPublicBudget, transfer);
    approx(other.pensionGap - r.pensionGap, transfer);
    assert.equal(r.savingsToPensions, other.savingsToPensions);
    for (const k of ['debt', 'primaryBalance', 'averagePensionAnnual', 'totalPublicRevenue']) assert.equal(r[k], other[k]);
    if (r.year === 2027) {
      assert.ok(tax.netRevenue > 0);
      assert.equal(tax.irpfExtra, 0);
      assert.equal(transfer, 0);
    }
    if (r.year === 2030) {
      assert.ok(tax.irpfNetRevenue < tax.irpfExtra && transfer > 0);
      // With the simultaneous VAT rise the loss of VAT on reduced consumption
      // is larger than under the original rates. VAT added by the rate change is excluded.
      assert.ok(tax.irpfNetRevenue < tax.irpfExtra + tax.vatConsumptionEffect + tax.otherConsumptionEffect);
    }
    if (r.year >= 2033 && r.year < 2045) assert.equal(transfer, 0);
    if (r.year >= 2045) assert.ok(transfer > 0);
  }
  const csv = longSeriesCSV([{ key: 'p', result: a }]);
  const values = Object.fromEntries(csv.split('\n').filter(l => l.startsWith('2030;p;')).map(l => l.split(';').slice(2, 4)));
  assert.equal(+values.recargo_irpf, 0);
  assert.ok(+values.irpf_marginal_bruto > +values.irpf_marginal_neto && +values.irpf_marginal_neto > 0);
  approx(+values.impuestos_a_pensiones, +values.asignacion_ordinaria + +values.irpf_a_pensiones + +values.ahorro_a_pensiones);
});

test('la copia de 2027 mantiene el coeficiente hasta elegir destino y la fila nueva permite cero explícito', async () => {
  const { irpfPensionShare, ...legacy } = policy(2027, 0);
  const old = validateConfig({ ...base, fiscalRescues: [legacy], pensionBudgetShare: .117592 });
  assert.equal(budgetShareAfter(old, base), old.pensionBudgetShare);
  assert.deepEqual(change(old, { retirementAge: 66 }).config.fiscalRescues, [legacy]);
  const patch = calendarPatch(old, 'fiscalRescues', { index: 0, field: 'irpfPensionShare', value: 0 });
  assert.equal(change(old, patch).config.pensionBudgetShare, base.pensionBudgetShare);
  const manual = budgetAfterEdit(old, { ...old, pensionBudgetShare: .15 }, null, true);
  assert.equal(change(manual.config, patch, manual.budgetPlan).config.pensionBudgetShare, .15);
  const keep = await json({ fiscalRescues: [legacy] }, { ...base, fiscalRescues: [policy(2027, .35)] });
  assert.equal(keep.config.fiscalRescues[0].irpfPensionShare, .35);
  const imported = await json({ fiscalRescues: [legacy] });
  assert.equal(imported.config.fiscalRescues[0].irpfPensionShare, 0);
  assert.equal(imported.config.pensionBudgetShare, base.pensionBudgetShare);
  for (const rate of [-.01, 1.01, null, '1']) assert.throws(() => change(base, { fiscalRescues: [policy(2030, rate)] }));
  const config = validateConfig({ ...old, fiscalRescues: [legacy, policy(2030, .275)] });
  const book = buildModelsXlsxBytes({ state: { config, selectedYear: 2030 } });
  const parse = bytes => parseImportedModelFile(bytes, 'prueba.xlsx', base);
  assert.deepEqual((await parse(book)).config, config);
  const entries = await extractZipTextEntries(book);
  const files = [...entries].map(([name, data]) => ({ name, data: name.endsWith('sheet2.xml')
    ? data.replace(/(<c r="M6"[^>]*><v>)[^<]+/, (_, open) => open + '35') : data }));
  const edited = await parse(buildZipArchive(files));
  assert.equal(edited.config.fiscalRescues[1].irpfPensionShare, .35);
  assert.deepEqual(edited.config.fiscalRescues[0], legacy);
});

test('dos destinos sin plan global sobreviven a la consola, JSON parcial, ajustes fiscales y Partidas', async () => {
  const rows = [{ year: 2027, publicPensionCut: 0, otherSpendingCut: .05, routeSavings: true },
    { year: 2031, publicPensionCut: 0, otherSpendingCut: .02 }];
  const config = validateConfig({ ...base, paymentAdjustments: rows });
  const age = { retirementAge: config.retirementAge };
  assert.deepEqual(change(config, age).config, config);
  assert.deepEqual((await json(age, config)).config, config);
  const mixed = await json({ paymentAdjustments: rows });
  assert.deepEqual(mixed.config.paymentAdjustments, rows);
  assert.equal(checkedBudgetPlan(mixed.config, mixed.budgetPlan).perYear, true);
  let preview;
  await importModel(new TextEncoder().encode(JSON.stringify({ paymentAdjustments: rows })), 'tramos.json', {
    readCurrentState: () => ({ config: base }), sameConfig: isDeepStrictEqual,
    confirmImport: details => { preview = details; return false; }, replaceWhole: () => assert.fail('cancelado')
  });
  assert.equal(preview.changes.find(([name]) => name === 'Pasar lo recortado a pensiones')[2], 'Según cada tramo del calendario');
  const tax = change(config, { vatSurcharge: .05 });
  assert.deepEqual(tax.config.paymentAdjustments, rows);
  assert.equal(checkedBudgetPlan(tax.config, tax.budgetPlan).perYear, true);
  const cuts = Object.fromEntries(DEPARTMENTS.map(d => [d.id, Math.min(.05, d.maxCut)]));
  const parts = departmentsPatch(tax.config, null, cuts, true, tax.budgetPlan);
  assert.deepEqual(parts.paymentAdjustments.map(r => !!r.routeSavings), [true, false]);
  const common = departmentsPatch(tax.config, null, null, true, tax.budgetPlan);
  assert.deepEqual(common.paymentAdjustments.map(r => !!r.routeSavings), [true, true]);
});

test('la respuesta laboral descuenta ambos incrementos brutos del IRPF previo, incluso al retirar el marginal', () => {
  const config = validateConfig({ ...base, irpfSurcharge: .1, fiscalRescues: [
    policy(2027, .4), policy(2035, 0, { irpfExtraPoints: 0 })
  ] });
  const { years } = simulate(config);
  const wageShare = D.personalMix2025.salary / D.personalMix2025.total;
  for (const year of [2028, 2035, 2036]) {
    const prev = years.find(r => r.year === year - 1);
    const current = years.find(r => r.year === year);
    assert.ok(prev.fiscalMeasures.irpfExtra > 0);
    assert.equal(prev.fiscalRescue.irpfExtra > 0, year <= 2035);
    const irpf = prev.fiscalComposition.personalIncomeTax - prev.fiscalMeasures.irpfExtra - prev.fiscalRescue.irpfExtra;
    const compensation = prev.revenueDrivers.compensationNominal / prev.priceIndex;
    const wedge = irpf * config.irpfSurcharge * wageShare / compensation;
    assert.ok(Math.abs(current.lafferHours.dTau - wedge) < 1e-12, String(year));
    assert.ok(Math.abs(irpf * config.irpfSurcharge - prev.fiscalMeasures.irpfExtra) < .01);
  }
});
