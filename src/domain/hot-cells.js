// «Las partes calientes» (1.96; the author, 27/11/2026: «que las cifras que se salen se marquen en rojo, así de un
// vistazo se pueden ver las partes calientes»). A figure is red when it is outside a limit: the reader's own
// («Límites y mezcla») or one reference, the 3 % deficit of the European fiscal rules. The deficit is not a lever:
// it comes out of everything else, and the 3 % only says where it stands. Pure: no DOM.
import { DEFAULT_LIMITS } from './consola-measures.js';
import { limitNumber, numAtThreshold } from '../shared/number-format.js';
import { riskVariable } from '../views/risk-strip.js';
import { CASH_STRESS_INTEREST_PER_100, CASH_STRESS_YEARS } from '../shared/cash-stress.js';

// The gross financing needs of the risk index (the report's table of the State's accounts).
const NEEDS = riskVariable('grossFinancingNeeds');

// % of GDP: the reference value of the Treaty (Protocol 12 TFEU), kept by the rules reformed in 2024.
export const DEFICIT_REFERENCE = 3;

export const HOT_LEGEND = `En rojo se señalan los intereses que superan ${CASH_STRESS_INTEREST_PER_100} € por cada 100 € de ingresos, los valores fuera de tus límites y el déficit superior al ${DEFICIT_REFERENCE} % del PIB.`;

const above = (threshold, why) => ({ threshold, out: value => value > threshold, why });

/** Per figure, when it is outside and why, with the reader's limits. */
export function hotRules(limits = DEFAULT_LIMITS) {
  const l = { ...DEFAULT_LIMITS, ...limits };
  return {
    interestPer100: above(CASH_STRESS_INTEREST_PER_100, `Pasa de ${CASH_STRESS_INTEREST_PER_100} € de intereses por cada 100 € que entran. Si ocurre durante ${CASH_STRESS_YEARS} años seguidos y la deuda en años de ingresos aumenta cada año, el sistema no aguanta.`),
    debtGDP: above(l.maxDebtGDP, `Pasa de tu límite de deuda del ${limitNumber(l.maxDebtGDP)} % del PIB.`),
    gapGDP: above(l.maxPensionGapGDP, `Lo que falta para pensiones supera tu límite del ${limitNumber(l.maxPensionGapGDP)} % del PIB.`),
    replacementPct: { threshold: l.minReplacementRate, out: v => v < l.minReplacementRate, why: `La pensión media cobrada baja de tu mínimo del ${limitNumber(l.minReplacementRate)} % del salario efectivo por persona.` },
    deficitGDP: above(DEFICIT_REFERENCE, `Pasa del ${DEFICIT_REFERENCE} % del PIB de las reglas fiscales europeas.`),
    financingNeedsGDP: above(NEEDS.threshold, `Pasa del ${limitNumber(NEEDS.threshold)} % del PIB que la Comisión Europea usa como señal de riesgo.`)
  };
}

export const hotNumber = (rules, key, value, digits = 1) =>
  numAtThreshold(value, digits, [0, rules[key]?.threshold], { fixed: true });

/** The attributes of a table cell: red with its reason when the figure is outside, nothing otherwise. */
export function hotAttrs(rules, key, value) {
  const rule = rules[key];
  if (!rule || !Number.isFinite(value) || !rule.out(value)) return '';
  return ` class="is-hot" title="${rule.why.replace(/"/g, '&quot;')}"`;
}
