import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { DEFAULT_CONFIG, STATE_VERSION } from '../src/shared/default-config.js';
import { LIBRARY_KEY, SHARED_LIBRARY_KEY, LIBRARY_READ_ERROR, PRESETS_MIGRATED_KEY, LEGACY_PRESET_KEY, readLibrary } from '../src/shared/scenario-library.js';

let id = 0;
async function browser(t, initial = {}) {
  const values = new Map(Object.entries(initial)), writes = [];
  const original = { window: globalThis.window, localStorage: globalThis.localStorage };
  t.after(() => Object.assign(globalThis, original));
  let blocked;
  globalThis.window = { addEventListener() {} };
  globalThis.localStorage = {
    getItem(key) {
      if (key === blocked) { blocked = undefined; throw Error('Lectura interrumpida'); }
      return values.get(key) ?? null;
    },
    setItem(key, text) { writes.push(key); values.set(key, text); }
  };
  const store = await import('../src/shared/scenario-store.js?library=' + ++id);
  return { store, values, writes, failOnce: (key = LIBRARY_KEY) => { blocked = key; } };
}

test('un fallo transitorio nunca convierte dos guardados en una lista vacía al editar', async t => {
  const { store, values, writes, failOnce } = await browser(t);
  const a = store.saveCustomScenario('Inicial');
  store.updateScenario({ selectedYear: 2034 });
  store.saveCustomScenario('Cambio');
  const before = new Map(values);
  writes.length = 0;
  for (const action of [
    () => store.saveCustomScenario('Tercero'),
    () => store.deleteCustomScenario(a.id),
    () => store.importSavedScenarios([{ ...a, name: 'Otro' }]),
    () => store.loadCustomScenario(a.id),
    () => store.exportSavedScenarios()
  ]) {
    failOnce();
    assert.throws(action, { message: LIBRARY_READ_ERROR });
    assert.deepEqual(values, before);
    assert.deepEqual(writes, []);
  }
  store.saveCustomScenario('Tercero');
  assert.deepEqual(store.getSavedCustomScenarios().map(e => e.name), ['Tercero', 'Cambio', 'Inicial']);
});

test('la primera lectura fallida tampoco marca la migración ni oculta la lista heredada', async t => {
  const entry = { id: 'a', name: 'Anterior', config: DEFAULT_CONFIG, limits: DEFAULT_LIMITS, stateVersion: STATE_VERSION - 1, selectedYear: 2039 };
  const original = JSON.stringify([entry]);
  const { store, values, writes, failOnce } = await browser(t, { [SHARED_LIBRARY_KEY]: original });
  failOnce(SHARED_LIBRARY_KEY);
  assert.throws(() => store.saveCustomScenario('Nuevo'), { message: LIBRARY_READ_ERROR });
  assert.deepEqual(writes, []);
  failOnce(PRESETS_MIGRATED_KEY);
  assert.throws(() => store.getSavedCustomScenarios({ strict: true }), { message: LIBRARY_READ_ERROR });
  assert.ok(!values.has(LIBRARY_KEY) && !values.has(PRESETS_MIGRATED_KEY));
  assert.equal(values.get(SHARED_LIBRARY_KEY), original);
  store.saveCustomScenario('Nuevo');
  assert.deepEqual(store.getSavedCustomScenarios().map(e => e.name), ['Nuevo', 'Anterior']);
  assert.equal(values.get(SHARED_LIBRARY_KEY), original);
  assert.equal(values.get(SHARED_LIBRARY_KEY + ':original-v' + entry.stateVersion), original);
});

test('los nombres automáticos conservan las dos instantáneas y el nombre escrito permite sustituir', async t => {
  const { store } = await browser(t);
  store.updateScenario({ selectedYear: 2064 });
  const a = store.saveCustomScenario('');
  store.updateScenario({ selectedYear: 2065 });
  const b = store.saveCustomScenario('   ');
  assert.notEqual(a.id, b.id);
  assert.equal(b.name, a.name + ' (2)');
  assert.deepEqual(store.getSavedCustomScenarios().map(e => e.selectedYear), [2065, 2064]);
  store.updateScenario({ selectedYear: 2066 });
  const replacement = store.saveCustomScenario(a.name.toUpperCase());
  assert.equal(replacement.id, a.id);
  assert.deepEqual(store.getSavedCustomScenarios().map(e => e.selectedYear), [2065, 2066]);
});

test('si falla la marca después de guardar, los reintentos respetan los homónimos, los duplicados previos y los originales', () => {
  const original = JSON.stringify([
    { id: 'preset-p', name: 'A', config: { retirementAge: 66 } },
    { id: 'copia', name: 'A', config: { retirementAge: 66 } }
  ]);
  const legacy = JSON.stringify({ presets: [
    { id: 'p', name: 'A', config: { retirementAge: 67 } },
    { id: 'p', name: 'A', config: { retirementAge: 67 } },
    { id: 'q', name: 'A', config: { retirementAge: 68 } }
  ] });
  const values = new Map([[SHARED_LIBRARY_KEY, original], [LEGACY_PRESET_KEY, legacy]]);
  let blocked = true;
  const storage = { getItem: key => values.get(key) ?? null, setItem(key, text) {
    if (key === PRESETS_MIGRATED_KEY && blocked) throw Error('Sin espacio para la marca');
    values.set(key, text);
  } };
  const expected = readLibrary(storage);
  assert.deepEqual(expected.map(s => [s.id, s.name, s.config.retirementAge]), [
    ['preset-p', 'A', 66], ['copia', 'A', 66], ['preset-p-2', 'A (2)', 67], ['preset-p-3', 'A (3)', 67], ['preset-q', 'A (4)', 68]
  ]);
  const persisted = values.get(LIBRARY_KEY);
  assert.ok(!values.has(PRESETS_MIGRATED_KEY));
  assert.deepEqual(readLibrary(storage), expected);
  blocked = false;
  assert.deepEqual(readLibrary(storage), expected);
  assert.ok(values.has(PRESETS_MIGRATED_KEY));
  assert.deepEqual(readLibrary(storage), expected);
  assert.equal(values.get(LIBRARY_KEY), persisted);
  assert.equal(values.get(SHARED_LIBRARY_KEY), original);
  assert.equal(values.get(SHARED_LIBRARY_KEY + ':original-v23'), original);
  assert.equal(values.get(LEGACY_PRESET_KEY), legacy);
});

test('un fallo de escritura anterior a la marca reintenta la copia y una coincidencia de nombre conserva las dos decisiones', () => {
  const legacy = JSON.stringify({ presets: [{ id: 'a', name: 'Prueba', config: { retirementAge: 67 },
    squeezePlan: { pausedIrpfPensionShare: .4 } }] });
  const original = JSON.stringify([{ id: 'preset-a', name: 'Prueba', config: { retirementAge: 67 },
    squeezePlan: { pausedIrpfPensionShare: .2 } }]);
  const values = new Map([[LIBRARY_KEY, original], [LEGACY_PRESET_KEY, legacy]]);
  let blocked = true;
  const storage = { getItem: key => values.get(key) ?? null, setItem(key, text) {
    if (key === LIBRARY_KEY && blocked) throw Error('No se puede escribir');
    values.set(key, text);
  } };
  const expected = readLibrary(storage);
  assert.ok(!values.has(PRESETS_MIGRATED_KEY));
  assert.equal(values.get(LIBRARY_KEY), original);
  blocked = false;
  assert.deepEqual(readLibrary(storage), expected);
  assert.deepEqual(readLibrary(storage).map(s => s.squeezePlan.pausedIrpfPensionShare), [.2, .4]);
  assert.ok(values.has(PRESETS_MIGRATED_KEY));
  assert.equal(values.get(LEGACY_PRESET_KEY), legacy);
});
