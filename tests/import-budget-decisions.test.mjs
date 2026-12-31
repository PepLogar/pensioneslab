// Partial JSON must mean the same thing with or without the scenario stamp.
// Keep all scenarios and their import previews in memory.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { CALENDAR, SQUEEZE_DEFAULTS } from '../src/domain/consola-measures.js';
import { budgetAfterEdit } from '../src/shared/budget-plan.js';
import { parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { scenarioFile } from '../src/shared/export-files.js';
import { importModel } from '../src/shared/import-review.js';

const opened = { config: validateConfig(DEFAULT_CONFIG), limits: DEFAULT_LIMITS, selectedYear: 2042 };
const common = { base: opened.config.pensionBudgetShare, tax: 0, rate: 0, annual: true, route: true };
const byYear = { ...common, route: false, perYear: true };
const paused = { ...SQUEEZE_DEFAULTS, irpfThreshold: 150000, pausedIrpfPensionShare: .4 };
const bytes = file => new TextEncoder().encode(JSON.stringify(file));
const patch = (stamp, values, fields = {}) => ({ ...(stamp ? scenarioFile(opened) : {}), config: values, ...fields });
const read = (file, before = opened) => parseImportedModelFile(bytes(file), 'tramos.json',
  before.config, before.limits, before.budgetPlan, before.squeezePlan);
const cut = (year, otherSpendingCut, route = false) => ({
  year, publicPensionCut: 0, otherSpendingCut, ...(route ? { routeSavings: true } : {})
});
const addLater = state => budgetAfterEdit(state.config, validateConfig({ ...state.config,
  paymentAdjustments: [...state.config.paymentAdjustments, cut(2040, .07)] }), state.budgetPlan);

test('el último tramo marcado del JSON no activa el ahorro de recortes futuros', async () => {
  for (const stamp of [false, true]) {
    const rows = [cut(2027, .05, true), cut(2030, .06)];
    const initial = await read(patch(stamp, { paymentAdjustments: rows }));
    assert.deepEqual(initial.budgetPlan, byYear);
    for (const plan of [initial.budgetPlan, undefined]) {
      const current = { ...opened, config: initial.config, budgetPlan: plan, squeezePlan: paused };
      for (const only of [cut(2027, .06, true), cut(2030, .06)]) {
        const updated = await read(patch(stamp, { paymentAdjustments: [only] }), current);
        assert.deepEqual(updated.budgetPlan, byYear);
        assert.deepEqual(updated.squeezePlan, paused);
        assert.deepEqual(updated.config.paymentAdjustments, [only]);
        assert.deepEqual(addLater(updated).config.paymentAdjustments, [only, cut(2040, .07)]);
        const restored = await read(scenarioFile({ ...opened, config: updated.config, budgetPlan: updated.budgetPlan }), opened);
        assert.deepEqual(restored.budgetPlan, byYear);
      }
      const explicit = await read(patch(stamp, { paymentAdjustments: [cut(2027, .06, true)] }, { budgetPlan: common }), current);
      assert.deepEqual(explicit.budgetPlan, common);
      assert.deepEqual(addLater(explicit).config.paymentAdjustments.at(-1), cut(2040, .07, true));
    }
  }
});

test('plan omitido, plan explícito y retirada con null se revisan igual con y sin sello', async () => {
  const active = { ...opened, budgetPlan: common, squeezePlan: paused };
  for (const stamp of [false, true]) {
    for (const next of [undefined, null, { ...common, route: false }, byYear]) {
      const file = patch(stamp, { retirementAge: 67 }, next === undefined ? {} : { budgetPlan: next });
      const expected = next === undefined ? common : next ?? undefined;
      const writes = [];
      let accept = false;
      const actions = { sameConfig: isDeepStrictEqual, readCurrentState: () => active,
        confirmImport: proposal => {
          assert.deepEqual(writes, []);
          assert.equal(proposal.changes.some(([name]) => name === 'Pasar lo recortado a pensiones'), next !== undefined);
          return accept;
        }, replaceWhole: (config, options) => writes.push({ config, ...options }) };
      assert.match(await importModel(bytes(file), 'parcial.json', actions), /cancelada/);
      assert.deepEqual(writes, []);
      accept = true;
      await importModel(bytes(file), 'parcial.json', actions);
      assert.equal(writes.length, 1);
      assert.equal(writes[0].config.retirementAge, 67);
      assert.deepEqual(writes[0].budgetPlan, expected);
      assert.deepEqual(writes[0].squeezePlan, paused);
      assert.equal(Boolean(addLater(writes[0]).config.paymentAdjustments[0].routeSavings), next === undefined);
    }
    const invalid = patch(stamp, { retirementAge: 67 }, { budgetPlan: { ...common, base: .99 } });
    await assert.rejects(importModel(bytes(invalid), 'incompatible.json', {
      sameConfig: isDeepStrictEqual, readCurrentState: () => active,
      confirmImport: () => assert.fail('plan incompatible'), replaceWhole: () => assert.fail('sin escritura')
    }), /Partidas/);
    const conflict = patch(stamp, { paymentAdjustments: [cut(2027, .05, true)] }, { budgetPlan: { ...common, route: false } });
    await assert.rejects(read(conflict, active), /Partidas/);
  }
  const restored = await read(scenarioFile(opened), active);
  assert.equal(restored.complete, true);
  assert.equal(restored.budgetPlan, undefined);
  assert.equal(restored.squeezePlan, undefined);
});

test('cada fila fiscal exige un umbral en JSON y un destino omitido recupera la pausa de 2027', async () => {
  const active = { ...opened, budgetPlan: common, squeezePlan: paused };
  const { irpfThreshold, irpfPensionShare, ...rest } = CALENDAR.fiscalRescues.blank;
  const row = { ...rest, year: 2027, irpfExtraPoints: .0355 };
  for (const stamp of [false, true]) {
    await assert.rejects(read(patch(stamp, { fiscalRescues: [row] }), active), /fiscal rescue/);
    for (const [threshold, share] of [[150000, undefined], [60000, 0], [0, .25]]) {
      const tax = { ...row, irpfThreshold: threshold, ...(share === undefined ? {} : { irpfPensionShare: share }) };
      const update = await read(patch(stamp, { fiscalRescues: [tax] }), active);
      assert.deepEqual(update.config.fiscalRescues, [{ ...tax, irpfPensionShare: share ?? .4 }]);
      assert.deepEqual(update.budgetPlan, common);
      assert.equal(update.squeezePlan?.pausedIrpfPensionShare, undefined);
    }
  }
});
