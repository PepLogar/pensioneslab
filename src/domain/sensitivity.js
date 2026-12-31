import { extraConfig, chargedFee, feeLimits } from '../shared/fund-rules.js';
// «Sensibilidad» (sensibilidad.html): which assumption decides the result. Each assumption of «El mundo»,
// «Cómo responde la economía», the debt and the yardstick moves one at a time around the value it has in the
// open scenario (a step down and up, or the other option of a switch), everything else fixed. The effect is
// measured on the debt of 2070, the year «se rompe», the paid pension against earnings in 2050 and what is missing
// for pensions in 2050. The steps are the project's choice of a plausible range (S), said with each one.
// Pure: the page runs the engine.
import { computeVerdict } from './verdict.js';
import { pensionToWage } from '../sustainability.js';
import { settingActsOn } from '../shared/setting-systems.js';
import { settingWaits } from '../shared/setting-needs.js';
export { settingActsOn };

// Keep variant construction separate. Only skip a job if its own step cannot activate it.
export function sensitivityJob(item, config) {
  const runs = variants(item, config);
  const pending = runs.length > 0 && settingWaits(item.key, config)
    && runs.every(v => settingWaits(item.key, { ...config, ...v.patch }));
  return { item, pending, runs: pending ? [] : runs };
}
import { settingEntry } from '../shared/settings-catalog.js';
import { num, scaledSetting, settingNumber } from '../shared/number-format.js';

const pct = v => `${settingNumber(scaledSetting(v))} %`;
const round = x => Number(x.toFixed(10));

// kind: 'delta' (at most ± step), 'scale' (at most ± f of the setting), 'flip' (the other value of a 0/1 switch), 'set' (two values).
// `range` is the range to explore for the setting. `floorKey` names a setting the value may
// not go below (the validator's pair rule), so every variant is a scenario the engine accepts.
export const SENSITIVITY = Object.freeze([
  { id: 'productividad', group: 'El mundo', key: 'productivityGrowth', kind: 'delta', step: 0.005, range: [-0.01, 0.01], wageRange: [-0.02, 0.015], show: pct, why: 'Hasta ±0,5 puntos al año para ambos, conservando su diferencia. Se acorta el paso al llegar al límite de la consola. Desde fuera del intervalo solo se avanza hacia él.' },
  { id: 'inmigracion', group: 'El mundo', key: 'entrantGrowth', kind: 'delta', step: 0.005, range: [-0.005, 0.01], show: pct, why: 'Hasta ±0,5 puntos al año de nuevas incorporaciones al empleo' },
  { id: 'empleo-airef', group: 'El mundo', key: 'airefShortRunEmployment', kind: 'flip', show: v => v ? 'como la AIReF' : 'del Ageing Report', why: 'el empleo y la inflación de 2027 a 2030 como prevé la AIReF (más empleo por la inmigración), o los del Ageing Report y el escenario' },
  { id: 'productividad-espana', group: 'El mundo', key: 'productivityHistoric', kind: 'flip', show: v => v ? 'como España desde 1995' : 'del Ageing Report', why: 'las referencias de productividad y salarios siguen el Ageing Report o se limitan al 0,4 % anual antes de los ajustes. El límite empieza en 2031 con el tramo de la AIReF y en 2028 sin él, también en la retrospectiva' },
  { id: 'poblacion', group: 'El mundo', key: 'europop2023', kind: 'flip', show: v => v ? 'EUROPOP2023' : 'EUROPOP2025', why: 'la población de Eurostat de 2025, o la de 2023 con la que se hizo el Ageing Report' },
  { id: 'fecundidad', group: 'El mundo', key: 'targetFertility', kind: 'set', low: 1.0, high: 1.6, show: v => v ? settingNumber(v) : 'referencia', why: '1,0 y 1,6 hijos por mujer, frente a la referencia de EUROPOP2025 (≈ 1,2–1,4)' },
  { id: 'longevidad', group: 'El mundo', key: 'longevityGain', kind: 'delta', step: 0.3, range: [0, 0.8], show: v => `${settingNumber(v)} años/año`, why: 'Hasta ±0,3 años de vida por año de calendario' },
  { id: 'inflacion', group: 'El mundo', key: 'inflationRate', kind: 'delta', step: 0.01, range: [0, 0.1], show: pct, why: 'Hasta ±1 punto de inflación' },
  { id: 'rentabilidad', group: 'El mundo', key: 'realReturn', kind: 'delta', step: 0.01, range: [0, 0.06], show: pct, why: 'Hasta ±1 punto de rentabilidad real de los fondos' },
  { id: 'tasa-tecnica', group: 'Fondos', key: 'annuityRate', kind: 'delta', step: .01, range: [0, .06], show: pct, why: 'Hasta ±1 punto en la tasa al contratar la renta, con la misma cartera' },
  { id: 'comision', group: 'Fondos', key: 'feeRate', kind: 'delta', step: .001, range: [0, .02], show: pct, why: 'Hasta ±0,1 puntos sobre la comisión efectiva, dentro de los límites de la cartera' },
  { id: 'participacion', group: 'Fondos', key: 'transitionTargetFunded', kind: 'delta', step: .05, range: [0, 1], show: pct, why: 'Hasta ±5 puntos de la cuota elegible hacia el fondo' },
  { id: 'sanidad', group: 'El mundo', key: 'ageingCareSpending', kind: 'flip', show: v => v ? 'sí' : 'no', why: 'sanidad y dependencia crecen, o no, con el envejecimiento' },
  { id: 'senda-edad', group: 'El mundo', key: 'retirementAgeExitPath', kind: 'flip', show: v => v ? 'senda del Ageing Report' : 'perfil de 2026', why: 'la edad efectiva de jubilación sigue, o no, la senda del Ageing Report (+1,37 años desde 2040, con el premio por demora)' },
  { id: 'adaptacion-gasto', group: 'Cómo responde la economía', key: 'spendingAdaptation', kind: 'set', low: 0, high: 1, show: pct, why: 'Referencia de gasto sin adaptar o con adaptación completa a la desviación de productividad.' },
  { id: 'laffer', group: 'Cómo responde la economía', key: 'lafferSelfFinancing', kind: 'delta', step: 0.15, range: [0, 0.9], show: pct, why: 'Hasta ±15 puntos de autofinanciación de las subidas al trabajo' },
  { id: 'laffer-completa', group: 'Cómo responde la economía', key: 'lafferFullResponse', kind: 'flip', show: v => v ? 'sí' : 'no', why: 'las horas perdidas bajan, o no, cotizaciones, derechos y PIB' },
  { id: 'laffer-iva', group: 'Cómo responde la economía', key: 'lafferVatResponse', kind: 'flip', show: v => v ? 'sí' : 'no', why: 'el IVA baja, o no, las horas' },
  { id: 'impuestos-sin-modelo', group: 'Cómo responde la economía', key: 'unmodeledTaxesFollowGDP', kind: 'flip', show: v => v ? 'con el PIB' : 'fijos', why: 'los impuestos sin modelo propio, fijos o con el PIB' },
  { id: 'permanencia', group: 'Cómo responde la economía', key: 'retirementDelayEmployment', kind: 'delta', step: 0.2, range: [0.4, 1], show: pct, why: 'Hasta ±20 puntos de quienes siguen trabajando al retrasar la jubilación' },
  { id: 'interes', group: 'La deuda', key: 'realInterestRate', kind: 'delta', step: 0.01, range: [-0.02, 0.06], show: pct, why: 'Hasta ±1 punto de interés real de la deuda' },
  { id: 'prima', group: 'La deuda', key: 'riskPremiumAt10pp', kind: 'scale', f: 0.5, range: [0, 0.01], show: v => `${settingNumber(scaledSetting(v, 1e4))} pb`, why: 'Hasta ±50 % de la prima por deuda, sin rebasar el tope de 100 pb.' },
  { id: 'umbral-prima', group: 'La deuda', key: 'riskDebtThreshold', kind: 'delta', step: 0.2, range: [0.6, 2], show: pct, why: 'Hasta ±20 puntos de PIB en la deuda desde la que sube el interés' },
  { id: 'prima-crisis', group: 'La deuda', key: 'stressPremium', kind: 'flip', show: v => v ? 'sí' : 'no', why: 'prima de riesgo por crisis, o no' },
  { id: 'plazo', group: 'La deuda', key: 'newDebtTermYears', kind: 'set', low: 7, high: 12, show: v => `${v.toLocaleString('es-ES')} años`, why: 'deuda nueva a 7 y a 12 años de media' },
]);

// The console can set wages separately. Bound the common step, never a level:
// an imported setting outside the console's range can move back by at most one step.
function productivityVariants(item, config) {
  const p = config.productivityGrowth, w = config.realWageGrowth;
  const [lo, hi] = item.range, [wlo, whi] = item.wageRange;
  const down = Math.max(0, Math.min(item.step, p - lo, w - wlo));
  const up = Math.max(0, Math.min(item.step, hi - p, whi - w));
  return [-down, up].filter(step => round(step) !== 0).map(step => {
    const value = round(p + step);
    return { value, patch: { productivityGrowth: value, realWageGrowth: round(w + step) } };
  });
}

export function sensitivityValue(item, settings) {
  if (item.key === 'extraFee' && settings.extraPortfolio)
    return sensitivityValue({ ...item, key:'feeRate' }, extraConfig(settings) ?? settings);
  if (item.key === 'feeRate' && settings.capitalizationStyle) {
    const applied = chargedFee(settings);
    if (applied !== settings.feeRate) return pct(applied) + ' aplicada (' + pct(settings.feeRate) + ' elegida)';
  }
  return item.wageRange
    ? `Productividad ${pct(settings.productivityGrowth)}, salario ${pct(settings.realWageGrowth)}`
    : item.show(settings[item.key]);
}

export function sensitivityStep(item, config, variant) {
  if (item.kind === 'set' || item.kind === 'flip') return item.show(variant.value);
  const [scale, unit] = item.key === 'longevityGain' ? [1, 'años/año']
    : item.key === 'riskPremiumAt10pp' ? [1e4, 'pb'] : [100, 'p. p.'];
  const delta = (variant.value - (variant.appliedBase ?? config[item.key])) * scale;
  const amount = settingNumber(round(Math.abs(delta)) || Math.abs(delta));
  return `${delta > 0 ? '+' : '−'}${amount} ${unit}`;
}

// Match the six-decimal resolution of the effects. Compare a scenario only
// with its own variants, so unrelated assumptions don't force extra decimals.
export function sensitivityDigits(groups, minimum) {
  let digits = minimum;
  for (const levels of groups) {
    const values = [0, ...levels.filter(Number.isFinite)];
    for (let i = 1; i < values.length; i++) for (let j = 0; j < i; j++) {
      if (!Number((values[i] - values[j]).toFixed(6))) continue;
      while (digits < 6 && num(values[i], digits) === num(values[j], digits)) digits++;
    }
  }
  return digits;
}

/** One entry per feasible step away from the scenario. */
export function variants(item, config) {
  if (!settingActsOn(item.key, config)) return [];
  const separate = extraConfig(config);
  if (item.key === 'extraFee' || item.key === 'extraReturn') {
    if (!separate || (item.key === 'extraReturn' && config.extraPortfolio === 4)) return [];
    if (item.key === 'extraFee') return variants({ ...item, key:'feeRate' }, separate)
      .map(v=>({ ...v, patch:{ extraFee:v.value } }));
  }
  if (separate && ['payg','ndc'].includes(config.system) && ['feeRate','realReturn'].includes(item.key)) return [];
  if (item.wageRange) return productivityVariants(item, config);
  const now = config[item.key];
  if (item.key === 'feeRate') {
    const [min, max] = feeLimits(config.capitalizationStyle);
    const effective = chargedFee(config);
    return [Math.max(min, effective - item.step), Math.min(max, effective + item.step)]
      .map(round).filter(v => v !== effective).map(value => ({ value, appliedBase: effective, patch: { feeRate: value } }));
  }
  const [lo, hi] = item.range ?? [-Infinity, Infinity];
  const floor = item.floorKey && Number.isFinite(config[item.floorKey]) ? Math.max(lo, config[item.floorKey]) : lo;
  let values;
  if (item.kind === 'flip') values = [now ? 0 : 1];
  else if (item.kind === 'set') values = [item.low, item.high];
  else {
    // Limit each direction separately. A value beyond the study range moves
    // towards it by one step at most, even if it cannot reach it in one step.
    const step = item.kind === 'scale' ? Math.abs(now) * item.f : item.step;
    values = [];
    if (now > floor) values.push(Math.max(floor, now - step));
    if (now < hi) values.push(Math.min(hi, now + step));
  }
  values = [...new Set(values.map(round))].filter(v => v !== now);
  return values.map(value => ({ value, patch: { [item.key]: value } }));
}

/** What a run says, for the comparison. */
export function measures(result) {
  const at = y => result.years.find(p => p.year === y);
  const verdict = computeVerdict(result);
  const p2050 = at(2050), p2070 = at(2070);
  const rate = pensionToWage(p2050);
  return {
    debt2070: p2070?.debtGDP ?? null,
    breakYear: verdict?.firstProblemYear ?? null,
    pension2050: rate === null ? null : rate * 100,
    annuity2070: p2070?.newRetirementAwards > 0 ? p2070.newAwardAnnuityAnnual : null,
    reserves2070: Number.isFinite(p2070?.retiredFundedAssets) ? p2070.retiredFundedAssets / 1e6 : null,
    gap2050: p2050?.pensionGapGDP ?? null
  };
}

/**
 * The rows of the table and the tornado: per assumption, its base value, its variants with their measures
 * and their change from the base, ordered by the largest change in the debt of 2070.
 */
export function rankEffects(base, rows) {
  return rows.map(row => {
    const difference = (m, k) => Number.isFinite(m[k]) && Number.isFinite(base[k]) ? m[k] - base[k] : null;
    const effects = row.runs.map(r => {
      // No observed break by 2070 is a censored date. A single observed
      // year gives only a bound, never an exact difference of years.
      const from = base.breakYear, to = r.m.breakYear;
      const breakBound = (from == null) === (to == null) ? null
        : to == null ? 2071 - from : to - 2071;
      return { ...r, breakBound, delta: {
        debt2070: difference(r.m, 'debt2070'), gap2050: difference(r.m, 'gap2050'),
        annuity2070: difference(r.m, 'annuity2070'), reserves2070: difference(r.m, 'reserves2070'),
        pension2050: difference(r.m, 'pension2050'), breakYear: difference(r.m, 'breakYear') } };
    });
    const reach = Math.max(0, ...effects.map(e => Math.abs(e.delta.debt2070) || 0));
    const breakReach = Math.max(0, ...effects.map(e => Math.abs(e.delta.breakYear ?? e.breakBound ?? 0)));
    // Two censored observations have the same outcome within the horizon.
    const idle = effects.length > 0 && effects.every(e => e.m.breakYear === base.breakYear &&
      ['debt2070', 'gap2050', 'pension2050', 'annuity2070', 'reserves2070'].every(k =>
        (base[k] == null && e.m[k] == null) || (Number.isFinite(e.delta[k]) && Number(e.delta[k].toFixed(6)) === 0)));
    return { ...row, effects, reach, breakReach, idle };
  }).sort((a, b) => b.reach - a.reach || b.breakReach - a.breakReach);
}

export const settingLabel = key => settingEntry(key)?.name ?? key;
