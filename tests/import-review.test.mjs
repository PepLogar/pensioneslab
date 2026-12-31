// Import review uses the actual readers and generated files. The two UI actions
// stand in for the modal and the console's single undoable replacement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_CONFIG, validateConfig, CALIBRATION_ID } from '../src/shared/default-config.js';
import { buildModelsXlsxBytes, extractZipTextEntries, buildZipArchive, parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { scenarioFile } from '../src/shared/export-files.js';
import { editableAutomationSchedule } from '../src/automation-schedule.js';
import { importModel, importLimits } from '../src/shared/import-review.js';
import { settingsPatch } from '../src/shared/settings-panel.js';
import { FLAGSHIP_PROGRESSIVE, FLAGSHIP_RETRO_1985 } from '../src/shared/scenario-labels.js';

const opened = { config: validateConfig(DEFAULT_CONFIG), selectedYear: 2050,
  limits: { maxDebtGDP: 175, maxPensionGapGDP: 5, minReplacementRate: 42 } };
const saved = { config: validateConfig({ ...DEFAULT_CONFIG, retirementAge: 67 }), selectedYear: 2035,
  limits: { maxDebtGDP: 172, maxPensionGapGDP: 7, minReplacementRate: 45 } };
const bytes = text => new TextEncoder().encode(text);
const workbook = buildModelsXlsxBytes({ state: saved });
async function editSheet(index, edit, source = workbook) {
  const sheets = await extractZipTextEntries(source);
  const key = `xl/worksheets/sheet${index}.xml`;
  const changed = edit(sheets.get(key));
  assert.ok(changed !== sheets.get(key), 'test edit matches the generated workbook');
  sheets.set(key, changed);
  return buildZipArchive([...sheets].map(([name, data]) => ({ name, data })));
}
function consoleActions(confirmImport) {
  const changes = [];
  return { changes, readCurrentState: () => opened, sameConfig: isDeepStrictEqual,
    confirmImport: confirmImport ?? (() => assert.fail('unexpected confirmation')),
    replaceWhole: (config, options) => changes.push({ config, ...options }) };
}

test('CSV review shows the actual clamp and both rejected values before any write, even on cancellation', async () => {
  const file = bytes('retirementAge;101\nsystem;invalido\nselectedYear;9999');
  const parsed = await parseImportedModelFile(file, 'ajustes.csv', opened.config);
  assert.equal(parsed.importedKeysCount, 3);
  assert.equal(parsed.notes.length, 3);
  const actions = consoleActions(review => {
    assert.deepEqual(actions.changes, []);
    assert.deepEqual(review.notes, parsed.notes);
    assert.equal(review.notice, parsed.notice);
    assert.match(review.notes.join(' '), /101 queda en 100.*invalido.*9999/);
    assert.match(review.retained, /tus límites y el año/);
    return false;
  });
  assert.match(await importModel(file, 'ajustes.csv', actions), /cancelada/);
  assert.deepEqual(actions.changes, []);
  actions.confirmImport = () => true;
  const result = await importModel(file, 'ajustes.csv', actions);
  assert.doesNotMatch(result, /3 ajustes/);
  assert.deepEqual(actions.changes, [{ config: { ...opened.config, retirementAge: 100 }, limits: null, selectedYear: null }]);
});

test('partial CSV and loose JSON require confirmation, even with no invalid values', async () => {
  for (const [name, text] of [['c.csv', 'retirementAge;67'], ['c.json', '{"retirementAge":67}']]) {
    const actions = consoleActions(review => {
      assert.match(review.notice, /escenario abierto/);
      assert.deepEqual(review.notes, []);
      return false;
    });
    assert.match(await importModel(bytes(text), name, actions), /cancelada/);
    assert.deepEqual(actions.changes, []);
  }
});

test('discarded values alone do not add a fictitious change to undo history', async () => {
  const actions = consoleActions(() => true);
  assert.match(await importModel(bytes('system;invalido'), 'c.csv', actions), /Sin cambios/);
  assert.deepEqual(actions.changes, []);
});

test('a change in another tab during review cannot be overwritten by the old proposal', async () => {
  let current = opened;
  const actions = consoleActions(() => {
    current = saved;
    return true;
  });
  actions.readCurrentState = () => current;
  assert.match(await importModel(bytes('retirementAge;68'), 'c.csv', actions), /ha cambiado/);
  assert.deepEqual(actions.changes, []);
});

test('complete XLSX and JSON without warnings open directly with their year and limits', async () => {
  for (const [name, data] of [['c.xlsx', workbook], ['c.json', bytes(JSON.stringify(scenarioFile(saved)))]]) {
    const actions = consoleActions();
    assert.match(await importModel(data, name, actions), /Deshacer/);
    assert.deepEqual(actions.changes, [saved]);
  }
});

test('a versioned JSON with an empty configuration cannot replace the open scenario', async () => {
  const file = bytes(JSON.stringify({ ...scenarioFile(saved), config: {} }));
  const actions = consoleActions();
  await assert.rejects(importModel(file, 'vacío.json', actions), /no trae la configuración/);
  assert.deepEqual(actions.changes, []);
});

test('Excel and JSON preserve the chosen opening independently of the two sliders', async () => {
  for (const patch of [
    { ...FLAGSHIP_PROGRESSIVE, transitionMode: 'two-stage-relay', transitionYears: 41, transitionCutoffAge: 41 },
    { ...FLAGSHIP_RETRO_1985, transitionYears: 39, transitionCutoffAge: 45 }
  ]) {
    const state = { ...saved, config: validateConfig({ ...saved.config, ...patch }) };
    for (const [file, name] of [[buildModelsXlsxBytes({ state }), 'c.xlsx'], [bytes(JSON.stringify(scenarioFile(state))), 'c.json']]) {
      const actions = consoleActions();
      await importModel(file, name, actions);
      assert.deepEqual(actions.changes, [state]);
    }
  }
});

test('a complete workbook with a capped annual measure still requires review', async () => {
  const file = await editSheet(2, xml => xml.replace(/(<c r="A(\d+)"><v>2030<\/v><\/c><c r="B\2"><v>)0</, (_, prefix) => prefix + '109<'));
  const actions = consoleActions(review => {
    assert.match(review.notes.join(' '), /2030.*109 % queda en 100 %/);
    return false;
  });
  assert.match(await importModel(file, 'c.xlsx', actions), /cancelada/);
  assert.deepEqual(actions.changes, []);
});

test('un JSON con versión y una sola clave requiere revisión y conserva el resto del progresivo', async () => {
  const active = { ...opened, config: validateConfig({ ...opened.config, ...FLAGSHIP_PROGRESSIVE, retirementAge: 69,
    paymentAdjustments: [{ year: 2030, publicPensionCut: .1, otherSpendingCut: 0 },
      { year: 2032, publicPensionCut: 0, otherSpendingCut: 0 }] }) };
  const partial = { ...scenarioFile(saved), config: { retirementAge: 68 }, limits: undefined, selectedYear: undefined };
  const file = bytes(JSON.stringify(partial));
  const actions = consoleActions(review => {
    assert.equal(review.complete, false);
    assert.match(review.notice, /incompleto/);
    assert.deepEqual(review.changes.map(row => row.slice(1)), [['69 años', '68 años']]);
    return false;
  });
  actions.readCurrentState = () => active;
  assert.match(await importModel(file, 'ajuste.json', actions), /cancelada/);
  assert.deepEqual(actions.changes, []);
  actions.confirmImport = () => true;
  await importModel(file, 'ajuste.json', actions);
  assert.deepEqual(actions.changes, [{ config: { ...active.config, retirementAge: 68 }, selectedYear: null, limits: null }]);
});

test('la falta de una clave o de parte de los límites no borra los valores del lector', async () => {
  const current = validateConfig({ ...opened.config,
    paymentAdjustments: [{ year: 2030, publicPensionCut: .1, otherSpendingCut: 0 }] });
  const config = { ...saved.config };
  delete config.paymentAdjustments;
  const copy = { ...scenarioFile(saved), config, limits: { maxDebtGDP: 191 }, selectedYear: 2071 };
  const parsed = await parseImportedModelFile(bytes(JSON.stringify(copy)), 'parcial.json', current, opened.limits);
  assert.equal(parsed.complete, false);
  assert.deepEqual(parsed.config.paymentAdjustments, current.paymentAdjustments);
  assert.equal(parsed.selectedYear, null);
  assert.deepEqual(parsed.limits, { ...opened.limits, maxDebtGDP: 191 });
  assert.equal(parsed.notes.length, 2);
});

test('las copias de estado 48 y 49 completas conservan la apertura histórica de 41/41', async () => {
  for (const version of [48, 49]) {
    const config = { ...saved.config, ...FLAGSHIP_PROGRESSIVE, transitionMode: 'two-stage-relay', transitionYears: 41, transitionCutoffAge: 41 };
    delete config.retro1985;
    if (version === 48) delete config.automationSchedule;
    const parsed = await parseImportedModelFile(bytes(JSON.stringify({ ...scenarioFile(saved), version, config })), 'anterior.json');
    assert.equal(parsed.complete, true);
    assert.equal(parsed.config.retro1985, 1);
  }
});

test('una medida de Excel dentro de rango se presenta antes de reemplazar el escenario', async () => {
  const file = await editSheet(2, xml => xml.replace(/(<c r="A(\d+)"><v>2030<\/v><\/c><c r="B\2"><v>)0</, (_, prefix) => prefix + '10<'));
  const actions = consoleActions(review => {
    assert.equal(review.complete, true);
    assert.ok(review.changes.some(([name, , value]) => name.includes('2030') && value === '10 %'));
    return false;
  });
  assert.match(await importModel(file, 'c.xlsx', actions), /cancelada/);
  assert.deepEqual(actions.changes, []);
});

test('an absent full copy can be reviewed, an incompatible or damaged copy is never merged', async () => {
  const old = await editSheet(1, xml => xml.replace('escenario_completo', 'sin_copia'));
  const review = consoleActions(() => false);
  assert.match(await importModel(old, 'viejo.xlsx', review), /cancelada/);
  assert.deepEqual(review.changes, []);
  for (const edit of [
    xml => xml.replaceAll(CALIBRATION_ID, 'base-ajena'),
    xml => xml.replace('{&quot;format&quot;', 'roto'),
    xml => xml.replace(/&quot;config&quot;:\{[^<]*\}\}/, '&quot;config&quot;:{}}')
  ]) {
    const file = await editSheet(1, edit);
    const actions = consoleActions();
    await assert.rejects(importModel(file, 'c.xlsx', actions), /copia completa.*calibración.*dañada/);
    assert.deepEqual(actions.changes, []);
  }
});

test('la revisión distingue el porcentaje del salario efectivo de los dos límites sobre PIB', async () => {
  const limits = { maxDebtGDP: 150.4, maxPensionGapGDP: 4.5, minReplacementRate: 39.97 };
  const values = ['150,4 % del PIB', '4,5 % del PIB', '39,97 % del salario efectivo por persona'];
  const labels = importLimits(limits);
  assert.ok(labels.every((label, i) => label.endsWith(values[i])));
  assert.match(labels[2], /^Pensión mínima de jubilación/);
  assert.ok(importLimits({ ...limits, minReplacementRate: 0 })[2].includes(' 0 %'));
  const partial = { ...scenarioFile(opened), config: { retirementAge: 65 }, limits };
  const actions = consoleActions(review => {
    assert.deepEqual(review.changes.map(([, , after]) => after), values);
    return false;
  });
  await importModel(bytes(JSON.stringify(partial)), 'limites.json', actions);
  assert.deepEqual(actions.changes, []);
});

test('la agenda muestra años y valores de cada cambio y conserva los datos de compatibilidad al importar parches', async () => {
  const agenda = { ...editableAutomationSchedule(opened.config), mode: 'milestones', interpolation: 'step',
    points: [{ year: 2032, ai: .07, robots: .03, admin: .2 }, { year: 2045, ai: .08, robots: .1, admin: .3 }] };
  const current = { ...opened, config: validateConfig({ ...opened.config, automationSchedule: agenda }) };
  const plan = structuredClone(agenda);
  plan.points[0].ai = .5;
  plan.points[1].year = 2050;
  plan.interpolation = 'smooth';
  plan.continuous.robots = { start: 2035, step: .02, acceleration: .1, cap: .4 };
  const patch = config => bytes(JSON.stringify({ ...scenarioFile(current), config }));
  const actions = consoleActions(review => {
    const rows = review.changes;
    assert.doesNotMatch(JSON.stringify(rows), /paradigmDividendScale|cambios internos/);
    const values = pattern => rows.find(([name]) => pattern.test(name))?.slice(1);
    assert.deepEqual(values(/2032 · IA/), ['7 %', '50 %']);
    assert.deepEqual(values(/2045 · Robots/), ['10 %', 'Sin hito']);
    assert.deepEqual(values(/2050 · Administración/), ['Sin hito', '30 %']);
    assert.deepEqual(values(/Entre hitos/), ['Escalón', 'Curva suave']);
    assert.equal(values(/inactivo.*Robots · Año de inicio/)[1], '2035');
    assert.equal(values(/Robots · Primer incremento/)[1], '2 puntos');
    assert.equal(values(/Robots · Aceleración anual/)[1], '10 %');
    assert.equal(values(/Robots · Techo/)[1], '40 %');
    return true;
  });
  actions.readCurrentState = () => current;
  await importModel(patch({ automationSchedule: plan, paradigmDividendScale: 1.5 }), 'agenda.json', actions);
  assert.deepEqual(actions.changes[0].config, { ...current.config, automationSchedule: plan });
  actions.confirmImport = review => { assert.deepEqual(review.changes, []); return true; };
  const message = await importModel(patch({ paradigmDividendScale: 1.5 }), 'anterior.json', actions);
  assert.match(message, /Sin cambios/);
  assert.equal(actions.changes.length, 1);
  const backup = { ...current, config: { ...current.config, paradigmDividendScale: 1.5 } };
  await importModel(bytes(JSON.stringify(scenarioFile(backup))), 'completo.json', actions);
  assert.deepEqual(actions.changes[1], backup);
});

test('los valores asumidos al añadir una quita en Excel se revisan antes de escribir', async () => {
  const file = await editSheet(2, xml => xml.replace('<c r="G6"><v>0</v>', '<c r="G6"><v>20</v>'));
  const actions = consoleActions(review => {
    assert.match(review.notes.join(' '), /Calendario.*10 años.*2 %/);
    const values = Object.fromEntries(review.changes.map(([name, , value]) => [name, value]));
    assert.equal(values['Acuerdos de deuda · 2030 · Plazo'], '10 años');
    assert.equal(values['Acuerdos de deuda · 2030 · Interés'], '2 %');
    return false;
  });
  assert.match(await importModel(file, 'quita.xlsx', actions), /cancelada/);
  assert.deepEqual(actions.changes, []);
});

test('un escenario JSON sin año o límites pide revisión incluso con todos los ajustes', async () => {
  for (const absent of [null, undefined]) {
    for (const patch of [{ limits: absent }, { selectedYear: absent }, { limits: absent, selectedYear: absent }]) {
      const copy = { ...scenarioFile(saved), ...patch };
      const file = bytes(JSON.stringify(copy));
      const actions = consoleActions(review => {
        if (copy.selectedYear == null) assert.match(review.notes.join(' '), /Falta el año/);
        if (copy.limits == null) assert.match(review.notes.join(' '), /Faltan los límites/);
        return false;
      });
      assert.match(await importModel(file, 'parcial.json', actions), /cancelada/);
      assert.deepEqual(actions.changes, []);
      actions.confirmImport = () => true;
      await importModel(file, 'parcial.json', actions);
      assert.deepEqual(actions.changes, [{ config: saved.config, selectedYear: copy.selectedYear ?? null, limits: copy.limits ?? null }]);
    }
  }
});

test('una copia individual con formato extraño o versiones incompatibles no sustituye al escenario abierto', async () => {
  for (const patch of [{ kind: 'otra-aplicacion' }, { stateVersion: 99 }, { stateVersion: null },
    { version: undefined, calibration: undefined }, { version: undefined, stateVersion: 99 }]) {
    const actions = consoleActions();
    const file = bytes(JSON.stringify({ ...scenarioFile(saved), ...patch }));
    await assert.rejects(importModel(file, 'contradictorio.json', actions), /Formato|Versiones|versión|otra base/);
    assert.deepEqual(actions.changes, []);
  }
  const old = { ...scenarioFile(saved), kind: undefined };
  const actions = consoleActions();
  await importModel(bytes(JSON.stringify(old)), 'anterior.json', actions);
  assert.deepEqual(actions.changes, [saved]);
});

test('un recargo parcial tiene el mismo efecto desde Consola, CSV, JSON o Excel, sin plan y con un plan desmarcado', async () => {
  const base = opened.config.pensionBudgetShare;
  const manualOff = { base, tax: 0, rate: 0, annual: true, route: false };
  const expected = settingsPatch('vatSurcharge', 5, opened.config);
  assert.equal(expected.pensionBudgetShare, .120092);
  for (const active of [opened, { ...opened, budgetPlan: manualOff }]) {
    const edited = await editSheet(1, xml => xml.replace(/(<c r="C31"[^>]*><v>)0</, (_, start) => start + '0.05<'),
      buildModelsXlsxBytes({ state: active }));
    for (const [name, data] of [
      ['iva.csv', bytes('vatSurcharge;0,05')], ['iva.json', bytes('{"vatSurcharge":0.05}')],
      ['parcial.json', bytes(JSON.stringify({ ...scenarioFile(active), config: { vatSurcharge: .05 } }))],
      ['iva.xlsx', edited]
    ]) {
      const actions = consoleActions(review => {
        assert.ok(review.changes.some(([, , after]) => after === '12,0092 %'), name);
        return true;
      });
      actions.readCurrentState = () => active;
      await importModel(data, name, actions);
      assert.deepEqual(actions.changes[0].config, expected);
      assert.deepEqual(actions.changes[0].budgetPlan, active.budgetPlan);
    }
  }
});

test('la importación conserva la referencia al volver del tope y respeta el porcentaje manual aunque no cambie de cifra', async () => {
  const base = .998172342;
  const config = validateConfig({ ...opened.config, pensionBudgetShare: base });
  for (const plan of [null, { base, tax: 0, rate: 0, annual: true, route: false }]) {
    const up = await parseImportedModelFile(bytes('vatSurcharge;0,05'), 'iva.csv', config, opened.limits, plan);
    assert.equal(up.config.pensionBudgetShare, 1);
    const down = await parseImportedModelFile(bytes('{"vatSurcharge":0}'), 'iva.json', up.config, opened.limits, up.budgetPlan);
    assert.deepEqual(down.config, config);
    for (const [name, data] of [
      ['ambos.csv', bytes('pensionBudgetShare;' + base + '\nvatSurcharge;0.05')],
      ['ambos.json', bytes(JSON.stringify({ vatSurcharge: .05, pensionBudgetShare: base }))]
    ]) {
      const manual = await parseImportedModelFile(data, name, config, opened.limits, plan);
      assert.equal(manual.config.pensionBudgetShare, base);
      assert.equal(manual.budgetPlan.route, false);
      assert.equal(manual.budgetPlan.tax, .05 * .11);
    }
  }
});

test('un JSON parcial puede activar el traspaso anual y avisa si un porcentaje manual lo desactiva', async () => {
  const base = opened.config.pensionBudgetShare;
  const current = { ...opened, budgetPlan: { base, tax: 0, route: false, annual: true, rate: 0 } };
  const cut = { year: 2027, publicPensionCut: 0, otherSpendingCut: .1, routeSavings: true };
  for (const manual of [false, true]) {
    const patch = { paymentAdjustments: [cut], vatSurcharge: .05, ...(manual ? { pensionBudgetShare: .15 } : {}) };
    const file = bytes(JSON.stringify(patch));
    const actions = consoleActions(review => {
      if (manual) assert.match(review.notes.join(' '), /porcentaje manual.*desactivará/);
      else assert.ok(review.changes.some(([name,, after]) => name.includes('Transferir el ahorro') && after === 'Sí'));
      return false;
    });
    actions.readCurrentState = () => current;
    assert.match(await importModel(file, 'ajustes.json', actions), /cancelada/);
    assert.deepEqual(actions.changes, []);
    actions.confirmImport = () => true;
    await importModel(file, 'ajustes.json', actions);
    const applied = actions.changes[0];
    assert.equal(applied.budgetPlan.route, !manual);
    assert.equal(Boolean(applied.config.paymentAdjustments[0].routeSavings), !manual);
    assert.equal(applied.config.pensionBudgetShare, manual ? .15 : .120092);
    const copy = bytes(JSON.stringify(scenarioFile({ ...opened, ...applied })));
    const back = await parseImportedModelFile(copy, 'copia.json');
    assert.deepEqual(back.config, applied.config);
    assert.deepEqual(back.budgetPlan, applied.budgetPlan);
  }
});

test('una copia íntegra conserva el porcentaje guardado aunque el escenario abierto tenga otro plan', async () => {
  const copy = { ...opened, config: validateConfig({ ...opened.config, vatSurcharge: .05, pensionBudgetShare: .179876543 }) };
  const active = { ...opened, budgetPlan: { base: opened.config.pensionBudgetShare, tax: 0, rate: 0, annual: true, route: true } };
  for (const [name, data] of [
    ['copia.json', bytes(JSON.stringify(scenarioFile(copy)))],
    ['copia.xlsx', buildModelsXlsxBytes({ state: copy })]
  ]) {
    const actions = consoleActions();
    actions.readCurrentState = () => active;
    await importModel(data, name, actions);
    assert.deepEqual(actions.changes, [copy]);
  }
});

test('Excel conserva el ahorro anual al editar la hoja y distingue la asignación fija anterior', async () => {
  const base = opened.config.pensionBudgetShare;
  const cut = { year: 2027, publicPensionCut: 0, otherSpendingCut: .1 };
  const old = { ...opened, config: validateConfig({ ...opened.config, paymentAdjustments: [cut],
    pensionBudgetShare: Number((base + .05).toFixed(6)) }), budgetPlan: { base, tax: 0, route: true, rate: .5 } };
  const annual = { ...opened, config: validateConfig({ ...opened.config,
    paymentAdjustments: [{ ...cut, routeSavings: true }] }), budgetPlan: { base, tax: 0, route: true, annual: true, rate: 0 } };
  const book = buildModelsXlsxBytes({ state: annual });
  const sheets = await extractZipTextEntries(book);
  const key = 'xl/worksheets/sheet2.xml';
  sheets.set(key, sheets.get(key).replace('<c r="G6"><v>0</v>', '<c r="G6"><v>20</v>')
    .replace('<c r="C6"><v>0</v>', '<c r="C6"><v>12</v>').replace('<c r="J7"><v>0</v>', '<c r="J7"><v>1</v>'));
  const file = buildZipArchive([...sheets].map(([name, data]) => ({ name, data })));
  const actions = consoleActions(review => {
    const route = review.changes.find(([name]) => name === 'Pasar lo recortado a pensiones');
    assert.deepEqual(route.slice(1), ['Sí, porcentaje fijo anterior', 'Sí, ahorro de cada año']);
    assert.ok(!review.changes.some(([name]) => name.includes('Gasto recortable sobre ingresos asignables')));
    return true;
  });
  actions.readCurrentState = () => old;
  await importModel(file, 'medidas.xlsx', actions);
  assert.deepEqual(actions.changes[0].budgetPlan, annual.budgetPlan);
  assert.deepEqual(actions.changes[0].config.paymentAdjustments, [
    { ...cut, routeSavings: true }, { ...cut, year: 2030, otherSpendingCut: .12, routeSavings: true },
    { ...cut, year: 2031, otherSpendingCut: 0 }
  ]);
});

test('JSON sin versión muestra el año y los límites declarados y respeta los demás al confirmar o cancelar', async () => {
  const patch = { config: { retirementAge: 67 }, selectedYear: 2051, limits: { maxDebtGDP: 99 } };
  for (const confirm of [false, true]) {
    const actions = consoleActions(review => {
      assert.deepEqual(actions.changes, []);
      assert.match(review.notes.join(' '), /Faltan límites/);
      assert.equal(review.retained, '');
      assert.deepEqual(review.changes, [
        ['Año consultado', opened.selectedYear, 2051],
        ['Deuda pública máxima', '175 % del PIB', '99 % del PIB'],
        ['Edad de referencia para jubilarse', '65 años', '67 años']
      ]);
      return confirm;
    });
    await importModel(bytes(JSON.stringify(patch)), 'suelto.json', actions);
    assert.deepEqual(actions.changes, confirm ? [{ config: { ...opened.config, retirementAge: 67 },
      selectedYear: 2051, limits: { ...opened.limits, maxDebtGDP: 99 } }] : []);
  }
});

test('JSON sin versión rechaza límites mal formados antes de aplicar ajustes y avisa de un año inválido', async () => {
  for (const limits of [[], false, { maxDebtGDP: -1 }, { maxDebtGDP: 3000 }, { maxDebtGDP: '99' }, { otro: 1 }]) {
    const actions = consoleActions();
    const file = { config: { retirementAge: 67 }, selectedYear: 2051, limits };
    await assert.rejects(importModel(bytes(JSON.stringify(file)), 'suelto.json', actions), /límites|maxDebtGDP|limits/);
    assert.deepEqual(actions.changes, []);
  }
  const actions = consoleActions(review => {
    assert.match(review.notes.join(' '), /Año fuera del intervalo/);
    assert.match(review.retained, /el año consultado/);
    assert.deepEqual(review.changes, [['Deuda pública máxima', '175 % del PIB', '0 % del PIB']]);
    return true;
  });
  const patch = { config: {}, selectedYear: 2071, limits: { maxDebtGDP: 0 } };
  await importModel(bytes(JSON.stringify(patch)), 'limite.json', actions);
  assert.deepEqual(actions.changes, [{ config: opened.config, selectedYear: null, limits: { ...opened.limits, maxDebtGDP: 0 } }]);
});

const pausedState = { ...opened, squeezePlan: { pausedIrpfPensionShare: .4 },
  budgetPlan: { base: opened.config.pensionBudgetShare, tax: 0, rate: 0, route: true, annual: true } };

test('un JSON sin versión con todos los parámetros conserva los dos planes omitidos, igual que un parche corto', async () => {
  const age = { retirementAge: 67 };
  for (const patch of [age, saved.config, { config: saved.config }]) {
    const actions = consoleActions(review => {
      assert.deepEqual(review.notes, []);
      assert.deepEqual(review.changes, [['Edad de referencia para jubilarse', '65 años', '67 años']]);
      return true;
    });
    actions.readCurrentState = () => pausedState;
    await importModel(bytes(JSON.stringify(patch)), 'edad.json', actions);
    const [applied] = actions.changes;
    assert.deepEqual(applied, { ...pausedState, config: saved.config, limits: null, selectedYear: null });
    const cut = { year: 2031, otherSpendingCut: .05, publicPensionCut: 0 };
    const next = await parseImportedModelFile(bytes(JSON.stringify({ paymentAdjustments: [cut] })), 'recorte.json',
      applied.config, opened.limits, applied.budgetPlan, applied.squeezePlan);
    assert.deepEqual(next.config.paymentAdjustments, [{ ...cut, routeSavings: true }]);
    assert.deepEqual(next.squeezePlan, pausedState.squeezePlan);
  }
});

test('la retirada explícita de los planes exige revisión y una copia con versión restaura solo sus propias decisiones', async () => {
  const clear = { budgetPlan: null, squeezePlan: null };
  for (const patch of [{ config: opened.config, ...clear }, { ...opened.config, ...clear }, { config: {}, ...clear }]) {
    const actions = consoleActions(review => {
      assert.ok(review.changes.some(([, a, b]) => a.startsWith('40 %') && b === 'Sin destino en pausa'));
      assert.ok(review.changes.some(([, a, b]) => a === 'Sí, ahorro de cada año' && b === 'Sin desglose guardado'));
      return true;
    });
    actions.readCurrentState = () => pausedState;
    await importModel(bytes(JSON.stringify(patch)), 'borrar.json', actions);
    assert.deepEqual(actions.changes, [{ config: opened.config, limits: null, selectedYear: null }]);
  }
  const actions = consoleActions();
  actions.readCurrentState = () => pausedState;
  await importModel(bytes(JSON.stringify(scenarioFile(saved))), 'completo.json', actions);
  assert.deepEqual(actions.changes, [saved]);
  for (const invalid of [{ budgetPlan: { ...pausedState.budgetPlan, base: .23 } }, { squeezePlan: { pausedIrpfPensionShare: 4 } }]) {
    const patch = bytes(JSON.stringify({ config: saved.config, ...invalid }));
    await assert.rejects(importModel(patch, 'inválido.json', actions), /Partidas|Ricos y empresas/);
    assert.deepEqual(actions.changes, [saved]);
  }
});

test('el JSON largo anuncia incompatibilidades antes de aceptar y conserva el IRPF fijo y las medidas históricas', async () => {
  const legacy = validateConfig({ ...saved.config, pensionBudgetShare: .17,
    fiscalRescues: [{ year: 2027, vatGeneralRate: .21, vatReducedRate: .1, vatSuperReducedRate: .04, irpfExtraPoints: .05, irpfThreshold: 60000 }],
    paymentAdjustments: [{ year: 2031, publicPensionCut: 0, otherSpendingCut: .05 }] });
  for (const confirmed of [false, true]) {
    const actions = consoleActions(review => {
      assert.deepEqual(actions.changes, []);
      assert.match(review.notes.join(' '), /Partidas.*incompatible/);
      assert.match(review.notes.join(' '), /IRPF.*pausa/);
      return confirmed;
    });
    actions.readCurrentState = () => pausedState;
    await importModel(bytes(JSON.stringify({ config: legacy })), 'antiguo.json', actions);
    assert.deepEqual(actions.changes, confirmed ? [{ config: legacy, limits: null, selectedYear: null }] : []);
    assert.deepEqual(pausedState.squeezePlan, { pausedIrpfPensionShare: .4 });
  }
});

test('un recorte distinto solo retira el desglose por partidas cuando aún coincide el destino anual', async () => {
  const { DEPARTMENTS } = await import('../src/domain/consola-measures.js');
  const cuts = Object.fromEntries(DEPARTMENTS.map(item => [item.id, 0]));
  const budgetPlan = { ...pausedState.budgetPlan, cuts };
  const entry = { year: 2027, publicPensionCut: 0, otherSpendingCut: .05, routeSavings: true };
  const config = validateConfig({ ...opened.config, paymentAdjustments: [entry] });
  const result = await parseImportedModelFile(bytes(JSON.stringify({ config })), 'recorte.json', opened.config, opened.limits, budgetPlan);
  assert.deepEqual(result.config, config);
  assert.deepEqual(result.budgetPlan, pausedState.budgetPlan);
  assert.match(result.notes.join(' '), /se conserva el destino del ahorro/);
});

test('la revisión identifica una regla de Partidas antigua incluso con el traspaso desactivado', async () => {
  const budgetPlan = { ...pausedState.budgetPlan, route: false };
  const previous = { base: budgetPlan.base, tax: 0, rate: 0, route: false };
  const actions = consoleActions(review => {
    assert.deepEqual(review.changes, [['Regla guardada de Partidas', 'Porcentaje fijo anterior', 'Ahorro de cada año']]);
    return true;
  });
  actions.readCurrentState = () => ({ ...opened, budgetPlan: previous });
  await importModel(bytes(JSON.stringify({ config: opened.config, budgetPlan })), 'regla.json', actions);
  assert.deepEqual(actions.changes, [{ config: opened.config, budgetPlan, selectedYear: null, limits: null }]);
});
