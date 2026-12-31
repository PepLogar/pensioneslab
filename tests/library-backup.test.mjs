import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig, STATE_VERSION, CALIBRATION_ID } from '../src/shared/default-config.js';
import { isReferenceProfile, referenceProfile } from '../src/domain/reference-profiles.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { LIBRARY_KEY, LIBRARY_LIMIT, PRESETS_MIGRATED_KEY, LIBRARY_NOT_SAVED,
  libraryEntry, libraryFile, mergeLibraryFile, readLibrary, writeLibrary, libraryNotice, SHARED_LIBRARY_KEY } from '../src/shared/scenario-library.js';
import { scenarioFile } from '../src/shared/export-files.js';
import { parseImportedModelFile } from '../src/shared/excel-models-io.js';

const config = validateConfig({ ...DEFAULT_CONFIG, system: 'ndc', retirementAge: 69, aiAutomationShare: .2 });
const entry = (name = 'Mi prueba', selectedYear = 2066, minReplacementRate = 56) => libraryEntry({
  id: 'mismo', name, config, limits: { ...DEFAULT_LIMITS, minReplacementRate }, selectedYear, stateVersion: STATE_VERSION
});

test('la copia de biblioteca conserva años, límites y nombres de 60 caracteres, incluso al repetir una colisión', () => {
  const name = 'x'.repeat(60);
  const a = entry(name), b = entry(name, 2050), c = entry(name, 2066, 48);
  const file = libraryFile([b, c]);
  const first = mergeLibraryFile([a], file);
  assert.equal(first.added, 2);
  assert.deepEqual(first.list.map(e => e.name), [name, name.slice(0, 56) + ' (2)', name.slice(0, 56) + ' (3)']);
  assert.deepEqual(first.list.map(e => [e.selectedYear, e.limits.minReplacementRate]), [[2066, 56], [2050, 56], [2066, 48]]);
  assert.equal(new Set(first.list.map(e => e.id)).size, 3);
  const restored = mergeLibraryFile([], JSON.parse(JSON.stringify(libraryFile(first.list))));
  assert.deepEqual(restored.list, first.list);
  const repeat = mergeLibraryFile(restored.list, file);
  assert.deepEqual([repeat.added, repeat.repeated, repeat.skipped], [0, 2, 0]);
  assert.deepEqual(repeat.list, first.list);
  assert.deepEqual(mergeLibraryFile([], [a]).list, [a]);
});

test('los JSON individuales agrupados conservan los mismos valores y no eluden las comprobaciones del lector', async () => {
  const one = scenarioFile(entry(), {});
  const opened = await parseImportedModelFile(Buffer.from(JSON.stringify(one)), 'una.json', DEFAULT_CONFIG);
  const grouped = mergeLibraryFile([], [one, { ...one, version: STATE_VERSION + 1 },
    { ...one, calibration: 'otra' }, { ...one, selectedYear: 2100 },
    { ...one, config: { retirementAge: 69 } }, { ...one, limits: null }, null]);
  assert.equal(grouped.added, 1);
  assert.equal(grouped.skipped, 6);
  assert.deepEqual(grouped.list[0].config, opened.config);
  assert.deepEqual(grouped.list[0].limits, opened.limits);
  assert.equal(grouped.list[0].selectedYear, opened.selectedYear);
  assert.equal(grouped.list[0].config.productivityHistoric, config.productivityHistoric);
  assert.ok(grouped.rows.slice(1).every(row => row.reason));
  assert.equal(mergeLibraryFile(grouped.list, [one]).repeated, 1);
  const file = libraryFile([entry()]);
  assert.throws(() => mergeLibraryFile([], { ...file, calibration: 'otra' }), /otra base/);
  assert.throws(() => mergeLibraryFile([], { ...file, stateVersion: STATE_VERSION + 1 }), /posterior/);
  assert.throws(() => mergeLibraryFile([], { ...file, stateVersion: 'desconocido' }), /versión/);
  const damaged = mergeLibraryFile([], libraryFile([
    { ...entry(), limits: { minReplacementRate: 42 } }, { ...entry(), selectedYear: null },
    { ...entry(), stateVersion: undefined }
  ]));
  assert.equal(damaged.skipped, 2);
  assert.deepEqual(damaged.list, [entry()]);
  const full = Array.from({ length: LIBRARY_LIMIT }, (_, n) => entry('Existente ' + n));
  assert.match(mergeLibraryFile(full, file).rows[0].reason, /No cabe/);
});

test('restaurar solo modifica la biblioteca y se cancela si cambia durante la revisión o si no se puede escribir', async t => {
  const prev = { window: globalThis.window, localStorage: globalThis.localStorage };
  t.after(() => Object.assign(globalThis, prev));
  const map = new Map([[PRESETS_MIGRATED_KEY, 'hecho']]);
  let full = false;
  globalThis.window = { addEventListener() {} };
  globalThis.localStorage = {
    getItem: k => map.get(k) ?? null,
    setItem(k, v) { if (full) throw Error('quota'); map.set(k, v); }
  };
  const store = await import('../src/shared/scenario-store.js?library-426');
  store.updateScenario({ selectedYear: 2039, config: { retirementAge: 67 } });
  store.saveCustomScenario('Mi prueba');
  const current = store.getState();
  const file = libraryFile([entry()]);
  const before = store.getSavedCustomScenarios({ strict: true });
  const foreign = { ...entry('Otro lector'), stateVersion: STATE_VERSION + 1 };
  map.set(LIBRARY_KEY, JSON.stringify([...before, entry('Otra pestaña'), foreign]));
  const original = new Map(map);
  assert.throws(() => store.importSavedScenarios(file, before), /han cambiado/);
  assert.deepEqual(map, original);
  const revised = store.getSavedCustomScenarios({ strict: true });
  full = true;
  assert.throws(() => store.importSavedScenarios(file, revised), { message: LIBRARY_NOT_SAVED });
  assert.deepEqual(map, original);
  full = false;
  const merged = store.importSavedScenarios(file, revised);
  assert.equal(merged.added, 1);
  assert.deepEqual(store.getState(), current);
  assert.deepEqual(JSON.parse(map.get(LIBRARY_KEY)).at(-1), foreign);
  for (const [k, v] of original) if (k !== LIBRARY_KEY) assert.equal(map.get(k), v);
  const backup = store.exportSavedScenarios();
  assert.equal(backup.calibration, CALIBRATION_ID);
  assert.deepEqual(backup.scenarios, merged.list);
  const snapshot = new Map(map);
  assert.equal(store.importSavedScenarios(backup).added, 0);
  assert.deepEqual(map, snapshot);
  assert.equal(store.importSavedScenarios(file).added, 0);
  assert.deepEqual(map, snapshot);
});

test('una copia conserva A y A (2) con los mismos valores y no duplica ninguna al repetirla', () => {
  const local = entry('A', 2039), incoming = { ...entry('A', 2060), id: 'segundo' };
  const collision = mergeLibraryFile([local], libraryFile([incoming]));
  assert.equal(mergeLibraryFile(collision.list, libraryFile([incoming])).repeated, 1);
  // Overwrite A with the values from A (2). Both names are still intentional.
  const pair = [{ ...incoming, id: local.id }, collision.list[1]];
  for (const scenarios of [pair, [...pair].reverse()]) {
    const file = JSON.parse(JSON.stringify(libraryFile(scenarios)));
    const copy = mergeLibraryFile([], file);
    assert.deepEqual(copy.list, scenarios);
    assert.equal(copy.added, 2);
    assert.equal(mergeLibraryFile(copy.list, file).repeated, 2);
    for (const existing of pair) {
      const completed = mergeLibraryFile([existing], file);
      assert.equal(completed.added, 1);
      assert.deepEqual(completed.list.map(e => e.name).sort(), ['A', 'A (2)']);
      assert.equal(mergeLibraryFile(completed.list, file).added, 0);
    }
    const oneTaken = mergeLibraryFile([entry('A', 2041)], file);
    assert.deepEqual(oneTaken.list.map(e => e.name).sort(), ['A', 'A (2)', 'A (3)']);
    assert.equal(mergeLibraryFile(oneTaken.list, file).repeated, 2);
    const taken = [entry('A', 2041), { ...entry('A (2)', 2042), id: 'ocupado' }];
    const renamed = mergeLibraryFile(taken, file);
    assert.equal(renamed.added, 2);
    assert.equal(mergeLibraryFile(renamed.list, file).repeated, 2);
  }
  assert.equal(mergeLibraryFile([], [incoming, incoming]).repeated, 1);
});

test('la biblioteca conserva las copias ilegibles al guardar, sin rellenarlas con los valores de partida', () => {
  const original = entry('Legible');
  const damaged = [
    { ...entry('Año'), selectedYear: null },
    { ...entry('Sin año'), selectedYear: undefined },
    { ...entry('Versión'), stateVersion: 'desconocido' },
    { ...entry('Sello nulo'), stateVersion: null },
    { ...entry('Configuración'), config: { system: 'ndc' } },
    { ...entry('Límites'), limits: { minReplacementRate: 42 } },
    { ...entry('Sin límites'), stateVersion: 49, limits: undefined }
  ].map((e, i) => ({ ...e, id: 'dañado-' + i }));
  const raw = JSON.stringify([original, ...damaged]);
  const map = new Map([[LIBRARY_KEY, raw], [PRESETS_MIGRATED_KEY, 'hecho']]);
  const memory = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  assert.deepEqual(readLibrary(memory), [original]);
  assert.match(libraryNotice(memory), /^7 escenarios guardados no se pueden leer/);
  assert.equal(map.get(LIBRARY_KEY), raw);
  const added = { ...entry('Nuevo'), id: 'nuevo' };
  writeLibrary([added, original], memory);
  assert.deepEqual(JSON.parse(map.get(LIBRARY_KEY)), JSON.parse(JSON.stringify([added, original, ...damaged])));
  assert.deepEqual(readLibrary(memory), [added, original]);
  assert.equal(mergeLibraryFile([], JSON.parse(JSON.stringify(libraryFile(damaged)))).skipped, damaged.length);
});

test('una entrada genuina sin sello conserva la migración anterior a la versión 24', () => {
  const old = { id: 'antiguo', name: 'Antiguo', config: { retirementAge: 68 } };
  const raw = JSON.stringify([old]);
  const map = new Map([[LIBRARY_KEY, raw], [PRESETS_MIGRATED_KEY, 'hecho']]);
  const memory = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  const list = readLibrary(memory);
  assert.equal(libraryNotice(memory), null);
  assert.deepEqual(list, [libraryEntry(old)]);
  assert.equal(list[0].config.retirementAge, 68);
  writeLibrary(list, memory);
  assert.equal(map.get(SHARED_LIBRARY_KEY + ':original-v23'), raw);
});

test('los identificadores vacíos, reservados o repetidos nunca ocultan ni sustituyen guardados reales', () => {
  const ids = ['ref:airef-2026', '', '  ', 'ref:personal', 'A', 'A', 'A-2', 'guardado'];
  const list = ids.map((id, i) => ({ ...entry('Caso ' + i, 2030 + i), id }));
  const file = libraryFile(list);
  const result = mergeLibraryFile([], file);
  assert.equal(result.added, list.length);
  const check = entries => {
    assert.equal(new Set(entries.map(e => e.id)).size, list.length);
    assert.equal(entries[6].id, 'A-2');
    assert.equal(entries[7].id, 'guardado');
    for (const [i, item] of entries.entries()) {
      assert.ok(item.id.trim() && !isReferenceProfile(item.id) && !referenceProfile(item.id));
      assert.deepEqual(item, { ...list[i], id: item.id });
    }
  };
  check(result.list);
  assert.equal(mergeLibraryFile(result.list, file).repeated, list.length);
  const raw = JSON.stringify(list);
  const storage = new Map([[LIBRARY_KEY, raw], [PRESETS_MIGRATED_KEY, 'hecho']]);
  const memory = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) };
  const local = readLibrary(memory);
  check(local);
  assert.equal(storage.get(LIBRARY_KEY), raw);
  writeLibrary(local, memory);
  assert.deepEqual(readLibrary(memory), local);
});

test('la biblioteca y el lector individual comprueban los mismos sellos de cada JSON', () => {
  const item = scenarioFile(entry(), {});
  const result = mergeLibraryFile([], [{ ...item, kind: 'otra-aplicacion' }, { ...item, stateVersion: 99 },
    { ...item, stateVersion: null }, { ...item, kind: null, version: STATE_VERSION }]);
  assert.equal(result.skipped, 4);
  const old = { ...item };
  delete old.kind;
  assert.equal(mergeLibraryFile([], [old]).added, 1);
});
