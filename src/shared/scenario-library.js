// One library of saved scenarios: «Mis escenarios» (docs/DISENO-BIBLIOTECA-ESCENARIOS.md).
// The header bar, Experimentos, Soluciones and, since 1.42, the Laboratorio's
// preset panel and its «Guardar para comparar» all read and write this list.
// PL-4.1 keeps a private list, falling back to the original shared list until its first
// write. The sibling can still read the shared bytes. Each app tracks its own preset import.
// Kept light on purpose: it loads on every page, so it validates with the default
// config only and never imports the full model (src/scenario-presets.js does).
import { validateConfig, BASE_YEAR, END_YEAR, CALIBRATION_ID, STORAGE_SUFFIX, STATE_VERSION, READABLE_CALIBRATIONS, STORAGE_CALIBRATION } from './default-config.js';
import { isReferenceProfile } from '../domain/reference-profiles.js';
import { checkedSqueezePlan } from './squeeze-plan.js';
import { checkedBudgetPlan } from './budget-plan.js';
import { hasFullConfig, readableStateVersion } from './scenario-file-schema.js';
import { DEFAULT_LIMITS, validateLimits } from '../sustainability.js';
import { preserveLegacyRiskConfig, preserveLegacyRelayConfig, keepClosingClauseOff, configForStateVersion, carriesDemarquia } from '../risk-state-migration.js';

export const SHARED_LIBRARY_KEY = `pensiones-lab:${STORAGE_CALIBRATION}:custom-presets-v1`;
export const CUSTOM_PRESETS_KEY = `pensioneslab:${STORAGE_CALIBRATION}:custom-presets-v1`;
export const LIBRARY_KEY = CUSTOM_PRESETS_KEY;
// Same key as src/scenario-presets.js (checked by tests/round-23.test.mjs).
export const LEGACY_PRESET_KEY = `pensiones-lab:${STORAGE_CALIBRATION}${STORAGE_SUFFIX}:presets-v1`;
export const LIBRARY_LIMIT = 30;
export const PRESETS_MIGRATED_KEY = `${LIBRARY_KEY}:presets-migrated`;
const SHARED_PRESETS_MIGRATED_KEY = `${SHARED_LIBRARY_KEY}:presets-migrated`;
const clone = value => JSON.parse(JSON.stringify(value));

/** The sentence for a file or an entry of a later version, in the words of a shared link of one (src/shared/share-link.js). */
const laterVersion = version => `Es de una versión del simulador posterior a esta (estado ${String(version).slice(0, 12)}; esta lee hasta el ${STATE_VERSION}): no se carga para no cambiar lo que significa.`;

/**
 * A checked entry: config and limits validated, a year inside the horizon. One stamped by a later
 * version is not read: its settings mean what that version meant, and stamping it as this one's
 * would make the later version migrate it again (docs/REVISION-ESTADO-ACTUAL-2026-11-13.md, 2).
 * The stored library keeps it as it is (readStored: `foreign`), and a file skips it.
 */
export function libraryEntry(entry) {
  if (Number(entry.stateVersion) > STATE_VERSION) throw new Error(laterVersion(entry.stateVersion));
  const year = Number(entry.selectedYear);
  const result = {
    id: String(entry.id),
    name: String(entry.name || 'Mi escenario').trim().slice(0, 60) || 'Mi escenario',
    ...(typeof entry.importedName === 'string' && entry.importedName.trim() ? { importedName: entry.importedName.trim().slice(0, 60) } : {}),
    createdAt: Number(entry.createdAt) || 0,
    // The one chain of migrations (configForStateVersion, src/risk-state-migration.js), as for the browser state,
    // JSON copies and Excel: until 24/11/2026 this list had its own copy, stuck at state 32, so entries saved
    // before 1.67–1.69 kept the old defaults (docs/REVISION-ADVERSARIAL-2026-11-24.md, 14). The stamp began at
    // state 24 (1.51): an entry without it is from 23 or before. Entries saved before 1.46 have no closing clause
    // and keep it off; the legacy risk and relay guards only add keys that are missing.
    config: clone(validateConfig(configForStateVersion(keepClosingClauseOff(preserveLegacyRelayConfig(preserveLegacyRiskConfig(entry.config))), entryStateVersion(entry)))),
    limits: clone(validateLimits(entry.limits ?? DEFAULT_LIMITS)),
    selectedYear: Number.isInteger(year) && year >= BASE_YEAR && year <= END_YEAR ? year : BASE_YEAR,
    ...(entry.trial && typeof entry.trial.position==='string' && /^[CM][0-9-]+$/.test(entry.trial.position)
      ? {trial:Object.fromEntries(['position','source','reference','method','floor','centile'].map(k=>[k,entry.trial[k]]).filter(([,v])=>Number.isFinite(v)||v===null||typeof v==='string'&&/^[A-Za-z0-9.\-]{1,60}$/.test(v)))} : {}),
    compare: entry.compare === true,
    stateVersion: STATE_VERSION
  };
  if (entry.squeezePlan != null) result.squeezePlan = checkedSqueezePlan(result.config, entry.squeezePlan);
  if (entry.budgetPlan != null) result.budgetPlan = checkedBudgetPlan(result.config, entry.budgetPlan);
  return result;
}

/** The state an entry was saved with: its stamp, or 23 when it has none (stamped since state 24). */
const entryStateVersion = entry => Number.isFinite(Number(entry.stateVersion)) && entry.stateVersion !== null && entry.stateVersion !== '' ? Number(entry.stateVersion) : 23;

/** Name not used yet in the list: «X», «X (2)», «X (3)»… */
export function freeName(list, name, exceptId = null, reserved = null) {
  const taken = new Set(list.filter(e => e.id !== exceptId).map(e => e.name.toLocaleLowerCase('es')));
  const base = String(name).trim().slice(0, 60) || 'Mi escenario';
  if (!taken.has(base.toLocaleLowerCase('es'))) return base;
  for (let n = 2; ; n++) {
    const suffix = ` (${n})`;
    const candidate = base.slice(0, 60 - suffix.length) + suffix;
    const key = candidate.toLocaleLowerCase('es');
    if (!taken.has(key) && !reserved?.has(key)) return candidate;
  }
}

// The console reserves an empty id for «Elegir…» and ref: for the institutional
// profiles. A file cannot occupy those options. Keep every other first id.
export function freeId(list, base, reserved = null) {
  const taken = new Set(list.map(e => e.id));
  const value = String(base ?? '').trim();
  const valid = value && !isReferenceProfile(value);
  if (valid && !taken.has(value)) return value;
  const stem = valid ? value : 'guardado';
  for (let n = valid ? 2 : 1; ; n++) {
    const id = n === 1 ? stem : `${stem}-${n}`;
    if (!taken.has(id) && !reserved?.has(id)) return id;
  }
}

// Repair in memory on read. Do not write just because an old id needs an alias.
function safeIds(list) {
  const reserved = new Set(list.map(e => String(e.id ?? '').trim()));
  return list.reduce((out, entry) => {
    const id = freeId(out, entry.id, reserved);
    out.push(id === entry.id ? entry : { ...entry, id });
    return out;
  }, []);
}

/** What the import says of the scenarios it leaves for Demarquía Lab (PL-4.0b). */
export const otherLabNote = n => (n ? ` No se añaden ${n} con Demarquía, que ya no forma parte de Pensiones Lab: ábrelos en Demarquía Lab. El archivo sigue intacto.` : '');

export const LIBRARY_FILE_KIND = 'pensiones-lab-mis-escenarios';
export const LIBRARY_FILE_FORMAT = 1;

/** «Mis escenarios» as a file: each entry with its state version, so a later version can migrate it. */
export function libraryFile(list, about = null) {
  return { format: LIBRARY_FILE_FORMAT, kind: LIBRARY_FILE_KIND, calibration: CALIBRATION_ID, stateVersion: STATE_VERSION,
    ...(about ? { about } : {}), scenarios: list };
}

/**
 * The original pre-split list is an array. A library file also stamps the
 * collection, while a list of individual JSON exports stamps each snapshot.
 * A bad individual stamp must never fall back to the legacy migration.
 */
function checkEnvelope(file) {
  if (Array.isArray(file)) return file;
  if (file?.kind !== LIBRARY_FILE_KIND || file.format !== LIBRARY_FILE_FORMAT || !Array.isArray(file.scenarios)) {
    throw new Error('No es un archivo de «Mis escenarios» de Pensiones Lab.');
  }
  if (!READABLE_CALIBRATIONS.includes(file.calibration)) throw new Error(`Es de otra base de datos (${String(file.calibration).slice(0, 60)}). Esta versión usa ${CALIBRATION_ID}.`);
  if (file.stateVersion > STATE_VERSION) throw new Error(laterVersion(file.stateVersion));
  if (!readableStateVersion(file.stateVersion)) throw new Error('La versión de la biblioteca no es compatible.');
  return file.scenarios;
}

// A stamped individual file must mean the same thing on its own and in a list.
// Legacy individual exports lack kind. A conflicting stamp is never a loose patch.
export function checkScenarioStamp(raw) {
  if (Object.hasOwn(raw, 'kind') && raw.kind !== 'pensiones-lab-escenario') throw new Error('Formato de escenario desconocido.');
  if (Object.hasOwn(raw, 'stateVersion') && raw.version !== raw.stateVersion) throw new Error('Versiones contradictorias en la copia del escenario.');
  if (!READABLE_CALIBRATIONS.includes(raw.calibration)) {
    throw new Error(`Es de otra base de datos («${String(raw.calibration ?? 'sin base').slice(0, 60)}»). Se conserva el escenario abierto.`);
  }
  if (!readableStateVersion(raw.version)) throw new Error('Versión incompatible del escenario.');
}

// Files and local entries must pass the same checks before migration fills defaults.
// Only entries without a stamp (before state 24) inherit the legacy version.
function readSnapshot(raw, index, libraryVersion) {
  if (!raw?.config || typeof raw.config !== 'object' || Array.isArray(raw.config) || !Object.keys(raw.config).length) {
    throw new Error('Falta la configuración.');
  }
  const individual = 'version' in raw || 'calibration' in raw || 'kind' in raw;
  if (individual) checkScenarioStamp(raw);
  const version = individual ? raw.version : (raw.stateVersion === undefined ? libraryVersion : raw.stateVersion);
  if (!individual && version !== undefined && !readableStateVersion(version)) throw new Error('Versión incompatible.');
  if (raw.selectedYear !== undefined && (!Number.isInteger(raw.selectedYear) || raw.selectedYear < BASE_YEAR || raw.selectedYear > END_YEAR)) {
    throw new Error('Año fuera del intervalo permitido.');
  }
  // An individual patch depends on the active settings. It cannot safely
  // become a standalone snapshot by filling the gaps with today's defaults.
  if ((individual || version >= 48) && !hasFullConfig(raw.config, version)) throw new Error('Copia incompleta. Revisa los ajustes sueltos por separado.');
  if ((individual || version >= 48) && (raw.selectedYear == null || !raw.limits || Object.keys(DEFAULT_LIMITS).some(k => !Object.hasOwn(raw.limits, k)))) {
    throw new Error('Faltan el año o los límites de la copia.');
  }
  const entry = { ...raw, id: raw.id ?? `import-${index + 1}`, stateVersion: version };
  if (individual) {
    entry.config = validateConfig(configForStateVersion(raw.config, version));
    entry.stateVersion = STATE_VERSION;
  }
  return libraryEntry(entry);
}

const stable = v => Array.isArray(v) ? v.map(stable) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort().map(k => [k, stable(v[k])])) : v;
const snapshotKey = (e, name = e.name) => JSON.stringify([name.toLocaleLowerCase('es'), e.selectedYear, stable(e.limits), stable(e.config), stable(e.budgetPlan ?? null), stable(e.squeezePlan ?? null), stable(e.trial ?? null)]);

export function mergeLibraryFile(list, file) {
  const sources = checkEnvelope(file).map((raw, index) => {
    const name = String(raw?.name || `Entrada ${index + 1}`).trim().slice(0, 60);
    if (carriesDemarquia(raw?.config)) return { name, other: true, reason: 'Abrir en Demarquía Lab.' };
    try { return { name, entry: readSnapshot(raw, index, file.stateVersion) }; }
    catch (error) { return { name, reason: error.message || 'Entrada no válida.' }; }
  });
  // Match explicit names first. A renamed entry can stand for its source name
  // on reimport only if the file is not also restoring the renamed entry itself.
  // A suffix generated for A must not take A (2) away from another incoming entry.
  const incoming = new Set(), reserved = new Set();
  for (const { entry } of sources) if (entry) {
    incoming.add(snapshotKey(entry));
    reserved.add(entry.name.toLocaleLowerCase('es'));
  }
  const reservedIds = new Set(sources.map(s => s.entry?.id?.trim()));
  const out = safeIds(list), keys = new Set(), rows = [];
  for (const saved of list) {
    const key = snapshotKey(saved);
    keys.add(key);
    if (saved.importedName && !incoming.has(key)) keys.add(snapshotKey(saved, saved.importedName));
  }
  let added = 0, repeated = 0, skipped = 0, otherLab = 0;
  for (const { name, entry, reason, other } of sources) {
    if (!entry) {
      if (other) otherLab++; else skipped++;
      rows.push({ name, reason });
      continue;
    }
    const key = snapshotKey(entry);
    if (keys.has(key)) {
      repeated++;
      rows.push({ name, entry, reason: 'Ya guardado.' });
      continue;
    }
    if (out.length >= LIBRARY_LIMIT) {
      skipped++;
      rows.push({ name, entry, reason: `No cabe. Máximo de ${LIBRARY_LIMIT} guardados.` });
      continue;
    }
    const display = freeName(out, entry.name, null, reserved);
    const next = { ...entry, id: freeId(out, entry.id, reservedIds), name: display };
    if (display !== entry.name) next.importedName = entry.name;
    out.push(next);
    keys.add(key);
    rows.push({ name: entry.name, entry: next });
    added++;
  }
  return { list: out, rows, added, repeated, skipped, otherLab };
}

/** Laboratorio presets merged after the existing entries, keeping both on a name clash. */
export function mergePresets(list, presets) {
  const out = [...list], matched = new Set();
  for (const preset of presets) {
    if (out.length >= LIBRARY_LIMIT) break;
    const source = `preset-${preset.id}`;
    // A previous write may have saved the list but not the completion marker.
    // Reproduce the generated id and name (including collision suffixes) without
    // this candidate. Match each original once. Never deduplicate the list itself.
    const copy = list.find(saved => {
      if (matched.has(saved) || saved.createdAt !== 0 || !saved.id.startsWith(source.trim())
          || saved.compare !== (preset.compare === true)) return false;
      const others = list.filter(entry => entry !== saved);
      return saved.id === freeId(others, source) && saved.name === freeName(others, preset.name)
        && snapshotKey(saved) === snapshotKey(preset, saved.name);
    });
    if (copy) matched.add(copy);
    else out.push(libraryEntry({ ...preset, id: freeId(out, source), name: freeName(out, preset.name), createdAt: 0 }));
  }
  return out;
}

// What this version can read of the stored library. `foreign`: entries it cannot validate
// (damaged, or written by a newer version), kept as stored. `damaged`: the stored text when
// it is not a list at all. `older`: the stamps of the entries it reads that an older state wrote
// (a write restamps them); `raw`: the stored text.
function readStored(storage) {
  const raw = storage.getItem(LIBRARY_KEY) ?? storage.getItem(SHARED_LIBRARY_KEY);
  const out = { list: [], foreign: [], damaged: null, older: [], raw };
  if (raw === null) return out;
  let parsed;
  try { parsed = JSON.parse(raw); } catch { parsed = null; }
  if (!Array.isArray(parsed)) return { ...out, damaged: raw };
  for (const [index, entry] of parsed.entries()) {
    try {
      if (!carriesDemarquia(entry?.config)) out.list.push(readSnapshot(entry, index));
      if (entryStateVersion(entry) < STATE_VERSION) out.older.push(entryStateVersion(entry));
    } catch { out.foreign.push(entry); }
  }
  return out;
}

// 3.0-f · The original of a stored text that this version migrates (the browser state, the library): kept byte for
// byte under `${base}:original-v${version}`, or «-2»…«-5» when another text of that version holds the key, before
// anything is written over it. A copy is never written over; with no copy, nothing replaces the original
// (Mesa 007, closure §2.7; audit of 3.0-e, §5).
const ORIGINAL_SLOTS = 5;
export const originalKey = (base, version, slot = 1) => `${base}:original-v${version}${slot > 1 ? `-${slot}` : ''}`;

/** The version and slot of a key written by keepOriginal for `base`, or null. */
export function readOriginalKey(base, key) {
  const prefix = `${base}:original-v`;
  const match = typeof key === 'string' && key.startsWith(prefix) ? /^(\d+)(?:-(\d+))?$/.exec(key.slice(prefix.length)) : null;
  return match ? { version: Number(match[1]), slot: Number(match[2] ?? 1) } : null;
}

/** Keeps `raw` as the original of `version`; returns its key, or null when the storage is full or blocked. */
export function keepOriginal(storage, base, version, raw) {
  try {
    for (let slot = 1; slot <= ORIGINAL_SLOTS; slot++) {
      const key = originalKey(base, version, slot), held = storage.getItem(key);
      if (held === raw) return key;
      if (held === null) { storage.setItem(key, raw); return key; }
    }
  } catch { /* full or blocked */ }
  return null;
}

// The version an older list is named after: its oldest stamp.
const oldestStamp = older => Math.max(0, Math.floor(Math.min(...older)));

/**
 * The library's original when it holds entries an older state wrote: { version, key }, key null while it cannot be
 * kept (then writeLibrary refuses to write); null when nothing in it is older. Keeps it now if it is not kept yet.
 */
export function libraryOriginal(storage = globalThis.localStorage) {
  const { older, raw } = readStored(storage);
  if (!older.length) return null;
  const version = oldestStamp(older);
  return { version, key: keepOriginal(storage, SHARED_LIBRARY_KEY, version, raw) };
}

// A library that is not a list is copied here before anything is written over it, one
// slot per distinct text; the copies are never overwritten (A07, docs/CAMBIOS.md).
export const LIBRARY_BACKUP_KEY = `${SHARED_LIBRARY_KEY}:unreadable`;
const BACKUP_SLOTS = Object.freeze([1, 2, 3, 4, 5].map(n => n === 1 ? LIBRARY_BACKUP_KEY : `${LIBRARY_BACKUP_KEY}-${n}`));
export const LIBRARY_READ_ERROR = 'No se ha podido leer la lista de guardados. Se conservan los escenarios originales. Vuelve a intentarlo.';
export const LIBRARY_NOT_SAVED = 'No se ha podido guardar en este navegador: el almacenamiento está lleno o bloqueado. Tu escenario sigue abierto; copia su enlace para no perderlo.';
const LIBRARY_NO_BACKUP_SLOT = 'Tu biblioteca guardada no se puede leer con esta versión y ya hay cinco copias apartadas, así que no se sobrescribe. Tu escenario sigue abierto; copia su enlace para no perderlo.';

/** What the reader should know about the stored library, or null when it reads whole. */
export function libraryNotice(storage = globalThis.localStorage) {
  try {
    const { foreign, damaged } = readStored(storage);
    if (damaged !== null) return 'Tu biblioteca guardada no se puede leer. Se conserva tal cual y, antes de guardar otra cosa, se aparta una copia.';
    if (foreign.length === 1) return 'Un escenario guardado no se puede leer con esta versión: se conserva sin tocar.';
    if (foreign.length) return `${foreign.length} escenarios guardados no se pueden leer con esta versión: se conservan sin tocar.`;
  } catch { return LIBRARY_READ_ERROR; }
  return null;
}

// These names still refer to the unmodified shared list used by Demarquía Lab's legacy
// reader, including after this app has saved a separate actuarial library.
export function otherLabNames(storage = globalThis.localStorage) {
  try {
    const shared = JSON.parse(storage.getItem(SHARED_LIBRARY_KEY) ?? '[]');
    return Array.isArray(shared) ? shared.filter(e => carriesDemarquia(e?.config)).map(e => String(e.name || 'Sin nombre').slice(0, 60)) : [];
  } catch { return []; }
}

export function readLibrary(storage = globalThis.localStorage) {
  // A failed read must stop both migration and later edits. Only an absent key means an empty list.
  let list = safeIds(readStored(storage).list);
  // One-time copy of the Laboratorio presets; their own key stays as it was.
  if (storage.getItem(PRESETS_MIGRATED_KEY) === null && storage.getItem(SHARED_PRESETS_MIGRATED_KEY) === null) {
    const raw = storage.getItem(LEGACY_PRESET_KEY);
    try {
      const presets = raw === null ? [] : JSON.parse(raw)?.presets;
      if (Array.isArray(presets)) {
        const valid = [];
        for (const preset of presets) { try { if (!carriesDemarquia(preset?.config)) valid.push(libraryEntry(preset)); } catch { /* skip */ } }
        list = mergePresets(list, valid);
      }
      writeLibrary(list, storage);
      storage.setItem(PRESETS_MIGRATED_KEY, new Date().toISOString());
    } catch (error) {
      if (error?.message === LIBRARY_READ_ERROR) throw error;
      // Keep the legacy text and retry its migration on the next read.
    }
  }
  return list.slice(0, LIBRARY_LIMIT);
}

/**
 * Writes the list. Entries this version cannot read stay after it, as they were; a stored
 * text that is not a list is first copied aside, and so is one with entries an older state
 * wrote (3.0-f: its original, keepOriginal). Throws, with a message for the reader, when
 * nothing could be written.
 */
export function writeLibrary(list, storage = globalThis.localStorage) {
  const kept = safeIds(list.slice(0, LIBRARY_LIMIT));
  let snapshot;
  try { snapshot = readStored(storage); } catch { throw new Error(LIBRARY_READ_ERROR); }
  try {
    const { foreign, damaged, older, raw } = snapshot;
    if (damaged !== null && !BACKUP_SLOTS.some(key => storage.getItem(key) === damaged)) {
      const free = BACKUP_SLOTS.find(key => storage.getItem(key) === null);
      if (!free) throw new Error(LIBRARY_NO_BACKUP_SLOT);
      storage.setItem(free, damaged);
    }
    if (older.length && !keepOriginal(storage, SHARED_LIBRARY_KEY, oldestStamp(older), raw)) throw new Error(LIBRARY_NOT_SAVED);
    storage.setItem(LIBRARY_KEY, JSON.stringify([...kept, ...foreign]));
  } catch (error) {
    throw new Error(error?.message === LIBRARY_NO_BACKUP_SLOT ? LIBRARY_NO_BACKUP_SLOT : LIBRARY_NOT_SAVED);
  }
  return kept;
}

export function addToLibrary(list, { name, config, limits, selectedYear, compare = false }) {
  if (list.length >= LIBRARY_LIMIT) throw new Error(`Tienes ${LIBRARY_LIMIT} escenarios guardados. Borra uno antes de guardar otro.`);
  const entry = libraryEntry({ id: freeId(list, String(Date.now())), name: freeName(list, name), createdAt: Date.now(), config, limits, selectedYear, compare, stateVersion: STATE_VERSION });
  return [entry, ...list];
}

export function renameInLibrary(list, id, name) {
  return list.map(e => {
    if (e.id !== id) return e;
    const { importedName, ...renamed } = e;
    return { ...renamed, name: freeName(list, name, id) };
  });
}

export function updateInLibrary(list, id, { config, limits, selectedYear }) {
  return list.map(e => e.id === id ? libraryEntry({ ...e, config, limits, selectedYear }) : e);
}

export function removeFromLibrary(list, id) {
  return list.filter(e => e.id !== id);
}

/** Marks an entry for the Laboratorio's comparison table (at most 3 marked). */
export function toggleCompare(list, id) {
  const marked = list.filter(e => e.compare).length;
  return list.map(e => e.id !== id ? e : e.compare ? { ...e, compare: false }
    : marked >= 3 ? e : { ...e, compare: true });
}
