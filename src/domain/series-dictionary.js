// Every yearly series of a run, in long format, with a dictionary of variables
// (docs/REVISION-EXPERTO-2026-11-08.md, proposal 3): year, system, variable, value and unit,
// for R, Python or a spreadsheet. The engine gives amounts in euros of 2026 (real); the price
// index turns them into euros of each year. Shares of GDP divide two amounts of the same year.
// Pure functions over the engine's result (result.years, 2026–2070).

import { grossNeedPer100 } from '../shared/cash-stress.js';
import { riskVariablesFromEngine } from '../shared/sovereign-risk.js';
import { computeVerdict } from './verdict.js';
import { describePensionFunding } from '../fiscal-display-v9.js';
import { payablePensionAnnual, promisedPensionAnnual } from '../shared/payable-pension.js';
import { automationDisplaced, automationSupport } from '../shared/retirement-delay.js';
import { earningsPerPersonOf, netEarningsPerPersonOf } from '../shared/working-persons.js';
import { retirementIncome } from './retirement-income.js';
import { personAnchors, personsOf, PERSONS_ANCHOR_YEAR } from './actuarial-board.js';

const M = 1e6;
const fiscal = (p, key) => p.fiscalComposition?.[key];
const measure = (p, key) => p.fiscalMeasures?.[key];
// What the engine leaves empty (`null`, the opening year) stays empty: `null / M` would be 0
// (docs/PROPUESTA-EXPORTAR-NECESIDADES-2026-11-09.md).
const known = (value, scale) => (Number.isFinite(value) ? value * scale : null);
const millions = value => Number.isFinite(value) ? value / M : null;
// A missing component is not a recorded zero (historical or incomplete rows).
const withExtra = (amount, extra) => Number.isFinite(amount) && Number.isFinite(extra) ? (amount + extra) / M : null;
const monthly = annual => Number.isFinite(annual) ? annual / 12 : null;

// Units: a short code in every row, its meaning in the dictionary.
export const SERIES_UNITS = Object.freeze({
  personas: { code: 'personas', text: 'personas' },
  eur2026: { code: 'EUR_2026', text: 'euros de 2026 (reales)' },
  meur2026: { code: 'MEUR_2026', text: 'millones de euros de 2026 (reales)' },
  meurCorrientes: { code: 'MEUR_corrientes', text: 'millones de euros de cada año (nominales)' },
  pctPib: { code: 'pct_PIB', text: '% del PIB del mismo año' },
  pct: { code: 'pct', text: '%' },
  por100: { code: 'EUR_por_100_ingresos', text: 'euros por cada 100 € de ingresos públicos del mismo año' },
  aniosIngresos: { code: 'anios_de_ingresos', text: 'años de ingresos públicos del mismo año' },
  indice: { code: 'indice_2026', text: 'índice, 2026 = 1' },
  anios: { code: 'anios', text: 'años' },
  codigo: { code: 'codigo', text: 'código: cada valor se explica en la definición' },
  ratio: { code: 'cociente', text: 'cociente entre dos cifras' }
});

// Period is separate from the CSV unit. In particular a stock divided by annual
// GDP remains a stock, even though its unit code is the same as a flow's.
const annual = new Set(['eur2026', 'meur2026', 'meurCorrientes', 'pctPib', 'por100']);
const v = (id, group, name, unit, get, definition, period = annual.has(unit) ? 'anual' : unit === 'personas' ? 'recuento' : '') =>
  Object.freeze({ id, group, name, unit, period, get, definition });

const publicAward = p => p.newRetirementAwards > 0 ? known(p.newAwardPublicAnnual, 1) : null;

/** The variables, in the order of the CSV. `get` reads one year of the engine's result. */
export const SERIES_VARIABLES = Object.freeze([
  v('horas_ia_pct', 'Automatización', 'Horas automatizadas por IA', 'pct', p => known(p.futureScenario?.aiShare, 100), 'Porcentaje de las horas de trabajo elegibles asumidas por la IA en el año.'),
  v('horas_robots_pct', 'Automatización', 'Horas automatizadas por robots', 'pct', p => known(p.futureScenario?.robotShare, 100), 'Porcentaje de las horas de trabajo elegibles asumidas por la robótica física, adicionales a la IA.'),
  v('empleo_publico_automatizado_pct', 'Automatización', 'Empleo público automatizado', 'pct', p => known(p.futureScenario?.effectiveAdminShare, 100), 'Porcentaje del empleo administrativo de referencia automatizado en el año.'),
  // Economía y población
  v('pib', 'Economía', 'PIB', 'meur2026', p => p.gdp / M, 'Producto interior bruto a precios de 2026.'),
  v('pib_nominal', 'Economía', 'PIB nominal', 'meurCorrientes', p => p.gdp * p.priceIndex / M, 'PIB en euros de cada año: el real por el índice de precios.'),
  v('indice_precios', 'Economía', 'Índice de precios', 'indice', p => p.priceIndex, 'Precios de cada año frente a 2026. Divide un importe nominal por él para pasarlo a euros de 2026.'),
  // PL-4.0c: the engine counts persons who work («ocupados», 22,44 M in 2026). The contributors of every class (24,42 M,
  // Ageing Report 2024) are the actuary's board's, anchored in 2026 (src/domain/actuarial-board.js).
  v('ocupados', 'Economía', 'Personas ocupadas', 'personas', p => p.workingPersons ?? p.workers, 'Personas que trabajan, no equivalentes a tiempo completo. No son todos los cotizantes: faltan, entre otros, quienes cotizan sin trabajar.'),
  v('ocupados_equivalentes', 'Economía', 'Ocupados equivalentes', 'personas', p => p.workers, 'Empleo en equivalentes a tiempo completo, el que usa el motor para la producción.'),
  v('salario_medio', 'Economía', 'Salario bruto anual a jornada completa', 'eur2026', p => p.wage, 'Salario bruto anual por ocupado equivalente a jornada completa, antes de cotización e IRPF.'),
  v('salario_efectivo_anual', 'Economía', 'Salario bruto efectivo anual por persona', 'eur2026', p => earningsPerPersonOf(p), 'Salario bruto medio por persona ocupada con las horas trabajadas del año. Es el denominador de la tasa de sustitución.'),
  v('pib_por_ocupado', 'Economía', 'PIB por ocupado', 'eur2026', p => p.labourProductivity, 'Producción por ocupado equivalente.'),
  v('masa_salarial_pct_pib', 'Economía', 'Masa salarial', 'pctPib', p => p.payrollGDP * 100, 'Salarios de todos los ocupados.'),
  // Both labour shocks enter the fiscal totals. The separate delay fields
  // are omitted when zero, including in the opening year.
  v('desplazados_sin_recolocar', 'Economía', 'Sin recolocación por IA y robots', 'personas',
    automationDisplaced, 'Personas desplazadas por la automatización que no encuentran empleo. Excluye la demora de jubilación.'),
  v('demora_jubilacion_sin_empleo', 'Economía', 'Sin empleo por demora de la jubilación', 'personas',
    p => p.delayedOutOfWork ?? 0, 'Personas que aún no pueden jubilarse por la demora y no siguen trabajando.'),
  v('ayuda_desplazados_automatizacion', 'Economía', 'Ayuda pública por desplazamiento laboral de IA y robots', 'meur2026',
    p => automationSupport(p) / M, 'Parte de las ayudas públicas del año para quienes pierden su empleo por la automatización y no se recolocan.'),
  v('ayuda_demora_jubilacion', 'Economía', 'Ayuda pública por demora de la jubilación', 'meur2026',
    p => (p.delayedSupport ?? 0) / M, 'Parte de las ayudas públicas del año para quienes quedan sin empleo durante el retraso de la jubilación.'),
  // Pensiones
  v('jubilados', 'Pensiones', 'Personas jubiladas', 'personas', p => p.retirees, 'Pensionistas de jubilación de todos los sistemas.'),
  v('ocupados_por_jubilado', 'Pensiones', 'Ocupados por jubilado', 'ratio', p => (p.workingPersons ?? p.workers) / p.retirees, 'Personas ocupadas por cada persona jubilada: la cuenta directa del motor.'),
  v('cotizantes_todas_clases', 'Pensiones', 'Cotizantes de todas las clases', 'personas', (p, run) => personsOf(p, run.anchors).contributors,
    'Reconstrucción por persona: los 24,42 millones del Ageing Report 2024 en 2026, que después siguen a los ocupados.'),
  v('cotizantes_por_pensionista', 'Pensiones', 'Cotizantes por pensionista', 'ratio', (p, run) => { const x = personsOf(p, run.anchors); return x.contributors / x.pensioners; },
    'Estimación de cotizantes por pensionista de todas las clases. Los cotizantes siguen a los ocupados. A los jubilados del motor se añaden las demás clases, estimadas desde 2026 con el total de pensionistas del Ageing Report 2024 y la proporción de jubilados de su tabla 13 interpolada entre hitos.'),
  v('altas_jubilacion', 'Pensiones', 'Nuevas jubilaciones', 'personas', p => p.newRetirementAwards, 'Pensiones de jubilación que empiezan ese año.', 'anual'),
  v('jubilados_fallecidos', 'Pensiones', 'Jubilados que fallecen', 'personas', p => p.retiredDeaths, 'Pensiones de jubilación que terminan por fallecimiento ese año.', 'anual'),
  v('anios_cobro_a_los_65', 'Pensiones', 'Años de cobro de quien cumple 65', 'anios', p => p.yearsCollectingGeneration65, 'Esperanza de vida a los 65 de esa generación menos el retraso de la jubilación.'),
  v('pension_media_anual', 'Pensiones', 'Pensión media cobrada al año', 'eur2026', p => p.averagePensionAnnual, 'Pública y privada, por jubilado y año. Deja fuera la renta del fondo de quien no llega a pensión pública, porque no cuenta como jubilado. No es una pensión individual garantizada.'),
  v('pension_media_mensual', 'Pensiones', 'Pensión media cobrada al mes', 'eur2026', p => retirementIncome(p).pensionMonthly, 'Pensión pública y privada tras los recortes del calendario, en 12 pagas.', 'mensual'),
  v('pension_prometida_mensual', 'Pensiones', 'Pensión prometida al mes', 'eur2026', p => monthly(promisedPensionAnnual(p)), 'Pensión antes del recorte de pensiones públicas del calendario, en 12 pagas.', 'mensual'),
  v('pension_pagable_mensual', 'Pensiones', 'Pensión pagable al mes, si el sistema no aguanta', 'eur2026', (p, run) => payablePensionAnnual(p, run.verdict, run.config, run.years) / 12,
    'Pensión hipotética tras un rescate o una quita. La congelación evita las subidas nominales de pensiones públicas ya en pago. Las altas entran el año siguiente. La quita reduce la parte pública. Las rentas privadas y las cuentas siguen iguales.', 'mensual'),
  v('pension_sobre_salario', 'Pensiones', 'Pensión cobrada sobre salario efectivo', 'pct', p => retirementIncome(p).pensionPct, 'Pensión media cobrada sobre el salario efectivo por persona del mismo año.'),
  v('pension_publica_de_las_altas', 'Pensiones', 'Pensión pública reconocida de las nuevas jubilaciones', 'eur2026', publicAward,
    'Media anual de la parte pública de las altas, antes de los recortes del calendario. Sin altas queda vacía. Con altas puede valer cero.'),
  v('pension_publica_cobrada_de_las_altas', 'Pensiones', 'Pensión pública cobrada de las nuevas jubilaciones', 'eur2026', p => {
    const award = publicAward(p);
    return award === null ? null : award * (1 - (p.paymentAdjustment?.policy?.publicPensionCut ?? 0));
  }, 'Media anual de la parte pública de las altas tras el recorte vigente del calendario. Excluye la renta privada. Sin altas queda vacía. Con altas puede valer cero.'),
  v('revalorizacion_nominal', 'Pensiones', 'Revalorización de las pensiones en pago', 'pct', p => p.pensionNominalRevaluation * 100, 'Subida nominal de las pensiones de reparto ya en pago.'),
  v('gasto_pensiones_publicas_pct_pib', 'Pensiones', 'Gasto público en pensiones', 'pctPib', p => p.publicPensionSpendingGDP, 'Todas las pensiones públicas: jubilación, viudedad, incapacidad y no contributivas. La cifra que compara el Ageing Report.'),
  v('pensiones_publicas', 'Pensiones', 'Gasto en pensiones públicas', 'meur2026', p => p.publicBenefits / M, 'Jubilación pública y otras pensiones públicas.'),
  v('jubilacion_publica', 'Pensiones', 'Pensiones públicas de jubilación', 'meur2026', p => p.publicRetirementBenefits / M, 'Derechos anteriores a la reforma, reparto nuevo y cuentas nocionales.'),
  v('jubilacion_derechos_anteriores', 'Pensiones', 'Jubilación de derechos anteriores a la reforma', 'meur2026', p => p.legacyBenefits / M, 'Lo ya ganado con la fórmula de hoy, que toda transición respeta.'),
  v('jubilacion_reparto_nuevo', 'Pensiones', 'Jubilación de reparto de derechos nuevos', 'meur2026', p => p.paygBenefits / M, 'Derechos de reparto ganados desde la reforma.'),
  v('jubilacion_nocional', 'Pensiones', 'Jubilación de cuentas nocionales', 'meur2026', p => p.ndcBenefits / M, 'Rentas de las cuentas nocionales. Son derechos, no activos invertidos.'),
  v('jubilacion_capitalizada', 'Pensiones', 'Rentas de capitalización', 'meur2026', p => millions(p.fundedBenefits), 'Rentas pagadas por los fondos, privados o común. No es gasto público.'),
  v('otras_pensiones_publicas', 'Pensiones', 'Otras pensiones públicas', 'meur2026', p => p.otherPensionBenefits / M, 'Viudedad, incapacidad, orfandad y no contributivas.'),
  // Cotizaciones
  v('cotizaciones', 'Cotizaciones', 'Cotizaciones ordinarias', 'meur2026', p => millions(p.totalContributions), 'Suma de las cotizaciones ordinarias a la caja pública y las desviadas al fondo. Excluye el ahorro adicional.'),
  v('cotizaciones_totales_con_adicional', 'Cotizaciones', 'Cotizaciones ordinarias y adicionales', 'meur2026', p => withExtra(p.totalContributions, p.fundedExtraContributions), 'Cotizaciones ordinarias más la aportación adicional al fondo. La parte desviada al fondo ya está incluida en las ordinarias.'),
  v('cotizaciones_pensiones_pct_pib', 'Cotizaciones', 'Cotizaciones a pensiones públicas', 'pctPib', p => (p.gdp > 0 ? p.publicPensionContributions / p.gdp * 100 : null), 'Las que pagan pensiones públicas, sin el MEI, en % del PIB.'),
  v('brecha_antes_transferencias_pct_pib', 'Cotizaciones', 'Brecha contributiva antes de transferencias', 'pctPib', p => (p.gdp > 0 ? (p.publicBenefits - p.publicPensionContributions) / p.gdp * 100 : null), 'Pensiones públicas menos cotizaciones, en % del PIB. Después de transferencias es «Lo que falta para pensiones».'),
  v('mei_pct_pib', 'Cotizaciones', 'MEI', 'pctPib', p => (p.gdp > 0 ? (p.meiContributions ?? 0) / p.gdp * 100 : null), 'Mecanismo de Equidad Intergeneracional, con el recargo del freno de 2023 si salta, en % del PIB.'),
  v('cotizaciones_pensiones_publicas', 'Cotizaciones', 'Cotizaciones a pensiones públicas', 'meur2026', p => p.publicPensionContributions / M, 'Las que pagan pensiones públicas ese año.'),
  v('cotizaciones_jubilacion', 'Cotizaciones', 'Cotizaciones de jubilación', 'meur2026', p => p.retirementContributions / M, 'La parte de jubilación, antes de repartirla entre reparto, cuentas y fondo.'),
  v('cotizaciones_a_fondos', 'Cotizaciones', 'Cotizaciones ordinarias desviadas al fondo', 'meur2026', p => millions(p.fundedContributions), 'Parte de las cotizaciones ordinarias que se invierte en vez de pagar pensiones de hoy. Es el coste de transición del año.'),
  v('cotizacion_adicional_a_fondos', 'Cotizaciones', 'Cotización adicional a fondos', 'meur2026', p => millions(p.fundedExtraContributions), 'Ahorro adicional sujeto a la regla de herencia elegida. Se paga por encima de la cotización ordinaria y queda fuera del coste de transición.'),
  v('aportaciones_totales_a_fondos', 'Cotizaciones', 'Aportaciones totales al fondo', 'meur2026', p => withExtra(p.fundedContributions, p.fundedExtraContributions), 'Suma de las cotizaciones desviadas y la aportación adicional. En el saldo del fondo se suma este total una sola vez.'),
  v('mei', 'Cotizaciones', 'Mecanismo de Equidad Intergeneracional', 'meur2026', p => p.meiContributions / M, 'Cotización del MEI, con destino público protegido.'),
  v('cuota_solidaridad', 'Cotizaciones', 'Cuota de solidaridad', 'meur2026', p => p.solidarityContributions / M, 'Sobre los salarios por encima de la base máxima, sin derechos adicionales.'),
  v('mutuas_a_pensiones', 'Cotizaciones', 'Transferencia de mutuas a pensiones', 'meur2026', p => p.mutuaPensionTransfer / M, 'Ya forma parte de los ingresos consolidados; se muestra una vez.'),
  v('clausula_cierre', 'Cotizaciones', 'Subida del MEI por el freno de 2023', 'meur2026', p => (p.closingClauseContributions ?? 0) / M, 'Más MEI cuando salta el freno de 2023; 0 cuando no se aplica.'),
  // Cuentas y fondos
  v('saldo_nocional', 'Cuentas y fondos', 'Saldo de las cuentas nocionales', 'meur2026', p => p.notionalBalance / M, 'Derechos anotados, no activos invertidos.', 'saldo'),
  v('abonos_nocionales', 'Cuentas y fondos', 'Abonos en cuentas nocionales', 'meur2026', p => p.notionalCredits / M, 'Lo que se anota en las cuentas nocionales ese año.'),
  v('fondos_inicio', 'Cuentas y fondos', 'Saldo del fondo al inicio', 'meur2026', p => millions(p.fundedAssetsStart), 'Activos al comenzar el ejercicio, antes de quitas, aportaciones, rendimientos y pagos del año. En euros corrientes se valoran a precios del cierre anterior.', 'saldo'),
  v('fondos', 'Cuentas y fondos', 'Saldo del fondo al cierre', 'meur2026', p => millions(p.fundedAssets), 'Activos invertidos al final del año. Pertenecen a los partícipes y no cancelan la deuda pública.', 'saldo'),
  v('fondos_pct_pib', 'Cuentas y fondos', 'Fondos de capitalización', 'pctPib', p => p.fundedAssetsGDP, 'Los mismos activos en % del PIB.', 'saldo'),
  v('intereses_nominales_acumulados', 'Estado', 'Intereses acumulados a precios de cada ejercicio', 'meurCorrientes', (p, ctx) => ctx.nominalInterest.get(p.year) ?? null, 'Suma nominal desde 2027, con el índice de precios de cada pago.', 'acumulado'),
  v('altas_ordinarias_capital', 'Cuentas y fondos', 'Altas con capital ordinario', 'personas', p => p.ordinaryAwards, 'Recuento por origen. Una persona puede tener ambos. Vacío si no es estimable.'),
  v('altas_extra_capital', 'Cuentas y fondos', 'Altas con ahorro adicional', 'personas', p => p.extraAwards, 'Recuento por origen. Una persona puede tener ambos. Vacío si no es estimable.'),
  v('perceptores_ordinarios', 'Cuentas y fondos', 'Perceptores de renta ordinaria del fondo', 'personas', p => p.ordinaryRecipients, 'Recuento por origen. Una persona puede tener ambos. Vacío si no es estimable.'),
  v('perceptores_extra', 'Cuentas y fondos', 'Perceptores de renta adicional', 'personas', p => p.extraRecipients, 'Recuento por origen. Una persona puede tener ambos. Vacío si no es estimable.'),
  v('altas_con_capital', 'Cuentas y fondos', 'Altas con capital', 'personas', p => p.fundedAwards, 'Nuevas jubilaciones contributivas con capital positivo. En tramos se identifican ceros conocidos, sin imputar titulares a partir de promedios.', 'anual'),
  v('altas_min', 'Cuentas y fondos', 'Altas con capital · mínimo', 'personas', p => p.awardMin, 'Cota por solapamiento de patrimonios. Vacío si no se puede acotar.'),
  v('altas_max', 'Cuentas y fondos', 'Altas con capital · máximo', 'personas', p => p.awardMax, 'Cota por solapamiento de patrimonios. Vacío si no se puede acotar.'),
  v('perceptores_min', 'Cuentas y fondos', 'Perceptores · mínimo', 'personas', p => p.recipientMin, 'Cota por solapamiento de patrimonios. Vacío si no se puede acotar.'),
  v('perceptores_max', 'Cuentas y fondos', 'Perceptores · máximo', 'personas', p => p.recipientMax, 'Cota por solapamiento de patrimonios. Vacío si no se puede acotar.'),
  v('capital_alta_min', 'Cuentas y fondos', 'Capital por alta con saldo · mínimo', 'eur2026', p => p.capitalMin, 'Cota por solapamiento de patrimonios. Vacío si no se puede acotar.'),
  v('capital_alta_max', 'Cuentas y fondos', 'Capital por alta con saldo · máximo', 'eur2026', p => p.capitalMax, 'Cota por solapamiento de patrimonios. Vacío si no se puede acotar.'),
  v('renta_alta_min', 'Cuentas y fondos', 'Renta anual por alta con saldo · mínimo', 'eur2026', p => p.annuityMin, 'Cota por solapamiento de patrimonios. Vacío si no se puede acotar.'),
  v('renta_alta_max', 'Cuentas y fondos', 'Renta anual por alta con saldo · máximo', 'eur2026', p => p.annuityMax, 'Cota por solapamiento de patrimonios. Vacío si no se puede acotar.'),
  v('cobertura_altas', 'Cuentas y fondos', 'Altas con capital sobre todas las altas', 'pct', p => known(p.fundedAwardCoverage, 100), 'Porcentaje de las nuevas jubilaciones contributivas con capital positivo.'),
  v('capital_alta_participante', 'Cuentas y fondos', 'Capital por alta con capital positivo', 'eur2026', p => p.capitalPerFundedAward, 'Media condicionada a tener saldo al jubilarse.', 'saldo'),
  v('renta_alta_participante', 'Cuentas y fondos', 'Renta inicial por alta con capital positivo', 'eur2026', p => p.annuityPerFundedAward, 'Renta anualizada entre quienes convierten capital.'),
  v('perceptores_fondo', 'Cuentas y fondos', 'Jubilados que cobran del fondo', 'personas', p => p.fundedRecipients, 'Promedio de los dos semestres con pagos positivos, entre jubilados contributivos.'),
  v('cobertura_jubilados', 'Cuentas y fondos', 'Jubilados que cobran del fondo sobre el total', 'pct', p => known(p.fundedRecipientCoverage, 100), 'Perceptores sobre jubilados con la misma ponderación semestral.'),
  v('suelo_salarial', 'Cotizaciones', 'Salario anual protegido', 'eur2026', p => p.salaryBands?.floorReal, 'Umbral aplicado antes del porcentaje de capitalización.'),
  v('cuota_efectiva_fondo', 'Cotizaciones', 'Peso efectivo de la capitalización ordinaria', 'pct', p => known(p.effectiveFundedWeight, 100), 'Fracción de las cuotas de jubilación desviada al fondo. Con cuota cero indica el peso sobre bases, sin ingreso.'),
  v('redistribucion_fondos', 'Cuentas y fondos', 'Total redistribuido antes de jubilarse', 'meur2026', p => millions(p.fundedPooledBalances ?? 0), 'Saldo de activos fallecidos que queda en su generación. Incluye la parte adicional.'),
  v('base_elegible_rg', 'Cotizaciones', 'Base del Régimen General sobre el suelo', 'pct', p => known(p.salaryBands?.eligibleRG, 100), 'Fracción de la base topada por encima del umbral antes de rampa, objetivo y filtro de altas.'),
  v('peso_rg', 'Cotizaciones', 'Peso del Régimen General', 'pct', p => known(p.salaryBands?.rg, 100), 'Peso en la cuota ordinaria ajustada por bases.'),
  v('personas_sobre_suelo', 'Cotizaciones', 'Peso de grupos con exceso cotizable', 'pct', p => known(p.salaryBands?.workersAbove, 100), 'Centiles ponderados por efectivos. Aproximación transversal, sin seguimiento individual.'),
  v('saldo_adicional', 'Cuentas y fondos', 'Ahorro adicional acumulado', 'meur2026', p => millions(p.extraFundedAssets), 'Saldo adicional incluido en el fondo total.', 'saldo'),
  v('reserva_adicional', 'Cuentas y fondos', 'Reserva de jubilados del ahorro adicional', 'meur2026', p => millions(p.extraRetiredAssets), 'Parte de las reservas que procede del ahorro adicional.', 'saldo'),
  v('rentas_adicionales', 'Cuentas y fondos', 'Rentas pagadas por ahorro adicional', 'meur2026', p => millions(p.extraBenefits), 'Incluidas en las rentas pagadas por el fondo.'),
  v('rendimiento_adicional', 'Cuentas y fondos', 'Rendimiento del ahorro adicional', 'meur2026', p => millions(p.extraInvestmentReturn), 'Resultado neto de inversión adicional.'),
  v('herencias_adicionales', 'Cuentas y fondos', 'Herencias del ahorro adicional', 'meur2026', p => millions(p.extraBequests), 'Pagos a herederos antes de jubilarse.'),
  v('redistribucion_adicional', 'Cuentas y fondos', 'Ahorro adicional redistribuido', 'meur2026', p => millions(p.extraPooled), 'Traspaso interno entre activos, sin salida de fondos.'),
  v('perdida_adicional', 'Cuentas y fondos', 'Pérdida adicional por reestructuración', 'meur2026', p => millions(p.extraLoss), 'Parte de la pérdida de cartera atribuible al ahorro adicional.'),
  v('residuo_adicional', 'Cuentas y fondos', 'Diferencia de cierre del ahorro adicional', 'eur2026', p => p.extraBalanceResidual, 'Saldo final menos inicial, aportación y retorno, más rentas, herencias y pérdidas de reestructuración.'),
  v('capital_alta', 'Cuentas y fondos', 'Capital por nueva alta', 'eur2026', p => p.newRetirementAwards > 0 ? known(p.newAwardFundedCapitalPerRetiree, 1) : null, 'Capital medio al jubilarse entre las altas de jubilación del año.', 'saldo'),
  v('renta_alta', 'Cuentas y fondos', 'Renta inicial anual del fondo por alta', 'eur2026', p => p.newRetirementAwards > 0 ? known(p.newAwardAnnuityAnnual, 1) : null, 'Primera renta anualizada del fondo, promediada entre las nuevas altas.'),
  v('tasa_tecnica_alta', 'Cuentas y fondos', 'Tasa técnica de las nuevas rentas', 'pct', p => known(p.newAwardTechnicalRate, 100), 'Tipo real anual ponderado por capital al alta. Vacío si no se convierte capital.'),
  v('reservas_jubilados', 'Cuentas y fondos', 'Reservas de los jubilados', 'meur2026', p => millions(p.retiredFundedAssets), 'Parte del fondo al cierre que respalda rentas ya contratadas.', 'saldo'),
  v('ajuste_rentas', 'Cuentas y fondos', 'Revisión de las rentas anualizadas', 'meur2026', p => millions(p.fundedAnnualAdjustment), 'Suma de revisiones semestrales de la renta anual de supervivientes por rendimiento frente a tasa técnica. No es un pago adicional.'),
  v('rendimiento_fondos', 'Cuentas y fondos', 'Rendimiento de los fondos', 'meur2026', p => millions(p.fundedInvestmentReturn), 'Rendimiento anual neto de comisiones. El efecto de la reestructuración de deuda se registra aparte.'),
  v('herencias_fondos', 'Cuentas y fondos', 'Herencias de los fondos', 'meur2026', p => millions(p.fundedBequests), 'Saldos de quienes fallecen que pasan a sus herederos.'),
  v('perdida_fondos_quita', 'Cuentas y fondos', 'Pérdida del fondo por quita de principal', 'meur2026', p => millions(p.fundedHaircutLoss), 'Valor de la parte cancelada al precio de mercado previo al canje. La cartera cautiva usa el nominal.'),
  v('perdida_fondos_condiciones', 'Cuentas y fondos', 'Pérdida del fondo por cambio de condiciones', 'meur2026', p => millions(p.fundedTermsLoss), 'Efecto del nuevo plazo y cupón sobre el principal que queda. Es cero en la cartera cautiva o con quita total. Un importe negativo representa una ganancia.'),
  v('perdida_fondos_reestructuracion', 'Cuentas y fondos', 'Pérdida total del fondo por reestructuración', 'meur2026', p => millions(p.fundedRestructuringLoss), 'Incluye la quita y el cambio de condiciones. En el saldo se resta solo el total, una vez.'),
  v('residuo_fondos', 'Cuentas y fondos', 'Diferencia de cierre del fondo', 'eur2026', p => p.fundedBalanceResidual, 'Saldo final menos saldo inicial, aportaciones totales y rendimiento, más pagos, herencias y pérdida total por reestructuración. En euros de 2026, sin redondear a cero.', 'saldo'),
  // Estado
  v('ingresos_publicos', 'Estado', 'Ingresos públicos', 'meur2026', p => p.totalPublicRevenue / M, 'Ingresos consolidados de todas las administraciones.'),
  v('irpf', 'Estado', 'IRPF', 'meur2026', p => fiscal(p, 'personalIncomeTax') / M, 'Impuesto sobre la renta, con su recargo si lo hay.'),
  v('iva_y_productos', 'Estado', 'IVA e impuestos sobre productos', 'meur2026', p => fiscal(p, 'vatLikeTaxes') / M, 'IVA e impuestos que recaen sobre el consumo.'),
  v('sociedades', 'Estado', 'Impuesto de Sociedades', 'meur2026', p => fiscal(p, 'corporateIncomeTax') / M, 'Impuesto sobre los beneficios.'),
  v('otros_impuestos', 'Estado', 'Otros impuestos', 'meur2026', p => fiscal(p, 'remainingTaxes') / M, 'El resto de tributos modelados.'),
  v('recargo_irpf', 'Estado', 'Recargo general de IRPF', 'meur2026', p => measure(p, 'irpfExtra') / M, 'Recargo proporcional de Los ingresos. El marginal de Calendario se muestra por separado.'),
  v('irpf_marginal_bruto', 'Estado', 'IRPF marginal del calendario', 'meur2026', p => p.fiscalMeasures ? (p.fiscalRescue?.irpfExtra ?? 0) / M : null, 'Ingreso por los puntos sobre el exceso de renta del tramo vigente. Ya incluido en el IRPF total.'),
  v('irpf_marginal_neto', 'Estado', 'IRPF marginal neto', 'meur2026', p => p.fiscalMeasures ? (p.fiscalRescue?.irpfNetRevenue ?? 0) / M : null, 'Variación de todos los impuestos al aplicar solo el IRPF marginal con el IVA vigente, incluido el efecto del menor consumo.'),
  v('irpf_disponible', 'Estado', 'IRPF marginal disponible', 'meur2026', p => p.fiscalMeasures ? (p.irpfAvailable ?? 0) / M : null, 'Neto positivo que queda fuera de la asignación ordinaria, limitado por el presupuesto libre tras los traspasos de Partidas.'),
  v('irpf_a_pensiones', 'Estado', 'Traspaso anual del IRPF marginal', 'meur2026', p => p.fiscalMeasures ? (p.irpfToPensions ?? 0) / M : null, 'Porcentaje elegido del IRPF disponible. Incluido en los impuestos asignados a pensiones.'),
  v('ahorro_a_pensiones', 'Estado', 'Traspaso anual del ahorro de Partidas', 'meur2026', p => Number.isFinite(p.pensionTaxTransfer) ? (p.savingsToPensions ?? 0) / M : null, 'Ahorro de otros gastos destinado a pensiones ese año, ya incluido en el total asignado.'),
  v('asignacion_ordinaria', 'Estado', 'Asignación ordinaria a pensiones', 'meur2026', p => (p.pensionTaxTransfer - (p.savingsToPensions ?? 0) - (p.irpfToPensions ?? 0)) / M, 'Parte permanente antes de los traspasos anuales del ahorro y del IRPF marginal.'),
  v('recargo_iva', 'Estado', 'Recaudación del recargo de IVA', 'meur2026', p => measure(p, 'vatExtra') / M, 'Lo que recauda el esfuerzo adicional en IVA.'),
  v('recargo_otros', 'Estado', 'Recaudación del recargo de otros tributos', 'meur2026', p => measure(p, 'otherExtra') / M, 'Lo que recauda el esfuerzo adicional en otros tributos.'),
  v('impuestos_a_pensiones', 'Estado', 'Impuestos asignados a pensiones', 'meur2026', p => millions(p.pensionTaxTransfer), 'Asignación ordinaria más traspasos del año. Equivale a los impuestos utilizados en pensiones más los sobrantes.'),
  v('gasto_publico', 'Estado', 'Gasto público total', 'meur2026', p => p.totalPublicSpending / M, 'Pensiones, el resto del gasto e intereses.'),
  v('otro_gasto_primario', 'Estado', 'Otro gasto primario', 'meur2026', p => p.otherPrimarySpending / M, 'Gasto que no es pensiones ni intereses.'),
  v('gasto_cuidados_envejecimiento', 'Estado', 'Sanidad y dependencia por el envejecimiento', 'meur2026', p => p.careAgeingSpending / M, 'Aumento del gasto en sanidad y dependencia que trae el envejecimiento.'),
  v('saldo_primario', 'Estado', 'Saldo primario', 'meur2026', p => p.primaryBalance / M, 'Ingresos menos gasto sin intereses.'),
  v('base_gasto_referencia', 'Estado', 'Base del gasto sin adaptación', 'meur2026', p => millions(p.spendingReferenceGDP), 'Producción de referencia para el gasto con adaptación cero, manteniendo la demografía del escenario.'),
  v('base_gasto_aplicada', 'Estado', 'Base del gasto aplicada', 'meur2026', p => millions(p.spendingGDP), 'Base que usan las partidas sensibles a la productividad.'),
  v('adaptacion_gasto_primario', 'Estado', 'Adaptación de otros gastos primarios', 'meur2026', p => millions(p.spendingOtherDelta), 'Diferencia directa anual frente a adaptación cero con el mismo PIB y las mismas medidas.'),
  v('adaptacion_otras_pensiones', 'Estado', 'Adaptación de otras pensiones', 'meur2026', p => millions(p.spendingPensionDelta), 'Cambio directo de otras prestaciones públicas frente a adaptación cero. Excluye la jubilación.'),
  v('adaptacion_total', 'Estado', 'Cambio directo de gasto por adaptación', 'meur2026', p => withExtra(p.spendingOtherDelta, p.spendingPensionDelta), 'Suma de los dos efectos directos. El signo negativo indica menor gasto. Excluye la reacción del MEI y los intereses.'),
  v('intereses_acumulados', 'Estado', 'Intereses acumulados desde 2027', 'meur2026', p => p.year >= 2026 ? millions(p.cumulativeInterest) : null, 'Suma de intereses reales pagados desde 2027 por toda la deuda, incluidos los financiados con ingresos. En euros corrientes se suman los importes de cada año. En % se compara la suma real con el PIB del año consultado.', 'acumulado'),
  v('intereses', 'Estado', 'Intereses de la deuda', 'meur2026', p => p.interest / M, 'Intereses pagados ese año por toda la deuda pública.'),
  v('saldo_publico', 'Estado', 'Saldo público', 'meur2026', p => p.stateBalance / M, 'Ingresos menos gasto, intereses incluidos. Negativo es déficit.'),
  v('saldo_publico_pct_pib', 'Estado', 'Saldo público', 'pctPib', p => p.stateBalanceGDP, 'El mismo saldo en % del PIB.'),
  v('falta_pensiones', 'Estado', 'Lo que falta para pensiones', 'meur2026', p => p.pensionGap / M, 'Brecha agregada tras cotizaciones, mutuas e impuestos asignados. En negativo hay superávit agregado. Puede quedar una necesidad sin cubrir en otro régimen.'),
  v('falta_pensiones_pct_pib', 'Estado', 'Lo que falta para pensiones', 'pctPib', p => p.pensionGapGDP, 'La misma brecha con signo en % del PIB.'),
  v('coste_transicion_pct_pib', 'Estado', 'Coste de la transición', 'pctPib', p => p.transitionContributionsGDP, 'Cotizaciones que van a fondos y dejan de pagar pensiones de hoy.'),
  v('necesidad_financiacion', 'Estado', 'Necesidad de financiación', 'meur2026', p => known(p.financingNeed, 1 / M), 'Ajuste financiero menos saldo público, antes de usar caja o emitir deuda. Si es negativa, hay recursos para amortizar deuda o aumentar la caja. Vacía en el año de partida.'),
  v('emision_bruta_deuda', 'Estado', 'Emisión bruta de deuda', 'meur2026', p => known(p.grossDebtIssuance, 1 / M), 'Deuda nueva más la que se refinancia, en bonos y obligaciones: el simulador no emite letras. Vacía en el año de partida.'),
  v('vencimientos_deuda', 'Estado', 'Deuda que vence', 'meur2026', p => known(p.debtMaturities, 1 / M), 'Bonos y obligaciones que vencen ese año; el simulador no emite letras. Vacía en el año de partida, que arranca con la deuda ya dada.'),
  v('necesidades_brutas_financiacion_pct_pib', 'Estado', 'Necesidades brutas de financiación, sin letras', 'pctPib', p => riskVariablesFromEngine(p, null).grossFinancingNeeds, 'Vencimientos más la parte positiva de la necesidad de financiación con ajustes, antes de usar caja. El índice de riesgo avisa por encima del 15,95 %. La Comisión cuenta también las letras, unos 5 puntos más. Vacía cuando falta la deuda que vence, en el año de partida.'),
  v('deuda', 'Estado', 'Deuda pública', 'meur2026', p => p.debt / M, 'Deuda consolidada de las administraciones públicas.', 'saldo'),
  v('deuda_pct_pib', 'Estado', 'Deuda pública', 'pctPib', p => p.debtGDP, 'La misma deuda en % del PIB.', 'saldo'),
  // 2.1.1: the public finances against what comes in the same year (the verdict reads the interest per 100 €).
  v('deuda_anios_ingresos', 'Estado', 'Deuda pública, en años de ingresos', 'aniosIngresos', p => (p.totalPublicRevenue > 0 ? p.debt / p.totalPublicRevenue : null), 'Cuántos años de todos los ingresos públicos haría falta para pagar la deuda. No depende del PIB ni del nivel de precios.', 'saldo'),
  v('intereses_por_100_ingresos', 'Estado', 'Intereses por cada 100 € que entran', 'por100', p => (p.totalPublicRevenue > 0 ? p.interest / p.totalPublicRevenue * 100 : null), 'De cada 100 € de ingresos públicos, cuántos se van en intereses de la deuda.'),
  v('gasto_por_100_ingresos', 'Estado', 'Gasto por cada 100 € que entran', 'por100', p => (p.totalPublicRevenue > 0 ? p.totalPublicSpending / p.totalPublicRevenue * 100 : null), 'Todo el gasto público, intereses incluidos, por cada 100 € de ingresos. Por encima de 100 hay déficit.'),
  v('necesidad_bruta_por_100_ingresos', 'Estado', 'Necesidad bruta de financiación por cada 100 € que entran', 'por100', p => known(grossNeedPer100(p), 1), 'Vencimientos más la parte positiva de la necesidad de financiación con ajustes, por cada 100 € de ingresos públicos. Antes de usar caja y sin letras. Vacía en el año de partida.'),
  v('salario_neto_medio', 'Economía', 'Salario neto anual a jornada completa', 'eur2026', p => p.netLabourIncome, 'Salario bruto anual por equivalente a jornada completa menos la cotización del trabajador y el IRPF atribuido al sueldo, con la misma unidad de empleo.'),
  v('salario_neto_efectivo_anual', 'Economía', 'Salario neto efectivo anual por persona', 'eur2026', netEarningsPerPersonOf, 'Masa salarial neta estimada dividida por las personas ocupadas. Refleja las horas trabajadas. La tasa de sustitución usa el bruto efectivo.'),
  v('deuda_a_tipo_base_pct_pib', 'Estado', 'Deuda a tipo base', 'pctPib', p => p.baseRateDebtGDP, 'Deuda pública al tipo base, que incluye el diferencial de referencia y los ajustes por plazo. Se excluye el recargo adicional de riesgo.', 'saldo'),
  v('bola_de_nieve_de_la_prima_pct_pib', 'Estado', 'Deuda por el recargo adicional de riesgo', 'pctPib', p => p.riskPremiumDebtSnowballGDP, 'Diferencia acumulada entre la deuda pública del escenario y la deuda a tipo base, en puntos del PIB. Se cuenta una sola vez.', 'saldo'),
  v('tipo_medio_deuda', 'Estado', 'Tipo medio de la deuda', 'pct', p => p.effectiveNominalRate * 100, 'Intereses sobre la deuda, nominal.'),
  v('tipo_deuda_nueva', 'Estado', 'Tipo de la deuda nueva', 'pct', p => known(p.targetNominalInterestRate, 100), 'Coste nominal de lo que se emite ese año, con la prima. Vacío en el año de partida.'),
  v('impuestos_utilizados_pensiones', 'Estado', 'Impuestos utilizados en pensiones', 'meur2026', p => millions(describePensionFunding(p).taxesUsed), 'Parte de la asignación que cubre Clases Pasivas y las necesidades pendientes de la Seguridad Social.'),
  v('impuestos_sobrantes_pensiones', 'Estado', 'Impuestos sobrantes para pensiones', 'meur2026', p => millions(describePensionFunding(p).taxesExcess), 'Asignación que no se utiliza en pensiones ese año. No crea un fondo ni reduce automáticamente la deuda.')
]);

// I12 (GPT's final audit of 3.0-e): the file carries the engine's raw value, the shortest text that reads back as the
// same number; rounding is only for the screen. What is not a finite number stays empty.
const clean = value => (Number.isFinite(value) ? String(value) : '');

/** The dictionary as CSV rows: variable, group, name, unit code, its meaning, definition. `;` separated. */
export function dictionaryCSV() {
  const quote = text => (/[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);
  return [['variable', 'grupo', 'nombre', 'unidad', 'unidad_significa', 'definicion'],
    ...SERIES_VARIABLES.map(item => [item.id, item.group, item.name, SERIES_UNITS[item.unit].code, [SERIES_UNITS[item.unit].text, item.period].filter(Boolean).join(' · '), item.definition])]
    .map(row => row.map(quote).join(';')).join('\n');
}

/**
 * Every year of every run, one value per row: anio;sistema;variable;valor;unidad.
 * @param {{ key: string, result: object }[]} runs  `key` names the system in the file
 */
/** What a variable needs from the whole run: the verdict's rescue and haircut years, the run's settings, and its first
 * row (`opening`). */
export const seriesContext = result => ({ config: result?.config ?? {}, years: result?.years ?? [], opening: result?.years?.[0] ?? null,
  get nominalInterest() {
    if (this._nominal) return this._nominal;
    const sums = new Map([[2026, 0]]);
    for (const p of this.years) {
      if (p.year <= 2026) continue;
      const previous = sums.get(p.year - 1);
      if (previous != null && Number.isFinite(p.interest) && Number.isFinite(p.priceIndex) && p.priceIndex > 0)
        sums.set(p.year, previous + p.interest * p.priceIndex / M);
    }
    return this._nominal = sums;
  },
  get verdict() { return (this._v ??= computeVerdict(result)); },
  get anchors() { return (this._a ??= personAnchors((result?.years ?? []).find(r => r.year === PERSONS_ANCHOR_YEAR))); } });

export function longSeriesCSV(runs, period = 'projection') {
  const rows = ['anio;sistema;variable;valor;unidad'];
  const paths = runs.flatMap(run => period !== 'projection' && run.result?.control1985
    ? [run, { key: run.key + '_control_reparto_1985', result: run.result.control1985 }] : [run]);
  if (period !== 'projection' && !paths.some(r => r.result?.historicalYears?.length))
    throw new Error('Elige la retrospectiva de 1985 o exporta CSV sistemas para incluir años anteriores a 2026.');
  for (const run of paths) {
    const whole = seriesContext(run.result);
    const history = period === 'projection' ? [] : (run.result?.historicalYears ?? []).filter(p => p.year >= 1985 && p.year < 2026);
    for (const point of [...history, ...(period === 'history' ? [] : whole.years)]) {
      for (const item of SERIES_VARIABLES) {
        let value;
        try { value = item.get(point, whole); } catch { value = NaN; }
        rows.push(`${point.year};${run.key};${item.id};${clean(value)};${SERIES_UNITS[item.unit].code}`);
      }
    }
  }
  return rows.join('\n');
}
