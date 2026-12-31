// «Gráficos»: a builder of charts over the scenario open in the console and the six systems with its
// settings (the 1985 counterfactual too), the scenarios saved in this browser and the «Supuestos de otros» profiles
// (src/domain/reference-profiles.js), added by ticking them. Each chart picks variables of one unit (the CSV's series), the
// systems, the years and the view (euros of 2026, of each year, or % of GDP), and exports a standalone SVG
// with the stamp. The figures are the CSV's (src/domain/chart-data.js). Charts are kept in this browser.
import { getState, getSavedCustomScenarios, subscribe } from '../shared/scenario-store.js';
import { BASE_YEAR, END_YEAR } from '../shared/default-config.js';
import { simulateAsync } from '../shared/sim-client.js';
import { comparisonContext } from '../shared/comparison-context.js';
import { comparisonConfigs, scenarioSystemName } from '../shared/scenario-labels.js';
import { exportStamp, stampLine } from '../shared/citation.js';
import { saveFile } from '../shared/save-file.js';
import { REFERENCE_PROFILES, profileConfig } from '../domain/reference-profiles.js';
import { SERIES_VARIABLES, SERIES_UNITS } from '../domain/series-dictionary.js';
import { VARIABLES, VIEWS, viewsFor, sameAxis, chartLines } from '../domain/chart-data.js';
import { chartSvg, chartStyles, hasPoints } from '../views/chart-svg.js';
import { autoTitle, settleTitle, changeVariables, variablesLine } from '../domain/chart-title.js';

// Changing the variables replaces a title the reader wrote (1.94); the notice says which, so it can be written again.
const droppedNotice = (old, now) => `Has cambiado las variables. El título «${old}» pasa a ser ${now ? `«${now}»` : 'el de las variables'}; si quieres otro, escríbelo.`;
import { mountSiteHeader } from '../shared/site-header.js';

mountSiteHeader();

const $ = selector => document.querySelector(selector);
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const say = text => { $('[data-gx-status]').textContent = text; };
const KEY = 'pensiones-lab3:graficos-v1';
const OWN = 'tu_escenario';

let current = null;             // immutable input snapshot for this generation
let runs = [];                 // the complete selection, even while workers are pending
let order = [OWN];             // runs in their colour order
const SAVED = 'guardado:';
// «All» is the scenario and the systems; a saved scenario is added by ticking it.
const systemsOf = chart => chart.systems == null ? order.filter(k => !k.startsWith(SAVED))
  : Array.isArray(chart.systems) ? chart.systems : [];
const STARTERS = [
  { title: 'Deuda pública', variables: ['deuda_pct_pib'], systems: null, view: 'native' },
  { title: 'Pensión media y pensión pagable al mes', variables: ['pension_media_mensual', 'pension_pagable_mensual'], systems: [OWN], view: 'native' },
  { title: 'Ingresos y gasto públicos', variables: ['ingresos_publicos', 'gasto_publico'], systems: [OWN], view: 'gdp' },
  // PL-4.0: the actuary's first chart: what the pensions cost, what the contributions bring and the gap, over GDP.
  { title: 'Pensiones, cotizaciones y brecha, % PIB', variables: ['gasto_pensiones_publicas_pct_pib', 'cotizaciones_pensiones_pct_pib', 'brecha_antes_transferencias_pct_pib', 'falta_pensiones_pct_pib'], systems: [OWN], view: 'native' }
];
const fresh = s => ({ title: s.title, variables: [...s.variables], systems: s.systems, from: BASE_YEAR, to: END_YEAR, view: s.view, zero: true });

function loadCharts() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(saved)) return saved.filter(c => c && Array.isArray(c.variables)).map(c => settleTitle({ ...fresh({ title: '', variables: [], systems: null, view: 'native' }), ...c, variables: c.variables.filter(v => VARIABLES.has(v)) }, STARTERS));
  } catch { /* the starters */ }
  return STARTERS.map(fresh);
}
let charts = loadCharts();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(charts)); } catch { /* only for this visit */ } };

// A saved chart can already contain more than one period. Allow adding
// to one of its existing panels, but never mix periods on a common axis.
const GROUPS = [...new Set(SERIES_VARIABLES.map(v => v.group))];
const allowed = (ids, v) => !ids.length || ids.some(id => sameAxis(VARIABLES.get(id), v));
const variableOptions = ids => GROUPS.map(g => `<optgroup label="${esc(g)}">${SERIES_VARIABLES.filter(v => v.group === g).map(v =>
  `<option value="${v.id}"${allowed(ids, v) ? '' : ' disabled'}>${esc(v.name)} (${esc(SERIES_UNITS[v.unit].code)}${v.period ? ' · ' + v.period : ''})</option>`).join('')}</optgroup>`).join('');

function pendingMessage(chart) {
  if (!chart.variables.length) return 'Añade una variable.';
  if (![chart.from, chart.to].every(y => Number.isInteger(y) && y >= BASE_YEAR && y <= END_YEAR) || chart.from > chart.to) {
    return 'Revisa los años de este gráfico.';
  }
  const selected = systemsOf(chart).map(id => runs.find(r => r.key === id));
  if (!selected.length) return 'Elige al menos un sistema.';
  if (selected.some(r => !r || r.failed)) return 'Hay un escenario no disponible. Desmárcalo o vuelve a cargar la página.';
  return selected.every(r => r.result) ? '' : 'Calculando los escenarios seleccionados…';
}

// Folding a long legend is a temporary view choice. It never travels with
// a saved chart and never hides a series or a legend in a downloaded file.
const folded = new WeakSet();
const highlights = new WeakMap();
// A plotting failure must leave this card editable and the rest of the
// workspace usable. Never change the stored selection during a repaint.
function preview(chart) {
  try {
    const message = pendingMessage(chart);
    return message ? { html: `<p>${message}</p>`, disabled: true }
      : { html: svgOf(chart, true), disabled: false };
  } catch {
    return { html: '<p role="alert">No se puede dibujar este gráfico. Revisa las variables, los años o la escala. Se conserva la selección.</p>', disabled: true };
  }
}

function showResult(card, chart) {
  const { html, disabled } = preview(chart);
  card.querySelector('.gx-svg').innerHTML = html;
  card.querySelector('[data-export]').disabled = disabled;
}

// Identify missing series locally. Do not copy their saved names to the SVG.
function missingNotes(data) {
  const panels = data.panels ?? [data];
  return panels.map((panel, i) => {
    const missing = panel.lines.filter(l => !hasPoints(l));
    if (!missing.length) return '';
    const prefix = panels.length > 1 ? `Panel ${i + 1} · ` : '';
    const notes = missing.map(l => `${esc(l.systemLabel)} · ${esc(l.variableName)} (${l.noAwards ? 'sin altas' : 'sin datos'} en el intervalo)`);
    return `<p>${prefix}${notes.join(' · ')}</p>`;
  }).join('');
}

function svgOf(chart, screen = false) {
  const systems = systemsOf(chart);
  const data = chartLines(runs, { ...chart, systems });
  // The variables shown, under a title that does not name them (1.94): a capture always says what it shows.
  const named = variablesLine(chart);
  if (named && !data.panels) data.axis = data.axis ? `${named} · ${data.axis}` : named;
  // Derive the citations from the plotted lines, once per scenario even with several variables.
  // Saved scenarios and reference profiles never inherit the console's private breakdowns.
  const plotted = new Set(data.lines.filter(hasPoints).map(line => line.system));
  const sources = runs.filter(r => plotted.has(r.key)).map(run => {
    const { budgetPlan, squeezePlan } = run.key.startsWith(SAVED) ? run : current;
    const system = scenarioSystemName(run.config);
    const label = run.label === system ? system : `${run.label} · ${system}`;
    return { label, stamp: exportStamp(run.config, { budgetPlan, squeezePlan }) };
  });
  const stamp = sources[0]?.stamp ?? exportStamp(null);
  const summary = !sources.length ? 'Sin escenarios con datos que citar.' : sources.length === 1 ? sources[0].label : `${sources.length} escenarios. Citas en la descripción del SVG.`;
  const warning = sources.some(s => !s.stamp.link) ? ['Los escenarios demasiado largos para un enlace se comparten en JSON.'] : [];
  const svg = chartSvg(data, {
    title: chart.title || data.lines[0]?.variableName || 'Gráfico', systemOrder: order, zero: chart.zero,
    legend: !screen || !folded.has(chart), highlight: screen ? highlights.get(chart) : '',
    stamp: [stampLine(stamp), summary, ...warning, stamp.caveat],
    desc: sources.map(s => `${s.label}: ${s.stamp.cite}`).join('\n')
  });
  return screen ? svg + missingNotes(data) : svg;
}

function densityNote(chart, selected, warning, i) {
  if (!warning) return '';
  const options = selected.flatMap(run => chart.variables.map(id => {
    const key = JSON.stringify([run.key, id]);
    return `<option value="${esc(key)}"${highlights.get(chart) === key ? ' selected' : ''}>${esc(run.label)} · ${esc(VARIABLES.get(id).name)}</option>`;
  })).join('');
  return `<div class="gx-row gx-density">
    <button type="button" data-legend aria-expanded="${!folded.has(chart)}" aria-controls="gx-plot-${i}">${folded.has(chart) ? 'Mostrar' : 'Ocultar'} leyenda</button>
    <label>Resaltar en pantalla <select data-highlight aria-controls="gx-plot-${i}"><option value="">Todas por igual</option>${options}</select></label>
    <span>${warning} El SVG se descarga sin resaltar y con la leyenda completa.</span>
  </div>`;
}

function cardHtml(chart, i) {
  const unit = VARIABLES.get(chart.variables[0])?.unit ?? null;
  const systems = systemsOf(chart);
  const selected = runs.filter(r => systems.includes(r.key));
  const styles = chartStyles(selected.map(r => r.key), chart.variables);
  const chips = chart.variables.map(id => {
    const { name, period } = VARIABLES.get(id);
    const dash = styles.dashes.get(id);
    const sample = `<svg width="26" height="8" aria-hidden="true"><line x1="0" x2="26" y1="4" y2="4" stroke="currentColor" stroke-width="2"${dash ? ` stroke-dasharray="${dash}"` : ''}/></svg>`;
    return `<span class="gx-chip">${sample}${esc(name)}${period ? ' · ' + period : ''}<button type="button" data-remove-var="${id}" aria-label="Quitar ${esc(name)}">×</button></span>`;
  }).join(' ');
  const { html, disabled } = preview(chart);
  const boxes = runs.map(r => {
    const colour = styles.colours.get(r.key);
    const sample = colour ? `<span class="gx-swatch" style="border-color:${colour}"></span>` : '';
    return `<label><input type="checkbox" data-system="${esc(r.key)}"${colour ? ' checked' : ''}>${sample}${esc(r.label)}</label>`;
  }).join('');
  const views = viewsFor(unit).map(v => `<option value="${v}"${v === chart.view ? ' selected' : ''}>${esc(VIEWS[v])}</option>`).join('');
  return `<section class="gx-card" data-chart="${i}">
    <div class="gx-controls">
      <span>Título</span><input type="text" class="gx-title" data-field="title" value="${esc(chart.title)}" maxlength="120">
      <span>Variables</span><div class="gx-row">${chips || '<em>ninguna</em>'}
        <select data-add-var aria-label="Añadir una variable"><option value="">Añadir variable…</option>${variableOptions(chart.variables)}</select></div>
      <span>Sistemas</span><div class="gx-row">${boxes}</div>
      <span>Años y escala</span><div class="gx-row">
        <label>De <input type="number" class="gx-years" data-field="from" min="${BASE_YEAR}" max="${END_YEAR}" value="${esc(chart.from)}"></label>
        <label>a <input type="number" class="gx-years" data-field="to" min="${BASE_YEAR}" max="${END_YEAR}" value="${esc(chart.to)}"></label>
        <label>Unidad <select data-field="view">${views}</select></label>
        <label><input type="checkbox" data-field="zero"${chart.zero ? ' checked' : ''}> Eje desde 0</label></div>
    </div>
    ${densityNote(chart, selected, styles.warning, i)}
    <div id="gx-plot-${i}" class="gx-svg">${html}</div>
    <div class="gx-actions"><button type="button" data-export${disabled ? ' disabled' : ''}>Exportar SVG</button><button type="button" data-copy>Duplicar</button><button type="button" data-drop>Quitar</button></div>
  </section>`;
}

function render() {
  $('[data-gx-list]').innerHTML = charts.map(cardHtml).join('') || '<p>Sin gráficos. «Añadir gráfico» crea uno.</p>';
}

function update(i, change) {
  charts[i] = { ...charts[i], ...change };
  keep();
  const card = document.querySelector(`[data-chart="${i}"]`);
  if (card) card.outerHTML = cardHtml(charts[i], i);
}

const list = $('[data-gx-list]');
list.addEventListener('change', event => {
  const card = event.target.closest('[data-chart]');
  if (!card) return;
  const i = Number(card.dataset.chart), chart = charts[i], t = event.target;
  if (t.matches('[data-highlight]')) {
    if (t.value) highlights.set(chart, t.value); else highlights.delete(chart);
    showResult(card, chart);
    return;
  }
  if (t.matches('[data-add-var]')) {
    const id = t.value;
    if (!id || chart.variables.includes(id)) return;
    if (!VARIABLES.has(id) || !allowed(chart.variables, VARIABLES.get(id))) {
      say('Elige una variable con la misma unidad y periodicidad o crea otro gráfico.');
      return;
    }
    const variables = [...chart.variables, id];
    const view = viewsFor(VARIABLES.get(id).unit).includes(chart.view) ? chart.view : 'native';
    const { chart: changed, dropped } = changeVariables(chart, variables, STARTERS);
    update(i, { ...changed, view });
    if (dropped) say(droppedNotice(dropped, changed.title));
    return;
  }
  if (t.matches('[data-system]')) {
    const systems = new Set(systemsOf(chart));
    if (t.checked) systems.add(t.dataset.system); else systems.delete(t.dataset.system);
    update(i, { systems: order.filter(k => systems.has(k)) });
    return;
  }
  const field = t.dataset.field;
  if (field === 'zero') update(i, { zero: t.checked });
  else if (field === 'view') update(i, { view: t.value });
  else if (field === 'from' || field === 'to') {
    const v = Math.round(Number(t.value));
    if (!Number.isFinite(v)) { update(i, {}); return; }
    const year = Math.min(END_YEAR, Math.max(BASE_YEAR, v));
    const from = field === 'from' ? Math.min(year, chart.to - 1) : chart.from;
    const to = field === 'to' ? Math.max(year, chart.from + 1) : chart.to;
    update(i, { from, to });
  } else if (field === 'title') {
    // A written title is the reader's and stays; an empty one follows the variables again.
    const title = t.value.trim();
    update(i, title ? { title, ownTitle: true } : { ownTitle: false, title: autoTitle(chart.variables) });
  }
});
list.addEventListener('click', async event => {
  const card = event.target.closest('[data-chart]');
  if (!card) return;
  const i = Number(card.dataset.chart), chart = charts[i];
  const toggle = event.target.closest('[data-legend]');
  if (toggle) {
    if (folded.has(chart)) folded.delete(chart); else folded.add(chart);
    toggle.setAttribute('aria-expanded', String(!folded.has(chart)));
    toggle.textContent = folded.has(chart) ? 'Mostrar leyenda' : 'Ocultar leyenda';
    showResult(card, chart);
    return;
  }
  const removeVar = event.target.closest('[data-remove-var]');
  if (removeVar) {
    const { chart: changed, dropped } = changeVariables(chart, chart.variables.filter(v => v !== removeVar.dataset.removeVar), STARTERS);
    update(i, changed);
    if (dropped) say(droppedNotice(dropped, changed.title));
    return;
  }
  if (event.target.closest('[data-drop]')) { charts.splice(i, 1); keep(); render(); return; }
  if (event.target.closest('[data-copy]')) { charts.splice(i + 1, 0, { ...structuredClone(chart), title: `${chart.title} (copia)` }); keep(); render(); return; }
  if (event.target.closest('[data-export]')) {
    const message = pendingMessage(chart);
    if (message) { say(message); return; }
    // «Guardar como» can stay open across edits. Freeze the complete SVG at click time.
    let svg;
    try { svg = svgOf(chart); }
    catch { say('No se puede exportar este gráfico. Revisa las variables, los años o la escala.'); return; }
    const slug = (chart.title || 'grafico').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
    const name = `pensiones-lab-grafico-${slug}-${new Date().toISOString().slice(0, 10)}.svg`;
    try { say(await saveFile({ name, mime: 'image/svg+xml', ext: '.svg', make: () => new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${svg}`], { type: 'image/svg+xml' }) })); }
    catch (error) { say(`No se ha podido exportar: ${error?.message ?? error}`); }
  }
});
$('[data-gx-add]').addEventListener('click', () => {
  charts.push(fresh({ title: '', variables: [], systems: null, view: 'native' }));
  keep(); render();
  document.querySelector(`[data-chart="${charts.length - 1}"] [data-add-var]`)?.focus();
});

// One generation for inputs, preview, overlays and export, even on a quick A → B → A.
// The store also emits when the library changes in another tab. The simulation client
// reuses pending and cached jobs, including the independent reference profiles.
async function refresh({ config, budgetPlan, squeezePlan }) {
  let saved;
  try { saved = getSavedCustomScenarios({ strict: true }); }
  catch { saved = null; }
  const key = JSON.stringify([config, saved?.map(s => [s.id, s.name, s.config, s.budgetPlan, s.squeezePlan])]);
  if (current?.key === key) {
    if (JSON.stringify(current.budgetPlan) !== JSON.stringify(budgetPlan)
        || JSON.stringify(current.squeezePlan) !== JSON.stringify(squeezePlan)) {
      current.budgetPlan = budgetPlan;
      current.squeezePlan = squeezePlan;
      render();
    }
    return;
  }

  const own = { key: OWN, label: 'Tu escenario', config };
  const { preferences, notice } = comparisonContext(config);
  const systems = comparisonConfigs(config, { includeRetro1985: true, includeMixedGradual: true, preferences })
    .map(s => ({ key: s.key, label: s.label.replace(/^⏳ /, ''), config: s.config }));
  const overlays = [
    ...(saved ?? []).map(s => ({ key: SAVED + s.id, label: `Guardado: ${s.name}`,
      config: s.config, budgetPlan: s.budgetPlan, squeezePlan: s.squeezePlan })),
    ...REFERENCE_PROFILES.map(p => ({ key: SAVED + p.id, label: p.name, config: profileConfig(p) }))
  ];
  const view = { key, config, budgetPlan, squeezePlan };
  current = view;
  runs = [own, ...systems, ...overlays];
  order = runs.map(r => r.key);
  // Preserve the choice until the reader removes it. Never export just the remaining lines.
  for (const chart of charts) {
    for (const id of systemsOf(chart)) {
      if (order.includes(id)) continue;
      runs.push({ key: id, label: 'Escenario no disponible', failed: true });
      order.push(id);
    }
  }
  $('[data-gx-scenario]').textContent = `Tu escenario: ${scenarioSystemName(config)}${notice}`;
  say('Calculando…');
  render();

  const calculate = async run => {
    try { run.result = await simulateAsync(run.config); }
    catch { run.failed = true; }
    if (current === view) renderResults(run.key);
  };
  const first = calculate(own);
  const rest = Promise.all([...systems, ...overlays].map(calculate));
  await first;
  if (current !== view) return;
  say('Calculando los demás sistemas…');
  await rest;
  if (current !== view) return;
  say(!saved ? 'No se han podido leer los guardados. Vuelve a cargar la página para reintentar.'
    : runs.some(r => r.failed && r.config) ? 'Algún escenario no se ha podido calcular.' : '');
}

// Keep the controls in place while calculations finish, including an edited title.
function renderResults(key) {
  charts.forEach((chart, i) => {
    if (!systemsOf(chart).includes(key)) return;
    const card = list.querySelector(`[data-chart="${i}"]`);
    if (!card) return;
    showResult(card, chart);
  });
}

subscribe(refresh);
refresh(getState());
