import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, CALIBRATION_ID, STATE_VERSION, STORAGE_CALIBRATION, STORAGE_SUFFIX, validateConfig } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { exportStamp } from '../src/shared/citation.js';
import { decodeScenarioHash } from '../src/shared/share-link.js';
import { scenarioFile } from '../src/shared/export-files.js';

const key = 'pensioneslab:' + STORAGE_CALIBRATION + STORAGE_SUFFIX;
const initial = { config: DEFAULT_CONFIG, limits: DEFAULT_LIMITS, calibration: CALIBRATION_ID, version: STATE_VERSION, selectedYear: 2043 };
let instance = 0;
async function tab(t, scenario = initial, readBlocked = false) {
  const values = new Map([[key, JSON.stringify(scenario)]]);
  const access = { readBlocked, writeBlocked: false };
  let storage;
  const savedWindow = globalThis.window, savedStorage = globalThis.localStorage;
  t.after(() => { globalThis.window = savedWindow; globalThis.localStorage = savedStorage; });
  globalThis.window = { addEventListener(name, fn) { if (name === 'storage') storage = fn; } };
  globalThis.localStorage = {
    getItem(k) { if (access.readBlocked) throw Error('read'); return values.get(k) ?? null; },
    setItem(k, v) { if (access.writeBlocked) throw Error('quota'); values.set(k, String(v)); }
  };
  const store = await import('../src/shared/scenario-store.js?tab=' + ++instance);
  const external = [];
  store.subscribe((state, event) => { if (event.externalEdit) external.push(state); });
  return { store, values, access, external, dispatch: (k = key) => storage({ key: k }) };
}

test('un enlace explícito a las reglas de hoy respeta el año y los límites del destinatario', async t => {
  const previous = validateConfig({ ...DEFAULT_CONFIG, system: 'ndc', retirementAge: 69 });
  const limits = { ...DEFAULT_LIMITS, minReplacementRate: 51 };
  const { store } = await tab(t, { ...initial, config: previous, limits });
  const origin = 'http://127.0.0.1:5180';
  const visit = exportStamp(null, { origin });
  assert.equal(visit.link, origin + '/consola.html');
  assert.equal(decodeScenarioHash(new URL(visit.link).hash, DEFAULT_CONFIG, validateConfig), null);
  const before = store.readCurrentState();
  assert.equal(before.config.system, 'ndc');
  const stamp = exportStamp(DEFAULT_CONFIG, { origin });
  assert.equal(stamp.scenario, visit.scenario);
  const hash = new URL(stamp.link).hash;
  assert.ok(hash.startsWith('#escenario='));
  const payload = JSON.parse(Buffer.from(hash.slice('#escenario='.length), 'base64url'));
  assert.equal(payload._version, STATE_VERSION);
  assert.equal(payload._calibration, CALIBRATION_ID);
  assert.equal(payload.closingClause, DEFAULT_CONFIG.closingClause);
  const shared = decodeScenarioHash(hash, DEFAULT_CONFIG, validateConfig);
  assert.deepEqual(shared.diff, {});
  store.replaceConfig(shared.config);
  assert.deepEqual(store.getState().config, validateConfig(DEFAULT_CONFIG));
  assert.deepEqual(store.getState().limits, limits);
  assert.equal(store.getState().selectedYear, initial.selectedYear);
  store.replaceConfig(before.config, { limits: before.limits });
  assert.deepEqual(store.getState().config, previous);
});

test('antes de Deshacer se adopta una edición externa una sola vez, incluso si su evento está en cola', async t => {
  const { store, values, external, dispatch } = await tab(t);
  store.updateScenario({ config: { system: 'ndc' }, selectedYear: 2040 });
  const remote = { ...initial, selectedYear: 2060 };
  values.set(key, JSON.stringify(remote));
  assert.equal(store.readCurrentState().config.system, 'payg');
  assert.equal(store.getState().config.system, 'payg');
  dispatch();
  assert.equal(external.length, 1);
  assert.equal(store.getState().selectedYear, 2040);
  values.set(key, JSON.stringify({ ...remote, selectedYear: 2061 }));
  dispatch();
  dispatch(store.CUSTOM_PRESETS_KEY);
  assert.equal(external.length, 1, 'año y biblioteca no invalidan el historial');
  values.set(key, JSON.stringify({ ...remote, limits: { ...initial.limits, minReplacementRate: 47 } }));
  dispatch();
  assert.equal(external.length, 2);
  assert.equal(store.getState().limits.minReplacementRate, 47);
  assert.equal(store.getState().selectedYear, 2040);
});

test('la versión posterior queda intacta y el JSON rescata los cambios temporales', async t => {
  const { store, values } = await tab(t, { ...initial, version: STATE_VERSION + 1 });
  const original = values.get(key);
  assert.match(store.stateStorageNotice(), /no puede leer/);
  store.updateScenario({ selectedYear: 2066, config: { retirementAge: 69 } });
  assert.equal(store.stateSaveFailed(), true);
  assert.equal(values.get(key), original);
  const file = scenarioFile(store.getState());
  assert.equal(file.selectedYear, 2066);
  assert.equal(file.config.retirementAge, 69);
});

test('un fallo de lectura protege el original incluso si el navegador acepta escrituras', async t => {
  const { store, values } = await tab(t, initial, true);
  const original = values.get(key);
  store.updateScenario({ selectedYear: 2066 });
  assert.equal(values.get(key), original);
  assert.match(store.stateStorageNotice(), /impide leer/);
});

test('un cambio remoto no descarta ni sobrescribe la edición temporal tras agotar la cuota', async t => {
  const { store, values, access, dispatch } = await tab(t);
  access.writeBlocked = true;
  store.updateScenario({ config: { retirementAge: 67 } });
  assert.match(store.stateStorageNotice(), /guardar/);
  dispatch();
  assert.equal(store.getState().config.retirementAge, 67);
  const other = JSON.stringify({ ...initial, config: { ...initial.config, system: 'ndc' } });
  values.set(key, other);
  access.writeBlocked = false;
  dispatch();
  store.updateScenario({ selectedYear: 2055 });
  assert.match(store.stateStorageNotice(), /Otra pestaña/);
  assert.equal(values.get(key), other);
  assert.equal(store.getState().config.retirementAge, 67);
  assert.equal(store.getState().selectedYear, 2055);
});
