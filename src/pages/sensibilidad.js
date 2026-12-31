// «Sensibilidad»: which assumption decides the result of the scenario open in the console. Each assumption
// of src/domain/sensitivity.js is moved one at a time (about 35 runs of the engine, in parallel in the pool
// of workers); the tornado shows the chosen measure, the table all four. Exports: the tornado in SVG, the table in CSV.
import { getState, subscribe } from '../shared/scenario-store.js';
import { simulateAsync } from '../shared/sim-client.js';
import { scenarioSystemName } from '../shared/scenario-labels.js';
import { exportStamp, stampLine, stampCommentLines } from '../shared/citation.js';
import { configErrorText } from '../shared/config-error-text.js';
import { saveFile } from '../shared/save-file.js';
import { SENSITIVITY, settingActsOn, sensitivityJob, measures, rankEffects, settingLabel, sensitivityValue, sensitivityStep, sensitivityDigits } from '../domain/sensitivity.js';
import { tornadoSvg } from '../views/tornado-svg.js';
import { resultCacheKey, readResult, saveResult, savedWhen } from '../shared/result-cache.js';
import { num as formatNum } from '../shared/number-format.js';
import { mountSiteHeader } from '../shared/site-header.js';

mountSiteHeader();

const $ = selector => document.querySelector(selector);
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const say = text => { $('[data-sx-status]').textContent = text; };
// The real minus sign (−) and the comma, as everywhere (src/shared/number-format.js).
const num = (v, d = 0) => formatNum(v, d, { fixed: true });
const signed = (v, d = 0) => {
  if (!Number.isFinite(v)) return '—';
  // A small measurable effect must not appear as «+0» beside a non-empty tornado.
  while (d < 6 && !Number(v.toFixed(d))) d++;
  return Number(v.toFixed(d)) ? `${v > 0 ? '+' : '−'}${num(Math.abs(v), d)}` : '±0';
};
const year = y => y ?? 'Aguanta hasta 2070';
const boundText = bound => {
  const count = Math.abs(bound);
  return `al menos ${count} ${count === 1 ? 'año' : 'años'} ${bound > 0 ? 'más' : 'menos'}`;
};
const breakChange = e => {
  if (e.breakBound != null) return boundText(e.breakBound);
  if (e.delta.breakYear == null) return '';
  return e.delta.breakYear === 0 ? '=' : signed(e.delta.breakYear);
};

const METRICS = {
  debt2070: { title: 'Deuda pública en 2070', axis: '% del PIB', digits: 0 },
  breakYear: { title: 'Primer problema estructural', axis: 'año (A = aguanta hasta 2070)', digits: 0 },
  pension2050: { title: 'Pensión cobrada en 2050', axis: '% del salario efectivo por persona', digits: 1 },
  annuity2070: { title: 'Renta inicial del fondo por alta en 2070', axis: '€/año de 2026, incluidas altas sin capital', digits: 2 },
  reserves2070: { title: 'Reserva de jubilados en 2070', axis: 'M€ de 2026', digits: 1 },
  gap2050: { title: 'Lo que falta para pensiones en 2050', axis: '% del PIB', digits: 2 }
};

let ranked = null, base = null, config = null, budgetPlan = null, squeezePlan = null, token = 0, stepNotices = [];

// force: compute again even when a summary of a previous visit is kept (src/shared/result-cache.js).
async function run(force = false) {
  const mine = ++token;
  ranked = base = null;
  $('[data-sx-chart]').innerHTML = '';
  $('[data-sx-table]').innerHTML = '';
  $('[data-sx-idle]').textContent = '';
  say('Preparando el cálculo…');
  $('[data-sx-svg]').disabled = $('[data-sx-csv]').disabled = true;
  $('[data-sx-rerun]').hidden = true;
  ({ config, budgetPlan, squeezePlan } = getState());
  $('[data-sx-scenario]').textContent = `Tu escenario: ${scenarioSystemName(config)}`;
  const items = [...SENSITIVITY];
  if (config.extraPortfolio && config.fundedExtraContribution > 0) {
    items.push({ ...items.find(i=>i.key==='feeRate'), id:'comision-extra', key:'extraFee' });
    if (config.extraPortfolio !== 4) items.push({ ...items.find(i=>i.key==='realReturn'), id:'rentabilidad-extra',
      group:'Fondos', key:'extraReturn', range:[-.05,.08], why:'Hasta ±1 punto en la rentabilidad base del ahorro adicional' });
  }
  const jobs = items.map(item => sensitivityJob(item, config));
  stepNotices = jobs.filter(j => !j.runs.length).map(({ item, pending }) => {
    if (item.key === 'realReturn' && config.capitalizationStyle === 'sovereign-captive') return 'La cartera cautiva usa cupones y efectivo. Se omite la rentabilidad general.';
    if (pending) return `Pendiente de activar una medida · ${settingLabel(item.key)}.`;
    if (!settingActsOn(item.key, config)) return `No aplica a este sistema · ${settingLabel(item.key)}.`;
    if (item.wageRange) return 'Sin evaluar · Productividad y salario. No hay un paso común hacia los intervalos del estudio.';
    if (item.kind === 'scale' && config[item.key] === 0) return 'Sin evaluar · Prima por deuda. Subir o bajar un 50 % desde 0 pb deja la misma prima.';
    return `Sin evaluar · ${settingLabel(item.key)}. No hay una variante distinta.`;
  });
  const total = 1 + jobs.reduce((n, j) => n + j.runs.length, 0);
  // The key holds every variant's patch, so a change of the steps in src/domain/sensitivity.js misses too.
  const cacheKey = resultCacheKey('sensibilidad', config, { variants: jobs.map(j => [j.item.id, j.runs.map(v => v.patch)]) });
  const kept = force ? null : await readResult(cacheKey);
  if (mine !== token) return;
  if (kept && kept.value.ms?.length === total - 1) {
    base = kept.value.base;
    jobs.flatMap(j => j.runs).forEach((v, i) => { v.m = kept.value.ms[i]; });
    ranked = rankEffects(base, jobs.filter(j => j.runs.length));
    say(`Resultado ${savedWhen(kept.savedAt)}, con este escenario y esta versión: no se ha vuelto a calcular.`);
    $('[data-sx-csv]').disabled = false;
    $('[data-sx-rerun]').hidden = false;
    render();
    return;
  }
  let done = 0;
  const step = () => say(`Calculando ${++done} de ${total}…`);
  say(`Calculando 0 de ${total}…`);
  const failed = [];
  try {
    // All at once: the client's pool of workers runs them in parallel across cores (src/shared/sim-client.js).
    // A variant that fails does not hide the others: they are shown, and the page says how many failed and why.
    const one = async v => { const m = measures(await simulateAsync({ ...config, ...v.patch })); if (mine === token) step(); return m; };
    const all = [{ patch: {} }, ...jobs.flatMap(j => j.runs)];
    const settled = await Promise.allSettled(all.map(one));
    if (mine !== token) return;
    if (settled[0].status === 'rejected') throw settled[0].reason;
    base = settled[0].value;
    all.slice(1).forEach((v, i) => {
      const s = settled[i + 1];
      if (s.status === 'fulfilled') v.m = s.value;
      else { v.failed = true; failed.push(s.reason); }
    });
    if (failed.length) {
      for (const job of jobs) {
        if (!job.runs.some(v => v.failed)) continue;
        job.runs = job.runs.filter(v => !v.failed);
        const status = job.runs.length ? 'Evaluación parcial' : 'Sin evaluar';
        stepNotices.push(`${status} · ${settingLabel(job.item.key)}. Falló el cálculo de alguna variante.`);
      }
    } else saveResult(cacheKey, { base, ms: settled.slice(1).map(s => s.value) });
  } catch (error) {
    if (mine === token) say(`No se ha podido calcular. ${configErrorText(error, 'El escenario no se puede simular.')}`);
    return;
  }
  if (mine !== token) return;
  ranked = rankEffects(base, jobs.filter(j => j.runs.length));
  say(failed.length ? `No se ${failed.length === 1 ? 'ha' : 'han'} podido calcular ${failed.length} de ${total - 1} variantes. Se muestran las demás. Motivo: ${configErrorText(failed[0], 'su valor no se puede simular.')}` : '');
  $('[data-sx-csv]').disabled = false;
  render();
}

const metricValue = (m, key) => key === 'breakYear' ? (m.breakYear ?? 2071) : m[key];
const stepText = (item, v) => item.kind === 'flip' || item.kind === 'set' ? item.why
  : `${sensitivityStep(item, config, v)}${item.wageRange ? ' en ambos' : ''}`;

function tornadoRows(key) {
  if (!Number.isFinite(metricValue(base, key))) return [];
  const reach = r => key === 'breakYear' ? r.breakReach : Math.max(0, ...r.effects.map(e => Math.abs(e.delta[key]) || 0));
  return ranked.filter(r => Number(reach(r).toFixed(6)) > 0).sort((a, b) => reach(b) - reach(a)).map(r => ({
    label: `${settingLabel(r.item.key)}`,
    base: metricValue(base, key),
    bars: r.effects.filter(e => Number.isFinite(metricValue(e.m, key))).map(e => ({ value: metricValue(e.m, key), text: sensitivityStep(r.item, config, e), low: r.item.kind === 'flip' || e.value < (e.appliedBase ?? config[r.item.key]) }))
  }));
}

function svgFor(key) {
  const meta = METRICS[key];
  const stamp = exportStamp(config, { budgetPlan, squeezePlan });
  return tornadoSvg(tornadoRows(key), {
    title: `Qué supuesto decide: ${meta.title.toLowerCase()}`, axis: meta.axis, digits: meta.digits, horizon: key === 'breakYear' ? 2070 : null,
    stamp: [stampLine(stamp), `Tu escenario: ${scenarioSystemName(config)} · ${stamp.scenarioInline}.`,
      `Cada supuesto, de uno en uno. ${stamp.caveat}`, ...stepNotices],
    desc: stamp.cite
  });
}

function render() {
  if (!ranked) return;
  const key = $('[data-sx-metric]').value;
  const rows = tornadoRows(key);
  $('[data-sx-svg]').disabled = !rows.length;
  const empty = ranked.some(r => r.effects.some(e => key === 'breakYear' || Number.isFinite(e.delta[key])))
    ? `Las variantes evaluadas no muestran cambios en «${METRICS[key].title.toLowerCase()}».`
    : 'No hay variantes comparables para esta medida.';
  $('[data-sx-chart]').innerHTML = rows.length ? svgFor(key) : `<p>${esc(empty)}</p>`;
  const active = ranked.filter(r => !r.idle);
  const level = key => sensitivityDigits(active.map(r => [base[key], ...r.effects.map(e => e.m[key])]), METRICS[key].digits);
  const debt = level('debt2070'), pension = level('pension2050'), gap = level('gap2050');
  const fundCells = (m, delta) => ['annuity2070', 'reserves2070'].map(k => {
    const change = delta ? ' (' + signed(delta[k], 2) + ')' : '';
    return '<td class="num">' + (Number.isFinite(m[k]) ? num(m[k], 2) + change : '—') + '</td>';
  }).join('');
  const body = active.flatMap(r => r.effects.map((e, i) => `<tr>${i === 0 ? `<th scope="row" rowspan="${r.effects.length}">${esc(settingLabel(r.item.key))}<br><span class="sx-muted">${esc(r.item.group)}</span></th>
      <td rowspan="${r.effects.length}">${esc(sensitivityValue(r.item, config))}</td>` : ''}
    <td>${esc(sensitivityValue(r.item, e.patch))}</td>
    <td class="num">${num(e.m.debt2070, debt)} <span class="sx-muted">(${signed(e.delta.debt2070)})</span></td>
    <td class="num">${year(e.m.breakYear)}${breakChange(e) ? ` <span class="sx-muted">(${breakChange(e)})</span>` : ''}</td>
    <td class="num">${num(e.m.pension2050, pension)} <span class="sx-muted">(${signed(e.delta.pension2050, 1)})</span></td>
    <td class="num">${num(e.m.gap2050, gap)} <span class="sx-muted">(${signed(e.delta.gap2050, 2)})</span></td>
    ${fundCells(e.m, e.delta)}
    <td>${esc(stepText(r.item, e))}${['delta', 'scale'].includes(r.item.kind) ? `<br><span class="sx-muted">${esc(r.item.why)}</span>` : ''}</td></tr>`)).join('');
  $('[data-sx-table]').innerHTML = `<table class="sx-table"><thead><tr><th scope="col">Supuesto</th><th scope="col">En tu escenario</th><th scope="col">Variante</th>
    <th scope="col">Deuda 2070, % PIB</th><th scope="col">Problema estructural</th><th scope="col">Pensión/salario efectivo 2050, %</th><th scope="col">Falta 2050, % PIB</th><th scope="col">Renta del fondo por alta 2070, €/año</th><th scope="col">Reserva de jubilados 2070, M€</th><th scope="col">Paso aplicado</th></tr>
    <tr class="sx-base"><th scope="row" colspan="3">Tu escenario</th><td class="num">${num(base.debt2070, debt)}</td><td class="num">${year(base.breakYear)}</td><td class="num">${num(base.pension2050, pension)}</td><td class="num">${num(base.gap2050, gap)}</td>${fundCells(base)}<td></td></tr></thead>
    <tbody>${body}</tbody></table>`;
  const idle = ranked.filter(r => r.idle).map(r => settingLabel(r.item.key));
  $('[data-sx-idle]').textContent = [...stepNotices, idle.length ? `Sin efecto en las seis medidas evaluadas · ${idle.join('; ')}.` : ''].join(' ');
}

function csvText() {
  const q = v => (/[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const n = v => (Number.isFinite(v) ? String(Number(v.toFixed(6))) : '');
  const head = ['supuesto', 'clave', 'grupo', 'valor_escenario', 'variante', 'deuda_2070_pct_pib', 'delta_deuda', 'anio_se_rompe', 'delta_anios', 'pension_salario_2050_pct', 'delta_pension', 'falta_2050_pct_pib', 'delta_falta', 'paso', 'cota_delta_anios',
    'renta_alta_2070_eur_2026', 'delta_renta_alta', 'reserva_2070_meur_2026', 'delta_reserva',
    'valor_escenario_numerico', 'variante_numerica', 'realWageGrowth_escenario', 'realWageGrowth_variante'];
  const rows = [['tu_escenario', '', '', '', '', n(base.debt2070), '', base.breakYear ?? '', '', n(base.pension2050), '', n(base.gap2050), '', '', '', n(base.annuity2070), '', n(base.reserves2070), '', '', '', '', '']];
  for (const r of ranked) for (const e of r.effects) rows.push([settingLabel(r.item.key), r.item.key, r.item.group, sensitivityValue(r.item, config), sensitivityValue(r.item, e.patch),
    n(e.m.debt2070), n(e.delta.debt2070), e.m.breakYear ?? '', n(e.delta.breakYear), n(e.m.pension2050), n(e.delta.pension2050), n(e.m.gap2050), n(e.delta.gap2050), stepText(r.item, e), e.breakBound == null ? '' : boundText(e.breakBound),
    n(e.m.annuity2070), n(e.delta.annuity2070), n(e.m.reserves2070), n(e.delta.reserves2070),
    e.appliedBase ?? config[r.item.key], e.value, r.item.wageRange ? config.realWageGrowth : '', r.item.wageRange ? e.patch.realWageGrowth : '']);
  return [...stampCommentLines(exportStamp(config, { budgetPlan, squeezePlan })), ...stepNotices.map(note => '# ' + note), '# Las columnas numéricas de ajustes conservan las unidades de la configuración (0.01 = 1 % en las tasas). Para feeRate las columnas numéricas reflejan el coste aplicado. realWageGrowth recoge el salario cuando cambia junto con la productividad.',
    '# pension_salario_2050_pct = pensión media abonada sobre el salario efectivo por persona.', '# Cada supuesto se modifica por separado. Un anio_se_rompe vacío significa que no se observa ruptura hasta 2070. delta_anios solo compara dos fechas observadas. cota_delta_anios indica la diferencia mínima si solo se observa una.', [head, ...rows].map(r => r.map(q).join(';')).join('\n')].join('\n');
}

const today = () => new Date().toISOString().slice(0, 10);
$('[data-sx-metric]').addEventListener('change', render);
$('[data-sx-rerun]').addEventListener('click', () => run(true));
// Capture the visible result before the browser opens its file picker. An older
// save can finish during a new calculation, but must not replace its status.
async function exportResult(svg) {
  if (!ranked || (svg && $('[data-sx-svg]').disabled)) return;
  const mine = token;
  const key = $('[data-sx-metric]').value;
  try {
    const mime = svg ? 'image/svg+xml' : 'text/csv';
    const ext = svg ? '.svg' : '.csv';
    const name = `pensiones-lab-sensibilidad-${svg ? key + '-' : ''}${today()}${ext}`;
    const text = svg ? `<?xml version="1.0" encoding="UTF-8"?>\n${svgFor(key)}` : csvText();
    const message = await saveFile({ name, mime, ext, make: () => new Blob([text], { type: svg ? mime : 'text/csv;charset=utf-8' }) });
    if (mine === token) say(message);
  } catch (error) {
    if (mine === token) say(`No se ha podido exportar: ${error?.message ?? error}`);
  }
}
$('[data-sx-svg]').addEventListener('click', () => exportResult(true));
$('[data-sx-csv]').addEventListener('click', () => exportResult(false));

// A change of the scenario in the console (another tab) starts again; a change of only the year does not.
let lastKey = null;
const restart = () => {
  const state = getState();
  const key = JSON.stringify(state.config);
  if (key !== lastKey) { lastKey = key; run(); }
  else ({ budgetPlan, squeezePlan } = state);
};
subscribe(restart);
restart();
