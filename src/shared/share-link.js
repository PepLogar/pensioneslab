import { bandDefaults, transitionDefaults } from './fund-rules.js';
// Share a scenario with a link: only the settings that differ from the origin
// scenario travel, as base64url JSON in the hash (`#escenario=…`), so the link
// stays short and never leaves the browser in a request. Opening it in the
// console applies the settings and keeps the previous scenario in Undo.
// Pure functions; validation is the caller's (validateConfig). Since the review of
// 31/10/2026 a link also names its state version and its base, so an older link is
// read with the same migrations as a saved state and a foreign one is refused.
import { CALIBRATION_ID, STATE_VERSION, READABLE_CALIBRATIONS } from './default-config.js';
import { OLDER_STATE_VERSIONS, configForStateVersion, linkSettingsForStateVersion, carriesDemarquia, DEMARQUIA_CONFIG_KEYS } from '../risk-state-migration.js';

import { FLAGSHIP_PROGRESSIVE, systemChoice, recoveryTarget } from './scenario-labels.js';
import { checkedSqueezePlan } from './squeeze-plan.js';
import { checkedBudgetPlan } from './budget-plan.js';

// Alternatives may only replace the same fields as the system selector.
export function checkedAlternatives(input, config, validate, version = STATE_VERSION) {
  if (typeof input !== 'object' || Array.isArray(input)) throw new TypeError();
  const keys = Object.keys(FLAGSHIP_PROGRESSIVE);
  return Object.fromEntries(Object.entries(input).map(([name, rules]) => {
    if (version === 54 && rules) rules = { ...bandDefaults, ...rules };
    if (version < 54 && rules && !Array.isArray(rules)) rules = { ...transitionDefaults, ...rules };
    if (!rules || !keys.every(k => Object.hasOwn(rules, k))
        || Object.keys(rules).some(k => k !== 'mix' && !keys.includes(k))) throw new TypeError();
    const effective = validate({ ...config, ...rules });
    if (recoveryTarget(name) !== systemChoice(effective) || name === systemChoice(config)) throw new TypeError();
    return [name, Object.fromEntries(Object.keys(rules).map(k => [k, effective[k]]))];
  }));
}

export const SHARE_PARAM = 'escenario';
// The longest code a link may carry (encode and decode agree: docs/REVISION-ADVERSARIAL-2026-11-24.md, 15).
export const MAX_LINK_CHARS = 6000;

const toBase64Url = text => btoa(String.fromCharCode(...new TextEncoder().encode(text)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = code => new TextDecoder().decode(Uint8Array.from(
  atob(code.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0)));

/** Settings of `config` that differ from `defaults` (deep comparison through JSON). */
export function scenarioDiff(config, defaults) {
  return Object.fromEntries(Object.entries(config)
    .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(defaults[key])));
}

/** A shared scenario always has a versioned hash. An ordinary visit has none
 * and leaves the recipient's active settings in place. */
export function sharedScenario(config, defaults, budgetPlan = null, squeezePlan = null, preferences = null) {
  const diff = scenarioDiff(config, defaults);
  if (squeezePlan != null) diff._squeezePlan = checkedSqueezePlan(config, squeezePlan);
  if (budgetPlan) diff._budgetPlan = budgetPlan;
  if (preferences && Object.keys(preferences).length) diff._alternatives = preferences;
  const custom = Object.keys(diff).length > 0;
  // Since 1.46 every link says whether the closing clause is on: a link without it is older and keeps it off.
  diff.closingClause = config.closingClause ?? 'off';
  diff._version = STATE_VERSION;
  diff._calibration = CALIBRATION_ID;
  return { hash: `#${SHARE_PARAM}=${toBase64Url(JSON.stringify(diff))}`, custom };
}

/** For callers that only need a link when the reader changed the settings. */
export function encodeScenarioHash(config, defaults) {
  const { hash, custom } = sharedScenario(config, defaults);
  return custom ? hash : null;
}

/** True when the link of this hash would not open: its code is over MAX_LINK_CHARS (save the scenario in JSON instead). */
export function linkTooLong(hash) {
  const code = new RegExp(`[#&]${SHARE_PARAM}=([A-Za-z0-9_-]+)`).exec(hash ?? '')?.[1] ?? '';
  return code.length > MAX_LINK_CHARS;
}

/** Demarquía Lab lives beside Pensiones Lab (demarquia.org/pensioneslab/ → demarquia.org/demarquialab/): the same
 * scenario hash, opened there. Relative, so it also works from a copy served under another root. */
export const SIBLING_LAB_LABEL = 'Abrir en Demarquía Lab';
export function siblingLabLink(hash) {
  const match = new RegExp(`[#&]${SHARE_PARAM}=([A-Za-z0-9_-]+)`).exec(hash ?? '');
  return `../demarquialab/${match ? `#${SHARE_PARAM}=${match[1]}` : ''}`;
}

/**
 * The shared settings in a hash, or null. Never throws on a broken link. A link of
 * another base, or of a version this one cannot read, gives `{ rejected }`: a sentence
 * for the reader instead of a scenario.
 * @returns {null | { rejected: string } | { diff: object, config: object }} `config` = defaults + diff, validated
 */
export function decodeScenarioHash(hash, defaults, validate, { fromFile = false } = {}) {
  const match = new RegExp(`[#&]${SHARE_PARAM}=([A-Za-z0-9_-]+)`).exec(hash ?? '');
  if (!match) return null;
  // A CSV carries the complete code on disk, even when it exceeds the practical browser-link length.
  const limit = fromFile ? 128 * 1024 : MAX_LINK_CHARS;
  if (match[1].length > limit) return { rejected: 'Este enlace es demasiado largo para abrirse: pide el archivo «JSON comparación».' };
  try {
    const diff = JSON.parse(fromBase64Url(match[1]));
    if (!diff || typeof diff !== 'object' || Array.isArray(diff)) return null;
    const { _version: version, _calibration: calibration } = diff;
    const alternatives = diff._alternatives;
    delete diff._alternatives;
    const squeezePlan = diff._squeezePlan;
    delete diff._squeezePlan;
    const budgetPlan = diff._budgetPlan;
    delete diff._budgetPlan;
    delete diff._version;
    delete diff._calibration;
    if (calibration !== undefined && !READABLE_CALIBRATIONS.includes(calibration)) {
      return { rejected: `Este enlace es de otra base de datos (${String(calibration).slice(0, 60)}) y esta versión usa ${CALIBRATION_ID}: no se abre para no mezclar sus supuestos con los de hoy.` };
    }
    if (version !== undefined && version !== STATE_VERSION && !OLDER_STATE_VERSIONS.includes(version)) {
      return { rejected: `Este enlace es de una versión del simulador que esta no sabe leer (estado ${String(version).slice(0, 12)}): no se abre para no cambiar lo que significa.` };
    }
    // PL-4.0: a link of Demarquía is not opened as something else; the link itself keeps it whole.
    if (carriesDemarquia(diff) || Object.keys(diff).some(key => DEMARQUIA_CONFIG_KEYS.includes(key))) {
      return { rejected: 'Este enlace es de un escenario con Demarquía, que ya no forma parte de Pensiones Lab. Ábrelo en Demarquía Lab: el enlace sigue sirviendo.', otherLab: true };
    }
    const unknown = Object.keys(diff).filter(key => !Object.hasOwn(defaults, key));
    if (unknown.length) return { rejected: `Este enlace trae ajustes que esta versión no conoce (${unknown.slice(0, 3).join(', ').slice(0, 120)}): ábrelo con una versión más reciente del simulador.` };
    const named = Object.hasOwn(diff, 'closingClause') ? diff : { ...diff, closingClause: 'off' };
    // 3.0-a1: a link older than a changed default keeps the default of its day (its world, state 44). One without a
    // version is older than all of them.
    const settings = linkSettingsForStateVersion(named, version ?? 0);
    // PL-4.0b · The old-link guards may add a setting of Demarquía (housingInPDE before state 43); the link carried none
    // (that is refused above), so they go: a conventional link of any age opens as it did.
    for (const key of DEMARQUIA_CONFIG_KEYS) delete settings[key];
    // A link made before versions keeps the meaning it had (the clause above); an older
    // version goes through the saved-state migrations.
    const merged = version === undefined ? { ...defaults, ...settings } : configForStateVersion({ ...defaults, ...settings }, version);
    // `diff`: what really differs from the origin (a link always names the clause, even when it is the default).
    const config = validate(merged);
    const decoded = { diff: scenarioDiff(settings, defaults), config };
    if (alternatives != null) {
      try { decoded.preferences = checkedAlternatives(alternatives, config, validate, version ?? 0); }
      catch { return { rejected: 'Las alternativas de comparación del enlace no son válidas.' }; }
    }
    if (squeezePlan != null) {
      try { decoded.squeezePlan = checkedSqueezePlan(config, squeezePlan); }
      catch (error) { return { rejected: error.message }; }
    }
    if (budgetPlan != null) {
      try { decoded.budgetPlan = checkedBudgetPlan(config, budgetPlan); }
      catch (error) { return { rejected: error.message }; }
    }
    return decoded;
  } catch {
    return null;
  }
}
