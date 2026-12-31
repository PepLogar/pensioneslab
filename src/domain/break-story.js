// Where a system breaks, three plain answers (1.95; the author, 27/11/2026: «que donde se rompe se diga qué es lo
// que se rompe y por qué está roto y cómo afecta»): what breaks, why, and how it reaches the pensions. Shared by the
// console and the report, so both say the same. The figures are the engine's and the verdict's; the rescue, the
// haircut and the payable pension are the simulator's assumptions and say so. Pure: no DOM.
import { CASH_STRESS_INTEREST_PER_100, CASH_STRESS_YEARS } from '../shared/cash-stress.js';
import { END_YEAR } from '../shared/default-config.js';
import { riskPathOf } from '../views/risk-strip.js';
import { payablePensionAnnual, PAYABLE_PENSION_DEFAULTS } from '../shared/payable-pension.js';
import { num, numUnderFloor, numAtThreshold } from '../shared/number-format.js';
import { pensionToWage } from '../sustainability.js';
import { DEFICIT_REFERENCE } from './hot-cells.js';

const at = (result, year) => result?.years?.find(r => r.year === year) ?? null;
const monthly = v => `${num(v / 12)} €/mes`;
/**
 * What the headline is about, in the same line (14/12/2026: «Se rompe en 2049» alone was read as «in 2049 pensions
 * stop being paid», the opposite of what «Cómo afecta» says three paragraphs below). Pure: no DOM.
 * @param {{ light: object, config?: object }} o
 * @returns {string}
 */
export function breakGloss({ light, config, result }) {
  const floor = num((config?.pensionAdequacyFloor ?? 0.4) * 100, 12);
  if (light?.state !== 'breaks') return `ni los intereses de la deuda desbordan las cuentas del Estado ni la pensión media baja del ${floor} % del salario medio efectivo por persona`;
  const stopped = at(result, light.breakYear)?.averagePensionAnnual === 0;
  if (light.failure === 'pension') return stopped
    ? `la suficiencia de las pensiones. En ${light.breakYear} la pensión media cobrada es cero`
    : `la suficiencia de las pensiones. La pensión media cobrada baja del ${floor} % del salario medio efectivo por persona`;
  if (stopped) return `las cuentas del Estado. En ${light.breakYear} la pensión media cobrada es cero`;
  return 'las cuentas del Estado, no las pensiones: se siguen pagando, con más deuda';
}

/**
 * The verdict against today's rules, so a change says what it changed without the reader having to remember the
 * figure before (the three test readers of 14/12/2026). `mine` and `today` are lights (sustainabilityLight).
 * @returns {string}
 */
export function againstToday(mine, today) {
  if (!mine || !today) return '';
  const years = n => `${n} ${n === 1 ? 'año' : 'años'}`;
  const a = mine.state === 'breaks' ? mine.breakYear : null, b = today.state === 'breaks' ? today.breakYear : null;
  if (a != null && b != null) return a === b ? `el mismo año que con las reglas de hoy` : `${years(Math.abs(a - b))} ${a > b ? 'más tarde' : 'antes'} que con las reglas de hoy (${b})`;
  if (a == null && b != null) return `con las reglas de hoy no aguanta en ${b}`;
  if (a != null && b == null) return `con las reglas de hoy aguanta hasta ${END_YEAR}`;
  return 'como con las reglas de hoy';
}

/**
 * @param {{ verdict: object, light: object, result: object, config: object }} o  computeVerdict, sustainabilityLight, the run
 * @returns {{ what: string, why: string, effect: string } | null}  null when it does not break
 */
export function breakStory({ verdict, light, result, config }) {
  const year = light?.state === 'breaks' ? light.breakYear : null;
  if (!Number.isInteger(year)) return null;
  const floor = (config?.pensionAdequacyFloor ?? 0.4) * 100;
  if (light.failure === 'pension') return pensionStory(year, floor, result);
  return debtStory(year, floor, verdict, light, result, config);
}

// State what was paid at the break and flag later changes instead of
// projecting that one year's payment rule over the rest of the simulation.
function paymentStory(year, result) {
  const row = at(result, year);
  if (!row) return '';
  const cutOf = r => r.paymentAdjustment?.policy?.publicPensionCut ?? 0;
  const cut = cutOf(row);
  const next = result.years.find(r => r.year > year && cutOf(r) !== cut);
  if (!cut && !next) return 'Las cifras siguen pagando la pensión prometida.';
  const describe = r => {
    const rate = cutOf(r);
    if (!rate) return `En ${r.year} se paga la pensión prometida sin recorte.`;
    if (rate === 1) return `En ${r.year} se suspende el pago de la pensión pública.`;
    return `En ${r.year} se aplica tu recorte del ${num(rate * 100, 6)} % a la pensión pública.`;
  };
  return [describe(row), next && describe(next)].filter(Boolean).join(' ');
}

function pensionStory(year, floor, result) {
  const now = at(result, year), last = at(result, END_YEAR);
  return {
    what: now?.averagePensionAnnual === 0
      ? `La suficiencia de las pensiones. En ${year} la pensión media cobrada es cero.`
      : 'La suficiencia de las pensiones. La pensión media cobrada queda por debajo del mínimo del escenario.',
    why: `En ${year} la pensión media baja al ${numUnderFloor(pensionToWage(now) * 100, 1, floor)} % del salario medio efectivo por persona. ${Math.abs(floor - 40) < 1e-9 ? `La referencia de suficiencia es el 40 % (Convenio 102 de la OIT).` : `La referencia de suficiencia de este escenario es el ${num(floor, 12)} %.`}`,
    effect: [paymentStory(year, result), last && `En ${END_YEAR} la pensión media equivale al ${numUnderFloor(pensionToWage(last) * 100, 1, floor)} % del salario medio efectivo por persona, ${monthly(last.averagePensionAnnual)} de 2026.`].filter(Boolean).join(' ')
  };
}

// PL-4.0c · The S0 index (withdrawn by the Commission in the DSM 2025) is an internal signal of the engine since
// PL-4.0b: «Qué se rompe» no longer names it nor its thresholds. The break is the cash rule's.
function debtStory(year, floor, verdict, light, result, config) {
  const cashNow = riskPathOf(verdict).find(p => p.year === year)?.cash ?? null;
  const row = at(result, year);
  const previous = at(result, year - 1);
  let startDeficit = year;
  while (at(result, startDeficit - 1)?.stateBalanceGDP < -DEFICIT_REFERENCE) startDeficit--;
  const sustainedDeficit = row?.stateBalanceGDP < -DEFICIT_REFERENCE && startDeficit < year;
  const why = [
    cashNow && Number.isFinite(cashNow.interestPer100) ? `En ${year} los intereses se llevan ${numAtThreshold(cashNow.interestPer100, 1, CASH_STRESS_INTEREST_PER_100)} € de cada 100 € que entran, por encima de ${CASH_STRESS_INTEREST_PER_100}, y la deuda equivale a ${num(cashNow.debtYears, 1)} años de ingresos y sigue subiendo. Así ${CASH_STRESS_YEARS} años seguidos.` : '',
    sustainedDeficit ? `El déficit supera el ${DEFICIT_REFERENCE} % del PIB en todos los ejercicios de ${startDeficit} a ${year}.` : '',
    Number.isFinite(previous?.debtGDP) && Number.isFinite(row?.debtGDP) ? `La deuda pública pasa del ${num(previous.debtGDP, 1)} % al ${num(row.debtGDP, 1)} % del PIB entre ${year - 1} y ${year}.` : '',
    row && row.pensionGapGDP > 0 ? `Ese año a las pensiones les falta el ${num(row.pensionGapGDP, 1)} % del PIB después de cotizaciones e impuestos asignados; lo pone el resto del presupuesto o la deuda.` : '',
    light.edge ? `Está al filo: en ${light.edge.year} faltó muy poco para que el riesgo alto empezara antes.` : ''
  ].filter(Boolean).join(' ');
  return {
    what: `Las cuentas del Estado. Desde ${year} coinciden una carga elevada de intereses y un aumento de la deuda respecto a los ingresos públicos durante ${CASH_STRESS_YEARS} ejercicios consecutivos.`,
    why,
    effect: debtEffect(year, floor, verdict, result, config)
  };
}


// Since 1.96 «Cómo afecta» says first what is in the accounts: who keeps paying and how (the author, 27/11/2026:
// «Si no se aplica ¿para qué se comenta?»). A rescue is told only when the reader asked for it (chapter 4), and then
// it says it is not in the accounts. With today's rules nobody asks for a rescue.
// A configured row is not evidence that it changed payments. Describe
// observable activity during the confirmation window, never a counterfactual.
function calendarTiming(year, result) {
  const end = year + CASH_STRESS_YEARS - 1;
  const active = result.years.filter(r => {
    const cuts = r.paymentAdjustment;
    return (Number.isFinite(r.fiscalRescue?.netRevenue) && r.fiscalRescue.netRevenue !== 0)
      || cuts?.publicPensionPaymentReduction > 0 || cuts?.otherSpendingReduction > 0
      || r.debtRestructuring?.originalPrincipalNominal > 0;
  });
  const during = active.filter(r => r.year >= year && r.year <= end);
  const next = active.find(r => r.year > end);
  const prior = active.some(r => r.year < year);
  const period = `de ${year} a ${end}`;
  if (during.length) {
    const dates = during.map(r => r.year).join(', ');
    return `En el periodo ${period} las cuentas reflejan medidas de «Calendario» en ${dates}.`;
  }
  const after = next ? ` La ${prior ? 'siguiente' : 'primera'} medida con efecto se aplica en ${next.year}, después de ese periodo.` : '';
  return `En el periodo ${period} no hay medidas de «Calendario» con efecto directo en las cuentas.${after}`;
}

function debtEffect(year, floor, verdict, result, config) {
  const row = at(result, year), last = at(result, END_YEAR);
  const deficit = row ? -row.stateBalanceGDP : null;
  const parts = [
    paymentStory(year, result),
    Number.isFinite(deficit) && deficit > DEFICIT_REFERENCE
      ? `En ${year} el Estado tiene un déficit del ${numAtThreshold(deficit, 1, DEFICIT_REFERENCE)} % del PIB, por encima del ${num(DEFICIT_REFERENCE)} % de las reglas europeas, y lo cubre con deuda.`
      : deficit > 0 ? `En ${year} el déficit equivale al ${numAtThreshold(deficit, 1, DEFICIT_REFERENCE)} % del PIB.` : '',
    last ? `En ${END_YEAR} la deuda es el ${num(last.debtGDP, 0)} % del PIB y sus intereses, el ${num(last.interest / last.gdp * 100, 1)} % del PIB.` : '',
    calendarTiming(year, result),
    verdict?.pensionInsufficientYear ? `Además, en ${verdict.pensionInsufficientYear} la pensión media baja del ${num(floor, 12)} % del salario medio efectivo por persona.` : '',
    toldRescue(verdict, result, config)
  ];
  return parts.filter(Boolean).join(' ');
}

// The rescue the reader asked to be told («Enseñar rescate, quita e impago»): what the payable pension would be,
// and that it is not in the accounts.
function toldRescue(verdict, result, config) {
  const bailout = verdict?.bailoutYear ?? null, haircut = verdict?.restructuringYear ?? null, stop = verdict?.defaultYear ?? null;
  const start = bailout ?? stop;
  if (!Number.isInteger(start)) return '';
  const events = stop && !bailout ? `que el Estado deja de pagar su deuda en ${stop}`
    : `un rescate en ${bailout}${haircut ? ` y una quita de la deuda en ${haircut}` : ''}`;
  const freeze = config?.payablePensionFreezeYears ?? PAYABLE_PENSION_DEFAULTS.payablePensionFreezeYears;
  const cut = config?.payablePensionCut ?? PAYABLE_PENSION_DEFAULTS.payablePensionCut;
  const cutFrom = haircut ?? stop;
  const steps = [freeze ? `perdería las subidas nominales de las pensiones ya en curso durante ${freeze === 1 ? 'un año' : `${freeze} años`} desde ${start}` : '',
    cut && cutFrom ? `bajaría un ${numAtThreshold(cut * 100, 12, 0)} % desde ${cutFrom}` : ''].filter(Boolean);
  // The year from which the whole cut applies, and the pension then: promised and payable.
  const full = Math.min(END_YEAR, Math.max(start + Math.max(freeze, 1) - 1, cutFrom ?? start));
  const row = at(result, full);
  const payable = row ? payablePensionAnnual(row, verdict, result?.config ?? config, result.years) : null;
  const less = row && payable != null && row.averagePensionAnnual > 0 ? 1 - payable / row.averagePensionAnnual : 0;
  const figures = less > 0.0005 ? ` En ${full}, ${monthly(payable)} en vez de ${monthly(row.averagePensionAnnual)} de 2026: un ${numAtThreshold(less * 100, 1, 0)} % menos.` : '';
  return `Como pediste contar el rescate, el simulador supone ${events}. Los recortes hipotéticos de la pensión pagable no están en las cuentas.${steps.length ? ` Con ellos, la parte pública de la pensión que se podría pagar ${steps.join(' y ')}.${figures}` : ''}`;
}
