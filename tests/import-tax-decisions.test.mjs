// Regenerate the XLSX in memory. Edit just the inputs a reader changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { buildModelsXlsxBytes, parseImportedModelFile, extractZipTextEntries, buildZipArchive } from '../src/shared/excel-models-io.js';
import { scenarioFile } from '../src/shared/export-files.js';
import { CALENDAR, SQUEEZE_DEFAULTS, squeezePatch } from '../src/domain/consola-measures.js';
import { squeezeAfterEdit, legacySqueeze, squeezeShownFor } from '../src/shared/squeeze-plan.js';

const row = { ...CALENDAR.fiscalRescues.blank, year: 2027, vatGeneralRate: .23 };
const later = { ...row, year: 2033, irpfExtraPoints: .02, irpfPensionShare: .1 };
const paused = {
  config: validateConfig({ ...DEFAULT_CONFIG, fiscalRescues: [row, later] }),
  squeezePlan: { pausedIrpfPensionShare: .4 },
  budgetPlan: { annual: true, base: DEFAULT_CONFIG.pensionBudgetShare, rate: 0, tax: 0, route: true },
  selectedYear: 2042, limits: DEFAULT_LIMITS
};
const foreign = { ...paused, squeezePlan: { pausedIrpfPensionShare: .75 } };
const read = (data, name, current = paused) => parseImportedModelFile(typeof data === 'string' ? new TextEncoder().encode(data) : data,
  name, current.config, current.limits, current.budgetPlan, current.squeezePlan);
const json = (file, current) => read(JSON.stringify(file), 'medidas.json', current);
const book = state => extractZipTextEntries(buildModelsXlsxBytes({ state }));
const params = 'xl/worksheets/sheet1.xml', measures = 'xl/worksheets/sheet2.xml';
const xlsx = (sheets, current = foreign) => read(buildZipArchive([...sheets].map(([name, data]) => ({ name, data }))), 'medidas.xlsx', current);
const edit = (sheets, sheet, from, to) => {
  const xml = sheets.get(sheet);
  assert.ok(xml.includes(from), 'se edita una celda real');
  return new Map(sheets).set(sheet, xml.replace(from, to));
};
const activate = sheets => edit(sheets, measures, '<c r="E3"><v>0</v>', '<c r="E3"><v>5</v>');
const destination = (sheets, pct) => edit(sheets, measures, '<c r="M3"/>', '<c r="M3"><v>' + pct + '</v></c>');

function checkTax(result, share) {
  assert.deepEqual(result.config.fiscalRescues, [{ ...row, irpfExtraPoints: .05, irpfPensionShare: share }, later]);
  assert.equal(result.squeezePlan, undefined);
  assert.deepEqual(result.budgetPlan, paused.budgetPlan);
  assert.equal(result.config.pensionBudgetShare, paused.config.pensionBudgetShare);
  assert.equal(result.notes.some(note => note.includes('40 %')), share === .4);
}

test('Excel recupera la pausa del libro al reactivar el IRPF, salvo destino explícito, incluido cero', async () => {
  const original = await book(paused);
  assert.ok(original.get(measures).includes('<c r="M3"/>'));
  const intact = await xlsx(original);
  assert.equal(intact.edits, 0);
  assert.deepEqual(intact.squeezePlan, paused.squeezePlan);
  assert.deepEqual(intact.config, paused.config);
  const updated = activate(original);
  for (const pct of [null, 0, 25]) {
    const readBack = await xlsx(pct == null ? updated : destination(updated, pct));
    checkTax(readBack, pct == null ? .4 : pct / 100);
    assert.equal(readBack.selectedYear, 2042);
    assert.equal(readBack.edits, 1);
  }
  const erased = await xlsx(destination(original, 0));
  assert.equal(erased.edits, 1);
  assert.equal(erased.squeezePlan, undefined);
  assert.deepEqual(erased.config, paused.config);
});

test('la plantilla anterior reconoce el cero de origen y un libro ajeno no hereda la pausa de la pestaña', async () => {
  const old = edit(destination(await book(paused), 0), params, '&quot;blankPausedIrpf&quot;:true,', '');
  const intact = await xlsx(old);
  assert.equal(intact.edits, 0);
  assert.deepEqual(intact.squeezePlan, paused.squeezePlan);
  checkTax(await xlsx(activate(old)), .4);
  const noPause = await book({ ...paused, squeezePlan: undefined });
  checkTax(await xlsx(activate(noPause)), 0);
  const fresh = await book({ ...paused, config: validateConfig({ ...paused.config, fiscalRescues: [later] }) });
  const result = await xlsx(activate(fresh));
  assert.equal(result.config.fiscalRescues[0].irpfPensionShare, .4);
  assert.deepEqual(result.config.fiscalRescues[1], later);
});

test('el JSON parcial distingue la omisión, el cero y la retirada explícita del plan, con y sin sello', async () => {
  const { irpfPensionShare, ...rest } = row;
  for (const stamp of [false, true]) {
    for (const share of [undefined, 0, .25]) {
      const first = { ...rest, irpfExtraPoints: .05, ...(share == null ? {} : { irpfPensionShare: share }) };
      const config = { fiscalRescues: [first, later] };
      checkTax(await json(stamp ? { ...scenarioFile({ ...paused, squeezePlan: undefined }), config } : config), share ?? .4);
    }
  }
  const removed = await json({ config: { fiscalRescues: [{ ...rest, irpfExtraPoints: .05 }, later] }, squeezePlan: null });
  assert.equal(removed.config.fiscalRescues[0].irpfPensionShare, 0);
  assert.equal(removed.squeezePlan, undefined);
  const other = await json({ config: { fiscalRescues: [rest, { ...later, irpfExtraPoints: .04 }] } });
  assert.deepEqual(other.squeezePlan, paused.squeezePlan);
  assert.equal(other.config.fiscalRescues[1].irpfPensionShare, .1);
  const copy = { ...paused, squeezePlan: undefined, budgetPlan: undefined,
    config: validateConfig({ ...paused.config, fiscalRescues: [{ ...rest, irpfExtraPoints: .05 }, later] }) };
  assert.deepEqual((await json(scenarioFile(copy))).config, copy.config);
});

test('poner a cero el recargo efectivo en Excel o CSV no lo convierte en un desglose anterior', async () => {
  const plan = { ...SQUEEZE_DEFAULTS, corporateSurcharge: .005 };
  const effective = validateConfig({ ...DEFAULT_CONFIG, ...squeezePatch(DEFAULT_CONFIG, plan) });
  const active = { config: effective, squeezePlan: plan, limits: DEFAULT_LIMITS, selectedYear: 2045 };
  assert.equal(active.config.otherTaxSurcharge, .0023);
  const current = await book(active);
  const zero = edit(current, params, '<c r="C32" s="3"><v>0.0023</v>', '<c r="C32" s="3"><v>0</v>');
  for (const result of [await xlsx(zero), await read('otherTaxSurcharge;0', 'impuestos.csv', active)]) {
    assert.equal(result.config.otherTaxSurcharge, 0);
    assert.deepEqual(result.squeezePlan, { irpfThreshold: 150000 });
    const controls = squeezeShownFor(result.config, result.squeezePlan);
    assert.equal(squeezePatch(result.config, { ...controls, irpfExtraPoints: .05 }).otherTaxSurcharge, 0);
  }
  const legacy = { ...active, config: DEFAULT_CONFIG };
  for (const result of [await xlsx(await book(legacy)), await read('retirementAge;67', 'edad.csv', legacy)]) {
    assert.equal(result.config.otherTaxSurcharge, 0);
    assert.deepEqual(result.squeezePlan, plan);
    assert.equal(legacySqueeze(result.config, result.squeezePlan), true);
  }
});

test('el IRPF sin fila recupera el umbral del libro en E3 salvo F3 explícita y mantiene las otras fechas', async () => {
  const state = { ...paused, config: validateConfig({ ...DEFAULT_CONFIG, fiscalRescues: [later] }),
    squeezePlan: { ...SQUEEZE_DEFAULTS, irpfThreshold: 150000, pausedIrpfPensionShare: .4 } };
  const sheets = await book(state);
  const old = edit(edit(sheets, measures, '<c r="F3"/>', '<c r="F3"><v>0</v></c>'), params, '&quot;blankIrpfThreshold&quot;:true,', '');
  for (const files of [sheets, old]) {
    const intact = await xlsx(files);
    assert.deepEqual(intact.squeezePlan, state.squeezePlan);
    assert.equal(intact.edits, 0);
    const changed = edit(files, measures, '<c r="E3"><v>0</v>', '<c r="E3"><v>3.55</v>');
    const result = await xlsx(changed);
    const [tax, other] = result.config.fiscalRescues;
    assert.deepEqual(tax, { ...CALENDAR.fiscalRescues.blank, year: 2027, irpfThreshold: 150000, irpfExtraPoints: .0355, irpfPensionShare: .4 });
    assert.deepEqual(other, later);
    assert.match(result.notes.join(' '), /150\.000/);
    assert.doesNotMatch(result.notes.join(' '), /30\.000/);
  }
  for (const threshold of [0, 60000]) {
    const changed = edit(activate(sheets), measures, '<c r="F3"/>', '<c r="F3"><v>' + threshold + '</v></c>');
    const result = await xlsx(destination(changed, 25));
    assert.equal(result.config.fiscalRescues[0].irpfThreshold, threshold);
    assert.equal(result.config.fiscalRescues[0].irpfPensionShare, .25);
    assert.deepEqual(result.config.fiscalRescues[1], later);
  }
  const differentYear = await xlsx(edit(sheets, measures, '<c r="E4"><v>0</v>', '<c r="E4"><v>5</v>'));
  assert.equal(differentYear.config.fiscalRescues[0].year, 2028);
  assert.equal(differentYear.config.fiscalRescues[0].irpfThreshold, CALENDAR.fiscalRescues.blank.irpfThreshold);
  assert.deepEqual(differentYear.squeezePlan, state.squeezePlan);
});

test('F3 edita la pausa sola o con M3, incluso a cero y sin el desglose de Ricos', async () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, fiscalRescues: [later] });
  for (const controls of [SQUEEZE_DEFAULTS, {}]) {
    const state = { ...paused, config, squeezePlan: { ...controls, irpfThreshold: 60000, pausedIrpfPensionShare: .4 } };
    const source = await book(state);
    for (const [irpfThreshold, share] of [[72500.25, null], [0, null], [72500.25, 35], [0, 0]]) {
      const typed = edit(source, measures, '<c r="F3"/>', '<c r="F3"><v>' + irpfThreshold + '</v></c>');
      const result = await xlsx(share == null ? typed : destination(typed, share));
      assert.equal(result.edits, 1);
      assert.deepEqual(result.config, config);
      const effectiveShare = (share ?? 40) / 100;
      assert.deepEqual(result.squeezePlan, { ...controls, irpfThreshold, ...(effectiveShare ? { pausedIrpfPensionShare: effectiveShare } : {}) });
      const again = await xlsx(activate(await book(result)));
      assert.equal(again.config.fiscalRescues[0].irpfThreshold, irpfThreshold);
      assert.equal(again.config.fiscalRescues[0].irpfPensionShare, effectiveShare);
    }
    const invalid = await xlsx(edit(source, measures, '<c r="F3"/>', '<c r="F3"><v>-1</v></c>'));
    assert.equal(invalid.edits, 0);
    assert.deepEqual(invalid.squeezePlan, state.squeezePlan);
    assert.match(invalid.notes.join(' '), /umbral.*inválido/);
  }
});

test('M3 cambia o cancela una pausa sin generar una fila de impuestos y sigue vigente al volver a importar', async () => {
  const state = { ...paused, config: validateConfig({ ...DEFAULT_CONFIG, fiscalRescues: [later] }) };
  for (const controls of [{}, SQUEEZE_DEFAULTS]) {
    const original = await book({ ...state, squeezePlan: { ...controls, ...state.squeezePlan } });
    for (const pct of [null, 0, 25]) {
      const expected = pct == null ? .4 : pct / 100;
      const result = await xlsx(pct == null ? original : destination(original, pct));
      assert.deepEqual(result.config, state.config);
      assert.deepEqual(result.budgetPlan, state.budgetPlan);
      assert.equal(result.edits, pct == null ? 0 : 1);
      assert.deepEqual(result.squeezePlan, expected ? { ...controls, pausedIrpfPensionShare: expected }
        : controls.mode ? controls : undefined);
      const again = await xlsx(activate(await book(result)));
      assert.equal(again.config.fiscalRescues[0].irpfPensionShare, expected);
      assert.deepEqual(again.config.fiscalRescues[1], later);
    }
    const otherYear = await xlsx(edit(original, measures, '<c r="M9"><v>10</v>', '<c r="M9"><v>20</v>'));
    assert.equal(otherYear.squeezePlan.pausedIrpfPensionShare, .4);
    assert.deepEqual(otherYear.config.fiscalRescues, [{ ...later, irpfPensionShare: .2 }]);
  }
});

test('cambiar el IVA no pierde los 150.000 € en pausa sin destino antes de reactivar E3', async () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, vatSurcharge: .05, spendingAdaptation: .5, closingClause: 'off-strict' });
  const squeezePlan = squeezeAfterEdit(config, SQUEEZE_DEFAULTS, DEFAULT_CONFIG);
  assert.deepEqual(squeezePlan, { irpfThreshold: 150000 });
  const result = await xlsx(activate(await book({ ...paused, budgetPlan: null, config, squeezePlan })));
  assert.equal(result.config.fiscalRescues[0].irpfThreshold, 150000);
  assert.equal(result.config.spendingAdaptation, .5);
  assert.equal(result.config.closingClause, 'off-strict');
});
