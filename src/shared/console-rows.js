import { rightsChoices, hoursChoices, portfolioChoices, ownershipChoices, seniorChoices, extraChoices, bandDescription } from './fund-rules.js';
// The rows of the console's settings table: every setting of the catalogue, in its chapter, with its control
// (or its fixed value), its unit and its help. Shared by the console (src/pages/consola.js) and the
// methodology page (src/pages/metodologia.js), so both show the same values. No DOM.
import { SETTINGS_CATALOG } from './settings-catalog.js';
import { SETTINGS_CONTROLS, choiceMatches, settingChanged } from './settings-panel.js';
import { shortHints, primary, revaluation, advanced, limitDefs, fiscalMeasures } from './lab-controls.js';
import { CAPITALIZATION_STYLE_META, AUTOMATION_REGIME_META, TRANSITION_PUBLIC_PILLARS, transitionRampEndYear } from '../progressive-transition.js';
import { scaledSetting, settingNumber, num } from './number-format.js';
import { RECORTABLE_TEXT, mixEditor } from '../domain/consola-measures.js';
import { settingActsOn, otherSystemsNote, otherSystemsTitle } from './setting-systems.js';
import { activeSystemKey, isFundedTransition, isRetro1985Active, scenarioSystemName, transitionGoalText } from './scenario-labels.js';
import { settingWaits, waitingNote, waitingTitle } from './setting-needs.js';

export const CATALOG = new Map(SETTINGS_CATALOG.map(entry => [entry.key, entry]));

// La ayuda de cada ajuste: la del catálogo (SETTING_HELP), y después la del Laboratorio y la nota, sin repetir.
export const HINTS = new Map();
for (const d of [...primary, ...revaluation, ...advanced, ...limitDefs, ...fiscalMeasures]) if (d.hint) HINTS.set(d.key, d.hint);
export const hintParts = key => [...new Set([CATALOG.get(key)?.help, shortHints[key], HINTS.get(key) ?? CATALOG.get(key)?.note].filter(Boolean))];
export const hintOf = key => hintParts(key).join(' ');
// 14/12/2026 · The help in two storeys: `plain`, the first sentence (the catalogue's, written to be understood), and
// `detail`, the rest. `hint` is still the whole text, as the methodology page and the tests read it.
const layers = parts => { const list = [...new Set(parts.filter(Boolean))]; return { hint: list.join(' '), plain: list[0] ?? '', detail: list.slice(1).join(' ') }; };

// La unidad junto a la casilla, para los controles con regla propia (los demás llevan la del catálogo).
export const CUSTOM_UNITS = {
  retirementAge: 'años sobre el punto de partida', replacementRate: '% sueldo', pensionRevaluationRate: 'puntos frente a los precios', contributionRate: 'puntos más que hoy',
  irpfSurcharge: '% sobre lo de hoy', vatSurcharge: '% sobre lo de hoy', otherTaxSurcharge: '% sobre lo de hoy', paymentAdjustments: '% del gasto recortable',
  entrantGrowth: '% al año', productivityGrowth: 'ptos al año', longevityGain: 'años/año', realReturn: '% al año', aiAutomationShare: '% horas'
};

// Ajustes sin control en el catálogo del panel: aquí tienen casilla.
const pctControl = (key, min, max, step) => ({ type: 'range', min, max, step, unit: '%',
  read: c => scaledSetting(c[key] ?? 0), write: v => ({ [key]: v / 100 }) });
const intControl = (key, min, max, unit) => ({ type: 'range', min, max, step: 1, unit, read: c => c[key] ?? 0, write: v => ({ [key]: Math.round(v) }) });
const REGIME_LABEL = key => (AUTOMATION_REGIME_META[key]?.shortLabel ?? key).replace(/^\d+ · /, '');
const PILLAR_LABEL = { 'system-default': 'La del sistema', 'ndc-bridge': 'Puente nocional', 'payg-bridge': 'Puente de reparto', 'custom-split': 'Reparto a medida' };
// The input is a parameter. Report the calendar from the same formulas as the engine.
export function transitionTiming(config) {
  if (!['mixed', 'funded'].includes(config.system) || config.transitionMode === 'none') return '';
  const opening = isRetro1985Active(config) ? 1984 : 2026;
  if (config.transitionMode === 'salary-bands') return bandDescription(config);
  if (config.transitionMode === 'new-entrants') return `Desde ${opening + 1} solo las nuevas altas, incluida la inmigración sin derechos locales previos. Quienes ya estaban en ${opening} siguen en el pilar público elegido. Sin corte de edad ni rampa.`;
  if (config.transitionMode === 'entrants-only') return `Desde ${opening + 1} según la edad en ${opening}, incluso si ya cotizabas. Sin rampa temporal.`;
  if (config.transitionMode === 'pension-runoff') return `Sin fecha fija. Depende de cuántos pensionistas de ${opening} siguen vivos.`;
  const end = transitionRampEndYear(config, opening);
  if (end === null) return '';
  const duration = end - opening;
  const who = config.transitionMode === 'linear-ramp' ? 'a todas las edades' : 'para quienes participan plenamente';
  return `Rampa de ${duration} ${duration === 1 ? 'año' : 'años'} desde ${opening + 1}. Ritmo completo en ${end} ${who}.`;
}

const choice = (key, labels) => ({ type: 'choice', options: labels.map((label, index) => [index, label]),
  read: config => config[key], write: value => ({ [key]: Number(value) }) });
export const EXTRA_CONTROLS = {
  salaryRights: choice('salaryRights', rightsChoices),
  salaryHours: choice('salaryHours', hoursChoices),
  extraPortfolio: choice('extraPortfolio', portfolioChoices),
  fundedOwnership: choice('fundedOwnership', ownershipChoices),
  fundedExtraOwnership: choice('fundedExtraOwnership', extraChoices),
  seniorMode: choice('seniorMode', seniorChoices),
  transitionMode: { type: 'choice', options: [['none', 'Ninguno'], ['cohort-ramp', 'Edad + rampa'], ['two-stage-relay', 'Doble relevo'], ['pension-runoff', 'Según fallecen los pensionistas'],
    ['salary-bands', 'Capitalización por encima de un salario protegido'], ['salary-cap-shield', 'Por edad, con rampa acelerada'], ['baby-boom-shield', 'Escudo del Baby Boom'], ['entrants-only', 'Por edad, sin rampa temporal'], ['new-entrants', 'Solo quienes empiezan a cotizar después de la reforma'], ['linear-ramp', 'Rampa anual']],
    read: c => c.transitionMode, write: v => ({ transitionMode: v }),
    hint: 'La opción por edad sin rampa temporal incluye a quienes ya cotizan según su edad. La acelerada depende de la edad y del tiempo, sin umbral salarial. La rampa anual aplica a todos al menos el 12 % del objetivo desde el primer año. En Reparto y en Cuentas nocionales no lleva nada al fondo. Pero en Reparto, cualquier forma que no sea «Ninguno» deja la ley de hoy. Entonces el freno de 2023 deja de actuar, salvo que lo vuelvas a encender.' },
  transitionCutoffAge: { ...intControl('transitionCutoffAge', 25, 65, 'años'), hint: 'Cuenta la edad en 2026 o en 1984 para el experimento de 1985. El ritmo es completo hasta ocho años antes del corte, con un mínimo de 22 años. Después se reduce. Desde el corte rige la participación elegida. En el corte puro es nula. La rampa anual, el tramo salarial y la entrada solo por nuevas altas ignoran la edad.' },
  transitionYears: { ...intControl('transitionYears', 1, 44, 'años'), hint: 'La duración efectiva depende del ritmo. Con 24 años de referencia, la acelerada dura 18 y el escudo del Baby Boom dura 32. Este ajuste queda inactivo si solo cuentan las nuevas altas, si solo cuenta la edad o si el ritmo depende de los fallecimientos.' },
  transitionTargetFunded: { ...pctControl('transitionTargetFunded', 0, 100, 1), hint: 'En tramos se aplica al exceso cotizable del Régimen General. En los demás modos se aplica a la cuota de jubilación de quien participa plenamente. Con un 0 % el mixto conserva el reparto de la parte pública sin desviar esa cuota al fondo.' },
  transitionNdcShare: { ...pctControl('transitionNdcShare', 0, 100, 5), hint: 'De lo que no va al fondo, la parte que se anota en cuentas nocionales; el resto sigue en reparto. Solo cuenta con la parte pública «Puente nocional» o «Reparto a medida». Con el «Doble relevo», solo cuenta por encima del 85 %.' },
  transitionPublicPillar: { type: 'choice', options: TRANSITION_PUBLIC_PILLARS.map(k => [k, PILLAR_LABEL[k] ?? k]),
    read: c => c.transitionPublicPillar, write: v => ({ transitionPublicPillar: v }),
    hint: 'Qué paga las pensiones públicas mientras dura el cambio a un fondo. «Puente de reparto»: todo en reparto. «La del sistema»: reparto y nocionales como en la mezcla. «Puente nocional» y «Reparto a medida» hacen la misma cuenta. En los dos, la parte nocional la fija «Cambio a un fondo: parte pública nocional o de reparto».' },
  transitionRelaySchedule: { type: 'choice', options: [['announced', 'El anunciado'], ['legacy-extended', 'El anterior a la 1.21']],
    read: c => c.transitionRelaySchedule, write: v => ({ transitionRelaySchedule: v }),
    hint: 'Calendario del doble relevo. «El anunciado» dura los años elegidos. El anterior dura 16 años más un segundo tramo de los años elegidos menos ocho, con un mínimo de un año para ese tramo.' },
  capitalizationStyle: { type: 'choice', options: Object.entries(CAPITALIZATION_STYLE_META).map(([k, m]) => [k, m.shortLabel.replace(/^⚠️ /, '')]),
    read: c => c.capitalizationStyle, write: v => ({ capitalizationStyle: v }), hint: 'Con la regla anterior, la cartera también decide la herencia y la participación de los mayores. Fija ambas reglas para comparar inversiones.' },
  retirementAgeCap: { type: 'range', min: 0, max: 80, step: 1, unit: 'años', read: c => c.retirementAgeCap ?? 0, write: v => ({ retirementAgeCap: Math.round(v) }),
    hint: 'Edad máxima a la que puede llegar la edad ligada a la esperanza de vida. 0 = sin tope.' },
  riskModel: { type: 'choice', options: [['european-linear', 'Europea lineal'], ['legacy-quadratic', 'Cuadrática anterior']],
    read: c => c.riskModel, write: v => ({ riskModel: v }), hint: 'Cómo sube el interés de la deuda cuando la deuda pasa de su referencia.' },
  automationRegime: { type: 'choice', options: ['status-quo-payroll', 'robot-tax-payg', 'capital-boom-dividend'].map(k => [k, REGIME_LABEL(k)]),
    read: c => c.automationRegime, write: v => ({ automationRegime: v }), hint: 'Elige cómo cambia la financiación al automatizar el trabajo. Puedes mantener los impuestos actuales, gravar la producción automatizada o suponer que la IA aumenta la rentabilidad del capital.' },
  automationRedeployment: { ...pctControl('automationRedeployment', 0, 100, 5), hint: 'De quienes pierden el trabajo por la automatización, la parte que encuentra otro empleo.' },
  automationProductivityGain: { ...pctControl('automationProductivityGain', 0, 300, 5), hint: 'Cuánto más produce una máquina que el puesto que sustituye. Con 100 %, el doble. Con 300 %, cuatro veces. Si desactivas la producción autónoma, la ganancia se aplica a las horas trabajadas y tiene un máximo del 50 %.' },
  publicAdminAutomationShare: { ...pctControl('publicAdminAutomationShare', 0, 95, 5), hint: 'Parte del trabajo de la Administración que hacen la IA y los robots.' },
  lafferExemptContribution: { type: 'range', min: 0, max: 10, step: 0.1, unit: 'ptos', read: c => scaledSetting(c.lafferExemptContribution ?? 0),
    write: v => ({ lafferExemptContribution: v / 100 }), hint: 'Puntos de cotización que no restan horas: los del empleo sumergido que aflora.' }
};

// Dónde se cambian los ajustes del catálogo que no tienen casilla propia.
export const ELSEWHERE = { mix: 'Se cambia en la pestaña «Límites y mezcla».', fiscalRescues: 'Se cambia en la pestaña «Calendario».', debtRestructurings: 'Se cambia en la pestaña «Calendario».' };

// The base of a percentage, when another control shows the same quantity on another base (audit 1.85, 17).
const BASE_NOTES = { paymentAdjustments: `El porcentaje es del gasto recortable. ${RECORTABLE_TEXT} Por eso la pestaña «Partidas del Estado» da una cifra menor para el mismo recorte.` };

// Cada fila, por capítulo y en el orden del catálogo: un control, o un valor fijo tal como es.
export const PANEL = new Map(SETTINGS_CONTROLS.map(c => [c.key, c]));
export const ROWS = SETTINGS_CATALOG.map(entry => {
  const panel = PANEL.get(entry.key);
  const extra = EXTRA_CONTROLS[entry.key];
  if (panel) return { entry, control: panel, unit: CUSTOM_UNITS[entry.key] ?? (entry.custom ? '' : entry.unit ?? ''), ...layers([...hintParts(entry.key), BASE_NOTES[entry.key]]) };
  if (extra) return { entry, control: extra, unit: extra.unit ?? '', ...layers([CATALOG.get(entry.key)?.help, extra.hint]) };
  return { entry, control: null, unit: '', ...layers([...hintParts(entry.key), entry.fixed ? 'Dato de partida: no se cambia.' : ELSEWHERE[entry.key] ?? '']) };
});

// A row the reader moved: every row against today's rules with the chosen system in its standard form
// (originWithSystem), so choosing «Mixto progresivo» is one change, not its transition keys too (audit 1.85, 18).
export const rowChanged = (row, config, baseline) => Boolean(row.control) && settingChanged(row.entry, config, baseline);

// The rows of a view in three groups, in the catalogue's order (1.87, docs/DECISIONES.md, 26/11/2026): those that act,
// those of other systems and those that wait for a decision. The console shows the first and folds the other two;
// nothing is lost (the three add up to the rows given) and every value is kept, folded or not.
export function splitRows(rows, config, result = null) {
  const acting = [], otherSystems = [], waiting = [];
  for (const row of rows) {
    if (!settingActsOn(row.entry.key, config)) otherSystems.push(row);
    else if (settingWaits(row.entry.key, config, result)) waiting.push(row);
    else acting.push(row);
  }
  return { acting, otherSystems, waiting };
}

// In Reparto and Nocionales the fund's fee and where it invests also act with an extra contribution (setting-systems.js).
const EXTRA_CONTRIBUTION_KEYS = ['feeRate', 'capitalizationStyle'];
const extraContributionNote = (rows, config) => ['payg', 'ndc'].includes(activeSystemKey(config)) && rows.some(r => EXTRA_CONTRIBUTION_KEYS.includes(r.entry.key))
  ? ' La comisión y dónde se invierte el fondo vuelven también con una cotización adicional al fondo.' : '';

// Each fold: its title, with the changed rows it hides, and the line that says why they are there.
export const FOLDS = Object.freeze([
  { kind: 'otherSystems', title: n => otherSystemsTitle(n), note: (rows, config) => otherSystemsNote(config) + extraContributionNote(rows, config) },
  { kind: 'waiting', title: n => waitingTitle(n), note: (rows, config, result) => waitingNote(rows.map(r => r.entry.key), config, result) }
]);
export const foldTitle = (fold, count, changed) => changed
  ? fold.title(count).replace(/\)$/, ` · ${changed} cambiado${changed === 1 ? '' : 's'})`) : fold.title(count);

// What the verdict says while a scenario is calculated (1.87.1): the charts and the table are still the previous
// scenario's, and it names its system so that no figure is read as the new one's. `before` is null on the first run.
const systemWords = config => `«${scenarioSystemName(config).replace(/^[^\p{L}]+/u, '')}»`;
export function calculatingText(config, before = null) {
  const now = systemWords(config);
  if (!before) return { headline: `Calculando ${now}…`, detail: '', legend: '' };
  const then = systemWords(before);
  return { headline: `Calculando ${now}…`, detail: `Hasta que termine, los gráficos y la tabla son ${then === now ? 'del escenario anterior' : `aún de ${then}`}.`,
    // The legend under the charts says «este escenario» of the solid line: until the new one arrives, it is the previous one.
    legend: `Continua: el escenario anterior${then === now ? '' : `, ${then}`}. Discontinua: reglas de hoy.` };
}

export const decimals = step => { const s = String(step ?? 1); return s.includes('.') ? s.split('.')[1].length : 0; };
// An empty number box (including a browser-rejected entry) must not apply a zero.
export function readConsoleNumber(raw) {
  const text = String(raw ?? '').trim();
  return text === '' ? NaN : Number(text.replace(',', '.'));
}

export const shown = (row, config, other) => {
  if (!row.control) return '';
  if (row.entry.key === 'system' && (config.system === 'funded' || config.system === 'mixed')) return scenarioSystemName(config);
  if (row.entry.key === 'transitionTargetFunded' && isFundedTransition(config)) return transitionGoalText(config);
  const v = row.control.read(config, other);
  if (row.entry.key === 'closingClause') return (v ? 'Sí' : 'No') + (config.closingClause.endsWith('strict') ? ' · estricta' : ' · AIReF');
  if (row.control.type === 'toggle') return v ? 'Sí' : 'No';
  if (row.control.type === 'choice') return row.control.options.find(([value]) => choiceMatches(value, v))?.[1] ?? String(v);
  if (row.entry.key === 'pensionRevaluationRate' && config.pensionRevaluationMode === 'manual') return row.control.format(v, config);
  return settingNumber(v);
};
// The parts of the mix by their names in the console, never the engine's keys.
const PART_NAMES = { payg: 'Reparto', ndc: 'Nocionales', funded: 'Fondo' };
export const fixedText = (entry, config) => {
  if (entry.key === 'automationSchedule') return config.automationSchedule?.mode === 'milestones' ? 'Por hitos · Calendario' : 'Continuo · Automatización e IA';
  if (entry.key === 'mix') {
    const { mode, values, fields } = mixEditor(config);
    if (fields.length === 2) {
      const split = fields.map(([key, name]) => `${name} ${settingNumber(scaledSetting(values[key]))} %`).join(' · ');
      return `Parte pública · ${split}${mode === 'fallback' ? ' (sin pesos públicos guardados)' : ''}`;
    }
  }
  const v = config[entry.key];
  if (Array.isArray(v)) return v.length ? `${v.length} medida${v.length === 1 ? '' : 's'}` : 'Ninguna';
  if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${PART_NAMES[k] ?? k} ${settingNumber(scaledSetting(x))} %`).join(' · ');
  return typeof v === 'number' ? num(v * (entry.key === 'initialDebtGDP' ? 100 : 1), 1) + (entry.key === 'initialDebtGDP' ? ' % PIB' : '') : String(v);
};

