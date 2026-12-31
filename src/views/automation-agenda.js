import { editableAutomationSchedule, automationLevelsAt, validateAutomationSchedule } from '../automation-schedule.js';
import { BASE_YEAR, END_YEAR } from '../shared/default-config.js';
import { num } from '../shared/number-format.js';

import { AUTOMATION_CHANNELS as channels } from '../domain/automation-description.js';
const fields = { start: 'Año de inicio', step: 'Primer incremento (puntos)', acceleration: 'Aceleración anual (%)', cap: 'Techo (%)' };
const firstYear = BASE_YEAR + 1;
const display = fraction => Number((100 * fraction).toPrecision(12));
const selected = (value, current) => value === current ? ' selected' : '';

function numberBox(attributes, label, value, year = false, acceleration = false) {
  const limits = year ? `min="${firstYear}" max="${END_YEAR}" step="1"`
    : `min="0" ${acceleration ? '' : 'max="100"'} step="any"`;
  return `<input type="number" data-automation ${attributes} aria-label="${label}" ${limits} value="${year ? value : display(value)}">`;
}

function continuousTable(plan) {
  const headings = Object.values(fields).map(label => `<th scope="col">${label}</th>`).join('');
  const rows = Object.entries(channels).map(([channel, label]) => {
    const cells = Object.entries(fields).map(([field, name]) =>
      `<td>${numberBox(`data-track="${channel}" data-field="${field}"`, name + ' · ' + label, plan.continuous[channel][field], field === 'start', field === 'acceleration')}</td>`
    ).join('');
    return `<tr class="cx-row"><th scope="row">${label}</th>${cells}</tr>`;
  }).join('');
  return `<p class="cx-note">El primer incremento se aplica en el año de inicio. Con aceleración cero se suman los mismos puntos cada año. Con un primer incremento de 2 puntos y una aceleración del 50 %, los siguientes incrementos son 3 y 4,5 puntos, hasta el techo.</p>
    <table class="cx-table cx-grid"><thead><tr><th scope="col">Actividad</th>${headings}</tr></thead><tbody>${rows}</tbody></table>
    <p class="cx-note">En la consola, IA y robots se miden sobre todas las horas. En el ensayo se aplican al sector privado y se ponderan con el público. IA y robots sustituyen horas distintas. Sus techos pueden sumar hasta el 100 %. La Administración se mide sobre su propio empleo. Con incremento o techo cero, la actividad se mantiene sin automatizar.</p>`;
}

function milestonesTable(plan) {
  const rows = plan.points.map((point, index) => {
    const box = (field, name) => numberBox(`data-point="${index}" data-field="${field}"`, name + ' del hito de ' + point.year, point[field], field === 'year');
    const cells = Object.entries(channels).map(([key, name]) => '<td>' + box(key, name + ' (%)') + '</td>').join('');
    return `<tr class="cx-row"><td>${box('year', 'Año')}</td>${cells}<td><button type="button" class="cx-remove" data-automation-action="remove" data-point="${index}" aria-label="Quitar el hito de ${point.year}"${plan.points.length === 1 ? ' disabled' : ''}>×</button></td></tr>`;
  }).join('');
  return `<label class="cx-actions">Entre hitos <select data-automation data-field="interpolation"><option value="smooth"${selected('smooth', plan.interpolation)}>Interpolación suave</option><option value="step"${selected('step', plan.interpolation)}>Escalón</option></select></label>
    <table class="cx-table cx-grid"><thead><tr><th scope="col">Año</th><th scope="col">IA %</th><th scope="col">Robots %</th><th scope="col">Administración %</th><th scope="col"></th></tr></thead><tbody>${rows}</tbody></table>
    <p class="cx-actions"><button type="button" data-automation-action="add"${plan.points.length >= END_YEAR - BASE_YEAR ? ' disabled' : ''}>Añadir un año</button></p>
    <p class="cx-note">Introduce porcentajes acumulados. IA y robots suman como máximo el 100 % de las horas. La automatización pública usa como base el empleo de la Administración. Antes del primer hito los tres niveles son cero. El escalón conserva cada nivel hasta el hito siguiente y la curva suave enlaza los niveles. Tras el último hito se mantiene su valor.</p>`;
}

/** One active path, edited where it is defined; the other tab links to the active editor. */
export function automationAgendaHtml(config, place, year, errorHtml = '') {
  const plan = editableAutomationSchedule(config);
  const calendar = plan.mode === 'milestones';
  const levels = automationLevelsAt(year, config);
  const summary = Object.entries(channels).map(([key, name]) => name + ' ' + num(100 * levels[key], 2) + ' %').join(' · ');
  const switchTab = (id, label) => `<button type="button" data-chapter="${id}">${label}</button>`;
  const editor = place !== 'calendario'
    ? calendar ? '<p class="cx-actions">El Calendario fija los tres porcentajes anuales. ' + switchTab('calendario', 'Editar los hitos en Calendario') + '</p>' : continuousTable(plan)
    : calendar ? milestonesTable(plan) : '<p class="cx-actions">Las sendas continuas de «Automatización e IA» fijan los tres porcentajes. ' + switchTab('automation', 'Editar las sendas en Automatización e IA') + '</p>';
  return `<section class="cx-calendar cx-automation"><h2>Automatización de las horas y del empleo público</h2>
    <label class="cx-actions">Modo de automatización <select data-automation data-field="mode">
    <option value="continuous"${selected('continuous', plan.mode)}>Continuo · Automatización e IA</option>
    <option value="milestones"${selected('milestones', plan.mode)}>Por hitos · Calendario</option></select></label>
    ${errorHtml}${editor}<p class="cx-note"><strong>${year}</strong> · ${summary}</p></section>`;
}

/** Return a complete validated patch, preserving the inactive draft and the original scenario. */
export function editAutomationAgenda(config, { action, field, track, point, value }) {
  const plan = editableAutomationSchedule(config);
  if (field === 'mode') plan.mode = value;
  else if (action === 'add') {
    const used = new Set(plan.points.map(p => p.year));
    let year = plan.points.at(-1).year + 1;
    if (year > END_YEAR) {
      year = firstYear;
      while (used.has(year)) year++;
    }
    if (year > END_YEAR) throw new RangeError('Ya hay un hito en todos los años.');
    const { ai, robots, admin } = automationLevelsAt(year, { automationSchedule: plan });
    plan.points.push({ year, ai, robots, admin });
  } else if (action === 'remove') plan.points.splice(point, 1);
  else if (field === 'interpolation') plan.interpolation = value;
  else {
    if (value === '' || !Number.isFinite(Number(value))) throw new RangeError('Introduce un número.');
    const year = field === 'start' || field === 'year';
    const target = track ? plan.continuous[track] : plan.points[point];
    target[field] = year ? Number(value) : Number(value) / 100;
  }
  plan.points.sort((a, b) => a.year - b.year);
  return { automationSchedule: validateAutomationSchedule(plan) };
}
