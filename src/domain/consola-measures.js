// The Consola's own tabs (phase 2, 20/11/2026): taxes on the rich and on companies, the State's budget items, the
// calendar of dated measures and your limits. Each one turns plain numbers into a patch of the scenario, with the same
// rules as the tools that already do it on other pages. Pure: no DOM, no storage.
import { DEFAULT_CONFIG, PENSION_SHARE_SCALE, BASE_YEAR, END_YEAR } from '../shared/default-config.js';
import { allocatedShare, budgetAnchor, budgetCut, CUT_SCALE_2027, totalBudgetCut, unassignedCut, routeCalendar, routesByYear } from '../shared/budget-plan.js';
import { CALENDAR_IRPF_THRESHOLD, pendingIrpfThreshold } from '../shared/squeeze-plan.js';
import { applyMeasures } from '../shared/scenario-measures.js';
import { buildSqueezeConfigPatch, DEFAULT_SQUEEZE_PARAMS, isSqueezeActive } from '../shared/wealth-corporate-squeeze.js';
import { BUDGET_DEPARTMENTS, normalizeDepartmentCuts, totalWeightedCutShare, inferDepartmentCutsFromAggregate } from '../budget-partitioner.js';
import { DEFAULT_FUNDED_SOVEREIGN_SHARE } from '../config-current-v9.js';
import { otherSpendingEligibleOf } from '../payment-spending-adjustment.js';
import { DEFAULT_LIMITS, pensionToWage } from '../sustainability.js';

// ── Ricos y empresas («¿Y si pagan los ricos y las empresas…?» of «¿Cuándo se rompe?») ──
export { SQUEEZE_FIELDS, SQUEEZE_DEFAULTS, squeezeMatches, squeezeShownFor } from '../shared/squeeze-plan.js';
const SQUEEZE_TAX_YEAR = 2027;

/**
 * The scenario after these taxes: the same patch as «¿Cuándo se rompe?», through the common rule of measures, with two
 * differences that keep the rest of the console: only the marginal IRPF of 2027 belongs to this tab,
 * and the growth paths are not touched when the patch leaves them at zero.
 */
export function squeezePatch(config, params) {
  const patch = { ...buildSqueezeConfigPatch({ ...DEFAULT_SQUEEZE_PARAMS, ...params }) };
  delete patch.pensionBudgetShare;
  // Only the historical tax experiment controls those two fields.
  delete patch.taxRevenueGDP;
  delete patch.realReturn;
  for (const key of ['realWageGrowth', 'entrantGrowth', 'productivityGrowth']) if (!patch[key]) delete patch[key];
  // New measures start with no earmarking. An existing row keeps its chosen
  // destination, including the absence of a destination on legacy rows.
  const prior = config.fiscalRescues?.find(row => row.year === SQUEEZE_TAX_YEAR);
  if (prior) {
    const next = patch.fiscalRescues[0];
    const differs = ['vatGeneralRate', 'vatReducedRate', 'vatSuperReducedRate'].some(k => prior[k] !== CALENDAR.fiscalRescues.blank[k]);
    if (next) {
      // Preserve the calendar's VAT, explicit destination and legacy omissions.
      patch.fiscalRescues = [{ ...prior, irpfExtraPoints: next.irpfExtraPoints, irpfThreshold: next.irpfThreshold }];
    } else if (!prior.irpfExtraPoints) {
      patch.fiscalRescues = [prior];
    } else if (differs) {
      patch.fiscalRescues = [{ ...prior, irpfExtraPoints: 0, irpfPensionShare: 0 }];
    }
  }
  const others = (config.fiscalRescues ?? []).filter(r => r.year !== SQUEEZE_TAX_YEAR);
  patch.fiscalRescues = sortByYear([...(patch.fiscalRescues ?? []), ...others]);
  return applyMeasures(config, patch);
}

export const squeezeIsOn = isSqueezeActive;

// ── Partidas del Estado («Recortar otros gastos públicos, partida a partida») ──
// Two bases for one cut (audit 1.85, 17): the items' shares are of all other spending; the engine's cut, the box
// «Recortar otros gastos públicos» and the Calendario are of the spending it can cut (src/payment-spending-adjustment.js).
export const RECORTABLE_TEXT = 'El gasto recortable es el resto del gasto público sin sueldos públicos ni programas cofinanciados. En 2027 es cerca del 60 % del resto del gasto.';
export const DEPARTMENTS = BUDGET_DEPARTMENTS.map(d => Object.freeze({ id: d.id, label: d.label, share: d.share, maxCut: d.maxCut }));
const CUT_YEAR = 2027;

/** How the cut of the items reaches the engine: the year 2027 of a run gives the spending it applies to. */
function budgetOf(point) {
  const before = point?.paymentSpendingAdjustment?.otherSpendingBeforeAdjustment ?? point?.otherPrimarySpending ?? 0;
  // Without a cut yet, the engine's own eligible spending of that year (not a fixed share of it).
  const eligible = point ? otherSpendingEligibleOf(point) : 0;
  const composition = point?.fiscalComposition ?? {};
  // Without the Recovery Plan grants and times the scale, as the engine reads the share (src/current-fiscal-v13.js, since 1.73).
  const allocatable = Math.max(0, (point?.generalTaxRevenue ?? 0) - (composition.imputedSocialContributions ?? 0) - (composition.mutuaContributions ?? 0) -
    (composition.temporaryMatchedRevenue ?? 0)) * PENSION_SHARE_SCALE;
  return { before, eligible, allocatable };
}

/** The 2027 cut of other spending in the scenario, as the engine reads it. */
export const engineOtherCut = budgetCut;

/** A display-only estimate when the file has no itemised cuts. */
export function inferCuts(config) {
  return inferDepartmentCutsFromAggregate(engineOtherCut(config) / CUT_SCALE_2027, { precise: true });
}

// Preview on the engine's own eligible base for 2027. The euro amount is a
// breakdown of the current saving, never a second adjustment.
export function departmentSummary(config, point, plan) {
  const total = budgetCut(config);
  const excess = unassignedCut(config, plan);
  const assigned = Number((total - excess).toPrecision(15));
  const eligible = otherSpendingEligibleOf(point);
  return { total, excess, assigned, reference: total / CUT_SCALE_2027,
    totalEuros: total * eligible, excessEuros: excess * eligible, assignedEuros: assigned * eligible };
}

// Only identify the old browser-wide breakdown if it reproduces the saved
// adjustment and share. Never use it to initialise a new cut.
export function legacyDepartmentsPatch(config, point, cuts, route) {
  const { before, eligible, allocatable } = budgetOf(point);
  if (!(eligible > 0 && allocatable > 0)) return null;
  const norm = normalizeDepartmentCuts(cuts);
  const engineCut = Math.min(1, totalWeightedCutShare(norm) * before / eligible);
  const plan = { ...budgetAnchor(DEFAULT_CONFIG), route, rate: eligible / allocatable, cuts: norm };
  return Number(engineCut.toFixed(6)) === budgetCut(config)
    && Math.abs(allocatedShare(config, plan) - config.pensionBudgetShare) <= 1.01e-6 ? plan : null;
}

/** null changes only the destination, never the numerical calendar. */
export function departmentsPatch(config, point, cuts, routeToPensions = true, previousPlan = null, { dropUnassigned = false } = {}) {
  const old = previousPlan ?? budgetAnchor(config);
  // A 4.2.8 allocation stays fixed until its owner explicitly changes the destination.
  const legacy = old.route && !old.annual && routeToPensions && cuts !== null;
  const budgetPlan = legacy ? { ...old } : { base: old.base, tax: old.tax,
    ...(old.legacyIrpfTax ? { legacyIrpfTax: old.legacyIrpfTax } : {}), annual: true, route: routeToPensions, rate: 0 };
  let rows = config.paymentAdjustments;
  let weighted;
  if (cuts === null) {
    if (old.cuts && (old.annual || totalBudgetCut(totalWeightedCutShare(old.cuts), old.unassignedCut) === budgetCut(config))) {
      budgetPlan.cuts = old.cuts;
      if (old.unassignedCut) budgetPlan.unassignedCut = old.unassignedCut;
    }
  } else {
    budgetPlan.cuts = normalizeDepartmentCuts(cuts);
    weighted = totalWeightedCutShare(budgetPlan.cuts);
    const excess = dropUnassigned ? 0 : unassignedCut(config, old);
    if (excess) budgetPlan.unassignedCut = excess;
    else delete budgetPlan.unassignedCut;
    const otherSpendingCut = totalBudgetCut(weighted, excess);
    const publicPensionCut = rows.find(row => row.year === CUT_YEAR)?.publicPensionCut ?? 0;
    rows = rows.filter(row => row.year !== CUT_YEAR);
    if (otherSpendingCut || publicPensionCut) rows.unshift({ year: CUT_YEAR, publicPensionCut, otherSpendingCut });
  }
  // A change in the 2027 breakdown is not a request to change other years.
  // Only the explicit switch (cuts === null) applies a common destination.
  const perYear = cuts !== null && routesByYear(config, previousPlan);
  if (perYear) Object.assign(budgetPlan, { perYear: true, route: false });
  const first = config.paymentAdjustments.find(r => r.year === CUT_YEAR);
  const paymentAdjustments = perYear
    ? rows.map(r => r.year === CUT_YEAR && r.otherSpendingCut && first?.routeSavings ? { ...r, routeSavings: true } : r)
    : routeCalendar(rows, budgetPlan.annual && budgetPlan.route);
  const pensionBudgetShare = allocatedShare({ ...config, paymentAdjustments }, budgetPlan);
  return { paymentAdjustments, pensionBudgetShare, weighted, budgetPlan };
}

// ── Calendario: the three lists of dated measures, as tables ──
const pct = (key, label, max, step = 0.1) => ({ key, label, min: 0, max, step, scale: 100, unit: '%' });
export const CALENDAR = Object.freeze({
  fiscalRescues: { title: 'Impuestos', hint: 'Cada fila sustituye a la anterior. Elige qué porcentaje del IRPF marginal neto disponible se añade a pensiones hasta la siguiente fila. Con 0 % solo rige la asignación ordinaria.',
    fields: [pct('vatGeneralRate', 'IVA general', 100), pct('vatReducedRate', 'IVA reducido', 100), pct('vatSuperReducedRate', 'IVA superreducido', 100),
      { key: 'irpfExtraPoints', label: 'IRPF adicional', min: 0, max: 30, step: 0.5, scale: 100, unit: 'ptos' },
      { key: 'irpfThreshold', label: 'Desde la renta', min: 0, max: 1000000, step: 1000, scale: 1, unit: '€' },
      pct('irpfPensionShare', 'IRPF neto disponible a pensiones', 100)],
    blank: { vatGeneralRate: 0.21, vatReducedRate: 0.10, vatSuperReducedRate: 0.04, irpfExtraPoints: 0, irpfThreshold: CALENDAR_IRPF_THRESHOLD, irpfPensionShare: 0 } },
  paymentAdjustments: { title: 'Recortes', hint: `Desde su año, el recorte de la fila vale hasta la fila siguiente. La fila de 2027 es también la de «Recortar otros gastos públicos» y la de Partidas. «Otros gastos» se mide sobre el gasto recortable. El destino del ahorro de cada año se elige en Partidas del Estado. ${RECORTABLE_TEXT}`,
    fields: [pct('publicPensionCut', 'Pensiones públicas', 100), { ...pct('otherSpendingCut', 'Otros gastos', 100), unit: '% recortable' }],
    blank: { publicPensionCut: 0, otherSpendingCut: 0 } },
  debtRestructurings: { title: 'Acuerdos de deuda', hint: 'Una quita y unas condiciones nuevas para la deuda viva, en ese año.',
    fields: [pct('haircut', 'Quita', 100, 1), { key: 'termYears', label: 'Plazo', min: 1, max: 50, step: 1, scale: 1, unit: 'años' },
      pct('nominalRate', 'Interés', 30), pct('fundedSovereignShare', 'Ahorro en deuda española', 100, 1), pct('creditorDiscountRate', 'Rendimiento exigido', 30)],
    blank: { haircut: 0, termYears: 10, nominalRate: 0.02, fundedSovereignShare: DEFAULT_FUNDED_SOVEREIGN_SHARE, creditorDiscountRate: 0.03 } }
});
export const CALENDAR_YEARS = Object.freeze([BASE_YEAR + 1, END_YEAR]);

const sortByYear = list => [...list].sort((a, b) => a.year - b.year);

// The 2027 bracket belongs to the scenario, not the generic template.
// Offer a row only when asked to add one. Moving an existing measure keeps all its own values.
export function pendingTaxRow(config, plan) {
  const irpfThreshold = pendingIrpfThreshold(plan);
  if (irpfThreshold == null || config.fiscalRescues.some(r => r.year === SQUEEZE_TAX_YEAR)) return null;
  return { ...CALENDAR.fiscalRescues.blank, year: SQUEEZE_TAX_YEAR, irpfThreshold };
}

/** A list with one row changed, added or removed: ordered by year, which must be unique and within 2027–2070. */
export function calendarPatch(config, listKey, { index = -1, field = null, value = null, add = false, remove = false } = {}, squeezePlan = null) {
  const spec = CALENDAR[listKey];
  const list = (config[listKey] ?? []).map(row => ({ ...row }));
  if (add) {
    const pending = listKey === 'fiscalRescues' && pendingTaxRow(config, squeezePlan);
    if (pending) return { [listKey]: [pending, ...list] };
    const taken = new Set(list.map(r => r.year));
    const [first, last] = CALENDAR_YEARS;
    const start = Math.max(first, ...list.map(r => r.year + 1), 2030);
    let year = start > last ? first : start;
    while (taken.has(year) && taken.size < last - first + 1) year = year === last ? first : year + 1;
    if (taken.has(year)) throw new RangeError('No queda ningún año libre entre 2027 y 2070.');
    list.push({ year, ...spec.blank });
  } else if (remove) {
    list.splice(index, 1);
  } else if (field === 'year') {
    const year = Math.round(value);
    if (year < CALENDAR_YEARS[0] || year > CALENDAR_YEARS[1]) throw new RangeError('El año tiene que estar entre 2027 y 2070.');
    if (list.some((r, i) => i !== index && r.year === year)) throw new RangeError(`Ya hay una fila en ${year}.`);
    list[index].year = year;
  } else {
    const f = spec.fields.find(x => x.key === field);
    list[index][field] = Number((value / f.scale).toFixed(8));
  }
  return { [listKey]: sortByYear(list) };
}

// ── Límites y mezcla ──
export const LIMIT_FIELDS = Object.freeze([
  { key: 'maxDebtGDP', label: 'Deuda pública máxima', min: 0, max: 500, step: 5, unit: '% PIB', hint: 'Tu alarma: el año en que la deuda pasa de aquí. No es un impago ni el veredicto.' },
  { key: 'maxPensionGapGDP', label: 'Lo que puede faltar para pensiones', min: 0, max: 30, step: 0.5, unit: '% PIB', hint: 'Tu alarma: el año en que lo que falta, después de cotizaciones e impuestos ya asignados, pasa de aquí.' },
  { key: 'minReplacementRate', label: 'Pensión mínima de jubilación', min: 0, max: 100, step: 1, unit: '% salario', hint: 'Se marca en rojo la pensión cobrada cuando baja de este porcentaje del salario efectivo por persona. Tu límite es independiente del mínimo de suficiencia del veredicto.' }
]);
export { DEFAULT_LIMITS };

/** The first year the run leaves your limits, or null. */
export function firstOutsideYear(result, limits = DEFAULT_LIMITS) {
  const row = (result?.years ?? []).find(r => r.year > BASE_YEAR && (r.debtGDP > limits.maxDebtGDP || r.pensionGapGDP > limits.maxPensionGapGDP
    || (pensionToWage(r) ?? NaN) * 100 < limits.minReplacementRate));
  return row?.year ?? null;
}

export const MIX_FIELDS = Object.freeze([['payg', 'Reparto'], ['ndc', 'Cuentas nocionales'], ['funded', 'Capitalización']]);
// Under system-default the engine reads the ratio between the two public
// weights, not the three-way mix. Mirror its fallback for a zero public base
// (cohortTransitionWeights) without silently rewriting an imported 0/0/100.
export function mixEditor(config, mix = config.mix ?? DEFAULT_CONFIG.mix) {
  const whole = config.system === 'mixed' && config.transitionMode === 'none';
  const publicOnly = config.system === 'mixed' && !whole && config.transitionPublicPillar === 'system-default';
  if (!publicOnly) return { mode: whole ? 'whole' : 'saved', fields: MIX_FIELDS, values: mix };
  const total = mix.payg + mix.ndc;
  const fields = MIX_FIELDS.slice(0, 2);
  if (total <= 1e-9) return { mode: 'fallback', fields, values: { payg: 1, ndc: 0 } };
  return { mode: 'public', fields, values: { payg: mix.payg / total, ndc: mix.ndc / total } };
}

export function mixPatch(config, key, percentValue) {
  const { mode, fields } = mixEditor(config);
  if (!['whole', 'public'].includes(mode) || !fields.some(([id]) => id === key)) return {};
  if (!Number.isFinite(percentValue) || percentValue < 0 || percentValue > 100) throw new RangeError('Este importe debe estar entre 0 y 100 %.');
  const value = percentValue / 100;
  const mix = { ...(config.mix ?? DEFAULT_CONFIG.mix) };
  if (mode === 'public') {
    const total = mix.payg + mix.ndc;
    mix[key] = total * value;
    mix[key === 'payg' ? 'ndc' : 'payg'] = total - mix[key];
    return { mix };
  }
  const others = MIX_FIELDS.map(([k]) => k).filter(k => k !== key);
  const rest = others.reduce((s, k) => s + mix[k], 0);
  mix[key] = value;
  for (const k of others) mix[k] = rest > 0 ? (1 - value) * mix[k] / rest : (1 - value) / others.length;
  const total = Object.values(mix).reduce((s, v) => s + v, 0);
  for (const k of Object.keys(mix)) mix[k] = Number((mix[k] / total).toFixed(6));
  mix[others[1]] = Number((1 - mix[key] - mix[others[0]]).toFixed(6));
  return { mix };
}
