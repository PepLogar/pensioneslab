import { extraConfig, isCaptive } from '../shared/fund-rules.js';
// Riesgo de mercado de los fondos (Monte Carlo). Each path adds a random
// deviation to the funds' real return every year from 2027; the engine runs the
// whole scenario with it (run-only option, not saved). Deviations are
// independent and normal by default. Fat tails and AR(1) memory are optional.
// Shocks are capped at ±50 percentage points, without a link to growth or interest rates. The result is the spread of outcomes under
// that hypothesis, not a forecast of real-world probabilities.
// Comes from src/domain/market-risk.js of pensiones_lab_2 1.64.0, without its stored file: Pensiones Lab 3
// always computes (riesgo.html).
import { MIN_MARKET_FACTOR, MARKET_SHOCK_YEAR } from '../shared/market-shock.js';
import { computeVerdict } from './verdict.js';
import { num, numAtThreshold, share, NBSP } from '../shared/number-format.js';
import { comparisonConfigs, isMixedGradualActive } from '../shared/scenario-labels.js';

export const MARKET_RISK_SYSTEMS = Object.freeze(['progressive', 'funded', 'mixed']);
export const MARKET_RISK_DEFAULTS = Object.freeze({ sigma: 0.10, paths: 200, seed: 2026, fromYear: 2027, toYear: 2070, tails: 'normal', memory: 0 });
/** Fat tails: Student's t with these degrees of freedom, rescaled to the same volatility. */
export const STUDENT_DF = 5;
export const MEMORY_OPTIONS = Object.freeze([-0.3, 0, 0.3]);
const PERCENTILES = [5, 25, 50, 75, 95];

/** Small, fast, reproducible PRNG (mulberry32). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `count` paths of yearly deviations `{ [year]: deviation }`, reproducible from the seed. */
export function returnPaths({ sigma = MARKET_RISK_DEFAULTS.sigma, paths = MARKET_RISK_DEFAULTS.paths, seed = MARKET_RISK_DEFAULTS.seed,
  fromYear = MARKET_RISK_DEFAULTS.fromYear, toYear = MARKET_RISK_DEFAULTS.toYear, tails = 'normal', memory = 0 } = {}) {
  if (!(sigma >= 0 && sigma <= 0.3)) throw new RangeError('La volatilidad debe estar entre 0 y 30 %');
  if (tails !== 'normal' && tails !== 'fat') throw new RangeError('Colas no válidas');
  if (!(memory > -1 && memory < 1)) throw new RangeError('La memoria debe estar entre −1 y 1');
  const random = mulberry32(seed);
  const normal = () => {
    // Box–Muller; 1 − u avoids log(0).
    const u = 1 - random(), v = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  // Unit-variance shocks. With fat tails, a Student's t (df degrees of freedom)
  // rescaled by sqrt((df − 2) / df) keeps the same volatility with more extremes.
  const shock = tails === 'fat'
    ? () => {
      let chi = 0;
      for (let k = 0; k < STUDENT_DF; k++) chi += normal() ** 2;
      return normal() / Math.sqrt(chi / STUDENT_DF) * Math.sqrt((STUDENT_DF - 2) / STUDENT_DF);
    }
    : normal;
  // Memory: AR(1) on the deviations, d(t) = memory·d(t−1) + sqrt(1 − memory²)·shock,
  // so the long-run volatility before clipping is sigma. Negative memory favours reversals.
  // With the defaults (normal, no memory) the draws are exactly the previous ones.
  const persistence = Math.sqrt(1 - memory ** 2);
  return Array.from({ length: paths }, () => {
    const path = {};
    let previous = 0;
    for (let year = fromYear; year <= toYear; year++) {
      const unit = memory ? memory * previous + persistence * shock() : shock();
      previous = unit;
      path[year] = Math.max(-0.5, Math.min(0.5, Number((sigma * unit).toFixed(5))));
    }
    return path;
  });
}

/** Population moments of the generated deviations after the cap. Pool adjacent
 * years within paths for the lag-one Pearson correlation. At the start of each
 * path there is no previous observation. Never pair two different simulations. */
export function marketShockStats(paths, requestedSigma) {
  let count = 0, atLimit = 0, mean = 0, sumSquares = 0;
  let pairs = 0, meanX = 0, meanY = 0, xx = 0, yy = 0, xy = 0;
  for (const path of paths) {
    for (const [year, value] of Object.entries(path)) {
      // Online centred moments keep an exactly constant series at variance zero.
      const delta = value - mean;
      mean += delta / ++count;
      sumSquares += delta * (value - mean);
      if (Math.abs(value) === 0.5) atLimit++;
      const previous = path[Number(year) - 1];
      if (!Number.isFinite(previous)) continue;
      const dx = previous - meanX, dy = value - meanY;
      pairs++;
      meanX += dx / pairs;
      meanY += dy / pairs;
      xx += dx * (previous - meanX);
      yy += dy * (value - meanY);
      xy += dx * (value - meanY);
    }
  }
  if (!count) return null;
  return { requestedSigma, count, mean, observedSigma: Math.sqrt(sumSquares / count),
    atLimit, limitShare: atLimit / count, pairs,
    correlation: xx > 0 && yy > 0 ? Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy))) : null };
}

/** What each path keeps: verdict and the yearly paths needed for the fan charts. */
export function summarizeMarketRun(result) {
  const verdict = computeVerdict(result);
  const at = year => result.years.find(point => point.year === year);
  // Percentile interpolation comes before display rounding for funds and debt, too.
  const raw = value => Number.isFinite(value) ? value : null;
  const p70 = at(2070);
  // New awards record entitlements. Only the public part of the payment
  // is reduced by the effective calendar policy. Keep cents until aggregation.
  const pension = p70?.newAwardPublicAnnual, annuity = p70?.newAwardAnnuityAnnual;
  const cut = p70?.paymentAdjustment?.policy?.publicPensionCut ?? 0;
  const hasAwards = p70?.newRetirementAwards > 0 && Number.isFinite(pension) && Number.isFinite(annuity);
  return {
    tone: verdict.tone, failure: verdict.failure, firstProblemYear: verdict.firstProblemYear,
    fund2070: raw(p70?.fundedAssetsGDP ?? 0), debt2070: raw(p70?.debtGDP),
    firstPension2070: hasAwards ? (pension + annuity) / 12 : null,
    firstPensionPaid2070: hasAwards ? (pension * (1 - cut) + annuity) / 12 : null,
    firstYear: result.years[0].year,
    limitedYears: result.years.filter(point => point.marketLossLimited).length,
    fundPath: result.years.map(p => raw(p.fundedAssetsGDP ?? 0)),
    debtPath: result.years.map(p => raw(p.debtGDP))
  };
}

// Preserve the interpolated result through aggregation, plotting and export.
// Only the visible table chooses a number of decimal places.
export function percentile(values, q) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q / 100, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** Probability of crisis, crisis-year histogram, percentiles and fan-chart bands. */
export function aggregateMarketRuns(runs, base, { paths, sigma } = {}) {
  const n = runs.length;
  const crisis = runs.filter(r => r.firstProblemYear);
  // One first cause per trajectory, using the verdict's existing tie rule.
  const pensionFailures = crisis.filter(r => r.failure === 'pension').length;
  const debtFailures = crisis.filter(r => r.failure === 'debt').length;
  const bins = {};
  for (const r of crisis) { const bin = Math.floor(r.firstProblemYear / 5) * 5; bins[bin] = (bins[bin] ?? 0) + 1; }
  const pct = key => Object.fromEntries(PERCENTILES.map(q => [q, percentile(runs.map(r => r[key]), q)]));
  const fan = key => runs[0][key].map((_, i) => ({
    year: runs[0].firstYear + i,
    ...Object.fromEntries(PERCENTILES.map(q => [q, percentile(runs.map(r => r[key][i]), q)]))
  }));
  return {
    ...(paths === undefined ? {} : { sample: paths ? marketShockStats(paths, sigma) : null }),
    paths: n, crisisCount: crisis.length, pensionFailures, debtFailures,
    limitedPaths: runs.filter(r => r.limitedYears > 0).length,
    limitedYears: runs.reduce((n, r) => n + (r.limitedYears ?? 0), 0),
    crisisProbability: n ? crisis.length / n : 0,
    pensionFailureShare: n ? pensionFailures / n : 0,
    debtFailureShare: n ? debtFailures / n : 0,
    pensionShareOfCrises: crisis.length ? pensionFailures / crisis.length : null,
    debtShareOfCrises: crisis.length ? debtFailures / crisis.length : null,
    crisisYearBins: bins,
    medianCrisisYear: crisis.length ? percentile(crisis.map(r => r.firstProblemYear), 50) : null,
    firstCrisisYear: crisis.length ? Math.min(...crisis.map(r => r.firstProblemYear)) : null,
    lastCrisisYear: crisis.length ? Math.max(...crisis.map(r => r.firstProblemYear)) : null,
    fund2070: pct('fund2070'), debt2070: pct('debt2070'),
    firstPension2070: pct('firstPension2070'), firstPensionPaid2070: pct('firstPensionPaid2070'),
    fundFan: fan('fundPath'), debtFan: fan('debtPath'),
    base
  };
}

// A single draw at the cap in 44,000 observations still has a nonzero share.
const samplePercent = (ratio, digits = 2) => numAtThreshold(ratio * 100, digits, 0) + NBSP + '%';

// null means the deterministic system has no fund. Summaries built without
// generator data (e.g. isolated percentile calculations) have no sample field.
// A positive reserve may be entirely in cash. Actual holdings, including the
// second half of the year, determine whether a captive fund can take a shock.
export function marketExposure(result, config) {
  const captive = config.capitalizationStyle === 'sovereign-captive';
  const years = result.years.filter(row => row.year >= MARKET_RISK_DEFAULTS.fromYear);
  const extra = extraConfig(config);
  const invested = row => extra
    ? row.captiveHoldingsNominal > 0 || row.captiveSecondHalfHoldingsNominal > 0 ||
      (!captive && (row.fundedAssets > row.extraFundedAssets || row.fundedContributions > 0)) ||
      (!isCaptive(extra) && (row.extraFundedAssets > 0 || row.fundedExtraContributions > 0))
    : captive
    ? row.captiveHoldingsNominal > 0 || row.captiveSecondHalfHoldingsNominal > 0
    : row.fundedAssetsStart > 0 || row.fundedContributions > 0 || row.fundedExtraContributions > 0;
  return { exposed: years.some(invested), fixed: years.some(row => row.year === MARKET_SHOCK_YEAR && invested(row)),
    hasFund: years.some(row => row.fundedAssetsStart > 0 || row.fundedAssets > 0 || row.fundedContributions > 0 || row.fundedExtraContributions > 0) };
}

function shockLines(sample, exposure) {
  if (sample === null) return [exposure?.hasFund
    ? 'Sin exposición al mercado. El fondo solo mantiene efectivo. Todas las trayectorias coinciden con la de referencia.'
    : 'Sin exposición al mercado. Este sistema no tiene fondo y todas las trayectorias coinciden con la de referencia.'];
  if (!sample) return [];
  const { count, mean, observedSigma, requestedSigma, atLimit, limitShare, correlation } = sample;
  const lag = correlation == null ? 'no calculable' : num(correlation, 3);
  return [
    `Desviaciones anuales · volatilidad solicitada ${samplePercent(requestedSigma, 4)} · volatilidad observada ${samplePercent(observedSigma)} · media ${num(mean * 100, 3)} p. p.`,
    `En el límite de ±50 p. p. · ${num(atLimit)} de ${num(count)} desviaciones (${samplePercent(limitShare)}) · correlación entre años consecutivos ${lag}`
  ];
}

/** The same denominators in the page, the chart captions and the CSV comments. */
export function marketRiskBreakdown(agg) {
  const { paths, crisisCount, pensionFailures, debtFailures } = agg;
  const ofAll = (count, ratio) => `${count} de ${paths} trayectorias (${share(ratio)})`;
  const total = `Rupturas hasta 2070 · ${ofAll(crisisCount, agg.crisisProbability)}`;
  const diagnostics = shockLines(agg.sample, agg.exposure);
  if (agg.sample) {
    const floor = num(100 * (1 - MIN_MARKET_FACTOR));
    diagnostics.push(agg.limitedPaths
      ? `Aviso · Pérdida combinada limitada al ${floor} % en ${agg.limitedPaths} de ${paths} trayectorias (${agg.limitedYears} ${agg.limitedYears === 1 ? 'año afectado' : 'años afectados'} en total).`
      : `Ninguna trayectoria necesitó el límite de pérdida combinada del ${floor} %.`);
  }
  if (!crisisCount) return [total, 'Sin rupturas, el porcentaje por causa entre las rupturas no se puede calcular.', ...diagnostics];
  const cause = (label, count, all, within) =>
    `${label} · ${ofAll(count, all)} · ${count} de ${crisisCount} ${crisisCount === 1 ? 'ruptura' : 'rupturas'} (${share(within)})`;
  return [total,
    cause('Por pensión', pensionFailures, agg.pensionFailureShare, agg.pensionShareOfCrises),
    cause('Por deuda', debtFailures, agg.debtFailureShare, agg.debtShareOfCrises), ...diagnostics];
}

/**
 * The market-risk result as rows (8/11/2026): the yearly fans of fund and debt and the 2070
 * percentiles, one row per model, variable and year. The summary goes as «#» lines.
 */
export function marketRiskToCSV({ system, params, agg }) {
  const pct = value => (Number.isFinite(value) ? value : '');
  const lines = [
    `# Trayectorias · ${agg.paths} · volatilidad solicitada ${samplePercent(params.sigma, 4)} · colas ${params.tails} · memoria ${params.memory} · semilla ${params.seed}`,
    '# En euros de 2026 al mes, primera_pension_2070 es la reconocida y primera_pension_cobrada_2070 aplica el recorte vigente solo a la parte pública.',
    ...marketRiskBreakdown(agg).map(line => '# ' + line),
    ...(agg.medianCrisisYear == null ? [] : ['# Año mediano de ruptura · ' + agg.medianCrisisYear]),
    ['modelo', 'variable', 'anio', ...PERCENTILES.map(q => `p${q}`)].join(';')
  ];
  for (const [name, fan] of [['fondo_pct_pib', agg.fundFan], ['deuda_pct_pib', agg.debtFan]]) {
    for (const point of fan ?? []) lines.push([system, name, point.year, ...PERCENTILES.map(q => pct(point[q]))].join(';'));
  }
  for (const [name, key] of [['fondo_2070_pct_pib', 'fund2070'], ['deuda_2070_pct_pib', 'debt2070'],
    ['primera_pension_2070', 'firstPension2070'], ['primera_pension_cobrada_2070', 'firstPensionPaid2070']]) {
    lines.push([system, name, 2070, ...PERCENTILES.map(q => pct(agg[key]?.[q]))].join(';'));
  }
  return lines.join('\n');
}

/** The comparison entries (same configs as Comparar) for the market-risk models. */
export function marketRiskSystems(config) {
  return comparisonConfigs(config, { includeRetro1985: false }).filter(entry => MARKET_RISK_SYSTEMS.includes(entry.key));
}

/**
 * The models the page offers (1.52): the stored three, plus Mixto con ahorro propio while it is the
 * scenario's own system. It is always computed live: the stored file and its fingerprints
 * (marketRiskSystems, marketRiskFingerprints) keep the three.
 */
export function marketRiskChoices(config, preferences = null) {
  const active = isMixedGradualActive(config) || Boolean(preferences?.mixedGradual);
  const keys = active ? [...MARKET_RISK_SYSTEMS, 'mixedGradual'] : [...MARKET_RISK_SYSTEMS];
  const entries = comparisonConfigs(config, { includeRetro1985: false, includeMixedGradual: active, preferences });
  return keys.map(key => entries.find(entry => entry.key === key));
}
