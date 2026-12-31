import { fundDefaults } from '../src/shared/fund-rules.js';
// 3.0-f · A state or a library of an older version is migrated, and its original is kept byte for byte under a
// versioned key before anything replaces it (Mesa 007, closure §2.7; audit of 3.0-e, §5, «Migración de 2.2.0»).
// The store reads the storage when it is imported: each browser gets its own instance of the module.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, READABLE_CALIBRATIONS, STATE_VERSION, STORAGE_CALIBRATION, STORAGE_SUFFIX } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { LIBRARY_KEY, SHARED_LIBRARY_KEY, otherLabNames, PRESETS_MIGRATED_KEY, LIBRARY_NOT_SAVED, keepOriginal } from '../src/shared/scenario-library.js';

globalThis.window ??= { addEventListener() {} };
// PL-4.0c: the key shared with the console Demarquía Lab inherited is only read; Pensiones Lab writes its own. The
// originals keep the shared key as their base.
const SHARED_KEY = `pensiones-lab:${STORAGE_CALIBRATION}${STORAGE_SUFFIX}`;
const STORAGE_KEY = `pensioneslab:${STORAGE_CALIBRATION}${STORAGE_SUFFIX}`;
const STATE_COPY = `${SHARED_KEY}:original-v43`, LIBRARY_COPY = `${SHARED_LIBRARY_KEY}:original-v43`;

// A browser's storage; setItem throws for the keys `refuse` names, as a full or blocked storage does.
function browser(init = {}, refuse = () => false) {
  const m = new Map(Object.entries(init)), writes = [];
  const storage = {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { if (refuse(k)) throw new Error('QuotaExceededError'); writes.push(k); m.set(k, String(v)); },
    removeItem: k => m.delete(k),
    key: i => [...m.keys()][i] ?? null,
    get length() { return m.size; }
  };
  return { storage, m, writes };
}
let instance = 0;
async function openStore(storage) {
  globalThis.localStorage = storage;
  return import(`../src/shared/scenario-store.js?browser=${++instance}`);
}
const json = value => JSON.parse(JSON.stringify(value));

// The audit's probe: 2.2.0 (state 43), rules v1.5 of Demarquía, Spain's world, start 2034, year 2041; a 2.x migration
// record with it. PL-4.0 (state 48): Demarquía is no longer here, so the probe also proves that a scenario of Demarquía
// keeps its original whole and is told to open it in Demarquía Lab.
const OLD_CONFIG = { ...DEFAULT_CONFIG, commonFund: 1, demarquiaRules: 1, canonFirstYear: 2034, productivityHistoric: 1 };
// A scenario of this version (no Demarquía): Spain's world.
const CURRENT_CONFIG = { ...DEFAULT_CONFIG, productivityHistoric: 1 };
const DEMARQUIA_NOTICE = ' Lo guardado usaba Demarquía, que ya no forma parte de Pensiones Lab: aquí se abre sin ella, como Reparto de hoy. Su original, con Demarquía, se conserva intacto: descárgalo y ábrelo en Demarquía Lab.';
const LAB2_RECORD = { fromVersion: 9, fromCalibration: 'es-current-2026-10-04-v7', preservedControlValues: true, viaCalibrations: [] };
// Indented on purpose: what is kept is the text as stored, not the same data written again.
const OLD_STATE = JSON.stringify({ version: 43, calibration: READABLE_CALIBRATIONS[0], config: OLD_CONFIG, limits: DEFAULT_LIMITS,
  expert: false, selectedYear: 2041, saved: [], migration: LAB2_RECORD }, null, 1);
const OLD_LIBRARY = JSON.stringify([
  { id: 'a', name: 'Escalón de 2.2', createdAt: 1, config: OLD_CONFIG, limits: DEFAULT_LIMITS, selectedYear: 2041, compare: false, stateVersion: 43 },
  { id: 'b', name: 'Jubilación a 67', createdAt: 2, config: { ...DEFAULT_CONFIG, retirementAge: 67 }, limits: DEFAULT_LIMITS, selectedYear: 2050, compare: false, stateVersion: 45 },
  { id: 'c', name: 'De hoy', createdAt: 3, config: DEFAULT_CONFIG, limits: DEFAULT_LIMITS, selectedYear: 2050, compare: false, stateVersion: STATE_VERSION }
], null, 1);

test('a state of 2.2.0 keeps its original under a versioned key: edits write the new version, the copy never changes', async () => {
  const { storage, m, writes } = browser({ [SHARED_KEY]: OLD_STATE, [PRESETS_MIGRATED_KEY]: 'x' });
  const store = await openStore(storage);
  assert.equal(store.STORAGE_KEY, STORAGE_KEY);
  assert.equal(store.SHARED_STORAGE_KEY, SHARED_KEY);
  assert.equal(m.get(STATE_COPY), OLD_STATE, 'kept as it was read');
  assert.equal(m.get(SHARED_KEY), OLD_STATE, 'nothing written over it yet');
  assert.equal(m.get(STORAGE_KEY), undefined);
  const opened = json(store.getState());
  // Without Demarquía it is today's Reparto, untouched, so it opens in the common world (3.0-a1).
  assert.deepEqual([opened.config.commonFund, opened.config.demarquiaRules, opened.config.productivityHistoric, opened.config.canonFirstYear, opened.selectedYear], [undefined, undefined, 0, undefined, 2041]);
  store.updateScenario({ selectedYear: 2042 });
  const written = JSON.parse(m.get(STORAGE_KEY));
  assert.deepEqual([written.version, written.selectedYear, written.config.canonFirstYear], [STATE_VERSION, 2042, undefined]);
  assert.deepEqual(written.migration, { ...LAB2_RECORD, from: 43, original: STATE_COPY }, 'where it came from, with what it carried');
  store.updateScenario({ selectedYear: 2043, config: { retirementAge: 67 } });
  assert.equal(m.get(STATE_COPY), OLD_STATE);
  assert.equal(writes.filter(k => k === STATE_COPY).length, 1, 'written once');
  assert.equal(m.get(SHARED_KEY), OLD_STATE, 'the shared key is never written');
  assert.equal(store.stateSaveFailed(), false);
  // The reader's way back: listed, given back as it was, and it opens through «Importar» as it opened here.
  assert.deepEqual(store.storedOriginals(), [{ kind: 'state', version: 43, key: STATE_COPY, chars: OLD_STATE.length, opened: true }]);
  const file = store.originalFile(STATE_COPY);
  assert.deepEqual(file, { name: 'pensiones-lab-original-estado-43.json', text: OLD_STATE });
  // The original is of Demarquía: here it is not opened as something else; it is told to open it in Demarquía Lab.
  await assert.rejects(parseImportedModelFile(new TextEncoder().encode(file.text), file.name, DEFAULT_CONFIG), /Demarquía Lab/);
  assert.equal(store.originalNotice(), 'Tu escenario venía de una versión anterior (estado 43). Se ha abierto con los cambios de esta versión. Su original se guarda aparte, sin tocar. Puedes descargarlo y volver a abrirlo con «Importar».' + DEMARQUIA_NOTICE);
  assert.equal(store.originalFile(`${SHARED_KEY}:original-v44`), null);
  // Opened again: the state is of this version, so there is nothing to tell; the original is still there.
  const again = await openStore(storage);
  assert.equal(again.getState().selectedYear, 2043);
  assert.equal(again.originalNotice(), null);
  assert.deepEqual(again.storedOriginals().map(o => [o.key, o.opened]), [[STATE_COPY, false]]);
  assert.equal(again.originalFile(STATE_COPY).text, OLD_STATE);
});

test('a state of this version makes no copy', async () => {
  const current = JSON.stringify({ version: STATE_VERSION, calibration: READABLE_CALIBRATIONS[0], config: CURRENT_CONFIG, limits: DEFAULT_LIMITS, expert: false, selectedYear: 2041, saved: [] });
  const { storage, m } = browser({ [STORAGE_KEY]: current, [PRESETS_MIGRATED_KEY]: 'x' });
  const store = await openStore(storage);
  store.updateScenario({ selectedYear: 2042 });
  assert.equal(JSON.parse(m.get(STORAGE_KEY)).selectedYear, 2042);
  assert.equal(JSON.parse(m.get(STORAGE_KEY)).migration, undefined);
  assert.deepEqual([...m.keys()].filter(k => k.includes(':original-v')), []);
  assert.deepEqual(store.storedOriginals(), []);
  assert.equal(store.originalNotice(), null);
});

test('a storage that refuses the copy keeps the original where it was; the change lasts while the page is open', async () => {
  let full = true;
  const { storage, m } = browser({ [SHARED_KEY]: OLD_STATE, [PRESETS_MIGRATED_KEY]: 'x' }, key => full && key.includes(':original-v'));
  const store = await openStore(storage);
  store.updateScenario({ selectedYear: 2042 });
  assert.equal(m.get(SHARED_KEY), OLD_STATE, 'not written over');
  assert.equal(m.get(STORAGE_KEY), undefined);
  assert.equal(store.stateSaveFailed(), true);
  assert.equal(store.getState().selectedYear, 2042, 'the page keeps the change while open');
  assert.deepEqual(store.storedOriginals(), []);
  assert.match(store.originalNotice(), /Su original no se ha podido guardar aparte: el almacenamiento está lleno o bloqueado\. Para no perderlo, no se escribe nada encima\./);
  // With room again, the next change keeps the original first and then writes.
  full = false;
  store.updateScenario({ selectedYear: 2043 });
  assert.equal(m.get(STATE_COPY), OLD_STATE);
  assert.deepEqual([JSON.parse(m.get(STORAGE_KEY)).version, JSON.parse(m.get(STORAGE_KEY)).migration.original], [STATE_VERSION, STATE_COPY]);
  assert.equal(store.stateSaveFailed(), false);
  assert.match(store.originalNotice(), /Su original se guarda aparte, sin tocar\./);
});

test('«Mis escenarios» with entries of older states: its original is kept before a write restamps them, and reads back', async () => {
  const { storage, m, writes } = browser({ [SHARED_KEY]: OLD_STATE, [SHARED_LIBRARY_KEY]: OLD_LIBRARY, [PRESETS_MIGRATED_KEY]: 'x' });
  const store = await openStore(storage);
  const before = store.getSavedCustomScenarios();
  assert.equal(m.get(LIBRARY_COPY), OLD_LIBRARY, 'kept when first read, named after its oldest stamp');
  assert.equal(m.get(SHARED_LIBRARY_KEY), OLD_LIBRARY, 'nothing written over it yet');
  store.saveCustomScenario('Nuevo');
  assert.deepEqual(JSON.parse(m.get(LIBRARY_KEY)).map(e => [e.name, e.stateVersion]),
    [['Nuevo', STATE_VERSION], ['Jubilación a 67', STATE_VERSION], ['De hoy', STATE_VERSION]]);
  assert.deepEqual(otherLabNames(storage), ['Escalón de 2.2']);
  assert.equal(m.get(SHARED_LIBRARY_KEY), OLD_LIBRARY);
  assert.equal(store.loadCustomScenario('a'), null);
  store.deleteCustomScenario('a');
  assert.equal(m.get(LIBRARY_COPY), OLD_LIBRARY);
  assert.equal(writes.filter(k => k === LIBRARY_COPY).length, 1, 'written once');
  assert.deepEqual(store.storedOriginals(), [
    { kind: 'state', version: 43, key: STATE_COPY, chars: OLD_STATE.length, opened: true },
    { kind: 'library', version: 43, key: LIBRARY_COPY, chars: OLD_LIBRARY.length, opened: true }]);
  assert.equal(store.originalNotice(), 'Tu escenario y tus escenarios guardados venían de una versión anterior (estado 43). Se han abierto con los cambios de esta versión. Sus originales se guardan aparte, sin tocar. Puedes descargarlos y volver a abrirlos con «Importar».' + DEMARQUIA_NOTICE);
  const file = store.originalFile(LIBRARY_COPY);
  assert.deepEqual(file, { name: 'pensiones-lab-original-mis-escenarios-estado-43.json', text: OLD_LIBRARY });
  // The list as stored reads back as a file of «Mis escenarios». PL-4.0b: the entry that ran Demarquía is not added
  // again as Reparto (it is counted apart, for Demarquía Lab); the others were already there.
  const merged = store.importSavedScenarios(JSON.parse(file.text));
  assert.deepEqual([merged.added, merged.repeated, merged.skipped, merged.otherLab], [0, 2, 0, 1]);
  assert.equal(store.getSavedCustomScenarios().find(e => e.name === 'Escalón de 2.2'), undefined);
  assert.ok(before[0].config);
  assert.equal(m.get(LIBRARY_COPY), OLD_LIBRARY);
});

test('a library that refuses the copy is not written over; another text of the same version takes the next slot', async () => {
  let full = true;
  const { storage, m } = browser({ [SHARED_LIBRARY_KEY]: OLD_LIBRARY, [PRESETS_MIGRATED_KEY]: 'x' }, key => full && key.includes(':original-v'));
  const store = await openStore(storage);
  assert.equal(store.getSavedCustomScenarios().length, 2, 'only the actuarial entries open here');
  assert.throws(() => store.saveCustomScenario('Nuevo'), { message: LIBRARY_NOT_SAVED });
  assert.equal(m.get(SHARED_LIBRARY_KEY), OLD_LIBRARY);
  assert.match(store.originalNotice(), /^Tus escenarios guardados venían de una versión anterior \(estado 43\)\..*Su lista original no se ha podido guardar aparte/);
  full = false;
  store.saveCustomScenario('Nuevo');
  assert.equal(m.get(LIBRARY_COPY), OLD_LIBRARY);
  assert.match(store.originalNotice(), /Su lista original se guarda aparte, sin tocar\. Puedes descargarla y volver a abrirla con «Importar»\.$/);
  // Never over a copy: a different text of the same version goes to «-2».
  assert.equal(keepOriginal(storage, SHARED_LIBRARY_KEY, 43, 'otro texto'), `${LIBRARY_COPY}-2`);
  assert.equal(keepOriginal(storage, SHARED_LIBRARY_KEY, 43, OLD_LIBRARY), LIBRARY_COPY, 'the same text is already kept');
  assert.equal(m.get(LIBRARY_COPY), OLD_LIBRARY);
  assert.equal(store.originalFile(`${LIBRARY_COPY}-2`).name, 'pensiones-lab-original-mis-escenarios-estado-43-2.json');
});

// PL-4.0c (GPT's approval of PL-4.0b): Pensiones Lab 4.0.0 wrote its state 48 in the key that the console Demarquía Lab
// inherited still reads, and that console reads states up to 47. There it could neither read it nor write over it, so
// a scenario opened from a link was lost on reloading. Pensiones Lab now writes its own key.
test('PL-4.0c · a state 48 left in the shared key moves to our own key byte for byte, and the shared key is left free', async () => {
  const ours = JSON.stringify({ version: 48, calibration: READABLE_CALIBRATIONS[0], config: { ...CURRENT_CONFIG, retirementAge: 66 }, limits: DEFAULT_LIMITS, expert: false, selectedYear: 2041, saved: [] }, null, 1);
  const { storage, m } = browser({ [SHARED_KEY]: ours, [PRESETS_MIGRATED_KEY]: 'x' });
  const store = await openStore(storage);
  assert.equal(store.getState().config.retirementAge, 66);
  assert.equal(m.get(STORAGE_KEY), ours, 'moved as it was');
  assert.equal(m.has(SHARED_KEY), false, 'the shared key is free for the other application');
  if (STATE_VERSION > 48) assert.equal(store.originalFile(`${SHARED_KEY}:original-v48`).text, ours);
  else assert.equal(store.originalNotice(), null);
  // What the other application writes there afterwards is never read here nor written over.
  const theirs = JSON.stringify({ version: 47, calibration: READABLE_CALIBRATIONS[0], config: { ...DEFAULT_CONFIG, retirementAge: 69 }, limits: DEFAULT_LIMITS, expert: false, selectedYear: 2050, saved: [] });
  m.set(SHARED_KEY, theirs);
  store.updateScenario({ config: { retirementAge: 67 } });
  const again = await openStore(storage);
  assert.equal(again.getState().config.retirementAge, 67);
  assert.equal(m.get(SHARED_KEY), theirs);
});

test('PL-4.0c · what cannot be read in the shared key is not ours: the page starts from the default and saves', async () => {
  const later = JSON.stringify({ version: STATE_VERSION + 1, calibration: READABLE_CALIBRATIONS[0], config: DEFAULT_CONFIG, limits: DEFAULT_LIMITS, selectedYear: 2050, saved: [] });
  const { storage, m } = browser({ [SHARED_KEY]: later, [PRESETS_MIGRATED_KEY]: 'x' });
  const store = await openStore(storage);
  store.updateScenario({ config: { retirementAge: 67 } });
  assert.equal(store.stateSaveFailed(), false);
  assert.equal(JSON.parse(m.get(STORAGE_KEY)).config.retirementAge, 67);
  assert.equal(m.get(SHARED_KEY), later);
  // Our own key unreadable is still kept, and the change is said to last only while the page is open.
  const { storage: s2, m: m2 } = browser({ [STORAGE_KEY]: later, [PRESETS_MIGRATED_KEY]: 'x' });
  const blocked = await openStore(s2);
  blocked.updateScenario({ config: { retirementAge: 67 } });
  assert.equal(m2.get(STORAGE_KEY), later);
  assert.equal(blocked.stateSaveFailed(), true);
});

test('PL-4.0c · the console keeps the link in the address until the scenario is stored', async () => {
  const fs = await import('node:fs');
  const source = fs.readFileSync(new URL('../src/pages/consola.js', import.meta.url), 'utf8');
  assert.ok(source.includes("else if (shared.rejected || !stateSaveFailed()) history.replaceState"));
});

const stateText = (version, retirementAge) => JSON.stringify({ version, calibration: READABLE_CALIBRATIONS[0], config: { ...CURRENT_CONFIG, retirementAge },
  limits: DEFAULT_LIMITS, expert: false, selectedYear: 2041, saved: [] }, null, 2);

test('PL-4.1 · after quota recovers, keep the 67-year original and the 68-year edit and release the key for 69', async () => {
  const prior = stateText(48, 67);
  let full = true;
  const { storage, m } = browser({ [SHARED_KEY]: prior }, () => full);
  const store = await openStore(storage);
  assert.equal(store.getState().config.retirementAge, 67);
  assert.equal(m.get(SHARED_KEY), prior);
  full = false;
  store.updateScenario({ config: { retirementAge: 68 } });
  assert.equal(JSON.parse(m.get(STORAGE_KEY)).config.retirementAge, 68);
  assert.equal(m.get(`${SHARED_KEY}:original-v48`), prior);
  assert.equal(m.has(SHARED_KEY), false);
  const theirs = stateText(47, 69);
  storage.setItem(SHARED_KEY, theirs);
  assert.equal((await openStore(storage)).getState().config.retirementAge, 68);
  assert.equal(m.get(SHARED_KEY), theirs);
});

test('PL-4.1 · an intervening DL update survives the delayed transfer, including reload and subsequent edits', async () => {
  const prior = stateText(48, 67), theirs = stateText(47, 69);
  let full = true;
  const { storage, m } = browser({ [SHARED_KEY]: prior }, () => full);
  const store = await openStore(storage);
  full = false;
  storage.setItem(SHARED_KEY, theirs);
  store.updateScenario({ config: { retirementAge: 68 } });
  (await openStore(storage)).updateScenario({ selectedYear: 2049 });
  assert.equal(JSON.parse(m.get(STORAGE_KEY)).config.retirementAge, 68);
  assert.equal(m.get(SHARED_KEY), theirs);
});

test('PL-4.1 · interrupted transfer with both keys already present can finish after a reload', async () => {
  const prior = stateText(48, 67), edited = stateText(STATE_VERSION, 68);
  let blocked = true;
  const { storage, m } = browser({ [SHARED_KEY]: prior, [STORAGE_KEY]: edited }, key => blocked && key.includes(':original-v48'));
  const store = await openStore(storage);
  assert.equal(store.getState().config.retirementAge, 68);
  assert.equal(m.get(SHARED_KEY), prior);
  blocked = false;
  store.updateScenario({ selectedYear: 2042 });
  assert.equal(m.has(SHARED_KEY), false);
  assert.equal(m.get(`${SHARED_KEY}:original-v48`), prior);
  assert.equal(JSON.parse(m.get(STORAGE_KEY)).config.retirementAge, 68);
});

test('PL-4.1 · a mixed v47 list remains byte-identical and visible to DL after PL saves or deletes an actuarial scenario', async () => {
  const entries = [{ id: 'foreign', name: 'Isla', stateVersion: 47, config: { commonFund: 1, canonFirstYear: 2034 } },
    { id: 'local', name: 'Reparto a 67', stateVersion: 47, config: { retirementAge: 67 } }];
  const raw = JSON.stringify(entries, null, 2);
  const { storage, m } = browser({ [SHARED_LIBRARY_KEY]: raw });
  const store = await openStore(storage);
  assert.deepEqual(store.getSavedCustomScenarios().map(e => e.id), ['local']);
  assert.equal(store.loadCustomScenario('foreign'), null);
  assert.deepEqual(otherLabNames(storage), ['Isla']);
  const conventional = store.saveCustomScenario('Otro');
  assert.equal(m.get(SHARED_LIBRARY_KEY), raw);
  assert.equal(m.get(`${SHARED_LIBRARY_KEY}:original-v47`), raw);
  assert.equal(store.originalFile(`${SHARED_LIBRARY_KEY}:original-v47`).text, raw);
  assert.deepEqual(JSON.parse(m.get(LIBRARY_KEY)).map(e => e.name), ['Otro', 'Reparto a 67']);
  store.deleteCustomScenario(conventional.id);
  const reopened = await openStore(storage);
  assert.deepEqual(reopened.getSavedCustomScenarios().map(e => e.id), ['local']);
  assert.deepEqual(otherLabNames(storage), ['Isla']);
  assert.ok(m.has(PRESETS_MIGRATED_KEY));
  assert.equal(m.has(`${SHARED_LIBRARY_KEY}:presets-migrated`), false, 'the sibling can still perform its own legacy preset import');
  assert.equal(m.get(SHARED_LIBRARY_KEY), raw);
});

test('un escenario activo reciente incompleto no se rellena ni se sobrescribe al consultar otro año', async () => {
  for (const edit of [
    state => delete state.selectedYear,
    state => { state.selectedYear = 2071; },
    state => delete state.limits,
    state => delete state.limits.minReplacementRate,
    state => delete state.config.retirementAge,
    state => { state.config = { retirementAge: 69 }; }
  ]) {
    const broken = JSON.parse(stateText(STATE_VERSION, 69));
    edit(broken);
    const raw = JSON.stringify(broken, null, 2);
    const { storage, m } = browser({ [STORAGE_KEY]: raw });
    const store = await openStore(storage);
    assert.match(store.stateStorageNotice(), /no puede leer/);
    store.updateScenario({ selectedYear: 2056 });
    assert.equal(store.getState().selectedYear, 2056);
    assert.equal(store.stateSaveFailed(), true);
    assert.equal(m.get(STORAGE_KEY), raw);
  }
});

test('la versión 48 incompleta sigue protegida antes de transferirse y las 48 y 49 válidas se migran', async () => {
  const damaged = JSON.parse(stateText(48, 69));
  delete damaged.limits.maxDebtGDP;
  const raw = JSON.stringify(damaged);
  const { storage, m } = browser({ [SHARED_KEY]: raw });
  const first = await openStore(storage);
  first.updateScenario({ selectedYear: 2056 });
  assert.match(first.stateStorageNotice(), /no puede leer/);
  assert.equal(m.get(SHARED_KEY), raw);
  assert.equal(m.has(STORAGE_KEY), false);

  for (const version of [48, 49]) {
    const input = JSON.parse(stateText(version, 69));
    delete input.config.retro1985;
    if (version === 48) delete input.config.automationSchedule;
    input.limits.minReplacementRate = 39.97;
    const original = JSON.stringify(input);
    const { storage, m } = browser({ [version === 48 ? SHARED_KEY : STORAGE_KEY]: original });
    const store = await openStore(storage);
    assert.equal(store.stateStorageNotice(), '');
    assert.equal(store.getState().selectedYear, 2041);
    store.updateScenario({ selectedYear: 2056 });
    assert.equal(m.get(SHARED_KEY + ':original-v' + version), original);
    const persisted = JSON.parse(m.get(STORAGE_KEY));
    assert.equal(persisted.config.retirementAge, 69);
    assert.deepEqual(persisted.limits, input.limits);
    assert.equal(persisted.selectedYear, 2056);
  }
});

test('4.2.19 conserva los ajustes y la biblioteca del estado 51 con adaptación completa', async () => {
  const { independentAnnuity, annuityRate, spendingAdaptation, ...previous } = DEFAULT_CONFIG;
  const config = { ...previous, closingClause: 'strict', retirementAge: 69 };
  const entry = { id: 'm', name: 'Mi prueba', createdAt: 1, config, limits: DEFAULT_LIMITS,
    selectedYear: 2042, compare: false, stateVersion: 51 };
  const raw = JSON.stringify({ version: 51, calibration: READABLE_CALIBRATIONS[0], config,
    selectedYear: 2039, limits: DEFAULT_LIMITS, saved: [] });
  const library = JSON.stringify([entry]);
  const { storage, m } = browser({ [STORAGE_KEY]: raw, [LIBRARY_KEY]: library });
  const store = await openStore(storage);
  const expected = { ...config, independentAnnuity: 0, annuityRate: .02, spendingAdaptation: 1 };
  assert.deepEqual(store.getState().config, expected);
  assert.equal(store.getState().selectedYear, 2039);
  const [saved] = store.getSavedCustomScenarios({ strict: true });
  assert.equal(saved.name, entry.name);
  assert.equal(saved.selectedYear, 2042);
  assert.deepEqual(saved.config, expected);
  assert.equal(m.get(SHARED_KEY + ':original-v51'), raw);
  assert.equal(m.get(SHARED_LIBRARY_KEY + ':original-v51'), library);
});

test('4.2.20 conserva los ajustes y la biblioteca del estado 52 con tasa vinculada', async () => {
  const { independentAnnuity, annuityRate, ...previous } = DEFAULT_CONFIG;
  const config = { ...previous, closingClause: 'strict', retirementAge: 69, spendingAdaptation: .25 };
  const entry = { id: 'm', name: 'Mi prueba', createdAt: 1, config, limits: DEFAULT_LIMITS,
    selectedYear: 2042, compare: false, stateVersion: 52 };
  const raw = JSON.stringify({ version: 52, calibration: READABLE_CALIBRATIONS[0], config,
    selectedYear: 2039, limits: DEFAULT_LIMITS, saved: [] });
  const library = JSON.stringify([entry]);
  const { storage, m } = browser({ [STORAGE_KEY]: raw, [LIBRARY_KEY]: library });
  const store = await openStore(storage);
  const expected = { ...config, independentAnnuity: 0, annuityRate: .02 };
  assert.deepEqual(store.getState().config, expected);
  assert.equal(store.getState().selectedYear, 2039);
  const [saved] = store.getSavedCustomScenarios({ strict: true });
  assert.equal(saved.name, entry.name);
  assert.equal(saved.selectedYear, 2042);
  assert.deepEqual(saved.config, expected);
  assert.equal(m.get(SHARED_KEY + ':original-v52'), raw);
  assert.equal(m.get(SHARED_LIBRARY_KEY + ':original-v52'), library);
});

test('4.2.21 conserva los ajustes y la biblioteca del estado 53 con las reglas anteriores', async () => {
  const previous = Object.fromEntries(Object.entries(DEFAULT_CONFIG).filter(([k]) => !Object.hasOwn(fundDefaults, k)));
  const config = { ...previous, independentAnnuity: 1, annuityRate: .035, fundedExtraContribution: .02, closingClause: 'strict', retirementAge: 69, spendingAdaptation: .25 };
  const entry = { id: 'm', name: 'Mi prueba', createdAt: 1, config, limits: DEFAULT_LIMITS,
    selectedYear: 2042, compare: false, stateVersion: 53 };
  const raw = JSON.stringify({ version: 53, calibration: READABLE_CALIBRATIONS[0], config,
    selectedYear: 2039, limits: DEFAULT_LIMITS, saved: [] });
  const library = JSON.stringify([entry]);
  const { storage, m } = browser({ [STORAGE_KEY]: raw, [LIBRARY_KEY]: library });
  const store = await openStore(storage);
  const expected = { ...config, ...fundDefaults };
  assert.deepEqual(store.getState().config, expected);
  assert.equal(store.getState().selectedYear, 2039);
  const [saved] = store.getSavedCustomScenarios({ strict: true });
  assert.equal(saved.name, entry.name);
  assert.equal(saved.selectedYear, 2042);
  assert.deepEqual(saved.config, expected);
  assert.equal(m.get(SHARED_KEY + ':original-v53'), raw);
  assert.equal(m.get(SHARED_LIBRARY_KEY + ':original-v53'), library);
});
