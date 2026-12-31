import { automationAssumptions } from './automation-description.js';
// «Informe» (informe.html): the scenario open in the console, as a document to print or save as PDF (1.89; reworked
// in 1.90 after docs/AUDITORIA-INFORME-1.89-2026-11-27.md). Only that scenario: other systems with the same settings
// are not in it, because the settings are tuned for this one and the others would only add noise (the author,
// 27/11/2026). It leads with whether the system holds, why, and who pays. Pure: no DOM; the page draws it.
import { CASH_STRESS_INTEREST_PER_100, CASH_STRESS_YEARS } from '../shared/cash-stress.js';
import { BASE_YEAR, END_YEAR, DEFAULT_CONFIG } from '../shared/default-config.js';
import { SETTINGS_CHAPTERS } from '../shared/settings-catalog.js';
import { ROWS, rowChanged, shown, fixedText } from '../shared/console-rows.js';
import { choiceMatches } from '../shared/settings-panel.js';
import { settingActsOn } from '../shared/setting-systems.js';
import { settingWaits } from '../shared/setting-needs.js';
import { activeSystemKey, originWithSystem, scenarioSystemName } from '../shared/scenario-labels.js';
import { computeVerdict } from './verdict.js';
import { clauseRevenueNote } from './actuarial-board.js';
import { historicalFinancing } from './retrospective-notes.js';
import { sustainabilityLight } from './sustainability-light.js';
import { riskPathOf } from '../views/risk-strip.js';
import { payablePensionAnnual, promisedPensionAnnual, PAYABLE_PENSION_DEFAULTS } from '../shared/payable-pension.js';
import { worldAssumptions, marketAssumption, systemDescription } from './report-assumptions.js';
import { ASSUMPTIONS, ASSUMPTION_KINDS } from './assumptions-catalog.js';
import { CALENDAR, LIMIT_FIELDS, DEFAULT_LIMITS, firstOutsideYear, mixEditor } from './consola-measures.js';
import { closingClauseApplies } from '../shared/closing-clause.js';
import { limitNumber, num, numAtThreshold, percentUnderFloor, scaledSetting, settingNumber } from '../shared/number-format.js';
import { retirementIncome } from './retirement-income.js';
import { breakStory } from './break-story.js';

const at = (result, year) => result?.years?.find(r => r.year === year) ?? null;
const stationAt = (verdict, year) => verdict?.journey?.stations?.find(s => s.year === year) ?? null;
const pctGDP = (v, digits, limit) => Number.isFinite(v) ? `${numAtThreshold(v, digits, [0, limit])} % del PIB` : '—';
const inYears = y => Number.isInteger(y) && y >= BASE_YEAR && y <= END_YEAR;

/** The years of the tables: every ten years, the consulted year, and the years of the break, the rescue and the haircut. */
export function reportYears(selectedYear, ...events) {
  const years = new Set([BASE_YEAR, 2030, 2040, 2050, 2060, END_YEAR]);
  for (const y of [selectedYear, ...events]) if (inYears(y)) years.add(y);
  return [...years].sort((a, b) => a - b);
}

/** The charts, as series of the CSV (src/domain/series-dictionary.js): sustainability first; the fund only when there is one. */
// Since 1.91 the break is drawn where it happens (the author, 27/11/2026: «es curioso que se rompa todo en 2050»):
// the red line only on the debt and on the chart that decides the break, which carries its threshold. A debt break
// is decided by the indicators of the risk index that cross their threshold in the break year (the index goes by
// steps); a pension break, by the average pension against its floor.
export function reportCharts(result, { breakYear = null, failure = null, path = [], floor = 40 } = {}) {
  const pensionBreak = breakYear != null && failure === 'pension';
  const charts = [
    { id: 'debt', title: 'Deuda pública', variables: ['deuda_pct_pib'], mark: breakYear != null && !pensionBreak },
    ...decidingCharts(breakYear, failure, path),
    { id: 'gap', title: 'Lo que falta para pensiones y cotización que va al fondo', variables: ['falta_pensiones_pct_pib', 'coste_transicion_pct_pib'] },
    { id: 'ratio', title: 'Pensión media frente al salario efectivo',
      variables: ['pension_sobre_salario'], mark: pensionBreak, deciding: pensionBreak,
      threshold: pensionBreak ? { value: floor, label: `mínimo de suficiencia (${num(floor, 12)} %)` } : null },
    { id: 'spending', title: 'Gasto público en pensiones', variables: ['gasto_pensiones_publicas_pct_pib'] }
  ];
  if ((result?.years ?? []).some(y => y.fundedAssetsGDP > 0)) charts.push({ id: 'fund', title: 'Fondos de capitalización', variables: ['fondos_pct_pib'] });
  return charts;
}

function decidingCharts(breakYear, failure, path) {
  if (breakYear == null || failure !== 'debt') return [];
  // 2.2.0 (Mesa 006): a debt break is read on the interest per 100 of revenue, against the verdict's threshold.
  return [{ id: 'cash-interest', title: 'Intereses por cada 100 € que entran', axis: '€ por cada 100 € de ingresos', mark: true, deciding: true,
    points: path.filter(p => p.year >= BASE_YEAR && p.year <= END_YEAR).map(p => [p.year, Number.isFinite(p.cash?.interestPer100) ? p.cash.interestPer100 : null]),
    threshold: { value: CASH_STRESS_INTEREST_PER_100, label: `umbral del veredicto (${num(CASH_STRESS_INTEREST_PER_100)})` } }];
}

// A value as the console shows it: in words when the control says so (a plan of cuts reads «Un plan propio»), a
// stored value that no option holds as «Otro valor (…)», and numbers with the decimals they carry.
function valueText(row, config, other) {
  const c = row.control;
  if (!c) return { value: fixedText(row.entry, config), unit: '' };
  const v = c.read(config, other);
  if (c.format) return { value: c.format(v, config), unit: '' };
  if (c.type === 'choice' && !c.options.some(([value]) => choiceMatches(value, v))) return { value: `Otro valor (${typeof v === 'number' ? settingNumber(v) : String(v ?? '')})`, unit: '' };
  return { value: shown(row, config, other), unit: row.unit };
}

// The mix has no box in the chapters (it is set in «Límites y mezcla»): it is compared here, part by part.
const MIX_PARTS = [['payg', 'Reparto'], ['ndc', 'Nocionales'], ['funded', 'Fondo']];
function mixText(config, mix) {
  const { fields, values, mode } = mixEditor(config, mix);
  const split = MIX_PARTS.slice(0, fields.length).map(([k, label]) => `${label} ${settingNumber(scaledSetting(values[k]))} %`).join(' · ');
  return fields.length === 2 ? `Parte pública · ${split}${mode === 'fallback' ? ' (sin pesos públicos guardados)' : ''}` : split;
}

// Exposure is measured just before each exchange. Closing bonds and the state's
// debt reduction use different bases and cannot replace the fund's own ledger.
function exchangeTable(list, result, captive) {
  const amount = v => Number.isFinite(v) ? numAtThreshold(v / 1e6, 2, 0) : '—';
  const columns = ['Año', 'Fondo inicial', 'Exposición efectiva (%)', 'Capital expuesto', 'Nominal cancelado', 'Por quita', 'Por condiciones', 'Pérdida total'];
  const rows = list.map(({ year }) => {
    const point = at(result, year);
    const loss = point?.creditorFundLoss;
    const opening = loss?.openingFundedAssetsReal;
    const share = loss?.effectiveShare;
    const effective = opening > 0 && Number.isFinite(share)
      ? numAtThreshold(scaledSetting(share), 2, [0, 100]) + (loss.capped ? ' (tope)' : '') : '—';
    return [String(year), amount(opening), effective, amount(opening * share), amount(loss?.principalWrittenOffReal),
      amount(point?.fundedHaircutLoss), amount(point?.fundedTermsLoss), amount(point?.fundedRestructuringLoss)];
  });
  const basis = captive
    ? 'La cartera cautiva conserva el porcentaje solicitado como ajuste. En la práctica invierte todo lo posible en bonos del Estado hasta su principal pendiente. El resto queda en efectivo. Solo la quita reduce el fondo al firmar. Los cupones posteriores se liquidan cada semestre.'
    : 'Se aplica el porcentaje solicitado hasta el valor de mercado de la deuda disponible. La quita se valora al precio anterior al canje. El nuevo plazo y cupón solo afectan a la parte que queda.';
  return { columns, rows, title: 'Efecto del acuerdo en el fondo',
    note: `Importes en millones de euros de 2026. La exposición se mide sobre el fondo antes del acuerdo. «Tope» indica que la deuda disponible limita el capital expuesto. Sin fondo, el porcentaje carece de base. ${basis} La pérdida total suma «Por quita» y «Por condiciones». El nominal cancelado informa del principal extinguido y queda fuera de esa suma. Una pérdida negativa representa una ganancia.` };
}

// The years in which a dated measure starts, with its fields as a table row.
function calendarTable(spec, list, plan, config, result) {
  const payments = spec === CALENDAR.paymentAdjustments;
  const debt = spec === CALENDAR.debtRestructurings;
  const columns = ['Año', ...spec.fields.map(f => {
    if (f.key === 'fundedSovereignShare') return 'Exposición solicitada (%)';
    return f.unit ? `${f.label} (${f.unit.trim()})` : f.label;
  })];
  if (payments) columns.push('Destino del ahorro');
  const rows = list.map(row => {
    const cells = [String(row.year), ...spec.fields.map(f => f.key === 'irpfPensionShare' && row.year === 2027 && row.irpfExtraPoints && row[f.key] == null
      ? 'Regla fija anterior' : settingNumber(scaledSetting(row[f.key] ?? 0, f.scale ?? 1)))];
    if (payments) cells.push(plan?.route && !plan.annual ? 'Porcentaje fijo anterior'
      : !row.otherSpendingCut ? '—' : row.routeSavings ? 'A pensiones cada año' : 'Sin traspaso');
    return cells;
  });
  if (debt) return { columns, rows,
    note: 'Cada acuerdo se aplica una sola vez a la deuda viva al comienzo de ese año. El nuevo interés y el plazo rigen para la deuda canjeada que siga en circulación. Las emisiones posteriores tienen sus propias condiciones.',
    exchange: exchangeTable(list, result, config.capitalizationStyle === 'sovereign-captive') };
  return { columns, rows };
}

function scenarioAssumptions(config, verdict, system, hasFund, row, result, limits) {
  const list = [
    { title: 'El punto de partida', text: system === 'retro1985'
      ? `El cambio empieza en 1985. El saldo inicial del fondo es cero y la situación de 2026 se reconstruye con supuestos históricos. De 1985 a 2025 el recorte de otros gastos es del ${numAtThreshold((config.retroOtherSpendingCut ?? 0) * 100, 2, [0, 100])} % de la parte recortable, también en el control. Las medidas del calendario empiezan como pronto en 2027.`
      : 'La apertura de 2026 combina datos publicados y estimaciones. Las nuevas reglas se aplican desde 2027.' },
    ...(system === 'retro1985' ? historicalFinancing(result, limits) : []),
    { title: 'La cotización', text: `El tipo ordinario elegido es el ${num(config.contributionRate * 100, 2)} % del salario. Solo una parte corresponde a jubilación. Las cuotas que van al fondo dejan de financiar las pensiones públicas en curso.` },
    ...worldAssumptions(config, row)
  ];
  if (config.automationSchedule || config.aiAutomationShare || config.robotAutomationShare || config.publicAdminAutomationShare) {
    list.push(...automationAssumptions(config));
  }
  if (hasFund) list.push({ title: 'Los mercados', text: marketAssumption(config, row) });
  const clauseYear = verdict?.journey?.closingClauseYear ?? null;
  // The retrospective already explains the extra MEI on each of its two paths.
  if (system !== 'retro1985') list.push({ title: 'El freno de 2023', text: closingClauseApplies(config)
    ? `Está encendido con lectura ${config.closingClause === 'strict' ? 'estricta, sin transferencias' : 'AIReF'}. Solo cuenta la parte pública de los cambios en las cotizaciones. Sube el MEI si el gasto neto en pensiones pasa del 13,3 % del PIB. ${clauseYear ? `Salta en ${clauseYear}.` : 'En este escenario no llega a saltar.'}${clauseRevenueNote(result)}`
    : `Está apagado en este escenario. Lectura guardada ${config.closingClause.endsWith('strict') ? 'estricta' : 'AIReF'}.` });
  return list;
}

// The configurable request and haircut clocks are distinct from the fixed
// cash-stress verdict. They are read from the same run as the event dates.
function crisisTimings(verdict) {
  const cm = verdict.journey.collapseMilestones;
  const { bailoutYears, restructuringYears, noRescue } = cm.narrative.rules;
  const years = n => `${n} ${n === 1 ? 'año' : 'años'}`;
  const noAid = noRescue
    ? ' En el camino sin rescate se supone impago al año siguiente, salvo que haya recaudación adicional, ahorro efectivo o reestructuración de deuda viva en el año de solicitud.' : '';
  return `La solicitud por tensión de caja exige ${years(bailoutYears)} de tensión continuada con intereses por encima de ${CASH_STRESS_INTEREST_PER_100} € por cada 100 € de ingresos y deuda creciente, y al menos ${years(cm.risk.options.stabilisationYears)} de subida continuada de la deuda en años de ingresos. La quita se supone tras ${years(restructuringYears)} más de tensión continuada desde la concesión.${noAid}`;
}

const LIMIT_BY_BREACH = { debt: 'maxDebtGDP', pensionGap: 'maxPensionGapGDP', adequacy: 'minReplacementRate' };

/**
 * @param {{ config: object, limits?: object, selectedYear?: number }} state  the console's scenario
 * @param {object} result  its run (simulate)
 * @param {{ name?: string|null, link?: string|null }} [options]  its saved name, and the link that reopens it
 */
export function buildScenarioReport(state, result, { name = null, link = null } = {}) {
  const config = state.config;
  const limits = state.limits ?? DEFAULT_LIMITS;
  const ownLimits = LIMIT_FIELDS.some(f => limits[f.key] !== DEFAULT_LIMITS[f.key]);
  const verdict = computeVerdict(result, { config, limits });
  const light = sustainabilityLight(verdict, riskPathOf(verdict));
  const breakYear = light?.state === 'breaks' ? light.breakYear ?? null : null;
  const bailoutYear = verdict?.bailoutYear ?? null, restructuringYear = verdict?.restructuringYear ?? null, defaultYear = verdict?.defaultYear ?? null;
  const rescueRequestYear = verdict?.rescueRequestYear ?? null;
  const appliedHaircutYears = (verdict?.appliedHaircuts ?? []).map(h => h.year);
  const premium = verdict?.premiumTimeline;
  const selectedYear = state.selectedYear ?? 2050;
  const system = activeSystemKey(config);
  const systemName = scenarioSystemName(config).replace(/^[^\p{L}]+/u, '');
  const years = reportYears(selectedYear, breakYear, rescueRequestYear, bailoutYear, restructuringYear, defaultYear,
    premium?.firstChargeYear, premium?.requestYear, premium?.grantYear, premium?.exclusionYear, ...appliedHaircutYears);
  const payable = r => payablePensionAnnual(r, verdict, result.config ?? config, result.years) / 12;
  // Grant, payment under the calendar and illustrative rescue are separate.
  const promised = r => promisedPensionAnnual(r) / 12;
  const told = Number(config.narrativeMilestones) === 1;

  // 1 · The yearly table (the console's columns).
  const rows = years.map(year => {
    const r = at(result, year);
    if (!r) return null;
    const income = retirementIncome(r);
    return { year, debtYears: r.totalPublicRevenue > 0 ? r.debt / r.totalPublicRevenue : null, interestPer100: r.totalPublicRevenue > 0 ? r.interest / r.totalPublicRevenue * 100 : null, debtGDP: r.debtGDP, deficitGDP: -r.stateBalanceGDP, pensionMonthly: promised(r), payableMonthly: payable(r),
      paidPensionMonthly: income.pensionMonthly, replacementPct: income.pensionPct,
      gapGDP: r.pensionGapGDP, interestGDP: r.interest / r.gdp * 100,
      fundGDP: r.fundedAssetsGDP ?? null, pensionSpendingGDP: r.publicPensionSpendingGDP,
      consulted: year === selectedYear, broken: breakYear !== null && year >= breakYear };
  }).filter(Boolean);
  const payableDiffers = told && rows.some(r => Math.abs(r.payableMonthly - r.paidPensionMonthly) >= .005);

  // 2 · Who pays the public pensions, and which pensions are paid (% of GDP; the station's figures are nominal).
  const funding = years.map(year => {
    const r = at(result, year), pf = stationAt(verdict, year)?.pensionFunding;
    if (!r || !pf) return null;
    const gdpNominal = r.gdp * (r.priceIndex ?? 1) / 100;
    const g = v => r.gdp > 0 ? v / r.gdp * 100 : null;
    return { year, surplus: r.pensionGapGDP < 0, cost: pf.cost / gdpNominal, contributions: pf.contributionsAndMutuas / gdpNominal,
      taxAllocation: g(r.pensionTaxTransfer), taxes: pf.taxes / gdpNominal, taxesExcess: pf.excess.taxes / gdpNominal,
      missing: pf.missing / gdpNominal, transition: r.transitionContributionsGDP ?? 0,
      legacy: g(r.legacyBenefits), payg: g(r.paygBenefits), ndc: g(r.ndcBenefits), other: g(r.otherPensionBenefits), funded: g(r.fundedBenefits) };
  }).filter(Boolean);

  // 3 · The State's accounts.
  const accounts = years.map(year => {
    const r = at(result, year), vars = stationAt(verdict, year)?.risk?.vars ?? {};
    if (!r || !(r.gdp > 0)) return null;
    return { year, revenue: r.totalPublicRevenue / r.gdp * 100, spending: r.totalPublicSpending / r.gdp * 100,
      primary: r.primaryBalance / r.gdp * 100, balance: r.stateBalance / r.gdp * 100, interest: r.interest / r.gdp * 100,
      financingNeeds: vars.grossFinancingNeeds ?? null, premiumDebt: r.riskPremiumDebtSnowballGDP ?? null, debt: r.debtGDP };
  }).filter(Boolean);

  // 4 · Why it breaks (or what warns when it holds): the indicators that fire, the edge, the rule, what follows.
  const riskYear = breakYear ?? verdict?.highRiskYear ?? verdict?.moderateRiskYear ?? null;
  const cashYears = light?.failure === 'debt' ? riskPathOf(verdict)
    .filter(p => p.year >= breakYear && p.year < breakYear + CASH_STRESS_YEARS)
    .map(p => ({ year: p.year, interest: p.cash.interestPer100, debtYears: p.cash.debtYears })) : [];
  const why = {
    year: riskYear,
    failure: light?.failure ?? null,
    floor: (config.pensionAdequacyFloor ?? 0.4) * 100,
    cashYears,
    edge: verdict?.edge ? { year: verdict.edge.year, label: verdict.edge.label, gap: verdict.edge.gap, unit: verdict.edge.unit } : null,
    rule: light?.technical ?? '',
    aftermath: { rescueRequestYear, bailoutYear, restructuringYear, defaultYear, premiumSummary: verdict?.premiumSummary ?? '',
      freezeYears: config.payablePensionFreezeYears ?? PAYABLE_PENSION_DEFAULTS.payablePensionFreezeYears,
      cut: config.payablePensionCut ?? PAYABLE_PENSION_DEFAULTS.payablePensionCut },
    pensionInsufficientYear: verdict?.pensionInsufficientYear ?? null
  };

  // 5 · When help is needed: the dated milestones of the run, in order. «(S)» marks the simulator's own assumptions.
  const j = verdict?.journey ?? {};
  const outside = firstOutsideYear(result, limits);
  const breaches = outside ? stationAt(verdict, outside)?.breaches ?? {} : {};
  const crossed = Object.entries(breaches).filter(([, b]) => b).map(([k]) => LIMIT_FIELDS.find(f => f.key === LIMIT_BY_BREACH[k])?.label).filter(Boolean);
  const opening = result.years[0];
  const firstDeficit = result.years.find(r => r.stateBalanceGDP < 0);
  const period = opening?.retro1985 ? ` desde ${opening.year}` : '';
  const openingNote = opening?.debtAdded == null && opening?.cashUsed == null
    ? ' La apertura no desglosa cómo se financia.' : '';
  const milestones = [
    [result.summary?.firstGapYear, 'Primer año en que falta dinero para pensiones, después de cotizaciones e impuestos asignados'],
    [firstDeficit?.year, firstDeficit === opening ? `El Estado ya tiene déficit en el año de partida.${openingNote}`
      : 'Primer déficit público del periodo'],
    [j.firstFundingYear, `Primera emisión de deuda adicional${period} para cubrir necesidades de financiación`],
    [j.firstRefinancingYear, `Primera refinanciación de deuda que vence${period}`],
    [j.snowballYear, 'El interés medio de la deuda supera el crecimiento de la economía en este ejercicio'],
    [j.firstRiskPremiumQuoteYear !== j.firstRiskPremiumYear ? j.firstRiskPremiumQuoteYear : null,
      'El tipo teórico incluye un recargo de riesgo. Sin emisión ni refinanciación ese año, el recargo no genera intereses.'],
    [j.firstRiskPremiumYear, `Primera emisión o refinanciación con recargo adicional de riesgo sobre el tipo base${period}`],
    [verdict?.moderateRiskYear !== verdict?.highRiskYear ? verdict?.moderateRiskYear : null, 'Riesgo fiscal moderado'],
    [verdict?.highRiskYear !== breakYear ? verdict?.highRiskYear : null, 'Riesgo fiscal alto'],
    [breakYear, 'No aguanta'],
    ...appliedHaircutYears.map(year => [year, 'Quita aplicada a la deuda en el calendario']),
    [rescueRequestYear, 'Solicitud de rescate por tensión de caja (hipótesis)'],
    [bailoutYear, 'Rescate concedido por tensión de caja (hipótesis de pensión pagable)'],
    [premium?.firstQuoteYear !== premium?.firstChargeYear ? premium?.firstQuoteYear : null,
      'La prima por crisis figura en el tipo teórico. Ese año no hay emisiones ni refinanciaciones a las que aplicarla.'],
    [premium?.firstChargeYear, 'Primera aplicación de la prima por crisis a emisiones o refinanciaciones'],
    [premium?.requestYear, premium?.grantYear
      ? 'Rescate concedido según la regla europea que regula la prima por crisis'
      : 'Solicitud sin concesión según la regla europea que regula la prima por crisis'],
    [premium?.exclusionYear, 'Desde este año se excluye la prima por crisis de las nuevas emisiones y refinanciaciones'],
    [restructuringYear, 'Quita de la deuda (supuesto del simulador)'],
    [defaultYear, 'Impago (supuesto del simulador)'],
    [j.closingClauseYear, 'Salta el freno de 2023: sube el MEI'],
    [verdict?.pensionInsufficientYear, `La pensión media cobrada baja del ${num(why.floor, 12)} % del salario efectivo por persona`],
    [outside, `Sale de ${ownLimits ? 'tus límites' : 'los límites de partida'}${crossed.length ? `: ${crossed.join(', ').toLowerCase()}` : ''}`]
  ].filter(([y]) => inYears(y)).map(([year, label]) => ({ year, label })).sort((a, b) => a.year - b.year);

  // 6 · What the reader changed: against today's rules with the chosen system in its standard form (as the console
  // counts it). A changed setting that does nothing with this scenario says so (1.88 measured them).
  const baseline = originWithSystem(config, DEFAULT_CONFIG);
  const legacyAutomation = ['aiAutomationShare', 'robotAutomationShare', 'publicAdminAutomationShare', 'automationTargetYear'];
  const hasAutomationEdit = config.automationSchedule || legacyAutomation.some(key => config[key] !== baseline[key]);
  const changes = SETTINGS_CHAPTERS.map(chapter => {
    const items = ROWS.filter(r => r.entry.chapter === chapter.id && r.entry.key !== 'system' && rowChanged(r, config, baseline)).map(r => {
      const now = valueText(r, config, baseline), start = valueText(r, baseline, config);
      return { name: r.entry.name, value: now.value, start: start.value, unit: now.unit,
        inert: !settingActsOn(r.entry.key, config) || settingWaits(r.entry.key, config, result) };
    });
    if (chapter.id === 'automation' && hasAutomationEdit) {
      items.push({ name: 'Senda de automatización', value: config.automationSchedule?.mode === 'milestones' ? 'Por hitos en Calendario' : 'Continua en Automatización e IA',
        start: 'Sin automatización adicional', unit: '', inert: false });
    }
    return { chapter: `${chapter.number} ${chapter.title}`, items };
  }).filter(c => c.items.length);
  const mixChanged = MIX_PARTS.some(([k]) => config.mix?.[k] !== baseline.mix?.[k]);
  const mix = mixChanged ? { value: mixText(config, config.mix), start: mixText(config, baseline.mix),
    inert: !settingActsOn('mix', config) || settingWaits('mix', config, result) } : null;
  const calendars = Object.entries(CALENDAR).filter(([key]) => (config[key] ?? []).length)
    .map(([key, spec]) => ({ title: spec.title, ...calendarTable(spec, config[key], state.budgetPlan, config, result) }));
  const limitChanges = LIMIT_FIELDS.filter(f => limits[f.key] !== DEFAULT_LIMITS[f.key]).map(f => {
    const unit = f.key === 'minReplacementRate' ? '% del salario efectivo por persona' : f.unit;
    return { name: f.label, value: `${limitNumber(limits[f.key])} ${unit}`, start: `${limitNumber(DEFAULT_LIMITS[f.key])} ${unit}` };
  });
  const unchanged = !changes.length && !mix && !calendars.length && !limitChanges.length;

  // 7 · The headline: one consulted year for every figure, the payable pension when it differs.
  const sel = at(result, selectedYear);
  const pensionNow = sel ? promised(sel) : null, payableNow = sel ? payable(sel) : null;
  const income = retirementIncome(sel);
  const incomeRate = percentUnderFloor(income.pensionPct, 1, [limits.minReplacementRate, why.floor]);
  const paidNow = income.pensionMonthly;
  const amount = v => Number.isFinite(v) ? `${num(v, 2)} €/mes de 2026` : '—';
  const gap = sel?.pensionGapGDP;
  const facts = [
    [`Deuda pública en ${selectedYear}`, pctGDP(sel?.debtGDP, 0, limits.maxDebtGDP)],
    selectedYear === END_YEAR ? ['Deuda pública en 2050', pctGDP(at(result, 2050)?.debtGDP, 0, limits.maxDebtGDP)] : [`Deuda pública en ${END_YEAR}`, pctGDP(at(result, END_YEAR)?.debtGDP, 0, limits.maxDebtGDP)],
    gap < 0 ? [`Superávit de pensiones en ${selectedYear}`, pctGDP(-gap, 1)]
      : [`Lo que falta para pensiones en ${selectedYear}`, pctGDP(gap, 1, limits.maxPensionGapGDP)],
    [`Pensión media cobrada en ${selectedYear}`, amount(paidNow)],
    ...(Math.abs(pensionNow - paidNow) >= .005 ? [['Prometida antes de los recortes', amount(pensionNow)]] : []),
    ...(told && Math.abs(payableNow - paidNow) >= .005 ? [['Pagable en la hipótesis de rescate o impago', amount(payableNow)]] : []),
    [`Pensión cobrada / salario efectivo por persona en ${selectedYear}`, `${incomeRate} (tu mínimo es ${limitNumber(limits.minReplacementRate)} %)`]
  ];

  const hasFund = result.years.some(y => y.fundedAssets > 0 || y.fundedContributions > 0 || y.fundedExtraContributions > 0);
  // The verdict's rules with this scenario's values (several are settings of chapter 7 or 4).
  const freeze = config.payablePensionFreezeYears ?? PAYABLE_PENSION_DEFAULTS.payablePensionFreezeYears;
  const cut = config.payablePensionCut ?? PAYABLE_PENSION_DEFAULTS.payablePensionCut;
  const VALUES = {
    'rescate-quita-impago': told ? crisisTimings(verdict) : '',
    'suficiencia-pension': `Pensión cobrada de al menos el ${num(why.floor, 12)} % del salario efectivo por persona`,
    'pension-pagable': `${freeze ? `Desde el rescate o el impago se suspenden las subidas nominales de las pensiones públicas en curso durante ${freeze} ${freeze === 1 ? 'año' : 'años'}` : 'Se mantiene la revalorización elegida'}${cut ? ` y un ${numAtThreshold(cut * 100, 12, 0)} % menos de la parte pública desde la quita hipotética o el impago` : ''}`
  };
  const NAMES = { 'pension-pagable': 'Pensión pagable desde el rescate o el impago' };
  const pick = ids => ASSUMPTIONS.filter(a => ids.includes(a.id)).map(a => ({ name: NAMES[a.id] ?? a.name, value: VALUES[a.id] ?? a.value, kinds: a.kinds.map(k => ASSUMPTION_KINDS[k]) }));
  return {
    name, system, systemName, selectedYear, link,
    verdict: { state: light?.state ?? null, headline: light?.headline ?? '', why: light?.why ?? '', breakYear },
    // What breaks, why and how it reaches the pensions (1.95; src/domain/break-story.js); null when it holds.
    story: breakStory({ verdict, light, result, config }),
    facts, rows, payableDiffers, paidLabel: told ? 'Pagable' : 'Pagada', told, funding, limitValues: limits, accounts, why, milestones,
    changes, mix, calendars, limits: limitChanges, unchanged,
    assumptions: scenarioAssumptions(config, verdict, system, hasFund, sel, result, limits),
    systemText: systemDescription(config, sel, hasFund),
    // The rescue and the payable pension only when the reader asked for them (1.96).
    verdictAssumptions: pick(['contexto-fiscal', 'coste-intereses', 'se-rompe', ...(told ? ['rescate-quita-impago'] : []), 'suficiencia-pension', ...(told ? ['pension-pagable'] : [])]),
    charts: reportCharts(result, { breakYear, failure: light?.failure ?? null, path: riskPathOf(verdict), floor: why.floor }), chartMarks: [breakYear && { year: breakYear, label: 'No aguanta' }].filter(Boolean)
  };
}
