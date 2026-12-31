// PL-4.0 (Mesa 008) · El cuadro del actuario: las medidas que esperan encontrar de entrada la Seguridad Social, la
// AIReF o la Comisión Europea, sacadas de la fila del año del motor. Puro: sin DOM ni almacenamiento.
//
// Qué es cada medida y de dónde sale (R: cuenta sobre la fila; O: umbral o dato publicado):
// - Gasto en pensiones públicas y cotizaciones que las pagan, en % del PIB (sin el MEI, que va a la hucha).
// - Brecha contributiva antes de transferencias: pensiones públicas − cotizaciones (la «brecha» de la AIReF).
//   Después de transferencias: lo que sigue faltando tras los impuestos que el presupuesto asigna a pensiones y la
//   aportación de las mutuas (la clave `pensionGap` del motor).
// - Marco fiscal europeo vigente, Reglamento (UE) 2024/1263 (O): los valores de referencia del Protocolo 12 que mantiene
//   (deuda 60 % y déficit 3 % del PIB) se comparan como hechos. La salvaguarda de deuda (art. 7) y la senda de gasto neto
//   (art. 2) solo se juzgan en el período de ajuste del plan aprobado y con los ajustes del art. 2 (medidas discrecionales
//   de ingresos, paro cíclico, cofinanciación de programas europeos, medidas temporales). El motor no tiene esos datos:
//   aquí el cumplimiento es «no evaluable» (PL-4.0b, auditoría de GPT §4). Se muestran, como lectura orientativa, el
//   descenso medio de la deuda en cuatro años y el crecimiento del gasto primario sin intereses (R, euros corrientes),
//   que no es el gasto neto del Reglamento. No hay índice S0: la Comisión lo retiró (DSM 2025, recuadro 1.1).
// - Cláusula de cierre de 2023 y MEI: lo que recauda el MEI en % del PIB y si alguna evaluación activa el recargo.
// - Tasa de sustitución: pensión media de jubilación sobre el salario medio. El 40 % de la OIT (Convenio 102, parte XI)
//   se define para un beneficiario tipo, no para la media: el contraste es solo orientativo.
// - Cotizantes por pensionista (R): cotizantes y pensionistas públicos de todas las clases, contados por persona. El motor
//   cuenta por persona a los jubilados y a los ocupados; las demás pensiones (viudedad, incapacidad, orfandad) las lleva
//   en euros. Se anclan en 2026 a las personas del Ageing Report 2024 (anexo estadístico, ESb filas 20 y 27): los
//   cotizantes siguen a los ocupados y los demás pensionistas a una referencia demográfica de las otras clases.
//   Aparte queda «ocupados por jubilado», la cuenta directa del motor.
// - Productividad: crecimiento medio anual del producto por ocupado (persona) y por equivalente a jornada completa,
//   que difieren cuando cambian las horas (Laffer), frente al +0,4 % de España desde 1995 (O,
//   src/shared/productivity-history.js) y a la senda del Ageing Report 2024 (S).
import { numAtThreshold } from '../shared/number-format.js';
import { CLOSING_CLAUSE_RULE } from '../shared/closing-clause.js';
import { HISTORIC_GROWTH, productivityHistoryActive } from '../shared/productivity-history.js';
import { AR2024_DEMOGRAPHY } from '../../data/official-demography.js';

export const EU_DEBT_REFERENCE = 60;
export const EU_DEFICIT_REFERENCE = 3;
export const ILO_REPLACEMENT_FLOOR = 0.40;

const ratio = (value, gdp) => (Number.isFinite(value) && gdp > 0 ? value / gdp * 100 : NaN);
const at = (years, year) => years?.find(row => row.year === year) ?? null;

/** Gasto primario (sin intereses) del año, en euros corrientes. */
export const primarySpendingNominal = row => (Number.isFinite(row?.totalPublicSpending) && Number.isFinite(row?.interest)
  ? (row.totalPublicSpending - row.interest) * (row.priceIndex ?? 1) : NaN);

/** El año en que el cuadro ancla las personas del Ageing Report. */
export const PERSONS_ANCHOR_YEAR = 2026;
const AR_ANCHOR = AR2024_DEMOGRAPHY.annual.find(r => r.year === PERSONS_ANCHOR_YEAR);

// La tabla 13 de la ficha española del Ageing Report 2024 da la proporción de
// jubilados contributivos sobre todos los pensionistas en seis fechas. Son
// porcentajes redondeados. Interpolamos entre ellos para estimar la evolución
// de las demás clases, sin convertir esos porcentajes en un censo anual.
function otherPensionerIndex({ year, publicPensionersPersons }) {
  const anchors = AR2024_DEMOGRAPHY.ficheAnchors;
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1], b = anchors[i];
    if (year < a.year || year > b.year) continue;
    const t = (year - a.year) / (b.year - a.year);
    const coverage = a.retirementCoveragePct + t * (b.retirementCoveragePct - a.retirementCoveragePct);
    return publicPensionersPersons * (1 - coverage / 100);
  }
  return NaN;
}

const OTHER_INDEX = new Map(AR2024_DEMOGRAPHY.annual
  .filter(row => row.year >= PERSONS_ANCHOR_YEAR)
  .map(row => [row.year, otherPensionerIndex(row)]));

/** El total de 2026 se conserva. El motor aporta los jubilados y el resto se estima por diferencia. */
export function personAnchors(opening) {
  const workers = opening?.workingPersons ?? opening?.workers;
  const others = AR_ANCHOR.publicPensionersPersons - (opening?.retirees ?? NaN);
  if (opening?.year !== PERSONS_ANCHOR_YEAR || !(workers > 0) || !(others > 0)) return null;
  return { contributorsPerWorker: AR_ANCHOR.publicPensionContributorsPersons / workers, otherPensioners: others };
}

/** Los cotizantes siguen a los ocupados. Solo las demás clases siguen el índice demográfico común. */
export function personsOf(row, anchors) {
  const index = OTHER_INDEX.get(row?.year);
  if (!anchors || !Number.isFinite(index)) return { contributors: NaN, pensioners: NaN };
  const workers = row.workingPersons ?? row.workers;
  const others = anchors.otherPensioners * (index / OTHER_INDEX.get(PERSONS_ANCHOR_YEAR));
  return { contributors: workers * anchors.contributorsPerWorker, pensioners: (row.retirees ?? NaN) + others };
}

/** Las medidas de un año. `previous` es la fila del año anterior (o null); `anchors`, las de personAnchors. */
export function actuarialRow(row, previous = null, anchors = null) {
  if (!row) return null;
  const gdp = row.gdp;
  const contributions = row.publicPensionContributions;
  const before = ratio((row.publicBenefits ?? NaN) - (contributions ?? NaN), gdp);
  const primary = primarySpendingNominal(row), primaryBefore = primarySpendingNominal(previous);
  const persons = row.workingPersons ?? row.workers;
  return {
    year: row.year,
    pensionSpendingGDP: row.publicPensionSpendingGDP,
    contributionsGDP: ratio(contributions, gdp),
    meiGDP: ratio(row.meiContributions ?? 0, gdp),
    gapBeforeTransfersGDP: before,
    gapAfterTransfersGDP: row.pensionGapGDP,
    debtGDP: row.debtGDP,
    deficitGDP: Number.isFinite(row.stateBalanceGDP) ? -row.stateBalanceGDP : NaN,
    debtChange: previous && Number.isFinite(previous.debtGDP) ? row.debtGDP - previous.debtGDP : NaN,
    netPrimaryGrowth: primaryBefore > 0 ? (primary / primaryBefore - 1) * 100 : NaN,
    replacementRate: row.replacementRate,
    workersPerRetiree: row.retirees > 0 ? persons / row.retirees : NaN,
    ...(() => { const p = personsOf(row, anchors); return { contributors: p.contributors, pensioners: p.pensioners,
      contributorsPerPensioner: p.pensioners > 0 ? p.contributors / p.pensioners : NaN }; })()
  };
}

/** La salvaguarda de deuda del Reglamento 2024/1263: cuánto debe bajar al año de media según el nivel de partida. */
export function debtSafeguard(debtGDP) {
  if (!(debtGDP > EU_DEBT_REFERENCE)) return 0;
  return debtGDP > 90 ? 1 : 0.5;
}

/** Por qué el cumplimiento del Reglamento no se juzga aquí. */
export const EU_NOT_ASSESSABLE = 'no evaluable: hacen falta el período de ajuste del plan aprobado y los ajustes del art. 2 del Reglamento (UE) 2024/1263, que el simulador no tiene';

/**
 * Lectura del marco europeo en `year`: deuda y déficit frente a sus valores de referencia (hechos) y, como lectura
 * orientativa, cuánto bajó la deuda de media en los cuatro años anteriores y cuánto pediría la salvaguarda con esa deuda
 * de partida. No da «cumple» ni «no cumple»: `status` es siempre «no evaluable» (PL-4.0b).
 */
export function europeanReading(years, year) {
  const end = at(years, year), start = at(years, year - 4);
  const deficit = end && Number.isFinite(end.stateBalanceGDP) ? -end.stateBalanceGDP : NaN;
  const facts = { year, deficit, deficitAboveReference: deficit > EU_DEFICIT_REFERENCE, debtAboveReference: end ? end.debtGDP > EU_DEBT_REFERENCE : null,
    status: 'no evaluable', reason: EU_NOT_ASSESSABLE };
  if (!end || !start) return { ...facts, averageDecline: NaN, required: NaN };
  return { ...facts, averageDecline: (start.debtGDP - end.debtGDP) / 4, required: debtSafeguard(start.debtGDP) };
}

/** El primer año (desde 2027) en que el déficit pasa del 3 % del PIB, o null. */
export const firstDeficitAbove = years => years.find(row => row.year > years[0].year && -row.stateBalanceGDP > EU_DEFICIT_REFERENCE)?.year ?? null;

/** El primer año en que la tasa de sustitución cae por debajo de `floor` (el 40 % de la OIT por defecto), o null. */
export const firstReplacementBelow = (years, floor = ILO_REPLACEMENT_FLOOR) =>
  years.find(row => row.year > years[0].year && Number.isFinite(row.replacementRate) && row.replacementRate < floor)?.year ?? null;

// The last review compares *previous* rises, unlike final receipts which also
// include the last decision and any response of hours worked to the extra MEI.
function clauseReview(result) {
  const review = result?.closingClause?.evaluations?.findLast(r => !r.published);
  if (!review?.scheduledSurcharge || !Number.isFinite(review.projectedSurcharge)) return null;
  const { windowFrom, windowTo } = CLOSING_CLAUSE_RULE;
  const pp = value => numAtThreshold(value * 100, 4, 0);
  const target = pp(review.scheduledSurcharge), projected = pp(review.projectedSurcharge);
  return {
    year: review.year,
    summary: `Objetivo ${target} · proyección ${projected} puntos del PIB (media ${windowFrom}–${windowTo})`,
    note: `En la revisión de ${review.year}, las subidas anteriores del MEI tenían un objetivo teórico de ${target} puntos del PIB. Se computan ${projected} puntos sobre las nóminas proyectadas sin recargo. Ambas cifras son medias de ${windowFrom} a ${windowTo}.`
  };
}

export function clauseRevenueNote(result) {
  const review = clauseReview(result);
  return review ? ' ' + review.note : '';
}

/** Lo que dice la cláusula de cierre de 2023 en esta carrera: si está, cuántas evaluaciones y desde cuándo hay recargo. */
export function closingClauseReading(result) {
  const clause = result?.closingClause ?? null;
  if (!clause || clause.mode === 'off') return { on: false, text: 'apagada' };
  const fires = (clause.evaluations ?? []).filter(item => item.exceeds);
  const ramp = (clause.ramps ?? [])[0] ?? null;
  const review = clauseReview(result);
  return { on: true, evaluations: (clause.evaluations ?? []).length, firstExceeds: fires[0]?.year ?? null, rampStart: ramp?.start ?? null,
    review, text: ramp ? `recargo del MEI desde ${ramp.start}` : fires.length ? `se supera en ${fires[0].year}` : 'no se supera el umbral' };
}

/** Crecimiento medio anual del producto por equivalente a jornada completa entre dos años (R, el del motor). */
export function productivityGrowth(years, from, to) {
  const a = at(years, from), b = at(years, to);
  if (!a || !b || !(a.labourProductivity > 0) || !(b.labourProductivity > 0) || to <= from) return NaN;
  return (b.labourProductivity / a.labourProductivity) ** (1 / (to - from)) - 1;
}

/** Crecimiento medio anual del producto por persona ocupada entre dos años (R): PIB real / ocupados. */
export function productivityPerPersonGrowth(years, from, to) {
  const per = row => { const w = row?.workingPersons ?? row?.workers; return row && w > 0 && row.gdp > 0 ? row.gdp / w : NaN; };
  const a = per(at(years, from)), b = per(at(years, to));
  return a > 0 && b > 0 && to > from ? (b / a) ** (1 / (to - from)) - 1 : NaN;
}

/** El mundo de productividad del escenario, dicho como lo leería un economista. */
export function productivityReading(result, config = result?.config) {
  const years = result?.years ?? [];
  const first = years[0]?.year, last = years.at(-1)?.year;
  const growth = productivityGrowth(years, first, last), perPerson = productivityPerPersonGrowth(years, first, last);
  return { historic: productivityHistoryActive(config), growth, perPerson, historicGrowth: HISTORIC_GROWTH, from: first, to: last,
    world: productivityHistoryActive(config) ? 'estancamiento de España: productividad +0,4 % al año como desde 1995' : 'productividad del Ageing Report 2024' };
}
