// Calendar, «Ricos y empresas» and partial files edit the same decisions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { calendarPatch, CALENDAR, DEPARTMENTS, departmentsPatch, squeezePatch, squeezeShownFor, SQUEEZE_DEFAULTS } from '../src/domain/consola-measures.js';
import { checkedSqueezePlan } from '../src/shared/squeeze-plan.js';
import { importModel } from '../src/shared/import-review.js';
import { scenarioFile } from '../src/shared/export-files.js';
import { parseImportedModelFile } from '../src/shared/excel-models-io.js';

const storage = new Map();
globalThis.localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) };
globalThis.window = { addEventListener() {}, dispatchEvent() {} };
const { getState, updateScenario, replaceConfig, parseStoredState, saveCustomScenario, loadCustomScenario } = await import('../src/shared/scenario-store.js');
const bytes = file => new TextEncoder().encode(JSON.stringify(file));
const read = (file, s = getState()) => parseImportedModelFile(bytes(file), 'ensayo.json', s.config, s.limits, s.budgetPlan, s.squeezePlan);
const panel = () => squeezeShownFor(getState().config, getState().squeezePlan);
const setPanel = fields => {
  const plan = { ...panel(), ...fields };
  updateScenario({ config: squeezePatch(getState().config, plan), squeezePlan: plan });
};
const calendar = (opts, key = 'fiscalRescues') => {
  const { config, squeezePlan } = getState();
  updateScenario({ config: calendarPatch(config, key, { index: 0, ...opts }, squeezePlan), editedDestination: opts.field === 'irpfPensionShare' });
};
const taxes = () => getState().config.fiscalRescues[0];
function pause() {
  replaceConfig(DEFAULT_CONFIG);
  setPanel({ irpfThreshold: 150000, irpfExtraPoints: .05 });
  calendar({ field: 'irpfPensionShare', value: 40 });
  setPanel({ irpfExtraPoints: 0 });
  assert.equal(taxes(), undefined);
  calendar({ add: true });
}

test('IRPF en pausa · dos recorridos, umbral personalizado, cero, IVA y otra fecha', async () => {
  const later = { ...CALENDAR.fiscalRescues.blank, year: 2035, irpfExtraPoints: .02, irpfPensionShare: .1 };
  for (const threshold of [60000, 72500.25, 0]) {
    pause();
    calendar({ field: 'vatGeneralRate', value: 23 });
    updateScenario({ config: { fiscalRescues: [taxes(), later] } });
    calendar({ field: 'irpfThreshold', value: threshold });
    const paused = getState();
    assert.equal(taxes().irpfExtraPoints, 0);
    assert.equal(paused.squeezePlan.irpfThreshold, threshold);
    assert.equal(panel().irpfThreshold, threshold);
    assert.equal(paused.squeezePlan.pausedIrpfPensionShare, .4);
    assert.deepEqual(parseStoredState(JSON.stringify(paused)).squeezePlan, paused.squeezePlan);
    const copy = await read(scenarioFile(paused));
    assert.deepEqual(copy.squeezePlan, paused.squeezePlan);
    const saved = saveCustomScenario('Prueba ' + threshold);
    calendar({ field: 'irpfExtraPoints', value: 3.55 });
    const viaCalendar = getState().config;
    assert.deepEqual(viaCalendar.fiscalRescues, [{ ...CALENDAR.fiscalRescues.blank, year: 2027, vatGeneralRate: .23,
      irpfExtraPoints: .0355, irpfThreshold: threshold, irpfPensionShare: .4 }, later]);
    loadCustomScenario(saved.id);
    setPanel({ irpfExtraPoints: .05 });
    assert.deepEqual(getState().config, viaCalendar);
    setPanel({ irpfExtraPoints: 0 });
    setPanel({ irpfThreshold: 600000 });
    assert.equal(taxes().irpfThreshold, 600000);
    assert.equal(taxes().vatGeneralRate, .23);
    assert.equal(taxes().irpfExtraPoints, 0);
    calendar({ field: 'irpfExtraPoints', value: 3.55 });
    assert.equal(taxes().irpfPensionShare, .4);
    assert.equal(taxes().irpfThreshold, 600000);
  }
});

test('IRPF en pausa · copia antigua con dos umbrales y preferencia sin desglose', () => {
  const policy = { ...CALENDAR.fiscalRescues.blank, year: 2027, irpfThreshold: 72500.25, vatReducedRate: .08 };
  const config = validateConfig({ ...DEFAULT_CONFIG, fiscalRescues: [policy] });
  const controls = { ...SQUEEZE_DEFAULTS, irpfThreshold: 150000, pausedIrpfPensionShare: .4 };
  for (const squeezePlan of [controls, { pausedIrpfPensionShare: .4 }]) {
    replaceConfig(config, { squeezePlan });
    assert.equal(panel().irpfThreshold, policy.irpfThreshold);
    assert.deepEqual(getState().squeezePlan, squeezePlan);
    setPanel({ irpfExtraPoints: .05 });
    assert.deepEqual(taxes(), { ...policy, irpfExtraPoints: .0355, irpfPensionShare: .4 });
    replaceConfig(config, { squeezePlan });
    calendar({ remove: true });
    assert.equal(panel().irpfThreshold, policy.irpfThreshold);
    calendar({ add: true });
    assert.equal(taxes().irpfThreshold, policy.irpfThreshold);
  }
  for (const irpfThreshold of [-1, 1000001, NaN, '0', null]) {
    assert.throws(() => checkedSqueezePlan(config, { ...controls, irpfThreshold }), /desglose/);
  }
});

test('IRPF en pausa · un parche con umbral libre se puede revisar y cancelar', async () => {
  pause();
  const before = getState();
  const { irpfPensionShare, ...rest } = taxes();
  const patch = { config: { fiscalRescues: [{ ...rest, irpfThreshold: 72500.25 }] } };
  const parsed = await read(patch);
  assert.equal(parsed.squeezePlan.irpfThreshold, 72500.25);
  assert.equal(parsed.squeezePlan.pausedIrpfPensionShare, .4);
  const message = await importModel(bytes(patch), 'umbral.json', {
    readCurrentState: getState, sameConfig: isDeepStrictEqual, replaceWhole: () => assert.fail('cancelado'),
    confirmImport: ({ changes }) => {
      assert.ok(changes.some(([name, , to]) => name.startsWith('Ricos y empresas') && to.includes('72.500,25')));
      return false;
    }
  });
  assert.match(message, /cancelada/);
  assert.equal(getState(), before);
});

test('Partidas sin plan · retirar la última marca o fila mantiene la regla por tramos', async () => {
  const row = { year: 2027, publicPensionCut: 0, otherSpendingCut: .05, routeSavings: true };
  const cuts = Object.fromEntries(DEPARTMENTS.map(d => [d.id, Math.min(.05, d.maxCut)]));
  for (const rest of [[], [{ year: 2031, otherSpendingCut: .07, publicPensionCut: 0 }]]) {
    replaceConfig({ ...DEFAULT_CONFIG, paymentAdjustments: [row, ...rest] });
    const start = getState();
    assert.equal(start.budgetPlan, undefined);
    const patch = { config: { paymentAdjustments: rest } };
    const imported = await read(patch, start);
    calendar({ remove: true }, 'paymentAdjustments');
    const current = getState();
    assert.deepEqual(current.budgetPlan, imported.budgetPlan);
    assert.equal(current.budgetPlan.perYear, true);
    assert.deepEqual(current.config, imported.config);
    assert.deepEqual(parseStoredState(JSON.stringify(current)).budgetPlan, current.budgetPlan);
    const added = departmentsPatch(current.config, null, cuts, true, current.budgetPlan);
    assert.ok(added.paymentAdjustments[0].otherSpendingCut > 0);
    assert.ok(added.paymentAdjustments.every(r => !r.routeSavings));
    const common = departmentsPatch({ ...current.config, paymentAdjustments: added.paymentAdjustments }, null, null, true, added.budgetPlan);
    assert.ok(common.paymentAdjustments.every(r => r.routeSavings));
  }
});
