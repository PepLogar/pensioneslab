// Explain the two historical ledgers with the same vocabulary in the console
// and the report. An outstanding balance cannot identify what financed a reform.
import { numAtThreshold } from '../shared/number-format.js';
import { clauseRevenueNote } from './actuarial-board.js';
import { computeVerdict } from './verdict.js';
import { closingClauseApplies } from '../shared/closing-clause.js';
import { sustainabilityLight } from './sustainability-light.js';

const millions = v => Number.isFinite(v) ? numAtThreshold(v / 1e6, 2, 0) + ' M€' : '—';
const ratio = v => Number.isFinite(v) ? numAtThreshold(v, 2, 0) + ' % del PIB' : '—';

function settlement(run) {
  const row = run.years?.find(r => r.year === 2026);
  if (!row) return 'Faltan los datos de 2026.';
  return `Al cierre de 2026 la deuda es del ${ratio(row.debtGDP)} y la caja asciende a ${millions(row.cash)}. Ese año se usaron ${millions(row.cashUsed)} de caja, se refinanciaron ${millions(row.debtRefinanced)} y se emitieron ${millions(row.debtAdded)} de deuda adicional.`;
}

// The ordinary MEI is already in both ledgers. Only sum the actual extra
// contributions of the closing clause, never the baseline MEI or a second transfer.
export function historicalBrake(run) {
  if (!run?.config || !run.years?.length) return 'Sin datos del freno de 2023.';
  if (!closingClauseApplies(run.config)) return 'Freno de 2023 desactivado. Sin recargo adicional del MEI.';
  const reading = run.config.closingClause === 'strict' ? 'lectura estricta' : 'lectura de la AIReF';
  const start = `Freno de 2023 activado con la ${reading}.`;
  const charged = run.years.filter(r => r.closingClauseRate > 0);
  if (!charged.length) return start + ' Sin recargo adicional del MEI en el periodo.';
  const peak = charged.reduce((a, r) => r.closingClauseRate > a.closingClauseRate ? r : a);
  const total = charged.reduce((sum, r) => sum + r.closingClauseContributions, 0);
  return `${start} El recargo del MEI se aplica desde ${charged[0].year} y alcanza un máximo de ${numAtThreshold(peak.closingClauseRate * 100, 3, 0)} puntos en ${peak.year}. Recaudación adicional acumulada de ${millions(total)} en euros de 2026.${clauseRevenueNote(run)}`;
}

function controlVerdict(control, limits) {
  try {
    return sustainabilityLight(computeVerdict(control, { limits }))?.headline ?? 'Veredicto no disponible';
  } catch {
    return 'Veredicto no disponible';
  }
}

function closingBudget(run, name) {
  const row = run?.years?.at(-1);
  if (!row || !Number.isFinite(row.primaryBalance)) return '';
  return ` ${name} en ${row.year} registra ingresos de ${millions(row.totalPublicRevenue)}, pensiones públicas de ${millions(row.publicBenefits)} y otros gastos primarios de ${millions(row.otherPrimarySpending)}. El saldo primario es de ${millions(row.primaryBalance)} y los intereses de ${millions(row.interest)}. Al cierre hay ${millions(row.debt)} de deuda y ${millions(row.cash)} de caja.`;
}

export function historicalFinancing(result, limits) {
  const notes = [];
  const invested = result.historicalYears?.some(r => r.year <= 2025 &&
    (r.fundedAssets > 0 || r.fundedContributions > 0 || r.fundedExtraContributions > 0));
  if (invested) {
    const captive = result.config.capitalizationStyle === 'sovereign-captive';
    notes.push({ title: 'El fondo hasta 2025', text: captive
      ? 'El fondo cautivo cobra los cupones de la deuda del Tesoro que posee. La parte sin invertir queda en efectivo. El resultado real descuenta los costes y el efecto de los precios.'
      : 'La referencia histórica combina un 70 % de bolsa y un 30 % de bonos de EE. UU. El rendimiento depende de la exposición y de los costes. Conviene tener en cuenta que la bolsa de EE. UU. lo hizo mejor que la mundial desde 2010 y que la serie está en dólares.' });
    if (result.config.independentAnnuity) {
      notes.push({ title: 'Renta al jubilarse', text: `Desde 1985, cada alta convierte el capital a la tasa técnica real del ${numAtThreshold(result.config.annuityRate * 100, 3, 0)} %. La renta se ajusta cada semestre por el rendimiento efectivo frente a esa tasa.` });
    } else if (!captive) {
      const rate = numAtThreshold(result.config.realReturn * 100, 3, 0);
      notes.push({ title: 'Renta al jubilarse', text: `Desde 1985, la rentabilidad real elegida (${rate} %) sirve de base para convertir el capital en una renta, con los ajustes y costes de la cartera. La tasa se fija al contratarla. Con el mismo capital, otra tasa puede cambiar la renta inicial, los pagos y la reserva posterior aunque se mantenga la serie histórica de la inversión.` });
    }
  }
  if (result.config?.productivityHistoric) {
    notes.push({ title: 'Estancamiento español', text: 'Desde 2028, el crecimiento de referencia de salarios y productividad tiene un tope anual del 0,4 % en las dos ramas. Después se aplican los ajustes elegidos. Hasta la versión 4.2.17 la retrospectiva solo limitaba el salario.' });
    notes.push({ title: 'Productividad y deuda', text: 'Una menor producción también reduce la base de cálculo de parte del gasto público. Si ese gasto baja más que los ingresos, el saldo antes de intereses puede mejorar. El saldo anual tras intereses afecta a la caja y a la emisión de deuda. La deuda sobre el PIB también depende del tamaño del PIB. Importes en euros de 2026.' +
      closingBudget(result, 'La reforma') + closingBudget(result.control1985, 'El reparto de control') });
  }
  notes.push({ title: 'Financiación del experimento', text: settlement(result) + ' ' + historicalBrake(result) });
  const control = result.control1985;
  if (control) {
    const savings = control.config?.fundedExtraContribution > 0
      ? ' Ambos mantienen la misma aportación extra y la misma cartera para ese ahorro.' : '';
    notes.push({ title: 'Sin reforma', text: `Su control, el reparto sin reforma en ese mismo mundo, mantiene la cuota ordinaria en el sistema público.${savings} ${settlement(control)} ${historicalBrake(control)} ${controlVerdict(control, limits)}.` });
  }
  return notes;
}
