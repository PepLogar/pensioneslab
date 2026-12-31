// The controls of the settings catalogue (src/shared/settings-catalog.js): how each reads the
// configuration and the patch it writes, through the same rules as pensiones_lab_2 (system choice,
// budget measures, the workshop's levers). Pure: the console (src/pages/consola.js) draws them.
// Pensiones Lab 3 keeps only these definitions; the site's settings panel was left out (docs/DECISIONES.md).
import { DEFAULT_CONFIG } from './default-config.js';
import { FLAGSHIP_PROGRESSIVE, systemChoice as systemKey, isFundedTransition, selectSystemPatch, originWithSystem } from './scenario-labels.js';
import { applyMeasures } from './scenario-measures.js';
import { scaledSetting, settingNumber } from './number-format.js';
import { budgetShareSetApart } from './budget-share-rule.js';
import { closingClauseApplies, keepsCurrentLaw } from './closing-clause.js';
import { AGE_STEPS_OPTIONS, RETIREMENT_AGE_START, delayText } from './retirement-age-steps.js';
import { SETTINGS_CATALOG, SETTINGS_CHAPTERS } from './settings-catalog.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
// Subtracting a calibrated reference can add a spurious tail even to a whole point.
const gapPoints = (rate, base) => {
  const points = scaledSetting(rate - base);
  return Number(points.toFixed(12)) || points;
};
const signedPoints = v => `${v > 0 ? '+' : ''}${settingNumber(v)} ${Math.abs(v) === 1 ? 'punto' : 'puntos'}`;
const decimals = step => (String(step).split('.')[1] ?? '').length;

// The arrow step is not a rounding rule. Remove binary noise from scaling (e.g. 0.07 × 100).
const surchargeControl = (key, max) => ({
  type: 'range', min: 0, max, step: 5, measure: true,
  read: c => scaledSetting(c[key] ?? 0),
  write: v => ({ [key]: v / 100 }),
  format: v => v ? `+${settingNumber(v)} % sobre lo que se paga hoy` : 'Sin recargo'
});


/** The controls with a rule of their own, by catalogue key: how each reads the configuration and the patch it writes. */
const CUSTOM_CONTROLS = Object.freeze({
  system: { type: 'choice',
    options: [['payg', 'Reparto (hoy)'], ['ndc', 'Cuentas nocionales'], ['progressive', 'Mixto progresivo'], ['mixedGradual', 'Mixto con ahorro propio'], ['retro1985', 'Experimento: Mixto progresivo desde 1985']],
    read: systemKey, write: (v, c, preferences) => v === 'fundedTransition' && isFundedTransition(c) ? {} : selectSystemPatch(v, c, FLAGSHIP_PROGRESSIVE, preferences) },
  // Shown as a delay in years over the starting point; stored as the engine's reference age (retirement-age-steps.js).
  retirementAge: { type: 'range', min: 60 - RETIREMENT_AGE_START, max: 72 - RETIREMENT_AGE_START, step: 1,
    read: c => c.retirementAge - RETIREMENT_AGE_START, write: v => ({ retirementAge: RETIREMENT_AGE_START + v }), format: delayText },
  // A higher age at once in 2027, or one more year every few (docs/PROPUESTA-CALENDARIO-EDAD-2026-11-11.md).
  retirementAgeStepYears: { type: 'choice', options: AGE_STEPS_OPTIONS,
    read: c => c.retirementAgeStepYears ?? 0, write: v => ({ retirementAgeStepYears: v }) },
  retirementAgeLink: { type: 'choice',
    options: [[0, 'No'], [1 / 3, 'Sube 1/3 de lo que sube la esperanza de vida'], [2 / 3, 'Sube 2/3 de lo que sube la esperanza de vida'], [1, 'Sube lo mismo que la esperanza de vida']],
    read: c => c.retirementAgeLink ?? 0, write: v => ({ retirementAgeLink: v }) },
  replacementRate: { type: 'range', min: 50, max: 90, step: 1,
    read: c => scaledSetting(c.replacementRate), write: v => ({ replacementRate: v / 100 }), format: v => `${settingNumber(v)} % del sueldo` },
  // Points under the CPI, whatever the inflation ('cpi-points', since 24/11/2026). An older scenario with a
  // fixed nominal rate ('manual') shows its gap to the scenario's inflation; changing the box moves it to points.
  pensionRevaluationRate: { type: 'range', min: -2, max: 0, step: 0.5,
    read: c => c.pensionRevaluationMode === 'cpi-points' ? scaledSetting(c.pensionRevaluationRate)
      : c.pensionRevaluationMode === 'manual' ? gapPoints(c.pensionRevaluationRate, c.inflationRate ?? 0.02) : 0,
    write: v => v === 0 ? { pensionRevaluationMode: 'cpi', pensionRevaluationRate: 0 } : { pensionRevaluationMode: 'cpi-points', pensionRevaluationRate: v / 100 },
    format: (v, c) => c?.pensionRevaluationMode === 'manual' ? `${settingNumber(scaledSetting(c.pensionRevaluationRate))} % nominal fijo al año`
      : v === 0 ? 'Con los precios (el IPC)' : `${settingNumber(Math.abs(v))} ${Math.abs(v) === 1 ? 'punto' : 'puntos'} ${v > 0 ? 'más' : 'menos'} que los precios, cada año` },
  contributionRate: { type: 'range', min: 0, max: 5, step: 0.5,
    read: c => gapPoints(c.contributionRate, DEFAULT_CONFIG.contributionRate),
    write: v => ({ contributionRate: DEFAULT_CONFIG.contributionRate + v / 100 }),
    format: v => v === 0 ? 'Sin subir' : `${signedPoints(v)} de cotización` },
  irpfSurcharge: surchargeControl('irpfSurcharge', 30),
  vatSurcharge: surchargeControl('vatSurcharge', 20),
  otherTaxSurcharge: surchargeControl('otherTaxSurcharge', 30),
  // The workshop's lever (GUIDE_LEVER_PATCHES.otherCut): one cut of the other spending from 2027.
  // Any other plan of payments (a crisis plan of the Laboratorio) reads as −1: out of this range.
  paymentAdjustments: { type: 'range', min: 0, max: 10, step: 1,
    read: c => {
      const list = Array.isArray(c.paymentAdjustments) ? c.paymentAdjustments : [];
      if (!list.length) return 0;
      return list.length === 1 && list[0].year === 2027 && !list[0].publicPensionCut ? scaledSetting(list[0].otherSpendingCut) : -1;
    },
    write: (v, c) => {
      const rows = c?.paymentAdjustments ?? [];
      const current = rows.find(row => row.year === 2027);
      const later = rows.filter(row => row.year !== 2027);
      const row = { year: 2027, publicPensionCut: 0, ...current, otherSpendingCut: v / 100 };
      if (!row.otherSpendingCut) delete row.routeSavings;
      return { paymentAdjustments: row.otherSpendingCut || row.publicPensionCut ? [row, ...later] : later };
    },
    format: v => v < 0 ? 'Un plan propio' : v === 0 ? 'Sin recorte' : `−${settingNumber(v)} % desde 2027` },
  // As the Laboratorio's box: today's law turns the clause on or off; another system replaces
  // that law, and the box applies the clause there too, keeping how it is read.
  closingClause: { type: 'toggle', read: closingClauseApplies,
    write: (v, c) => {
      const strict = ['strict', 'off-strict'].includes(c.closingClause);
      const reading = strict ? 'strict' : 'airef';
      if (keepsCurrentLaw(c)) return { closingClause: v ? reading : strict ? 'off-strict' : 'off' };
      return v ? { closingClause: reading, closingClauseAnySystem: 1 } : { closingClauseAnySystem: 0 };
    } },
  targetFertility: { type: 'choice',
    options: [[0, 'Referencia oficial (EUROPOP)'], [1, '1,0'], [1.2, '1,2'], [1.4, '1,4'], [1.6, '1,6'], [1.8, '1,8'], [2.1, '2,1']],
    read: c => c.targetFertility ?? 0, write: v => ({ targetFertility: v }) },
  entrantGrowth: { type: 'range', min: -0.5, max: 1, step: 0.25,
    read: c => scaledSetting(c.entrantGrowth ?? 0), write: v => ({ entrantGrowth: v / 100 }),
    format: v => v ? `${v > 0 ? '+' : '−'}${settingNumber(Math.abs(v))} % al año` : 'Referencia' },
  productivityGrowth: { type: 'range', min: -1, max: 1, step: 0.05,
    read: c => scaledSetting(c.productivityGrowth ?? 0), write: v => ({ productivityGrowth: v / 100, realWageGrowth: v / 100 }),
    format: v => v ? `${v > 0 ? '+' : '−'}${settingNumber(Math.abs(v))} puntos al año` : 'Referencia' },
  longevityGain: { type: 'range', min: 0, max: 0.8, step: 0.1,
    read: c => c.longevityGain ?? 0, write: v => ({ longevityGain: v }),
    format: v => v ? `+${settingNumber(scaledSetting(v))} % de mejora` : 'Referencia' },
  realReturn: { type: 'range', min: 0, max: 6, step: 0.5,
    read: c => scaledSetting(c.realReturn ?? 0), write: v => ({ realReturn: v / 100 }), format: v => `${settingNumber(v)} % al año` },
  aiAutomationShare: { type: 'range', min: 0, max: 50, step: 5,
    read: c => scaledSetting(c.aiAutomationShare ?? 0), write: v => ({ aiAutomationShare: v / 100 }), format: v => v ? `${settingNumber(v)} % de las horas` : 'Nada' },
  ageingCareSpending: { type: 'toggle',
    read: c => (c.ageingCareSpending ?? 1) > 0, write: v => ({ ageingCareSpending: v ? 1 : 0 }) }
});

/** A catalogue entry with a range or a switch, as a control: the stored value is the shown one over `scale`. */
function genericControl(entry) {
  if (entry.flag) return { type: 'toggle', read: c => Number(c[entry.key]) > 0, write: v => ({ [entry.key]: v ? 1 : 0 }) };
  const [min, max, step] = entry.range;
  // Retain compact calibrated starting values and their exact reset. A custom
  // value must survive even if it is finer than the increment of the arrows.
  const today = DEFAULT_CONFIG[entry.key];
  const initial = Number((today * entry.scale).toFixed(Math.max(2, decimals(step) + 1)));
  const read = (c, other) => {
    const value = c[entry.key];
    // An imported exact 33.89 % differs from a reference displayed as 33.89 %.
    // Expand the reference only when a comparison would hide that difference.
    const distinct = other && other[entry.key] !== today && scaledSetting(other[entry.key], entry.scale) === initial;
    return value === today && !distinct ? initial : scaledSetting(value, entry.scale);
  };
  return { type: 'range', min, max, step, read,
    write: v => ({ [entry.key]: v === initial ? today : v / entry.scale }),
    format: v => `${settingNumber(v)}${entry.unit ? ` ${entry.unit}` : ''}` };
}

/** Every setting the panel can move: its catalogue entry (key, name, chapter, level) and its control. */
export const SETTINGS_CONTROLS = Object.freeze(SETTINGS_CATALOG.filter(entry => entry.custom || entry.range || entry.flag).map(entry => {
  const control = entry.custom ? CUSTOM_CONTROLS[entry.key] : genericControl(entry);
  if (!control) throw new Error(`Sin control para ${entry.key}`);
  return Object.freeze({ key: entry.key, label: entry.name, chapter: entry.chapter, level: entry.level, help: entry.help ?? null, ...control });
}));
const CONTROLS = new Map(SETTINGS_CONTROLS.map(control => [control.key, control]));

/** The configuration patch of one control set to `value` (already parsed). */
export function settingsPatch(key, value, config, preferences = null) {
  if (key === 'clauseReading') {
    const paused = config.closingClause.startsWith('off');
    return { closingClause: paused ? (value === 'strict' ? 'off-strict' : 'off') : value };
  }
  const control = CONTROLS.get(key);
  if (!control) throw new RangeError(`Ajuste desconocido: ${key}`);
  const patch = control.write(value, config, preferences);
  return control.measure ? applyMeasures(config, patch) : patch;
}

const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : JSON.stringify(a) === JSON.stringify(b);

/**
 * Whether the reader has moved a setting: against the rules of today with the chosen system in
 * its standard form, so that choosing «Mixto progresivo» is one change, not its ten keys.
 */
export function settingChanged(entry, config, baseline = originWithSystem(config, DEFAULT_CONFIG)) {
  if (entry.key === 'system') return systemKey(config) !== systemKey(DEFAULT_CONFIG);
  // The tax surcharges move this share by the budget rule: only a share set apart from it counts.
  if (entry.key === 'pensionBudgetShare') return budgetShareSetApart(config, DEFAULT_CONFIG);
  // «Productividad y salarios» moves both: wages count only when set apart from productivity.
  if (entry.key === 'realWageGrowth') return !same(config.realWageGrowth, baseline.realWageGrowth) && !same(config.realWageGrowth, config.productivityGrowth);
  return [entry.key, ...(entry.also ?? [])].some(key => !same(config[key], baseline[key]));
}

/** Per chapter: how many settings, how many in sight without Modo experto and how many changed. */
export function chapterSummary(config) {
  const baseline = originWithSystem(config, DEFAULT_CONFIG);
  return SETTINGS_CHAPTERS.map(chapter => {
    const entries = SETTINGS_CATALOG.filter(entry => entry.chapter === chapter.id);
    return { id: chapter.id, total: entries.length, basic: entries.filter(e => e.level === 'basic').length,
      changed: entries.filter(entry => settingChanged(entry, config, baseline)).length };
  });
}

/** Whether an option of a choice is the stored value: numbers within 1e-6, anything else equal. */
export const choiceMatches = (option, value) => option === value || Math.abs(Number(option) - Number(value)) < 1e-6;

/**
 * The options of a choice. A stored value that is none of them (a fertility of 1,5 set in another page) comes
 * first, selected, as «Otro valor (1,5)»: the control does not show another value as the scenario's
 * (docs/REVISION-LABORATORIO-TRES-VISTAS-2026-11-16.md, A12). Choosing it changes nothing (its value is empty).
 */
export function choiceOptionsHtml(options, value) {
  const matched = options.some(([v]) => choiceMatches(v, value));
  const shown = typeof value === 'number' ? value.toLocaleString('es-ES', { maximumFractionDigits: 4 }) : String(value ?? '');
  const other = matched ? '' : `<option value="" selected>Otro valor (${esc(shown)})</option>`;
  return other + options.map(([v, label]) => `<option value="${v}"${matched && choiceMatches(v, value) ? ' selected' : ''}>${esc(label)}</option>`).join('');
}
