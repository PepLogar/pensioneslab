import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { calendarPatch, squeezeIsOn, squeezePatch, squeezeShownFor, SQUEEZE_DEFAULTS } from '../src/domain/consola-measures.js';
import { checkedSqueezePlan, squeezeBadge, ineffectiveSqueezeFields, legacySqueeze } from '../src/shared/squeeze-plan.js';
import { decodeScenarioHash } from '../src/shared/share-link.js';
import { scenarioFile, dictionaryFileText } from '../src/shared/export-files.js';
import { buildModelsXlsxBytes, parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { importModel } from '../src/shared/import-review.js';

const storage = new Map();
globalThis.localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) };
globalThis.window = { addEventListener() {}, dispatchEvent() {} };
const store = await import('../src/shared/scenario-store.js');
const { getState, updateScenario, replaceConfig } = store;
const a = { ...SQUEEZE_DEFAULTS, irpfThreshold: 60000, irpfExtraPoints: .1, corporateSurcharge: .25 };
const b = { ...SQUEEZE_DEFAULTS, mode: 'static', irpfExtraPoints: .2, employerSSExtraPoints: .02 };
const apply = plan => updateScenario({ config: squeezePatch(getState().config, plan), squeezePlan: plan });
const bytes = x => new TextEncoder().encode(JSON.stringify(x));

test('Ricos y empresas conserva cada desglose en estado, guardados, biblioteca e historial', () => {
  replaceConfig(DEFAULT_CONFIG);
  apply(a);
  const first = getState();
  const savedA = store.saveCustomScenario('A');
  apply(b);
  const second = getState();
  const savedB = store.saveCustomScenario('B');
  const library = store.exportSavedScenarios();
  assert.equal(store.importSavedScenarios(library).added, 0);
  assert.deepEqual(library.scenarios.map(s => s.squeezePlan), [b, a]);
  for (const [saved, plan] of [[savedA, a], [savedB, b]]) {
    store.loadCustomScenario(saved.id);
    assert.deepEqual(store.findMatchingSavedScenario().squeezePlan, plan);
    const copy = store.parseStoredState(JSON.stringify(getState()));
    assert.deepEqual(squeezeShownFor(copy.config, copy.squeezePlan), plan);
  }
  for (const snapshot of [first, second]) {
    replaceConfig(snapshot.config, snapshot);
    assert.deepEqual(getState().squeezePlan, snapshot.squeezePlan);
  }
  replaceConfig(first.config);
  assert.equal(getState().squeezePlan, undefined);
  assert.deepEqual(squeezeShownFor(first.config), SQUEEZE_DEFAULTS);
  assert.equal(store.findMatchingSavedScenario(), null);
});

test('El desglose se mantiene al editar el destino o un campo ajeno y se descarta si cambian los impuestos o su respuesta', () => {
  replaceConfig(DEFAULT_CONFIG);
  apply(a);
  const [row] = getState().config.fiscalRescues;
  assert.equal(row.irpfPensionShare, 0);
  updateScenario({ config: { retirementAge: 67, fiscalRescues: [{ ...row, irpfPensionShare: .4 }] } });
  assert.deepEqual(getState().squeezePlan, a);
  apply(b);
  assert.equal(getState().config.fiscalRescues[0].irpfPensionShare, .4);
  const { irpfPensionShare, ...legacy } = row;
  assert.ok(!Object.hasOwn(squeezePatch({ ...DEFAULT_CONFIG, fiscalRescues: [legacy] }, b).fiscalRescues[0], 'irpfPensionShare'));
  updateScenario({ config: { lafferSelfFinancing: .25 } });
  assert.equal(getState().squeezePlan, undefined);
  apply(a);
  updateScenario({ config: { otherTaxSurcharge: .1 } });
  assert.equal(getState().squeezePlan, undefined);
  const own = { ...DEFAULT_CONFIG, realReturn: .01, taxRevenueGDP: .31 };
  const reset = squeezePatch(own, SQUEEZE_DEFAULTS);
  assert.equal(reset.realReturn, own.realReturn);
  assert.equal(reset.taxRevenueGDP, own.taxRevenueGDP);
});

test('JSON, Excel, CSV y enlace conservan los nueve controles. Una copia incoherente no sustituye el escenario', async () => {
  replaceConfig(DEFAULT_CONFIG);
  apply(a);
  const state = getState();
  const file = scenarioFile(state);
  const csv = new TextEncoder().encode(dictionaryFileText(state.config, file.about));
  for (const copy of [decodeScenarioHash(file.about.link, DEFAULT_CONFIG, validateConfig),
    await parseImportedModelFile(bytes(file), 'uno.json'),
    await parseImportedModelFile(buildModelsXlsxBytes({ state }), 'uno.xlsx'),
    await parseImportedModelFile(csv, 'uno.csv')]) {
    assert.deepEqual(copy.config, state.config);
    assert.deepEqual(copy.squeezePlan, a);
  }
  const receive = (obj, confirmImport) => importModel(bytes(obj), 'prueba.json', { readCurrentState: getState,
    sameConfig: isDeepStrictEqual, confirmImport, replaceWhole: replaceConfig });
  await assert.rejects(receive({ ...file, squeezePlan: b }), /desglose/);
  assert.equal(getState(), state);
  for (const malformed of [{ ...a, mode: 'otro' }, { ...a, corporatePeakRate: .96 }, { ...a, x: 1 }]) {
    assert.throws(() => checkedSqueezePlan(state.config, malformed), /desglose/);
  }
  await receive({ retirementAge: 67 }, () => true);
  assert.deepEqual(getState().squeezePlan, a);
  await receive({ otherTaxSurcharge: .1 }, ({ changes }) => {
    assert.ok(changes.some(([name]) => name.includes('Ricos y empresas')));
    return false;
  });
  assert.deepEqual(getState().squeezePlan, a);
  apply(b);
  await receive(file);
  assert.deepEqual(getState().squeezePlan, a);
});

test('pausar el IRPF conserva el destino por escenario sin añadir una medida ficticia', async () => {
  const on = { ...SQUEEZE_DEFAULTS, irpfExtraPoints: .05 };
  replaceConfig(DEFAULT_CONFIG);
  apply(on);
  const [first] = getState().config.fiscalRescues;
  const later = { ...first, year: 2035, irpfPensionShare: .2 };
  updateScenario({ config: { fiscalRescues: [{ ...first, irpfPensionShare: .4 }, later] } });
  const active = getState();
  apply(SQUEEZE_DEFAULTS);
  const paused = getState();
  assert.deepEqual(paused.config.fiscalRescues, [later]);
  assert.equal(paused.squeezePlan.pausedIrpfPensionShare, .4);
  const saved = store.saveCustomScenario('IRPF en pausa');
  const file = scenarioFile(paused);
  for (const copy of [store.parseStoredState(JSON.stringify(paused)),
    decodeScenarioHash(file.about.link, DEFAULT_CONFIG, validateConfig),
    await parseImportedModelFile(bytes(file), 'pausa.json'),
    await parseImportedModelFile(buildModelsXlsxBytes({ state: paused }), 'pausa.xlsx'),
    await parseImportedModelFile(new TextEncoder().encode(dictionaryFileText(paused.config, file.about)), 'pausa.csv')]) {
    assert.deepEqual(copy.squeezePlan, paused.squeezePlan);
  }
  replaceConfig(DEFAULT_CONFIG);
  apply(on);
  assert.equal(getState().config.fiscalRescues[0].irpfPensionShare, 0);
  store.loadCustomScenario(saved.id);
  apply(on);
  assert.deepEqual(getState().config, active.config);
  assert.deepEqual(getState().squeezePlan, on);

  // Calendar deletion is explicit, unlike setting the surcharge to zero.
  updateScenario({ config: { fiscalRescues: [later] } });
  apply(on);
  assert.equal(getState().config.fiscalRescues[0].irpfPensionShare, 0);
  replaceConfig(paused.config, paused);
  updateScenario({ config: squeezePatch(paused.config, SQUEEZE_DEFAULTS), squeezePlan: null });
  apply(on);
  assert.equal(getState().config.fiscalRescues[0].irpfPensionShare, 0);
  assert.throws(() => checkedSqueezePlan(active.config, { ...on, pausedIrpfPensionShare: .4 }), /desglose/);
  for (const share of [-1, 0, 1.1, null, '1']) {
    assert.throws(() => checkedSqueezePlan(paused.config, { ...paused.squeezePlan, pausedIrpfPensionShare: share }), /desglose/);
  }
});

test('la pausa sobrevive a un recargo ajeno y se distingue en la revisión de cambios', async () => {
  replaceConfig(DEFAULT_CONFIG);
  apply(a);
  const [row] = getState().config.fiscalRescues;
  updateScenario({ config: { fiscalRescues: [{ ...row, irpfPensionShare: .35 }] } });
  apply({ ...a, irpfExtraPoints: 0 });
  updateScenario({ config: { vatSurcharge: .05 } });
  const paused = getState();
  assert.deepEqual(paused.squeezePlan, { irpfThreshold: a.irpfThreshold, pausedIrpfPensionShare: .35 });
  assert.deepEqual(squeezeShownFor(paused.config, paused.squeezePlan), { ...SQUEEZE_DEFAULTS, irpfThreshold: a.irpfThreshold });
  await importModel(bytes({ config: {}, squeezePlan: null }), 'prueba.json', {
    readCurrentState: getState, sameConfig: isDeepStrictEqual, replaceWhole: () => assert.fail('cancelado'),
    confirmImport: ({ changes }) => {
      assert.ok(changes.some(([name, from, to]) => name.includes('reactivar') && from.includes('35 %') && to.includes('Sin destino')));
      return false;
    }
  });
  assert.equal(getState(), paused);
  apply(a);
  assert.equal(getState().config.fiscalRescues[0].irpfPensionShare, .35);
});

test('IRPF en pausa sin fila ni desglose · Ricos y Calendario reactivan la misma base y el mismo destino', async () => {
  for (const irpfThreshold of [60000, 72500.25, 0]) {
    replaceConfig(DEFAULT_CONFIG);
    const on = { ...SQUEEZE_DEFAULTS, irpfThreshold, irpfExtraPoints: .05 };
    apply(on);
    const calendar = options => updateScenario({ config: calendarPatch(getState().config, 'fiscalRescues',
      { index: 0, ...options }, getState().squeezePlan) });
    calendar({ field: 'irpfPensionShare', value: 40 });
    const [expected] = getState().config.fiscalRescues;
    apply({ ...on, irpfExtraPoints: 0 });
    for (const delta of [.01, 0]) updateScenario({ config: { contributionRate: DEFAULT_CONFIG.contributionRate + delta } });
    const paused = getState();
    assert.deepEqual(paused.config.fiscalRescues, []);
    assert.deepEqual(paused.squeezePlan, { irpfThreshold, pausedIrpfPensionShare: .4 });
    const file = scenarioFile(paused);
    for (const copy of [store.parseStoredState(JSON.stringify(paused)), await parseImportedModelFile(bytes(file), 'pausa.json'),
      decodeScenarioHash(file.about.link, DEFAULT_CONFIG, validateConfig)]) assert.deepEqual(copy.squeezePlan, paused.squeezePlan);
    apply({ ...squeezeShownFor(paused.config, paused.squeezePlan), irpfExtraPoints: .05 });
    assert.deepEqual(getState().config.fiscalRescues, [expected]);
    replaceConfig(paused.config, paused);
    calendar({ add: true });
    calendar({ field: 'irpfExtraPoints', value: 3.55 });
    assert.deepEqual(getState().config.fiscalRescues, [expected]);
    assert.throws(() => checkedSqueezePlan(getState().config, { irpfThreshold }), /desglose/);
  }
  const old = { pausedIrpfPensionShare: .4 };
  const initialRow = calendarPatch(DEFAULT_CONFIG, 'fiscalRescues', { add: true }, old).fiscalRescues[0];
  assert.equal(squeezeShownFor(DEFAULT_CONFIG, old).irpfThreshold, initialRow.irpfThreshold);
  for (const irpfThreshold of [-1, 1000001, NaN, '0', null]) {
    assert.throws(() => checkedSqueezePlan(DEFAULT_CONFIG, { ...old, irpfThreshold }), /desglose/);
  }
});

test('Cada medida pequeña se aplica sola y combinada con otros impuestos', () => {
  const cases = [
    ['corporateSurcharge', .005, 'otherTaxSurcharge', .0023],
    ['wealthTaxMultiplier', .01, 'otherTaxSurcharge', .0002],
    ['employerSSExtraPoints', .0005, 'contributionRate', Number((DEFAULT_CONFIG.contributionRate + .0005).toFixed(6))],
    ['godModeTaxEnforcement', .01, 'vatSurcharge', .0003],
    ['godModeUndergroundLabor', .01, 'lafferExemptContribution', .000099]
  ];
  for (const [key, value, field, expected] of cases) {
    for (const irpfExtraPoints of [0, .05]) {
      replaceConfig(DEFAULT_CONFIG);
      const params = { ...SQUEEZE_DEFAULTS, [key]: value, irpfExtraPoints };
      apply(params);
      const { config, squeezePlan } = getState();
      assert.equal(config[field], expected, key);
      assert.equal(squeezeBadge(config, squeezePlan), true, key);
      assert.deepEqual(ineffectiveSqueezeFields(params), []);
      assert.deepEqual(checkedSqueezePlan(config, squeezePlan), params);
    }
  }
  replaceConfig(DEFAULT_CONFIG);
  apply({ ...SQUEEZE_DEFAULTS, irpfExtraPoints: .0014 });
  assert.equal(getState().config.fiscalRescues[0].irpfExtraPoints, .001);
  assert.equal(squeezeIsOn(getState().squeezePlan), true);
});

test('El aviso distingue un importe sin efecto del resto de medidas activas', () => {
  const tiny = { ...SQUEEZE_DEFAULTS, mode: 'static', wealthTaxMultiplier: .000001 };
  replaceConfig(DEFAULT_CONFIG);
  apply(tiny);
  assert.deepEqual(getState().config, DEFAULT_CONFIG);
  assert.equal(squeezeBadge(getState().config, getState().squeezePlan), false);
  assert.equal(squeezeIsOn(tiny), false);
  const together = { ...tiny, irpfExtraPoints: .02 };
  assert.deepEqual(ineffectiveSqueezeFields(together).map(f => f.key), ['wealthTaxMultiplier']);
  assert.equal(squeezeIsOn(together), true);
});

test('Una copia con medidas pequeñas ignoradas hasta 4.2.13 mantiene sus cifras hasta aplicar el desglose', async () => {
  const old = { ...SQUEEZE_DEFAULTS, corporateSurcharge: .005 };
  replaceConfig(DEFAULT_CONFIG, { squeezePlan: old });
  const state = getState();
  assert.ok(legacySqueeze(state.config, old));
  assert.equal(squeezeBadge(state.config, old), false);
  const file = scenarioFile(state);
  for (const copy of [store.parseStoredState(JSON.stringify(state)), await parseImportedModelFile(bytes(file), 'anterior.json'),
    decodeScenarioHash(file.about.link, DEFAULT_CONFIG, validateConfig)]) {
    assert.deepEqual(copy.config, DEFAULT_CONFIG);
    assert.deepEqual(copy.squeezePlan, old);
  }
  updateScenario({ config: { retirementAge: 67 } });
  assert.deepEqual(getState().squeezePlan, old);
  assert.equal(getState().config.otherTaxSurcharge, 0);
  apply(old);
  assert.equal(getState().config.otherTaxSurcharge, .0023);
  assert.equal(legacySqueeze(getState().config, old), false);
  updateScenario({ config: { otherTaxSurcharge: 0 } });
  assert.deepEqual(getState().squeezePlan, { irpfThreshold: 150000 });
});

test('El IVA de 2027 no consume la pausa, incluso al mover la fila, guardar y reactivar', () => {
  const on = { ...SQUEEZE_DEFAULTS, irpfExtraPoints: .05 };
  const change = options => updateScenario({ config: calendarPatch(getState().config, 'fiscalRescues', { index: 0, ...options }) });
  replaceConfig(DEFAULT_CONFIG);
  apply(on);
  change({ field: 'irpfPensionShare', value: 40 });
  apply(SQUEEZE_DEFAULTS);
  change({ add: true });
  change({ field: 'vatGeneralRate', value: 23 });
  change({ field: 'year', value: 2027 });
  const paused = getState();
  assert.equal(paused.config.fiscalRescues[0].irpfExtraPoints, 0);
  assert.equal(paused.squeezePlan.pausedIrpfPensionShare, .4);
  assert.deepEqual(store.parseStoredState(JSON.stringify(paused)).squeezePlan, paused.squeezePlan);
  change({ field: 'year', value: 2030 });
  apply(on);
  assert.equal(getState().config.fiscalRescues[0].irpfPensionShare, .4);
  assert.equal(getState().config.fiscalRescues[1].vatGeneralRate, .23);
  replaceConfig(paused.config, paused);
  apply(on);
  const resumed = getState().config.fiscalRescues[0];
  assert.equal(resumed.irpfPensionShare, .4);
  assert.equal(resumed.vatGeneralRate, .23);
  apply(SQUEEZE_DEFAULTS);
  assert.equal(getState().config.fiscalRescues[0].vatGeneralRate, .23);
  change({ field: 'irpfExtraPoints', value: 5 });
  assert.equal(getState().config.fiscalRescues[0].irpfPensionShare, .4);
  assert.equal(getState().squeezePlan?.pausedIrpfPensionShare, undefined);
  for (const value of [0, 25]) {
    replaceConfig(paused.config, paused);
    updateScenario({ config: calendarPatch(paused.config, 'fiscalRescues', { index: 0, field: 'irpfPensionShare', value }), editedDestination: true });
    apply(on);
    assert.equal(getState().config.fiscalRescues[0].irpfPensionShare, value / 100);
    assert.equal(getState().squeezePlan?.pausedIrpfPensionShare, undefined);
  }
});

test('añadir 2027 tras la pausa propone el umbral guardado y respeta las ediciones explícitas', () => {
  const change = options => {
    const { config, squeezePlan } = getState();
    updateScenario({ config: calendarPatch(config, 'fiscalRescues', { index: 0, ...options }, squeezePlan),
      editedDestination: options.field === 'irpfPensionShare' });
  };
  replaceConfig(DEFAULT_CONFIG);
  change({ add: true });
  assert.equal(getState().config.fiscalRescues[0].year, 2030);
  const later = getState().config.fiscalRescues[0];
  const on = { ...SQUEEZE_DEFAULTS, irpfThreshold: 150000, irpfExtraPoints: .05 };
  apply(on);
  change({ field: 'irpfPensionShare', value: 40 });
  const active = getState();
  apply({ ...on, irpfExtraPoints: 0 });
  const paused = getState();
  assert.deepEqual(paused.config.fiscalRescues, [later]);
  change({ add: true });
  const start = getState();
  const [row] = start.config.fiscalRescues;
  assert.equal(row.year, 2027);
  assert.equal(row.irpfThreshold, 150000);
  assert.equal(row.irpfExtraPoints, 0);
  assert.equal(start.squeezePlan.pausedIrpfPensionShare, .4);
  change({ field: 'irpfExtraPoints', value: 3.55 });
  assert.deepEqual(getState().config, active.config);
  // A rate edited directly in the calendar need not come from a unique gross tax.
  // Compare the effective budget and the consumed pause, without guessing that breakdown.
  assert.deepEqual(getState().budgetPlan, active.budgetPlan);
  assert.equal(getState().squeezePlan?.pausedIrpfPensionShare, undefined);
  for (const [threshold, share] of [[0, 0], [30000, 25], [60000, 40]]) {
    replaceConfig(start.config, start);
    change({ field: 'irpfThreshold', value: threshold });
    change({ field: 'irpfPensionShare', value: share });
    change({ field: 'irpfExtraPoints', value: 3.55 });
    const [tax, future] = getState().config.fiscalRescues;
    assert.equal(tax.irpfThreshold, threshold);
    assert.equal(tax.irpfPensionShare, share / 100);
    assert.deepEqual(future, later);
  }
  replaceConfig(paused.config, paused);
  change({ field: 'year', value: 2027 });
  assert.equal(getState().config.fiscalRescues[0].irpfThreshold, later.irpfThreshold);
});
