// The pension that could be paid once a system breaks: next to the promised one,
// never instead of it. It is an editable assumption of the simulator, like the
// narrative of rescue and haircut (src/shared/crisis-narrative.js), and it does
// not change the engine's path. Official references (European Commission;
// data/sources/audit-pension-pagable-2026/): Portugal suspended the indexation of
// pensions from 2011 to 2015, except the lowest ones (Institutional Paper 040);
// in Greece the recalculation cut 1,4 of its 2 million retirees by 14 % on average,
// ≈ 10 % over all of them (study of the 2010–2018 pension reforms). Pure functions.

import { shortRunInflationRate } from './short-run-employment.js';

export const PAYABLE_PENSION_DEFAULTS = Object.freeze({
  // Years without positive nominal increases on public pensions in payment.
  // Portugal, 2011–2015 (since 1.41; 3 before).
  payablePensionFreezeYears: 4,
  // Cut of the pension from the haircut year (0.10 = 10 %).
  payablePensionCut: 0.10
});

export const PAYABLE_PENSION_RANGES = Object.freeze({
  payablePensionFreezeYears: [0, 10, true],
  payablePensionCut: [0, 0.5]
});

const freezeStart = verdict => verdict?.bailoutYear ?? verdict?.defaultYear ?? null;
const freezeYears = config => config.payablePensionFreezeYears ?? PAYABLE_PENSION_DEFAULTS.payablePensionFreezeYears;

function afterHaircut(year, verdict, config) {
  const cutFrom = verdict?.restructuringYear ?? verdict?.defaultYear ?? null;
  return Number.isInteger(cutFrom) && year >= cutFrom
    ? 1 - (config.payablePensionCut ?? PAYABLE_PENSION_DEFAULTS.payablePensionCut) : 1;
}

// Ordinary defined-benefit pension already in payment before the rescue.
// The separate path below uses the observed indices and actual award years.
// Without a run, follow the ordinary revaluation rule (prior CPI or manual).
export function payablePensionFactor(year, verdict, config = {}, years = []) {
  const start = freezeStart(verdict);
  if (!Number.isInteger(start) || year < start) return 1;
  let factor = afterHaircut(year, verdict, config);
  const last = Math.min(year, start + freezeYears(config) - 1);
  for (let y = start; y <= last; y++) {
    const row = years.find(r => r.year === y);
    const cpi = Math.max(0, shortRunInflationRate(y - 1, config) ?? config.inflationRate ?? 0.02);
    const rate = config.pensionRevaluationRate ?? 0;
    const fallback = config.pensionRevaluationMode === 'manual' ? rate
      : config.pensionRevaluationMode === 'cpi-points' ? cpi + rate : cpi;
    factor /= 1 + Math.max(0, row?.pensionNominalRevaluation ?? fallback);
  }
  return factor;
}

// For each payment in this year, undo only the positive nominal increases
// since the later of the rescue and the first January after its award.
// A skipped rise is never recovered. Deaths, public cuts and entry dates
// come from the run, and there is no second calculation of notional reserves.
function frozenLoss(row, basis, window) {
  let loss = 0;
  for (let i = 0; i < basis.indexed.length; i++) {
    const awardYear = basis.opening + i;
    let indexed = 1, points = 1, first = 1, second = 1;
    for (const step of window) {
      if (step.year <= awardYear) continue;
      const b = step.pensionFreezeBasis;
      indexed /= Math.max(1, b.indexedNominal);
      if (basis.points) points /= Math.max(1, b.pointsNominal);
      if (basis.ndc) {
        const previous = second;
        second = previous / Math.max(1, b.ndcFirstNominal * b.ndcHalf);
        first = step.year === row.year ? previous / Math.max(1, b.ndcFirstNominal) : second;
      }
    }
    loss += basis.indexed[i] * (1 - indexed);
    if (basis.points) loss += basis.points[i] * (1 - points);
    if (basis.ndc) loss += basis.ndc[0][i] * (1 - first) + basis.ndc[1][i] * (1 - second);
  }
  // The by-award payments are scheduled amounts before the calendar cut.
  return loss * (1 - (row.paymentAdjustment?.policy?.publicPensionCut ?? 0));
}

/**
 * The promised average pension of a year's row, per retiree and year (real euros): before the cut of public pensions
 * the reader set in «Calendario» (Recortes), which the engine applies (1.96). Without a cut, the average pension.
 */
export function promisedPensionAnnual(row) {
  const adj = row.paymentAdjustment;
  if (!adj?.policy?.publicPensionCut || !(row.retirees > 0)) return row.averagePensionAnnual;
  const scheduled = (adj.scheduledLegacyBenefits ?? 0) + (adj.scheduledPaygBenefits ?? 0) + (adj.scheduledNdcBenefits ?? 0);
  const fundedPart = (row.fundedBenefits ?? 0) - (row.fundedBenefitsNoClaim ?? 0);
  return (scheduled + fundedPart) / row.retirees;
}

/**
 * Hypothetical average, after the calendar's actual cuts. Only public
 * retirement benefits can lose an increase or be cut by the rescue.
 * Preserve the private annuities of retirees and exclude noClaim as in the
 * engine's own average. Older/synthetic rows may lack the by-award split.
 */
export function payablePensionAnnual(row, verdict, config = {}, years = []) {
  const start = freezeStart(verdict);
  if (!Number.isInteger(start) || row.year < start) return row.averagePensionAnnual;
  const publicPart = row.publicRetirementBenefits;
  const basis = row.pensionFreezeBasis;
  const end = Math.min(row.year, start + freezeYears(config) - 1);
  const window = years.filter(r => r.year >= start && r.year <= end && r.pensionFreezeBasis);
  if (!(row.retirees > 0) || !Number.isFinite(publicPart)) {
    return row.averagePensionAnnual * payablePensionFactor(row.year, verdict, config, years);
  }
  const payable = basis && window.length === end - start + 1
    ? Math.max(0, publicPart - frozenLoss(row, basis, window)) * afterHaircut(row.year, verdict, config)
    : publicPart * payablePensionFactor(row.year, verdict, config, years);
  if (payable === publicPart) return row.averagePensionAnnual;
  const fundedPart = (row.fundedBenefits ?? 0) - (row.fundedBenefitsNoClaim ?? 0);
  return (payable + fundedPart) / row.retirees;
}
