// 2.2.0 (Mesa 006) · The rule of the verdict, without GDP: the interest bill per 100 of what comes into the
// public accounts, and the debt in years of revenue. Both are euros of the same year, so they do not depend on the price
// level. A system breaks in the first of
// CASH_STRESS_YEARS years in a row with the interest above CASH_STRESS_INTEREST_PER_100 while the debt in years of
// revenue rises every year. Anchor (O, IGAE S.13, 1995–2025): within the euro Spain only passed 9 in 2013 (9.22) and
// 2014 (9.06). Calibration (S): with 9 no system of the Lab moves more than a year from the S0 verdict it replaces.
// The gross financing need per 100 of revenue (maturities plus any positive adjusted need) warns early; the
// S0 remains internal to optional risk assumptions and does not determine the verdict.
export const CASH_STRESS_INTEREST_PER_100 = 9;
export const CASH_STRESS_YEARS = 3;
export const FISCAL_CASH_RULE = `Primer ejercicio de una serie de ${CASH_STRESS_YEARS} años consecutivos en los que los intereses superan ${CASH_STRESS_INTEREST_PER_100} € por cada 100 € de ingresos públicos y la deuda aumenta cada año en relación con esos ingresos.`;
export const INTEREST_REFERENCE = 'Referencia empírica española de 2012–2014. En las cuentas de las Administraciones públicas (IGAE, S.13), los intereses absorbieron 9,22 € por cada 100 € de ingresos en 2013 y 9,06 € en 2014. El laboratorio adopta 9 € como umbral de tensión financiera.';
/** Above it, the gross financing need warns (it does not break). */
export const CASH_STRESS_NEED_PER_100 = 40;

const revenueOf = r => (Number.isFinite(r?.totalPublicRevenue) && r.totalPublicRevenue > 0 ? r.totalPublicRevenue : NaN);
export const interestPer100 = r => Number.isFinite(r?.interest) ? r.interest / revenueOf(r) * 100 : NaN;
export const debtYearsOfRevenue = r => Number.isFinite(r?.debt) ? r.debt / revenueOf(r) : NaN;
export const spendingPer100 = r => r?.totalPublicSpending / revenueOf(r) * 100;
// Same numerator for revenue and GDP. Use the settled need exactly once, before
// any cash use, new borrowing or repayment. Opening maturities are unknown.
export function grossFinancingNeed(r) {
  if (!Number.isFinite(r?.debtMaturities)) return null;
  const need = r.financingNeed ?? (Number.isFinite(r.stateBalance)
    ? -r.stateBalance + (r.stockFlowAdjustment ?? 0) : null);
  return Number.isFinite(need) ? r.debtMaturities + Math.max(0, need) : null;
}
export const grossNeedPer100 = r => (grossFinancingNeed(r) ?? NaN) / revenueOf(r) * 100;

/**
 * The cash-stress reading of each year: `level` is 'high' with the interest above the threshold and the debt in
 * years of revenue rising, 'moderate' with the interest above it while that debt falls or with the financing need
 * above its own mark, 'low' otherwise; null in the opening year, which has no year before.
 */
export function describeCashStress(years = [], { threshold = CASH_STRESS_INTEREST_PER_100, sustainYears = CASH_STRESS_YEARS, needMark = CASH_STRESS_NEED_PER_100 } = {}) {
  let highRun = 0, risingRun = 0;
  const path = years.map((r, k) => {
    const prev = years[k - 1] ?? null;
    const interest = interestPer100(r), debtYears = debtYearsOfRevenue(r), need = grossNeedPer100(r);
    if (!prev || !Number.isInteger(r.year) || r.year !== prev.year + 1 ||
        !Number.isFinite(interest) || !Number.isFinite(debtYears) || !Number.isFinite(debtYearsOfRevenue(prev))) {
      highRun = risingRun = 0;
      return { year: r.year, level: null, highRun: 0, unstableRun: 0, inheritedFalling: false, cash: { interestPer100: interest, debtYears, grossNeedPer100: need, over: false, rising: false } };
    }
    const rising = debtYears > debtYearsOfRevenue(prev), over = interest > threshold;
    const level = over && rising ? 'high' : over || need > needMark ? 'moderate' : 'low';
    highRun = level === 'high' ? highRun + 1 : 0;
    risingRun = rising ? risingRun + 1 : 0;
    return { year: r.year, level, highRun, unstableRun: risingRun, inheritedFalling: over && !rising, cash: { interestPer100: interest, debtYears, grossNeedPer100: need, over, rising } };
  });
  const first = test => path.find(test)?.year ?? null;
  const sustained = path.find(p => p.highRun >= sustainYears);
  return {
    options: { threshold, sustainYears, needMark },
    path,
    firstModerateYear: first(p => p.level === 'moderate' || p.level === 'high'),
    firstHighYear: first(p => p.level === 'high'),
    firstSustainedHighYear: sustained ? sustained.year - sustainYears + 1 : null,
    firstInheritedFallingYear: first(p => p.inheritedFalling),
    highYears: path.filter(p => p.level === 'high').length
  };
}
