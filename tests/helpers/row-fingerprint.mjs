// PL-4.0 (Mesa 008): fingerprints of the conventional systems, to prove that the cut leaves their rows
// identical digit by digit. One SHA-256 per system, scenario and key, over the 45 years of that key
// (or over a top-level field of the result, or a setting). Keys are written in sorted order, so a change in the
// order of an object's fields does not count; any change of a digit, a sign or a missing value does.
//
// The fingerprints of ade29ee were taken AFTER the projection below, run on the code of ade29ee itself
// (scripts/pl40-fingerprints.mjs). The projection takes out only what was Demarquía's and carried nothing in a
// conventional system: it throws if any of those values is not empty (or not the stated constant). So «identical»
// means: every other digit of every row, every result field and every setting is the same as in ade29ee.
import { createHash } from 'node:crypto';

/** JSON with sorted keys; numbers keep the shortest exact form of JSON.stringify. */
export function canonical(value) {
  if (value === undefined) return 'undefined';
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && Object.is(value, -0)) return '-0';
    if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
}

export const hash = text => createHash('sha256').update(text).digest('hex').slice(0, 24);

/** A value that carries nothing: 0, null, false, empty, or made only of such values. */
export function isNeutral(value) {
  if (value === undefined || value === null || value === 0 || value === false || value === '') return true;
  if (Array.isArray(value)) return value.every(isNeutral);
  if (typeof value === 'object') return Object.values(value).every(isNeutral);
  return false;
}

/** What the cut takes out of a conventional row, and why it carried nothing there. */
export const PL40_PROJECTION = Object.freeze({
  // Row keys of the Demarquía box: 0 in every conventional system…
  neutralRowKeys: Object.freeze(['citizenDividend', 'dividendPerPerson', 'commonCharge', 'oxidation']),
  // …or a constant of the box that no conventional figure used: the shop index (1), the insurance factor (1)
  // and the EPF basket of the box (936,1 € a month, every year).
  constantRowKeys: Object.freeze({ shopPriceLevel: 1, insuranceFactor: 1, basketMonthly: 936.1 }),
  // Inside `futureScenario` (the automation regime): two fields only the two «demarquia-*» regimes filled…
  neutralFutureKeys: Object.freeze(['iutAdminSavings', 'demarquiaPensionBonusAnnual']),
  // …and one renamed: the revenue of the robot tax no longer carries the IUT in its name.
  renamedFutureKeys: Object.freeze({ robotOrIutRevenueBoost: 'robotRevenueBoost' }),
  // Settings of the fifth system, its levers and its Agenda (src/shared/demarquia-levers.js of ade29ee).
  configKeys: Object.freeze(('adminSavingsGDP adminSavingsYears housingUnitsM housingCostPerM2 housingInPDE housingSurplusToFund housingSpread ' +
    'housingTaxRedirectM seedAccountEuros seedFromEducation hybridSchoolEuros commonFund commonFundContributionGDP commonFundAccrualFloor ' +
    'commonFundAccrualYears commonFundCutContribution commonFundReinvest commonFundOtherFloor commonFundOtherYears au50Share au50Years ' +
    'au50FundShare pensionMaxYears pensionFadeYears pensionFloorMonthly au50PriceDrop demarquiaPriceDeflation demarquiaRules pensionClock ' +
    'canonPensionNominalFloor priceBasket canonFirstYear canonReformYear canonMidYear canonSpeed canonIsleShare canonFullYears canonFadeYears ' +
    'canonMinimum canonDebtFirstShare canonDebtPrio canonAiSpeed canonCcfEnd canonTechDrop canonEnergy canonFsrMm canonInvestMm canonRuacScale ' +
    'minimumBaskets minimumMode minimumFixedAnnual unpartitionedShare adminEfficiency adminStartOffset priceThetaProducts priceThetaCorporate ' +
    'priceThetaPayroll priceRampYears ruacGDP oxidationYear oxidationGDP mirYear mirRampYears demarquiaNoStart fsrYear fsrRampYears fsrKappa').split(' '))
});

function projectRow(row, where) {
  const out = { ...row };
  for (const key of PL40_PROJECTION.neutralRowKeys) {
    if (!Object.hasOwn(out, key)) continue;
    if (!isNeutral(out[key])) throw new Error(`${where}: ${key} = ${canonical(out[key])} is not empty`);
    delete out[key];
  }
  for (const [key, value] of Object.entries(PL40_PROJECTION.constantRowKeys)) {
    if (!Object.hasOwn(out, key)) continue;
    if (out[key] !== value) throw new Error(`${where}: ${key} = ${out[key]}, expected the constant ${value}`);
    delete out[key];
  }
  if (out.futureScenario && typeof out.futureScenario === 'object') {
    const f = { ...out.futureScenario };
    for (const key of PL40_PROJECTION.neutralFutureKeys) {
      if (!Object.hasOwn(f, key)) continue;
      if (!isNeutral(f[key])) throw new Error(`${where}: futureScenario.${key} = ${canonical(f[key])} is not empty`);
      delete f[key];
    }
    for (const [from, to] of Object.entries(PL40_PROJECTION.renamedFutureKeys)) {
      if (!Object.hasOwn(f, from)) continue;
      if (Object.hasOwn(f, to)) throw new Error(`${where}: futureScenario has both ${from} and ${to}`);
      f[to] = f[from]; delete f[from];
    }
    out.futureScenario = f;
  }
  return out;
}

const isRow = value => value && typeof value === 'object' && !Array.isArray(value) && Number.isInteger(value.year);

/** The result as the cut leaves it: a no-op on a result of after the cut, where none of those keys exists. The same
 * projection reaches the rows nested in a result field (the 1985 counterfactual carries its history and its control). */
export function projectResult(result, where = 'result') {
  const out = {};
  for (const [key, value] of Object.entries(result)) {
    if (key === 'config' && value && typeof value === 'object') {
      const config = { ...value };
      // The PL-4.1 opt-in schedule is absent from the older archive. Only its unused null value is comparable.
      if (config.automationSchedule === null) delete config.automationSchedule;
      // The PL-4.2.2 dispatch flag is redundant only when the run actually used that opening.
      if (Object.hasOwn(config, 'retro1985')) {
        if (config.retro1985 !== (result.retro1985 ? 1 : 0)) throw new Error(where + ': wrong historical opening');
        delete config.retro1985;
      }
      for (const k of PL40_PROJECTION.configKeys) delete config[k];
      out[key] = config;
    } else if (Array.isArray(value) && value.length && value.every(isRow)) {
      out[key] = value.map((row, i) => projectRow(row, `${where}.${key} ${row.year ?? i}`));
    } else if (value && typeof value === 'object' && Array.isArray(value.years) && value.years.every(isRow)) {
      out[key] = projectResult(value, `${where}.${key}`);
    } else out[key] = value;
  }
  return out;
}

/** The scenarios of the proof: today's rules, an automation shock and a demographic shock. */
export const FINGERPRINT_SCENARIOS = Object.freeze({
  hoy: {},
  automatizacion: { aiAutomationShare: 0.3, robotAutomationShare: 0.1, automationTargetYear: 2045, automationRegime: 'robot-tax-payg' },
  demografia: { longevityGain: 0.4, targetFertility: 1.6 }
});

/** The seven conventional entries (the six systems plus Mixto gradual), in the order of the console. */
export const CONVENTIONAL_KEYS = Object.freeze(['payg', 'ndc', 'funded', 'mixed', 'progressive', 'mixedGradual', 'retro1985']);

export function fingerprintResult(raw, where) {
  const result = projectResult(raw, where);
  const rows = {};
  const keys = new Set(result.years.flatMap(row => Object.keys(row)));
  for (const key of [...keys].sort()) rows[key] = hash(canonical(result.years.map(row => row[key])));
  const top = {};
  for (const key of Object.keys(result).sort()) {
    if (key === 'years' || key === 'config') continue;
    top[key] = hash(canonical(result[key]));
  }
  const config = {};
  for (const key of Object.keys(result.config ?? {}).sort()) config[key] = hash(canonical(result.config[key]));
  return { years: result.years.length, rows, top, config };
}
