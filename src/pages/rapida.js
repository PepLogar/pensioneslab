import { AUTOMATION_OPTIONS, quickTrial, CHOICES, INITIAL, METRICS, SYSTEMS, quickPair, quickHash, readQuickHash, quickSeries } from '../domain/quick-view.js';
import { coverageDefaults } from '../domain/unemployment.js';
import { drawQuickChart } from '../views/quick-chart.js';
import { mountLightHeader } from '../shared/light-header.js';
import { simulateWithRuntime } from '../shared/sim-client.js';
import { simulationKey } from '../shared/sim-key.js';
import { FISCAL_CASH_RULE, CASH_STRESS_NEED_PER_100, CASH_STRESS_INTEREST_PER_100 } from '../shared/cash-stress.js';
import { euros, num, percent, points, share } from '../shared/number-format.js';

const $ = selector => document.querySelector(selector);
const system = $('#system'), year = $('#year'), form = $('#settings form');
const modes = [...document.querySelectorAll('[data-metric]')];
const explanations = {
  progressive: 'El mixto progresivo destina una parte creciente de las cotizaciones a un fondo común. La meta es que la mitad vaya al fondo a medida que terminan las pensiones anteriores.',
  ndc: 'Las cuentas nocionales registran derechos según las cotizaciones de cada persona. Las aportaciones siguen pagando las pensiones actuales.',
  funded: 'En la capitalización de golpe, las nuevas aportaciones para jubilación se invierten desde el inicio. El Estado sigue pagando las pensiones anteriores.'
};
const readings = {
  pension: 'La media suma la parte pública y la privada de jubilación y reparte lo cobrado en doce pagas. Las cifras se expresan en euros de 2026.',
  fondo: 'El fondo pertenece a sus partícipes. Si marca cero, puede seguir habiendo derechos de pensión pública.',
  deuda: 'La deuda recoge lo que deben las administraciones. El ahorro de los partícipes no se descuenta de esa deuda.'
};
const optionText = {
  retirementAge: v => v === 0 ? 'Sin retraso adicional' : `${v} ${v === 1 ? 'año' : 'años'} más tarde`,
  contributionRate: v => v === 0 ? 'Sin subida' : `+${points(v)} del salario`,
  productivityGrowth: v => v === 0 ? 'Senda de partida' : `${points(v, 1, { sign: true })} al año`
};
let view, series, generation = 0;
const cache = new Map();

// Use the console's workers, keeping only the small summaries, not 64 full simulations on a phone.
function staged(config, trial) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./quick-stage-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      worker.terminate();
      if (data.error) reject(new Error(data.error));
      else resolve(data.result);
    };
    worker.onerror = event => { worker.terminate(); reject(new Error(event.message)); };
    worker.postMessage({ config, trial });
  });
}

function run(config) {
  const trial = quickTrial(view);
  const key = simulationKey(config) + JSON.stringify(trial);
  if (!cache.has(key)) {
    if (cache.size >= 8) cache.delete(cache.keys().next().value);
    const task = (trial ? staged(config, trial) : simulateWithRuntime(config, null).then(quickSeries)).catch(error => {
      if (cache.get(key) === task) cache.delete(key);
      throw error;
    });
    cache.set(key, task);
  }
  return cache.get(key);
}

function showVerdict(name, result) {
  const p = document.createElement('p'), title = document.createElement('strong');
  title.textContent = name + ' · ' + result.label;
  p.append(title);
  if (result.sustainedHighRiskYear) p.append(`. Primera racha fiscal iniciada en ${result.sustainedHighRiskYear} y confirmada en ${result.confirmation}`);
  const last = result.rows.at(-1);
  if (last.heat === 'high') p.append(`. Racha pendiente al cierre desde ${last.year - last.highRun + 1}`);
  if (result.pensionInsufficientYear) p.append(`. En ${result.pensionInsufficientYear} la pensión media cae por debajo del ${share(result.pensionFloor)} del salario efectivo por persona`);
  p.append('.');
  return p;
}

function difference(key, a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 'Sin datos comparables';
  const relative = key === 'pension' && a > 0;
  const delta = relative ? 100 * (b / a - 1) : b - a;
  if (Math.abs(delta) < 0.05) return delta === 0 ? 'Misma cifra en ambos sistemas' : 'Sin diferencia a una décima';
  const format = relative ? percent : key === 'pension' ? euros : points;
  return `${format(Math.abs(delta), 1)} ${delta > 0 ? 'más' : 'menos'} que en reparto`;
}

const heatNames = { opening: 'Apertura', missing: 'Sin comparación', low: 'Sin aviso', moderate: 'Aviso',
  high: 'Tensión', confirmed: 'Sostenida' };
function heatName(r) {
  return heatNames[r.heat] + (r.highRun ? ' · año ' + r.highRun : '');
}
function cause(r) {
  if (r.heat === 'opening') return 'Año de partida, sin ejercicio previo.';
  if (r.heat === 'missing') return 'Faltan datos para comparar con el año anterior.';
  const trend = r.direction > 0 ? 'sube' : r.direction < 0 ? 'baja' : 'se mantiene';
  return `${heatName(r)}. La deuda ${trend} (${num(r.years, 2)} años de ingresos). ` +
    `Intereses ${r.interest > CASH_STRESS_INTEREST_PER_100 ? 'por encima del umbral' : 'dentro del umbral'}. ` +
    (Number.isFinite(r.need) ? `Financiación bruta de ${euros(r.need, 2)} por 100 € ingresados${r.need > CASH_STRESS_NEED_PER_100 ? ' (aviso)' : ''}.` : '');
}

function render() {
  if (!series) return;
  const { metric, year, system } = view;
  const index = series[0].rows.findIndex(row => row.year === year);
  const [a, b] = series.map(s => s.rows[index]);
  const fmt = metric === 'pension' ? v => euros(v) : v => percent(v, 1, { fixed: true });
  const name = SYSTEMS[system];
  $('#measure').textContent = METRICS[metric];
  $('#base').textContent = fmt(a[metric]);
  $('#other').textContent = fmt(b[metric]);
  $('#opponent').textContent = name;
  $('#diff').textContent = `En ${year} · ${difference(metric, a[metric], b[metric])}`;
  $('#cost').textContent = `En ${year}, de cada 100 € de ingresos públicos se dedican a intereses ${euros(a.interest, 2)} en reparto y ${euros(b.interest, 2)} en la alternativa.`;
  [a,b].forEach((r, i) => {
    const node = $('#fiscal').children[i];
    node.style.setProperty('--swatch', 'var(--' + r.heat + ')');
    node.textContent = (i ? name : 'Reparto') + ' · ' + heatName(r);
  });
  $('#causes').textContent = `${year} · Reparto. ${cause(a)} ${name}. ${cause(b)} Aviso de financiación por encima de ${CASH_STRESS_NEED_PER_100} € por 100 €.`;
  $('#adequacy').hidden = metric !== 'pension';
  const adequacy = row => row.adequate == null ? 'sin dato' : share(row.ratio) + (row.adequate ? '' : ' · por debajo');
  $('#adequacy').textContent = `Pensión / salario · ${adequacy(a)} y ${adequacy(b)}. Una marca sobre la banda indica menos del ${share(series[0].pensionFloor)}.`;
  $('#labor').hidden = !view.hours && view.profile !== 'stages';
  const labor = r => `${share(r.automated)} automatizado, ${share(r.returned)} recolocado` +
    (view.profile === 'stages' ? ` (${share(r.assisted)} con IA y ${share(r.manual)} manual)` : '') +
    ` y ${share(r.displaced)} sin salario.`;
  $('#labor').textContent = `${year} · Horas sobre el total. ${labor(a)}` + (labor(a) !== labor(b) ? ` ${name} · ${labor(b)}` : '');
  if (view.coverage !== 'flat') {
    const breakdown = row => {
      const u = row.unemployment;
      if (!u || u.contributory + u.subsidy + u.uncovered < 1e-6) return 'Sin desplazados en paro.';
      const n = value => num(Math.round(value), 0);
      return `${n(u.contributory)} con prestación, ${n(u.subsidy)} con subsidio y ${n(u.uncovered)} sin cobertura. Gasto anual de ${n((u.benefits + u.subsidies) / 1e6)} M€ de 2026.` +
        (u.edition ? ` Del subsidio, ${n(u.senior)} corresponden a mayores de 52, ${n(u.exhausted)} a agotamiento y ${n(u.short)} a cotización insuficiente. ${n(u.inactive)} inactivos. ${n(u.firstEntry)} aún sin primer empleo. Coste consolidado antes de IRPF ${n(u.consolidated/1e6)} M€. Se repone el ${percent(100*u.replaced,1)} del salario perdido.` : '');
    };
    const first = breakdown(a), other = breakdown(b);
    $('#labor').textContent += ' Personas equivalentes · ' + (first === other ? first : `Reparto · ${first} ${name} · ${other}`);
  }
  drawQuickChart($('#chart'), series, metric, index,
    `${METRICS[metric]}, de 2026 a 2070. En ${year}, reparto ${fmt(a[metric])}, ${heatName(a)} y ${name} ${fmt(b[metric])}, ${heatName(b)}.`);
}

function describe() {
  system.value = view.system;
  year.value = view.year;
  for (const button of modes) button.setAttribute('aria-pressed', button.dataset.metric === view.metric);
  $('#about').textContent = explanations[view.system];
  $('#explain').textContent = readings[view.metric];
  const tweaks = [];
  if (view.retirementAge) tweaks.push('Jubilación ' + optionText.retirementAge(view.retirementAge));
  if (view.contributionRate) tweaks.push('Cotización ' + optionText.contributionRate(view.contributionRate));
  if (view.productivityGrowth) tweaks.push('Productividad y salario ' + optionText.productivityGrowth(view.productivityGrowth));
  if (view.profile === 'stages' || view.hours) tweaks.push(assumption(view));
  $('#transfer').textContent = view.profile === 'stages' ? 'Revisar el ensayo temporal en la consola →' : 'Revisar en la consola →';
  $('#measures').textContent = tweaks.join(' · ') || 'Mismos supuestos de partida en ambos sistemas.';
  $('#transfer').href = 'consola.html' + quickHash(view);
}

function updateLink() {
  const hash = quickHash(view);
  if (location.hash !== hash) history.replaceState(null, '', hash);
  $('#transfer').href = 'consola.html' + hash;
}

async function calculate() {
  const id = ++generation;
  series = null;
  describe();
  $('#pending').textContent = view.profile === 'stages' ? 'Calculando las etapas de empleo y las dos trayectorias…' : 'Calculando las dos trayectorias…';
  $('#pending').hidden = false;
  $('#results').hidden = $('#health').hidden = $('#retry').hidden = true;
  system.disabled = $('#edit').disabled = true;
  try {
    const current = await Promise.all(quickPair(view).map(run));
    if (id !== generation) return;
    series = current;
    $('#verdicts').replaceChildren(showVerdict('Reparto', series[0]), showVerdict(SYSTEMS[view.system], series[1]));
    $('#pending').hidden = true;
    $('#results').hidden = $('#health').hidden = false;
    render();
  } catch (error) {
    if (id !== generation) return;
    console.error(error);
    series = null;
    $('#results').hidden = $('#health').hidden = true;
    $('#pending').hidden = $('#retry').hidden = false;
    $('#pending').textContent = 'No se ha podido calcular la comparación. Revisa las medidas o inténtalo de nuevo.';
  } finally {
    if (id === generation) system.disabled = $('#edit').disabled = false;
  }
}

function openView() {
  generation++;
  series = null;
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  view = readQuickHash(location.hash);
  $('#invalid').hidden = Boolean(view);
  $('#app').hidden = !view;
  if (view) calculate();
}

mountLightHeader('Vista rápida');
for (const [key, name] of Object.entries(SYSTEMS)) system.add(new Option(name, key));
for (const [key, options] of Object.entries(CHOICES)) {
  for (const v of options) form.elements[key].add(new Option(optionText[key](v), v));
}
const fields = form.elements;
const allKeys = [...Object.keys(CHOICES), ...Object.keys(AUTOMATION_OPTIONS)];
for (const [k, values] of Object.entries(AUTOMATION_OPTIONS)) {
  for (const v of values) fields[k].add(new Option(v === 2071 ? 'Después de 2070' : v > 2000 ? String(v) : percent(v), v));
}
function assumption(v) {
  const d = coverageDefaults;
  const coverage = v.coverage === 'spain' ?
    'España · PRD 2025, flujos INE 2025 y reglas de 2026. Medias mensuales equivalentes. Hipótesis de 36 meses cotizados en la carrera larga, 90 % con historial, 50 % cumple renta y 40 % con cargas. Ajustables en la consola. Sin predicción ni derecho individual.' :
    v.coverage === 'periods' ?
    `Ensayo anual. El ${d.insuredShare} % accede a prestación del ${d.benefitRate} % del salario de referencia durante ${d.benefitYears} año. Sin prestación o al agotarla, el ${d.subsidyShare} % accede a ${d.subsidyMonthly} €/mes durante ${d.subsidyYears} años. Después, sin cobertura. Puedes cambiar las cuantías y los plazos en la consola.` :
    'Ayuda uniforme del 40 % mientras siga sin empleo.';
  if (v.profile === 'stages') return `Hipótesis temporal · Oficina ${v.officeShare} % del trabajo privado. IA sustituye el ${v.officeLoss} % de esas horas en ${v.officeYear}. Se recoloca el ${v.recovery} % con salario del ${v.assistedWage} % y producción del ${v.assistedOutput} % hasta ${v.autonomy - 1}. Después, hasta el ${v.manualAccess} % de ese grupo pasa a trabajo manual al ${v.manualWage} % del salario y productividad inicial. Robots de ${v.robotStart} a ${v.robotEnd} hasta el ${v.robotLoss} % de horas manuales. Sin empleo, salario cero. ${coverage} Sin sustitución pública ni costes de equipos.`;
  return v.hours ? `IA · ${v.hours} % de horas totales en ${v.target}, desde 2027. Se recoloca el ${v.recovery} % de forma sostenida. Queda sin recolocar el ${percent(v.hours * (1 - v.recovery / 100), 1)} del total. Misma productividad por tarea y salario al volver. Ayuda del 40 %, fiscalidad ordinaria, sin costes de equipos.` : 'Sin automatización. Elige un porcentaje de horas o prueba la trayectoria temporal.';
}
function readMeasures() {
  const next = { ...view, profile: fields.profile.value,
    coverage: fields.profile.value === 'stages' ? fields.coverage.value : 'flat' };
  for (const key of allKeys) next[key] = Number(fields[key].value);
  return next;
}
function toggle() {
  const draft = readMeasures(), stages = draft.profile === 'stages';
  $('#standard').hidden = stages;
  $('#bridges').hidden = $('#stages').hidden = !stages;
  $('#goal').hidden = !draft.hours;
  $('#recovery').hidden = !stages && !draft.hours;
  $('#recovery').firstChild.textContent = stages ? 'Recolocación inicial en oficina' : 'Parte desplazada que se recoloca';
  fields.robotEnd.setCustomValidity(stages && draft.robotEnd < draft.robotStart ? 'El final debe ser igual o posterior al inicio.' : '');
  $('#assumption').textContent = assumption(draft);
}
form.addEventListener('change', toggle);
for (const tick of document.querySelectorAll('.ticks span')) {
  tick.style.setProperty('--tick', 100 * (Number(tick.textContent) - year.min) / (year.max - year.min) + '%');
}
$('#rule').textContent = 'Tensión fiscal sostenida. ' + FISCAL_CASH_RULE + ' Una pensión media insuficiente también puede activar el aviso.'
system.onchange = () => { view.system = system.value; updateLink(); calculate(); };
$('#retry').onclick = calculate;
for (const button of modes) button.onclick = () => {
  view.metric = button.dataset.metric;
  describe(); render(); updateLink();
};
year.oninput = () => { view.year = year.valueAsNumber; render(); };
year.onchange = updateLink;
new ResizeObserver(render).observe($('#chart'));

function fillMeasures(source) {
  for (const k of allKeys) fields[k].value = source[k];
  fields.profile.value = source.profile;
  fields.coverage.value = source.coverage;
  toggle();
}
$('#edit').onclick = () => { fillMeasures(view); $('#automation').open = view.profile === 'stages' || view.hours > 0; $('#settings').showModal(); };
$('#reset').onclick = () => fillMeasures(INITIAL);
form.onsubmit = event => {
  event.preventDefault();
  $('#settings').close();
  const old = quickHash(view);
  view = readQuickHash(quickHash(readMeasures()));
  if (old !== quickHash(view)) { updateLink(); calculate(); }
};
for (const close of document.querySelectorAll('[data-close]')) close.onclick = () => close.closest('dialog').close();

const url = $('#url'), feedback = $('#feedback');
$('#share').onclick = () => {
  const link = new URL('rapida.html', location.href);
  link.hash = quickHash(view);
  url.value = link.href;
  feedback.textContent = '';
  $('#native').hidden = !navigator.share;
  $('#local').hidden = !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  $('#whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent('Pensiones Lab · ' + url.value);
  $('#sharing').showModal();
};
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(url.value);
    feedback.textContent = 'Enlace copiado.';
  } catch {
    url.select();
    feedback.textContent = 'El navegador no permite copiar. Copia el enlace seleccionado.';
  }
};
$('#native').onclick = async () => {
  try { await navigator.share({ title: 'Pensiones Lab', url: url.value }); }
  catch (error) { if (error.name !== 'AbortError') feedback.textContent = 'Puedes copiar el enlace.'; }
};
window.addEventListener('hashchange', openView);
openView();
