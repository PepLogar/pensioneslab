import { ageParticipation, bandsActive } from './fund-rules.js';
import { automationMaxima } from '../automation-schedule.js';
// What an expert setting waits for (docs/REVISION-AJUSTAR-CAPITULOS-2026-11-11.md, A). A setting of «Cómo
// responde la economía» says how the economy answers a decision: until the decision is taken, moving it changes
// nothing. The catalogue says which need each setting has (SETTING_NEEDS); here, the words of each need and
// when a scenario meets it. As with the systems (src/shared/setting-systems.js), the rule only ever says
// «waits» when that is known: every test errs on the side of leaving the setting in sight.
import { SETTING_NEEDS, SETTINGS_CATALOG, STORAGE_ONLY_KEYS } from './settings-catalog.js';
import { DEFAULT_CONFIG } from './default-config.js';
import { activeSystemKey } from './scenario-labels.js';
import { closingClauseApplies } from './closing-clause.js';

const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-12 : JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const atStart = (config, ...keys) => keys.every(key => same(config?.[key], DEFAULT_CONFIG[key]));
const none = list => !Array.isArray(list) || list.length === 0;
// A rescue raises taxes and cuts; a plan of the crisis does both too.
const noCrisisPlan = config => none(config?.fiscalRescues) && none(config?.debtRestructurings);
const NO_FUND_SYSTEMS = ['payg', 'ndc'];
const hasFund = config => !NO_FUND_SYSTEMS.includes(activeSystemKey(config)) || Number(config?.fundedExtraContribution) > 0;
const on = (config, key) => Number(config?.[key] ?? DEFAULT_CONFIG[key]) === 1;
const modeOf = config => config?.transitionMode ?? DEFAULT_CONFIG.transitionMode;
const pillarOf = config => config?.transitionPublicPillar ?? 'ndc-bridge';
const aiHours = config => automationMaxima(config).combined > 0;
// The brake of the 2023 reform raises the MEI by itself when pension spending passes its ceiling: a rise of
// contributions nobody chose, and the response to taxes wakes up with it. Whether it fires is in the result
// (closingClauseRate). Without a result at hand, it is taken as possible unless the scenario is today's except
// for settings that cannot move spending: how it is judged, what is told when it breaks, and the waiting ones.
const clauseRaises = result => (result?.years ?? []).some(year => Number(year.closingClauseRate) > 0);
// The needs of a system's own settings (1.88) are not responses of the economy: those settings can move spending.
const SYSTEM_NEEDS = new Set(['salaryMode', 'seniorRule', 'customSenior', 'extraSaving', 'ageMode', 'scheduleMode', 'relayMode', 'ndcPillar', 'mixPillar', 'ndcPhaseIn', 'pastRights', 'points', 'ageStep', 'ageLink']);
const CANNOT_MOVE_SPENDING = new Set([...STORAGE_ONLY_KEYS, ...SETTINGS_CATALOG.filter(entry => entry.chapter === 'yardstick').map(entry => entry.key),
  ...Object.keys(SETTING_NEEDS).filter(key => !SYSTEM_NEEDS.has(SETTING_NEEDS[key])),
  'narrativeMilestones', 'narrativeBailoutYears', 'narrativeRestructuringYears', 'narrativeNoRescue', 'payablePensionFreezeYears', 'payablePensionCut', 'lafferOutputResponse']);
const todayButForTheNeutral = config => Object.keys(DEFAULT_CONFIG).every(key => CANNOT_MOVE_SPENDING.has(key) || same(config?.[key], DEFAULT_CONFIG[key]));
const clauseMayRaise = (config, result) => closingClauseApplies(config) && (result ? clauseRaises(result) : !todayButForTheNeutral(config));

/**
 * Each need: `answers`, what the setting responds to (on its card); `missing`, why it waits (on the fold);
 * `met`, whether the scenario has taken that decision (with the scenario's run, when there is one at hand).
 */
export const NEEDS = Object.freeze({
  labourTax: { answers: 'subir el IRPF, la cotización o el IVA', missing: 'no has subido impuestos',
    // The wedge on work: contribution points, the IRPF, the taxes on products that join it and the MEI of the
    // closing clause when it is not today's.
    met: (config, result) => !atStart(config, 'contributionRate', 'irpfSurcharge', 'vatSurcharge', 'otherTaxSurcharge', 'lafferExemptContribution', 'fundedExtraContribution')
      || !noCrisisPlan(config) || clauseMayRaise(config, result) },
  productTax: { answers: 'subir el IVA u otros tributos', missing: 'no has subido el IVA ni otros tributos',
    met: config => !atStart(config, 'vatSurcharge', 'otherTaxSurcharge') || !noCrisisPlan(config) },
  laterAge: { answers: 'retrasar o adelantar la jubilación', missing: 'no has movido el retraso de la jubilación',
    met: config => !atStart(config, 'retirementAge', 'retirementAgeLink') },
  cut: { answers: 'recortar otros gastos', missing: 'no has recortado otros gastos',
    met: config => !none(config?.paymentAdjustments) || !noCrisisPlan(config) },
  // 1.104.1: the fee and the return act only on money invested: a system with a fund or an own account.
  invested: { answers: 'dinero invertido: un fondo o una cuenta propia', missing: 'no hay dinero invertido',
    met: config => hasFund(config) },
  independentAnnuity: { answers: 'usar una tasa técnica independiente en un fondo', missing: 'falta un fondo o la tasa sigue vinculada a la cartera',
    met: config => hasFund(config) && on(config, 'independentAnnuity') },
  fee: { answers: 'dinero invertido con su propia comisión (un fondo o una cuenta propia)', missing: 'no hay dinero invertido',
    met: config => hasFund(config) },
  stressPremium: { answers: 'la prima de riesgo por crisis, encendida', missing: 'la prima de riesgo por crisis está apagada',
    met: config => Number(config?.stressPremium) > 0 },
  fund: { answers: 'un sistema con fondo', missing: 'tu sistema no tiene fondo',
    met: config => hasFund(config) },
  aiHours: { answers: 'que la IA o los robots hagan parte de las horas de trabajo', missing: 'ni la IA ni los robots hacen horas de trabajo',
    met: config => aiHours(config) },
  displaced: { answers: 'que la IA o los robots dejen gente sin recolocar', missing: 'nadie se queda sin recolocar',
    met: config => aiHours(config) && Number(config?.automationRedeployment ?? DEFAULT_CONFIG.automationRedeployment) < 1 },
  productivity: { answers: 'que la automatización suba la productividad', missing: 'la automatización no sube la productividad',
    met: config => Number(config?.automationProductivityGain) > 0 },
  regimeOrAdmin: { answers: 'un régimen de IA distinto del de hoy, o automatizar la Administración', missing: 'el régimen de IA es el de hoy y la Administración no se automatiza',
    met: config => !atStart(config, 'automationRegime') || automationMaxima(config).admin > 0 },
  productTaxFull: { answers: 'subir el IVA u otros tributos, con las horas perdidas encendidas', missing: 'no has subido el IVA ni otros tributos, o las horas perdidas están apagadas',
    met: config => (!atStart(config, 'vatSurcharge', 'otherTaxSurcharge') || !noCrisisPlan(config)) && on(config, 'lafferFullResponse') },
  protectedMix: { answers: 'mezcla específica', missing: 'falta elegir mezcla específica del tramo', met: c => bandsActive(c) && c.salaryRights === 3 },
  extraIndependent: { answers: 'inversión independiente', missing: 'falta ahorro con cartera propia', met: c => c.fundedExtraContribution > 0 && c.extraPortfolio > 0 },
  extraMarket: { answers: 'cartera adicional de mercado', missing: 'falta una cartera adicional de mercado', met: c => c.fundedExtraContribution > 0 && c.extraPortfolio > 0 && c.extraPortfolio !== 4 },
  salaryMode: { answers: 'la capitalización por tramos', missing: 'no hay un tramo salarial activo', met: bandsActive },
  seniorRule: { answers: 'una rampa por edades', missing: 'no hay una rampa por edades', met: ageParticipation },
  customSenior: { answers: 'participación personalizada de los mayores', missing: 'falta elegir porcentaje personalizado',
    met: c => ageParticipation(c) && c.seniorMode === 3 },
  extraSaving: { answers: 'ahorro adicional', missing: 'la aportación adicional está a cero', met: c => c.fundedExtraContribution > 0 },
  marketReturn: { answers: 'rentabilidad de mercado', missing: 'sin fondo de mercado o con deuda cautiva, que sigue los cupones',
    met: c => hasFund(c) && c.capitalizationStyle !== 'sovereign-captive' },
  ageMode: { answers: 'una forma de cambio a un fondo por edades', missing: 'la forma del cambio a un fondo no va por edades',
    met: config => !['none', 'linear-ramp', 'salary-bands', 'new-entrants'].includes(modeOf(config)) },
  scheduleMode: { answers: 'una forma de cambio a un fondo con calendario', missing: 'la forma del cambio a un fondo no sigue un calendario de años',
    met: config => modeOf(config) === 'salary-bands' ? Boolean(config.salaryGradual) : !['none', 'pension-runoff', 'entrants-only', 'new-entrants'].includes(modeOf(config)) },
  relayMode: { answers: 'el cambio a un fondo por «Doble relevo»', missing: 'el cambio a un fondo no es por «Doble relevo»',
    met: config => modeOf(config) === 'two-stage-relay' },
  ndcPillar: { answers: 'una parte pública «Puente nocional» o «Reparto a medida»', missing: 'la parte pública no es «Puente nocional» ni «Reparto a medida»',
    met: config => ['ndc-bridge', 'custom-split'].includes(pillarOf(config)) },
  mixPillar: { answers: 'una parte pública «La del sistema»', missing: 'la parte pública no es «La del sistema»',
    met: config => activeSystemKey(config) === 'mixed' || pillarOf(config) === 'system-default' },
  ndcPhaseIn: { answers: '«Cuentas nocionales: entrada por generaciones», encendida', missing: 'la entrada por generaciones de las cuentas nocionales está apagada',
    met: config => on(config, 'ndcPhaseIn') },
  pastRights: { answers: '«Cuentas nocionales también para los años ya cotizados», encendida', missing: 'los años ya cotizados no pasan a las cuentas nocionales',
    met: config => on(config, 'ndcPastRights') },
  points: { answers: 'el sistema de puntos, encendido', missing: 'el sistema de puntos está apagado',
    met: config => on(config, 'pointsSystem') },
  ageStep: { answers: 'retrasar la jubilación dos años o más', missing: 'la jubilación no se retrasa dos años o más',
    met: config => Number(config?.retirementAge ?? 65) - 65 > 1 },
  regime: { answers: 'un régimen de IA distinto del de hoy', missing: 'el régimen de IA es el de hoy',
    met: config => !atStart(config, 'automationRegime') },
  ageLink: { answers: 'la edad ligada a la esperanza de vida', missing: 'la edad no está ligada a la esperanza de vida',
    met: config => Number(config?.retirementAgeLink) > 0 },
  // The extra return on capital needs both: a regime that gives it and a fund for it to act on
  // (docs/REVISION-CABOS-AJUSTAR-2026-11-11.md, D).
  regimeFund: { answers: 'un régimen de IA distinto del de hoy, con un fondo', missing: 'no hay un régimen de IA con un fondo sobre el que actuar',
    met: config => !atStart(config, 'automationRegime') && hasFund(config) }
});

/** The need of a setting, or null: `{ id, answers, missing, met }`. */
export const settingNeed = key => (SETTING_NEEDS[key] ? { id: SETTING_NEEDS[key], ...NEEDS[SETTING_NEEDS[key]] } : null);

/**
 * True only when the setting is known to change nothing until the scenario takes the decision it answers to.
 * @param {object} [result]  the scenario's own run, when the page has it: it says whether the brake of 2023 fires
 */
export function settingWaits(key, config, result = null) {
  const need = settingNeed(key);
  return Boolean(need) && !need.met(config ?? DEFAULT_CONFIG, result);
}

/** «Responde a: …», the line on the card of a setting with a need. */
export const settingAnswersLine = key => { const need = settingNeed(key); return need ? `Responde a: ${need.answers}.` : ''; };

const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
/** The fold of the settings that wait, the same in the Laboratorio and in the panel of Ajustes. */
export const waitingTitle = count => `Sin efecto con tu escenario (${count})`;
export function waitingNote(keys, config, result = null) {
  // More than two reasons do not read in one sentence: then each row says its own (1.88, src/pages/consola.js).
  const many = new Set(keys.map(key => settingNeed(key)?.id).filter(Boolean)).size > 2;
  if (many) return 'Cada uno dice debajo a qué decisión responde. Se conservan, y vuelven a la vista cuando la tomas.';
  const reasons = [...new Set(keys.map(key => settingNeed(key)).filter(need => need && !need.met(config ?? DEFAULT_CONFIG, result)).map(need => need.missing))];
  const why = reasons.length > 1 ? `${reasons.slice(0, -1).join(', ')} y ${reasons.at(-1)}` : reasons[0] ?? '';
  return `${why ? `${cap(why)}. ` : ''}Se conservan, y vuelven a la vista cuando tomas la decisión a la que responden.`;
}
