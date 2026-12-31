import { isCaptive, extraConfig, captiveStock } from './shared/fund-rules.js';
import { splitExchange } from './creditor-fund-loss.js';
import { settleAdditional } from './fund-sources.js';
import { pooledExtra, bandsActive } from './shared/fund-rules.js';
import { extraLedger, extraStock } from './fund-sources.js';
// V10+: includes post-retirement portfolio return on funded annuity reserves,
// post-retirement notional indexation on NDC reserves, and explicit transition
// vs structural pension gap and base-rate vs risk-snowball debt decomposition.
/** V4 supplies paid private/public pensions and all contributions to fiscal bases.
 * Cohort calculations are preserved verbatim from V2.
 * V2 forward engine: policy indexation also receives the scenario config.
 * The legacy simulation-core.js remains unchanged for its frozen experiments.
 * No data imports or global calendar. The base row is an annual-pace snapshot,
 * not a completed-year flow applied again to the opening fiscal stock.
 */
import { resolveConfig, weightsFor, paymentAdjustmentForYear } from './config-current-v10.js';
import { captiveAllocation, captiveSettlement } from './captive-portfolio.js';
import { applyCreditorFundLoss } from './creditor-fund-loss.js';
import { captiveRepressionRate, cohortTransitionWeights, cohortCapitalizationReturns, markBasePensioners, basePensionersLeft } from './progressive-transition.js';
import { MIN_MARKET_FACTOR } from './shared/market-shock.js';
import { cutDemandGap } from './shared/cut-multiplier.js';
import { labourKeys } from './shared/year-row.js';
import { ndcPhaseInWeights, ndcPhaseInShare, ndcBrakeFactor } from './shared/ndc-options.js';
import { pastRightsActive, pastRightsShare, pastRightsCapital, omitInactivePastRights } from './shared/ndc-past-rights.js';
import { stressPremiumRate } from './shared/stress-premium.js';
import { pointsSustainability } from './shared/points-system.js';
import { engineClausePath, closingClauseApplies, CLOSING_CLAUSE_RULE } from './shared/closing-clause.js';
import { lafferHours, lafferFullActive, LAFFER_DEFAULTS } from './shared/laffer-response.js';
import { RETIREMENT_DELAY_SUPPORT } from './shared/retirement-delay.js';
import { omitDefaultInvestmentShare } from './shared/public-capital.js';
import { generationAgeShift, omitDefaultAgeSteps } from './shared/retirement-age-steps.js';
import { isCommonFund } from './shared/scenario-labels.js';
import { shortRunInflationRate } from './shared/short-run-employment.js';

export function createSimulator(context) {
  const { base: COHORT_BASE, defaults: DEFAULT_CONFIG, retirementContributionShare: RETIREMENT_CONTRIBUTION_SHARE,
    initialCohorts, entrantCohorts, employmentExposure, referenceEmployment, referenceWage,
    outputPerWorker, newAwardRate, halfYearSurvival, annuityFactor, pensionInPaymentRealIndex,
    otherPensionSpendingShare, initialFiscalAccounts, publicAccounts } = context;
  const BASE_YEAR = COHORT_BASE.baseYear, END_YEAR = COHORT_BASE.endYear;
  const BASE_WAGE = COHORT_BASE.wage, CAREER_YEARS = COHORT_BASE.careerYears;
function contributionRates(year, config) {
  const rates = context.contributionRates
    ? context.contributionRates(year, config)
    : { retirementRate: config.contributionRate * RETIREMENT_CONTRIBUTION_SHARE,
      protectedRate: config.contributionRate * (1 - RETIREMENT_CONTRIBUTION_SHARE) };
  if (!rates || !Number.isFinite(rates.retirementRate) || rates.retirementRate < 0 ||
      !Number.isFinite(rates.protectedRate) || rates.protectedRate < 0) {
    throw new RangeError('Contribution rates must be finite nonnegative payroll shares');
  }
  const meiRate = rates.meiRate ?? 0;
  if (!Number.isFinite(meiRate) || meiRate < 0 || meiRate > rates.protectedRate) throw new RangeError('Invalid earmarked MEI rate');
  return { retirementRate: rates.retirementRate, protectedRate: rates.protectedRate, meiRate };
}
function sumStock(cohorts, key) {
  return cohorts.reduce((sum, item) => sum + item[key] * item.size, 0);
}

// Retirement benefits paid to the people counted in `retirees` (the same rule as payablePensionAnnual).
const retireeBenefits = flows => flows.retirementBenefits - (flows.fundedBenefitsNoClaim ?? 0);

function output(year, wage, workers, retirees, gdp, flows, accounts, cohorts, assetsStart) {
  // Only contributory retirement beneficiaries enter this cohort denominator, so the numerator leaves out the
  // funded annuities of people who are not counted as retirees (noClaim; audit 1.85, 1).
  const averagePensionAnnual = retirees > 0 ? retireeBenefits(flows) / retirees : 0;
  // One pass over the cohorts (up to ~64,000 by 2070). Each total adds the same
  // terms in the same order as separate filter/reduce passes would, so the
  // floating-point results are identical; only the repeated walks are gone.
  let closingRetirementAnnualRate = 0, closingRetirementCount = 0, scheduledPublicRetirementRate = 0;
  let fundedAssets = 0, activeFundedAssets = 0, retiredFundedAssets = 0, preservedFundedAssets = 0, notionalBalance = 0;
  for (const c of cohorts) {
    fundedAssets = fundedAssets + c.fundedAssets * c.size;
    if (c.retired) retiredFundedAssets = retiredFundedAssets + c.fundedAssets * c.size;
    else activeFundedAssets = activeFundedAssets + c.fundedAssets * c.size;
    preservedFundedAssets = preservedFundedAssets + (c.preservedFundedAssets ?? c.fundedAssets) * c.size;
    if (c.side) {
      const assets = c.side.fundedAssets * c.size;
      fundedAssets += assets;
      if (c.retired) retiredFundedAssets += assets;
      else activeFundedAssets += assets;
      preservedFundedAssets += c.side.preservedFundedAssets * c.size;
      if (c.retired && c.hasWorked) closingRetirementAnnualRate += c.side.fundedAnnual * c.size;
    }
    notionalBalance = notionalBalance + c.ndcBalance * c.size;
    if (c.retired && c.hasWorked) {
      closingRetirementAnnualRate = closingRetirementAnnualRate + c.size * (c.legacyAnnual + c.paygAnnual + c.ndcAnnual + c.fundedAnnual);
      closingRetirementCount = closingRetirementCount + c.size;
      scheduledPublicRetirementRate = scheduledPublicRetirementRate + c.size * (c.legacyAnnual + c.paygAnnual + c.ndcAnnual);
    }
  }
  const publicCut = flows.paymentAdjustment?.policy.publicPensionCut ?? 0;
  // «Per contributor» means per person who works (1.56): the full Laffer response lowers
  // the hours, and with them the full-time equivalents (`workers`), not the persons
  // (`workingPersons`, docs/PLAN-1.56-LOTE.md). Without lost hours the two are the same.
  const persons = flows.workingPersons ?? workers;
  const fundedAssetsPerWorker = persons > 0 ? fundedAssets / persons : 0;
  const activeFundedAssetsPerWorker = persons > 0 ? activeFundedAssets / persons : 0;
  const preservedFundedAssetsPerWorker = persons > 0 ? preservedFundedAssets / persons : 0;
  const preservedRetirementBenefits = (flows.publicRetirementBenefits ?? 0) + (flows.preservedFundedBenefits ?? 0)
    - (flows.preservedFundedBenefitsNoClaim ?? 0);
  const averagePensionPreserveCapitalAnnual = retirees > 0 ? preservedRetirementBenefits / retirees : 0;
  // Pension over the average wage. With the full Laffer response, `wage` is the pay of a
  // full-time equivalent worker and each person works `hours` of it: the pension is set
  // against what a worker actually earns, the base its rights were earned on (1.54,
  // docs/PLAN-1.54-LAFFER-COMPLETO.md). Otherwise the two are the same.
  const averageEarnings = flows.lafferHours ? wage * flows.lafferHours.hours : wage;
  const replacementRatePreserveCapital = averageEarnings > 0 ? averagePensionPreserveCapitalAnnual / averageEarnings : 0;
  const structuralPensionGap = accounts.pensionGap - flows.fundedContributions;
  return {
    year, workers, retirees, wage, gdp, ...flows, ...accounts,
    // 3.0-a · The common contract of the row (src/shared/year-row.js): what is left of the average wage after the
    // worker's contribution and income tax.
    ...labourKeys({ wage, workers, priceIndex: accounts.priceIndex, revenueDrivers: accounts.revenueDrivers, fiscalComposition: accounts.fiscalComposition }),
    closingRetirementCount,
    closingRetirementAnnualRate: publicCut ? closingRetirementAnnualRate - publicCut * scheduledPublicRetirementRate : closingRetirementAnnualRate,
    ...(flows.paymentAdjustment ? { paymentAdjustment: { ...flows.paymentAdjustment,
      ...accounts.paymentSpendingAdjustment, scheduledClosingRetirementAnnualRate: closingRetirementAnnualRate } } : {}),
    labourProductivity: gdp / workers, payrollGDP: workers * wage / gdp,
    referenceWorkers: referenceEmployment(year),
    // The reference is employment in persons (Ageing Report 2024).
    employmentResidual: persons - referenceEmployment(year),
    debtGDP: accounts.debt / gdp * 100,
    baseRateDebtGDP: (accounts.baseRateDebt ?? accounts.debt) / gdp * 100,
    riskPremiumDebtSnowballGDP: (accounts.riskPremiumDebtSnowball ?? 0) / gdp * 100,
    pensionGapGDP: accounts.pensionGap / gdp * 100,
    transitionContributions: flows.fundedContributions,
    transitionContributionsGDP: flows.fundedContributions / gdp * 100,
    legacyBenefitsGDP: flows.legacyBenefits / gdp * 100,
    structuralPensionGap,
    structuralPensionGapGDP: structuralPensionGap / gdp * 100,
    publicPensionSpendingGDP: flows.publicBenefits / gdp * 100,
    stateBalanceGDP: accounts.stateBalance / gdp * 100,
    averagePensionAnnual,
    replacementRate: averagePensionAnnual / averageEarnings,
    ...(flows.lafferHours ? { averageEarningsAnnual: averageEarnings } : {}),
    averagePensionPreserveCapitalAnnual, replacementRatePreserveCapital,
    fundedAssets,
    // Every euro entering this fund comes from diverted payroll contributions
    // or a return on assets already invested. No unfinanced reserve or match.
    fundedExternalContributions: 0,
    fundedReserveTransfers: 0,
    // One contribution, one destination: the retirement contribution of the payroll minus what the cohorts sent to
    // the funded, notional and pay-as-you-go parts (0 up to rounding; since 1.72 it measures, review 3).
    contributionAllocationResidual: flows.paygContributions === undefined ? flows.totalContributions - flows.publicContributions - flows.fundedContributions
      : flows.retirementContributions - flows.fundedContributions - flows.notionalCredits - flows.paygContributions,
    fundedBalanceResidual: fundedAssets - assetsStart - flows.fundedContributions - (flows.fundedExtraContributions ?? 0) - flows.fundedInvestmentReturn
      + flows.fundedBenefits + flows.fundedBequests + flows.fundedRestructuringLoss,
    fundedAssetsGDP: fundedAssets / gdp * 100,
    activeFundedAssets,
    retiredFundedAssets,
    fundedAssetsPerWorker,
    activeFundedAssetsPerWorker,
    preservedFundedAssets,
    preservedFundedAssetsGDP: preservedFundedAssets / gdp * 100,
    preservedFundedAssetsPerWorker,
    // Active fictitious credits plus the collective reserve of converted NDC pensions.
    notionalBalance,
    notionalBalancePerWorker: persons > 0 ? notionalBalance / persons : 0,
    totalAssetsStart: assetsStart, fundedAssetsStart: assetsStart
  };
}

// hoursScale (1 except for the full Laffer response's probe) scales the hours of the
// base year, and with them payroll, contributions and GDP; pensions do not move.
function initialYear(cohorts, config, hoursScale = 1) {
  const workers = COHORT_BASE.workers * hoursScale;
  const retirees = COHORT_BASE.retirees;
  const gdp = COHORT_BASE.gdp * hoursScale;
  const rates = contributionRates(BASE_YEAR, DEFAULT_CONFIG);
  const retirementContributions = workers * BASE_WAGE * rates.retirementRate;
  const protectedContributions = workers * BASE_WAGE * rates.protectedRate;
  const totalContributions = retirementContributions + protectedContributions;
  const legacyBenefits = retirees * BASE_WAGE * COHORT_BASE.legacyReplacementRate;
  const otherAccounts = context.otherPensionAccounts?.(BASE_YEAR, COHORT_BASE.gdp);
  const otherPensionBenefits = otherAccounts?.annualBenefits ?? COHORT_BASE.gdp * otherPensionSpendingShare(BASE_YEAR, COHORT_BASE.gdp);
  const publicBenefits = legacyBenefits + otherPensionBenefits;
  // The base snapshot uses the reference policy. The facade fixes its debt too.
  const accounts = initialFiscalAccounts(gdp, publicBenefits, totalContributions,
    DEFAULT_CONFIG, config.initialDebtGDP, workers * BASE_WAGE * rates.meiRate,
    { workers, retirees, totalPensionBenefits: publicBenefits, totalPensionContributions: totalContributions });
  return output(BASE_YEAR, BASE_WAGE, workers, retirees, gdp, {
    totalContributions, publicContributions: totalContributions, fundedContributions: 0, fundedExtraContributions: 0, ndcBrake: 1, pointsFactor: 1,
    futureScenario: context.futureScenarioAt(BASE_YEAR, config), eligibleWorkers: workers,
    workingPersons: COHORT_BASE.workers,
    displacedWorkers: 0, displacementSupport: 0, spendingGDP: gdp, spendingReferenceGDP: gdp,
    spendingOtherDelta: 0, spendingPensionDelta: 0, cumulativeInterest: 0,
    newAwardTechnicalRate: null, fundedAnnualAdjustment: 0,
    ...extraLedger(false, false, 0).close(cohorts, 0, 0),
    ordinaryAwards: 0, extraAwards: 0, ordinaryRecipients: 0, extraRecipients: 0,
    fundedAwards: 0, fundedRecipients: 0, fundedAwardCoverage: null, fundedRecipientCoverage: 0,
    capitalPerFundedAward: null, annuityPerFundedAward: null,
    retirementContributions, protectedContributions,
    publicRetirementContributions: retirementContributions,
    legacyBenefits, paygBenefits: 0, ndcBenefits: 0, fundedBenefits: 0,
    otherPensionBenefits, retirementBenefits: legacyBenefits,
    publicRetirementBenefits: legacyBenefits,
    publicBenefits, totalBenefits: publicBenefits, fundedInvestmentReturn: 0, fundedHaircutLoss: 0,
    fundedTermsLoss: 0, fundedRestructuringLoss: 0,
    fundedBequests: 0, preservedFundedBenefits: 0, preservedRetiredBequests: 0, preservedTotalBequests: 0,
    newAwardFundedCapitalPerRetiree: 0, newAwardInterestOnlyAnnual: 0, newAwardAnnuityAnnual: 0, newAwardPublicAnnual: 0,
    effectiveFundedWeight: 0, effectiveNdcWeight: 0, effectivePaygWeight: 1,
    notionalRightsExtinguished: 0, notionalInheritanceGains: 0, notionalRevaluation: 0,
    notionalCredits: 0, notionalBalanceStart: 0, activeDeaths: 0, retiredDeaths: 0,
    fundedMortalityCredits: 0, notionalMortalityCredits: 0, retirementAgeLinkOffset: 0,
    ...(context.trackRetirementFlows ? { newRetirementAwards: 0, reclassifiedRetirementEntries: 0,
      careerRetirementAwards: 0, careerAwardFundedCapitalPerRetiree: null, careerAwardInterestOnlyAnnual: null,
      retirementFlowDiagnostics: null } : {}),
    ...(otherAccounts ? { closingOtherPensionAnnualRate: otherAccounts.closingAnnualRate } : {})
  }, accounts, cohorts, 0);
}

/**
 * Two semesters per year, with payment/contribution then mortality in each.
 * Existing workers reaching retirement age convert at midyear. New adult
 * entrants already beyond that age do not receive an invented domestic career.
 * Active deaths return invested assets as private bequests and extinguish NDC
 * claims. At retirement, NDC/funded balances buy a pooled annuity:
 * deceased retirees' reserves remain in the cohort, never a Treasury receipt.
 * Funded annuity reserves continue to earn the net portfolio return during
 * retirement, and NDC reserves revalue with the notional payroll index.
 */
function simulate(input = {}, runtime = {}) {
  const config = resolveConfig(input, DEFAULT_CONFIG);
  // Optional, run-only market path for risk experiments: a deviation added to the
  // funds' real return in each listed year. It is not part of the saved config;
  // without it the result is identical to before.
  const returnShocks = runtime?.returnShocks ?? null;
  if (returnShocks !== null) {
    if (typeof returnShocks !== 'object' || Array.isArray(returnShocks)) throw new RangeError('returnShocks must map years to deviations');
    for (const [year, value] of Object.entries(returnShocks)) {
      if (!/^\d{4}$/.test(year) || !Number.isFinite(value) || value < -0.6 || value > 0.6) throw new RangeError(`Invalid return shock for ${year}`);
    }
  }
  // Only today's PAYG law carries the clause, unless it is activated by hand elsewhere.
  if (!closingClauseApplies(config)) return run(config, returnShocks, null, END_YEAR, runtime?.distribution===true,runtime?.joint===true?true:runtime?.channel);
  const mode = config.closingClause;
  // The 2023 closing clause (src/shared/closing-clause.js). A first run to 2050, without
  // the surcharge, is the projection every evaluation looks at; the second run applies
  // the MEI surcharge they legislate. Actual hours in the second run may respond to the surcharge.
  const probe = run(config, returnShocks, null, Math.min(END_YEAR, CLOSING_CLAUSE_RULE.windowTo),false,runtime?.joint===true?true:runtime?.channel);
  const referenceRate = { ...config, contributionRate: DEFAULT_CONFIG.contributionRate };
  // Evaluate the change on the same payroll. Only public revenue offsets
  // public pension spending. Voluntary saving is outside the ordinary rate.
  const rateDeviation = (year, row) => {
    if (year <= BASE_YEAR) return 0;
    const rates = contributionRates(year, config), ref = contributionRates(year, referenceRate);
    const total = rates.retirementRate + rates.protectedRate - (ref.retirementRate + ref.protectedRate);
    return total - (rates.retirementRate - ref.retirementRate) * row.effectiveFundedWeight;
  };
  const clause = engineClausePath(probe.years, rateDeviation, mode, END_YEAR, context.priorClauseForecast);
  const result = run(config, returnShocks, clause, END_YEAR, runtime?.distribution===true,runtime?.joint===true?true:runtime?.channel);
  return { ...result, closingClause: { mode, evaluations: [...clause.evaluations], ramps: [...clause.ramps] } };
}

// Share of the hours removed to measure what the bases take when no hours are lost.
const LAFFER_PROBE = 0.01;
/** Public revenue lost per euro of labour compensation when a share of the hours goes:
 *  `more` has the hours of `less` plus `share` of them; the Laffer lines are left out. */
function revenueTake(more, less, share) {
  const revenue = a => a.totalPublicRevenue - (a.fiscalComposition?.lafferRevenueResponse ?? 0);
  const compensation = more.revenueDrivers.compensationNominal / more.priceIndex;
  const take = (revenue(more) - revenue(less)) / share / compensation;
  return Number.isFinite(take) && take > 0 ? take : null;
}

function ordinaryCareerAge(birthYear, config) {
  const age = (config.retirementAgeStepYears ?? 0) > 0
    ? COHORT_BASE.retirementAge + generationAgeShift(birthYear, config.retirementAge - COHORT_BASE.retirementAge, config.retirementAgeStepYears, COHORT_BASE.retirementAge)
    : config.retirementAge;
  return age + (context.exitPathRise?.(birthYear, config) ?? 0);
}

function run(config, returnShocks, clause, lastYear, distribution=false,joint=false) {
  const adaptation = config.spendingAdaptation ?? 1;
  const issueHalfRate = config.independentAnnuity ? Math.sqrt(1 + config.annuityRate) - 1 : null;
  let referenceAnchor = null, cumulativeInterest = 0;
  const spendingBase = config.productivityHistoric || config.productivityGrowth ? { ...config, productivityHistoric: 0, productivityGrowth: 0 } : null;
  const weights = weightsFor(config);
  // The full Laffer response needs the year's wedge before the cohorts work.
  const lafferFull = lafferFullActive(config) && typeof context.lafferWedgeAhead === 'function';
  // The configuration says whether the retirement ages follow the Ageing Report path (1.66).
  let cohorts = initialCohorts(config);
  const commonFund = isCommonFund(config);
  const extraCommon = pooledExtra(config);
  const bySalary = bandsActive(config);
  const sideConfig = extraConfig(config);
  const mainCaptive = isCaptive(config), sideCaptive = isCaptive(sideConfig);
  // The 'pension-runoff' pace follows those already paid a pension in the base year.
  const followRunoff = config.transitionMode === 'pension-runoff';
  const basePensioners = followRunoff ? markBasePensioners(cohorts) : 0;
  const years = [initialYear(cohorts, config)];
  // Public revenue the engine's bases lose per euro of labour compensation when hours
  // fall (the Laffer lines aside), measured each year and read the next one. The
  // base year's comes from the same year with 1 % fewer hours.
  let lafferRevenueTake = lafferFull ? revenueTake(years[0], initialYear(initialCohorts(config), config, 1 - LAFFER_PROBE), LAFFER_PROBE) : null;

  for (let year = BASE_YEAR + 1; year <= lastYear; year++) {
    const previous = years[years.length - 1];
    cohorts = cohorts.filter(item => item.size > 0);
    const pensionersLeft = followRunoff ? basePensionersLeft(cohorts, basePensioners) : 1;
    // Existing balances alone bear an opening sovereign value change. This precedes
    // entrants, contributions, returns, deaths and new annuity conversions.
    const restructuring = config.debtRestructurings.find(policy => policy.year === year);
    // A captive fund holds the State's own bonds: a haircut reaches all of it, not a global portfolio's slice
    // (decision of the author, 24/11/2026; docs/REVISION-ADVERSARIAL-2026-11-24.md, C1).
    // It keeps the exchanged bonds, so it loses their face value and then earns their new coupon (since 1.75).
    const exposure = restructuring && config.capitalizationStyle === 'sovereign-captive' ? { ...restructuring, fundedSovereignShare: 1, faceValueOnly: true } : restructuring;
    const creditorLoss = !restructuring ? null : sideConfig
      ? splitExchange(cohorts, previous, restructuring, mainCaptive, sideCaptive)
      : applyCreditorFundLoss(cohorts, previous, exposure);
    const extra = extraLedger(commonFund, extraCommon, previous.extraFundedAssets);
    const extraLoss = creditorLoss ? previous.extraFundedAssets - cohorts.reduce((sum, item) => sum + extraStock(item) * item.size, 0) : 0;
    const incoming = entrantCohorts(year, config.entrantGrowth, config);
    if (config.transitionMode === 'new-entrants' || (bySalary && config.salaryNewOnly)) {
      // Only new cohorts. The opening stock is already affiliated even if temporarily inactive.
      for (const item of incoming) item.entryYear ??= year;
    }
    cohorts.push(...incoming);
    // Optional observed-flow contexts split participants without changing their
    // per-person rights. Exposure and conversion then read the SAME plan.
    const prepared = context.prepareYearCohorts?.(cohorts, year, config);
    if (prepared) cohorts = prepared.cohorts;
    const wage = referenceWage(year, config.realWageGrowth, config);
    // Already inside the wage and the output per worker (1.60); here it only reaches the row.
    const capitalFactor = context.publicCapitalFactor?.(year, config) ?? 1;
    const futureScenario = context.futureScenarioAt(year, config);
    // The closing clause's MEI surcharge: earmarked like the MEI, inside the protected rate.
    const surchargeRate = clause ? clause.rate(year) : 0;
    // Full Laffer response (src/shared/laffer-response.js, docs/PLAN-1.54-LAFFER-COMPLETO.md),
    // off by default: the hours lost to this year's labour tax wedge lower full-time
    // equivalent employment, so payroll, contributions, new rights, funded contributions
    // and GDP fall by the same share. The wage per hour and rights already earned do not.
    // The hours fall just enough for the engine's own bases to lose what the source loses
    // (revenuePerCompensation), so the separate revenue line has almost nothing left to do.
    const hoursResponse = lafferFull ? lafferHours({ dTau: context.lafferWedgeAhead(year, config, previous, surchargeRate), year,
      selfFinancing: config.lafferSelfFinancing ?? LAFFER_DEFAULTS.selfFinancing,
      adjustYears: config.lafferAdjustYears ?? LAFFER_DEFAULTS.adjustYears, revenuePerCompensation: lafferRevenueTake }) : null;
    const inWindow = returnShocks?.[year] != null;
    const episode = (joint===true||joint==='labour') && inWindow;
    const fiscalHours = hoursResponse?.hours ?? 1;
    const hours = fiscalHours * (episode ? .95 : 1);
    const bands = bySalary ? context.salaryBands(year, config, hours) : null;
    // Keep pre-existing service and non-retirement pension commitments. New
    // scenario shocks must not silently cut them just because GDP falls.
    // One pass, each exposure computed once; same additions in the same order.
    const exposureByBirth = context.collectExposure ? {} : null;
    let eligibleWorkers = 0, spendingWorkers = 0, delayedOutOfWork = 0;
    for (const item of cohorts) {
      const exposure = employmentExposure(item, year, config.retirementAge, config.longevityGain, config);
      eligibleWorkers = eligibleWorkers + exposure;
      if (exposureByBirth && exposure>0)
        exposureByBirth[item.birthYear] = (exposureByBirth[item.birthYear] ?? 0) + exposure;
      spendingWorkers = spendingWorkers + exposure / (item.fertilityScale ?? 1);
      if (context.delayedOutOfWork) delayedOutOfWork = delayedOutOfWork + context.delayedOutOfWork(item, year, config);
    }
    // Persons who work, before the hours (1.56): the base of every «per contributor» figure.
    // Full-time equivalents (`workers`) carry payroll, contributions, rights and GDP.
    const workingPersons = eligibleWorkers * futureScenario.paidWorkShare;
    const workers = workingPersons * hours;
    // Those the delay of a later retirement leaves out of work (1.59) collect a support as the
    // displaced do: it enters spending and taxable income once and creates no contribution.
    const displacedWorkers = eligibleWorkers * futureScenario.unredeployedShare + delayedOutOfWork;
    // Only the productivity component of the spending reference moves.
    // Keep workers, the short-run path and history common.
    const chosen = context.spendingOutputPerWorker(year, config.productivityGrowth, config);
    const reference = spendingBase && year > (context.capitalizationBaseYear ?? BASE_YEAR)
      ? context.spendingOutputPerWorker(year, 0, spendingBase) : chosen;
    const spendingReferenceGDP = spendingWorkers * reference;
    const spendingGDP = spendingWorkers * (adaptation === 1 ? chosen : reference + adaptation * (chosen - reference));
    const delayedSupport = delayedOutOfWork * wage * RETIREMENT_DELAY_SUPPORT;
    const unemployment = futureScenario.coverage ?
      context.unemploymentAccount(year, config, eligibleWorkers, futureScenario) : null;
    const displacementSupport = (unemployment ? unemployment.benefits + unemployment.subsidies + (unemployment.cae ?? 0) :
      context.displacementSupport(year, config, displacedWorkers - delayedOutOfWork)) + delayedSupport;
    const payroll = workers * wage;
    const payrollIndex = payroll / (previous.workers * previous.wage);
    const wageIndex = wage / previous.wage;
    const gdpBeforeCuts = workers * outputPerWorker(year, config.productivityGrowth, config);
    let gdp = gdpBeforeCuts;
    const assetsStart = creditorLoss?.creditorFundLoss.openingFundedAssetsReal ?? (sideConfig ? previous.fundedAssets : sumStock(cohorts, 'fundedAssets'));
    const notionalBalanceStart = sumStock(cohorts, 'ndcBalance');
    const ordinaryRates = contributionRates(year, config);
    const rates = surchargeRate ? { ...ordinaryRates, protectedRate: ordinaryRates.protectedRate + surchargeRate,
      meiRate: ordinaryRates.meiRate + surchargeRate } : ordinaryRates;
    const retirementContributions = payroll * rates.retirementRate;
    const protectedContributions = payroll * rates.protectedRate;
    const totalContributions = retirementContributions + protectedContributions;
    // This is a TOTAL return on the tradable/rebalanced portfolio. The
    // exchange's coupon schedule is memorandum information, not extra income.
    const netReturn = config.realReturn - config.feeRate + (year === (context.marketShockYear ?? BASE_YEAR + 13) ? config.marketShock : 0)
      + (returnShocks?.[year] ?? 0);
    const halfReturn = Math.sqrt(Math.max(MIN_MARKET_FACTOR, 1 + netReturn)) - 1;
    let marketLossLimited = false;
    const annuityNetReturn = config.realReturn - config.feeRate;
    const annuityHalfReturn = Math.sqrt(1 + annuityNetReturn) - 1;
    // Optional Swedish-style brake on the notional index (src/shared/ndc-options.js).
    const ndcBrake = ndcBrakeFactor(previous, config);
    const halfNotionalIndex = Math.sqrt(payrollIndex * ndcBrake);
    // Optional annuity norm (src/shared/ndc-options.js): a higher first pension,
    // then indexation below the notional index. 0 keeps the rising pension.
    const ndcNormHalf = Math.sqrt(1 + (config.ndcAnnuityNorm ?? 0)) - 1;
    // Optional extra contribution that goes only to personal funded accounts.
    const fundedExtraRate = config.fundedExtraContribution ?? 0;
    let extraNoClaim = 0, ordinaryAwards = 0, extraAwards = 0, ordinaryRecipients = 0, extraRecipients = 0;
    let retirees = 0, fundedAwards = 0, fundedRecipients = 0;
    let legacyBenefits = 0;
    let paygBenefits = 0;
    let ndcBenefits = 0;
    let fundedBenefits = 0;
    let fundedAnnuityShortfall = 0;
    let fundedInvestmentReturn = 0;
    let fundedBequests = 0, fundedPooledBalances = 0, notionalRightsExtinguished = 0, notionalInheritanceGains = 0, notionalRevaluation = 0;
    let preservedFundedBenefits = 0, preservedRetiredBequests = 0;
    // Funded annuities paid to people not counted as retirees (noClaim, hasWorked false): still paid, kept out of
    // the per-retiree averages (audit 1.85, 1).
    let fundedBenefitsNoClaim = 0, preservedFundedBenefitsNoClaim = 0;
    let newAwardFundedAssetsTotal = 0, newAwardInterestOnlyAnnualTotal = 0, newAwardAnnuityAnnualTotal = 0, newAwardPublicAnnualTotal = 0;
    let careerRetirementAwards = 0, careerAwardFundedAssetsTotal = 0, careerAwardInterestOnlyAnnualTotal = 0;
    let coveredBase = 0, fundedBase = 0, ndcBase = 0;
    let technicalRateTotal = 0, fundedAnnualAdjustment = 0;
    let fundedContributionsAcc = 0, fundedExtraAcc = 0, notionalCreditsAcc = 0, paygContributionsAcc = 0;
    let activeDeaths = 0, retiredDeaths = 0;
    let fundedMortalityCredits = 0, notionalMortalityCredits = 0;
    const generations = {};
    const trackGroups=distribution||bands||config.system==='payg';
    const groupFor = item => generations[item.birthYear] ??= {
      inherited:0, workerYears:0, retireeYears:0, claimPaid:0, contributions:0, diverted:0, additional:0, credits:0, awards:0, ageSum:0,
      capital:0, extraCapital:0, publicAnnual:0, privateAnnual:0, scheduled:0, paid:0, privatePaid:0
    };
    let newRetirementAwards = 0, reclassifiedRetirementEntries = 0;

    // Experiment (src/shared/ndc-past-rights.js): in the first year, the pre-2027
    // rights of people still working become notional capital. The converted
    // right leaves the legacy ledger and the capital enters the notional one,
    // as a flow of its own: it is no contribution and funds nothing.
    let pastRightsCapitalTotal = 0, pastRightsLegacyConverted = 0;
    const convertPastRights = year === BASE_YEAR + 1 && pastRightsActive(config);
    if (convertPastRights) {
      // Past contributions are priced at the rate actually paid (2026 law), not at the scenario's rate.
      const pastRetirementRate = contributionRates(BASE_YEAR, DEFAULT_CONFIG).retirementRate;
      for (const item of cohorts) {
        if (item.retired || !item.hasWorked || !(item.legacyAnnual > 0)) continue;
        // With the phase-in on, no cohort converts more of its past than the notional share of its future.
        const share = Math.min(pastRightsShare(year - item.birthYear, config), ndcPhaseInShare(item.birthYear, config));
        if (!(share > 0)) continue;
        const retirementYear = context.expectedRetirementYear
          ? context.expectedRetirementYear(item, year, config) : item.birthYear + config.retirementAge;
        const divisor = annuityFactor(retirementYear, retirementYear - item.birthYear, item.sex, 1, config.longevityGain, ndcNormHalf);
        const capital = share * pastRightsCapital({ legacyAnnual: item.legacyAnnual, retirementRate: pastRetirementRate,
          careerYears: CAREER_YEARS, accruedRate: COHORT_BASE.accruedReplacementRate, divisor, value: config.ndcPastRightsValue });
        pastRightsLegacyConverted += share * item.legacyAnnual * item.size;
        pastRightsCapitalTotal += capital * item.size;
        item.ndcBalance += capital;
        item.legacyAnnual *= 1 - share;
      }
    }
    // CPI or manual revaluation applies only to legacy/DB pensions in payment
    // at opening. Active rights follow wages; new awards are not indexed twice.
    // Points system (src/shared/points-system.js): PAYG rights earned from 2027,
    // active and in payment, follow the value of the point (wages × sustainability).
    const pointsFactor = pointsSustainability(previous, years.length > 1 ? years[years.length - 2] : null, config);
    const pointIndex = wageIndex * pointsFactor;
    for (const item of cohorts) {
      if (item.retired) {
        // Observed-policy reconstructions may distinguish the award vintage.
        // Existing contexts ignore the optional cohort argument.
        const pensionIndex = pensionInPaymentRealIndex(year, item, config);
        item.legacyAnnual *= pensionIndex;
        item.paygAnnual *= config.pointsSystem ? pointIndex : pensionIndex;
      } else {
        item.legacyAnnual *= wageIndex;
        item.paygAnnual *= config.pointsSystem ? pointIndex : wageIndex;
      }
    }
    const captive = mainCaptive || sideCaptive
      ? captiveAllocation(captiveStock(previous, config) * previous.priceIndex, previous.debt * previous.priceIndex, restructuring?.haircut)
      : null;
    const portfolioInflation = context.inflationAt ? context.inflationAt(year, config) : (shortRunInflationRate(year, config) ?? config.inflationRate);
    // Settle actual interest after each half's payments. Keep the annuity
    // pricing quote distinct from realised coupons and from market shocks.
    // Memo for the optional rescue narrative only. Group the public payments
    // of opening retirees by award year and index. No counterfactual enters
    // the accounts, reserve balances, or the calculations for the next year.
    const opening = context.capitalizationBaseYear ?? BASE_YEAR;
    const trackFreeze = config.narrativeMilestones === 1 && config.payablePensionFreezeYears > 0 && year >= opening;
    const byAward = () => Array(year - opening).fill(0);
    const prices = 1 + portfolioInflation;
    const ndcHalf = halfNotionalIndex / (1 + ndcNormHalf);
    const pensionFreezeBasis = trackFreeze ? {
      opening, indexed: byAward(),
      indexedNominal: pensionInPaymentRealIndex(year, null, config) * prices,
      ...(config.pointsSystem ? { points: byAward(), pointsNominal: pointIndex * prices } : {}),
      // NDC updates *after* each payment. Compare both instalments to the
      // previous year's final instalment at the prices of their own year.
      ndcHalf, ndcFirstNominal: (previous.pensionFreezeBasis?.ndcHalf ?? 1) * prices
    } : null;
    const positions = captive ? [] : null;
    const midPrice = previous.priceIndex * Math.sqrt(1 + portfolioInflation);
    let midFund = 0, second = null, firstCoupon = 0, secondCoupon = 0;
    function settle(holdings, coupon, price) {
      const flow = captiveSettlement(positions, holdings, { extra, onBequest:(item,v)=>{ if(trackGroups) groupFor(item).inherited+=v; }, sideFee: sideConfig?.feeRate,
        coupon, price, inflation: portfolioInflation, repression: captiveRepressionRate(previous.debtGDP),
        fee: config.feeRate, deviation: context.historicalMarket?.(year) != null ? 0 : returnShocks?.[year] ?? 0,
        shock: year === (context.marketShockYear ?? BASE_YEAR + 13) ? config.marketShock : 0
      });
      fundedInvestmentReturn += flow.investment;
      fundedAnnualAdjustment += flow.annualAdjustment;
      fundedBequests += flow.bequests;
      fundedPooledBalances += flow.pooled;
      fundedMortalityCredits += flow.mortality;
      preservedFundedBenefits += flow.preservedPayments;
      preservedFundedBenefitsNoClaim += flow.preservedNoClaim;
      preservedRetiredBequests += flow.preservedBequests;
      positions.length = 0;
      return flow.couponNominal;
    }
    for (let half = 0; half < 2; half++) {
      const captiveBondShare = captive?.share ?? 1;
      const marketDeviation = (returnShocks?.[year] ?? 0) * (mainCaptive ? captiveBondShare : 1);
      const historical = context.historicalMarket?.(year);
      const sideDeviation = historical != null ? (sideCaptive ? 0 : historical - sideConfig?.realReturn)
        : (returnShocks?.[year] ?? 0) * (sideCaptive ? captiveBondShare : 1);
      // Protected disability pensions may change administrative class without
      // creating an investment balance, a notional claim or a second payment.
      // These entries already carry the current year's indexed real benefit.
      const reclassifications = context.retirementEntries?.(year, half, config) ?? [];
      for (const item of reclassifications) {
        if (!item.retired || !item.hasWorked || !Number.isFinite(item.size) || item.size < 0 ||
            item.fundedAssets !== 0 || item.ndcBalance !== 0 || item.paygAnnual !== 0) {
          throw new RangeError('Invalid protected pension reclassification');
        }
        cohorts.push({ ...item });
        reclassifiedRetirementEntries += item.size;
      }
      for (const item of cohorts) {
        const age = year - item.birthYear, openingSize = item.size;
        const useCustomCapReturn = (config.capitalizationStyle && config.capitalizationStyle !== 'balanced-standard') ||
          (config.automationRegime && config.automationRegime !== 'status-quo-payroll') ||
          ((config.automationSchedule ? futureScenario.effectiveAdminShare : config.publicAdminAutomationShare) > 0) ||
          (futureScenario.aiCapitalReturnBoost > 0);
        const capRet = useCustomCapReturn
          ? cohortCapitalizationReturns({
              age,
              year,
              config,
              annualAutomationBoost: futureScenario.aiCapitalReturnBoost,
              previousDebtGDP: previous.debtGDP ?? 105,
              // The coupon of the debt entering the year; after a haircut, the exchanged debt's (since 1.75).
              previousStateRate: restructuring ? restructuring.nominalRate : previous.effectiveNominalRate,
              // The run's own price change (the 1985 model has its historical prices; since 1.75).
              inflation: portfolioInflation, captiveBondShare,
              marketShockYear: context.marketShockYear ?? BASE_YEAR + 13,
              baseYear: context.capitalizationBaseYear ?? BASE_YEAR
            })
          : null;
        const cohortAnnuityHalfReturn = issueHalfRate ?? (capRet ? capRet.annuityHalfReturn : annuityHalfReturn);
        const survival = halfYearSurvival(year, age, item.sex, config.longevityGain);
        const eligible = context.shouldRetire
          ? context.shouldRetire(item, year, half, config)
          : age >= config.retirementAge && (half === 1 || !item.hasWorked);
        // Combine the annual shocks before converting to half years. Keep the
        // contract quote intact. Count each exposed year once, only for the
        // rate actually used (retirees include this half's new awards).
        let investedHalfReturn = halfReturn, factor = 1 + netReturn;
        if (capRet) {
          investedHalfReturn = item.retired || eligible ? capRet.retiredHalfReturn : capRet.activeHalfReturn;
          factor = (1 + investedHalfReturn) ** 2 + marketDeviation;
          if (marketDeviation) investedHalfReturn = Math.sqrt(Math.max(MIN_MARKET_FACTOR, factor)) - 1;
        }
        // Captive assets settle separately on their actual bond share.
        if (!mainCaptive && openingSize > 0 && item.fundedAssets > 0 && factor < MIN_MARKET_FACTOR - Number.EPSILON) {
          marketLossLimited = true;
        }
        // Cohort splits copy nested objects by reference. Detach this half's reserve.
        const side = sideConfig ? (item.side = { fundedAssets:0, fundedAnnual:0, preservedFundedAssets:0,
          ...item.side, retired:item.retired, hasWorked:item.hasWorked, extraFraction:1 }) : null;
        let sideRate = 0, sideQuote = 0;
        if (side) {
          const quote = cohortCapitalizationReturns({ age, year, config:sideConfig,
            annualAutomationBoost: sideConfig.customSaving ? 0 : futureScenario.aiCapitalReturnBoost,
            previousDebtGDP: previous.debtGDP, previousStateRate: restructuring?.nominalRate ?? previous.effectiveNominalRate,
            inflation: portfolioInflation, captiveBondShare, marketShockYear: context.marketShockYear ?? BASE_YEAR + 13,
            baseYear: context.capitalizationBaseYear ?? BASE_YEAR });
          sideQuote = issueHalfRate ?? quote.annuityHalfReturn;
          const raw = item.retired || eligible ? quote.retiredHalfReturn : quote.activeHalfReturn;
          const factor = (1 + raw) ** 2 + sideDeviation;
          if (!sideCaptive && openingSize && side.fundedAssets && factor < MIN_MARKET_FACTOR - Number.EPSILON) marketLossLimited = true;
          sideRate = sideDeviation ? Math.sqrt(Math.max(MIN_MARKET_FACTOR, factor)) - 1 : raw;
        }
        if (!item.retired && eligible) {
          item.retired = true;
          item.retirementYear = year;
          const ndcDivisor = annuityFactor(year, age, item.sex, half, config.longevityGain, ndcNormHalf);
          const fundedDivisor = annuityFactor(year, age, item.sex, half, config.longevityGain, cohortAnnuityHalfReturn);
          // An incomplete career (data/career-coverage-2026.js, noClaim): no contributory public pension. The earlier
          // and new pay-as-you-go rights lapse and the notional balance is extinguished; a private fund is still paid.
          if (item.noClaim) {
            notionalRightsExtinguished += item.ndcBalance * item.size;
            item.ndcBalance = 0; item.legacyAnnual = 0; item.paygAnnual = 0; item.hasWorked = false;
          }
          item.ndcAnnual = item.ndcBalance / ndcDivisor;
          if (side) {
            side.retired = true;
            side.hasWorked = item.hasWorked;
            side.annuityHalfRate = sideQuote;
            side.fundedAnnual = side.fundedAssets / annuityFactor(year, age, item.sex, half, config.longevityGain, sideQuote);
            side.preservedFundedAssets = side.fundedAssets;
          }
          item.extraFraction = item.fundedAssets > 0 ? (item.extraAssets ?? 0) / item.fundedAssets : 0;
          item.fundedAnnual = item.fundedAssets / fundedDivisor;
          // The annuity's contract rate is the award year's: later years scale it by what the reserve earns over
          // that rate, so a portfolio whose annuity rate moves (the captive fund) neither piles up nor runs dry (1.76).
          item.annuityHalfRate = cohortAnnuityHalfReturn;
          item.preservedFundedAssets = item.fundedAssets;
          if (item.hasWorked) {
            newRetirementAwards += item.size;
            const capital = item.fundedAssets + (side?.fundedAssets ?? 0);
            const additional = extraStock(item);
            if (capital > 0) fundedAwards += item.size;
            if (capital > additional) ordinaryAwards += item.size;
            if (additional > 0) extraAwards += item.size;
            // The one-year interest-only illustration uses the same net retirement
            // quote for every system. It never credits the fund or pays a second pension.
            const interestOnly = (item.fundedAssets * Math.max(0, (1 + investedHalfReturn) ** 2 - 1) +
              (side?.fundedAssets ?? 0) * Math.max(0, (1 + sideRate) ** 2 - 1)) * item.size;
            if (side) technicalRateTotal += ((1 + sideQuote) ** 2 - 1) * side.fundedAssets * item.size;
            newAwardInterestOnlyAnnualTotal += interestOnly;
            technicalRateTotal += ((1 + cohortAnnuityHalfReturn) ** 2 - 1) * item.fundedAssets * item.size;
            if (trackGroups) {
              const g = groupFor(item);
              g.awards += item.size;
              g.ageSum += age * item.size;
              g.capital += capital * item.size;
              g.extraCapital += additional * item.size;
              if(distribution){
                g.oldAward=(g.oldAward??0)+item.legacyAnnual*item.size;
                g.ndcAward=(g.ndcAward??0)+item.ndcAnnual*item.size;
              }
              g.publicAnnual += (item.legacyAnnual + item.paygAnnual + item.ndcAnnual) * item.size;
              g.privateAnnual += (item.fundedAnnual + (side?.fundedAnnual ?? 0)) * item.size;
            }
            newAwardFundedAssetsTotal += capital * item.size;
            newAwardAnnuityAnnualTotal += (item.fundedAnnual + (side?.fundedAnnual ?? 0)) * item.size;
            newAwardPublicAnnualTotal += (item.legacyAnnual + item.paygAnnual + item.ndcAnnual) * item.size;
            const isCareerCohort = item.youngEntryShare === undefined || item.youngEntryShare > 0;
            // With the age in steps, each generation is measured against its own age (the same number without them),
            // and with the Ageing Report path (1.66), with that generation's rise (0 without it).
            // The retrospective has its own age rule, with no stepped delay.
            const careerAge = context.careerReferenceAge?.(config) ?? ordinaryCareerAge(item.birthYear, config);
            if (isCareerCohort && age >= careerAge - 2) {
              careerRetirementAwards += item.size;
              careerAwardFundedAssetsTotal += capital * item.size;
              careerAwardInterestOnlyAnnualTotal += interestOnly;
            }
          }
        }
        if (!item.retired) {
          const workShare = context.employmentShare?.(item, year, half, config) ?? 1;
          if (!Number.isFinite(workShare) || workShare < 0 || workShare > 1) {
            throw new RangeError('Employment share must lie between zero and one');
          }
          if (workShare > 0) item.hasWorked = true;
          const w = ndcPhaseInWeights(cohortTransitionWeights(item, year, config, weights, BASE_YEAR, pensionersLeft, bands?.share, bands ? bands.rg - bands.share : 0), item.birthYear, config);
          // Each worker's hours are those of the year (1 unless the full Laffer response acts).
          const contribution = 0.5 * wage * rates.retirementRate * workShare * hours;
          // The MEI compares rates on this same payroll even when the ordinary rate is zero.
          if (retirementContributions === 0) {
            const base = .5 * wage * workShare * hours * openingSize;
            coveredBase += base;
            fundedBase += base * w.funded;
            ndcBase += base * w.ndc;
          }
          const cohortFundedContrib = contribution * w.funded;
          const cohortNdcContrib = contribution * w.ndc;
          // Paid on top of today's rate: it never enters the PAYG/NDC contributions above.
          const cohortExtraContrib = 0.5 * wage * fundedExtraRate * workShare * hours;
          // A return is earned only on an existing balance. Institutional or
          // robot co-contributions require an identified payer and are absent.
          if (mainCaptive && item.fundedAssets) positions.push({ item, size: openingSize, survival, reserve: item.fundedAssets, extraReserve: item.extraAssets ?? 0 });
          if (side) {
            if (sideCaptive && side.fundedAssets) positions.push({ owner:item, item:side, size:openingSize, survival,
              reserve:side.fundedAssets, extraReserve:side.fundedAssets, side:true });
            const gain = sideCaptive ? 0 : side.fundedAssets * sideRate;
            extra.gain(gain * openingSize);
            fundedInvestmentReturn += gain * openingSize;
            const amount = side.fundedAssets + gain + cohortExtraContrib;
            const transfer = extra.distribute(amount, amount, survival, openingSize * (1 - survival));
            fundedBequests += transfer.bequests;
            if (trackGroups) groupFor(item).inherited += transfer.bequests;
            fundedPooledBalances += transfer.pooled;
            side.preservedFundedAssets = side.fundedAssets = transfer.balance;
          }
          const extraReturn = mainCaptive ? 0 : (item.extraAssets ?? 0) * investedHalfReturn;
          extra.gain(extraReturn * openingSize);
          item.extraAssets = (item.extraAssets ?? 0) + extraReturn + (side ? 0 : cohortExtraContrib);
          const investmentReturn = mainCaptive ? 0 : item.fundedAssets * investedHalfReturn;
          item.fundedAssets += investmentReturn;
          fundedInvestmentReturn += investmentReturn * item.size;
          notionalRevaluation += item.ndcBalance * (halfNotionalIndex - 1) * item.size;
          item.ndcBalance *= halfNotionalIndex;
          if (trackGroups) {
            const account = groupFor(item);
            account.workerYears += .5 * workShare * openingSize;
            account.contributions += contribution * openingSize;
            account.diverted += cohortFundedContrib * openingSize;
            account.additional += cohortExtraContrib * openingSize;
            account.credits += cohortNdcContrib * openingSize;
          }
          fundedContributionsAcc += cohortFundedContrib * openingSize;
          notionalCreditsAcc += cohortNdcContrib * openingSize;
          paygContributionsAcc += contribution * w.payg * openingSize;
          item.fundedAssets += cohortFundedContrib + (side ? 0 : cohortExtraContrib);
          fundedExtraAcc += cohortExtraContrib * openingSize;
          item.preservedFundedAssets = item.fundedAssets;
          item.ndcBalance += cohortNdcContrib;
          // The expected award-year ratio scales NEW accrual; vested legacy is
          // never cut to force the aggregate official replacement-rate target.
          const expectedAwardYear = context.expectedRetirementYear
            ? context.expectedRetirementYear(item, year, config)
            : item.birthYear + config.retirementAge;
          const expectedAwardRate = newAwardRate(expectedAwardYear) *
            config.replacementRate / COHORT_BASE.accruedReplacementRate;
          const accrualYears = context.paygAccrualYears
            ? context.paygAccrualYears(item, year, half, config) : CAREER_YEARS;
          item.paygAnnual += 0.5 * wage * expectedAwardRate / accrualYears * w.payg * workShare * hours;
          // Protected pensionable pay is a right in the PAYG component only.
          // No corresponding payroll, NDC credit or funded asset is created.
          const protectedBase = futureScenario.coverage?.protectedBase?.[item.birthYear];
          if (protectedBase && w.payg) {
            const extraRight = .5 * protectedBase * expectedAwardRate / accrualYears * w.payg *
              (workShare / futureScenario.paidWorkShare);
            item.paygAnnual += extraRight;
            unemployment.annualRights += extraRight * openingSize;
          }
          // Optional historical policy metadata follows the same working halves
          // as contributions. Existing forward contexts retain their old rules.
          context.afterActiveHalf?.(item, year, half, config, workShare);
          const deaths = openingSize * (1 - survival);
          activeDeaths += deaths;
          const distributed = extra.distribute(item.fundedAssets, item.extraAssets, survival, deaths);
          fundedBequests += distributed.bequests;
          if (trackGroups) groupFor(item).inherited += distributed.bequests;
          fundedPooledBalances += distributed.pooled;
          item.fundedAssets = distributed.balance;
          item.extraAssets = distributed.extra;
          item.preservedFundedAssets = item.fundedAssets;
          if (config.ndcInheritanceGains) {
            // Inheritance gains: survivors of the cohort keep the balance of those who died.
            notionalInheritanceGains += item.ndcBalance * deaths;
            item.ndcBalance = survival > 0 ? item.ndcBalance / survival : 0;
          } else {
            notionalRightsExtinguished += item.ndcBalance * deaths;
          }
        } else {
          if (item.hasWorked) retirees += item.size * 0.5;
          const leg = item.legacyAnnual, paygP = item.paygAnnual;
          legacyBenefits += leg * item.size * 0.5;
          paygBenefits += paygP * item.size * 0.5;
          const ndcPayment = Math.min(item.ndcBalance, item.ndcAnnual * 0.5);
          if (pensionFreezeBasis && year > opening && item.retirementYear !== year) {
            // All pre-opening vintages face the same future index. Current
            // awards and disability entries join this memo next year.
            const i = Math.max(0, (item.retirementYear ?? opening) - opening);
            pensionFreezeBasis.indexed[i] += (leg + (config.pointsSystem ? 0 : paygP)) * item.size * 0.5;
            if (config.pointsSystem) pensionFreezeBasis.points[i] += paygP * item.size * 0.5;
            if (ndcPayment > 0) {
              pensionFreezeBasis.ndc ??= [byAward(), byAward()];
              pensionFreezeBasis.ndc[half][i] += ndcPayment * item.size;
            }
          }
          const fundedPayment = Math.min(item.fundedAssets, item.fundedAnnual * 0.5);
          let sidePayment = 0;
          if (side) {
            const flow = settleAdditional(side, sideRate, openingSize, survival, sideCaptive ? positions : null, extra);
            sidePayment = flow.payment;
            fundedBenefits += flow.payment * openingSize;
            if (!item.hasWorked) {
              fundedBenefitsNoClaim += flow.payment * openingSize;
              preservedFundedBenefitsNoClaim += flow.preserved;
            }
            fundedAnnuityShortfall += flow.shortfall;
            fundedInvestmentReturn += flow.gain;
            fundedAnnualAdjustment += flow.adjustment;
            fundedMortalityCredits += flow.credits;
            preservedRetiredBequests += flow.preservedBequests;
            preservedFundedBenefits += flow.preserved;
          }
          if (item.hasWorked) {
            if (fundedPayment + sidePayment > 0) fundedRecipients += item.size * .5;
            if (fundedPayment > 0 && (item.extraFraction ?? 0) < 1) ordinaryRecipients += item.size * .5;
            if (sidePayment > 0 || (fundedPayment > 0 && item.extraFraction > 0)) extraRecipients += item.size * .5;
          }
          if (!item.hasWorked) extraNoClaim += sidePayment * openingSize + fundedPayment * (item.extraFraction ?? 0) * item.size;
          extra.payment(fundedPayment * (item.extraFraction ?? 0) * item.size);
          fundedAnnuityShortfall += (item.fundedAnnual * 0.5 - fundedPayment) * item.size;
          const preservedCap = item.preservedFundedAssets ?? item.fundedAssets;
          const preservedReturn = mainCaptive ? 0 : preservedCap * investedHalfReturn;
          const preservedPayment = Math.max(0, preservedReturn);
          preservedFundedBenefits += preservedPayment * item.size;
          if (!item.hasWorked) preservedFundedBenefitsNoClaim += preservedPayment * item.size;
          item.preservedFundedAssets = preservedReturn < 0 ? Math.max(0, preservedCap + preservedReturn) : preservedCap;
          item.ndcBalance -= ndcPayment;
          item.fundedAssets -= fundedPayment;
          ndcBenefits += ndcPayment * item.size;
          fundedBenefits += fundedPayment * item.size;
          if (trackGroups) {
            const recipient = groupFor(item);
            if (item.hasWorked) {
              recipient.retireeYears += .5 * item.size;
              recipient.claimPaid += fundedPayment * item.size + sidePayment * openingSize;
            }
            if(distribution){
              const paid=item.hasWorked?item.size:0;
              recipient.legacyPaid=(recipient.legacyPaid??0)+leg*.5*item.size;
              recipient.ndcPaid=(recipient.ndcPaid??0)+ndcPayment*item.size;
              recipient.extraPaid=(recipient.extraPaid??0)+(item.hasWorked?sidePayment*openingSize:0)+fundedPayment*(item.extraFraction??0)*paid;
            }
            recipient.scheduled += ((leg + paygP) * .5 + ndcPayment) * item.size;
            recipient.privatePaid += fundedPayment * item.size + sidePayment * openingSize;
          }
          if (!item.hasWorked) fundedBenefitsNoClaim += fundedPayment * item.size;
          if (mainCaptive && (item.fundedAssets || preservedCap)) positions.push({ item, size: openingSize, survival, reserve: item.fundedAssets });
          const retiredInvestmentReturn = mainCaptive ? 0 : item.fundedAssets * investedHalfReturn;
          item.fundedAssets += retiredInvestmentReturn;
          fundedInvestmentReturn += retiredInvestmentReturn * item.size;
          extra.gain(retiredInvestmentReturn * (item.extraFraction ?? 0) * item.size);
          const contractHalfRate = item.annuityHalfRate ?? cohortAnnuityHalfReturn;
          if (!mainCaptive && investedHalfReturn !== contractHalfRate && contractHalfRate > -1) {
            const before = item.fundedAnnual;
            item.fundedAnnual *= (1 + investedHalfReturn) / (1 + contractHalfRate);
            fundedAnnualAdjustment += (item.fundedAnnual - before) * item.size * survival;
          }
          const retiredNotionalRevaluation = item.ndcBalance * (halfNotionalIndex - 1);
          item.ndcBalance += retiredNotionalRevaluation;
          notionalRevaluation += retiredNotionalRevaluation * item.size;
          item.ndcAnnual *= halfNotionalIndex / (1 + ndcNormHalf);
          const deaths = openingSize * (1 - survival);
          if (item.hasWorked) retiredDeaths += deaths;
          // Internal mortality credits preserve the aggregate retirement reserve.
          // They are memorandum transfers, not returns, revenue or new assets.
          fundedMortalityCredits += item.fundedAssets * deaths;
          notionalMortalityCredits += item.ndcBalance * deaths;
          preservedRetiredBequests += item.preservedFundedAssets * deaths;
          item.fundedAssets = survival > 0 ? item.fundedAssets / survival : 0;
          item.ndcBalance = survival > 0 ? item.ndcBalance / survival : 0;
        }
        item.size = openingSize * survival;
      }
      if (captive && half === 0) {
        firstCoupon = settle(captive, restructuring?.nominalRate ?? previous.effectiveNominalRate, midPrice);
        midFund = ((mainCaptive ? sumStock(cohorts, 'fundedAssets') : 0) +
          (sideCaptive ? cohorts.reduce((sum,c) => sum + extraStock(c) * c.size, 0) : 0)) * midPrice;
      }
    }

    const otherAccounts = context.otherPensionAccounts?.(year, gdp);
    let otherPensionBenefits = otherAccounts?.annualBenefits ?? spendingGDP * otherPensionSpendingShare(year, spendingGDP);
    const paymentPolicy = paymentAdjustmentForYear(config.paymentAdjustments, year);
    let paymentAdjustment = null;
    if (paymentPolicy && (paymentPolicy.publicPensionCut || paymentPolicy.otherSpendingCut)) {
      const publicBenefitsBeforeAdjustment = legacyBenefits + paygBenefits + ndcBenefits + otherPensionBenefits;
      paymentAdjustment = { policy: { ...paymentPolicy }, publicBenefitsBeforeAdjustment,
        scheduledLegacyBenefits: legacyBenefits, scheduledPaygBenefits: paygBenefits,
        scheduledNdcBenefits: ndcBenefits, scheduledOtherPensionBenefits: otherPensionBenefits,
        publicPensionPaymentReduction: publicBenefitsBeforeAdjustment * paymentPolicy.publicPensionCut };
      // The payment decision does not rewrite earned rights or fictional NDC
      // reserves. Their scheduled debit above stays intact; this is no new asset.
      if (paymentPolicy.publicPensionCut) {
        const paidShare = 1 - paymentPolicy.publicPensionCut;
        legacyBenefits *= paidShare; paygBenefits *= paidShare; ndcBenefits *= paidShare;
        otherPensionBenefits *= paidShare;
      }
    }
    // The aggregate ledger uses exactly what entered cohort accounts. The
    // same contributions cannot also fund PAYG; any fiscal shortfall reaches
    // publicAccounts and its ordinary tax/debt financing without a buffer.
    const fundedContributions = fundedContributionsAcc;
    const notionalCredits = notionalCreditsAcc;
    const publicRetirementContributions = retirementContributions - fundedContributions;
    const publicContributions = protectedContributions + publicRetirementContributions;
    const effectiveFundedWeight = retirementContributions > 0 ? fundedContributions / retirementContributions : (coveredBase ? fundedBase / coveredBase : 0);
    const effectiveNdcWeight = retirementContributions > 0 ? notionalCredits / retirementContributions : (coveredBase ? ndcBase / coveredBase : 0);
    // Measured cohort by cohort, as the other two, since 1.72: the residual below compares the three with the payroll
    // (docs/REVISION-ADVERSARIAL-2026-11-24.md, 3).
    const paygContributions = paygContributionsAcc;
    const effectivePaygWeight = retirementContributions > 0 ? paygContributions / retirementContributions : Math.max(0, 1 - effectiveFundedWeight - effectiveNdcWeight);
    let publicRetirementBenefits = legacyBenefits + paygBenefits + ndcBenefits;
    let retirementBenefits = publicRetirementBenefits + fundedBenefits;
    let publicBenefits = publicRetirementBenefits + otherPensionBenefits;
    // All four averages use all contributory awards, including zero balances.
    // Keep the historical career subset as a separate observation with its own count.
    const newAwardFundedCapitalPerRetiree = newRetirementAwards > 0 ? newAwardFundedAssetsTotal / newRetirementAwards : 0;
    const newAwardInterestOnlyAnnual = newRetirementAwards > 0 ? newAwardInterestOnlyAnnualTotal / newRetirementAwards : 0;
    const newAwardAnnuityAnnual = newRetirementAwards > 0 ? newAwardAnnuityAnnualTotal / newRetirementAwards : 0;
    const newAwardPublicAnnual = newRetirementAwards > 0 ? newAwardPublicAnnualTotal / newRetirementAwards : 0;
    // Optional stress premium on this year's new debt, after a year of high risk.
    const stressPremium = ((joint===true||joint==='finance') && inWindow ? .01 : 0) + stressPremiumRate(previous, years.length > 1 ? years[years.length - 2] : null, config, years);
    // The grouped tax base needs recipients only. Keep the whole displaced
    // population in the employment account, including those without a transfer.
    const fiscalContext = { workers, retirees, realPayroll: payroll, spendingGDP,
      displacedWorkers: unemployment ? unemployment.contributory + unemployment.subsidy + delayedOutOfWork : displacedWorkers,
      // Net the withheld worker quota once. Agency contributions are internal.
      displacementSupport: displacementSupport - (unemployment?.employee ?? 0), stressPremiumRate: stressPremium,
      ...(captive ? { captiveMidFundNominal: midFund } : {}),
      // The closing clause's MEI surcharge raises the tax on labour like any contribution
      // point, so the Laffer response reads it too (1.53, docs/PLAN-1.53-LAFFER.md).
      closingClauseRate: surchargeRate,
      // Contributions enter the tax bases whatever their routing, so the extra
      // funded contribution counts too (labour cost, lower disposable income).
      totalPensionBenefits: publicBenefits + fundedBenefits, totalPensionContributions: totalContributions + fundedExtraAcc };
    let accounts = publicAccounts(gdp, publicBenefits, publicContributions, previous, config, year, payroll * rates.meiRate, fiscalContext);
    // Short-run multiplier of other-spending cuts (src/shared/cut-multiplier.js).
    // The cut follows the spending reference, not GDP, so the first pass gives it
    // exactly; GDP then falls by the demand gap and the public accounts are
    // recomputed once with it. Cohorts, wages and contributions do not respond.
    const cutDemand = cutDemandGap({ reduction: accounts.paymentSpendingAdjustment?.otherSpendingReduction ?? 0,
      gdpBeforeCuts, previous, beforePrevious: years.length > 1 ? years[years.length - 2] : null, config });
    const run = (value, extra = {}) => publicAccounts(value, publicBenefits, publicContributions, previous, config, year, payroll * rates.meiRate, { ...fiscalContext, ...extra });
    const gdpAfterCuts = gdpBeforeCuts * (1 - cutDemand.gap);
    if (cutDemand.gap !== 0) { gdp = gdpAfterCuts; accounts = run(gdp); }
    // Laffer and GDP: with the full response (1.54), GDP falls with the hours. The
    // GDP-only option of 1.38–1.53 (lafferOutputResponse) is gone: GDP fell while wages,
    // employment and pensions did not. Its key is still accepted, and ignored.
    const laffer = accounts.fiscalComposition?.laffer;
    const lafferOutput = fiscalHours - 1;
    let lafferGdpRevenueOffset = 0;
    let lafferHoursRow = null;
    if (hoursResponse) {
      // No double count: the revenue line is the whole Trabandt–Uhlig loss on the bases
      // without a response. The same year runs once more with those bases (every flow of
      // the year is proportional to the hours), and the line keeps only the part of that
      // loss the lower bases do not take on their own (lafferGdpRevenueOffset gives the
      // rest back), so the year's public revenue loses it once. Without lost hours, the
      // second run has 1 % fewer hours and only measures the bases. Pensions are the same
      // in both runs: lower rights and funded balances are the new part of the response.
      // Remove only the tax response. The reference economy faces the same episode.
      const scale = fiscalHours !== 1 ? 1 / fiscalHours : 1 - LAFFER_PROBE;
      const other = publicAccounts(gdp * scale, publicBenefits, publicContributions * scale, previous, config, year, payroll * rates.meiRate * scale,
        { ...fiscalContext, workers: workers * scale, realPayroll: payroll * scale,
          totalPensionContributions: (totalContributions + fundedExtraAcc) * scale });
      let revenueWithoutResponse = accounts.totalPublicRevenue, lafferLoss = -(laffer?.revenueResponse ?? 0), basesLoss = 0;
      if (fiscalHours !== 1) {
        revenueWithoutResponse = other.totalPublicRevenue;
        lafferLoss = -(other.fiscalComposition?.laffer?.revenueResponse ?? 0);
        lafferGdpRevenueOffset = revenueWithoutResponse - accounts.totalPublicRevenue;
        // What the lower bases take, before the revenue line of either run.
        basesLoss = lafferGdpRevenueOffset + lafferLoss + (laffer?.revenueResponse ?? 0);
        lafferRevenueTake = revenueTake(other, accounts, 1 - fiscalHours);
        accounts = run(gdp, { lafferGdpRevenueOffset });
      } else {
        lafferRevenueTake = revenueTake(accounts, other, LAFFER_PROBE);
      }
      lafferHoursRow = { ...hoursResponse, lafferLoss, basesLoss, revenueOffset: lafferGdpRevenueOffset, revenueWithoutResponse,
        revenuePerCompensationMeasured: lafferRevenueTake };
    }
    if (captive) {
      // The closing vintage ledger is exactly what was alive in the second
      // half, after maturity, repurchase, refinancing and new borrowing.
      second = captiveAllocation(midFund, accounts.debt * accounts.priceIndex);
      secondCoupon = settle(second, accounts.effectiveNominalRate, accounts.priceIndex);
    }
    // Isolate only the same-year spending effect. Keep actual GDP, payroll, policy and
    // prices fixed, including a separate reference anchor for nominal 2028 spending.
    if (year === 2028) referenceAnchor = spendingReferenceGDP * accounts.priceIndex;
    let spendingOtherDelta = 0, spendingPensionDelta = 0;
    if (spendingBase && adaptation && context.spendingParts && year > 2026) {
      const fixed = context.spendingParts(gdp, config, year,
        { ...previous, fiscal2028SpendingNominalGDP: referenceAnchor },
        { ...fiscalContext, spendingGDP: spendingReferenceGDP });
      spendingOtherDelta = accounts.otherPrimarySpending - fixed.otherPrimarySpendingOverride;
      if (!otherAccounts) spendingPensionDelta = otherPensionBenefits -
        spendingReferenceGDP * otherPensionSpendingShare(year, spendingReferenceGDP) * (1 - (paymentPolicy?.publicPensionCut ?? 0));
    }
    if (year > 2026) cumulativeInterest += accounts.interest;
    // With bands, positive ordinary balances identify eligible cohorts, not individual holders.
    const awardsKnown = !bands || !ordinaryAwards || extraAwards === newRetirementAwards;
    const recipientsKnown = !bands || !ordinaryRecipients || extraRecipients === retirees;
    // Closing stocks only. No credit to the cash accounts.
    if (trackGroups) for (const item of cohorts) {
      const g = groupFor(item), n = item.size;
      const total = item.fundedAssets + (item.side?.fundedAssets ?? 0);
      const own = extraStock(item);
      const individual = item.retired ? 0 : (commonFund ? 0 : total-own) + (extraCommon ? 0 : own);
      g.living = (g.living ?? 0) + n;
      if(distribution)g.extraAssets=(g.extraAssets??0)+n*own;
      g.individual = (g.individual ?? 0) + n * individual;
      g.collective = (g.collective ?? 0) + n * (total-individual);
      g.notional = (g.notional ?? 0) + n * item.ndcBalance;
      if(distribution){
        g.oldRights=(g.oldRights??0)+n*item.legacyAnnual;
        g.ndcRights=(g.ndcRights??0)+n*(item.retired?item.ndcAnnual:0);
        g.extraIndividual=(g.extraIndividual??0)+(item.retired||extraCommon?0:n*own);
      }
      g.publicRights = (g.publicRights ?? 0) + n * (item.paygAnnual + item.legacyAnnual + (item.retired ? item.ndcAnnual : 0));
    }
    for (const g of Object.values(generations)) g.paid = g.scheduled * (1 - (paymentPolicy?.publicPensionCut ?? 0));
    const preservedTotalBequests = fundedBequests + preservedRetiredBequests;
    years.push(output(year, wage, workers, retirees, gdp, {
      totalContributions, publicContributions, fundedContributions, fundedExtraContributions: fundedExtraAcc, ndcBrake, pointsFactor, gdpBeforeCuts, cutDemand, crisisHours:episode ? -.05 : 0, combinedHours:hours-1, lafferOutput, lafferGdpRevenueOffset,
      futureScenario, eligibleWorkers, workingPersons, displacedWorkers, displacementSupport, spendingGDP,
      ...(unemployment ? { unemployment } : {}),
      ...(exposureByBirth ? { exposureByBirth, entryAge:COHORT_BASE.entryAge } : {}),
      spendingReferenceGDP, spendingOtherDelta, spendingPensionDelta, cumulativeInterest,
      newAwardTechnicalRate: newAwardFundedAssetsTotal > 0 ? technicalRateTotal / newAwardFundedAssetsTotal : null,
      fundedAnnualAdjustment,
      ...(delayedOutOfWork > 0 ? { delayedOutOfWork, delayedSupport } : {}),
      ...(capitalFactor !== 1 ? { publicCapitalFactor: capitalFactor } : {}),
      retirementContributions, protectedContributions, publicRetirementContributions,
      legacyBenefits, paygBenefits, ndcBenefits, fundedBenefits,
      publicRetirementBenefits, retirementBenefits, otherPensionBenefits,
      publicBenefits, totalBenefits: publicBenefits + fundedBenefits, fundedInvestmentReturn,
      // Funded annuities due but not paid because a reserve ran out (none unless it does).
      ...(fundedAnnuityShortfall > 1e-6 ? { fundedAnnuityShortfall } : {}),
      ...(paymentAdjustment ? { paymentAdjustment } : {}),
      ...(pensionFreezeBasis ? { pensionFreezeBasis } : {}),
      ...(marketLossLimited ? { marketLossLimited } : {}),
      fundedHaircutLoss: creditorLoss?.fundedHaircutLoss ?? 0,
      fundedTermsLoss: creditorLoss?.fundedTermsLoss ?? 0,
      fundedRestructuringLoss: creditorLoss?.fundedRestructuringLoss ?? 0,
      ...(creditorLoss ? { creditorFundLoss: creditorLoss.creditorFundLoss } : {}),
      // Opening bonds are captiveHoldingsNominal in the Treasury accounts.
      // Cash here belongs to the participants, not to the Treasury.
      ...(captive ? { captiveCashNominal: captive.cash, captiveBondShare: captive.share,
        captiveSecondHalfHoldingsNominal: second.bonds, captiveSecondHalfCashNominal: second.cash,
        captiveSecondHalfBondShare: second.share, captiveFirstCouponNominal: firstCoupon,
        captiveSecondCouponNominal: secondCoupon } : {}),
      fundedBequests, preservedFundedBenefits, preservedRetiredBequests, preservedTotalBequests,
      // Only when someone not counted as a retiree draws a fund, so other rows keep their exact shape.
      ...(fundedBenefitsNoClaim > 0 ? { fundedBenefitsNoClaim } : {}),
      ...(preservedFundedBenefitsNoClaim > 0 ? { preservedFundedBenefitsNoClaim } : {}),
      // Only with a common fund, so other rows keep their exact shape.
      ...(commonFund || extraCommon ? { fundedPooledBalances } : {}),
      ...(trackGroups ? { generations } : {}),
      ...extra.close(cohorts, fundedExtraAcc, extraLoss),
      ...(distribution?{distributionBands:context.salaryBands(year,config,hours,true)}:{}),
      ...(bands ? { salaryBands: bands } : {}),
      // A salary distribution by year cannot identify individual retirement histories.
      ordinaryAwards: bands && ordinaryAwards ? null : ordinaryAwards, extraAwards,
      ordinaryRecipients: bands && ordinaryRecipients ? null : ordinaryRecipients, extraRecipients,
      extraNoClaim,
      fundedAwards: awardsKnown ? fundedAwards : null,
      fundedRecipients: recipientsKnown ? fundedRecipients : null,
      awardMin: awardsKnown ? fundedAwards : extraAwards, awardMax: fundedAwards,
      recipientMin: recipientsKnown ? fundedRecipients : extraRecipients, recipientMax: fundedRecipients,
      fundedAwardCoverage: awardsKnown && newRetirementAwards > 0 ? fundedAwards / newRetirementAwards : null,
      fundedRecipientCoverage: recipientsKnown && retirees > 0 ? fundedRecipients / retirees : null,
      capitalPerFundedAward: awardsKnown && fundedAwards > 0 ? newAwardFundedAssetsTotal / fundedAwards : null,
      annuityPerFundedAward: awardsKnown && fundedAwards > 0 ? newAwardAnnuityAnnualTotal / fundedAwards : null,
      capitalMin: fundedAwards ? newAwardFundedAssetsTotal / fundedAwards : null,
      capitalMax: (awardsKnown ? fundedAwards : extraAwards) ? newAwardFundedAssetsTotal / (awardsKnown ? fundedAwards : extraAwards) : null,
      annuityMin: fundedAwards ? newAwardAnnuityAnnualTotal / fundedAwards : null,
      annuityMax: (awardsKnown ? fundedAwards : extraAwards) ? newAwardAnnuityAnnualTotal / (awardsKnown ? fundedAwards : extraAwards) : null,
      newAwardFundedCapitalPerRetiree, newAwardInterestOnlyAnnual, newAwardAnnuityAnnual, newAwardPublicAnnual,
      effectiveFundedWeight, effectiveNdcWeight, effectivePaygWeight, paygContributions,
      notionalRightsExtinguished, notionalInheritanceGains, notionalRevaluation,
      notionalCredits, notionalBalanceStart,
      // Only with the 1.52 experiment, so default rows keep their exact shape.
      ...(convertPastRights ? { notionalPastRightsCapital: pastRightsCapitalTotal, legacyRightsConverted: pastRightsLegacyConverted } : {}),
      activeDeaths, retiredDeaths, fundedMortalityCredits, notionalMortalityCredits,
      // Years added to the retirement age of whoever turns 65 this year by the life-expectancy link.
      retirementAgeLinkOffset: context.linkedAgeOffset?.({ birthYear: year - 65 }, config) ?? 0,
      // Years that the generation turning 65 this year can expect to collect a pension.
      yearsCollectingGeneration65: context.yearsCollectingFor?.(year, config) ?? null,
      ...(context.trackRetirementFlows ? { newRetirementAwards, reclassifiedRetirementEntries,
        careerRetirementAwards,
        careerAwardFundedCapitalPerRetiree: careerRetirementAwards > 0 ? careerAwardFundedAssetsTotal / careerRetirementAwards : null,
        careerAwardInterestOnlyAnnual: careerRetirementAwards > 0 ? careerAwardInterestOnlyAnnualTotal / careerRetirementAwards : null,
        retirementFlowDiagnostics: prepared?.diagnostics ?? null } : {}),
      ...(otherAccounts ? { closingOtherPensionAnnualRate: otherAccounts.closingAnnualRate * (1 - (paymentPolicy?.publicPensionCut ?? 0)) } : {}),
      ...(clause ? { closingClauseRate: surchargeRate, closingClauseContributions: payroll * surchargeRate } : {}),
      // Only with the full Laffer response, so default rows keep their exact shape.
      ...(lafferHoursRow ? { lafferHours: lafferHoursRow } : {})
    }, accounts, cohorts, assetsStart));
  }

  return {
    // Default runs echo the config without the 1.52 experiment keys, the 1.61 share or the age steps (same bytes as before).
    config: omitDefaultAgeSteps(omitDefaultInvestmentShare(omitInactivePastRights(config))), years,
    fundingAssumptions: {
      openingFundedAssets: 0,
      fundedContributionSource: 'diverted-payroll-contributions',
      externalCoContributions: 'none',
      reserveTransfers: 'none',
      investmentReturns: 'explicit-scenario-assumptions-on-existing-assets',
      publicFinancing: 'remaining-contributions-taxes-and-explicit-debt',
      notionalBalances: 'public-pension-rights-not-invested-assets'
    },
    summary: {
      firstGapYear: years.find(item => item.pensionGap > 0)?.year ?? null,
      maxGapGDP: Math.max(...years.map(item => item.pensionGapGDP)),
      endDebtGDP: years[years.length - 1].debtGDP,
      endBaseRateDebtGDP: years[years.length - 1].baseRateDebtGDP
    }
  };
}

return Object.freeze({ simulate,
  validateConfig: (input = {}) => resolveConfig(input, DEFAULT_CONFIG),
  systemWeights: (input = {}) => weightsFor(resolveConfig(input, DEFAULT_CONFIG)) });
}
