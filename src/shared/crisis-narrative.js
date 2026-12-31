// The milestones of the common verdict, in two layers (docs/PLAN-RIESGO-Y-RELATO.md):
// 1. the risk of fiscal stress (src/shared/sovereign-risk.js): sourced and
//    contrasted with history;
// 2. the narrative of rescue, haircut and default deduced from that risk with
//    editable rules. These are assumptions of the project: no published rule
//    says when a rescue becomes a haircut or a default.
// Pension adequacy is a third, separate dimension: it never mixes with the debt.
import { describeRiskPath } from './sovereign-risk.js';
import { describeCashStress } from './cash-stress.js';
import { pensionToWage } from '../sustainability.js';
import { num, numUnderFloor } from './number-format.js';

export const NARRATIVE_DEFAULTS = Object.freeze({
  enabled: true,
  // Rescue: this many years in a row of high risk while the debt does not stabilise.
  bailoutYears: 2,
  // Haircut: after the rescue, this many more years of high risk without the debt stabilising.
  restructuringYears: 3,
  // «Sin rescate»: the rescue is not granted and the State defaults the year after.
  noRescue: false
});

export const PENSION_ADEQUACY_DEFAULTS = Object.freeze({ floor: 0.40 });

/** Options of the three layers from a configuration (missing keys → defaults). */
export function verdictOptions(config = {}) {
  const num = (key, fallback) => Number.isFinite(config[key]) ? config[key] : fallback;
  const risk = Object.fromEntries([['highIndex', 'riskHighIndex'], ['moderateIndex', 'riskModerateIndex'],
    ['sustainYears', 'riskSustainYears'], ['stabilisationYears', 'riskStabilisationYears'], ['fundBackingWeight', 'crisisFundBackingWeight']]
    .filter(([, key]) => Number.isFinite(config[key])).map(([option, key]) => [option, config[key]]));
  return {
    risk,
    narrative: {
      enabled: num('narrativeMilestones', 0) === 1,
      bailoutYears: num('narrativeBailoutYears', NARRATIVE_DEFAULTS.bailoutYears),
      restructuringYears: num('narrativeRestructuringYears', NARRATIVE_DEFAULTS.restructuringYears),
      noRescue: num('narrativeNoRescue', 0) === 1
    },
    pension: { floor: num('pensionAdequacyFloor', PENSION_ADEQUACY_DEFAULTS.floor) }
  };
}

const pct = x => `${num(x * 100, 12)} %`;

// 4.2.3: decide from the settled accounts of the request year alone. Taxes and cuts
// carry their current policy date until replaced. A debt exchange is a one-off event,
// including a change of maturity without a haircut, and needs debt to exchange.
function effectivePolicyYear(years, decisionYear) {
  const row = years.find(p => p.year === decisionYear);
  const taxes = row?.fiscalRescue, cuts = row?.paymentAdjustment, debt = row?.debtRestructuring;
  const dates = [];
  if (taxes?.netRevenue > 0) dates.push(taxes.policy?.year);
  if (cuts?.publicPensionPaymentReduction > 0 || cuts?.otherSpendingReduction > 0) dates.push(cuts.policy?.year);
  if (debt?.originalPrincipalNominal > 0) dates.push(decisionYear);
  const active = dates.filter(y => Number.isInteger(y) && y > years[0].year && y <= decisionYear);
  return active.length ? Math.min(...active) : null;
}

/**
 * Rescue, haircut and default years from a risk path (`describeRiskPath`).
 * @param {object} risk
 * @param {object} [rules]  NARRATIVE_DEFAULTS overrides
 * @param {object} [o]      Closed engine years. A grant on the «sin rescate» path requires evidence in the request year.
 */
export function describeNarrative(risk, rules = {}, { years = [] } = {}) {
  const r = { ...NARRATIVE_DEFAULTS, ...rules };
  const none = { rules: r, requestedYear: null, rescuePolicyYear: null, bailoutYear: null, restructuringYear: null, defaultYear: null, bailoutReason: null, restructuringReason: null, defaultReason: null };
  if (!r.enabled || !risk?.path) return none;
  const stabilisationYears = risk.options.stabilisationYears;
  const future = risk.path.filter(p => p.index != null);
  const bailout = future.find(p => p.highRun >= r.bailoutYears && p.unstableRun >= stabilisationYears);
  if (!bailout) return none;
  const rescuePolicyYear = effectivePolicyYear(years, bailout.year);
  const granted = !r.noRescue || rescuePolicyYear !== null;
  const out = { ...none, requestedYear: bailout.year, rescuePolicyYear, bailoutYear: granted ? bailout.year : null,
    bailoutReason: `Supuesto del simulador: ${r.bailoutYears} años seguidos de tensión, con los intereses por encima de 9 € por cada 100 € que entran y la deuda subiendo desde ${bailout.year - bailout.unstableRun + 1} llevan a pedir un rescate.` };
  if (!granted) {
    const next = future.find(p => p.year === bailout.year + 1);
    if (next) {
      out.defaultYear = next.year;
      out.defaultReason = `Supuesto del simulador («sin rescate»): el rescate de ${bailout.year} no llega y al año siguiente el Estado deja de poder pagar.`;
    }
    return out;
  }
  let run = 0;
  for (const p of future.filter(p => p.year > bailout.year)) {
    run = p.level === 'high' && p.unstableRun > 0 ? run + 1 : 0;
    if (run >= r.restructuringYears) {
      out.restructuringYear = p.year;
      out.restructuringReason = `Supuesto del simulador: tras el rescate de ${bailout.year}, ${r.restructuringYears} años más de tensión sin que la deuda baje llevan a una quita.`;
      break;
    }
  }
  return out;
}

/**
 * Paid pension over effective earnings per person, against a floor
 * (ILO Convention 102: 40 %). The engine's `replacementRate` already comes after
 * any pension cut in payment (it divides the benefits actually paid), so the cut
 * is not applied again here. A different measure from the Convention's (one
 * beneficiary against his own wage): the floor is a reference, editable.
 */
export function describePensionAdequacy(years = [], { floor = PENSION_ADEQUACY_DEFAULTS.floor } = {}) {
  const path = years.map(point => {
    // The same measure as your limits (src/domain/consola-measures.js) and
    // src/sustainability.js: benefits paid divided by effective earnings per person.
    const rate = pensionToWage(point);
    return { year: point.year, rate, adequate: rate == null ? null : rate >= floor };
  });
  const first = path.slice(1).find(p => p.adequate === false);
  return { floor, path, firstInsufficientYear: first?.year ?? null,
    reason: first ? `La pensión media cae al ${numUnderFloor(first.rate * 100, 1, floor * 100)} % del salario efectivo por persona, por debajo del mínimo del ${pct(floor)}${floor === 0.4 ? " (referencia orientativa del Convenio 102 de la OIT)" : ""}.` : null };
}

/**
 * The verdict milestones of a projection. Keeps the shape the journey, the
 * stops and the verdict read (first bailout, restructuring and default years
 * with their reasons and stations) and adds the risk and adequacy layers.
 * @param {object[]} stations  train stations (one per engine year)
 * @param {object} o
 * @param {object[]} o.years   engine years, same order as the stations
 * @param {object} [o.config]
 */
export function summarizeCollapseMilestones(stations = [], { years = [], config = {} } = {}) {
  const opts = verdictOptions(config);
  // 2.2.0 (Mesa 006): the verdict is judged by cash stress (interest per 100 of revenue, with the debt in years of
  // revenue rising); the S0 index is kept beside it as an informative line, «Regla europea (con PIB)». Each entry of
  // the path keeps S0's index, firing and vars, and takes its level and runs from the cash rule.
  const european = describeRiskPath(years, opts.risk);
  const cash = describeCashStress(years);
  const path = european.path.map((p, k) => ({ ...p, s0Level: p.level, ...cash.path[k] }));
  const stabilisationYears = european.options.stabilisationYears;
  const notStabilising = path.find(p => p.unstableRun >= stabilisationYears);
  const risk = { ...cash, path, options: { ...european.options, ...cash.options },
    debtNotStabilisingFrom: notStabilising ? notStabilising.year - stabilisationYears + 1 : null, nearMiss: null };
  // Use the same decision rule as the optional S0 premium, here with the cash-stress path.
  const narrative = describeNarrative(risk, opts.narrative, { years });
  // Reuse the closed European path and the same grant rule as rescueYearSoFar.
  // Its date governs only the optional surcharge on subsequent issues.
  let premiumTimeline = null;
  if (config.stressPremium && config.stressPremiumRate > 0 && !years[0]?.retro1985) {
    const premium = describeNarrative(european, opts.narrative, { years });
    const quoted = years.find(p => p.riskPremium?.stressPremiumRate > 0);
    const first = years.find(p => p.riskPremium?.stressPremiumRate > 0 && p.grossDebtIssuance > 0);
    const after = premium.bailoutYear == null ? null : years.find(p => p.year === premium.bailoutYear + 1);
    premiumTimeline = {
      firstQuoteYear: quoted?.year ?? null,
      firstChargeYear: first?.year ?? null, firstChargeRate: first?.riskPremium?.stressPremiumRate ?? null,
      requestYear: premium.requestedYear, grantYear: premium.bailoutYear, exclusionYear: after?.year ?? null
    };
  }
  const pension = describePensionAdequacy(years, opts.pension);
  stations.forEach((station, k) => {
    station.risk = risk.path[k] ?? null;
    station.pensionAdequacy = pension.path[k] ?? null;
  });
  const stationAt = year => stations.find(st => st.year === year) ?? null;
  return {
    // Risk layer (sourced).
    risk: { firstModerateYear: risk.firstModerateYear, firstHighYear: risk.firstHighYear,
      firstSustainedHighYear: risk.firstSustainedHighYear, debtNotStabilisingFrom: risk.debtNotStabilisingFrom, nearMiss: risk.nearMiss,
      highYears: risk.highYears, firstInheritedFallingYear: risk.firstInheritedFallingYear, options: risk.options },
    // S0 does not set the verdict. It can affect the optional premium.
    premiumTimeline,
    europeanRule: { firstModerateYear: european.firstModerateYear, firstHighYear: european.firstHighYear,
      firstSustainedHighYear: european.firstSustainedHighYear, sustainYears: european.options.sustainYears },
    firstStressYear: risk.firstModerateYear,
    firstHighRiskYear: risk.firstHighYear,
    firstSustainedHighYear: risk.firstSustainedHighYear,
    // Narrative layer (assumptions).
    narrative: { enabled: narrative.rules.enabled, rules: narrative.rules },
    // Calendar write-offs enter the debt ledger. A hypothetical haircut does not.
    appliedHaircuts: years.filter(p => p.debtWrittenOff > 0)
      .map(p => ({ year: p.year, rate: p.debtRestructuring?.policy?.haircut })),
    firstRescueRequestYear: narrative.requestedYear,
    firstBailoutYear: narrative.bailoutYear,
    firstBailoutReason: narrative.bailoutReason,
    firstBailoutStation: stationAt(narrative.bailoutYear),
    firstRestructuringYear: narrative.restructuringYear,
    firstRestructuringReason: narrative.restructuringReason,
    firstRestructuringStation: stationAt(narrative.restructuringYear),
    firstDefaultYear: narrative.defaultYear,
    firstDefaultReason: narrative.defaultReason,
    firstDefaultStation: stationAt(narrative.defaultYear),
    rescueActionYear: narrative.restructuringYear ?? narrative.bailoutYear ?? narrative.defaultYear,
    rescuedInYear: narrative.rescuePolicyYear,
    hasActiveRescue: narrative.rescuePolicyYear !== null,
    // Pension adequacy (separate).
    pensionInsufficientYear: pension.firstInsufficientYear,
    pensionInsufficientReason: pension.reason,
    pensionFloor: pension.floor,
    isSolventThrough2070: !risk.firstSustainedHighYear && !narrative.bailoutYear && !narrative.defaultYear
  };
}
