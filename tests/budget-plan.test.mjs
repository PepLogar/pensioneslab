import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { simulate } from '../src/simulation.js';
import { CUT_SCALE_2027, checkedBudgetPlan, routeCalendar } from '../src/shared/budget-plan.js';
import { otherSpendingEligibleOf } from '../src/payment-spending-adjustment.js';
import { DEPARTMENTS, departmentsPatch, calendarPatch, CALENDAR, departmentSummary, inferCuts } from '../src/domain/consola-measures.js';
import { settingsPatch } from '../src/shared/settings-panel.js';
import { sharedScenario, decodeScenarioHash } from '../src/shared/share-link.js';
import { scenarioFile, dictionaryFileText } from '../src/shared/export-files.js';
import { buildModelsXlsxBytes, parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { importModel } from '../src/shared/import-review.js';

const storage = new Map();
globalThis.localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) };
globalThis.window = { addEventListener() {}, dispatchEvent() {} };
const store = await import('../src/shared/scenario-store.js');
const { getState, updateScenario, replaceConfig } = store;
const cuts = Object.fromEntries(DEPARTMENTS.map(d => [d.id, Math.min(.05, d.maxCut)]));
const point = simulate(DEFAULT_CONFIG).years.find(row => row.year === 2027);
const allocate = route => {
  const { config, budgetPlan } = getState();
  const { weighted, budgetPlan: plan, ...patch } = departmentsPatch(config, point, cuts, route, budgetPlan);
  updateScenario({ config: patch, budgetPlan: plan });
  return getState();
};
const tax = (v, key = 'vatSurcharge') => updateScenario({ config: settingsPatch(key, v, getState().config) });
const bytes = data => new TextEncoder().encode(JSON.stringify(data));

test('Partidas elige el destino una sola vez, incluso al cambiar de guardado y volver a los mismos recargos', () => {
  replaceConfig(DEFAULT_CONFIG);
  const a = allocate(false);
  assert.equal(a.config.pensionBudgetShare, DEFAULT_CONFIG.pensionBudgetShare);
  const savedA = store.saveCustomScenario('Sin transferencia');
  const b = allocate(true);
  assert.deepEqual(b.config.paymentAdjustments, routeCalendar(a.config.paymentAdjustments, true));
  assert.equal(b.config.paymentAdjustments[0].routeSavings, true);
  assert.equal(b.config.pensionBudgetShare, a.config.pensionBudgetShare, 'la reasignación anual no se capitaliza en el porcentaje fijo');
  const savedB = store.saveCustomScenario('Con transferencia');
  const changedBase = { ...point, generalTaxRevenue: point.generalTaxRevenue * .97 };
  const enabled = departmentsPatch(a.config, changedBase, null, true, a.budgetPlan);
  assert.equal(enabled.pensionBudgetShare, b.config.pensionBudgetShare);
  assert.deepEqual(enabled.paymentAdjustments, b.config.paymentAdjustments);
  assert.equal(departmentsPatch(b.config, changedBase, null, false, b.budgetPlan).pensionBudgetShare, a.config.pensionBudgetShare);
  for (const [saved, expected] of [[savedA, a], [savedB, b]]) {
    store.loadCustomScenario(saved.id);
    tax(5);
    assert.ok(Math.abs(getState().config.pensionBudgetShare - expected.config.pensionBudgetShare - .0055) < 1e-6);
    tax(10, 'irpfSurcharge');
    tax(0);
    tax(0, 'irpfSurcharge');
    assert.deepEqual(getState().config, expected.config);
    assert.deepEqual(getState().budgetPlan, expected.budgetPlan);
    assert.deepEqual(store.parseStoredState(storage.get(store.STORAGE_KEY)).budgetPlan, expected.budgetPlan);
  }
  const file = store.exportSavedScenarios();
  assert.equal(file.scenarios.find(s => s.id === savedA.id).budgetPlan.route, false);
  assert.equal(file.scenarios.find(s => s.id === savedB.id).budgetPlan.route, true);
  assert.equal(store.importSavedScenarios(file).added, 0);
  assert.deepEqual(allocate(false).config, a.config);
});

test('la asignación histórica y la manual vuelven al valor exacto al salir del tope', () => {
  replaceConfig({ ...DEFAULT_CONFIG, pensionBudgetShare: .998172342, paymentAdjustments: [{ year: 2027, publicPensionCut: .02, otherSpendingCut: .08 }] });
  const original = getState().config;
  const toggle = departmentsPatch(original, point, null, true);
  assert.deepEqual(toggle.paymentAdjustments, routeCalendar(original.paymentAdjustments, true));
  assert.equal(toggle.budgetPlan.cuts, undefined);
  tax(5);
  assert.equal(getState().config.pensionBudgetShare, 1);
  tax(0);
  assert.deepEqual(getState().config, original);
  allocate(true);
  updateScenario({ config: { pensionBudgetShare: .2324356 } });
  assert.equal(getState().budgetPlan.route, false);
  assert.ok(getState().config.paymentAdjustments.every(p => !p.routeSavings));
  tax(5);
  tax(0);
  assert.equal(getState().config.pensionBudgetShare, .2324356);
  assert.equal(getState().config.paymentAdjustments[0].publicPensionCut, .02);
  replaceConfig(DEFAULT_CONFIG);
  assert.equal(getState().budgetPlan, undefined);
});

test('partidas y destino viajan con el JSON, XLSX, CSV y enlace. Un parche ajeno los conserva', async () => {
  replaceConfig(DEFAULT_CONFIG);
  const state = allocate(true);
  const { config, budgetPlan } = state;
  const file = scenarioFile(state);
  const link = sharedScenario(config, DEFAULT_CONFIG, budgetPlan);
  const decoded = decodeScenarioHash(link.hash, DEFAULT_CONFIG, validateConfig);
  const invalid = sharedScenario(config, DEFAULT_CONFIG, { ...budgetPlan, route: false });
  assert.match(decodeScenarioHash(invalid.hash, DEFAULT_CONFIG, validateConfig).rejected, /asignación/);
  const csv = new TextEncoder().encode(dictionaryFileText(config, file.about));
  for (const parsed of [decoded,
    await parseImportedModelFile(bytes(file), 'uno.json'),
    await parseImportedModelFile(buildModelsXlsxBytes({ state }), 'uno.xlsx'),
    await parseImportedModelFile(csv, 'uno.csv')]) {
    assert.deepEqual(parsed.config, config);
    assert.deepEqual(parsed.budgetPlan, budgetPlan);
  }
  await assert.rejects(parseImportedModelFile(bytes({ ...file, budgetPlan: { ...budgetPlan, route: false } }), 'roto.json'), /asignación/);
  const importFile = (file, confirm) => importModel(bytes(file), 'prueba.json', { readCurrentState: getState, sameConfig: isDeepStrictEqual,
    confirmImport: confirm, replaceWhole: replaceConfig });
  await importFile({ retirementAge: 69 }, () => true);
  assert.equal(getState().config.retirementAge, 69);
  assert.deepEqual(getState().budgetPlan, budgetPlan);
  const before = getState();
  const legacy = scenarioFile(before);
  delete legacy.budgetPlan;
  await importFile({ config: { retirementAge: 68 } }, () => false);
  assert.deepEqual(getState(), before);
  await importFile(legacy, () => true);
  assert.equal(getState().budgetPlan, undefined);
  tax(5);
  tax(0);
  assert.deepEqual(getState().config, before.config);
});

test('un mismo desglose tiene una conversión única, se edite antes o después del IVA y en cualquier orden', () => {
  assert.equal(CUT_SCALE_2027, point.otherPrimarySpending / otherSpendingEligibleOf(point));
  for (const [taxFirst, first] of [[false, 'general'], [true, 'health']]) {
    replaceConfig(DEFAULT_CONFIG);
    if (taxFirst) tax(5);
    for (const draft of [{ [first]: .1 }, { general: .1, health: .1 }]) {
      const { config, budgetPlan } = getState();
      // The calculator must not feed the economics of the previous draft back into the units.
      const last = taxFirst ? { ...point, otherPrimarySpending: point.otherPrimarySpending * .98, generalTaxRevenue: point.generalTaxRevenue * 1.01 } : point;
      const { weighted, budgetPlan: plan, ...patch } = departmentsPatch(config, last, draft, true, budgetPlan);
      updateScenario({ config: patch, budgetPlan: plan });
    }
    if (!taxFirst) tax(5);
    const { config, budgetPlan } = getState();
    if (!taxFirst) store.saveCustomScenario('Orden de edición');
    else {
      const saved = store.getSavedCustomScenarios().find(s => s.name === 'Orden de edición');
      assert.deepEqual(config, saved.config);
      assert.deepEqual(budgetPlan, saved.budgetPlan);
    }
  }
});

test('el porcentaje manual recuerda el destino antes del primer recorte y tras el IVA de ida y vuelta', () => {
  let expected;
  for (const order of ['primero partidas', 'primero porcentaje', 'primero porcentaje e IVA']) {
    replaceConfig(DEFAULT_CONFIG);
    const addCut = () => {
      const { config, budgetPlan } = getState();
      const { weighted, budgetPlan: decision, ...patch } = departmentsPatch(config, point, { general: .1 }, budgetPlan?.route ?? true, budgetPlan);
      updateScenario({ config: patch, budgetPlan: decision });
    };
    if (order === 'primero partidas') addCut();
    updateScenario({ config: settingsPatch('pensionBudgetShare', 15, getState().config) });
    assert.equal(getState().budgetPlan.route, false);
    assert.equal(store.parseStoredState(storage.get(store.STORAGE_KEY)).budgetPlan.route, false);
    if (order.endsWith('IVA')) { tax(5); tax(0); }
    if (order !== 'primero partidas') addCut();
    const { config, budgetPlan } = getState();
    assert.equal(config.pensionBudgetShare, .15);
    assert.equal(config.paymentAdjustments[0].routeSavings, undefined);
    assert.equal(budgetPlan.route, false);
    expected ??= { config, budgetPlan };
    assert.deepEqual({ config, budgetPlan }, expected);
    const enabled = departmentsPatch(config, point, null, true, budgetPlan);
    assert.equal(enabled.paymentAdjustments[0].routeSavings, true);
    assert.equal(enabled.pensionBudgetShare, .15);
  }
  replaceConfig(DEFAULT_CONFIG);
});

test('la caja solo recibe el ahorro efectivo de cada año y el Estado lo descuenta de la otra caja una vez', () => {
  replaceConfig(DEFAULT_CONFIG);
  allocate(true);
  for (const [year, value] of [[2030, 0], [2045, .04]]) {
    const rows = [...getState().config.paymentAdjustments, {year, publicPensionCut: 0, otherSpendingCut: value}];
    updateScenario({config: {paymentAdjustments: rows}});
  }
  const { config, budgetPlan } = getState();
  assert.deepEqual(config.paymentAdjustments.map(r => !!r.routeSavings), [true, false, true]);
  const { weighted, budgetPlan: otherPlan, ...off } = departmentsPatch(config, point, null, false, budgetPlan);
  const active = simulate(config).years, inactive = simulate({ ...config, ...off }).years;
  for (const [i,row] of active.entries()) {
    const other = inactive[i];
    const saved = row.paymentSpendingAdjustment?.otherSpendingReduction ?? 0;
    assert.equal(row.savingsToPensions ?? 0, saved);
    assert.ok(Math.abs(row.pensionTaxTransfer - other.pensionTaxTransfer - saved) < .01);
    assert.ok(Math.abs(other.otherBudgetBalance - row.otherBudgetBalance - saved) < .01);
    assert.ok(Math.abs(other.pensionGap - row.pensionGap - saved) < .01);
    assert.equal(row.primaryBalance, other.primaryBalance);
    assert.equal(row.debt, other.debt);
    assert.equal(row.averagePensionAnnual, other.averagePensionAnnual);
    assert.equal(saved > 0, (row.year >= 2027 && row.year < 2030) || row.year >= 2045);
  }
  const capped = simulate({ ...config, pensionBudgetShare: 1 }).years.find(r => r.year === 2027);
  assert.equal(capped.savingsToPensions, 0, 'no se redistribuyen los ingresos asignados por completo');
});

test('Partidas conserva lo que supera los topes, salvo retirada expresa o nuevo agregado', async () => {
  const first = { year: 2027, publicPensionCut: 0, otherSpendingCut: .5 };
  const later = { year: 2034, publicPensionCut: .02, otherSpendingCut: .07, routeSavings: true };
  replaceConfig({ ...DEFAULT_CONFIG, paymentAdjustments: [first, later] });
  const start = getState();
  const inferred = inferCuts(start.config);
  const preview = departmentSummary(start.config, point);
  assert.equal(preview.assigned, .319021);
  assert.equal(preview.excess, .180979);
  assert.ok(Math.abs(preview.excessEuros + preview.assignedEuros - preview.totalEuros) < .01);
  const set = (draft, route = false, dropUnassigned = false) => {
    const { config, budgetPlan } = getState();
    const { weighted, budgetPlan: plan, ...patch } = departmentsPatch(config, point, draft, route, budgetPlan, { dropUnassigned });
    updateScenario({ config: patch, budgetPlan: plan });
    return getState();
  };
  const edit = set({ ...inferred, health: .131 });
  assert.deepEqual(edit.config.paymentAdjustments, [{ ...first, otherSpendingCut: .499641 }, later]);
  assert.equal(edit.budgetPlan.unassignedCut, preview.excess);
  const current = simulate(edit.config).years.find(row => row.year === 2027);
  const amounts = departmentSummary(edit.config, current, edit.budgetPlan);
  assert.equal(current.paymentSpendingAdjustment.otherSpendingReduction, amounts.totalEuros);
  assert.equal(amounts.excessEuros, preview.excessEuros);
  const file = scenarioFile(edit);
  for (const copy of [store.parseStoredState(JSON.stringify(edit)), decodeScenarioHash(file.about.link, DEFAULT_CONFIG, validateConfig),
    await parseImportedModelFile(bytes(file), 'partidas.json'), await parseImportedModelFile(buildModelsXlsxBytes({ state: edit }), 'partidas.xlsx')]) {
    assert.deepEqual(copy.budgetPlan, edit.budgetPlan);
  }
  for (const unassignedCut of [0, .1, -1, NaN, '0']) {
    assert.throws(() => checkedBudgetPlan(edit.config, { ...edit.budgetPlan, unassignedCut }), /asignación/);
  }
  assert.equal(set(null, true).budgetPlan.unassignedCut, preview.excess);
  updateScenario({ config: { pensionBudgetShare: .24 } });
  assert.equal(getState().budgetPlan.unassignedCut, preview.excess);
  assert.equal(set(inferred).config.paymentAdjustments[0].otherSpendingCut, .5);
  const removed = set(inferred, false, true);
  assert.equal(removed.budgetPlan.unassignedCut, undefined);
  assert.equal(removed.config.paymentAdjustments[0].otherSpendingCut, preview.assigned);
  replaceConfig(edit.config, edit);
  updateScenario({ config: { paymentAdjustments: [{ ...first, otherSpendingCut: .123456 }, later] } });
  assert.equal(getState().budgetPlan.unassignedCut, undefined);
  assert.equal(getState().budgetPlan.cuts, undefined);
  assert.equal(set(inferCuts(getState().config)).config.paymentAdjustments[0].otherSpendingCut, .123456);
  replaceConfig({ ...DEFAULT_CONFIG, paymentAdjustments: [{ ...first, otherSpendingCut: 1 }] });
  assert.equal(set(inferCuts(getState().config)).config.paymentAdjustments[0].otherSpendingCut, 1);
});

test('se mantiene el porcentaje fijo anterior y se rechazan desgloses incompatibles', async () => {
  const prior = {base: DEFAULT_CONFIG.pensionBudgetShare, tax: 0, rate: .5385, route: true, cuts};
  const fixed = validateConfig({ ...DEFAULT_CONFIG, paymentAdjustments: [{year: 2027, publicPensionCut: 0, otherSpendingCut: .084595},
    {year: 2030, publicPensionCut: 0, otherSpendingCut: 0}], pensionBudgetShare: Number((prior.base + .084595 * prior.rate).toFixed(6)) });
  replaceConfig(fixed, {budgetPlan: prior});
  const old = store.parseStoredState(storage.get(store.STORAGE_KEY));
  assert.deepEqual(old.config, fixed);
  assert.deepEqual(old.budgetPlan, prior);
  const stopped = departmentsPatch(fixed, point, cuts, false, prior);
  assert.equal(stopped.budgetPlan.route, false);
  assert.equal(stopped.pensionBudgetShare, prior.base);
  tax(5); tax(0);
  assert.deepEqual(getState().config, fixed);
  const empty = Object.fromEntries(DEPARTMENTS.map(d=>[d.id,0]));
  assert.throws(() => checkedBudgetPlan(fixed, {...prior, cuts: empty}), /asignación/);
  replaceConfig(DEFAULT_CONFIG);
  const state = allocate(true);
  const copy = scenarioFile(state);
  copy.budgetPlan = { ...state.budgetPlan, cuts: { ...cuts, health: .04 } };
  await assert.rejects(parseImportedModelFile(bytes(copy), 'desglose.json'), /asignación/);
  assert.deepEqual(getState(),state);
});

test('los tres calendarios reutilizan huecos anteriores a 2070 y solo rechazan los 44 años ocupados', () => {
  for (const [key, spec] of Object.entries(CALENDAR)) {
    const all = Array.from({length:44}, (_,i)=>({year:2027+i, ...spec.blank}));
    for (const rows of [[all.at(-1)], all.filter(r=>r.year!==2043)]) {
      const before = structuredClone(rows);
      const next = calendarPatch({[key]:rows},key,{add:true});
      const validated = validateConfig({...DEFAULT_CONFIG,...next});
      assert.deepEqual(validated[key].map(r=>r.year),rows.length===1 ? [2027,2070] : all.map(r=>r.year));
      assert.deepEqual(rows,before);
    }
    assert.throws(()=>calendarPatch({[key]:all},key,{add:true}), /No queda ningún año/);
  }
});

test('un destino anual sustituye el coeficiente antiguo una sola vez, antes o después del IVA', async () => {
  const { irpfPensionShare, ...legacy } = { ...CALENDAR.fiscalRescues.blank, year: 2027, irpfExtraPoints: .05 };
  const old = validateConfig({ ...DEFAULT_CONFIG, fiscalRescues: [legacy], pensionBudgetShare: .117592 });
  const calendar = (field, value) => updateScenario({ config: calendarPatch(getState().config, 'fiscalRescues', { index: 0, field, value }) });
  const convert = () => calendar('irpfPensionShare', 40);
  replaceConfig(old);
  tax(5);
  convert();
  tax(0);
  assert.equal(getState().config.pensionBudgetShare, DEFAULT_CONFIG.pensionBudgetShare, 'la subida automática sí se retira');

  const results = [];
  for (const vatFirst of [true, false]) {
    replaceConfig(old);
    tax(15, 'pensionBudgetShare');
    if (!vatFirst) convert();
    tax(5);
    allocate(true);
    const saved = store.saveCustomScenario('IVA primero ' + vatFirst);
    replaceConfig(DEFAULT_CONFIG);
    store.loadCustomScenario(saved.id);
    if (vatFirst) {
      const current = getState();
      assert.equal(current.budgetPlan.legacyIrpfTax, .003);
      const exported = await parseImportedModelFile(bytes(scenarioFile(current)), 'ajustes.json', DEFAULT_CONFIG);
      assert.deepEqual(exported.budgetPlan, current.budgetPlan);
      assert.throws(() => checkedBudgetPlan(current.config, { ...current.budgetPlan, legacyIrpfTax: .004 }), /asignación/);
      convert();
    }
    assert.equal(getState().config.pensionBudgetShare, .1555);
    tax(0);
    const { config, budgetPlan } = getState();
    assert.equal(config.pensionBudgetShare, .15);
    assert.equal(budgetPlan.tax, 0);
    assert.equal(budgetPlan.route, true);
    assert.ok(!Object.hasOwn(budgetPlan, 'legacyIrpfTax'));
    results.push({ config, budgetPlan });
  }
  assert.deepEqual(results[0], results[1]);

  // A 4.2.11 snapshot stored only the total. Preserve the existing VAT and
  // the manual reference even if the marginal points are edited in between.
  const aggregate = { base: .15, tax: .003, annual: true, route: false, rate: 0 };
  const prior = { ...old, vatSurcharge: .05, pensionBudgetShare: .1555 };
  replaceConfig(prior, { budgetPlan: aggregate });
  assert.deepEqual(getState().budgetPlan, aggregate);
  calendar('irpfExtraPoints', 8);
  convert();
  assert.equal(getState().config.pensionBudgetShare, .1555);
  tax(0);
  assert.equal(getState().config.pensionBudgetShare, .15);
});

test('retirar la fila antigua de 2027 libera su referencia una vez, también en un parche JSON', async () => {
  const { irpfPensionShare, ...legacy } = { ...CALENDAR.fiscalRescues.blank, year: 2027, irpfExtraPoints: .05 };
  const old = validateConfig({ ...DEFAULT_CONFIG, fiscalRescues: [legacy], pensionBudgetShare: .117592 });
  const calendar = edit => updateScenario({ config: calendarPatch(getState().config, 'fiscalRescues', { index: 0, ...edit }) });
  for (const edit of [{ remove: true }, { field: 'year', value: 2031 }, { field: 'irpfExtraPoints', value: 0 }]) {
    for (const manual of [false, true]) {
      replaceConfig(old);
      if (manual) tax(15, 'pensionBudgetShare');
      tax(5);
      const before = getState();
      calendar(edit);
      const { config, budgetPlan } = getState();
      const patch = await parseImportedModelFile(bytes({ fiscalRescues: config.fiscalRescues }),
        'retirada.json', before.config, before.limits, before.budgetPlan);
      assert.equal(patch.config.pensionBudgetShare, config.pensionBudgetShare);
      assert.equal(budgetPlan?.legacyIrpfTax, undefined);
      tax(0);
      assert.equal(getState().config.pensionBudgetShare, manual ? .15 : DEFAULT_CONFIG.pensionBudgetShare);
      replaceConfig(before.config, before);
      calendar({ field: 'irpfPensionShare', value: 0 });
      calendar(edit);
      assert.equal(getState().config.pensionBudgetShare, config.pensionBudgetShare);
    }
  }
});

test('Los ingresos y Calendario conservan el mismo destino por año al editar el único recorte restante', async () => {
  const row = { year: 2027, publicPensionCut: 0, otherSpendingCut: .05, routeSavings: true };
  const later = { year: 2030, publicPensionCut: 0, otherSpendingCut: .06 };
  const partial = { config: { paymentAdjustments: [row, later] } };
  const imported = await parseImportedModelFile(bytes(partial), 'tramos.json', DEFAULT_CONFIG);
  replaceConfig(imported.config, { budgetPlan: imported.budgetPlan });
  const calendar = edit => updateScenario({ config: calendarPatch(getState().config, 'paymentAdjustments', edit) });
  calendar({ index: 1, remove: true });
  const snapshot = getState();
  assert.equal(snapshot.budgetPlan.perYear, true);
  tax(6, 'paymentAdjustments');
  const income = getState();
  assert.deepEqual(income.config.paymentAdjustments, [{ ...row, otherSpendingCut: .06 }]);
  replaceConfig(snapshot.config, { budgetPlan: snapshot.budgetPlan });
  calendar({ index: 0, field: 'otherSpendingCut', value: 6 });
  assert.deepEqual(getState().config, income.config);
  assert.deepEqual(getState().budgetPlan, income.budgetPlan);
  tax(0, 'paymentAdjustments');
  assert.deepEqual(getState().config.paymentAdjustments, []);
  const both = { ...row, publicPensionCut: .1 };
  assert.deepEqual(settingsPatch('paymentAdjustments', 0, { paymentAdjustments: [both, later] }).paymentAdjustments,
    [{ year: 2027, publicPensionCut: .1, otherSpendingCut: 0 }, later]);
});
