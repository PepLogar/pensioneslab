// Shared scenario state for every page. All pages read and write the same
// localStorage key as the expert laboratory, so a change made in one page is
// visible in the others (also across open tabs, through the `storage` event).
// Uses lightweight default-config validation without loading demographic tables
// or legacy v1..v9 simulation models on the main thread.
import {
  DEFAULT_CONFIG,
  validateConfig,
  BASE_YEAR,
  END_YEAR,
  CALIBRATION_ID,
  STATE_VERSION,
  STORAGE_SUFFIX,
  READABLE_CALIBRATIONS,
  STORAGE_CALIBRATION
} from './default-config.js';
import { checkedSqueezePlan, squeezeAfterEdit, editSqueeze } from './squeeze-plan.js';
import { budgetAfterEdit, checkedBudgetPlan } from './budget-plan.js';
import { taxShareForPensions } from './budget-share-rule.js';
import { DEFAULT_LIMITS, validateLimits } from '../sustainability.js';
import { hasFullConfig, readableStateVersion } from './scenario-file-schema.js';
import { configForStateVersion, rawCarriesDemarquia } from '../risk-state-migration.js';
import { describeScenarioStatus, selectSystemPatch, FLAGSHIP_PROGRESSIVE } from './scenario-labels.js';

// The inherited console reads the shared key through version 47. Only Pensiones Lab wrote
// version 48 there. Its own key takes precedence. A failed transfer can be completed later.
const LAST_SHARED_PL_VERSION = 48;
export const SHARED_STORAGE_KEY = `pensiones-lab:${STORAGE_CALIBRATION}${STORAGE_SUFFIX}`;
export const STORAGE_KEY = `pensioneslab:${STORAGE_CALIBRATION}${STORAGE_SUFFIX}`;
const ORIGINAL_STATE_BASE = SHARED_STORAGE_KEY;
import { CUSTOM_PRESETS_KEY, SHARED_LIBRARY_KEY, LIBRARY_LIMIT, LIBRARY_READ_ERROR, freeName, freeId, readLibrary, writeLibrary, libraryEntry, libraryNotice, libraryFile, mergeLibraryFile,
  keepOriginal, readOriginalKey, libraryOriginal } from './scenario-library.js';
export { CUSTOM_PRESETS_KEY };
const clone = value => JSON.parse(JSON.stringify(value));
const listeners = new Set();

function createDefaultState() {
  return {
    version: STATE_VERSION,
    calibration: CALIBRATION_ID,
    config: clone(DEFAULT_CONFIG),
    limits: clone(DEFAULT_LIMITS),
    expert: false, // kept in the stored state for compatibility with pensiones_lab_2; the console does not use it
    selectedYear: Math.min(END_YEAR, 2050), // the console opens on 2050
    saved: []
  };
}

// The longest state load() reads and save() writes (docs/REVISION-ADVERSARIAL-2026-11-24.md, 17): room for the
// scenario and three comparisons with every calendar full (about 70 000 characters).
export const MAX_STATE_CHARS = 200000;

// 3.0-a1 · The open scenario of a browser that comes back from before state 44. A starting system the reader never
// touched is not something saved: it starts in the common world, as every new session does (decision 1A of Pep; «los 5
// sistemas de partida arrancan en el mundo común»). Anything changed, and everything saved by name, keeps its world.
const STARTING_SYSTEMS = ['payg', 'ndc', 'funded', 'mixed', 'progressive', 'mixedGradual'];
const sameSettings = (a, b) => { const keys = new Set([...Object.keys(a), ...Object.keys(b)]); for (const key of keys) if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) return false; return true; };
export function untouchedStartToCommonWorld(config, version) {
  const base = validateConfig(DEFAULT_CONFIG);
  if (!(version < 44) || Number(config.productivityHistoric) !== 1) return config;
  const untouched = STARTING_SYSTEMS.some(key => sameSettings(config, validateConfig({ ...base, ...(key === 'payg' ? {} : selectSystemPatch(key, base, FLAGSHIP_PROGRESSIVE)), productivityHistoric: 1 })));
  return untouched ? validateConfig({ ...config, productivityHistoric: 0 }) : config;
}

export function parseStoredState(raw) { return readStateText(raw).next; }

// The stored state brought to today's meaning (`next`), and the state version it was written with (`from`).
function readStateText(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_STATE_CHARS) throw new Error('Escenario demasiado grande');
  const input = JSON.parse(raw);
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Escenario no válido');
  if (!readableStateVersion(input.version) || !READABLE_CALIBRATIONS.includes(input.calibration)) {
    throw new Error('Versión o calibración distinta');
  }
  const configForVersion = config => configForStateVersion(config, input.version);
  const validYear = Number.isInteger(input.selectedYear) && input.selectedYear >= BASE_YEAR && input.selectedYear <= END_YEAR;
  // PL 4.x always wrote a full active scenario. Check before migration can fill
  // a missing field and let the next year change overwrite the only original.
  if (input.version >= 48 && (!validYear || !hasFullConfig(input.config, input.version)
      || !input.limits || Object.keys(DEFAULT_LIMITS).some(key => !Object.hasOwn(input.limits, key)))) {
    throw new Error('El escenario guardado está incompleto o tiene un año no válido.');
  }
  const selectedYear = validYear ? input.selectedYear : BASE_YEAR;
  const saved = Array.isArray(input.saved)
    ? input.saved.slice(0, 3).map(entry => ({
        id: String(entry.id),
        name: String(entry.name),
        config: clone(validateConfig(configForVersion(entry.config))),
        limits: clone(validateLimits(entry.limits))
      }))
    : [];
  const next = {
    version: STATE_VERSION,
    calibration: CALIBRATION_ID,
    config: clone(untouchedStartToCommonWorld(validateConfig(configForVersion(input.config)), input.version)),
    limits: clone(validateLimits(input.limits)),
    expert: Boolean(input.expert),
    selectedYear,
    saved
  };
  if (input.squeezePlan != null) next.squeezePlan = checkedSqueezePlan(next.config, input.squeezePlan);
  if (input.budgetPlan != null) next.budgetPlan = checkedBudgetPlan(next.config, input.budgetPlan);
  if (input.migration && typeof input.migration === 'object') next.migration = clone(input.migration);
  return { next, from: input.version };
}

// 3.0-f · Where a migrated state came from: the state version it was written with and the key of its original. What
// an earlier record carries stays (the 2.x fields as they are; an earlier { from, original } moves to `earlier`).
function migrationRecord(carried, from, original) {
  const record = carried && typeof carried === 'object' && !Array.isArray(carried) ? clone(carried) : {};
  if (Object.hasOwn(record, 'from')) record.earlier = [...(Array.isArray(record.earlier) ? record.earlier : []), { from: record.from, original: record.original ?? null }];
  return { ...record, from, original };
}

let lastStoredRaw = null;
let pendingSharedRaw = null;
let invalidStoredState = false;
let saveFailed = false;
let readBlocked = false;
let storageConflict = false;
// 3.0-f · The stored text while it is of an older state version: { raw, version, key }. key: where its original is
// kept, byte for byte, or null while it cannot be kept; then save() writes nothing over it.
let olderStored = null;
// What this page opened from an older version, for originalNotice(): the state's { version, key }, and the library's
// (undefined until the library is first read here).
let openedState = null;
let openedLibrary;
let state = load();

// A stored text read here. An older one is kept under its versioned key first (scenario-library.js, keepOriginal), and
// the state says where it came from.
function openStored(raw) {
  olderStored = null;
  if (raw === null) return createDefaultState();
  const { next, from } = readStateText(raw);
  if (!(from < STATE_VERSION)) return next;
  const key = keepOriginal(localStorage, ORIGINAL_STATE_BASE, from, raw);
  olderStored = { raw, version: from, key };
  openedState = { version: from, key, demarquia: rawCarriesDemarquia(raw) };
  return key ? { ...next, migration: migrationRecord(next.migration, from, key) } : next;
}

function load() {
  let own;
  try {
    own = localStorage.getItem(STORAGE_KEY);
    lastStoredRaw = own;
    invalidStoredState = own !== null;
    if (own !== null) {
      const loaded = openStored(own);
      invalidStoredState = false;
      // Recover a split interrupted between persisting our scenario and releasing its former key.
      try {
        const shared = localStorage.getItem(SHARED_STORAGE_KEY);
        const candidate = shared && shared.length <= MAX_STATE_CHARS ? JSON.parse(shared) : null;
        if (candidate?.version === LAST_SHARED_PL_VERSION && READABLE_CALIBRATIONS.includes(candidate.calibration)) {
          pendingSharedRaw = shared;
          releaseShared(own);
        }
      } catch { /* An unreadable shared value stays with its owner. */ }
      return loaded;
    }
  } catch {
    // A failed read is not proof that the key is empty.
    readBlocked = own === undefined;
    return createDefaultState();
  }
  return loadShared();
}

// PL-4.0c · Nothing of our own yet: the shared key, read only. What cannot be read there is not ours to protect, since
// nothing is written over it: the page starts from the default.
function loadShared() {
  try {
    const raw = localStorage.getItem(SHARED_STORAGE_KEY);
    if (raw === null) return openStored(null);
    // State 48 belongs to this application. If incomplete, keep its protection
    // even before the transfer, while older shared scenarios keep their owner.
    const fromPL = raw.length <= MAX_STATE_CHARS && JSON.parse(raw)?.version === LAST_SHARED_PL_VERSION;
    if (fromPL) invalidStoredState = true;
    const loaded = openStored(raw);
    if (fromPL) {
      invalidStoredState = false;
      pendingSharedRaw = raw;
      try {
        if (localStorage.getItem(STORAGE_KEY) === null) {
          localStorage.setItem(STORAGE_KEY, raw);
          lastStoredRaw = raw;
          releaseShared(raw);
        }
      } catch { /* Retry when a later save succeeds. */ }
    }
    return loaded;
  } catch { return createDefaultState(); }
}
// Remove only the value we observed, after verifying the destination. If PL already
// holds a later edit, retain the older bytes separately before releasing the shared key.
function releaseShared(ownRaw) {
  const raw = pendingSharedRaw;
  if (raw === null) return;
  try {
    if (localStorage.getItem(SHARED_STORAGE_KEY) !== raw) { pendingSharedRaw = null; return; }
    if (localStorage.getItem(STORAGE_KEY) !== ownRaw) return;
    if (raw !== ownRaw && !keepOriginal(localStorage, ORIGINAL_STATE_BASE, LAST_SHARED_PL_VERSION, raw)) return;
    if (localStorage.getItem(SHARED_STORAGE_KEY) === raw) localStorage.removeItem(SHARED_STORAGE_KEY);
    pendingSharedRaw = null;
  } catch { /* A verified copy or the shared value still exists. Keep the retry pending. */ }
}

function save() {
  // PL-4.0c · What is not written lasts only while the page is open: the header bar and the console say so.
  if (invalidStoredState || readBlocked || storageConflict) { saveFailed = true; return; }
  try {
    // 3.0-f · An older stored text is replaced only once its original is kept. A copy that could not be written is
    // tried again here; until it is, the change lasts only while the page is open.
    if (olderStored && !olderStored.key) {
      const key = keepOriginal(localStorage, ORIGINAL_STATE_BASE, olderStored.version, olderStored.raw);
      if (!key) { saveFailed = true; return; }
      olderStored.key = key;
      openedState = { ...openedState, version: olderStored.version, key };
      state = { ...state, migration: migrationRecord(state.migration, olderStored.version, key) };
    }
    const raw = JSON.stringify(state);
    // What load() would refuse is not written: the header bar says the change lasts only while the page is open.
    if (raw.length > MAX_STATE_CHARS) { saveFailed = true; return; }
    localStorage.setItem(STORAGE_KEY, raw);
    lastStoredRaw = raw;
    olderStored = null;
    releaseShared(raw);
    saveFailed = false;
  }
  catch { saveFailed = true; /* The page still works without storage; the header bar says so. */ }
}

/** Changes that have not reached storage, or a protected original that must not be overwritten. */
export function stateSaveFailed() { return saveFailed || invalidStoredState || readBlocked || storageConflict; }

export function stateStorageNotice() {
  if (storageConflict) return 'Otra pestaña ha cambiado el escenario mientras había ajustes sin guardar. Descarga esta copia antes de recargar para abrir la otra.';
  if (readBlocked) return 'El navegador impide leer el escenario guardado. Los cambios de esta pestaña son temporales.';
  if (invalidStoredState) return 'Esta versión no puede leer el escenario guardado. Se conserva el original. Los cambios de esta pestaña son temporales.';
  if (saveFailed) return 'No se ha podido guardar el escenario en este navegador. Los cambios se perderán al recargar o cerrar la pestaña.';
  return '';
}

// An edit can beat the queued storage event. Read and adopt together so even
// an early read invalidates stale undo snapshots, exactly once per external edit.
function currentStateForEdit() {
  let raw;
  try { raw = localStorage.getItem(STORAGE_KEY); }
  catch {
    if (!readBlocked) { readBlocked = true; emit(); }
    return state;
  }
  const recovered = readBlocked;
  readBlocked = false;
  if (raw === lastStoredRaw || storageConflict) {
    if (recovered) emit();
    return state;
  }
  // An unsaved local edit and a new remote value both need to survive.
  if (saveFailed) {
    storageConflict = true;
    emit();
    return state;
  }
  lastStoredRaw = raw;
  let loaded;
  try { loaded = openStored(raw); }
  catch {
    invalidStoredState = true;
    emit();
    return state;
  }
  const externalEdit = !sameSettings(state.config, loaded.config) || !sameSettings(state.limits, loaded.limits)
    || !sameSettings(state.squeezePlan ?? {}, loaded.squeezePlan ?? {})
    || !sameSettings(state.budgetPlan ?? {}, loaded.budgetPlan ?? {});
  const refresh = externalEdit || invalidStoredState || recovered || !sameSettings(state.saved, loaded.saved);
  invalidStoredState = false;
  // A new page restores the persisted year. Open pages browse years independently.
  state = { ...loaded, selectedYear: state.selectedYear };
  if (refresh) emit(externalEdit);
  return state;
}

function emit(externalEdit = false) { for (const listener of listeners) listener(state, { externalEdit }); }

export function getState() { return state; }

/** The scenario as stored now: the Laboratorio writes it from the same tab, which sends no storage event. */
export function readCurrentState() { return currentStateForEdit(); }

/** Applies a partial config patch (validated) and/or a new year. */
export function updateScenario({ config = null, selectedYear = null, limits = null, budgetPlan, squeezePlan, editedDestination = false } = {}) {
  const before = currentStateForEdit();
  const next = { ...before };
  if (config) {
    const settings = validateConfig({ ...before.config, ...config });
    // The calendar can also reactivate the marginal rate on an existing VAT
    // row. Moving another active policy into 2027 keeps its own destination.
    let priorPlan = before.squeezePlan;
    if (priorPlan?.pausedIrpfPensionShare && squeezePlan === undefined) {
      const row = settings.fiscalRescues.find(r => r.year === 2027);
      if (editedDestination) {
        const { pausedIrpfPensionShare, ...fields } = priorPlan;
        priorPlan = fields.irpfThreshold != null ? fields : null;
      } else if (row?.irpfExtraPoints && !row.irpfPensionShare
          && before.config.fiscalRescues.some(r => r.year === 2027 && !r.irpfExtraPoints)) {
        row.irpfPensionShare = priorPlan.pausedIrpfPensionShare;
      }
    }
    const manual = settings.pensionBudgetShare !== before.config.pensionBudgetShare
      && taxShareForPensions(before.config) === taxShareForPensions(settings);
    const edit = budgetPlan === undefined ? budgetAfterEdit(before.config, settings, before.budgetPlan, manual)
      : { config: settings, budgetPlan: checkedBudgetPlan(settings, budgetPlan) };
    const squeeze = squeezePlan != null ? editSqueeze(before, edit.config, squeezePlan)
      : { config: edit.config, plan: squeezePlan === null ? null : squeezeAfterEdit(edit.config, priorPlan, before.config) };
    next.config = squeeze.config;
    if (squeeze.plan) next.squeezePlan = squeeze.plan;
    else delete next.squeezePlan;
    if (edit.budgetPlan) next.budgetPlan = edit.budgetPlan;
    else delete next.budgetPlan;
  }
  // Your limits (the console's «Límites» tab): checked as the saved scenarios are.
  if (limits) next.limits = validateLimits({ ...next.limits, ...limits });
  if (Number.isInteger(selectedYear) && selectedYear >= BASE_YEAR && selectedYear <= END_YEAR) {
    next.selectedYear = selectedYear;
  }
  state = next;
  save();
  emit();
}

/** Replaces the whole config (reset, import, link, undo); limits and year only when given. */
export function replaceConfig(config, { selectedYear = null, limits = null, budgetPlan = null, squeezePlan = null } = {}) {
  const next = {
    ...currentStateForEdit(),
    config: validateConfig(config),
    ...(limits ? { limits: validateLimits(limits) } : {}),
    ...(Number.isInteger(selectedYear) && selectedYear >= BASE_YEAR && selectedYear <= END_YEAR ? { selectedYear } : {})
  };
  if (squeezePlan != null) next.squeezePlan = checkedSqueezePlan(next.config, squeezePlan);
  else delete next.squeezePlan;
  if (budgetPlan) next.budgetPlan = checkedBudgetPlan(next.config, budgetPlan);
  else delete next.budgetPlan;
  state = next;
  save();
  emit();
}

/** Restores the exact Spain 2026 origin configuration and base year across the app. */
export function resetToOrigin() {
  replaceConfig(DEFAULT_CONFIG, { selectedYear: BASE_YEAR });
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent('scenario-reset-origin'));
  }
}

/** Reads «Mis escenarios», the one library of saved scenarios (src/shared/scenario-library.js). */
// Charts and reports can omit the list. A failed read must never become the input of an edit.
export function getSavedCustomScenarios({ strict = false } = {}) {
  try {
    libraryOpened(true);
    return readLibrary(localStorage);
  } catch {
    if (strict) throw new Error(LIBRARY_READ_ERROR);
    return [];
  }
}

/** What the reader should know about saved entries this version cannot read, or null. */
export function savedLibraryNotice() {
  try { return libraryNotice(localStorage); } catch { return LIBRARY_READ_ERROR; }
}

// 3.0-f · The first reading of the library here: when entries of an older state are in it, its original is kept
// now (writeLibrary checks it again before every write).
function libraryOpened(strict = false) {
  if (openedLibrary === undefined) {
    try {
      openedLibrary = libraryOriginal(localStorage);
    } catch {
      if (strict) throw new Error(LIBRARY_READ_ERROR);
      return null; // Leave it unopened so a later read can still protect the original.
    }
  }
  return openedLibrary;
}

// Throws when the list could not be written (src/shared/scenario-library.js says why):
// the reader is told, never shown «Guardado».
function writeSavedCustomScenarios(list) {
  // An original that could not be kept when the library was read is tried again; writeLibrary refuses without it.
  try {
    if (libraryOpened(true)?.key === null) openedLibrary = libraryOriginal(localStorage) ?? openedLibrary;
  } catch { throw new Error(LIBRARY_READ_ERROR); }
  writeLibrary(list, localStorage);
}

// 3.0-f · The originals kept in this browser, the reader's way back to them, and what to tell them.
const ORIGINAL_BASES = Object.freeze([['state', ORIGINAL_STATE_BASE], ['library', SHARED_LIBRARY_KEY]]);
const ORIGINAL_TEXT = Object.freeze({
  state: v => `Tu escenario venía de una versión anterior (estado ${v}). Se ha abierto con los cambios de esta versión. Su original se guarda aparte, sin tocar. Puedes descargarlo y volver a abrirlo con «Importar».`,
  stateBlocked: v => `Tu escenario venía de una versión anterior (estado ${v}). Se ha abierto con los cambios de esta versión. Su original no se ha podido guardar aparte: el almacenamiento está lleno o bloqueado. Para no perderlo, no se escribe nada encima. Tus cambios duran solo mientras la página esté abierta.`,
  library: v => `Tus escenarios guardados venían de una versión anterior (estado ${v}). Se han abierto con los cambios de esta versión. Su lista original se guarda aparte, sin tocar. Puedes descargarla y volver a abrirla con «Importar».`,
  libraryBlocked: v => `Tus escenarios guardados venían de una versión anterior (estado ${v}). Se han abierto con los cambios de esta versión. Su lista original no se ha podido guardar aparte: el almacenamiento está lleno o bloqueado. Para no perderla, no se escribe nada encima. Mientras tanto, la lista no se puede cambiar.`,
  both: versions => `Tu escenario y tus escenarios guardados venían de una versión anterior (${versions}). Se han abierto con los cambios de esta versión. Sus originales se guardan aparte, sin tocar. Puedes descargarlos y volver a abrirlos con «Importar».`,
  // PL-4.0 (state 48): what was of Demarquía is not here any more; its original is, whole.
  demarquia: 'Lo guardado usaba Demarquía, que ya no forma parte de Pensiones Lab: aquí se abre sin ella, como Reparto de hoy. Su original, con Demarquía, se conserva intacto: descárgalo y ábrelo en Demarquía Lab.'
});

/**
 * The originals kept in this browser: [{ kind: 'state' | 'library', version, key, chars, opened }], the state's first,
 * each by version. `opened`: the original of what this page opened from an older version (originalNotice speaks of it).
 */
export function storedOriginals() {
  libraryOpened();
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      for (const [kind, base] of ORIGINAL_BASES) {
        const named = readOriginalKey(base, key);
        if (named) out.push({ kind, ...named, key, chars: localStorage.getItem(key)?.length ?? 0 });
      }
    }
  } catch { return []; }
  const opened = new Set([openedState?.key, openedLibrary?.key].filter(Boolean));
  return out.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'state' ? -1 : 1) || a.version - b.version || a.slot - b.slot)
    .map(({ slot, ...entry }) => ({ ...entry, opened: opened.has(entry.key) }));
}

/** One kept original as a file: { name, text }, its stored text as it was; null when there is none under that key. */
export function originalFile(key) {
  const found = storedOriginals().find(entry => entry.key === key);
  if (!found) return null;
  let text = null;
  try { text = localStorage.getItem(key); } catch { text = null; }
  if (text === null) return null;
  const { slot } = readOriginalKey(found.kind === 'state' ? ORIGINAL_STATE_BASE : SHARED_LIBRARY_KEY, key);
  return { name: `pensiones-lab-original-${found.kind === 'state' ? 'estado' : 'mis-escenarios-estado'}-${found.version}${slot > 1 ? `-${slot}` : ''}.json`, text };
}

/** What the reader should know when this page opened a scenario or a library of an older version, or null. */
export function originalNotice() {
  const opened = openedState, library = libraryOpened();
  const demarquia = opened?.demarquia ? ` ${ORIGINAL_TEXT.demarquia}` : '';
  if (opened?.key && library?.key) {
    const versions = [...new Set([opened.version, library.version])].sort((a, b) => a - b);
    return ORIGINAL_TEXT.both(versions.length === 1 ? `estado ${versions[0]}` : `estados ${versions.join(' y ')}`) + demarquia;
  }
  const parts = [
    opened && (opened.key ? ORIGINAL_TEXT.state : ORIGINAL_TEXT.stateBlocked)(opened.version),
    library && (library.key ? ORIGINAL_TEXT.library : ORIGINAL_TEXT.libraryBlocked)(library.version)
  ].filter(Boolean);
  return parts.length ? parts.join(' ') + demarquia : null;
}

// The Laboratorio comparison table shows the entries marked «comparar» (at most 3);
// without marks, the 3 most recent, as before 1.42.
function savedForComparison(list) {
  const marked = list.filter(item => item.compare);
  return (marked.length ? marked : list).slice(0, 3).map((item, idx) => ({
    id: String(idx + 1), name: item.name, config: clone(item.config), limits: clone(item.limits)
  }));
}

/** Only a name typed explicitly may replace an existing scenario. */
export function saveCustomScenario(name = '', customConfig = null, { compare = false, selectedYear = state.selectedYear, trial } = {}) {
  const targetConfig = validateConfig(customConfig ?? currentStateForEdit().config);
  const currentList = getSavedCustomScenarios({ strict: true });
  const explicit = typeof name === 'string' ? name.trim().slice(0, 60) : '';
  const finalName = explicit || freeName(currentList, describeScenarioStatus(targetConfig, DEFAULT_CONFIG).suggestedName || 'Mi ajuste personalizado');
  const existingIdx = explicit ? currentList.findIndex(item => item.name.toLowerCase() === explicit.toLowerCase()) : -1;
  if (existingIdx < 0 && currentList.length >= LIBRARY_LIMIT) throw new Error(`Tienes ${LIBRARY_LIMIT} escenarios guardados. Borra uno antes de guardar otro.`);
  const entry = libraryEntry({
    id: existingIdx >= 0 ? currentList[existingIdx].id : freeId(currentList, String(Date.now())),
    name: finalName,
    createdAt: Date.now(),
    config: targetConfig,
    ...(!customConfig && state.squeezePlan ? { squeezePlan: state.squeezePlan } : {}),
    ...(!customConfig && state.budgetPlan ? { budgetPlan: state.budgetPlan } : {}),
    limits: state.limits,
    selectedYear, trial,
    compare: compare || (existingIdx >= 0 && currentList[existingIdx].compare),
    stateVersion: STATE_VERSION
  });
  if (existingIdx >= 0) currentList[existingIdx] = entry;
  else currentList.unshift(entry);
  writeSavedCustomScenarios(currentList);
  state = { ...currentStateForEdit(), saved: savedForComparison(currentList) };
  save();
  emit();
  return entry;
}

/** Loads a previously saved custom scenario by id: config, limits and year, as the Laboratorio's panel does. */
export function loadCustomScenario(id) {
  const list = getSavedCustomScenarios({ strict: true });
  const found = list.find(item => item.id === String(id));
  if (!found) return null;
  state = {
    ...currentStateForEdit(),
    config: validateConfig(found.config),
    limits: validateLimits(found.limits ?? state.limits),
    selectedYear: found.selectedYear
  };
  if (found.squeezePlan) state.squeezePlan = clone(found.squeezePlan);
  else delete state.squeezePlan;
  if (found.budgetPlan) state.budgetPlan = clone(found.budgetPlan);
  else delete state.budgetPlan;
  save();
  emit();
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent('scenario-preset-loaded', { detail: found }));
  }
  return found;
}

/** «Mis escenarios» as a file to download (8/11/2026). */
export function exportSavedScenarios(about = null) {
  return libraryFile(getSavedCustomScenarios({ strict: true }), about);
}

/** Adds a file's scenarios to «Mis escenarios»; returns how many were added, repeated or left out. */
export function importSavedScenarios(file, reviewedList = null) {
  const current = getSavedCustomScenarios({ strict: true });
  if (reviewedList && JSON.stringify(current) !== JSON.stringify(reviewedList)) {
    throw new Error('Los guardados han cambiado durante la revisión. Vuelve a abrir el archivo.');
  }
  const merged = mergeLibraryFile(current, file);
  if (!merged.added) return merged;
  // Restoring the library must not persist the active tab's year or edits.
  writeSavedCustomScenarios(merged.list);
  emit();
  return merged;
}

/** Deletes a saved custom scenario by id from browser localStorage. */
export function deleteCustomScenario(id) {
  const list = getSavedCustomScenarios({ strict: true }).filter(item => item.id !== String(id));
  writeSavedCustomScenarios(list);
  state = { ...currentStateForEdit(), saved: savedForComparison(list) };
  save();
  emit();
}

/** Applies a list change made elsewhere (Laboratorio panel) and syncs the comparison table. */
export function replaceSavedCustomScenarios(list) {
  writeSavedCustomScenarios(list);
  state = { ...currentStateForEdit(), saved: savedForComparison(getSavedCustomScenarios()) };
  save();
  emit();
}

/** A report can use a saved name only when its whole snapshot identifies one entry. */
export function findMatchingSavedScenario(config = state.config, { limits, selectedYear, budgetPlan, squeezePlan } = state) {
  if (!config) return null;
  const targetJson = JSON.stringify(validateConfig(config));
  const targetLimits = validateLimits(limits);
  const matches = getSavedCustomScenarios().filter(item =>
    sameSettings(item.squeezePlan ?? {}, squeezePlan ?? {}) &&
    sameSettings(item.budgetPlan ?? {}, budgetPlan ?? {}) &&
    item.selectedYear === selectedYear && sameSettings(item.limits, targetLimits) && JSON.stringify(item.config) === targetJson);
  return matches.length === 1 ? matches[0] : null;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

window.addEventListener('storage', event => {
  if (event.key === CUSTOM_PRESETS_KEY || event.key === SHARED_LIBRARY_KEY) {
    emit();
    return;
  }
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  currentStateForEdit();
  if (event.key === null) emit(); // localStorage.clear() also removes the library.
});
