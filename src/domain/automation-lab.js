import { MARKET_SHOCK_YEAR } from '../shared/market-shock.js';
import { stageTargets } from './automation-stages.js';
import { fleetTotals, settleOrder } from './automation-equipment.js';
import { automationAt } from '../automation-scenario.js';
import { automationLevelsAt } from '../automation-schedule.js';
import { householdPairs } from './automation-households.js';
import { createCurrentModelV10, validateConfig, BASE_YEAR, END_YEAR } from '../model-current-v10.js';
import { isRetro1985Active } from '../shared/scenario-labels.js';
import { extraConfig, isCaptive } from '../shared/fund-rules.js';
import { shortRunInflationRate } from '../shared/short-run-employment.js';
import { TRIAL_VERSION, checkTrial, workPath } from './automation-work.js';
import { closingClauseApplies } from '../shared/closing-clause.js';
import { matchesTerms } from './automation-contracts.js';
import { financePath, surplus } from './automation-finance.js';

// Only this factory can inject the experimental calendar. It never amends the
// default model, a cached model, the scenario store or an imported file.
export function trialCalendar(c, s) {
  const priorYearInflationRates = {}, prices = {}, volume = {};
  if (s.prices === 'active') return {};
  for (let year = BASE_YEAR + 1; year <= END_YEAR; year++) {
    if (year >= s.start) {
      prices[year] = s.inflation / 100;
      if (s.prices === 'demand') volume[year] = 1 - s.demand / 100;
    }
    priorYearInflationRates[year] = prices[year] ?? shortRunInflationRate(year, c) ?? c.inflationRate;
  }
  return { priorYearInflationRates, prices, volume };
}

export function prepareTrial(input, s, progress = () => {}) {
  return simulateTrial(input, s, progress);
}

// A search can vary machine performance against the same control and nothing else.
// Same cohorts and work calendar, without household distributions or Treasury
// alternatives. The quick staged profile never changes taxes or debt terms.
export function quickStageResult(input, settings) {
  const { config, rows } = simulateTrial(input, settings, () => {}, null, false);
  return { config, years: rows };
}

function simulateTrial(input, s, progress, reuse, distribution = true) {
  checkTrial(s);
  const c = validateConfig(input);
  if (isRetro1985Active(c) || isCaptive(c) || isCaptive(extraConfig(c)) || c.debtRestructurings.length)
    throw new RangeError('Este contraste requiere una salida en 2026 sin cartera cautiva ni canjes de deuda. Esos casos acoplan las prestaciones al acreedor.');
  const { priorYearInflationRates, ...calendar } = trialCalendar(c, s);
  const config = { ...c, paradigmReturnScale: s.capitalBoost === 'legacy' ? c.paradigmReturnScale : 0,
    aiAutomationShare: 0, robotAutomationShare: 0, publicAdminAutomationShare: 0,
    automationRegime: 'status-quo-payroll', automationSchedule: null, automationOutputRule: 1,
    displacementSupportRate: s.support / 100, automationProductivityGain: s.machine / 100 - 1,
    automationWagePassThrough: s.pass / 100, automationRedeployment: s.redeploy / 100, reemploymentWageLoss: 0 };
  const populationEdition = c.europop2023 ? 2023 : 2025;
  // The financial contract starts at s.start. The employment announcement
  // follows the first order opportunity, even on a delayed active calendar.
  const scheduled = Array.from({ length: END_YEAR - BASE_YEAR }, (_, i) => BASE_YEAR + 1 + i).find(year => {
    if (s.schedule === 'stages') return stageTargets(year, s).total > 0;
    if (s.schedule === 'custom') return year >= s.start && s.pace && (s.privateCap || s.publicCap);
    const { ai, robots, admin } = automationLevelsAt(year, c);
    return ai + robots + admin > 0;
  }) ?? null;
  const news = scheduled ?? s.start;
  let priorClauseForecast = reuse?.priorClauseForecast;
  if (!priorClauseForecast && s.timing === 'surprise' && news > 2028 && closingClauseApplies(config)) {
    progress('Reconstruyendo las decisiones del MEI anteriores al cambio…');
    // An earlier price change remains visible before the employment
    // shock. As in the ordinary clause, the projection excludes the surcharge.
    const knownPrices = news > s.start ? { priorYearInflationRates, automationTrial: calendar } : {};
    const years = createCurrentModelV10({ populationEdition, ...knownPrices }).simulate({ ...config, closingClause: 'off' }).years;
    priorClauseForecast = { start: news, years };
  }
  const run = (work, inputs = config) => createCurrentModelV10({ populationEdition,
    priorYearInflationRates, automationTrial: { ...calendar, work, priorClauseForecast, collectExposure: !work && s.coverage === 'spain' } }).simulate(inputs, { distribution }).years;
  if (!reuse) progress('Calculando las cohortes sin automatización…');
  const control = reuse?.control ?? run();
  let work = workPath(control, c, s);
  progress('Calculando los empleos, los derechos y las prestaciones…');
  const active = [...work.values()].some(t => t.automatedShare > 0 || t.sectors.business.equipment?.purchase || t.sectors.state.equipment?.purchase);
  let rows = active ? run(work) : control;
  if (s.financing === 'cash') {
    // Lagged receipts. Rebuild the schedule against the actual incremental
    // cash flow until all orders match. Replaying only the Treasury later
    // holds these orders fixed, even under alternative tax bases.
    for (let pass = 1; ; pass++) {
      if (pass > control.length + 1)
        throw new RangeError('No se pudo conciliar la caja con los pedidos. Revisa los supuestos de financiación.');
      const flows = new Map(rows.map((r,i) => [r.year, surplus(r, control[i], s)]));
      let same = true;
      const next = workPath(control, c, s, (year, e) => {
        const flow = flows.get(year);
        // Keep the last estimate of operating income, replacing the order
        // itself immediately. Only matched orders can leave this loop.
        if (Math.abs(e.purchase - flow.investment) >= .001) same = false;
        const p = { ...flow, net: flow.net + (flow.investment - e.purchase), investment: e.purchase,
          depreciation: e.depreciation, writeOff: e.writeOff };
        const tax = Math.max(0, p.net) * (s.tax / 100);
        Object.assign(e, settleOrder(e, p, tax, s));
        return e.closing;
      });
      if (same) {
        for (const [year, t] of work) {
          const e = t.sectors.business.equipment;
          Object.assign(e, next.get(year).sectors.business.equipment);
        }
        break;
      }
      progress('Conciliando pedidos y cobros · vuelta ' + pass);
      work = next;
      rows = run(work);
    }
  }
  // Only the detailed comparison needs a second portfolio. Never use
  // the neutral twin to set pension or debt targets in the selected path.
  let neutral = rows;
  if (!reuse && s.capitalBoost === 'legacy' &&
      rows.some(r => r.futureScenario.aiCapitalReturnBoost > 0 && r.fundedAssets > 0)) {
    progress('Contrastando el mismo fondo sin rentabilidad extraordinaria…');
    neutral = run(work, { ...config, paradigmReturnScale: 0 });
  }
  return { config, control, rows, neutral, original: c, scheduled, news, work, atMachine: machine =>
    simulateTrial(c, { ...s, machine }, () => {}, { control, priorClauseForecast }) };
}

export function compareTrial({ config, control, rows, neutral = rows, original = config, scheduled, news, work }, s) {
  checkTrial(s);
  const physical = rows.map((r, i) => surplus(r, control[i], s, neutral[i]));
  const reference = control.map(r => surplus(r, r, s));
  for (const [i, p] of physical.entries()) {
    p.openFund = rows[i-1]?.fundedAssets ?? 0;
    reference[i].openFund = control[i-1]?.fundedAssets ?? 0;
    p.consoleHours = automationAt(p.year, original).automatedShare * 100;
    reference[i].consoleHours = p.consoleHours;
    const sectors = work?.get(p.year)?.sectors;
    if (sectors) p.targetHours = ((1 - sectors.share) * sectors.business.target + sectors.share * sectors.state.target) * 100;
  }
  const alternatives = (conversion, contract) => ['none', 'gross', 'net'].flatMap(base => [false, true].map(indexed =>
    financePath(rows, physical, config, s, base, indexed, conversion, contract)));
  const paths = [financePath(control, reference, config, s, 'none', false), ...alternatives(0)];
  if (s.conversion > 0) {
    for (const contract of ['indexed-zero', 'nominal-zero', 'indexed-original'])
      paths.push(...alternatives(s.conversion, contract));
  }
  // Match every Treasury alternative with exactly the same old and new
  // debt terms under zero automation. Keep the original path order for callers.
  const controls = paths.slice(1).filter(p => p.base === 'none').map(p =>
    !p.indexed && !p.conversion ? paths[0] :
      financePath(control, reference, config, s, 'none', p.indexed, p.conversion, p.contract));
  const baseline = paths.slice(1).find(path => path.base === 'none' && matchesTerms(path, s));
  for (const [i, p] of physical.entries()) {
    p.full = p.net > 0 ? Math.max(0, -baseline.years[i].state) / p.net * 100 : null;
  }
  const selected = paths.find(p => p.base === 'net' && matchesTerms(p, s));
  const european = config.riskModel === 'european-linear';
  const sensitivity = european ? [...new Set([50, 100, 150, s.riskSlope])].sort((a,b) => a - b).map(riskSlope => {
    const path = riskSlope === s.riskSlope ? selected :
      financePath(rows, physical, config, { ...s, riskSlope }, 'net', selected.indexed, selected.conversion, selected.contract);
    return { riskSlope, path };
  }) : [];
  const installations = physical.map(p => {
    const parts = work?.get(p.year)?.sectors;
    return { business: parts?.business.equipment ?? null, state: parts?.state.equipment ?? null };
  });
  const scope = { scheduled, news, contractStart: s.start, firstHours: physical.find(p => p.allHours > 0)?.year ?? null,
    firstPurchase: physical.find(p => p.investment + p.publicInvestment > 0)?.year ?? null,
    plannedMarketYear: original.marketShock ? MARKET_SHOCK_YEAR : null,
    plannedLossYear: s.equipment === 'stock' && s.obsolete > 0 ? s.lossYear : null,
    effectiveLossYear: physical.find((p,i) => installations[i].business?.obsolete > 0 || installations[i].state?.obsolete > 0)?.year ?? null,
    effectiveMarketYear: original.marketShock && rows.some((r,i) => r.year === MARKET_SHOCK_YEAR &&
      (r.fundedAssets > 0 || rows[i-1]?.fundedAssets > 0)) ? MARKET_SHOCK_YEAR : null,
    consoleFiscal: original.automationRegime, consoleBoost: original.paradigmReturnScale,
    consoleFirst: physical.find(p => p.consoleHours > 0)?.year ?? null };
  const households = householdPairs(control, rows, s);
  return { version: TRIAL_VERSION, scope, fleetTotals: fleetTotals(installations), installations, households, settings: s, initialRealRate: config.realInterestRate * 100,
    reference, physical, paths, controls, sensitivity, european, clauseActive: closingClauseApplies(config),
    slopeBp: config.riskPremiumAt10pp * 10000, boostScale: config.paradigmReturnScale };
}

export function runTrial(input, s, progress) {
  return compareTrial(prepareTrial(input, s, progress), s);
}
