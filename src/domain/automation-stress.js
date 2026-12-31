import { MARKET_SHOCK_YEAR } from '../shared/market-shock.js';
import { OBSOLESCENCE_YEAR } from './automation-work.js';
import { prepareTrial } from './automation-lab.js';
import { financePath, surplus } from './automation-finance.js';

// Fixed probes declared before calculating. Same terms, taxes and exogenous
// shocks on each side. No probability, ranking or tuning to a target.
export function probes(config, s) {
  const tests = [
    ['Obsolescencia', {}, { obsolete: 50, lossYear: OBSOLESCENCE_YEAR }],
    ['Recolocación', {}, { redeploy: 25, wait: 2 }],
    ['Precios', {}, { prices: 'cost', inflation: -2, demand: 0 }],
    ['Mercado', { marketShock: -.3 }, {}],
    ['Prima', {}, { riskSlope: 150 }],
    ['Longevidad', { longevityGain: .3 }, {}],
    ['Salud y cuidados', { healthyLifeShare: .25, ageingCareSpending: 1 }, {}]
  ];
  const merged = i => Object.assign({}, ...tests.map(a => a[i]));
  return [['Elegido', {}, {}], ...tests, ['Conjunto', merged(1), merged(2)]].map(([label, change, patch]) => {
    const unavailable = change => change.riskSlope && config.riskModel !== 'european-linear' ?
      'La pendiente requiere la regla europea.' : change.obsolete && s.equipment !== 'stock' ?
      'La obsolescencia requiere equipos instalados.' : null;
    return { label, change, patch, reason: unavailable(patch) };
  });
}

export function exposure(run, change, patch) {
  const market = Object.hasOwn(change, 'marketShock');
  const equipment = Object.hasOwn(patch, 'obsolete');
  const risk = {};
  if (market) {
    const before = rows => rows.find(r => r.year === MARKET_SHOCK_YEAR - 1)?.fundedAssets ?? 0;
    const at = rows => rows.find(r => r.year === MARKET_SHOCK_YEAR);
    const portfolio = rows => ({ opening: before(rows), annualReturn: at(rows)?.fundedInvestmentReturn ?? null,
      exposed: before(rows) > 0 || (at(rows)?.fundedAssets ?? 0) > 0 });
    risk.market = { year: MARKET_SHOCK_YEAR, control: portfolio(run.control), result: portfolio(run.rows) };
  }
  if (equipment) {
    const sectors = run.work.get(patch.lossYear)?.sectors;
    const lost = key => sectors?.[key].equipment?.obsolete ?? 0;
    risk.equipment = { year: patch.lossYear, business: lost('business'), state: lost('state'),
      exposed: lost('business') + lost('state') > 0 };
  }
  return risk;
}

function summary(run, s) {
  const paired = (rows, base) => {
    const p = rows.map((r,i) => surplus(r,run.control[i],s));
    const a = financePath(rows,p,run.config,s,base,s.issuance === 'indexed',s.conversion,s.legacy);
    const r = rows.at(-1), y = a.years.at(-1);
    return { pension: p.at(-1).pension, debt: y.debt, fund: r.fundedAssets,
      care: r.careAgeingSpending, delay: r.retirementAgeLinkOffset, stress: a.stress,
      pending: a.pending, outside: a.firstOutside, capped: a.firstCapped };
  };
  return { control: paired(run.control,'none'), result: paired(run.rows,'net') };
}

export function pairedStress(config, settings, prepared, progress = () => {}) {
  return probes(config, settings).map(({ label, change, patch, reason }, i) => {
    if (reason) return { label, reason, change, patch };
    const identical = i > 0 && Object.entries(change).every(([k,v]) => config[k] === v) &&
      Object.entries(patch).every(([k,v]) => settings[k] === v);
    progress('Contraste ' + (i + 1) + '/9 · ' + label);
    const c = { ...config, ...change }, s = { ...settings, ...patch };
    try {
      const run = (i === 0 || identical || label === 'Prima') && prepared ? prepared : prepareTrial(c,s);
      return { label, change, patch, identical, exposure: exposure(run, change, patch), ...summary(run,s) };
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      return { label, change, patch, reason: e.message };
    }
  });
}
