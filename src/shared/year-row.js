// 3.0-a (Mesa 007 closure, 4/12/2026) · The contract of the yearly row. Every system delivers the same keys with the
// same meaning and unit, so the table, the charts, the exports and «Todos los sistemas» read one thing.
// Money is in euros of 2026 unless the unit says otherwise. The keys of today stay flat and keep their accounting
// value: the readers of the verdict throw when one is missing. Pure; the engine calls `labourKeys` to fill three of them.
import { LABOUR_INCOME_TAX } from '../../data/labour-income-tax-2025.js';

const k = (key, unit, what, opening = true) => Object.freeze({ key, unit, what, opening });
/** The common keys: `opening` false when the starting year has no value (it has no year before). */
export const YEAR_ROW_CONTRACT = Object.freeze([
  k('year', 'año', 'El año de la fila'),
  k('priceIndex', 'índice, 2026 = 1', 'Euros de ese año por euro de 2026'),
  k('generalPriceLevel', 'índice, 2026 = 1', 'Precios generales'),
  k('workers', 'personas', 'Ocupados equivalentes a tiempo completo'),
  k('retirees', 'personas', 'Pensionistas de jubilación'),
  k('population', 'personas', 'Habitantes, de todas las edades'),
  k('gdp', '€ de 2026', 'Lo producido en el año'),
  k('wage', '€ de 2026 al año por equivalente a jornada completa', 'Salario bruto a jornada completa'),
  k('employeeContribution', '€ de 2026 al año por equivalente a jornada completa', 'Cotización que paga el trabajador'),
  k('labourIncomeTax', '€ de 2026 al año por equivalente a jornada completa', 'IRPF del sueldo'),
  k('netLabourIncome', '€ de 2026 al año por equivalente a jornada completa', 'Lo que queda del sueldo tras cotización e IRPF'),
  k('totalContributions', '€ de 2026', 'Cotizaciones ordinarias del año, sin la aportación adicional al fondo'),
  k('publicContributions', '€ de 2026', 'Cotizaciones que entran en la caja pública'),
  k('publicPensionContributions', '€ de 2026', 'Las que pagan pensiones'),
  k('totalPublicRevenue', '€ de 2026', 'Todo lo que ingresan las administraciones públicas'),
  k('earmarkedRevenue', '€ de 2026', 'Ingresos con destino propio: cotizaciones imputadas, las de las mutuas y fondos finalistas'),
  k('publicBenefits', '€ de 2026', 'Pensiones públicas pagadas'),
  k('publicRetirementBenefits', '€ de 2026', 'De ellas, las de jubilación'),
  k('otherPensionBenefits', '€ de 2026', 'De ellas, las demás'),
  k('otherPrimarySpending', '€ de 2026', 'Gasto que no es pensiones ni intereses'),
  k('interest', '€ de 2026', 'Intereses de la deuda'),
  k('totalPublicSpending', '€ de 2026', 'Pensiones, resto del gasto e intereses'),
  k('primaryBalance', '€ de 2026', 'Saldo antes de intereses'),
  k('stateBalance', '€ de 2026', 'Ingresos menos gasto e intereses'),
  k('pensionGap', '€ de 2026', 'Lo que falta para pensiones'),
  k('pensionTaxTransfer', '€ de 2026', 'Impuestos asignados a pensiones'),
  k('otherBudgetBalance', '€ de 2026', 'Saldo del resto del presupuesto'),
  k('mutuaPensionTransfer', '€ de 2026', 'Lo que aportan las mutuas a pensiones'),
  k('debt', '€ de 2026', 'Deuda pública al cierre'),
  k('cash', '€ de 2026', 'Caja adicional al cierre'),
  k('debtVintageLedger', 'lista', 'La deuda por añadas, en euros de emisión'),
  k('debtGDP', '% del PIB', 'La deuda sobre el PIB'),
  k('pensionGapGDP', '% del PIB', 'La falta para pensiones sobre el PIB'),
  k('stateBalanceGDP', '% del PIB', 'El saldo sobre el PIB'),
  k('publicPensionSpendingGDP', '% del PIB', 'Las pensiones públicas sobre el PIB'),
  k('averagePensionAnnual', '€ de 2026 al año', 'Pensión media de jubilación'),
  k('replacementRate', 'tanto por uno', 'Pensión media sobre el salario bruto efectivo por persona ocupada'),
  k('closingRetirementCount', 'personas', 'Pensiones de jubilación al cierre'),
  k('fundedAssets', '€ de 2026', 'Dinero en fondos de pensiones'),
  k('openingDebtReal', '€ de 2026', 'Deuda con que empieza el año', false),
  k('openingCashReal', '€ de 2026', 'Caja con que empieza el año', false),
  k('debtAdded', '€ de 2026', 'Deuda nueva', false),
  k('debtRepaid', '€ de 2026', 'Deuda amortizada', false),
  k('cashUsed', '€ de 2026', 'Caja usada', false),
  k('cashAdded', '€ de 2026', 'Caja añadida', false),
  k('debtMaturities', '€ de 2026', 'Deuda que vence', false),
  k('debtRefinanced', '€ de 2026', 'Deuda que se renueva', false),
  k('grossDebtIssuance', '€ de 2026', 'Emisión bruta', false),
  k('interestOnOpeningDebt', '€ de 2026', 'Intereses de la deuda de apertura', false),
  k('interestOnNewDebt', '€ de 2026', 'Intereses de la deuda del año', false)
]);
export const YEAR_ROW_KEYS = Object.freeze(YEAR_ROW_CONTRACT.map(entry => entry.key));

/** What the row fails of the contract, as sentences; [] when it holds. `opening` is the starting year. */
export function yearRowFailures(row, { opening = false } = {}) {
  const failures = [];
  for (const entry of YEAR_ROW_CONTRACT) {
    if (opening && !entry.opening) continue;
    const value = row?.[entry.key];
    if (entry.unit === 'lista') { if (!Array.isArray(value)) failures.push(`${row?.year}: ${entry.key} no es una lista`); }
    else if (!Number.isFinite(value)) failures.push(`${row?.year}: falta ${entry.key}`);
  }
  if (!failures.length) {
    // The budget of the year: what comes in less what goes out is the balance.
    const balance = row.totalPublicRevenue - row.totalPublicSpending;
    const slack = Math.max(0.02, Number.EPSILON * 512 * Math.max(Math.abs(balance), Math.abs(row.totalPublicRevenue)));
    if (Math.abs(balance - row.stateBalance) > slack) failures.push(`${row.year}: el saldo no es ingresos menos gasto`);
  }
  return failures;
}

/**
 * The three labour keys of the row, per full-time equivalent worker and year, in euros of 2026: the wage less the
 * worker's own contribution and the part of the income tax that falls on wages (R: a constant share of the tax, AEAT 2025).
 */
export function labourKeys({ wage, workers, priceIndex = 1, revenueDrivers = null, fiscalComposition = null }) {
  const heads = workers > 0 ? workers : NaN;
  const contribution = (revenueDrivers?.householdContributionsNominal ?? 0) / (priceIndex > 0 ? priceIndex : 1) / heads;
  const tax = LABOUR_INCOME_TAX.wageShare * (fiscalComposition?.personalIncomeTax ?? 0) / heads;
  return { employeeContribution: contribution, labourIncomeTax: tax, netLabourIncome: wage - contribution - tax };
}
