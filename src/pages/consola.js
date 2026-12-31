import { mountAutomation, openAutomation } from './automation-dialog.js';
import { portfolioChoices, extraConfig, chargedFee } from '../shared/fund-rules.js';
import { pooledExtra, pooledPrincipal } from '../shared/fund-rules.js';
// La consola: la única página de Pensiones Lab 3. Todos los ajustes del motor en una tabla, y el resultado
// siempre a la vista (veredicto, cifras del año, cuatro gráficos, tabla por años o todos los sistemas).
// Herramienta de trabajo de escritorio: sin cabecera de sitio, sin glosario, sin Modo experto, sin recorridos.
// Viene de src/pages/consola.js de pensiones_lab_2 1.64.0 (docs/DECISIONES.md).
import { CASH_STRESS_INTEREST_PER_100, CASH_STRESS_YEARS, INTEREST_REFERENCE, describeCashStress, interestPer100, debtYearsOfRevenue, spendingPer100, grossNeedPer100 } from '../shared/cash-stress.js';
import { getState, subscribe, updateScenario, replaceConfig, readCurrentState,
  getSavedCustomScenarios, saveCustomScenario, loadCustomScenario, deleteCustomScenario,
  originalNotice, storedOriginals, originalFile, exportSavedScenarios, importSavedScenarios, savedLibraryNotice, stateSaveFailed, stateStorageNotice } from '../shared/scenario-store.js';
import { DEFAULT_CONFIG, BASE_YEAR, END_YEAR, validateConfig } from '../shared/default-config.js';
import { SETTINGS_CATALOG, SETTINGS_CHAPTERS, SETTING_GROUPS, searchCatalog } from '../shared/settings-catalog.js';
import { automationAgendaHtml, editAutomationAgenda } from '../views/automation-agenda.js';
import { settingsPatch, choiceMatches } from '../shared/settings-panel.js';
import { PANEL, ROWS, shown, fixedText, readConsoleNumber, rowChanged, splitRows, FOLDS, foldTitle, calculatingText, transitionTiming } from '../shared/console-rows.js';
import { configErrorText } from '../shared/config-error-text.js';
import { bindScenario } from '../shared/page-helpers.js';
import { simulateAsync } from '../shared/sim-client.js';
import { computeVerdict } from '../domain/verdict.js';
import { historicalFinancing } from '../domain/retrospective-notes.js';
import { describePensionFunding } from '../fiscal-display-v9.js';
import { payablePensionAnnual, promisedPensionAnnual } from '../shared/payable-pension.js';
import { hotRules, hotAttrs, hotNumber, HOT_LEGEND } from '../domain/hot-cells.js';
import { sustainabilityLight } from '../domain/sustainability-light.js';
import { retirementIncome, incomeBreakdown } from '../domain/retirement-income.js';
import { riskPathOf } from '../views/risk-strip.js';
import { breakStory, breakGloss, againstToday } from '../domain/break-story.js';
import { shownFundGDP } from '../shared/fund-shown.js';
import { actuarialRow, personAnchors, PERSONS_ANCHOR_YEAR, europeanReading, closingClauseReading, productivityReading, firstDeficitAbove, EU_DEBT_REFERENCE, EU_DEFICIT_REFERENCE, ILO_REPLACEMENT_FLOOR } from '../domain/actuarial-board.js';
import { num, numAtThreshold, numUnderFloor, percentUnderFloor, scaledSetting, settingNumber } from '../shared/number-format.js';
import { loadComparison } from '../shared/comparison-systems.js';
import { activeSystemKey, originWithSystem, isFundedTransition, scenarioSystemName, transitionGoalText, rememberSystem, systemChoice, alternativeLabel } from '../shared/scenario-labels.js';
import { settingAnswersLine } from '../shared/setting-needs.js';
import { squeezeMatches, legacySqueeze, squeezeBadge, ineffectiveSqueezeFields } from '../shared/squeeze-plan.js';
import { SQUEEZE_FIELDS, SQUEEZE_DEFAULTS, squeezePatch, squeezeShownFor, DEPARTMENTS, engineOtherCut, inferCuts, departmentSummary, departmentsPatch, legacyDepartmentsPatch, CALENDAR, CALENDAR_YEARS, calendarPatch, pendingTaxRow,
  LIMIT_FIELDS, DEFAULT_LIMITS, firstOutsideYear, mixEditor, mixPatch, RECORTABLE_TEXT } from '../domain/consola-measures.js';
import { seriesFileText, dictionaryFileText, scenarioFile, comparisonFile } from '../shared/export-files.js';
import { exportStamp } from '../shared/citation.js';
import { saveFile, handOver } from '../shared/save-file.js';
import { sharedScenario, decodeScenarioHash, siblingLabLink, SIBLING_LAB_LABEL } from '../shared/share-link.js';
import { mergeLibraryFile, LIBRARY_FILE_KIND, otherLabNames, LIBRARY_READ_ERROR } from '../shared/scenario-library.js';
import { buildModelsXlsxBytes, MAX_IMPORT_BYTES } from '../shared/excel-models-io.js';
import { quickPair, quickTrial, readQuickHash } from '../domain/quick-view.js';
import { importModel, importLimits } from '../shared/import-review.js';
import { REFERENCE_PROFILES, PROPOSAL_PROFILES, isReferenceProfile, referenceProfile, profileConfig } from '../domain/reference-profiles.js';
import { systemNotice } from '../domain/system-assumptions.js';
import { mountSiteHeader } from '../shared/site-header.js';

mountSiteHeader();

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = selector => document.querySelector(selector);
let chapter = SETTINGS_CHAPTERS[0].id;
let query = '';
const openFolds = new Set();     // pliegues abiertos: «capítulo:tipo»
// El año consultado es el del escenario guardado: guardar, abrir, exportar y recargar llevan el mismo.
const yearNow = () => getState().selectedYear;
const setYear = v => updateScenario({ selectedYear: Math.min(END_YEAR, Math.max(BASE_YEAR, Math.round(v))) });
let latest = null;               // { state, result, reference }
let failed = false;
const CUTS_KEY = 'pensiones-lab:consola-partidas';
const errors = new Map();        // clave -> texto del último valor rechazado
const past = [], future = [];    // deshacer y rehacer: configuraciones enteras
let systemPreferences = {};       // solo durante la edición de este escenario, en enlaces comparativos, fuera del almacén

function renderLedgerDetails(row, config) {
  const money = n => Number.isFinite(n) ? num(n / 1e6, 2) + ' M€' : '—';
  const euro = n => Number.isFinite(n) ? num(n, 2) + ' €' : '—';
  const debt = $('[data-cx-debt]');
  debt.hidden = false;
  debt.querySelector('div').innerHTML = `
    <p><strong>${row.year} · Euros de 2026.</strong> PIB real de ${money(row.gdp)}. Base del gasto sin adaptación de ${money(row.spendingReferenceGDP)} y aplicada de ${money(row.spendingGDP)} con adaptación del ${num(config.spendingAdaptation * 100, 2)} %.</p>
    <p>Frente a una adaptación del 0 %, el gasto cambia directamente en <strong>${money(row.spendingOtherDelta + row.spendingPensionDelta)}</strong>. Otros gastos primarios varían en ${money(row.spendingOtherDelta)} y otras pensiones en ${money(row.spendingPensionDelta)}. Se mantienen el PIB y las medidas del año.</p>
    <p>Las otras pensiones suman ${money(row.otherPensionBenefits)}. El freno tiene en cuenta el gasto público en pensiones y puede cambiar el MEI y las horas trabajadas. MEI del año de ${money(row.meiContributions)}, incluidos ${money(row.closingClauseContributions ?? 0)} de recargo adicional.</p>
    <p>Saldo primario de ${money(row.stateBalance + row.interest)}. Intereses del año de ${money(row.interest)} y acumulados desde 2027 de ${money(row.cumulativeInterest)} sobre toda la deuda. Parte puede pagarse con ingresos. Para ver el efecto total sobre la deuda, compara dos escenarios cambiando solo la adaptación.</p>`;
  const rent = $('[data-cx-annuity]');
  rent.hidden = !(row.fundedAssets || row.fundedBenefits || config.system === 'funded' || config.system === 'mixed' || config.fundedExtraContribution);
  if (rent.hidden) return;
  const rate = row.newAwardTechnicalRate;
  const bounds = (min,max) => min == null ? 'no estimable' : num(min,0) + (min===max ? '' : ' a '+num(max,0));
  const count = v => Number.isFinite(v) ? num(v, 0) : 'no estimable';
  const extraPortfolio = extraConfig(config);
  rent.querySelector('div').innerHTML = `
    <p><strong>${row.year} · Euros de 2026.</strong> ${rate == null ? 'Sin capital convertido en renta en las nuevas altas.' :
      `Por alta de jubilación, capital medio de ${euro(row.newAwardFundedCapitalPerRetiree)} y renta inicial del fondo de ${euro(row.newAwardAnnuityAnnual)} al año. Tasa técnica ${config.independentAnnuity ? 'independiente' : 'vinculada a la cartera'} del ${num(rate * 100, 3)} %, ponderada por capital.`}</p>
    ${row.salaryBands ? `<p>Suelo de ${euro(row.salaryBands.floorReal)}. El ${num(row.salaryBands.eligibleRG * 100, 2)} % de la base topada del Régimen General supera el suelo. Peso del régimen en la cuota ordinaria de ${num(row.salaryBands.rg * 100, 2)} %. Al fondo llega el ${num(row.effectiveFundedWeight * 100, 2)} % de la cuota total de jubilación. Los centiles no identifican a los titulares individuales. Con capital al alta · ${bounds(row.awardMin,row.awardMax)}. Jubilados que cobran · ${bounds(row.recipientMin,row.recipientMax)}.${row.fundedAwards === 0 ? ' Sin participantes entre las altas.' : ''}</p>` :
      `<p>Altas con capital positivo · ${num(row.fundedAwards, 0)} de ${num(row.newRetirementAwards, 0)} (${row.fundedAwardCoverage == null ? 'sin altas' : num(row.fundedAwardCoverage * 100, 2) + ' %'}). Entre ellas, capital medio de ${euro(row.capitalPerFundedAward)} y renta inicial de ${euro(row.annuityPerFundedAward)} al año. Jubilados que cobran del fondo · ${num(row.fundedRecipients, 0)} de ${num(row.retirees, 0)} en media semestral (${row.fundedRecipientCoverage == null ? 'sin jubilados' : num(row.fundedRecipientCoverage * 100, 2) + ' %'}).</p>`}
    <p>Altas con saldo ordinario · ${count(row.ordinaryAwards)}. Con ahorro adicional · ${count(row.extraAwards)}. Perceptores en media semestral · ${count(row.ordinaryRecipients)} del ordinario y ${count(row.extraRecipients)} del adicional. Una persona puede aparecer en ambos.</p>
    ${extraPortfolio ? `<p>Inversión adicional · ${portfolioChoices[config.extraPortfolio]}. Comisión aplicada del ${num(100 * chargedFee(extraPortfolio), 3)} %.</p>` : ''}
    <p>Fondo ordinario · saldo de ${money(row.fundedAssets - row.extraFundedAssets)}, reservas de jubilados de ${money(row.retiredFundedAssets - row.extraRetiredAssets)} y pagos de ${money(row.fundedBenefits - row.extraBenefits)}. Antes de jubilarse, ${pooledPrincipal(config) ? 'redistribución en la generación' : 'herencia individual'}.</p>
    ${config.fundedExtraContribution ? `<p>Ahorro adicional · aportado este año ${money(row.fundedExtraContributions)}, rendimiento ${money(row.extraInvestmentReturn)}, saldo ${money(row.extraFundedAssets)}, reservas de jubilados ${money(row.extraRetiredAssets)} y pagos ${money(row.extraBenefits)}. Antes de jubilarse, ${pooledExtra(config) ? 'redistribución de ' + money(row.extraPooled) : 'herencias de ' + money(row.extraBequests)}. Estas cifras ya están en el total.</p>` : ''}
    <p>Resultado neto de inversión del fondo de ${money(row.fundedInvestmentReturn)}. Rentas pagadas de ${money(row.fundedBenefits)} y reservas de jubilados al cierre de ${money(row.retiredFundedAssets)}.</p>
    <p>Cada semestre se revisa la renta según el rendimiento frente al tipo fijado al jubilarse. Las revisiones suman ${money(row.fundedAnnualAdjustment)} sobre las rentas anualizadas de quienes sobreviven. Esta cifra ya afecta a los pagos posteriores.</p>`;
}

function systemOptions(options) {
  const current = getState().config;
  const list = options.map(([key, label]) => {
    const rules = systemPreferences[key] ?? (systemChoice(current) === key ? current : null);
    return [key, rules ? alternativeLabel(rules) : label];
  });
  if (systemPreferences.fundedTransition) list.push(['fundedTransition', alternativeLabel(systemPreferences.fundedTransition)]);
  for (const [key, rules] of Object.entries(systemPreferences)) {
    if (key.startsWith('recover-')) list.push([key, 'Recuperar ' + alternativeLabel(rules)]);
  }
  return list;
}

function hasCustomSystem(config) {
  const key = systemChoice(config);
  if (!PANEL.get('system').options.some(([value]) => value === key)) return false;
  return !sameConfig(config, { ...config, ...settingsPatch('system', key, DEFAULT_CONFIG) });
}

// Un mensaje largo (los supuestos de un perfil) va en su propia línea y se lee entero (1.98.1).
const say = text => { const status = $('[data-cx-status]'); status.textContent = text; status.classList.toggle('is-long', text.length > 120); };

// A list's options; a stored value that is not among them (from a link, a file or an older scenario) shows as
// «Otro valor (…)» instead of passing for the first option, and runs as it is until another is chosen (1.82).
function optionsHtml(options, v, encode = JSON.stringify, currentLabel = null) {
  const matched = options.some(([value]) => choiceMatches(value, v));
  const other = matched ? '' : `<option value="" selected disabled>${currentLabel ? esc(currentLabel) : `Otro valor (${esc(typeof v === 'number' ? settingNumber(v) : String(v ?? ''))})`}</option>`;
  return other + options.map(([value, label]) => `<option value="${esc(encode(value))}"${matched && choiceMatches(value, v) ? ' selected' : ''}>${esc(label)}</option>`).join('');
}
// Same configuration whatever the order of its keys: validateConfig reorders them.
const stable = v => Array.isArray(v) ? v.map(stable) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, stable(v[k])])) : v;
const sameConfig = (a, b) => JSON.stringify(stable(a)) === JSON.stringify(stable(b));
const TODAY_CONFIG = validateConfig(DEFAULT_CONFIG);

// Preserve the arrow step on its grid. Off-grid values are valid numbers too.
function boxStep(value, { min, step }) {
  if (value === '') return step;
  const ticks = (value - min) / step;
  return Math.abs(ticks - Math.round(ticks)) < 1e-9 ? step : 'any';
}

const ABOVE_MAX_WHERE = { paymentAdjustments: 'Se cambia en la pestaña «Partidas del Estado» o en «Calendario».' };
function inputHtml(row, config) {
  const { key } = row.entry, c = row.control;
  const id = `cx-${key}`;
  if (key === 'closingClause') {
    const mode = config.closingClause.endsWith('strict') ? 'strict' : 'airef';
    return `<input type="checkbox" id="${id}" data-key="${key}"${c.read(config) ? ' checked' : ''}>
      <select aria-label="Lectura del freno de 2023" data-key="clauseReading">${optionsHtml([['airef','AIReF'],['strict','Estricta, sin transferencias']], mode)}</select>`;
  }
  if (c.type === 'toggle') return `<input type="checkbox" id="${id}" data-key="${key}"${c.read(config) ? ' checked' : ''}>`;
  if (key === 'system') {
    const help = isFundedTransition(config) ? `<small class="cx-why">${esc(transitionGoalText(config))}</small>` : '';
    const options = optionsHtml(systemOptions(c.options), c.read(config), JSON.stringify, scenarioSystemName(config));
    const reset = hasCustomSystem(config)
      ? '<button type="button" data-reset-system title="Recupera solo la plantilla de este sistema. Puedes deshacerlo.">Restablecer sistema</button>' : '';
    return `<select id="${id}" data-key="${key}">${options}</select>${help}${reset}`;
  }
  if (key === 'transitionTargetFunded' && isFundedTransition(config)) return `<output id="${id}">${esc(transitionGoalText(config))}</output>`;
  if (c.type === 'choice') {
    const timing = key === 'transitionMode' ? transitionTiming(config) : '';
    const description = timing ? ` aria-describedby="${id}-timing"` : '';
    return `<select id="${id}" data-key="${key}"${description}>${optionsHtml(c.options, c.read(config))}</select>${timing ? `<small id="${id}-timing" class="cx-why">${esc(timing)}</small>` : ''}`;
  }
  // A value the box cannot hold (a plan of the Calendario read as −1) is shown in words; it is changed there.
  const value = c.read(config);
  if (c.format && Number.isFinite(c.min) && value < c.min) return `<span class="cx-fixed" title="Se cambia en la pestaña «Calendario».">${esc(c.format(value, config))}</span>`;
  // Above the box's top (a cut written by «Partidas del Estado»): also in words, never an invalid box (audit 1.85, 17).
  if (ABOVE_MAX_WHERE[key] && c.format && value > c.max) return `<span class="cx-fixed" title="${esc(ABOVE_MAX_WHERE[key])}">${esc(c.format(value, config))}</span>`;
  const manual = key === 'pensionRevaluationRate' && config.pensionRevaluationMode === 'manual'
    ? `<small class="cx-why">${esc(c.format(value, config))}. Al editar se aplican puntos frente al IPC.</small>` : '';
  return `<input type="number" id="${id}" data-key="${key}" value="${value}" min="${c.min}" max="${c.max}" step="${boxStep(value, c)}">${manual}`;
}

// Every row against the chosen system's own standard form (src/shared/console-rows.js, rowChanged).
const isChanged = (row, config, baseline = originWithSystem(config, DEFAULT_CONFIG)) => row.entry.key === 'automationSchedule'
  ? config.automationSchedule != null || Boolean(config.aiAutomationShare || config.robotAutomationShare || config.publicAdminAutomationShare)
  : rowChanged(row, config, baseline);
// 14/12/2026 · Two storeys: the plain sentence first and, apart, the detail (they came glued, and some said the same twice).
const tipButton = (text, name, more = '') => text ? `<button type="button" class="cx-tip" data-tip="${esc(text)}"${more ? ` data-more="${esc(more)}"` : ''} aria-label="Qué es: ${esc(name)}">?</button>` : '';

// A row inside a fold stays grey: it is there to be found, and it changes nothing with this scenario.
function rowHtml(row, config, result, baseline, idle = false, why = '') {
  const { entry } = row;
  const changed = isChanged(row, config, baseline);
  const error = errors.get(entry.key);
  return `<tr class="cx-row${changed ? ' is-changed' : ''}${idle ? ' is-idle' : ''}${error ? ' is-error' : ''}"${idle ? ' title="Con este sistema o estos ajustes, no cambia nada."' : ''}>
    <th scope="row"><label${row.control ? ` for="cx-${entry.key}"` : ''}>${esc(entry.name)}</label>${why ? `<small class="cx-why">${esc(why)}</small>` : ''}${error ? `<small class="cx-error">${esc(error)}</small>` : ''}</th>
    <td class="cx-value">${row.control ? inputHtml(row, config) : `<span class="cx-fixed">${esc(fixedText(entry, config))}</span>`}</td>
    <td class="cx-unit">${esc(row.unit)}</td>
    <td class="cx-today"${row.control ? ` title="${esc(shown(row, DEFAULT_CONFIG, config))}"` : ''}>${row.control ? esc(shown(row, DEFAULT_CONFIG, config)) : ''}</td>
    <td>${tipButton(row.plain, entry.name, row.detail)}</td></tr>`;
}

// Las pestañas: los ocho capítulos del catálogo y las cuatro propias de la consola.
const OWN_TABS = [['ricos', 'Ricos y empresas'], ['partidas', 'Partidas del Estado'], ['calendario', 'Calendario'], ['limites', 'Límites y mezcla']];
// 14/12/2026 · What each chapter is about, as the first line of its tab: the catalogue's question. The third also says
// where the other taxes and cuts are, because four tabs raise a tax or cut and the readers did not know which to use.
const CHAPTER_LEAD = Object.fromEntries(SETTINGS_CHAPTERS.map(c => [c.id, c.question]));
CHAPTER_LEAD.income += ' Aquí, las subidas generales de impuestos y de cotización, y el recorte del gasto desde 2027. Ese recorte se puede repartir en «Partidas del Estado». El recorte histórico de 1985 a 2025 se fija por separado. «Ricos y empresas» sube impuestos a rentas altas y empresas, y sustituye los recargos de aquí. «Calendario» pone IVA, IRPF y recortes con fecha.';
const TABLE_HEAD = '<thead><tr><th scope="col">Ajuste</th><th scope="col">Valor</th><th scope="col">Unidad</th><th scope="col">Hoy</th><th scope="col"></th></tr></thead>';
const boxHtml = (attrs, value, f) => `<input type="number" ${attrs} value="${value}" min="${f.min}" max="${f.max}" step="${boxStep(value, f)}">`;
const ownRow = ({ label, input, unit = '', today = '', hint = '', changed = false, error = null, idle = false }) => `<tr class="cx-row${changed ? ' is-changed' : ''}${idle ? ' is-idle' : ''}${error ? ' is-error' : ''}">
    <th scope="row">${esc(label)}${error ? `<small class="cx-error">${esc(error)}</small>` : ''}</th>
    <td class="cx-value">${input}</td><td class="cx-unit">${esc(unit)}</td><td class="cx-today">${esc(today)}</td><td>${tipButton(hint, label)}</td></tr>`;
const note = text => `<p class="cx-note">${esc(text)}</p>`;

// An old copy can carry the effective taxes without the inputs behind them.
const squeezeShown = config => squeezeShownFor(config, getState().squeezePlan);
function effectiveTaxes(config) {
  const number = v => (v * 100).toLocaleString('es-ES', { maximumSignificantDigits: 9 });
  const pct = v => number(v) + ' %';
  const tax = config.fiscalRescues.find(r => r.year === 2027);
  const calendar = tax ? 'En 2027, IRPF adicional de ' + number(tax.irpfExtraPoints) + ' puntos desde '
    + tax.irpfThreshold.toLocaleString('es-ES') + ' € e IVA general, reducido y superreducido de '
    + [tax.vatGeneralRate, tax.vatReducedRate, tax.vatSuperReducedRate].map(pct).join(' / ') + '.'
    : 'Sin medida fiscal en 2027.';
  return 'Cotización del ' + pct(config.contributionRate) + '. Recargos de IRPF, IVA y otros tributos de '
    + [config.irpfSurcharge, config.vatSurcharge, config.otherTaxSurcharge].map(pct).join(' / ')
    + '. Pérdida por respuesta al impuesto sobre el trabajo del ' + pct(config.lafferSelfFinancing)
    + ' y cotización exenta de esa respuesta de ' + number(config.lafferExemptContribution) + ' puntos. ' + calendar;
}
const lacksBreakdown = config => !getState().squeezePlan?.mode && !squeezeMatches(config, SQUEEZE_DEFAULTS);
function confirmSqueeze(config) {
  return !lacksBreakdown(config) || confirm('Falta el desglose de «Ricos y empresas». ' + effectiveTaxes(config)
    + '\n\n¿Sustituir esos ajustes por los de esta pestaña? Si cancelas, se conservan todos los valores actuales.');
}
function ricosHtml(config) {
  const p = squeezeShown(config);
  const paused = getState().squeezePlan?.pausedIrpfPensionShare;
  const legacy = legacySqueeze(config, p);
  const inactive = legacy ? [] : ineffectiveSqueezeFields(p);
  const small = legacy
    ? note('Esta copia conserva las cifras anteriores. Había medidas pequeñas sin aplicar. Al editar esta pestaña o pulsar «Aplicar importes pequeños» se calcularán con la precisión actual.')
      + '<button type="button" data-ricos-recalculate>Aplicar importes pequeños</button>'
    : inactive.length ? note('Sin cambio efectivo con estos ajustes por redondeo, respuesta o límites del cálculo. '
      + inactive.map(f => f.label).join(' · ') + '.') : '';
  const fallback = paused && getState().squeezePlan.irpfThreshold == null && !config.fiscalRescues.some(r => r.year === 2027);
  const destination = paused ? note('IRPF adicional en pausa. '
    + (fallback ? 'Esta copia no conserva el umbral. Se propone el de Calendario, ' + settingNumber(p.irpfThreshold) + ' €. Puedes cambiarlo. ' : '')
    + 'Al reactivarlo se destinará a pensiones el '
    + (100 * paused).toLocaleString('es-ES', { maximumSignificantDigits: 12 })
    + ' % del neto disponible. «Quitar estas medidas» también borra este destino.') : '';
  const elsewhere = lacksBreakdown(config)
    ? note('Sin desglose fiable. ' + effectiveTaxes(config) + ' Las casillas muestran un punto de partida. Para sustituir lo que ya se aplica tendrás que confirmarlo.') : '';
  const rows = SQUEEZE_FIELDS.map(f => {
    // The four suggestions are shortcuts. Keep a custom bracket (including
    // zero) selectable at its exact value while it belongs to this scenario.
    const options = f.key === 'irpfThreshold' && !f.options.some(([v]) => v === p[f.key])
      ? [[p[f.key], settingNumber(p[f.key]) + ' (Calendario)'], ...f.options] : f.options;
    const input = f.type === 'choice'
      ? `<select data-x="ricos" data-field="${f.key}" aria-label="${esc(f.label)}">${options.map(([v, l]) => `<option value="${esc(JSON.stringify(v))}"${v === p[f.key] ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      : boxHtml(`data-x="ricos" data-field="${f.key}" aria-label="${esc(f.label)}"`, scaledSetting(p[f.key], f.scale), f);
    const today = f.type === 'choice' ? f.options.find(([v]) => v === SQUEEZE_DEFAULTS[f.key])?.[1] : num(SQUEEZE_DEFAULTS[f.key] * f.scale);
    return ownRow({ label: f.label, input, unit: f.unit, today, hint: f.hint, changed: p[f.key] !== SQUEEZE_DEFAULTS[f.key], error: errors.get(`ricos:${f.key}`) });
  }).join('');
  return note('Se traducen en ajustes del motor: recargos del IRPF, del IVA y de otros tributos, la cotización y el IRPF de 2027 del calendario. También fijan «Lo que se pierde al subir impuestos al trabajo» y «Cotización que queda fuera de esa respuesta». Los recargos generales recalculan la «Parte de los demás ingresos que va a pensiones». El destino del IRPF marginal se elige en Calendario. Se mantienen los tipos de IVA que hayas fijado allí. Los recargos se calculan con una precisión de 0,01 puntos y la cotización, de 0,0001 puntos.')
    + destination + small + elsewhere + `<table class="cx-table">${TABLE_HEAD}<tbody>${rows}</tbody></table><p class="cx-actions"><button type="button" data-ricos-reset>Quitar estas medidas</button></p>`;
}

function savedCuts() { try { return JSON.parse(localStorage.getItem(CUTS_KEY) ?? 'null'); } catch { return null; } }
function cutsShown(config, point) {
  const plan = getState().budgetPlan;
  const cut = engineOtherCut(config);
  if (plan?.perYear || (!plan && config.paymentAdjustments.some(p => p.routeSavings))) {
    return { plan, cuts: plan?.cuts ?? inferCuts(config), perYear: true,
      route: Boolean(config.paymentAdjustments.find(r => r.year === 2027)?.routeSavings) };
  }
  if (plan) return { plan, cuts: plan.cuts ?? inferCuts(config), route: plan.route };
  // Only reuse the old, browser-wide breakdown if BOTH the cut and the assignment match.
  const saved = cut > 0 && savedCuts();
  if (saved?.engineCut === cut && typeof saved.route === 'boolean' && saved.cuts && point.generalTaxRevenue > 0) {
    const old = legacyDepartmentsPatch(config, point, saved.cuts, saved.route);
    if (old) return { plan: old, cuts: old.cuts, route: old.route };
  }
  return { cuts: inferCuts(config), route: !config.paymentAdjustments.some(p => p.otherSpendingCut > 0) };
}
const budgetPoint = config => latest && sameConfig(latest.state.config, config) ? at(latest.result, 2027) : null;
function partidasHtml(config) {
  const point = budgetPoint(config);
  if (!point) return note('Calculando…');
  const { cuts, route, plan, perYear } = cutsShown(config, point);
  const destinations = perYear ? config.paymentAdjustments.filter(r => r.otherSpendingCut)
    .map(r => r.year + (r.routeSavings ? ' a pensiones' : ' al presupuesto general')).join(' · ') : '';
  const rows = DEPARTMENTS.map(d => ownRow({ label: d.label,
    input: boxHtml(`data-x="partidas" data-field="${d.id}" aria-label="Recorte de ${esc(d.label)}"`, scaledSetting(cuts[d.id] ?? 0), { min: 0, max: Number((d.maxCut * 100).toFixed(1)), step: 0.5 }),
    unit: '% recorte', today: `tope ${num(d.maxCut * 100, 1)}`, changed: (cuts[d.id] ?? 0) > 0,
    hint: `${num(d.share * 100, 1)} % del resto del gasto público. El tope es su mayor recorte observado entre 2010 y 2014.`, error: errors.get(`partidas:${d.id}`) })).join('');
  const { total, reference, excess, assigned, excessEuros, assignedEuros } = departmentSummary(config, point, plan);
  const remainder = excess ? note('En 2027, las partidas explican el ' + num(assigned * 100, 4)
    + ' % del gasto recortable. Queda sin asignar a partidas el ' + num(excess * 100, 4) + ' % de ese gasto ('
    + num(excessEuros / 1e6, 2) + ' M€ de 2026). Este importe ya forma parte del ahorro. Al editar una partida se conserva el porcentaje sin asignar.')
    + '<p class="cx-actions"><button type="button" data-x="drop-unassigned" value="0">Retirar la parte sin asignar…</button>'
    + '<span>Solo con las partidas, el ahorro de 2027 sería de ' + num(assignedEuros / 1e6, 2) + ' M€ de 2026.</span></p>' : '';
  const fixed = plan?.route && !plan.annual;
  const year = yearNow();
  const row = at(latest.result, year);
  const saving = row?.paymentSpendingAdjustment?.otherSpendingReduction ?? 0;
  const routed = row?.savingsToPensions ?? 0;
  return note('Recortes desde 2027. El porcentaje de cada partida se convierte al gasto recortable con la misma referencia de 2027 para todos los escenarios.')
    + (total && !plan?.cuts ? note('Desglose estimado hasta el tope de cada partida. Se conserva la asignación del escenario. Revisa las partidas antes de cambiarla.') : '')
    + remainder
    + `<table class="cx-table">${TABLE_HEAD}<tbody>${rows}</tbody></table>`
    + `<p class="cx-actions"><span title="${esc(RECORTABLE_TEXT)}">Recorte total: <strong>${num(total * 100, 4)} %</strong> del gasto recortable, equivalente al <strong>${num(reference * 100, 4)} %</strong> del resto del gasto de referencia.</span>
       ${perYear ? '<label>Destino del ahorro <select data-x="route"><option selected disabled>Conservar por año</option><option value="true">Todos a pensiones</option><option value="false">Todos al presupuesto general</option></select></label>'
         : '<label><input type="checkbox" data-x="route"' + (route ? ' checked' : '') + '> Pasar lo recortado a pensiones</label>'}</p>`
    + (perYear ? note('Se conserva el destino de cada tramo hasta que elijas uno común. ' + destinations)
      : fixed ? note('Esta copia conserva el porcentaje fijo anterior, incluso si termina el recorte. Para vincularlo al ahorro de cada año, desmarca la casilla y vuelve a marcarla.')
      : note('La casilla se aplica a los recortes de otros gastos de cada año del Calendario. Cuando terminan, cesa el traspaso. El tope son los ingresos disponibles sin asignar.'))
    + (row && !fixed ? `<p class="cx-note" data-cx-routed>En ${year} se ahorran ${num(saving / 1e6, 2)} M€ y se asignan a pensiones ${num(routed / 1e6, 2)} M€ de ese ahorro, en euros de 2026.</p>` : '')
    + note('El porcentaje de «Los ingresos» recoge la asignación permanente, incluidos los recargos fiscales. Escribir un porcentaje manual sustituye la asignación anterior y desmarca la casilla.')
    + (errors.has('drop-unassigned:') ? `<p class="cx-error" role="alert">${esc(errors.get('drop-unassigned:'))}</p>` : '')
    + (errors.has('route:') ? `<p class="cx-error" role="alert">${esc(errors.get('route:'))}</p>` : '');
}

function agendaHtml(config, place) {
  const error = errors.get('automationSchedule');
  return automationAgendaHtml(config, place, yearNow(), error ? `<p class="cx-error" role="alert">${esc(error)}</p>` : '');
}

const CALENDAR_LEAD = 'Medidas con fecha, de 2027 a 2070: cambios de IVA e IRPF, recortes (también de las pensiones) y acuerdos de deuda. El «?» de cada tabla dice cómo cuenta.';
function irpfSummary(config) {
  const policies = config.fiscalRescues;
  const pending = pendingTaxRow(config, getState().squeezePlan);
  if (!policies.length && !pending) return '';
  const old = policies.find(r => r.year === 2027 && r.irpfPensionShare == null && r.irpfExtraPoints > 0);
  const paused = getState().squeezePlan?.pausedIrpfPensionShare;
  const intro = (pending ? note('Al añadir 2027, el umbral inicial será de ' + settingNumber(pending.irpfThreshold)
    + ' €. Puedes cambiarlo antes de activar el recargo. La fila se añade con cero puntos.') : '')
    + (paused ? note('El IRPF adicional de 2027 está en pausa. Conservas el ' + num(100 * paused, 6)
    + ' % para pensiones. Editar el IVA mantiene este destino. Si escribes otro porcentaje en 2027, se usará el nuevo.') : '')
    + note('En las filas nuevas, 0 % conserva solo la asignación ordinaria. El porcentaje se aplica al ingreso adicional del IRPF tras los cambios de consumo, descontando la parte ya asignada y respetando los traspasos de Partidas. Es independiente del recargo general de «Los ingresos».')
    + (old ? note('Esta copia conserva la regla fija de 2027. Al escribir un porcentaje en esa fila, incluso 0, se sustituye el coeficiente antiguo por el destino anual. Revisa la asignación permanente en «Los ingresos».') : '');
  if (!latest || !sameConfig(latest.state.config, config)) return intro + note('Calculando el desglose del IRPF…');
  const year = yearNow();
  const point = at(latest.result, year);
  if (!point) return intro;
  const amount = value => num((value ?? 0) / 1e6, 2) + ' M€';
  const rescue = point.fiscalRescue;
  return intro + note('En ' + year + ' · Recargo general de IRPF ' + amount(point.fiscalMeasures?.irpfExtra)
    + ' · IRPF marginal bruto ' + amount(rescue?.irpfExtra) + ' · Neto ' + amount(rescue?.irpfNetRevenue)
    + ' · Disponible ' + amount(point.irpfAvailable) + ' · Traspaso anual a pensiones ' + amount(point.irpfToPensions)
    + ' (euros de 2026).');
}

function calendarValue(row, field) {
  const value = row[field.key];
  if (field.key === 'irpfPensionShare' && row.year === 2027 && !row.irpfExtraPoints && getState().squeezePlan?.pausedIrpfPensionShare) {
    return scaledSetting(getState().squeezePlan.pausedIrpfPensionShare);
  }
  if (field.key === 'irpfPensionShare' && row.year === 2027 && row.irpfExtraPoints && value == null) return '';
  return scaledSetting(value ?? 0, field.scale);
}
function calendarioHtml(config) {
  const html = Object.entries(CALENDAR).map(([listKey, spec]) => {
    const list = config[listKey] ?? [];
    const head = `<tr><th scope="col">Año</th>${spec.fields.map(f => `<th scope="col">${esc(f.label)}<small> ${esc(f.unit)}</small></th>`).join('')}<th scope="col"></th></tr>`;
    const rows = list.map((row, i) => `<tr class="cx-row">
      <td>${boxHtml(`data-x="cal" data-list="${listKey}" data-index="${i}" data-field="year" aria-label="Año"`, row.year, { min: CALENDAR_YEARS[0], max: CALENDAR_YEARS[1], step: 1 })}</td>
      ${spec.fields.map(f => `<td>${boxHtml(`data-x="cal" data-list="${listKey}" data-index="${i}" data-field="${f.key}" aria-label="${esc(f.label)} en ${row.year}"`, calendarValue(row, f), f)}</td>`).join('')}
      <td><button type="button" class="cx-remove" data-cal-remove="${listKey}" data-index="${i}" aria-label="Quitar la fila de ${row.year}">x</button></td></tr>`).join('');
    const addLabel = listKey === 'fiscalRescues' && pendingTaxRow(config, getState().squeezePlan)
      ? 'Añadir 2027' : 'Añadir un año';
    const error = errors.get(`cal:${listKey}`);
    return `<section class="cx-calendar"><h2>${esc(spec.title)} ${tipButton(spec.hint, spec.title)}</h2>${error ? `<small class="cx-error">${esc(error)}</small>` : ''}
      <table class="cx-table cx-grid"><thead>${head}</thead><tbody>${rows || `<tr><td colspan="${spec.fields.length + 2}" class="cx-empty">Ninguna. «${addLabel}» pone una fila: ${listKey === 'debtRestructurings' ? 'eliges el año del acuerdo y sus condiciones' : 'eliges el año y lo que vale desde entonces'}.</td></tr>`}</tbody></table>
      ${listKey === 'fiscalRescues' ? irpfSummary(config) : ''}<p class="cx-actions"><button type="button" data-cal-add="${listKey}">${addLabel}</button></p></section>`;
  }).join('') + agendaHtml(config, 'calendario');
  return note(CALENDAR_LEAD) + html;
}

function mixNote(config, mode) {
  if (mode === 'whole') return 'La cuota de jubilación se reparte entre los tres pilares. Al cambiar una parte, las otras dos se ajustan hasta sumar el 100 %.';
  if (mode === 'public') return `Estas dos cifras reparten únicamente la parte pública. Juntas suman el 100 % de esa parte. El objetivo del fondo es el ${transitionGoalText(config)} de la cuota de jubilación. Puedes cambiarlo en «El sistema».`;
  if (mode === 'fallback') return `El objetivo del fondo es el ${transitionGoalText(config)} de la cuota de jubilación. La mezcla guardada carece de pesos públicos. El motor asigna toda la parte pública a reparto. Para cambiar el puente elige «Reparto a medida» en «El sistema».`;
  if (isFundedTransition(config)) return 'La capitalización con transición tiene un objetivo del 100 %. La mezcla que ves se conserva para el mixto y queda inactiva aquí.';
  return 'Esta mezcla queda guardada para el mixto. En este escenario no interviene. Para repartir la parte pública de un mixto gradual, elige «La del sistema» en «El sistema».';
}
function limitesHtml(config) {
  const limits = getState().limits ?? DEFAULT_LIMITS;
  const lim = LIMIT_FIELDS.map(f => ownRow({ label: f.label, input: boxHtml(`data-x="limit" data-field="${f.key}" aria-label="${esc(f.label)}"`, limits[f.key], f),
    unit: f.unit, today: num(DEFAULT_LIMITS[f.key]), hint: f.hint, changed: limits[f.key] !== DEFAULT_LIMITS[f.key], error: errors.get(`limit:${f.key}`) })).join('');
  const { mode, fields, values } = mixEditor(config);
  const initial = mixEditor(config, DEFAULT_CONFIG.mix).values;
  const editable = mode === 'whole' || mode === 'public';
  const mixRows = fields.map(([key, name]) => {
    const label = fields.length === 2 ? name + ' en la parte pública' : name;
    const value = scaledSetting(values[key]);
    const input = editable ? boxHtml(`data-x="mix" data-field="${key}" aria-label="${esc(label)}"`, value, { min: 0, max: 100, step: 1 })
      : `<span class="cx-fixed">${settingNumber(value)}</span>`;
    return ownRow({ label, input, unit: '%', today: num(scaledSetting(initial[key]), 4),
      changed: values[key] !== initial[key], idle: mode === 'saved', error: errors.get(`mix:${key}`),
      hint: mixNote(config, mode) });
  }).join('');
  return note('Límites propios: no cambian el veredicto. Marcan el primer año en que el escenario se sale de ellos.')
    + `<table class="cx-table">${TABLE_HEAD}<tbody>${lim}</tbody></table>`
    + note(mixNote(config, mode))
    + `<table class="cx-table">${TABLE_HEAD}<tbody>${mixRows}</tbody></table>`;
}
const OWN_TAB_HTML = { ricos: ricosHtml, partidas: partidasHtml, calendario: calendarioHtml, limites: limitesHtml };

// La búsqueda: la del catálogo (sin tildes, singular o plural, sinónimos) y, además, por la clave del motor.
const searchRows = text => {
  const keys = new Set(searchCatalog(text, ROWS.length).map(item => item.key));
  const q = text.trim().toLowerCase();
  return ROWS.filter(r => keys.has(r.entry.key) || r.entry.key.toLowerCase().includes(q));
};

// The settings that change nothing with this scenario are folded under the ones that act (1.87): those of other
// systems, and those that wait for a decision. A search opens the folds it finds something in.
function foldHtml(fold, id, rows, config, result, baseline, open) {
  if (!rows.length) return '';
  const changed = rows.filter(r => isChanged(r, config, baseline)).length;
  const title = foldTitle(fold, rows.length, changed);
  const head = open && query.trim() ? esc(title)
    : `<button type="button" data-cx-fold="${esc(id)}" aria-expanded="${open}">${open ? '▾' : '▸'} ${esc(title)}</button>`;
  return `<tbody class="cx-fold"><tr class="cx-fold-head${changed ? ' is-changed' : ''}"><th colspan="5" scope="rowgroup">${head}</th></tr>`
    + (open ? `<tr class="cx-fold-note"><td colspan="5">${esc(fold.note(rows, config, result))}</td></tr>` + rows.map(r => rowHtml(r, config, result, baseline, true, fold.kind === 'waiting' ? settingAnswersLine(r.entry.key) : '')).join('') : '')
    + '</tbody>';
}
function rowsHtml(rows, config, result, baseline, section = chapter) {
  const q = query.trim();
  if (!rows.length) return `<tbody><tr><td colspan="5" class="cx-empty">Ningún ajuste con «${esc(query)}».</td></tr></tbody>`;
  const groups = splitRows(rows, config, result);
  const where = q ? 'search' : section;
  // A row with a rejected value opens its fold, and it stays open once the value is put right (review of 1.87).
  for (const f of FOLDS) if (!q && groups[f.kind].some(r => errors.has(r.entry.key))) openFolds.add(`${where}:${f.kind}`);
  // A block of the catalogue (SETTING_GROUPS) gets its title once, over its first row in sight.
  let lastGroup = null;
  const withHead = r => { const g = r.entry.group ?? null, head = g && g !== lastGroup && SETTING_GROUPS[g] ? `<tr class="cx-group-head"><th colspan="5" scope="rowgroup"><b>${esc(SETTING_GROUPS[g].title)}</b> ${esc(SETTING_GROUPS[g].note)}</th></tr>` : ''; lastGroup = g; return head + rowHtml(r, config, result, baseline); };
  const acting = groups.acting.length ? groups.acting.map(withHead).join('')
    : `<tr><td colspan="5" class="cx-empty">${q ? 'Lo que has buscado no cambia nada con este escenario.' : 'Con este escenario, ningún ajuste de este capítulo cambia nada.'}</td></tr>`;
  return `<tbody>${acting}</tbody>` + FOLDS.map(f => foldHtml(f, `${where}:${f.kind}`, groups[f.kind], config, result, baseline, Boolean(q) || openFolds.has(`${where}:${f.kind}`))).join('');
}

function renderPanel() {
  const config = getState().config;
  // The last result says whether the 2023 brake fires. While the new one is calculated the previous one stays: without
  // a result every row of the response to taxes would leave its fold and come back when it arrives (review of 1.87).
  const result = latest?.result ?? null;
  const q = query.trim().toLowerCase();
  const baseline = originWithSystem(config, DEFAULT_CONFIG);
  const count = id => ROWS.filter(r => r.entry.chapter === id && isChanged(r, config, baseline)).length;
  const ownCount = { ricos: squeezeBadge(config, getState().squeezePlan) ? 1 : 0, partidas: engineOtherCut(config) > 0 ? 1 : 0,
    calendario: ['fiscalRescues', 'paymentAdjustments', 'debtRestructurings'].reduce((s, k) => s + (config[k]?.length ?? 0), 0) + (config.automationSchedule?.mode === 'milestones' ? config.automationSchedule.points.length : 0), limites: 0 };
  $('[data-cx-tabs]').innerHTML = SETTINGS_CHAPTERS.map(c => [c.id, `${c.number} ${c.title}`, count(c.id)])
    .concat(OWN_TABS.map(([id, label]) => [id, label, ownCount[id]]))
    .map(([id, label, n]) => `<button type="button" role="tab" data-chapter="${id}" aria-selected="${!q && id === chapter}">${esc(label)}${n ? ` <b>${n}</b>` : ''}</button>`).join('');
  const body = $('[data-cx-body]');
  const scroll = body.scrollTop;
  if (!q && OWN_TAB_HTML[chapter]) body.innerHTML = OWN_TAB_HTML[chapter](config);
  else {
    const rows = q ? searchRows(query) : ROWS.filter(r => r.entry.chapter === chapter);
    const table = (list, section) => `<table class="cx-table">${TABLE_HEAD}${rowsHtml(list, config, result, baseline, section)}</table>`;
    // 14/12/2026 · What the chapter is about, as its first line: the catalogue's own question, which only the methodology showed.
    const lead = q ? '' : note(CHAPTER_LEAD[chapter] ?? '');
    // 14/12/2026 · Automation has its own chapter («Automatización e IA»): its agenda first, then its effects. Until
    // then both hung from the end of «El mundo», below eleven settings of population and economy.
    const settings = rows.filter(r => r.entry.key !== 'automationSchedule');
    const agenda = rows.some(r => r.entry.key === 'automationSchedule') ? agendaHtml(config, 'automation') : '';
    body.innerHTML = lead + agenda + (settings.length || !agenda ? table(settings) : '');
  }
  body.scrollTop = scroll;
}

// El motivo de un rechazo escrito aquí, o el del motor en español.
const ownErrorText = error => error instanceof RangeError && /^(No queda|El año|Ya hay|Este importe)/.test(error.message) ? error.message : configErrorText(error, 'Ese valor no encaja con otro ajuste del escenario.');

// Un cambio en una pestaña propia: src/domain/consola-measures.js lo convierte en el parche del escenario.
function applyOwn(input) {
  const { x, field = '' } = input.dataset;
  const before = snap(), { config } = before;
  const value = parse(input);
  const errorKey = x === 'cal' ? `cal:${input.dataset.list}` : `${x}:${field}`;
  if (typeof value === 'number' && !Number.isFinite(value)) { errors.set(errorKey, 'Escribe un número.'); renderPanel(); return; }
  try {
    if (x === 'cal' && (value < Number(input.min) || value > Number(input.max) || (Number(input.step) === 1 && ['year', 'termYears'].includes(field) && !Number.isInteger(value)))) {
      errors.set(errorKey, `Revisa el valor entre ${input.min} y ${input.max}. El año y el plazo deben ser enteros.`);
      renderPanel();
      return;
    }
    if (x === 'limit') { updateScenario({ limits: { [field]: value } }); past.push(before); future.length = 0; errors.delete(errorKey); renderPanel(); renderToolbar(); return; }
    let patch, budgetPlan, squeezePlan;
    if (x === 'ricos') {
      const f = SQUEEZE_FIELDS.find(s => s.key === field);
      const params = { ...squeezeShown(config), [field]: f.type === 'choice' ? value : Number((value / f.scale).toFixed(6)) };
      if (value > 0 && params[field] === 0) throw new RangeError('Este importe queda por debajo de la precisión del control. El mínimo positivo es 0,0001.');
      if (!confirmSqueeze(config)) { renderPanel(); return; }
      patch = squeezePatch(config, params);
      squeezePlan = params;
    } else if (x === 'partidas' || x === 'route' || x === 'drop-unassigned') {
      const point = budgetPoint(config);
      if (!point) throw new RangeError('El año 2027 aún se está calculando.');
      const shownNow = cutsShown(config, point);
      const dropUnassigned = x === 'drop-unassigned';
      if (dropUnassigned) {
        const { total, assigned, excess, totalEuros, assignedEuros } = departmentSummary(config, point, shownNow.plan);
        if (!excess || !confirm('¿Retirar el recorte sin asignar a partidas? El recorte desde 2027 pasará del '
          + num(total * 100, 4) + ' % al ' + num(assigned * 100, 4) + ' % del gasto recortable hasta la siguiente medida. '
          + 'En 2027 el ahorro pasará de ' + num(totalEuros / 1e6, 2) + ' a ' + num(assignedEuros / 1e6, 2) + ' M€ de 2026.')) return;
      }
      const cuts = x === 'route' ? null : dropUnassigned ? shownNow.cuts : { ...shownNow.cuts, [field]: value / 100 };
      const route = x === 'route' ? value : shownNow.route;
      const { weighted, budgetPlan: allocation, ...rest } = departmentsPatch(config, point, cuts, route, shownNow.plan, { dropUnassigned });
      patch = rest;
      budgetPlan = allocation;
    } else if (x === 'cal') {
      patch = calendarPatch(config, input.dataset.list, { index: Number(input.dataset.index), field, value });
    } else if (x === 'mix') {
      patch = mixPatch(config, field, value);
    }
    const editedDestination = x === 'cal' && field === 'irpfPensionShare'
      && config.fiscalRescues[Number(input.dataset.index)]?.year === 2027;
    updateScenario({ config: patch, budgetPlan, squeezePlan, editedDestination });
    past.push(before); future.length = 0;
    errors.delete(errorKey);
  } catch (error) {
    errors.set(errorKey, ownErrorText(error));
  }
  renderPanel(); renderToolbar();
}
function applyCalendar(listKey, options) {
  const before = snap(), { config } = before;
  try { updateScenario({ config: calendarPatch(config, listKey, options, before.squeezePlan) }); past.push(before); future.length = 0; errors.delete(`cal:${listKey}`); }
  catch (error) { errors.set(`cal:${listKey}`, ownErrorText(error)); }
  renderPanel(); renderToolbar();
}

// El resultado: veredicto, cifras del año elegido, cuatro gráficos y la tabla.
// Cifras con decimales fijos, para que las columnas se alineen.
const fx = (v, d = 0) => numAtThreshold(v, d, 0, { fixed: true });
const pct = (v, d = 1) => Number.isFinite(v) ? `${fx(v, d)} %` : '—';
const at = (result, y) => result?.years?.find(r => r.year === y) ?? null;
// PL-4.0 (Mesa 008) · Las cifras en el lenguaje del actuario: % del PIB, la brecha contributiva, el marco fiscal europeo
// y la tasa de sustitución (src/domain/actuarial-board.js). La regla de rotura sigue siendo la de la 2.2.0: los
// intereses por cada 100 € que entran, con la deuda en años de ingresos subiendo (src/shared/cash-stress.js).
const debtYears = debtYearsOfRevenue;
const gapBefore = r => actuarialRow(r)?.gapBeforeTransfersGDP;
const SERIES = [
  { id: 'debtGDP', title: 'Deuda pública, % PIB', pick: r => r.debtGDP, threshold: EU_DEBT_REFERENCE },
  { id: 'pensionGDP', title: 'Gasto en pensiones, % PIB', pick: r => r.publicPensionSpendingGDP },
  { id: 'gap', title: 'Brecha tras transferencias, % PIB', pick: r => r.pensionGapGDP },
  { id: 'ratio', title: 'Tasa de sustitución, %', pick: r => r.replacementRate * 100 },
  { id: 'interest', title: 'Intereses por 100 € que entran', pick: r => interestPer100(r) }
];
const incomeFloors = (config, limits) => [limits?.minReplacementRate ?? DEFAULT_LIMITS.minReplacementRate, (config.pensionAdequacyFloor ?? 0.4) * 100];
const incomeCell = (value, floors) => numUnderFloor(value, 1, floors, { fixed: true });
const pensionersOf = r => r?.retirees ?? NaN;
const pensionerMonthly = (r, pension = r?.averagePensionAnnual) => (pension ?? NaN) / 12;
const PENSION_TIP = 'Pensión media de jubilación al mes, en euros de 2026: lo cobrado en el año repartido en doce meses. La media que suele publicarse va en catorce pagas y es más baja.';
const PENSIONERS_TIP = 'Personas que cobran pensión de jubilación, en millones.';
// 14/12/2026 · What each figure of the result is, in one place: the summary under the verdict, the table's header and
// «Todos los sistemas» say it with the same words. Until now only the header had them, as a native title, and the
// summary used the same names bare (three test readers stopped at the third figure).
const TIP = Object.freeze({
  pensionGDP: 'Pensiones públicas (jubilación y las demás) sobre el PIB. La medida del Ageing Report y de la AIReF.',
  contribGDP: 'Cotizaciones que pagan pensiones, sin el MEI, sobre el PIB.',
  gapBefore: 'Pensiones públicas menos cotizaciones, sobre el PIB: lo que el sistema no paga con lo que recauda.',
  gapAfter: 'Lo que sigue faltando para pensiones después de los impuestos que el presupuesto les asigna y de la aportación de las mutuas, sobre el PIB. En rojo si pasa de tu límite.',
  gap: 'Lo que las cotizaciones no llegan a pagar de las pensiones, sobre el PIB. Antes de transferencias: pensiones públicas menos cotizaciones. Después: lo que sigue faltando tras los impuestos que el presupuesto asigna a pensiones y la aportación de las mutuas. Eso lo pone el resto del presupuesto o la deuda.',
  meiGDP: 'Lo que recauda el Mecanismo de Equidad Intergeneracional, con el recargo de la cláusula de cierre de 2023 si se activa, sobre el PIB.',
  debtGDP: `Deuda pública sobre el PIB. Valor de referencia de la UE: ${EU_DEBT_REFERENCE} %.`,
  deficitGDP: `Lo que el Estado gasta de más en el año sobre el PIB. En negativo, le sobra. Valor de referencia de la UE: ${EU_DEFICIT_REFERENCE} %.`,
  netPrimary: 'Crecimiento nominal del gasto público sin intereses. No es el gasto neto del Reglamento (UE) 2024/1263, que descuenta además medidas discrecionales de ingresos, el paro cíclico, la cofinanciación europea y las medidas temporales: el cumplimiento de su senda no se evalúa aquí.',
  ratio: 'Pensión media cobrada sobre el salario efectivo por persona del mismo año. Desde 2027 se marca en rojo si baja de tu mínimo en «Límites y mezcla». El 40 % de la OIT sirve de orientación y se refiere a un beneficiario tipo.',
  workersPer: 'Estimación desde 2026. Los cotizantes siguen a las personas ocupadas. A los jubilados se suman los demás pensionistas públicos según la evolución demográfica del Ageing Report 2024.',
  workersPerRetiree: 'Personas que trabajan por cada persona que cobra pensión de jubilación: la cuenta directa del motor.',
  interest100: `De cada 100 € que ingresan las administraciones ese año, cuántos se van en intereses. El veredicto indica «No aguanta» si se supera este límite: más de ${CASH_STRESS_INTEREST_PER_100} € tres años seguidos con la deuda, en años de ingresos, subiendo.`,
  fund: 'Dinero guardado en un fondo de pensiones, sobre el PIB.',
  // Only in the summary.
  safeguard: 'Regla del Reglamento (UE) 2024/1263: con la deuda por encima del 90 % del PIB debe bajar 1 punto al año de media; entre el 60 % y el 90 %, medio punto. Aquí no se evalúa, porque hacen falta los datos del plan aprobado. Solo se enseña cuánto ha subido o bajado la deuda de media en los cuatro años anteriores.',
  clause: 'Ley de 2023: cada tres años la AIReF compara con el 13,3 % del PIB el gasto medio en pensiones de 2022 a 2050, descontado lo que recaudan las medidas de ingresos tomadas desde 2020. Si lo supera, sube el MEI (Mecanismo de Equidad Intergeneracional), una cotización. Por eso el gasto de un año puede pasar del 13,3 % sin que se supere el umbral.',
  deficitYear: `Primer año, desde 2027, en que el déficit pasa del ${EU_DEFICIT_REFERENCE} % del PIB, el valor de referencia de la UE. No es el veredicto.`,
  limits: 'Tus propias alarmas, de la pestaña «Límites y mezcla»: deuda máxima, lo que puede faltar para pensiones y pensión mínima de jubilación. Vienen puestas de partida y puedes cambiarlas. Aquí, el primer año en que el escenario se sale de alguna. No cambian el veredicto.',
  productivity: 'En qué mundo corre el escenario, que se cambia en «5 El mundo», y cuánto crece de media al año, de 2026 a 2070, lo que produce cada ocupado.',
  year: 'El año de las cifras del resultado y la fila resaltada de la tabla. No cambia el cálculo, que va siempre de 2026 a 2070. También se elige pulsando una fila de la tabla.'
});
const COLUMNS_KEY = 'pensiones-lab3-console-columns';
const savedColumns = () => { try { return JSON.parse(localStorage.getItem(COLUMNS_KEY) ?? '{}') ?? {}; } catch { return {}; } };
let columnChoice = savedColumns();
const setColumn = (id, on) => { columnChoice = { ...columnChoice, [id]: on }; try { localStorage.setItem(COLUMNS_KEY, JSON.stringify(columnChoice)); } catch { /* private mode: the choice lasts while the page is open */ } };
const resetColumns = () => { columnChoice = {}; try { localStorage.removeItem(COLUMNS_KEY); } catch { /* nothing kept */ } };

// Since 1.92 the red line of the break only where the break shows (as the report since 1.91): the debt and the
// indicator of the risk index that crosses its threshold that year, drawn as one more chart with that threshold;
// in a pension break, the average pension against its floor.
function breakSeries(light, state) {
  const breakYear = light.state === 'breaks' ? light.breakYear : null;
  const charts = SERIES;
  if (breakYear == null) return { breakYear, list: charts, cause: '' };
  if (light.failure === 'pension') {
    const floor = (state.config.pensionAdequacyFloor ?? 0.4) * 100;
    return { breakYear, cause: `cuando la pensión media baja del mínimo de suficiencia del ${num(floor, 12)} % del salario efectivo por persona`,
      list: charts.map(s => s.id === 'ratio' ? { ...s, mark: true, threshold: floor } : s) };
  }
  // 2.2.0 (Mesa 006): the break is read on the interest per 100 of revenue, with the debt in years of revenue rising.
  return { breakYear, cause: `con los intereses por encima de ${CASH_STRESS_INTEREST_PER_100} € por cada 100 € que entran ${CASH_STRESS_YEARS} años seguidos y la deuda subiendo`,
    list: charts.map(x => x.id === 'interest' ? { ...x, mark: true, threshold: CASH_STRESS_INTEREST_PER_100 } : x.id === 'debtGDP' ? { ...x, mark: true } : x) };
}

function chartSvg(series, result, reference, breakYear) {
  const year = yearNow();
  const W = 320, H = 116, L = 34, R = 6, T = 8, B = 18;
  const line = (res, pick) => (res?.years ?? []).map(r => [r.year, pick(r)]).filter(([, v]) => Number.isFinite(v));
  const mine = line(result, series.pick), ref = line(reference, series.pickRef ?? series.pick);
  const values = [...mine, ...ref].map(([, v]) => v).concat(Number.isFinite(series.threshold) ? [series.threshold] : []);
  if (!values.length) return '';
  let lo = Math.min(0, ...values), hi = Math.max(...values);
  if (hi - lo < 1e-9) hi = lo + 1;
  const x = y => L + (y - BASE_YEAR) / (END_YEAR - BASE_YEAR) * (W - L - R);
  const yv = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const path = pts => pts.map(([y, v], i) => `${i ? 'L' : 'M'}${x(y).toFixed(1)},${yv(v).toFixed(1)}`).join('');
  const mark = at(result, year);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.title)}, de ${BASE_YEAR} a ${END_YEAR}">
    <line x1="${L}" y1="${yv(lo)}" x2="${W - R}" y2="${yv(lo)}" class="cx-axis"/>
    <text x="${L - 4}" y="${yv(hi) + 4}" class="cx-tick" text-anchor="end">${num(hi)}</text>
    <text x="${L - 4}" y="${yv(lo)}" class="cx-tick" text-anchor="end">${num(lo)}</text>
    <text x="${L}" y="${H - 4}" class="cx-tick">${BASE_YEAR}</text><text x="${W - R}" y="${H - 4}" class="cx-tick" text-anchor="end">${END_YEAR}</text>
    ${breakYear ? `<line x1="${x(breakYear)}" y1="${T}" x2="${x(breakYear)}" y2="${yv(lo)}" class="cx-break"/>` : ''}
    ${Number.isFinite(series.threshold) ? `<line x1="${L}" y1="${yv(series.threshold)}" x2="${W - R}" y2="${yv(series.threshold)}" class="cx-threshold"/><text x="${L + 3}" y="${yv(series.threshold) - 3}" class="cx-tick cx-tick--threshold">umbral ${num(series.threshold, 12)}</text>` : ''}
    <line x1="${x(year)}" y1="${T}" x2="${x(year)}" y2="${yv(lo)}" class="cx-year"/>
    ${ref.length ? `<path d="${path(ref)}" class="cx-ref"/>` : ''}<path d="${path(mine)}" class="cx-mine"/>
    ${mark && Number.isFinite(series.pick(mark)) ? `<circle cx="${x(year)}" cy="${yv(series.pick(mark))}" r="2.5" class="cx-dot"/><text x="${Math.min(x(year) + 5, W - 40)}" y="${yv(series.pick(mark)) - 5}" class="cx-tick cx-tick--value">${numAtThreshold(series.pick(mark), 1, series.id === 'interest' ? CASH_STRESS_INTEREST_PER_100 : series.threshold)}</text>` : ''}
  </svg>`;
}

// The historical opening and the projected verdict refer to different periods.
function retroNote(result, reference, light, limits) {
  const mine = at(result, 2026), real = reference ? at(reference, 2026) : null;
  const people = v => `${num(v / 1e6, 1)} millones`;
  const items = [['Experimento desde 1985:', 'llega a 2026 por su propio camino, no desde la España real. Hasta 2025 sigue la historia: tipos, inflación y crecimiento de España. Las cifras monetarias se expresan en euros de 2026.']];
  items.push(['Lo sintético:', `deuda del 40 % del PIB en 1984 y 3,4 ocupados por jubilado. En 2026 tiene ${people(mine?.retirees)} de jubilados${real ? ` (la España real, ${people(real.retirees)})` : ''}.`]);
  // 1.108: when its transition entered tension, before 2026, and what the debt does from 2026.
  const past = describeCashStress(result.historicalYears).firstSustainedHighYear;
  const peak = result.historicalYears?.length ? result.historicalYears.reduce((a, r) => r.debtGDP > a.debtGDP ? r : a) : null;
  const low = result.years.reduce((a, r) => r.debtGDP < a.debtGDP ? r : a);
  if (peak) {
    const historical = past ? `En la historia simulada, el primer trienio de intereses elevados y deuda creciente en años de ingresos comienza en ${past}. ` : '';
    const projected = light?.breakYear ? ` El primer incumplimiento proyectado, en ${light.breakYear}, corresponde a ${light.failure === 'pension' ? 'la suficiencia de las pensiones' : 'la financiación de la deuda'}.` : '';
    items.push(['Su deuda:', `${historical}La deuda alcanza su máximo histórico en ${peak.year}, con un ${pct(peak.debtGDP, 0)} del PIB. El mínimo de la proyección desde 2026 es el ${pct(low.debtGDP, 0)} en ${low.year}.${projected}`]);
  }
  for (const { title, text } of historicalFinancing(result, limits)) items.push([title, text]);
  return items;
}
// 14/12/2026 · What the reader has changed, in words, under the verdict: a result is read against its cause. It is
// written as soon as the change is made, while the new result is still being calculated.
const MAX_CHANGES_SHOWN = 4;
function renderChanges(config, against = '') {
  const box = $('[data-cx-changes]');
  const baseline = originWithSystem(config, DEFAULT_CONFIG);
  const system = ROWS.find(r => r.entry.key === 'system');
  const list = [];
  if (system && shown(system, config) !== shown(system, DEFAULT_CONFIG)) list.push(`Sistema: ${shown(system, config)}`);
  for (const row of ROWS) {
    if (row.entry.key === 'system' || !isChanged(row, config, baseline)) continue;
    list.push(row.entry.key === 'automationSchedule' || !row.control ? row.entry.name : `${row.entry.name}: ${shown(row, baseline, config)} → ${shown(row, config, baseline)}`);
  }
  // The dated measures that no row of the chapters shows (the 2027 general cut is the row of chapter 3).
  const dated = (config.fiscalRescues?.length ?? 0) + (config.debtRestructurings?.length ?? 0)
    + (config.paymentAdjustments ?? []).filter(p => p.year !== 2027 || (p.publicPensionCut ?? 0) > 0).length;
  if (dated) list.push(`Calendario: ${dated} ${dated === 1 ? 'medida' : 'medidas'}`);
  const rest = list.length - MAX_CHANGES_SHOWN;
  // First the effect against today's rules (once the result is in), then the cause: the changes, by name.
  const effect = against ? `<b>${esc(against.charAt(0).toUpperCase() + against.slice(1))}.</b> ` : '';
  box.innerHTML = list.length ? `${effect}Tus cambios (${list.length}): ${esc(list.slice(0, MAX_CHANGES_SHOWN).join(' · '))}${rest > 0 ? ` · y ${rest} más` : ''}.` : effect;
  box.hidden = !box.innerHTML;
}
// The second debt figure: 2070, or 2050 when the year chosen is 2070 itself, so it is never the same figure twice (1.98.2).
const otherYear = year => year === END_YEAR ? 2050 : END_YEAR;
function renderRoad() {
  if (!latest || failed) return;
  const year = yearNow();
  const { state, result, reference } = latest;
  const verdict = computeVerdict(result, { config: state.config, limits: state.limits });
  const light = sustainabilityLight(verdict, riskPathOf(verdict));
  const row = at(result, year), last = at(result, otherYear(year));
  const cfg = result.config ?? state.config;
  const income = retirementIncome(row);
  const incomes = result.years.map(retirementIncome);
  const floors = incomeFloors(cfg, state.limits);
  const incomeAlarm = year > BASE_YEAR ? ['replacementPct', income.pensionPct] : null;
  const ratioText = value => percentUnderFloor(value, 1, floors);
  const board = actuarialRow(row, at(result, year - 1), personAnchors(at(result, PERSONS_ANCHOR_YEAR)));
  const europe = europeanReading(result.years, year);
  const clause = closingClauseReading(result);
  const world = productivityReading(result, cfg);
  const deficitYear = firstDeficitAbove(result.years);
  // 14/12/2026 · The same year with today's rules, which every run already calculates for the dashed line: the verdict
  // and the figures everybody looks for say what the reader's changes moved. Nothing when nothing has been changed.
  const changedNow = Boolean(reference) && !sameConfig(state.config, TODAY_CONFIG);
  let todayLight = null;
  if (changedNow) { try { const v = computeVerdict(reference, { config: reference.config ?? TODAY_CONFIG, limits: state.limits }); todayLight = sustainabilityLight(v, riskPathOf(v)); } catch { todayLight = null; } }
  const todayRow = changedNow ? at(reference, year) : null;
  const todayBoard = todayRow ? actuarialRow(todayRow, at(reference, year - 1), personAnchors(at(reference, PERSONS_ANCHOR_YEAR))) : null;
  const was = text => (todayRow && text ? `reglas de hoy: ${text}` : '');
  const outsideYear = firstOutsideYear(result, state.limits ?? DEFAULT_LIMITS);
  // Which of the three alarms goes off that year, by its name in «Límites y mezcla» (the readers asked «¿de cuál?»).
  const outsideWhy = (() => {
    const r = outsideYear ? at(result, outsideYear) : null, l = { ...DEFAULT_LIMITS, ...(state.limits ?? {}) };
    if (!r) return '';
    return [r.debtGDP > l.maxDebtGDP ? 'la deuda' : '', r.pensionGapGDP > l.maxPensionGapGDP ? 'lo que falta para pensiones' : '', (retirementIncome(r).pensionPct ?? NaN) < l.minReplacementRate ? 'la pensión media' : ''].filter(Boolean).join(' y ');
  })();
  // Each figure: name, value, what it is («?» on hover or focus), the limit that can make it red (1.96) and, in the
  // first row, the same figure with today's rules. Two rows since 14/12/2026 and not one figure less: first what
  // everybody looks for; then the rest of the actuary's board (PL-4.0, Mesa 008), under its name.
  const factRules = hotRules(state.limits ?? DEFAULT_LIMITS);
  const alarmPct = (key, v, digits = 1) => Number.isFinite(v) ? `${hotNumber(factRules, key, v, digits)} %` : '—';
  const mainFacts = [
    [`Pensión ${year}`,
      Number.isFinite(income.pensionMonthly) ? `${num(income.pensionMonthly)} €/mes` : '—',
      PENSION_TIP, null, was(todayRow ? incomeBreakdown(todayRow) : '')],
    [`Tasa de sustitución ${year}`, `${ratioText(income.pensionPct)} (OIT ${num(ILO_REPLACEMENT_FLOOR * 100)} %, orientativo)`,
      TIP.ratio, incomeAlarm,
      was(todayRow ? ratioText(retirementIncome(todayRow).pensionPct) : '')],
    [`Deuda ${year}`, `${alarmPct('debtGDP', row?.debtGDP, 0)} PIB (referencia UE ${EU_DEBT_REFERENCE} %)`, TIP.debtGDP, ['debtGDP', row?.debtGDP], was(todayRow ? alarmPct('debtGDP', todayRow.debtGDP, 0) : '')],
    [`Déficit ${year}`, `${alarmPct('deficitGDP', board?.deficitGDP)} PIB (referencia UE ${EU_DEFICIT_REFERENCE} %)`, TIP.deficitGDP, ['deficitGDP', board?.deficitGDP], was(todayBoard ? alarmPct('deficitGDP', todayBoard.deficitGDP) : '')],
    [`Brecha contributiva ${year}`, `${pct(board?.gapBeforeTransfersGDP)} PIB antes de transferencias · ${alarmPct('gapGDP', board?.gapAfterTransfersGDP)} después`, TIP.gap, ['gapGDP', row?.pensionGapGDP], was(todayBoard ? `${pct(todayBoard.gapBeforeTransfersGDP)} · ${alarmPct('gapGDP', todayBoard.gapAfterTransfersGDP)}` : '')],
    ...(shownFundGDP(row) > 0 ? [['Fondo', `${pct(shownFundGDP(row), shownFundGDP(row) < 10 ? 1 : 0)} PIB`, TIP.fund]] : []),
    ['Tus límites', outsideYear ? `el escenario se sale en ${outsideYear}${outsideWhy ? `, por ${outsideWhy}` : ''}` : 'el escenario no se sale', TIP.limits]
  ];
  // Amounts in 2026 euros, with the same SS / Clases Pasivas allocation as the report.
  const pensionFunding = result.years.map(r => describePensionFunding(r));
  const taxUse = pensionFunding[result.years.indexOf(row)];
  const taxM = amount => fx(amount / 1e6, 2);
  const boardFacts = [
    [`Gasto en pensiones ${year}`, `${pct(board?.pensionSpendingGDP)} PIB`, TIP.pensionGDP],
    [`Cotizaciones ${year}`, `${pct(board?.contributionsGDP)} PIB`, TIP.contribGDP],
    [`Impuestos para pensiones ${year} (M€)`, `${taxM(taxUse.taxAllocation)} asignados · ${taxM(taxUse.taxesUsed)} utilizados · ${taxM(taxUse.taxesExcess)} sobrantes`,
      'Millones de euros de 2026. La asignación incluye los traspasos. Solo la parte utilizada paga pensiones ese año. El sobrante no crea un fondo.'],
    [`Cotizantes por pensionista ${year}`, `${num(board?.contributorsPerPensioner, 2)} (estimación, todas las clases) · ${num(board?.workersPerRetiree, 2)} ocupados por jubilado`, `${TIP.workersPer} «Ocupados por jubilado»: ${TIP.workersPerRetiree.charAt(0).toLowerCase()}${TIP.workersPerRetiree.slice(1)}`],
    ['Salvaguarda de deuda UE', `no evaluable${Number.isFinite(europe.averageDecline) ? `; orientativo: la deuda ${europe.averageDecline >= 0 ? 'baja' : 'sube'} ${num(Math.abs(europe.averageDecline), 1)} puntos al año de media en 4 años${europe.required > 0 ? `, y con esa deuda la salvaguarda pediría bajar ${num(europe.required, 1)} al año` : ''}` : ''}`, TIP.safeguard],
    [`Gasto primario sin intereses ${year}`, Number.isFinite(board?.netPrimaryGrowth) ? `${board.netPrimaryGrowth >= 0 ? 'crece' : 'baja'} un ${num(Math.abs(board.netPrimaryGrowth), 1)} % nominal en el año (no es el gasto neto del Reglamento)` : '—', TIP.netPrimary],
    ['Cláusula de 2023 y MEI', `${clause.text} · MEI ${year} ${pct(board?.meiGDP, 2)} PIB`, TIP.clause],
    ...(clause.review ? [[`Subidas previas del MEI · revisión ${clause.review.year}`, clause.review.summary, clause.review.note]] : []),
    ['Déficit por encima del 3 %', deficitYear ? `primer año, ${deficitYear}` : 'nunca', TIP.deficitYear],
    ...(result.retro1985 ? [] : [['Productividad', `${world.world}; el escenario crece ${num(world.perPerson * 100, 2)} % al año por ocupado${Math.abs(world.perPerson - world.growth) >= 0.00005 ? ` y ${num(world.growth * 100, 2)} % por equivalente a jornada completa (cambian las horas)` : ''}`, TIP.productivity]])
  ];
  // A red figure says why in the same «?», after what it is: one box, not a native title over it.
  const factHtml = ([k, v, what, h, before]) => {
    const rule = h ? factRules[h[0]] : null, hot = Boolean(rule && Number.isFinite(h[1]) && rule.out(h[1]));
    return `<span${hot ? ' class="is-hot"' : ''} tabindex="0" data-tip="${esc(hot ? `${what} Está en rojo: ${rule.why.charAt(0).toLowerCase()}${rule.why.slice(1)}` : what)}"><small>${esc(k)}</small> ${esc(v)}${before ? ` <small class="cx-was">${esc(before)}</small>` : ''}</span>`;
  };
  const road = $('[data-cx-verdict]');
  road.dataset.state = light.state;
  road.innerHTML = `<strong>${esc(light.headline)}</strong><span class="cx-gloss" tabindex="0" data-tip="${esc([light.why, light.technical].filter(Boolean).join(' '))}"${light.failure === 'debt' ? ` data-more="${esc(INTEREST_REFERENCE)}"` : ''}>${esc(breakGloss({ light, config: state.config, result }))}${verdict.eventSummary ? '. ' + esc(verdict.eventSummary) : ''}</span>`;
  road.title = '';
  renderChanges(state.config, todayLight ? againstToday(light, todayLight) : '');
  $('[data-cx-facts]').innerHTML = `${mainFacts.map(factHtml).join('')}<span class="cx-break"></span><b class="cx-board-name">Cuadro del actuario</b>${boardFacts.map(factHtml).join('')}`;
  renderLedgerDetails(row, cfg);
  // What breaks, why, and how it reaches the pensions, in sight under the verdict (1.95). It can be folded.
  const story = breakStory({ verdict, light, result, config: state.config });
  const box = $('[data-cx-story]');
  box.hidden = !story;
  box.innerHTML = story ? `<summary><b>Qué límite se supera:</b> ${esc(story.what)}</summary><p><b>Por qué:</b> ${esc(story.why)}</p><p><b>Cómo afecta:</b> ${esc(story.effect)}</p>` : '';
  const { breakYear, list: shown, cause } = breakSeries(light, state);
  const list = shown;
  const charts = $('[data-cx-charts]');
  charts.style.setProperty('--cx-n', String(list.length));
  charts.innerHTML = list.map(s => `<figure${s.full ? ` title="${esc(s.full)}"` : ''}><figcaption>${esc(s.title)}</figcaption>${chartSvg(s, result, reference, s.mark ? breakYear : null)}</figure>`).join('');
  const chartLegend = $('[data-cx-legend]');
  chartLegend.textContent = `Continua: este escenario. Discontinua: reglas de hoy.${breakYear ? ` Raya roja: no aguanta en ${breakYear}.${cause ? ' Puntos rojos: el umbral que cruza.' : ''}` : ''}`;
  chartLegend.dataset.tip = breakYear && cause ? `No aguanta en ${breakYear}, ${cause}. La línea roja de puntos marca ese umbral en su gráfico.` : '';
  // Keep the paid pension visible even when the optional rescue is shown.
  const pension = result.years.map(r => ({
    promised: pensionerMonthly(r, promisedPensionAnnual(r)),
    payable: pensionerMonthly(r, payablePensionAnnual(r, verdict, cfg, result.years))
  }));
  const showPaid = pension.some((p, i) => Math.abs(p.promised - incomes[i].pensionMonthly) >= .005);
  const showPayable = Number(state.config.narrativeMilestones) === 1 &&
    pension.some((p, i) => Math.abs(p.payable - incomes[i].pensionMonthly) >= .005);
  const rules = factRules;
  const control = result.control1985 ?? null;
  const showFundCol = result.years.some(r => shownFundGDP(r) > 0);
  let anyHot = false;
  const hot = (key, value, text) => { const attrs = hotAttrs(rules, key, value); if (attrs) anyHot = true; return [text, attrs]; };
  const hotCell = (key, value) => hot(key, value, hotNumber(rules, key, value));
  const M = v => Number.isFinite(v) ? fx(v / 1e6, 0) : '—';
  const anchors = personAnchors(at(result, PERSONS_ANCHOR_YEAR));
  const boards = result.years.map((r, n) => actuarialRow(r, n ? result.years[n - 1] : null, anchors));
  // Every column of the table: id, header, what it is, whether it is in sight at the start, whether this scenario has
  // it, and its cell. «own» columns exist only in some systems and are shaded. The reader shows or hides them («Columnas»).
  const alarmCell = (r, n) => hot('replacementPct', r.year > BASE_YEAR ? incomes[n].pensionPct : null, incomeCell(incomes[n].pensionPct, floors));
  const COLUMNS = [
    { id: 'pensionGDP', label: 'Gasto en pensiones % PIB', tip: TIP.pensionGDP, on: true, cell: r => fx(r.publicPensionSpendingGDP, 1) },
    { id: 'contribGDP', label: 'Cotizaciones % PIB', tip: TIP.contribGDP, on: true, cell: (r, n) => fx(boards[n].contributionsGDP, 1) },
    { id: 'gapBefore', label: 'Brecha antes de transferencias % PIB', tip: TIP.gapBefore, on: true, cell: r => fx(gapBefore(r), 1) },
    { id: 'gapAfter', label: 'Brecha tras transferencias % PIB', tip: TIP.gapAfter, on: true, cell: r => hotCell('gapGDP', r.pensionGapGDP) },
    { id: 'meiGDP', label: 'MEI % PIB', tip: TIP.meiGDP, on: false, cell: (r, n) => fx(boards[n].meiGDP, 2) },
    { id: 'debtGDP', label: 'Deuda % PIB', tip: TIP.debtGDP, on: true, cell: r => hotCell('debtGDP', r.debtGDP) },
    { id: 'deficitGDP', label: 'Déficit % PIB', tip: TIP.deficitGDP, on: true, cell: r => hotCell('deficitGDP', -r.stateBalanceGDP) },
    { id: 'netPrimary', label: 'Gasto primario sin intereses, crecimiento %', tip: TIP.netPrimary, on: false, cell: (r, n) => (Number.isFinite(boards[n].netPrimaryGrowth) ? fx(boards[n].netPrimaryGrowth, 1) : '—') },
    { id: 'ratio', label: 'Tasa de sustitución %', tip: TIP.ratio, on: true,
      cell: alarmCell },
    { id: 'workersPer', label: 'Cotizantes por pensionista (est.)', tip: TIP.workersPer, on: true, cell: (r, n) => fx(boards[n].contributorsPerPensioner, 2) },
    { id: 'workersPerRetiree', label: 'Ocupados por jubilado', tip: TIP.workersPerRetiree, on: true, cell: (r, n) => fx(boards[n].workersPerRetiree, 2) },
    { id: 'pensioners', label: 'Jubilados, M', tip: PENSIONERS_TIP, on: false, cell: r => fx(pensionersOf(r) / 1e6, 2) },
    { id: 'pension', label: showPaid ? 'Prometida €/mes' : 'Pensión €/mes', tip: showPaid ? 'Pensión previa a los recortes.' : PENSION_TIP, on: true, cell: (r, n) => fx(pension[n].promised) },
    { id: 'accountedPension', label: 'Pensión pagada €/mes', tip: PENSION_TIP, on: true, when: showPaid && showPayable, cell: (r, n) => fx(incomes[n].pensionMonthly) },
    { id: 'paid', label: showPayable ? 'Pagable €/mes' : 'Pagada €/mes', tip: showPayable ? 'Hipótesis de rescate o impago. Queda fuera de las cuentas.' : 'Pensión abonada según el Calendario.', on: true, when: showPaid || showPayable, cell: (r, n) => fx(showPayable ? pension[n].payable : incomes[n].pensionMonthly) },
    { id: 'interest100', label: 'Intereses por 100 € que entran', tip: TIP.interest100, on: true, cell: r => hotCell('interestPer100', interestPer100(r)) },
    { id: 'debtYears', label: 'Deuda, años de ingresos', tip: 'Cuántos años de todos los ingresos públicos haría falta para pagar la deuda.', on: false, cell: r => fx(debtYears(r), 2) },
    { id: 'need100', label: 'Necesidad bruta por 100 € que entran', tip: 'Por cada 100 € de ingresos, la deuda que vence más la parte positiva del ajuste financiero menos el saldo público. Se calcula antes de usar caja. La emisión efectiva puede ser menor. Vacía en el año de partida.', on: false, cell: r => (Number.isFinite(grossNeedPer100(r)) ? fx(grossNeedPer100(r), 0) : '—') },
    { id: 'spend100', label: 'Gasto por 100 € que entran', tip: 'Todo lo que se gasta, intereses incluidos, por cada 100 € de ingresos. Por encima de 100 hay déficit.', on: false, cell: r => fx(spendingPer100(r), 0) },
    { id: 'debtM', label: 'Deuda, M€', tip: 'La deuda pública al acabar el año, en millones de euros de 2026.', on: false, cell: r => M(r.debt) },
    { id: 'taxAllocatedM', label: 'Impuestos asignados a pensiones, M€', tip: 'Incluye la asignación ordinaria y los traspasos del año. Equivale a utilizados más sobrantes.', on: false, cell: (r, n) => taxM(pensionFunding[n].taxAllocation) },
    { id: 'taxUsedM', label: 'Impuestos utilizados en pensiones, M€', tip: 'De lo asignado, lo que cubre pensiones de Clases Pasivas y de la Seguridad Social.', on: false, cell: (r, n) => taxM(pensionFunding[n].taxesUsed) },
    { id: 'taxExcessM', label: 'Impuestos sobrantes para pensiones, M€', tip: 'Asignación sin utilizar en pensiones ese año. No crea un fondo ni reduce automáticamente la deuda.', on: false, cell: (r, n) => taxM(pensionFunding[n].taxesExcess) },
    { id: 'routedM', label: 'Ahorro a pensiones, M€', tip: 'Ingresos reasignados a pensiones por el recorte efectivo de otros gastos de ese año. Ya incluidos en la transferencia de impuestos.', on: false, cell: r => M(r.savingsToPensions ?? 0) },
    { id: 'revM', label: 'Ingresos, M€', tip: 'Todo lo que ingresan las administraciones públicas en el año: impuestos y cotizaciones. Millones de euros de 2026.', on: false, cell: r => M(r.totalPublicRevenue) },
    { id: 'spendM', label: 'Gasto, M€', tip: 'Todo lo que se gasta en el año, intereses y pensiones incluidos. Millones de euros de 2026.', on: false, cell: r => M(r.totalPublicSpending) },
    { id: 'deficitM', label: 'Déficit, M€', tip: 'Lo que se gasta de más en el año, en millones de euros de 2026. En negativo, sobra.', on: false, cell: r => M(-r.stateBalance) },
    { id: 'interestM', label: 'Intereses, M€', tip: 'Lo que se paga en intereses de la deuda en el año, en millones de euros de 2026.', on: false, cell: r => M(r.interest) },
    { id: 'pensionM', label: 'Pensiones, M€', tip: 'Lo que se paga en pensiones en el año, en millones de euros de 2026.', on: false, cell: r => M(r.publicBenefits) },
    { id: 'gdpM', label: 'PIB, M€', tip: 'Lo producido en el año, en millones de euros de 2026.', on: false, cell: r => M(r.gdp) },
    { id: 'fund', own: true, label: 'Fondo % PIB', tip: TIP.fund, on: true, when: showFundCol, cell: r => fx(r.fundedAssetsGDP, 1) },
    { id: 'controlDebt', own: true, label: 'Sin reforma: deuda % PIB', tip: 'El control del experimento: el reparto sin reforma, en el mismo mundo desde 1984.', on: true, when: Boolean(control), cell: r => fx(at(control, r.year)?.debtGDP, 1) },
    { id: 'controlPension', own: true, label: 'Sin reforma: €/mes', tip: 'La pensión media del control: el reparto sin reforma, en el mismo mundo desde 1984.', on: true, when: Boolean(control), cell: r => fx(at(control, r.year)?.averagePensionAnnual / 12) }
  ].filter(c => c.when !== false);
  const isOn = c => columnChoice[c.id] ?? c.on;
  const visible = COLUMNS.filter(isOn);
  $('[data-cx-thead]').innerHTML = `<tr><th scope="col">Año</th>${visible.map(c => `<th scope="col"${c.own ? ' class="cx-own"' : ''} data-tip="${esc(c.tip)}" aria-description="${esc(c.tip)}">${esc(c.label)}</th>`).join('')}</tr>`;
  $('[data-cx-table]').innerHTML = result.years.map((r, n) => `<tr data-year="${r.year}"${r.year === year ? ' class="is-year"' : ''}${breakYear && r.year >= breakYear ? ' data-broken' : ''}><th scope="row">${r.year}</th>${visible.map(c => { const out = c.cell(r, n); const [text, attrs] = Array.isArray(out) ? out : [out, '']; return `<td${c.own ? ' class="cx-own"' : ''}${attrs}>${text}</td>`; }).join('')}</tr>`).join('');
  // The picker: one box per column this scenario has, the common ones first.
  const pick = c => `<label title="${esc(c.tip)}"><input type="checkbox" data-column="${c.id}"${isOn(c) ? ' checked' : ''}> ${esc(c.label)}</label>`;
  $('[data-cx-cols-list]').innerHTML = `<p><b>En todos los sistemas</b></p>${COLUMNS.filter(c => !c.own).map(pick).join('')}${COLUMNS.some(c => c.own) ? `<p><b>Solo de este sistema</b></p>${COLUMNS.filter(c => c.own).map(pick).join('')}` : ''}<p><button type="button" data-columns-reset>Las de partida</button></p>`;
  // 14/12/2026 · The table's legend next to the table, not after the charts' (the readers looked for «columns» in the charts).
  // One line beside the views, and the whole of it in its box: the table keeps its height.
  const tableLegend = $('[data-cx-table-legend]');
  tableLegend.textContent = `Pulsa una fila para elegir el año · el cabecero dice qué mide cada columna · euros de 2026${anyHot ? ' · en rojo, lo que se sale' : ''}`;
  tableLegend.dataset.tip = `Pulsa una fila para elegir el año de las cifras de arriba. Deja el ratón sobre un cabecero para ver qué mide. «Columnas» elige cuáles se ven.${visible.some(c => c.own) ? ' Sombreadas: las que solo tiene este sistema.' : ''} Euros de 2026.${anyHot ? ` ${HOT_LEGEND}` : ''}`;
  // 1.108: the scenario's notes, one short item each, in a fold under the legend: only for the 1985 experiment, closed.
  const noticeBox = $('[data-cx-notice]');
  noticeBox.hidden = true;
  noticeBox.innerHTML = '';
  const notes = result.retro1985 ? retroNote(result, reference, light, state.limits) : [];
  const notesBox = $('[data-cx-notes]');
  notesBox.hidden = !notes.length;
  notesBox.querySelector('summary').textContent = `Notas del experimento desde 1985 (${notes.length})`;
  notesBox.querySelector('ul').innerHTML = notes.map(([title, text]) => `<li><b>${esc(title)}</b> ${esc(text)}</li>`).join('');
  const yearsBox = $('[data-cx-years]'), yearRow = $(`[data-cx-table] tr[data-year="${year}"]`);
  if (yearRow) {
    const head = yearsBox.querySelector('thead')?.offsetHeight ?? 0, top = yearRow.offsetTop - head, bottom = yearRow.offsetTop + yearRow.offsetHeight;
    if (top < yearsBox.scrollTop) yearsBox.scrollTop = top; else if (bottom > yearsBox.scrollTop + yearsBox.clientHeight) yearsBox.scrollTop = bottom - yearsBox.clientHeight;
  }
}

// «Todos los sistemas»: estos ajustes en cada sistema, lado a lado. Solo se calcula con la vista abierta.
let view = 'years';
let systems = { key: null, rows: null, token: 0 };
const USABLE = new Set(PANEL.get('system').options.map(([value]) => value));
async function renderSystems() {
  if (view !== 'systems') return;
  const host = $('[data-cx-systems]');
  const { config, limits } = getState();
  const year = yearNow();
  const key = JSON.stringify([config, limits, systemPreferences]);
  // Returning to a cached comparison must also invalidate any pending request.
  const mine = ++systems.token;
  if (systems.key !== key) {
    host.innerHTML = note('Calculando cada sistema con estos ajustes…');
    try {
      const rows = await loadComparison(config, limits, { includeMixedGradual: true, preferences: systemPreferences });
      if (mine !== systems.token) return;
      systems = { key, rows, token: mine };
    } catch (error) {
      if (mine === systems.token) host.innerHTML = note('No se han podido calcular los sistemas. Cambia de vista y vuelve a probar.');
      console.error(error);
      return;
    }
  }
  const current = activeSystemKey(config);
  const rules = hotRules(limits ?? DEFAULT_LIMITS);
  // A row over the counterfactual of 1985, which reaches 2026 by its own road.
  let headed = false;
  const body = systems.rows.map(entry => {
    const head = entry.wholeSystem && !headed ? (headed = true, `<tr class="cx-group"><th scope="rowgroup" colspan="16">Contrafactual: llega a 2026 por su propio camino</th></tr>`) : '';
    const verdict = computeVerdict(entry.result, { config: entry.config, limits });
    const light = sustainabilityLight(verdict, riskPathOf(verdict));
    const r = at(entry.result, year), last = at(entry.result, otherYear(year));
    const b = actuarialRow(r, at(entry.result, year - 1), personAnchors(at(entry.result, PERSONS_ANCHOR_YEAR)));
    const mineRow = entry.key === current;
    const income = retirementIncome(r);
    const floors = incomeFloors(entry.config, limits);
    const incomeAlarm = hotAttrs(rules, 'replacementPct', year > BASE_YEAR ? income.pensionPct : null);
    return `${head}<tr${mineRow ? ' class="is-mine"' : ''}><th scope="row">${esc(entry.label)}${hasCustomSystem(entry.config) ? ' · personalizado' : ''}</th><td class="cx-state" data-state="${light.state}">${esc(light.headline)}</td>
      <td>${fx(r?.publicPensionSpendingGDP, 1)}</td><td>${fx(b?.contributionsGDP, 1)}</td><td>${fx(b?.gapBeforeTransfersGDP, 1)}</td><td${hotAttrs(rules, 'gapGDP', r?.pensionGapGDP)}>${hotNumber(rules, 'gapGDP', r?.pensionGapGDP)}</td>
      <td${hotAttrs(rules, 'debtGDP', r?.debtGDP)}>${hotNumber(rules, 'debtGDP', r?.debtGDP, 0)}</td><td>${hotNumber(rules, 'debtGDP', last?.debtGDP, 0)}</td><td${hotAttrs(rules, 'deficitGDP', b?.deficitGDP)}>${hotNumber(rules, 'deficitGDP', b?.deficitGDP)}</td>
      <td${incomeAlarm}>${incomeCell(income.pensionPct, floors)}</td>
      <td>${fx(b?.contributorsPerPensioner, 2)}</td><td>${fx(b?.workersPerRetiree, 2)}</td><td>${fx(income.pensionMonthly)}</td>
      <td${hotAttrs(rules, 'interestPer100', interestPer100(r))}>${hotNumber(rules, 'interestPer100', interestPer100(r))}</td><td class="cx-own">${fx(r?.fundedAssetsGDP, 1)}</td>
      <td>${mineRow ? 'El que tienes abierto' : USABLE.has(entry.key) ? `<button type="button" data-use-system="${entry.key}">Usar</button>` : 'Solo para comparar'}</td></tr>`;
  }).join('');
  const th = (title, text, own = false) => `<th scope="col"${own ? ' class="cx-own"' : ''} data-tip="${esc(title)}" aria-description="${esc(title)}">${text}</th>`;
  const comparedNote = systems.rows.some(entry => !USABLE.has(entry.key) && entry.key !== current)
    ? ' «Solo para comparar» indica que el sistema no figura en el selector. El veredicto se calcula con tus ajustes.' : '';
  host.innerHTML = `<p class="cx-note">«Usar» recupera las reglas de cada sistema mientras editas este escenario en esta pestaña. Puedes recuperar hasta tres versiones desplazadas por sistema. Para guardar una en la biblioteca, selecciónala primero. Solo se guarda el sistema activo. Puedes recuperar su plantilla en «El sistema». Todos comparten el mismo mundo, ${productivityReading({ years: [] }, config).world}, que se cambia en «El mundo». Columna sombreada: el fondo. Un cero indica que no hay saldo y una raya indica que falta el dato.${comparedNote}</p><table class="cx-table cx-yeartable"><thead><tr><th scope="col">Sistema, con tus ajustes</th><th scope="col">Veredicto</th>${th('Pensiones públicas sobre el PIB.', `Gasto en pensiones ${year} % PIB`)}${th('Cotizaciones que pagan pensiones, sin el MEI, sobre el PIB.', `Cotizaciones ${year} % PIB`)}${th('Pensiones menos cotizaciones, sobre el PIB.', `Brecha antes de transferencias ${year} % PIB`)}${th('Lo que falta tras los impuestos asignados a pensiones y las mutuas, sobre el PIB.', `Brecha tras transferencias ${year} % PIB`)}${th(`Deuda pública sobre el PIB. Referencia UE: ${EU_DEBT_REFERENCE} %.`, `Deuda ${year} % PIB`)}${th('La deuda del otro año, para ver adónde va.', `Deuda ${otherYear(year)} % PIB`)}${th(`Déficit sobre el PIB. Referencia UE: ${EU_DEFICIT_REFERENCE} %.`, `Déficit ${year} % PIB`)}${th(TIP.ratio, `Tasa de sustitución ${year} %`)}${th(TIP.workersPer, `Cotizantes por pensionista ${year} (est.)`)}${th(TIP.workersPerRetiree, `Ocupados por jubilado ${year}`)}${th(PENSION_TIP, `Pensión ${year} €/mes`)}${th('De cada 100 € de ingresos públicos, cuántos se van en intereses: la regla del veredicto.', `Intereses ${year} por 100 € que entran`)}${th('Dinero guardado en un fondo de pensiones, sobre el PIB.', `Fondo ${year} % PIB`, true)}<th scope="col"></th></tr></thead><tbody>${body}</tbody></table>`;
}
function setView(next) {
  view = next;
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-selected', String(b.dataset.view === view));
  $('[data-cx-systems]').hidden = view !== 'systems';
  $('[data-cx-years]').hidden = view !== 'years';
  $('[data-cx-cols]').hidden = view !== 'years';
  $('[data-cx-table-legend]').hidden = view !== 'years';
  renderSystems();
}
$('.cx-views').addEventListener('click', event => { const b = event.target.closest('[data-view]'); if (b) setView(b.dataset.view); if (event.target.closest('[data-columns-reset]')) { resetColumns(); renderRoad(); } });
$('.cx-views').addEventListener('change', event => { const c = event.target.closest('[data-column]'); if (c) { setColumn(c.dataset.column, c.checked); renderRoad(); } });
$('[data-cx-systems]').addEventListener('click', event => { const b = event.target.closest('[data-use-system]'); if (b) chooseSystem(b.dataset.useSystem); });

// Atajos: año, pestaña y vista sin dejar el teclado.
const ALL_TABS = () => [...document.querySelectorAll('[data-cx-tabs] [data-chapter]')].map(b => b.dataset.chapter);
function moveYear(step) { setYear(yearNow() + step); }
function moveTab(step) {
  const tabs = ALL_TABS();
  chapter = tabs[(tabs.indexOf(chapter) + step + tabs.length) % tabs.length];
  query = ''; $('[data-cx-search]').value = '';
  renderPanel();
  document.querySelector(`[data-cx-tabs] [data-chapter="${chapter}"]`)?.focus();
}
document.addEventListener('keydown', event => {
  if (event.altKey && !event.ctrlKey && !event.metaKey) {
    const act = { ArrowLeft: () => moveYear(-1), ArrowRight: () => moveYear(1), ArrowUp: () => moveTab(-1), ArrowDown: () => moveTab(1),
      v: () => setView(view === 'years' ? 'systems' : 'years'), V: () => setView(view === 'years' ? 'systems' : 'years') }[event.key];
    if (act) { event.preventDefault(); act(); }
    return;
  }
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.target.closest('input, select, textarea')) { event.preventDefault(); $('[data-cx-search]').focus(); }
});

// Escenarios guardados en este navegador. Reintentar solo vuelve a leer la lista.
const libraryWarning = document.createElement('p');
libraryWarning.className = 'cx-notice';
libraryWarning.hidden = true;
libraryWarning.innerHTML = `<span role="alert">${esc(LIBRARY_READ_ERROR)}</span> <button type="button">Reintentar</button>`;
$('[data-cx-storage]').after(libraryWarning);
libraryWarning.querySelector('button').addEventListener('click', () => {
  renderSaved();
  renderOriginal();
  renderOriginalButtons();
});
function showLibraryError(error) {
  if (error?.message === LIBRARY_READ_ERROR) libraryWarning.hidden = false;
}
function renderSaved() {
  let list;
  try {
    list = getSavedCustomScenarios({ strict: true });
    libraryWarning.hidden = true;
  } catch (error) {
    showLibraryError(error);
  }
  const notice = $('[data-cx-other-lab]');
  const names = otherLabNames();
  notice.hidden = !names.length;
  notice.querySelector('span').textContent = names.length ? `Del simulador anterior: ${names.join(' · ')}.` : '';
  const select = $('[data-cx-saved]');
  const was = select.value;
  const option = s => `<option value="${esc(s.id)}"${s.id === was ? ' selected' : ''}>${esc(s.name)}${s.trial ? esc(' · '+s.selectedYear+' · '+s.trial.position+(s.trial.centile?' · centil '+s.trial.centile:'')+' · '+s.trial.method) : ''}</option>`;
  // Lo guardado en este navegador y, aparte, los supuestos de otras instituciones (src/domain/reference-profiles.js).
  // Primero, una opción neutra (1.98.1): un supuesto ya elegido al llegar parecía abierto (revisión del 28/11/2026).
  const empty = list ? 'Ninguno guardado' : 'Lista no disponible';
  select.innerHTML = `<option value=""${was ? '' : ' selected'}>Elegir…</option>`
    + `<optgroup label="En este navegador">${list?.length ? list.map(option).join('') : `<option value="" disabled>${empty}</option>`}</optgroup>`
    + `<optgroup label="Supuestos de otros">${REFERENCE_PROFILES.map(option).join('')}</optgroup>`
    + (PROPOSAL_PROFILES.length ? `<optgroup label="Propuestas">${PROPOSAL_PROFILES.map(option).join('')}</optgroup>` : '');
  renderSavedButtons();
}
function renderSavedButtons() {
  const id = $('[data-cx-saved]').value;
  $('[data-cx-open]').disabled = !id;
  $('[data-cx-delete]').disabled = !id || isReferenceProfile(id);
}

// The warning must survive recalculations, toolbar messages and failed saves.
function renderStorageNotice() {
  const box = $('[data-cx-storage]');
  const message = stateStorageNotice();
  if (box.querySelector('span').textContent !== message) box.querySelector('span').textContent = message;
  box.hidden = !message;
}
$('[data-cx-recover]').addEventListener('click', () => {
  // Export this tab's in-memory copy, including its own year and limits.
  const text = JSON.stringify(scenarioFile(getState()), null, 1);
  handOver(new Blob([text], { type: 'application/json' }), 'pensiones-lab-escenario-temporal.json');
});

function renderToolbar() {
  renderStorageNotice();
  const config = getState().config, year = yearNow();
  const system = PANEL.get('system');
  $('[data-cx-system]').innerHTML = optionsHtml(systemOptions(system.options), system.read(config), String, scenarioSystemName(config));
  const context = Object.keys(systemPreferences).length ? sharedScenario(config, DEFAULT_CONFIG, null, null, systemPreferences).hash : '';
  for (const link of document.querySelectorAll('a[href^="graficos.html"], a[href^="riesgo.html"]')) link.setAttribute('href', link.getAttribute('href').split('#')[0] + context);
  $('[data-cx-year]').value = year;
  $('[data-cx-undo]').disabled = !past.length;
  $('[data-cx-redo]').disabled = !future.length;
  $('[data-cx-reset]').disabled = sameConfig(config, TODAY_CONFIG) && !getState().budgetPlan && !getState().squeezePlan && !Object.keys(systemPreferences).length;
}

// Un cambio: por el almacén (validado), guardando la configuración anterior para «Deshacer».
function apply(key, value, resetSystem = false) {
  const snapshot = snap(), before = snapshot.config;
  const row = ROWS.find(r => r.entry.key === key);
  try {
    const patch = resetSystem ? settingsPatch('system', value, DEFAULT_CONFIG)
      : (key === 'clauseReading' || PANEL.has(key)) ? settingsPatch(key, value, before, systemPreferences) : row.control.write(value, before);
    updateScenario({ config: patch });
    systemPreferences = rememberSystem(snapshot.systemPreferences, before, systemChoice(getState().config), key === 'system' ? value : null);
    errors.delete(key);
    past.push(snapshot); future.length = 0;
  } catch (error) {
    errors.set(key, configErrorText(error, 'Ese valor no encaja con otro ajuste del escenario.'));
  }
  renderPanel(); renderToolbar();
}
// Cambiar la configuración entera (reglas de hoy, importar, enlace), con deshacer.
// «Deshacer» guarda configuración y límites; el año consultado no es un cambio del escenario.
const snap = () => {
  const { config, limits, budgetPlan, squeezePlan } = readCurrentState();
  return { config, limits, budgetPlan, squeezePlan, systemPreferences };
};
function replaceWhole(config, { selectedYear = null, limits = null, budgetPlan = null, squeezePlan = null, preferences = {} } = {}) {
  const before = snap();
  replaceConfig(config, { selectedYear, limits, budgetPlan, squeezePlan });
  systemPreferences = preferences;
  past.push(before); future.length = 0;
  errors.clear();
  renderToolbar(); renderPanel();
}
function travel(from, to) {
  // A queued external change may synchronously invalidate both stacks.
  const current = snap();
  if (!from.length) return;
  to.push(current);
  const back = from.pop();
  replaceConfig(back.config, { limits: back.limits, budgetPlan: back.budgetPlan, squeezePlan: back.squeezePlan });
  systemPreferences = back.systemPreferences;
  renderToolbar(); renderPanel();
}

function parse(input) {
  if (input.type === 'checkbox') return input.checked;
  if (input.tagName === 'SELECT') return JSON.parse(input.value);
  return readConsoleNumber(input.value);
}

function applyAgenda(input) {
  const before = snap();
  try {
    const patch = editAutomationAgenda(before.config, { ...input.dataset, action: input.dataset.automationAction, value: input.value });
    updateScenario({ config: patch });
    past.push(before);
    future.length = 0;
    errors.delete('automationSchedule');
  } catch (error) {
    errors.set('automationSchedule', error.message);
  }
  renderPanel(); renderToolbar();
}

const panel = $('[data-cx-panel]');
panel.addEventListener('change', event => {
  const agenda = event.target.closest('[data-automation]');
  if (agenda) { applyAgenda(agenda); return; }
  const own = event.target.closest('[data-x]');
  if (own) { applyOwn(own); return; }
  const input = event.target.closest('[data-key]');
  if (!input) return;
  const value = parse(input);
  if (input.type === 'number' && !Number.isFinite(value)) { errors.set(input.dataset.key, 'Escribe un número.'); renderPanel(); return; }
  // The box's limits are the console's: the browser does not hold typed values to them (1.82).
  if (input.type === 'number' && (value < Number(input.min) || value > Number(input.max))) {
    errors.set(input.dataset.key, `Entre ${settingNumber(Number(input.min))} y ${settingNumber(Number(input.max))}.`); renderPanel(); return;
  }
  if (input.dataset.key === 'system') chooseSystem(value);
  else apply(input.dataset.key, value);
});
panel.addEventListener('click', event => {
  if (event.target.closest('[data-reset-system]')) {
    const { config } = readCurrentState();
    if (!hasCustomSystem(config)) return;
    apply('system', systemChoice(config), true);
    if (!errors.has('system')) say('Plantilla de este sistema recuperada. Deshacer vuelve a tus ajustes.');
    return;
  }
  const fold = event.target.closest('[data-cx-fold]');
  if (fold) {
    const id = fold.dataset.cxFold;
    if (!openFolds.delete(id)) openFolds.add(id);
    renderPanel();
    document.querySelector(`[data-cx-fold="${CSS.escape(id)}"]`)?.focus();
    return;
  }
  const tab = event.target.closest('[data-chapter]');
  if (tab) { chapter = tab.dataset.chapter; query = ''; $('[data-cx-search]').value = ''; renderPanel(); return; }
  const agenda = event.target.closest('[data-automation-action]');
  if (agenda) { applyAgenda(agenda); return; }
  const add = event.target.closest('[data-cal-add]');
  if (add) { applyCalendar(add.dataset.calAdd, { add: true }); return; }
  const remove = event.target.closest('[data-cal-remove]');
  if (remove) { applyCalendar(remove.dataset.calRemove, { index: Number(remove.dataset.index), remove: true }); return; }
  const drop = event.target.closest('[data-x="drop-unassigned"]');
  if (drop) { applyOwn(drop); return; }
  const recalculate = event.target.closest('[data-ricos-recalculate]');
  if (recalculate || event.target.closest('[data-ricos-reset]')) {
    const before = snap(), { config } = before;
    if (!confirmSqueeze(config)) return;
    const plan = recalculate ? squeezeShown(config) : null;
    try {
      updateScenario({ config: squeezePatch(config, plan ?? SQUEEZE_DEFAULTS), squeezePlan: plan });
      past.push(before); future.length = 0;
      errors.delete('ricos:mode');
    }
    catch (error) { errors.set('ricos:mode', ownErrorText(error)); }
    renderPanel(); renderToolbar();
  }
});
$('[data-cx-search]').addEventListener('input', event => { query = event.target.value; renderPanel(); });
// Choosing a system says what it starts from; like a link's notice, it stays past the first «Calculando…».
const chooseSystem = value => { apply('system', value); const text = systemNotice(value);
  // A switch from an imported transition can keep its own pace, portfolio
  // and goal. The reference recipe's notice would announce different rules.
  if (errors.has('system')) return;
  const { config } = getState();
  const custom = hasCustomSystem(config) || isFundedTransition(config);
  const goal = ['mixed', 'funded'].includes(config.system) ? ` Objetivo del fondo sobre la cuota de jubilación del ${transitionGoalText(config)}.` : '';
  linkNotice = custom
    ? `${scenarioSystemName(config)} con tus reglas.${goal} Consulta los ajustes en «El sistema».`
    : text || scenarioSystemName(config);
  say(linkNotice);
};
$('[data-cx-system]').addEventListener('change', event => chooseSystem(event.target.value));
$('[data-cx-year]').addEventListener('change', event => {
  const v = readConsoleNumber(event.target.value);
  if (Number.isFinite(v)) setYear(v); else renderToolbar();
});
$('[data-cx-table]').addEventListener('click', event => {
  const tr = event.target.closest('tr[data-year]');
  if (tr) setYear(Number(tr.dataset.year));
});
$('[data-cx-undo]').addEventListener('click', () => travel(past, future));
$('[data-cx-redo]').addEventListener('click', () => travel(future, past));
// «Reglas de hoy» also puts «Guardados» back on «Elegir…»: nothing saved is open (1.99.1).
$('[data-cx-reset]').addEventListener('click', () => { replaceWhole(DEFAULT_CONFIG); $('[data-cx-saved]').value = ''; renderSavedButtons(); say('Reglas de hoy. Deshacer vuelve atrás.'); });
document.addEventListener('keydown', event => {
  if (!(event.ctrlKey || event.metaKey) || event.target.closest('input, select, textarea')) return;
  if (event.key.toLowerCase() === 'z') { event.preventDefault(); travel(event.shiftKey ? future : past, event.shiftKey ? past : future); }
  if (event.key.toLowerCase() === 'y') { event.preventDefault(); travel(future, past); }
});

// Guardar, abrir y borrar escenarios del navegador.
$('[data-cx-save]').addEventListener('click', () => {
  try { const entry = saveCustomScenario($('[data-cx-name]').value); $('[data-cx-name]').value = ''; renderSaved(); $('[data-cx-saved]').value = entry.id; say(`Guardado: «${entry.name}».`); }
  catch (error) { showLibraryError(error); say(`No se ha guardado: ${error?.message ?? error}`); }
});
$('[data-cx-saved]').addEventListener('change', renderSavedButtons);
$('[data-cx-open]').addEventListener('click', () => {
  const profile = referenceProfile($('[data-cx-saved]').value);
  if (profile) {
    try { replaceWhole(profileConfig(profile)); say(`Abierto: «${profile.name}». ${profile.says}`); }
    catch (error) { say(`No se ha abierto: ${error?.message ?? error}`); }
    return;
  }
  const before = snap();
  let found;
  try { found = loadCustomScenario($('[data-cx-saved]').value); }
  catch (error) { showLibraryError(error); say(`No se ha abierto: ${error?.message ?? error}`); return; }
  if (!found) { say('No se encuentra ese escenario.'); renderSaved(); return; }
  systemPreferences = {};
  past.push(before); future.length = 0; errors.clear();
  say(`Abierto: «${found.name}».`); renderToolbar(); renderPanel();
});
$('[data-cx-delete]').addEventListener('click', () => {
  const select = $('[data-cx-saved]');
  const name = select.selectedOptions[0]?.textContent ?? '';
  if (!select.value || !confirm(`¿Borrar «${name}» de este navegador? No se puede deshacer.`)) return;
  try { deleteCustomScenario(select.value); say(`Borrado: «${name}».`); } catch (error) { showLibraryError(error); say(`No se ha borrado: ${error?.message ?? error}`); return; }
  renderSaved();
});

// Exportar e importar. Cada archivo lleva su sello (versión, metodología, datos, fecha y enlace).
const today = () => new Date().toISOString().slice(0, 10);
// Guardar: src/shared/save-file.js (su propio «Guardar como» donde se puede).
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const FILES = {
  series: () => [`pensiones-lab-series-escenario-${today()}.csv`, 'text/csv', '.csv'],
  seriesAll: () => [`pensiones-lab-series-y-sistemas-${today()}.csv`, 'text/csv', '.csv'],
  dictionary: () => [`pensiones-lab-diccionario-${today()}.csv`, 'text/csv', '.csv'],
  comparison: () => [`pensiones-lab-comparacion-${today()}.json`, 'application/json', '.json'],
  json: () => [`pensiones-lab-escenario-${today()}.json`, 'application/json', '.json'],
  library: () => [`pensiones-lab-biblioteca-${today()}.json`, 'application/json', '.json'],
  excel: () => [`pensiones-lab-${today()}.xlsx`, XLSX, '.xlsx']
};
async function runsOf(state, withSystems, preferences) {
  const [others, own] = await Promise.all([withSystems ? loadComparison(state.config, state.limits, { includeMixedGradual: true, preferences }) : [], simulateAsync(state.config)]);
  return { others, own, runs: [{ key: 'tu_escenario', result: own }, ...others.map(s => ({ key: s.key, result: s.result }))] };
}
const csv = text => new Blob([text], { type: 'text/csv;charset=utf-8' });
const EXPORTS = {
  async series(s, preferences, period) { const { runs } = await runsOf(s, false); return csv(seriesFileText(runs, s.config, exportStamp(s.config, { budgetPlan: s.budgetPlan, squeezePlan: s.squeezePlan }), period)); },
  async seriesAll(s, preferences, period) { const { runs } = await runsOf(s, true, preferences); return csv(seriesFileText(runs, s.config, exportStamp(s.config, { budgetPlan: s.budgetPlan, squeezePlan: s.squeezePlan, preferences }), period)); },
  dictionary(state) { return csv(dictionaryFileText(state.config, exportStamp(state.config, { budgetPlan: state.budgetPlan, squeezePlan: state.squeezePlan }))); },
  comparison(state, preferences) { return new Blob([JSON.stringify(comparisonFile(state, preferences), null, 1)], { type: 'application/json' }); },
  json(state) { return new Blob([JSON.stringify(scenarioFile(state), null, 1)], { type: 'application/json' }); },
  library(file) {
    if (!file.scenarios.length) throw new Error('No hay escenarios disponibles para exportar en Guardados.');
    return new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
  },
  async excel(state, preferences) { const { others, own } = await runsOf(state, true, preferences);
    return new Blob([buildModelsXlsxBytes({ state, systems: others, activeResult: own, preferences })], { type: XLSX }); }
};
async function copyLink() {
  const state = readCurrentState();
  const link = exportStamp(state.config, { budgetPlan: state.budgetPlan, squeezePlan: state.squeezePlan, preferences: systemPreferences }).link;
  // A link over the length the reader accepts would open nothing: say so instead (src/shared/share-link.js).
  if (!link) { say('Este escenario es demasiado grande para un enlace: usa «JSON comparación» para guardar también las alternativas.'); return; }
  try { await navigator.clipboard.writeText(link); say('Enlace copiado.'); } catch { say(`Enlace: ${link}`); }
}
$('[data-cx-io]').addEventListener('click', async event => {
  const button = event.target.closest('[data-export]');
  if (!button) return;
  const kind = button.dataset.export;
  if (kind === 'import') { $('[data-cx-file]').click(); return; }
  if (kind === 'link') { await copyLink(); return; }
  const [name, mime, ext] = FILES[kind]();
  try {
    const notice = kind === 'library' ? savedLibraryNotice() : null;
    if (notice === LIBRARY_READ_ERROR) throw new Error(notice);
    // The picker can stay open while another tab replaces the scenario or library.
    const snapshot = kind === 'library' ? exportSavedScenarios(exportStamp(null)) : readCurrentState();
    const preferences = systemPreferences;
    const period = $('[data-cx-period]')?.value ?? 'projection';
    const message = await saveFile({ name, mime, ext, make: () => { say('Preparando el archivo…'); return EXPORTS[kind](snapshot, preferences, period); } });
    say(notice ? `${message} Solo se exportan los escenarios legibles. ${notice}` : message);
  } catch (error) {
    showLibraryError(error);
    say(`No se ha podido exportar. ${error?.message ?? error}`);
  }
});
// A scrollable list keeps even a long set of warnings readable. Escape cancels.
function confirmImport({ name, modelName, notice, notes, retained, changes, complete }) {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('data-cx-import-review', '');
  dialog.setAttribute('aria-labelledby', 'cx-import-title');
  dialog.style.cssText = 'max-width:min(620px,90vw);border:1px solid var(--ink);overflow-wrap:anywhere;font-size:14px';
  dialog.innerHTML = `<form method="dialog">
    <strong id="cx-import-title">Revisar la importación de ${esc(name)}</strong>
    <p>Escenario resultante · ${esc(modelName)}. ${esc(retained)}</p>
    ${notice ? `<p>${esc(notice)}</p>` : ''}
    <div tabindex="0" style="max-height:48vh;overflow:auto;margin:1em 0">
      ${notes.length ? `<strong>Avisos (${notes.length})</strong><ul style="padding-left:1.5em">${notes.map(note => `<li>${esc(note)}</li>`).join('')}</ul>` : ''}
      ${changes.length ? `<table style="width:100%;text-align:left;border-spacing:8px">
        <thead><tr><th scope="col">Qué cambia</th><th scope="col">Ahora</th><th scope="col">Al importar</th></tr></thead>
        <tbody>${changes.map(([key, from, to]) => `<tr><th scope="row">${esc(key)}</th><td>${esc(from)}</td><td>${esc(to)}</td></tr>`).join('')}</tbody>
      </table>` : '<p>Se mantienen los ajustes actuales.</p>'}
    </div>
    <button value="cancel" autofocus>${changes.length ? 'Cancelar' : 'Cerrar'}</button>
    ${changes.length ? `<button value="apply">${complete ? 'Sustituir escenario' : 'Aplicar cambios'}</button>` : ''}
  </form>`;
  // Shortcuts such as Ctrl+Z must not change the scenario behind the review.
  dialog.addEventListener('keydown', event => event.stopPropagation());
  document.body.append(dialog);
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'apply');
    }, { once: true });
    dialog.showModal();
  });
}
// A library import can add entries only. Resolve the names and validate each
// snapshot before the user decides, then check the original list again on apply.
async function reviewLibrary(file, filename) {
  const before = getSavedCustomScenarios({ strict: true });
  const result = mergeLibraryFile(before, file);
  const summary = `Nuevos: ${result.added} · Ya guardados: ${result.repeated} · Omitidos: ${result.skipped} · De Demarquía Lab: ${result.otherLab}`;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('data-cx-library-review', '');
  dialog.setAttribute('aria-labelledby', 'cx-library-title');
  dialog.style.cssText = 'max-width:min(840px,90vw);border:1px solid var(--ink);overflow-wrap:anywhere;font-size:14px';
  const lines = result.rows.map(({ name, entry, reason }) => {
    const limits = entry?.limits;
    const action = reason ? configErrorText(reason, 'Ajustes no válidos.')
      : entry.name === name ? 'Añadir' : `Añadir como «${entry.name}»`;
    const details = limits ? importLimits(limits).map(esc).join('<br>') : '—';
    return `<tr><th scope="row">${esc(name)}</th><td>${esc(entry ? scenarioSystemName(entry.config) : '—')}</td><td style="white-space:nowrap">${entry?.selectedYear ?? '—'}</td><td>${details}</td><td>${esc(action)}</td></tr>`;
  }).join('');
  dialog.innerHTML = `<form method="dialog">
    <strong id="cx-library-title">Revisar biblioteca · ${esc(filename)}</strong>
    <p>${esc(summary)}</p>
    <p>Se conservan tus guardados y el escenario abierto. Los nombres repetidos reciben un sufijo.</p>
    ${lines ? `<div tabindex="0" style="max-height:48vh;overflow:auto;margin:1em 0">
      <table style="width:100%;text-align:left;border-spacing:8px">
        <thead><tr><th scope="col">Nombre</th><th scope="col">Sistema</th><th scope="col" style="white-space:nowrap">Año</th><th scope="col">Límites</th><th scope="col">Acción</th></tr></thead>
        <tbody>${lines}</tbody></table></div>` : '<p>La biblioteca está vacía.</p>'}
    <button value="cancel" autofocus>${result.added ? 'Cancelar' : 'Cerrar'}</button>
    ${result.added ? '<button value="apply">Añadir a Guardados</button>' : ''}
  </form>`;
  dialog.addEventListener('keydown', event => event.stopPropagation());
  document.body.append(dialog);
  const choice = new Promise(resolve => dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true }));
  dialog.showModal();
  const apply = await choice;
  dialog.remove();
  if (!result.added || apply !== 'apply') return 'Sin cambios en Guardados.';
  importSavedScenarios(file, before);
  renderSaved();
  return `Biblioteca incorporada. ${summary}`;
}

$('[data-cx-file]').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > MAX_IMPORT_BYTES) throw new Error(`pesa ${num(file.size / 1048576, 1)} MB y el máximo es ${num(MAX_IMPORT_BYTES / 1048576)} MB`);
    const text = (await file.text()).trim();
    if (text.startsWith('[') || text.startsWith('{')) {
      const data = JSON.parse(text);
      if (Array.isArray(data) || Object.hasOwn(data, 'scenarios') || data.kind === LIBRARY_FILE_KIND) {
        say(await reviewLibrary(data, file.name));
        return;
      }
    }
    say(await importModel(new Uint8Array(await file.arrayBuffer()), file.name, { readCurrentState: () => ({ ...readCurrentState(), preferences: systemPreferences }), sameConfig, confirmImport, replaceWhole }));
  } catch (error) {
    showLibraryError(error);
    say(`No se ha importado ${file.name}: ${error instanceof SyntaxError ? 'no es un JSON válido.' : configErrorText(error, 'no se puede leer.')}`);
  }
});

// La ayuda: al pasar el ratón o al enfocar el «?», nunca como texto en la página.
const tip = $('[data-cx-tooltip]');
const showTip = button => {
  if (!button.dataset.tip) return;
  tip.replaceChildren(Object.assign(document.createElement('span'), { textContent: button.dataset.tip }));
  if (button.dataset.more) tip.append(Object.assign(document.createElement('small'), { textContent: button.dataset.more }));
  tip.hidden = false;
  const box = button.getBoundingClientRect();
  const width = Math.min(380, window.innerWidth - 24);
  // Beside a «?» button; under the name of a figure or of a column, so the box never covers what it explains.
  const beside = button.matches('.cx-tip, .cx-keys');
  tip.style.width = `${width}px`;
  tip.style.left = `${Math.max(12, Math.min(beside ? box.right + 8 : box.left, window.innerWidth - width - 12))}px`;
  tip.style.top = `${Math.max(12, Math.min(beside ? box.top - 4 : box.bottom + 4, window.innerHeight - tip.offsetHeight - 12))}px`;
};
const hideTip = () => { tip.hidden = true; };
for (const kind of ['mouseover', 'focusin']) document.addEventListener(kind, event => { const b = event.target.closest?.('[data-tip]'); if (b) showTip(b); });
for (const kind of ['mouseout', 'focusout']) document.addEventListener(kind, event => { if (event.target.closest?.('[data-tip]')) hideTip(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') hideTip(); });

// Un enlace con #escenario=…: se abre, y «Deshacer» devuelve el escenario que había.
// What the link says stays on screen through the first calculation («Calculando…» does not cover it).
let linkNotice = null;
// A quick-view link must go through the same review as a comparison file, never auto-apply.
async function reviewQuickView(hash) {
  const view = readQuickHash(hash);
  if (!view) return 'El enlace de vista rápida está incompleto o usa otro método. Se mantiene tu escenario.';
  const [, config] = quickPair(view);
  if (view.profile === 'stages') {
    openAutomation({ config, selectedYear: view.year }, quickTrial(view));
    return 'Trayectoria temporal de la vista rápida. Revisa las hipótesis antes de calcular. Tu escenario se conserva.';
  }
  const file = comparisonFile({ config, selectedYear: view.year, limits: DEFAULT_LIMITS });
  return importModel(new TextEncoder().encode(JSON.stringify(file)), 'vista-rapida.json', {
    readCurrentState: () => ({ ...readCurrentState(), preferences: systemPreferences }),
    sameConfig, confirmImport, replaceWhole, requireReview: true
  });
}
function openScenarioLink() {
  if (location.hash.startsWith('#rapida=')) {
    const hash = location.hash;
    history.replaceState(null, '', location.pathname + location.search);
    reviewQuickView(hash).then(message => { linkNotice = message; say(message); })
      .catch(() => say('No se pudo revisar la vista rápida. Vuelve a abrir la comparación.'));
    return;
  }
  const shared = decodeScenarioHash(location.hash, DEFAULT_CONFIG, validateConfig);
  if (!shared) return;
  linkNotice = shared.rejected ?? 'Abierto el escenario del enlace. Deshacer vuelve al anterior.';
  if (!shared.rejected) replaceWhole(shared.config, { budgetPlan: shared.budgetPlan, squeezePlan: shared.squeezePlan, preferences: shared.preferences });
  say(linkNotice);
  // PL-4.0b · A link that belongs to the sibling application keeps its address, and the notice opens it there.
  if (shared.otherLab) {
    const status = $('[data-cx-status]');
    status.innerHTML = `${esc(linkNotice)} <a href="${esc(siblingLabLink(location.hash))}">${esc(SIBLING_LAB_LABEL)}</a>`;
  // PL-4.0c · The address loses the link only once the scenario is stored, under this application's own key
  // (src/shared/scenario-store.js): a reload opens it again. When it could not be stored, the link stays.
  } else if (shared.rejected || !stateSaveFailed()) history.replaceState(null, '', location.pathname + location.search);
}

// Pasting a link into an open console can change just the fragment, without a new page load.
openScenarioLink();
window.addEventListener('hashchange', openScenarioLink);

// Un escenario que el motor no sabe calcular: se dice en el veredicto.
const failure = {
  show() {
    failed = true;
    $('[data-cx-story]').hidden = true;
    const road = $('[data-cx-verdict]');
    road.dataset.state = 'breaks';
    road.innerHTML = '<strong>No se ha podido calcular este escenario.</strong><span>Algún ajuste tiene un valor con el que el motor no sabe hacer las cuentas. Deshaz el último cambio o vuelve a las reglas de hoy.</span>';
    $('[data-cx-facts]').innerHTML = '';
    say('');
    delete document.documentElement.dataset.cxBusy;
    $('.cx-road').removeAttribute('aria-busy');
  },
  clear() { failed = false; }
};

// While a scenario is calculated, the charts and the table still show the previous one. The verdict says so, and
// of which system they are, so that no figure is read as the new system's (1.87.1).
function staleNotice(config) {
  const road = $('[data-cx-verdict]');
  const { headline, detail, legend } = calculatingText(config, latest?.state.config ?? null);
  if (legend) { const chartLegend = $('[data-cx-legend]'); chartLegend.textContent = legend; chartLegend.dataset.tip = ''; }
  // Screen readers wait for the verdict instead of reading the interim notice on every change (review of 1.87.1).
  $('.cx-road').setAttribute('aria-busy', 'true');
  ++systems.token;
  for (const button of document.querySelectorAll('[data-use-system]')) button.disabled = true;
  delete road.dataset.state;
  road.title = '';
  // The story is the previous scenario's: hidden until the new one is calculated.
  $('[data-cx-story]').hidden = true;
  road.innerHTML = `<strong>${esc(headline)}</strong>${detail ? `<span>${esc(detail)}</span>` : ''}`;
  $('[data-cx-facts]').innerHTML = '';
  renderChanges(config);
}

bindScenario({
  load: async state => {
    const [result, reference] = await Promise.all([simulateAsync(state.config), simulateAsync(DEFAULT_CONFIG)]);
    return { result, reference };
  },
  failure,
  onLoading: state => { document.documentElement.dataset.cxBusy = 'true'; staleNotice(state.config); if (!linkNotice) say('Calculando…'); },
  render: (state, data) => {
    failed = false;
    latest = { state, ...data };
    delete document.documentElement.dataset.cxBusy;
    $('.cx-road').removeAttribute('aria-busy');
    if ($('[data-cx-status]').textContent === 'Calculando…') say('');
    linkNotice = null;
    renderToolbar(); renderPanel(); renderRoad();
    // Cached results can render synchronously during a load or undo. Wait for the
    // matching local preferences before comparing, even when the config is identical.
    queueMicrotask(renderSystems);
  }
});
renderToolbar(); renderPanel(); renderSaved();
$('[data-cx-year]').closest('label').dataset.tip = TIP.year;
// 14/12/2026 · Three lines the first time, closed for good with one click (kept in this browser). Not a tour: nothing
// moves and nothing is covered. The help page says the same and more.
const HOWTO_KEY = 'pensiones-lab3-console-howto';
const howto = $('[data-cx-howto]');
try { howto.hidden = localStorage.getItem(HOWTO_KEY) === 'visto'; } catch { howto.hidden = false; }
howto.addEventListener('click', event => { if (!event.target.closest('[data-cx-howto-close]')) return; howto.hidden = true; try { localStorage.setItem(HOWTO_KEY, 'visto'); } catch { /* private mode: it comes back next time */ } });
// 3.0-f · Un escenario o unos «Guardados» de una versión anterior se abren migrados, y su original queda aparte, sin
// tocar (src/shared/scenario-store.js). El aviso va bajo la barra, con un botón para descargar cada original.
function renderOriginal() {
  const box = $('[data-cx-original]'), text = originalNotice();
  if (!text || box.dataset.closed) { box.hidden = true; return; }
  const buttons = storedOriginals().filter(o => o.opened).map(o =>
    `<button type="button" data-cx-original-key="${esc(o.key)}">${o.kind === 'state' ? 'Descargar el escenario original' : 'Descargar la lista original'}</button>`);
  box.innerHTML = `${esc(text)} ${buttons.join(' ')} <button type="button" data-cx-original-close>Cerrar</button>`;
  box.hidden = false;
}
document.addEventListener('click', async event => {
  if (event.target.closest('[data-cx-original-close]')) { const box = $('[data-cx-original]'); box.hidden = true; box.dataset.closed = '1'; return; }
  const button = event.target.closest('[data-cx-original-key]');
  if (!button) return;
  const file = originalFile(button.dataset.cxOriginalKey);
  if (!file) { say('Ese original ya no está en este navegador.'); return; }
  try { say(await saveFile({ name: file.name, mime: 'application/json', ext: '.json', make: () => new Blob([file.text], { type: 'application/json' }) })); }
  catch (error) { say(`No se ha podido descargar: ${error?.message ?? error}`); }
});
renderOriginal();
// Every original kept in this browser stays downloadable from the bar, after the notice is closed and after a reload.
function renderOriginalButtons() {
  for (const old of document.querySelectorAll('[data-cx-io] [data-cx-original-key]')) old.remove();
  const bar = $('[data-cx-io]');
  for (const o of storedOriginals()) bar.insertAdjacentHTML('beforeend', `<button type="button" data-cx-original-key="${esc(o.key)}" title="El texto tal como lo guardó una versión anterior, sin tocar. «Importar» lo vuelve a abrir.">${o.kind === 'state' ? 'Original' : 'Lista original'} (estado ${esc(o.version)})</button>`);
}
renderOriginalButtons();
// Cualquier cambio del escenario (aquí o en otra pestaña) mueve las casillas al momento; el resultado sigue a su cálculo.
subscribe((_state, { externalEdit }) => {
  if (externalEdit) {
    systemPreferences = {};
    past.length = future.length = 0;
    errors.clear();
    linkNotice = null;
    say('Otra pestaña ha cambiado los ajustes o los límites. Se ha reiniciado el historial de esta pestaña.');
  }
  renderToolbar(); renderPanel(); renderSaved();
  if (!$('[data-cx-original]').hidden) renderOriginal();
  renderOriginalButtons();
});

mountAutomation($('[data-automation-lab]'), getState);
