// The permanent share is a configuration input. Only an explicit routeSavings
// on a dated payment row transfers that year's actual reduction as well.
import { BUDGET_COFOG_2024 } from '../../data/budget-cofog-2024.js';
import { taxShareForPensions, budgetShareAfter, legacyIrpfTax, PENSION_SHARE_PER_UNIT } from './budget-share-rule.js';
import { DEFAULT_CONFIG } from './default-config.js';

export const budgetCut = config => config.paymentAdjustments?.find(row => row.year === 2027)?.otherSpendingCut ?? 0;

// 2027, unedited Reparto (4.2.8), euros of 2026. A common conversion of units,
// never an estimate of the money saved. Verified in tests/budget-plan.test.mjs.
// Using the latest run here would feed the effect of a previous edit back into k.
export const CUT_SCALE_2027 = 535958255852.0031 / 316777767194.8894;
export const cutFromWeight = weight => Number(Math.min(1, weight * CUT_SCALE_2027).toFixed(6));
// The excess belongs to the aggregate decision, expressed on the eligible
// base. Keep it separate from the observed ceilings and the engine input.
const maxAssigned = cutFromWeight(BUDGET_COFOG_2024.items.reduce((sum, d) => sum + d.share * d.observedCut, 0));
export const unassignedCut = (config, plan) => plan?.cuts ? plan.unassignedCut ?? 0
  : Number(Math.max(0, budgetCut(config) - maxAssigned).toPrecision(15));
export const totalBudgetCut = (weight, excess = 0) => Number((cutFromWeight(weight) + excess).toPrecision(15));

export function routeCalendar(rows, route) {
  // A null switch keeps the choice of each individual row.
  return rows.map(({ routeSavings, ...row }) =>
    (route ?? routeSavings) && row.otherSpendingCut > 0 ? { ...row, routeSavings: true } : row);
}

// Keep the total for old readers. Only a manual reference can already include
// the 2027 increment. Its original amount can differ from today's calendar.
function taxReference(config) {
  const fixed = legacyIrpfTax(config);
  return { tax: taxShareForPensions(config), ...(fixed ? { legacyIrpfTax: fixed } : {}) };
}

// Old snapshots contain the final allocation only. Never assign the saving a
// second time just because a tax control moved.
export function budgetAnchor(config) {
  const ordinary = config.pensionBudgetShare === budgetShareAfter(config, DEFAULT_CONFIG);
  return { base: ordinary ? DEFAULT_CONFIG.pensionBudgetShare : config.pensionBudgetShare,
    ...(ordinary ? { tax: 0 } : taxReference(config)), route: false, rate: 0 };
}

export function allocatedShare(config, plan) {
  const delta = taxShareForPensions(config) - plan.tax + (!plan.annual && plan.route ? budgetCut(config) * plan.rate : 0);
  if (Math.abs(delta) < 1e-12) return plan.base;
  return Math.max(0, Math.min(1, Number((plan.base + delta).toFixed(6))));
}

// Before 4.2.9 the share already included the 2027 saving, at the user's
// original conversion rate. Restore this choice without routing it a second time.
export function checkedBudgetPlan(config, value) {
  if (value == null) return null;
  const invalid = () => { throw new Error('Revisa la asignación del ahorro de Partidas del Estado. No coincide con el escenario.'); };
  const { base, tax, route, rate, cuts, annual, perYear } = value;
  if (![base, tax, rate].every(Number.isFinite) || base < 0 || base > 1 || tax < 0 || tax > 1 ||
      rate < 0 || typeof route !== 'boolean' || (annual !== undefined && annual !== true)
      || (annual ? rate !== 0 : route && !rate)) invalid();
  if (perYear !== undefined && (perYear !== true || !annual || route)) invalid();
  const plan = { base, tax, route, rate, ...(annual ? { annual: true } : {}), ...(perYear ? { perYear: true } : {}) };
  if (value.legacyIrpfTax !== undefined) {
    const fixed = value.legacyIrpfTax;
    if (!Number.isFinite(fixed) || fixed <= 0 || fixed > tax || fixed > .30 * PENSION_SHARE_PER_UNIT.irpfExtraPoints ||
        !config.fiscalRescues?.some(r => r.year === 2027 && r.irpfPensionShare == null)) invalid();
    plan.legacyIrpfTax = fixed;
  }
  for (const row of config.paymentAdjustments ?? []) {
    if (perYear ? row.routeSavings && !row.otherSpendingCut
      : Boolean(row.routeSavings) !== Boolean(annual && route && row.otherSpendingCut > 0)) invalid();
  }
  if (value.unassignedCut !== undefined) {
    const excess = value.unassignedCut;
    if (!cuts || !Number.isFinite(excess) || excess <= 0 || excess > 1 - maxAssigned + 1e-12) invalid();
    plan.unassignedCut = excess;
  }
  if (cuts != null) {
    if (typeof cuts !== 'object' || Array.isArray(cuts) || Object.keys(cuts).length !== BUDGET_COFOG_2024.items.length) invalid();
    plan.cuts = {};
    let weight = 0;
    for (const { id, observedCut, share } of BUDGET_COFOG_2024.items) {
      if (!Number.isFinite(cuts[id]) || cuts[id] < 0 || cuts[id] > observedCut) invalid();
      plan.cuts[id] = cuts[id];
      weight += share * cuts[id];
    }
    const cut = budgetCut(config);
    if ((annual || plan.unassignedCut) && totalBudgetCut(weight, plan.unassignedCut) !== cut) invalid();
    // Older conversions depended on the fiscal state when the cut was made.
    // The eligible base is a subset of other spending. Old edits suppressed tiny cuts.
    if (!annual && !plan.unassignedCut && ((!weight && cut) || (weight > cut + .00000051 && (cut || weight > .0001)))) invalid();
  }
  if (allocatedShare(config, plan) !== config.pensionBudgetShare) invalid();
  return plan;
}

// A snapshot can carry an explicit choice on individual rows without
// a global Partidas switch. Never infer consent for other years from one row.
export const routesByYear = (config, plan) => plan ? Boolean(plan.perYear)
  : Boolean(config.paymentAdjustments?.some(r => r.routeSavings));

// A manual percentage replaces the total allocation. Otherwise apply only the
// change in taxes and the explicitly assigned part of the cut. A direct edit of
// the aggregate cut invalidates the breakdown, not the routing decision.
export function budgetAfterEdit(before, config, plan, manual = false) {
  // A partial edit without a destination keeps the existing choice on
  // that row. Only a snapshot can bring in a legacy fixed coefficient.
  const prior = before.fiscalRescues ?? [];
  if (config.fiscalRescues?.length) {
    config = { ...config, fiscalRescues: config.fiscalRescues.map(row => {
      if (row.irpfPensionShare != null) return row;
      const previous = prior.find(p => p.year === row.year);
      if (previous?.irpfPensionShare != null) return { ...row, irpfPensionShare: previous.irpfPensionShare };
      if (row.year === 2027 && (!previous || (!previous.irpfExtraPoints && row.irpfExtraPoints))) {
        return { ...row, irpfPensionShare: 0 };
      }
      return row;
    }) };
  }
  const changedCut = budgetCut(before) !== budgetCut(config);
  const changedTax = taxShareForPensions(before) !== taxShareForPensions(config);
  const perYear = routesByYear(before, plan);
  const annual = plan?.annual || perYear;
  if (annual) {
    const route = manual ? false : perYear ? null : plan.route;
    config = { ...config, paymentAdjustments: routeCalendar(config.paymentAdjustments, route) };
  }
  if (manual) {
    // Record a manual allocation even before the first cut. An absent plan
    // would otherwise turn the default checkbox back on when Partidas opens.
    const reset = { base: config.pensionBudgetShare, ...taxReference(config), route: false, rate: 0 };
    if (!plan || annual) reset.annual = true;
    if (!changedCut && plan?.cuts) {
      reset.cuts = plan.cuts;
      if (plan.unassignedCut) reset.unassignedCut = plan.unassignedCut;
    }
    return { config, budgetPlan: reset };
  }
  const oldRow = prior.find(p => p.year === 2027 && p.irpfPensionShare == null);
  const currentRow = config.fiscalRescues?.find(p => p.year === 2027);
  // Removing, moving or zeroing the old row ends the fixed increment just
  // like choosing an annual destination. Release its manual reference once.
  const endsFixed = oldRow && (!currentRow?.irpfExtraPoints || currentRow.irpfPensionShare != null)
    && (oldRow.irpfExtraPoints > 0 || plan?.legacyIrpfTax);
  if (!changedTax && !endsFixed && (!changedCut || !plan)) {
    // A copy without a plan may express its per-year choice only through
    // marked rows. Remember that choice when editing or removing them,
    // even if the remaining calendar is empty or entirely unmarked.
    if (perYear && !plan && JSON.stringify(before.paymentAdjustments) !== JSON.stringify(config.paymentAdjustments)) {
      return { config, budgetPlan: { ...budgetAnchor(config), annual: true, perYear: true } };
    }
    return { config, budgetPlan: plan ?? null };
  }
  const next = { ...(plan ?? budgetAnchor(before)) };
  if (oldRow) {
    // Older plans only kept the aggregate. Attribute the old coefficient
    // only if it fits in that reference. A zero reference stays automatic.
    const fixed = next.legacyIrpfTax ?? legacyIrpfTax(before);
    if (fixed > 0 && fixed <= next.tax) {
      if (endsFixed) next.tax -= fixed;
      else if (currentRow) next.legacyIrpfTax = fixed;
    }
    if (endsFixed) delete next.legacyIrpfTax;
  }
  if (perYear && !plan) Object.assign(next, { annual: true, route: false, perYear: true });
  if (changedCut) {
    delete next.cuts;
    delete next.unassignedCut;
  }
  const share = allocatedShare(config, next);
  const ordinary = !plan && !annual && next.tax === 0 && next.base === DEFAULT_CONFIG.pensionBudgetShare;
  return { config: { ...config, pensionBudgetShare: share }, budgetPlan: ordinary ? null : next };
}
