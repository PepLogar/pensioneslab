// The ONE sustainability verdict used everywhere in the app.
// Built on the verdict milestones of the train journey
// (`summarizeCollapseMilestones`, src/shared/crisis-narrative.js), so cards,
// train, charts and Excel always agree. Since 1.36 it has three layers:
// - the risk of fiscal stress (interest per 100 € of revenue, 2.2.0): its first year of
//   sustained high risk is the reference year, `firstProblemYear`;
// - the narrative of rescue, haircut and default (editable assumptions);
// - pension adequacy (average pension against the ILO 40 % reference), apart.

import { describeTrainJourney } from '../train-journey.js';
import { DEFAULT_LIMITS } from '../sustainability.js';
import { num, numAtThreshold } from '../shared/number-format.js';
import { CASH_STRESS_INTEREST_PER_100, CASH_STRESS_YEARS } from '../shared/cash-stress.js';

// 2.2.0 (Mesa 006): what «high» means now, said once.
const STRESS = `los intereses pasan de ${CASH_STRESS_INTEREST_PER_100} € por cada 100 € que entran y la deuda, en años de ingresos, sigue subiendo`;

// A break year «on the edge»: a variable came within this distance of the threshold that alone would have made
// the risk high in an earlier year (docs/REVISION-ADVERSARIAL-2026-11-24.md, 55; docs/modelo/04).
export const EDGE_GAP = 0.5;

// One rule for the verdict and the sustainability light (the author, lote 2): a system
// breaks («Se rompe») in its first problem year, the first of CASH_STRESS_YEARS
// years in a row of high risk, or the year the average pension falls below the ILO
// reference. The optional narrative has its own timing and does not determine the verdict.
// `state` is the light's name for the same tone (src/domain/sustainability-light.js).
export const VERDICT_TONES = Object.freeze({
  ok: Object.freeze({ tone: 'ok', state: 'holds', label: 'Aguanta', icon: '●', color: '#15803d' }),
  effort: Object.freeze({ tone: 'effort', state: 'weakens', label: 'Aguanta, con avisos', icon: '●', color: '#b45309' }),
  fail: Object.freeze({ tone: 'fail', state: 'breaks', label: 'No aguanta', icon: '●', color: '#b91c1c' })
});

const cache = new WeakMap();
const pct = x => `${num(x * 100, 12)} %`;

// A cash rescue affects the illustrative pension. The optional market
// surcharge uses the European rule and can therefore have a different date.
function premiumExplanation(timeline, cashRequest) {
  if (!timeline) return '';
  const { firstChargeYear, firstChargeRate, requestYear, grantYear, exclusionYear } = timeline;
  const first = firstChargeYear
    ? `En ${firstChargeYear} se aplica por primera vez la prima por crisis de ${numAtThreshold(firstChargeRate * 100, 12, 0)} puntos.` : '';
  const event = grantYear
    ? `La regla europea sitúa el rescate en ${grantYear}.${exclusionYear ? ` Desde ${exclusionYear} se excluye la prima por crisis de las nuevas emisiones y refinanciaciones.` : ' El efecto en las nuevas emisiones queda fuera del periodo simulado.'}`
    : requestYear ? `La regla europea registra una solicitud en ${requestYear} sin concesión. La prima por crisis sigue sujeta al riesgo de cada año.`
      : cashRequest ? 'La regla europea no registra rescate. La prima por crisis sigue sujeta al riesgo de cada año.' : '';
  return [first, event].filter(Boolean).join(' ');
}

/** Tone and sentence from the verdict milestones. Shared by computeVerdict,
 * the stored grid cells and pages that already hold a train journey (Viaje). */
export function verdictFromMilestones(cm = {}) {
  const highYear = cm.firstSustainedHighYear ?? null;
  const bailoutYear = cm.firstBailoutYear ?? null;
  const restructuringYear = cm.firstRestructuringYear ?? null;
  const defaultYear = cm.firstDefaultYear ?? null;
  const rescuedYear = cm.rescuedInYear ?? null;
  const pensionYear = cm.pensionInsufficientYear ?? null;
  const floor = cm.pensionFloor ?? 0.40;
  const firstProblemYear = [highYear, pensionYear].filter(Number.isInteger).sort((a, b) => a - b)[0] ?? null;
  const failure = firstProblemYear == null ? null : highYear != null && highYear <= (pensionYear ?? Infinity) ? 'debt' : 'pension';

  const debtSentence = highYear == null ? '' : `Desde ${highYear} ${STRESS}.`;
  // A request can precede the third year that would confirm sustained stress.
  // Describe both layers even if a calendar measure interrupts the run.
  const appliedHaircuts = cm.appliedHaircuts ?? [];
  const rescueRequestYear = cm.firstRescueRequestYear ?? null;
  const applied = appliedHaircuts.map(({ year, rate }) => Number.isFinite(rate)
    ? `El calendario aplica una quita de deuda del ${numAtThreshold(rate * 100, 12, 0)} % en ${year}.`
    : `El calendario aplica una quita de deuda en ${year}.`).join(' ');
  const events = [
    rescueRequestYear && `solicitud de rescate en ${rescueRequestYear}`,
    bailoutYear && `rescate concedido en ${bailoutYear}`,
    restructuringYear && `quita hipotética en ${restructuringYear}`,
    defaultYear && `impago sin rescate en ${defaultYear}`
  ].filter(Boolean);
  const sustainYears = cm.risk?.options?.sustainYears ?? CASH_STRESS_YEARS;
  const premiumTimeline = cm.premiumTimeline ?? null;
  const premiumSummary = premiumExplanation(premiumTimeline, rescueRequestYear);
  const eventSummary = [
    applied,
    events.length && !highYear && `La tensión de caja no alcanza los ${sustainYears} años seguidos que exige el criterio de ruptura financiera.`,
    events.length && `La hipótesis de tensión de caja contempla ${events.join(' y ')}. La pensión pagable bajo esa hipótesis se calcula aparte.`,
    premiumSummary
  ].filter(Boolean).join(' ');
  const nearMiss = cm.risk?.nearMiss ?? null;
  const edge = highYear != null && nearMiss && nearMiss.gap < EDGE_GAP && nearMiss.year < highYear ? nearMiss : null;
  const edgeSentence = edge ? ` Está al filo: en ${edge.year}, el indicador «${edge.label}» quedó a ${edge.gap < 0.005 ? 'menos de 0,01' : num(edge.gap, 2, { fixed: true })} ${edge.unit.startsWith('%') ? 'puntos del PIB' : edge.unit} de su umbral; si lo hubiera cruzado, el riesgo alto habría empezado antes.` : '';
  const pensionSentence = pensionYear == null ? ''
    : `En ${pensionYear} la pensión media cae por debajo del ${pct(floor)} del salario efectivo por persona ${floor === 0.4 ? '(referencia orientativa de la OIT)' : '(suelo elegido para el escenario)'}.`;

  // A warning without a break: a moderate year, or a high one not sustained.
  const warningYear = cm.firstStressYear ?? cm.firstHighRiskYear ?? null;
  const base = firstProblemYear != null ? VERDICT_TONES.fail
    : warningYear != null ? VERDICT_TONES.effort : VERDICT_TONES.ok;
  // 1.108: a high debt that falls is inherited and being reduced: said, never a break (src/shared/sovereign-risk.js).
  const inheritedYear = cm.risk?.firstInheritedFallingYear ?? null;
  const inheritedSentence = inheritedYear != null ? ` En ${inheritedYear} los intereses pasan de ${CASH_STRESS_INTEREST_PER_100} € por cada 100 € que entran, pero la deuda, en años de ingresos, baja.` : '';
  const assessment = ([debtSentence + edgeSentence, pensionSentence].filter(Boolean).join(' ') ||
    (cm.firstStressYear ? `Llega a 2070 sin tensión sostenida de caja (hay avisos desde ${cm.firstStressYear}).` : 'Llega a 2070 sin tensión sostenida de caja.')) + inheritedSentence;
  return {
    ...base,
    sustainedHighRiskYear: highYear,
    sustainYears,
    highRiskYear: cm.firstHighRiskYear ?? null,
    moderateRiskYear: cm.firstStressYear ?? null,
    inheritedFallingYear: inheritedYear,
    debtNotStabilisingFrom: cm.risk?.debtNotStabilisingFrom ?? cm.debtNotStabilisingFrom ?? null,
    rescueRequestYear, appliedHaircuts, eventSummary, premiumTimeline, premiumSummary,
    bailoutYear,
    restructuringYear,
    defaultYear,
    rescuedYear,
    pensionFloor: floor,
    pensionInsufficientYear: pensionYear,
    firstProblemYear,
    // The near miss before the break, when it is within EDGE_GAP of the threshold (null otherwise).
    edge,
    // What breaks first: the financing of the State, or the adequacy of pensions.
    failure,
    sentence: [assessment, eventSummary].filter(Boolean).join(' ')
  };
}

/**
 * @param {object} result  simulation result (`{ config, years }`)
 * @param {object} [opts]  `{ config, limits }`
 * @returns {{ tone, label, color, firstProblemYear, sustainedHighRiskYear, rescueRequestYear, bailoutYear, restructuringYear, defaultYear, rescuedYear, pensionInsufficientYear, failure, sentence, journey }}
 */
export function computeVerdict(result, { config = result?.config, limits = DEFAULT_LIMITS } = {}) {
  if (!result?.years?.length) return null;
  const key = JSON.stringify(limits ?? null);
  const hit = cache.get(result);
  if (hit && hit.key === key) return hit.verdict;

  const journey = describeTrainJourney(result, {
    config: result.config ?? config,
    limits,
    selectedYear: result.years[0].year
  });
  const verdict = { ...verdictFromMilestones(journey.collapseMilestones), journey };
  cache.set(result, { key, verdict });
  return verdict;
}
