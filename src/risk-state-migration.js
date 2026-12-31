import { RETIREMENT_DELAY_DEFAULTS } from './shared/retirement-delay.js';
import { PUBLIC_CAPITAL_DEFAULTS } from './shared/public-capital.js';
import { LEGACY_SOVEREIGN_RISK } from './sovereign-risk-premium.js';
import { DEFAULT_NEW_DEBT_TERM_YEARS as LEGACY_DEFAULT_DEBT_TERM_YEARS } from './debt-term.js';
import { DEFAULT_ISSUANCE_TERM_YEARS } from './debt-issuance.js';

/** Copy stored data fields only; getters, symbols and prototypes are rejected. */
function storedValues(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(input))) {
    throw new TypeError('La configuración guardada debe ser un objeto de datos');
  }
  const values = {};
  for (const key of Reflect.ownKeys(input)) {
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== 'string' || !Object.hasOwn(descriptor, 'value')) {
      throw new TypeError('La configuración guardada no admite campos calculados');
    }
    Object.defineProperty(values, key, { value: descriptor.value, enumerable: true,
      configurable: true, writable: true });
  }
  return values;
}

/** A saved configuration without a model selector used the original quadratic
 * rule. Preserve that meaning; the current defaults apply only to new work. */
export function preserveLegacyRiskConfig(input) {
  const values = storedValues(input);
  return Object.hasOwn(values, 'riskModel') ? values
    : { ...LEGACY_SOVEREIGN_RISK, ...values, riskModel: 'legacy-quadratic' };
}

/** Before state 24 (1.51) new debt was issued at 7 and 8 years, with a default
 * average term of 7.85. A saved scenario with that default moves to the Treasury
 * ladder and its 9.88-year average; any other chosen term is kept, now issued with
 * the ladder's shape (decision of the author, 30/10/2026). */
export function moveDefaultDebtTermToLadder(input) {
  const values = storedValues(input);
  return values.newDebtTermYears === LEGACY_DEFAULT_DEBT_TERM_YEARS
    ? { ...values, newDebtTermYears: DEFAULT_ISSUANCE_TERM_YEARS } : values;
}

/** Before state 25 (1.53) the Laffer response also lowered GDP by default
 * (lafferOutputResponse 1, since 1.38). A saved scenario with that default moves to
 * the new one, 0: revenue only; any other chosen value is kept (decision of the
 * author, 1/11/2026). Configurations without the field predate 1.38 and already
 * meant revenue only. */
export function moveDefaultLafferOutputOff(input) {
  const values = storedValues(input);
  return values.lafferOutputResponse === 1 ? { ...values, lafferOutputResponse: 0 } : values;
}

/** Before state 26 (1.54) the Laffer response was a revenue line only. Every saved
 * scenario moves to the full response, the new default (decision of the author,
 * 1/11/2026). A 0 saved before 26 cannot be told from a default: 1.53.0 did not have
 * the key, and the builds between 1.53 and 1.54 wrote 0 as their default. So every
 * state before 26 moves to 1; from 26 on, a 0 is a choice and is kept. */
export function moveToFullLafferResponse(input) {
  return { ...storedValues(input), lafferFullResponse: 1 };
}

/** Before state 27 (1.56) the VAT surcharge did not enter the Laffer wedge by default.
 * Every saved scenario moves to the new default, 1 (decision of the author, 2/11/2026,
 * as in 1.54): the 1.55 builds wrote 0 as their default and the 1.55.0 published did not
 * offer the option outside the Laboratorio's experiment, so a 0 saved before 27 cannot be
 * told from a default. From 27 on, a 0 is a choice and is kept. */
export function moveToLafferVatResponse(input) {
  return { ...storedValues(input), lafferVatResponse: 1 };
}

/** Before state 28 (1.59) everyone stayed employed until a later retirement age. Every saved
 * scenario moves to the new default (decision of the author, 4/11/2026, as in 1.54 and 1.56). */
export function moveToRetirementDelayEmployment(input) {
  return { ...storedValues(input), ...RETIREMENT_DELAY_DEFAULTS };
}

/** Before state 29 (1.60) a spending cut cost nothing through public investment. Every saved
 * scenario moves to the new default (decision of the author, 5/11/2026, as in 1.54, 1.56 and 1.59). */
export function moveToPublicCapital(input) {
  return { ...storedValues(input), ...PUBLIC_CAPITAL_DEFAULTS };
}

const isCalendarFlagship = (values, target) => values.transitionMode === 'two-stage-relay' && values.transitionCutoffAge === 48 &&
  values.transitionYears === 24 && values.transitionTargetFunded === target &&
  values.transitionPublicPillar === 'custom-split' && values.transitionNdcShare === 0.85 &&
  values.transitionRelaySchedule === 'announced' && values.capitalizationStyle === 'lifecycle-ap7';

/** Before state 30 (1.62) the reference Mixto progresivo aimed at 60 % to the fund. A saved
 * scenario with exactly that recipe moves to 50 % (decision of the author, 6/11/2026); rules the
 * reader changed stay as they are. */
export function moveFlagshipToHalf(input) {
  const values = storedValues(input);
  return isCalendarFlagship(values, 0.6) ? { ...values, transitionTargetFunded: 0.5 } : values;
}

/** Before state 31 (1.63) the reference Mixto progresivo followed a fixed calendar. A saved
 * scenario with exactly that recipe moves to the pace of today's pensions ending (decision of
 * the author, 7/11/2026); rules the reader changed stay as they are. */
export function moveFlagshipToRunoff(input) {
  const values = storedValues(input);
  return isCalendarFlagship(values, 0.5) ? { ...values, transitionMode: 'pension-runoff' } : values;
}

/** Before state 32 (1.64) the reference Mixto progresivo kept personal accounts. A saved
 * scenario with exactly that recipe moves to the common fund (decision of the author,
 * 7/11/2026); rules the reader changed stay as they are. */
export function moveFlagshipToCommonFund(input) {
  const values = storedValues(input);
  const isRunoffFlagship = values.transitionMode === 'pension-runoff' &&
    isCalendarFlagship({ ...values, transitionMode: 'two-stage-relay' }, 0.5);
  return isRunoffFlagship ? { ...values, capitalizationStyle: 'common-fund' } : values;
}

/** Before state 23 (1.46) there was no closing clause. Saved scenarios keep it off,
 * with their 1.45 results; one click turns it on (decision of the author, 28/10/2026).
 * A configuration that already names it keeps its value. */
export function keepClosingClauseOff(input) {
  const values = storedValues(input);
  return Object.hasOwn(values, 'closingClause') ? values : { ...values, closingClause: 'off' };
}

/** Before state 22 (1.25) health and long-term care kept a constant share of GDP:
 * nobody could choose it, so saved scenarios move to the realistic default and
 * include the Ageing Report pressure of ageing. */
export function includeAgeingCare(input) {
  return { ...storedValues(input), ageingCareSpending: 1 };
}

/** Before state 33 (1.67) the taxes without a model of their own stayed in real euros. Every saved
 * scenario moves to the new default, 1 (decision of the author, 24/11/2026, as in 1.54, 1.56 and 1.59):
 * the key came in 22/11 with 0 as its default and no new state, so a 0 saved before 33 cannot be told
 * from a default. From 33 on, a 0 is a choice and is kept. */
export function moveUnmodeledTaxesWithGDP(input) {
  return { ...storedValues(input), unmodeledTaxesFollowGDP: 1 };
}

/** Before state 34 (1.68) the retirement ages stayed frozen by default. Every saved scenario moves to the new
 * default, the Ageing Report path (decision of the author, 24/11/2026, as in 1.54, 1.56, 1.59 and 1.67): the key
 * came in on 24/11 with 0 as its default and no new state, so a 0 saved before 34 cannot be told from a default.
 * From 34 on, a 0 is a choice and is kept. */
export function moveToRetirementExitPath(input) {
  return { ...storedValues(input), retirementAgeExitPath: 1 };
}

/** Before state 35 (1.69) employment until 2030 followed the Ageing Report by default. Every saved scenario moves
 * to the new default, the AIReF's employment and inflation until 2030 (decision of the author, 24/11/2026, as in
 * 1.67 and 1.68): the key came in on 24/11 with 0 as its default and no new state. From 35 on, a 0 is kept. */
export function moveToAirefShortRun(input) {
  return { ...storedValues(input), airefShortRunEmployment: 1 };
}

/** Before state 36 (1.71) the pending RETA reform was off by default. Every saved scenario moves to the new default
 * (decision of the author, 24/11/2026, as in 1.67–1.69): the key came in on 24/11 with 0 as its default and no new
 * state. From 36 on, a 0 is a choice and is kept. */
export function moveToRetaReform(input) {
  return { ...storedValues(input), retaReform2032: 1 };
}

/** Before state 37 (1.96) the simulator told a rescue, a haircut and a default of its own after a break, with a
 * payable pension below the promised one. With today's rules nobody asks for a rescue: it comes when the reader asks
 * for it (the author, 27/11/2026). Every saved scenario moves to the new default; from 37 on, a 1 is a choice and is kept. */
export function moveToNoAutomaticRescue(input) {
  return { ...storedValues(input), narrativeMilestones: 0 };
}

/** Before state 38 (1.98) productivity and wages followed the Ageing Report by default. Every saved scenario moves to
 * the new default, Spain since 1995 (the author, 28/11/2026, as in 1.67–1.69): the key came in with 1.97 with 0 as its
 * default and no new state, so a 0 saved before 38 cannot be told from a default. From 38 on, a 0 is a choice and is kept. */
export function moveToSpainProductivity(input) {
  return { ...storedValues(input), productivityHistoric: 1 };
}

/** Before state 39 (1.109) the fifth system cut new pay-as-you-go rights to half by calendar, on top of the dividend
 * replacing the first part of each pension. A saved scenario with that default, 50 %, moves to the new one, 100 %: no
 * blind cut (the author, 29/11/2026). Any other chosen floor is kept. */
export function moveToWholeNewRights(input) {
  const values = storedValues(input);
  return values.commonFundAccrualFloor === 0.5 ? { ...values, commonFundAccrualFloor: 1 } : values;
}

/** Before state 40 (1.111) the Demarquía package carried the 1.107–1.110 defaults (25 % reinvested, 10y admin ramp,
 * 30y AU50 ramp, 4,250 € child seed account, no 20y high-pension horizon). Saved Demarquía scenarios carrying those
 * previous package defaults move to the 1.111 defaults; custom values and non-Demarquía scenarios stay untouched. */
export function moveToPureAu50Package(input) {
  const values = storedValues(input);
  if (Number(values.commonFund) !== 1) return values;
  const next = { ...values };
  if (next.commonFundReinvest === 0.25) next.commonFundReinvest = 0;
  if (next.adminSavingsGDP === 0.042 && next.adminSavingsYears === 10) next.adminSavingsYears = 6;
  if (next.au50Share === 0.6 && (next.au50Years === 30 || next.au50Years === undefined)) next.au50Years = 15;
  if (next.seedAccountEuros === 4250 && next.au50Share === 0.6) { next.seedAccountEuros = 0; next.hybridSchoolEuros = 4250; }
  if (next.au50Share === 0.6 && !next.pensionMaxYears) next.pensionMaxYears = 20;
  return next;
}

/** Before state 42 (1.113) Demarquía hoarded State surpluses in a retirement fund or carried the asymmetric 1.112
 * pensionAdjustPA key. Strip any retired pensionAdjustPA key and default demarquiaPriceDeflation to 0 (Vía A). */
export function moveToUnifiedBoxNoFund(input) {
  const values = storedValues(input);
  const { pensionAdjustPA: _retired, ...rest } = values;
  if (Number(rest.commonFund) === 1 && rest.demarquiaPriceDeflation === undefined) return { ...rest, demarquiaPriceDeflation: 0 };
  return rest;
}

/** Before state 43 (2.0.0) Demarquía ran the 1.113 Escalón 1 parcial and the AEVS sat inside the PDE by default. A saved
 * scenario keeps that meaning (Mesa 004 closure: «Escalón 1» stays a saved scenario; no saved comparison breaks): the
 * fifth system gets demarquiaRules 0 and the 1.111 basket, and the AEVS keeps housingInPDE 1 unless it chose otherwise. */
export function keepEscalon1(input) {
  const values = storedValues(input);
  const next = { ...values, housingInPDE: values.housingInPDE ?? 1 };
  if (Number(values.commonFund) === 1) Object.assign(next, { demarquiaRules: values.demarquiaRules ?? 0, priceBasket: values.priceBasket ?? 0, pensionClock: values.pensionClock ?? 0 });
  return next;
}

/** Before state 44 (3.0-a) productivity and wages followed Spain since 1995 by default, and only Demarquía brought the
 * Ageing Report's path. Decision 1A of Pep (Mesa 007 closure, 4/12/2026): new work starts in the same world for the five
 * systems, the Ageing Report's. A saved scenario keeps the world it was saved with (Pep, 4/12/2026, after reading
 * 3.0-a): no link, file or saved scenario changes its figures or its break year behind who saved it. Its own value
 * stays; one without the key had the default of its day, Spain's stagnation. */
export function keepSavedWorld(input) {
  const values = storedValues(input);
  return { ...values, productivityHistoric: values.productivityHistoric ?? 1 };
}

/** 3.0-c (state 45) · A scenario saved with automation at work keeps the rule its figures were made with (the one up to
 * 3.0-d0); where no hour is automated and nothing is gained, the two rules give the same and today's is taken. */
const automationAtWork = values => ['aiAutomationShare', 'robotAutomationShare', 'automationProductivityGain'].some(key => Number(values[key]) > 0);
export function keepSavedAutomationRule(input) {
  const values = storedValues(input);
  if (Object.hasOwn(values, 'automationOutputRule') || !automationAtWork(values)) return values;
  return { ...values, automationOutputRule: 0 };
}

/** A link, or the header of a series file, carries only what differed from the defaults of its day. Where a default
 * has changed since and the scenario keeps its meaning, the old default is written back before today's defaults fill
 * the rest (share-link.js): the stagnation before state 44, and the AEVS inside the State's accounts before 43 (2.0.0;
 * keepEscalon1 cannot see it once today's default is in). A link without a version is older than every state. */
export function linkSettingsForStateVersion(settings, version = 0) {
  const next = { ...settings };
  if (version < 43 && !Object.hasOwn(next, 'housingInPDE')) next.housingInPDE = 1;
  if (version < 44 && !Object.hasOwn(next, 'productivityHistoric')) next.productivityHistoric = 1;
  if (version < 45 && !Object.hasOwn(next, 'automationOutputRule') && automationAtWork(next)) next.automationOutputRule = 0;
  if (version < 47 && Number(next.mirYear) > 0 && Object.hasOwn(next, 'oxidationGDP') && !(Number(next.oxidationGDP) > 0)) next.mirYear = 0;
  const opening = version < 50 ? preserveRetro1985(next) : next;
  return version < 51 ? preserveHistoricalCut(opening) : opening;
}

/** State 49 and earlier used 41 years and age 41 as a routing key. Preserve the opening
 * actually used then, including custom parameters, without inferring intent in new scenarios. */
function preserveRetro1985(input) {
  const values = storedValues(input);
  if (values.system === 'mixed' && values.transitionMode && values.transitionMode !== 'none'
      && values.transitionYears === 41 && values.transitionCutoffAge === 41) values.retro1985 = 1;
  return values;
}

/** 3.0-f (state 47) · An oxidation that collects nothing is off, whatever its year, and the end of interest needs it on
 * the year before. A scenario saved with the end of interest dated over an oxidation at 0 cannot run any more: the end of
 * interest goes off, as agendaReset does when a reader comes into the new box. */
export function endOfInterestNeedsOxidation(input) {
  const values = storedValues(input);
  if (!(Number(values.mirYear) > 0) || !Object.hasOwn(values, 'oxidationGDP') || Number(values.oxidationGDP) > 0) return values;
  return { ...values, mirYear: 0 };
}

// Through state 50 a single 2027 row without a pension cut also changed 1985–2025.
// Capture that meaning only when opening a snapshot or link. A calendar edit is never historical.
function preserveHistoricalCut(input) {
  const values = storedValues(input);
  const rows = values.paymentAdjustments;
  if (!Object.hasOwn(values, 'retroOtherSpendingCut') && Array.isArray(rows) && rows.length === 1
      && rows[0]?.year === 2027 && !rows[0].publicPensionCut && rows[0].otherSpendingCut) {
    values.retroOtherSpendingCut = rows[0].otherSpendingCut;
  }
  return values;
}

/** The older saved-state versions still read (the current one is STATE_VERSION, 55). */
export const OLDER_STATE_VERSIONS = Object.freeze([17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54]);

/** A configuration saved with state `version`, brought to today's meaning. The one
 * chain for the browser's state, its JSON copies and the Excel full copy. */
export function configForStateVersion(config, version, { snapshot = true } = {}) {
  const risk = version < 20 ? preserveLegacyRiskConfig(config) : config;
  const relay = version < 21 ? preserveLegacyRelayConfig(risk) : risk;
  const care = version < 22 ? includeAgeingCare(relay) : relay;
  const closing = version < 23 ? keepClosingClauseOff(care) : care;
  const term = version < 24 ? moveDefaultDebtTermToLadder(closing) : closing;
  const output = version < 25 ? moveDefaultLafferOutputOff(term) : term;
  const full = version < 26 ? moveToFullLafferResponse(output) : output;
  const vat = version < 27 ? moveToLafferVatResponse(full) : full;
  const delay = version < 28 ? moveToRetirementDelayEmployment(vat) : vat;
  const capital = version < 29 ? moveToPublicCapital(delay) : delay;
  const half = version < 30 ? moveFlagshipToHalf(capital) : capital;
  const runoff = version < 31 ? moveFlagshipToRunoff(half) : half;
  const common = version < 32 ? moveFlagshipToCommonFund(runoff) : runoff;
  const taxes = version < 33 ? moveUnmodeledTaxesWithGDP(common) : common;
  const path = version < 34 ? moveToRetirementExitPath(taxes) : taxes;
  const airef = version < 35 ? moveToAirefShortRun(path) : path;
  const reta = version < 36 ? moveToRetaReform(airef) : airef;
  const told = version < 37 ? moveToNoAutomaticRescue(reta) : reta;
  const spain = version < 38 ? moveToSpainProductivity(told) : told;
  const whole = version < 39 ? moveToWholeNewRights(spain) : spain;
  const pure = version < 40 ? moveToPureAu50Package(whole) : whole;
  const box = version < 42 ? moveToUnifiedBoxNoFund(pure) : pure;
  const canon = version < 43 ? keepEscalon1(box) : box;
  const world = version < 44 ? keepSavedWorld(canon) : canon;
  const automation = version < 45 ? keepSavedAutomationRule(world) : world;
  const interest = version < 47 ? endOfInterestNeedsOxidation(automation) : automation;
  const conventional = version < 48 ? withoutDemarquia(interest) : interest;
  const opening = version < 50 ? preserveRetro1985(conventional) : conventional;
  return snapshot && version < 51 ? preserveHistoricalCut(opening) : opening;
}

/** A configuration saved before 1.21 has no relay calendar: its two-stage relay
 * used the extended rule (16 + years - 8). Preserve that meaning where the relay
 * is in use; elsewhere the calendar has no effect and the current one is added,
 * so an untouched scenario is not reported as customized. */
export function preserveLegacyRelayConfig(input) {
  const values = storedValues(input);
  if (Object.hasOwn(values, 'transitionRelaySchedule')) return values;
  return { ...values, transitionRelaySchedule: values.transitionMode === 'two-stage-relay' ? 'legacy-extended' : 'announced' };
}

// PL-4.0 (Mesa 008, state 48) · Pensiones Lab no longer carries Demarquía: the fifth system, its levers and its two
// automation regimes now live in Demarquía Lab, an application of its own. The settings below are the ones Demarquía
// added (the levers of ade29ee, src/shared/demarquia-levers.js there). A configuration saved before state 48 loses
// them here; where they acted (carriesDemarquia), the page keeps the original aside and tells the reader to open it in
// Demarquía Lab (src/shared/scenario-store.js, src/shared/share-link.js and the imports).
export const DEMARQUIA_CONFIG_KEYS = Object.freeze(('adminSavingsGDP adminSavingsYears housingUnitsM housingCostPerM2 housingInPDE ' +
  'housingSurplusToFund housingSpread housingTaxRedirectM seedAccountEuros seedFromEducation hybridSchoolEuros commonFund ' +
  'commonFundContributionGDP commonFundAccrualFloor commonFundAccrualYears commonFundCutContribution commonFundReinvest ' +
  'commonFundOtherFloor commonFundOtherYears au50Share au50Years au50FundShare pensionMaxYears pensionFadeYears pensionFloorMonthly ' +
  'au50PriceDrop demarquiaPriceDeflation demarquiaRules pensionClock canonPensionNominalFloor priceBasket canonFirstYear ' +
  'canonReformYear canonMidYear canonSpeed canonIsleShare canonFullYears canonFadeYears canonMinimum canonDebtFirstShare ' +
  'canonDebtPrio canonAiSpeed canonCcfEnd canonTechDrop canonEnergy canonFsrMm canonInvestMm canonRuacScale minimumBaskets ' +
  'minimumMode minimumFixedAnnual unpartitionedShare adminEfficiency adminStartOffset priceThetaProducts priceThetaCorporate ' +
  'priceThetaPayroll priceRampYears ruacGDP oxidationYear oxidationGDP mirYear mirRampYears demarquiaNoStart fsrYear ' +
  'fsrRampYears fsrKappa').split(' '));
export const DEMARQUIA_REGIMES = Object.freeze(['demarquia-funcionarios-primero', 'demarquia-planetaria-au50']);
// The levers that acted in any system (ACTS_ANYWHERE of ade29ee) when they were above zero.
const DEMARQUIA_LEVERS = Object.freeze(['adminSavingsGDP', 'housingUnitsM', 'seedAccountEuros', 'hybridSchoolEuros']);

/** True when a saved configuration ran Demarquía, or one of its levers or automation regimes. */
export function carriesDemarquia(config) {
  if (!config || typeof config !== 'object') return false;
  return Number(config.commonFund) === 1 || DEMARQUIA_REGIMES.includes(config.automationRegime)
    || DEMARQUIA_LEVERS.some(key => Number(config[key]) > 0);
}

/** True when a stored text (a state, a library, a file) carries a configuration that ran Demarquía. Read on the text,
 * before any migration, so it also works on what this version can no longer validate. */
export function rawCarriesDemarquia(raw) {
  if (typeof raw !== 'string') return false;
  return /"commonFund"\s*:\s*1(?![0-9.])/.test(raw) || /"automationRegime"\s*:\s*"demarquia-/.test(raw)
    || /"(?:adminSavingsGDP|housingUnitsM|seedAccountEuros|hybridSchoolEuros)"\s*:\s*(?:0\.\d*[1-9]|[1-9])/.test(raw);
}

/** A configuration without the settings of Demarquía: the fifth system was today's Reparto plus its box, so what is
 * left is Reparto; a regime of Demarquía goes back to today's (status-quo-payroll). Everything else stays. */
export function withoutDemarquia(input) {
  const values = { ...storedValues(input) };
  for (const key of DEMARQUIA_CONFIG_KEYS) delete values[key];
  if (DEMARQUIA_REGIMES.includes(values.automationRegime)) values.automationRegime = 'status-quo-payroll';
  return values;
}
