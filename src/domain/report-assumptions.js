import { chargedFee, extraConfig, portfolioChoices } from '../shared/fund-rules.js';
import { seniorModeOf, pooledExtra, bandDescription } from '../shared/fund-rules.js';
// The report describes this run. The teaching cards in system-assumptions.js
// deliberately describe the original presets and are not an account of a run.
import { weightsFor } from '../config-core.js';
import { cohortCapitalizationReturns, cohortTransitionWeights, relayStageYears, transitionRampEndYear, CAPITALIZATION_STYLE_META } from '../progressive-transition.js';
import { BASE_YEAR } from '../shared/default-config.js';
import { isCommonFund, isFundedTransition, isRetro1985Active, scenarioSystemName, transitionGoal } from '../shared/scenario-labels.js';
import { pastRightsActive } from '../shared/ndc-past-rights.js';
import { RETIREMENT_AGE_START, delayText } from '../shared/retirement-age-steps.js';
import { HISTORIC_GROWTH, historicFrom } from '../shared/productivity-history.js';
import { MARKET_SHOCK_YEAR } from '../shared/market-shock.js';
import { num, numAtThreshold, share, euros, scaledSetting, settingNumber, NBSP } from '../shared/number-format.js';

// Keep exact input percentages separate from rounded results and ratios.
const inputPct = rate => settingNumber(scaledSetting(rate)) + NBSP + '%';
const pct = rate => share(rate, 2);
const annual = half => pct((1 + half) ** 2 - 1);

export function worldAssumptions(config, row) {
  const retro = isRetro1985Active(config);
  const short = !retro && config.airefShortRunEmployment;
  const from = short ? 2031 : 2027;
  const age = config.retirementAge - RETIREMENT_AGE_START;
  const timing = retro ? 'En la retrospectiva se conservan los perfiles de edad de la apertura.'
    : config.retirementAgeExitPath ? 'Se sigue la senda de salida del Ageing Report.' : 'Se conserva el perfil de salida de 2026.';
  const shift = age ? ` El ajuste general es de ${delayText(age)}${age > 0 ? ' de retraso' : ''}.` : '';
  const steps = !retro && config.retirementAgeStepYears && age > 1
    ? ` El retraso sube en tramos de un año ${config.retirementAgeStepYears === 1 ? 'anuales' : `cada ${config.retirementAgeStepYears} años`}.` : '';
  const life = !retro && config.retirementAgeLink
    ? ` Se incorpora además el ${pct(config.retirementAgeLink)} de la ganancia de esperanza de vida${config.retirementAgeLinkHealthy ? ' con salud' : ''}.` : '';
  const population = retro ? 'La población se reconstruye desde la apertura histórica' : `Población de ${config.europop2023 ? 'EUROPOP2023' : 'EUROPOP2025'}`;
  const history = config.productivityHistoric
    ? ` Desde ${historicFrom(retro ? { airefShortRunEmployment: 0 } : config)}, el tope de ${pct(HISTORIC_GROWTH)} anual afecta a la referencia de salarios y productividad, antes de los ajustes.` : '';
  const wage = row?.averageEarningsAnnual ?? row?.wage;
  const shown = Number.isFinite(wage) ? ` En ${row.year}, el salario bruto efectivo por persona es de ${euros(wage)} al año en euros de 2026.` : '';
  return [
    { title: 'La edad', text: `${timing}${shift}${steps}${life}` },
    { title: 'El mundo', text: `${population}. ${short ? 'El empleo y los precios siguen a la AIReF de 2027 a 2030. ' : ''}Inflación anual del ${inputPct(config.inflationRate)} desde ${from}.` },
    { title: 'Gasto y productividad', text: `La base de gasto recoge el ${inputPct(config.spendingAdaptation ?? 1)} de la desviación de productividad frente a la senda sin tope ni ajuste adicional. Se conserva la evolución de la población. Las jubilaciones reconocidas y los intereses siguen sus propias reglas.` },
    { title: 'Salarios y productividad', text: `La referencia parte del Ageing Report y ajusta el salario de 2027 según AMECO.${history} Desde ${from} se aplica cada año una variación adicional del ${inputPct(config.realWageGrowth)} al salario real y del ${inputPct(config.productivityGrowth)} a la productividad.${shown}` }
  ];
}

// The rate limits in cohortCapitalizationReturns and captiveSettlement affect
// the displayed fee. For yields, use the engine's rates, including the actual
// year's technology effect and market adjustment, not the annuity quote.
export function marketAssumption(config, row) {
  const addition = extraConfig(config);
  if (addition) {
    const onlyExtra = ['payg','ndc'].includes(config.system);
    const ordinary = onlyExtra ? '' : 'Fondo ordinario. ' + marketAssumption({ ...config, extraPortfolio:0 },
      row && { ...row, fundedInvestmentReturn:row.fundedInvestmentReturn - row.extraInvestmentReturn }) + ' ';
    return ordinary + 'Ahorro adicional · ' + portfolioChoices[config.extraPortfolio] + '. ' +
      marketAssumption(addition, row && { ...row, fundedInvestmentReturn:row.extraInvestmentReturn });
  }
  const style = config.capitalizationStyle;
  const fee = config.feeRate;
  const captive = style === 'sovereign-captive';
  const charged = chargedFee(config);
  const commission = `comisión del ${inputPct(charged)} anual${charged !== fee ? ` (elegiste ${inputPct(fee)})` : ''}`;
  const quoteRule = config.independentAnnuity
    ? ` La tasa técnica real independiente es del ${inputPct(config.annuityRate)}.`
    : ' La tasa técnica de alta se vincula a la cartera.';
  const annuity = quoteRule + ' Cada semestre la renta se ajusta por lo que rinde la reserva frente al tipo fijado al jubilarse.';
  const shock = config.marketShock ? ` En ${MARKET_SHOCK_YEAR} se aplica una caída de ${settingNumber(scaledSetting(-config.marketShock))} puntos según la exposición de la cartera.` : '';
  if (captive) {
    // The coupon is settled twice, on changing reserves. A quoted rate derived
    // from the configured realReturn would not be a return on those holdings.
    const balances = Number.isFinite(row?.captiveBondShare) && Number.isFinite(row?.captiveSecondHalfBondShare)
      ? ` En ${row.year} los bonos representan el ${pct(row.captiveBondShare)} al inicio y el ${pct(row.captiveSecondHalfBondShare)} a mitad de año. El rendimiento neto conjunto es de ${num(row.fundedInvestmentReturn / 1e6, 2)} millones de euros de 2026.` : '';
    return `La cartera cautiva liquida cupones semestrales sobre los bonos del Estado y conserva el exceso en efectivo sin interés nominal. Tanto en activo como en la jubilación cuentan la inflación y una ${commission}. El tipo pagado por el Estado puede reducirse por represión financiera.${balances}${shock}${annuity}`;
  }
  const intro = `La rentabilidad real bruta de partida es del ${inputPct(config.realReturn)} y se aplica una ${commission}.`;
  if (!row || (row.year === BASE_YEAR && !isRetro1985Active(config))) return intro + shock + annuity;
  const quote = age => cohortCapitalizationReturns({ config, age, year: row.year, marketShockYear: MARKET_SHOCK_YEAR,
    annualAutomationBoost: config.customSaving ? 0 : row.futureScenario?.aiCapitalReturnBoost ?? 0 });
  const rates = quote(40);
  const byAge = style === 'lifecycle-ap7' ? ` a los 40 años y ${annual(quote(60).activeHalfReturn)} a los 60` : '';
  return `${intro} En ${row.year}, la rentabilidad real neta supuesta es del ${annual(rates.activeHalfReturn)} en activo${byAge} y del ${annual(rates.retiredHalfReturn)} en la jubilación.${shock}${annuity}`;
}

function entryRule(config, opening, transition) {
  const since = opening + 1;
  if (!transition) return `Desde ${since} se aplica directamente a las nuevas cotizaciones.`;
  const { transitionMode: mode, transitionCutoffAge: cut } = config;
  const end = transitionRampEndYear(config, opening);
  const duration = end === null ? '' : `${end - opening} ${end - opening === 1 ? 'año' : 'años'}`;
  const { stage1, stage2 } = relayStageYears(config);
  if (mode === 'salary-bands') return 'Desde ' + since + '. ' + bandDescription(config);
  const rhythm = {
    'pension-runoff': `El ritmo depende de cuántos pensionistas de ${opening} siguen vivos.`,
    'linear-ramp': `La entrada al fondo dura ${duration} y sigue la misma pauta a todas las edades. Parte de al menos el 12 % del objetivo.`,
    'two-stage-relay': stage1 ? `El relevo dura ${duration} en dos tramos de ${stage1} y ${stage2} años.` : 'El relevo dura un año.',
    'cohort-ramp': `La entrada por generaciones avanza durante ${duration}.`,
    'new-entrants': `Solo pasan al fondo quienes se incorporan a partir de ${since}, incluida la inmigración sin derechos nacionales previos. No hay rampa ni corte por edad.`,
    'entrants-only': 'La entrada depende de la edad desde el primer año e incluye a quienes ya cotizan. No hay rampa temporal.',
    'salary-cap-shield': `La rampa acelerada dura ${duration} y depende de la edad, sin umbral salarial.`,
    'baby-boom-shield': `La rampa dura ${duration} con un tramo inicial de 16 años.`
  }[mode];
  const older = seniorModeOf(config) === 3 ? 'desde el corte se aplica el ' + inputPct(config.seniorShare) + ' del ritmo pleno'
    : seniorModeOf(config) === 1
    ? 'a partir del corte no se desvía cuota al fondo' : 'a partir del corte se mantiene una parte reducida';
  const age = ['linear-ramp', 'new-entrants'].includes(mode) ? '' : ` El corte se sitúa en ${cut} años en ${opening}. Hasta los ${Math.max(22, cut - 8)} se aplica el ritmo completo. Después se reduce y ${older}.`;
  const calendar = end === null ? '' : ` La rampa termina en ${end}.`;
  return `La transición comienza en ${since}. ${rhythm}${calendar}${age}`;
}

// A tiny positive allocation and its complement must both stay visible.
function weight(rate) {
  return Number.isFinite(rate) ? numAtThreshold(scaledSetting(rate), 2, [0, 100]) + NBSP + '%' : '—';
}

function allocation(row) {
  if (!row) return '';
  if (!row.retirementContributions) return ` En ${row.year} no hay cuotas ordinarias de jubilación que repartir.`;
  const shares = [row.effectiveFundedWeight, row.effectiveNdcWeight, row.effectivePaygWeight];
  // Aggregating cohort amounts can leave a rounding tail on the only active pillar.
  const single = shares.filter(x => x === 0).length === 2;
  const [funded, ndc, payg] = shares.map(value => weight(single && Math.abs(1 - value) < 1e-12 ? 1 : value));
  return ` En ${row.year} se destina el ${funded} al fondo, el ${ndc} a nocionales y el ${payg} a reparto.`;
}

export function systemDescription(config, row, hasFund) {
  const retro = isRetro1985Active(config);
  const opening = retro ? 1984 : BASE_YEAR;
  const weights = weightsFor(config);
  const transition = config.transitionMode !== 'none' && ['mixed', 'funded'].includes(config.system);
  const target = transition ? transitionGoal(config) : weights.funded;
  // The cutoff cohort retains the largest public share. A younger cohort
  // can be fully funded and cannot then tell us the split inside that share.
  // Read the rule before the optional NDC phase-in, including the relay floor.
  const part = transition ? cohortTransitionWeights({ birthYear: opening - config.transitionCutoffAge },
    opening + 1, config, weights, opening) : weights;
  const publicPart = part.ndc + part.payg;
  const ndc = publicPart > 0 ? part.ndc / publicPart : 0;
  const cohortRule = config.transitionMode !== 'salary-bands' && transition && target === 1 && publicPart > 0
    ? config.transitionMode === 'new-entrants' ? ' Las cohortes iniciales mantienen la cuota en el pilar público elegido.'
    : config.transitionMode === 'entrants-only'
      ? ` Quienes tenían al menos ${config.transitionCutoffAge} años en ${opening} mantienen toda esa cuota en el sistema público.`
      : ' Mientras dura la transición, parte de las cuotas sigue en el sistema público.'
    : '';
  const publicRule = publicPart > 0 ? `${cohortRule} ${config.salaryRights && config.transitionMode === 'salary-bands' ? 'En el resto público fuera del tramo protegido' : 'De la parte pública'}, el ${weight(ndc)} corresponde a nocionales y el ${weight(part.payg / publicPart)} a reparto.` : '';
  const savedGoal = isFundedTransition(config) ? ` El ${inputPct(config.transitionTargetFunded)} guardado para el mixto queda inactivo.` : '';
  const extra = config.fundedExtraContribution > 0 ? ` Además, el ${inputPct(config.fundedExtraContribution)} del salario se aporta por separado. En caso de fallecimiento antes de jubilarse, ese ahorro ${pooledExtra(config) ? 'se redistribuye en la generación' : 'pasa a los herederos'}.` : '';
  const phase = ndc && config.ndcPhaseIn ? ` La parte nocional se introduce durante ${config.ndcPhaseInYears} generaciones desde la nacida en ${config.ndcPhaseInFirstCohort}. Mientras tanto, la parte pendiente se mantiene en reparto.` : '';
  const past = pastRightsActive(config)
    ? 'En 2027 se convierte en saldo nocional la parte de los derechos previos de los trabajadores que corresponde por edad y generación. Las pensiones en curso siguen en pago.'
    : `Las pensiones públicas en curso y los derechos previos a ${opening + 1} siguen a cargo del sistema público. Los recortes del calendario afectan solo a la parte pública.`;
  const portfolio = !target && extraConfig(config) ? portfolioChoices[config.extraPortfolio] : config.capitalizationStyle === 'sovereign-captive' ? 'Cartera cautiva de deuda pública' : CAPITALIZATION_STYLE_META[config.capitalizationStyle].shortLabel;
  const fund = hasFund ? `${portfolio}. ${target > 0 ? 'Para las cuotas ordinarias, ' : 'Para el ahorro adicional, '}${(target > 0 ? isCommonFund(config) : pooledExtra(config))
    ? 'si alguien fallece antes de jubilarse, el saldo queda en el fondo común y se reparte entre los supervivientes de su generación.'
    : 'si alguien fallece antes de jubilarse, su saldo pasa a sus herederos.'}` : null;
  const what = {
    payg: 'Las cotizaciones públicas de cada año financian las pensiones en pago.',
    ndc: 'La cuenta nocional registra derechos individuales. Las cotizaciones siguen financiando las pensiones en pago.',
    funded: transition && publicPart > 0
      ? 'La transición hacia la capitalización mantiene derechos públicos por las cuotas que siguen en el sistema público.'
      : 'La parte de jubilación se dirige a la capitalización.',
    mixed: 'La distribución de la cuota de jubilación determina qué derechos se generan en cada pilar.'
  }[config.system];
  const pension = [
    part.payg || phase ? 'La parte de reparto se calcula con los derechos acumulados.' : '',
    ndc ? `La cuenta nocional se convierte en pensión al jubilarse.${config.ndcBalancing ? ' El freno nocional está activo.' : ''}` : '',
    hasFund ? 'El capital invertido financia una renta vitalicia.' : ''
  ].filter(Boolean).join(' ');
  return {
    name: scenarioSystemName(config), what, pension: pension || 'Se mantienen los derechos previos.', entry: entryRule(config, opening, transition) + phase,
    contribution: `${transition ? 'El objetivo para el fondo es' : 'La parte destinada al fondo es'} el ${inputPct(target)} de la cuota ordinaria de jubilación${transition && config.transitionMode === 'salary-bands' ? ' sobre el exceso elegible' : ''}.${savedGoal}${publicRule}${allocation(row)}${extra}`,
    fund, today: past
  };
}
