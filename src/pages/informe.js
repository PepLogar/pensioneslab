// «Informe»: the scenario open in the console as a document to print or save as PDF (1.89; reworked in 1.90 after
// docs/AUDITORIA-INFORME-1.89-2026-11-27.md). Only that scenario (src/domain/scenario-report.js says why). The
// browser's own print dialog makes the PDF: no library, and the figures, charts and texts are the console's.
// It follows the console: a change there is drawn again here.
import { getState, subscribe, findMatchingSavedScenario } from '../shared/scenario-store.js';
import { simulateAsync } from '../shared/sim-client.js';
import { buildScenarioReport } from '../domain/scenario-report.js';
import { hotRules, hotAttrs, hotNumber, HOT_LEGEND } from '../domain/hot-cells.js';
import { chartLines } from '../domain/chart-data.js';
import { chartSvg } from '../views/chart-svg.js';
import { exportStamp, stampLine } from '../shared/citation.js';
import { appFolder } from '../shared/credits.js';
import { configErrorText } from '../shared/config-error-text.js';
import { limitNumber, num, numAtThreshold, numUnderFloor } from '../shared/number-format.js';
import { BASE_YEAR } from '../shared/default-config.js';
import { APP_VERSION } from '../shared/app-version.js';
import { mountSiteHeader } from '../shared/site-header.js';

mountSiteHeader();

const $ = selector => document.querySelector(selector);
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const say = text => { $('[data-ix-status]').textContent = text; };
const fx = (v, d = 0) => numAtThreshold(v, d, 0, { fixed: true });
let sectionId = 0;
const section = (title, body) => { const id = `ix-s${++sectionId}`; return `<section class="ix-section" aria-labelledby="${id}"><h2 id="${id}">${esc(title)}</h2>${body}</section>`; };
const table = (head, bodies, label = '') => `<table class="ix-table"${label ? ` aria-label="${esc(label)}"` : ''}><thead><tr>${head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>${bodies.map(b => `<tbody>${b}</tbody>`).join('')}</table>`;
const note = html => `<p class="ix-note">${html}</p>`;

const SHORT = { falta_pensiones_pct_pib: 'lo que falta', coste_transicion_pct_pib: 'cotización que va al fondo' };
function chart(spec, report, result) {
  // A risk indicator comes as points (the verdict's own figures); the rest as series of the CSV.
  const data = spec.points
    ? { axis: spec.axis, lines: [{ system: 'scenario', systemLabel: 'Línea', variable: spec.id, variableName: 'este escenario', points: spec.points }] }
    : chartLines([{ key: 'scenario', label: report.systemName, result }], { ...spec, systems: ['scenario'], from: 2026, to: 2070, view: 'native' });
  // The threshold that decides the break, as a dashed line (1.91).
  if (spec.threshold && data.lines.length) data.lines.push({ system: 'scenario', systemLabel: 'Línea', variable: 'threshold', variableName: spec.threshold.label,
    points: data.lines[0].points.map(([year]) => [year, spec.threshold.value]) });
  const several = data.lines.length > 1;
  if (several) for (const line of data.lines) { line.systemLabel = 'Línea'; line.variableName = SHORT[line.variable] ?? line.variableName; }
  // A short description for screen readers: from where to where (the citation stays in exported SVG files).
  const describe = line => {
    if (line.variable === 'threshold') return line.variableName;
    const pts = line.points.filter(([, v]) => v !== null);
    return pts.length ? `${several ? `${line.variableName}: ` : ''}de ${num(pts[0][1], 1)} en ${pts[0][0]} a ${num(pts.at(-1)[1], 1)} en ${pts.at(-1)[0]}` : '';
  };
  const label = `${spec.title} (${data.axis}). ${data.lines.map(describe).filter(Boolean).join('. ')}.`;
  // The red line of the break only where the break shows: the debt and the chart that decides it (1.91).
  const svg = chartSvg(data, { title: spec.title, systemOrder: ['scenario'], stamp: [], desc: '', width: 690, height: several ? 250 : 225, marks: spec.mark ? report.chartMarks : [], legend: several })
    .replace('<svg ', `<svg role="img" aria-label="${esc(label)}" `);
  return `<figure class="ix-chart">${svg}</figure>`;
}

// Which charts carry the red line, and why only those (1.91).
function breakNote(report) {
  const year = report.verdict.breakYear;
  if (!year) return '';
  if (report.why.failure === 'pension') return note(`La raya roja marca ${year}, cuando la pensión media baja del ${esc(num(report.why.floor, 12))} % del salario efectivo por persona.`);
  const deciding = report.charts.filter(c => c.deciding).map(c => `«${esc(c.title)}»`);
  if (!deciding.length) return note(`La raya roja marca ${year}, el año en que no aguanta: el riesgo de crisis de deuda pasa a alto y sigue alto.`);
  return note(`La raya roja marca ${year}, el inicio del periodo en que coinciden intereses por encima del umbral y deuda creciente en años de ingresos. Se muestra en la deuda y en ${deciding.join(' y ')}.`);
}

function headHtml(report, stamp) {
  const v = report.verdict;
  // «Está al filo» is said once: in the story when there is one (1.95).
  const why = report.story ? String(v.why ?? '').replace(/\s*Está al filo:.*$/, '') : v.why;
  return `<header class="ix-head">
    <p class="ix-kicker">Informe del escenario · Pensiones Lab (beta)</p>
    <h1>${esc(report.name ?? report.systemName)}</h1>
    <p class="ix-meta">${report.name ? `Sistema: ${esc(report.systemName)} · ` : ''}Año consultado: ${report.selectedYear} · ${esc(stampLine(stamp))}</p>
    <p class="ix-verdict" data-state="${esc(v.state ?? '')}"><strong>${esc(v.headline)}</strong>${why ? ` ${esc(why)}` : ''}</p>
    ${report.story ? `<dl class="ix-story">${[['Qué límite se supera', report.story.what], ['Por qué', report.story.why], ['Cómo afecta', report.story.effect]].filter(([, t]) => t).map(([k, t]) => `<div><dt>${esc(k)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>` : ''}
    <dl class="ix-facts">${report.facts.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>
  </header>`;
}

function changesHtml(report) {
  const base = `«Al empezar» es el valor con que empieza ${esc(report.systemName)}: el de hoy, con el sistema en su forma de partida.`;
  if (report.unchanged) return section('Lo que has cambiado', `<p>Nada: es ${esc(report.systemName)} tal como empieza, sin ningún ajuste movido, sin medidas con fecha y con los límites de partida.</p>`);
  const inert = i => i.inert ? ' <span class="ix-inert">(no cambia nada en este escenario)</span>' : '';
  const groups = report.changes.map(c => `<tr class="ix-group"><th colspan="3" scope="rowgroup">${esc(c.chapter)}</th></tr>`
    + c.items.map(i => `<tr><th scope="row">${esc(i.name)}${inert(i)}</th><td>${esc(i.value)} ${esc(i.unit)}</td><td>${esc(i.start)} ${esc(i.unit)}</td></tr>`).join(''));
  if (report.mix) groups.push(`<tr class="ix-group"><th colspan="3" scope="rowgroup">Límites y mezcla</th></tr><tr><th scope="row">Mezcla de la cotización de jubilación${inert(report.mix)}</th><td>${esc(report.mix.value)}</td><td>${esc(report.mix.start)}</td></tr>`);
  const settings = groups.length ? table(['Ajuste', 'En este escenario', 'Al empezar'], groups, 'Ajustes cambiados') + note(base) : '';
  const calendar = (c, label) => table(c.columns, [c.rows.map(r => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')], label)
    + note(esc(c.note ?? 'Cada fila vale desde su año hasta la fila siguiente.'));
  const calendars = report.calendars.map(c => `<h3>Medidas con fecha: ${esc(c.title.toLowerCase())}</h3>`
    + calendar(c, `Medidas con fecha: ${c.title}`)
    + (c.exchange ? `<h3>${esc(c.exchange.title)}</h3>` + calendar(c.exchange, c.exchange.title) : '')).join('');
  const limits = report.limits.length ? '<h3>Tus límites</h3>'
    + table(['Límite', 'En este escenario', 'Al empezar'], [report.limits.map(i => `<tr><th scope="row">${esc(i.name)}</th><td>${esc(i.value)}</td><td>${esc(i.start)}</td></tr>`).join('')], 'Tus límites')
    + note('Los límites solo marcan el primer año en que el escenario se sale de ellos. No cambian el veredicto.') : '';
  return section('Lo que has cambiado', settings + calendars + limits);
}

function whyHtml(report) {
  const w = report.why, a = w.aftermath, breaks = report.verdict.state === 'breaks';
  const parts = [];
  const rules = hotRules(report.limitValues);
  if (w.failure === 'pension') parts.push(`<p>No aguanta porque la pensión media baja del ${num(w.floor, 12)} % del salario efectivo por persona, el mínimo de suficiencia del escenario.</p>`);
  else if (w.cashYears.length) parts.push(table(
    ['Ejercicio', 'Intereses por cada 100 € de ingresos públicos', 'Deuda en años de ingresos públicos'],
    w.cashYears.map(r => `<tr><th scope="row">${r.year}</th><td${hotAttrs(rules, 'interestPer100', r.interest)}>${hotNumber(rules, 'interestPer100', r.interest, 2)} €</td><td>${num(r.debtYears, 3)}</td></tr>`),
    'Ejercicios que determinan el incumplimiento del límite financiero'));
  if (w.rule) parts.push(`<p>${esc(w.rule)}</p>`);
  if (a.rescueRequestYear || a.bailoutYear || a.defaultYear) {
    const events = [a.rescueRequestYear && `una solicitud de rescate en ${a.rescueRequestYear}`, a.bailoutYear && `un rescate en ${a.bailoutYear}`, a.restructuringYear && `una quita de la deuda en ${a.restructuringYear}`, a.defaultYear && `un impago en ${a.defaultYear}`].filter(Boolean);
    parts.push(`<p>La hipótesis de tensión de caja contempla ${events.join(' y ')}. La pensión pagable se calcula aparte de la pensión abonada.</p>`);
    const freeze = (a.bailoutYear || a.defaultYear) && a.freezeYears ? `Desde ${a.bailoutYear ?? a.defaultYear}, se suspenden las subidas nominales de las pensiones públicas en curso durante ${a.freezeYears} ${a.freezeYears === 1 ? 'año' : 'años'}. El año de alta y las rentas privadas quedan al margen de esta congelación.` : '';
    const cut = (a.restructuringYear || a.defaultYear) && a.cut ? ` Desde ${a.restructuringYear ?? a.defaultYear}, la parte pública de la pensión pagable baja un ${numAtThreshold(a.cut * 100, 12, 0)} %.` : '';
    if (freeze || cut) parts.push(`<p>${freeze}${cut}</p>`);
  }
  if (a.premiumSummary) parts.push(`<p>${esc(a.premiumSummary)} La prima ordinaria por deuda sigue su propia regla.</p>`);
  if (w.pensionInsufficientYear && w.failure !== 'pension') parts.push(`<p>En ${w.pensionInsufficientYear} la pensión media baja del ${num(w.floor, 12)} % del salario efectivo por persona.</p>`);
  return section(breaks ? 'Por qué no aguanta' : 'Qué vigilar', parts.join(''));
}

function moneyHtml(report) {
  const f = report.funding, hasFund = f.some(r => r.funded > 0), hasNdc = f.some(r => r.ndc > 0);
  const hasTransition = f.some(r => r.transition > 0);
  const rules = hotRules(report.limitValues);
  const paid = table(['Año', 'Coste', 'Cotizaciones y mutuas utilizadas', 'Impuestos asignados', 'Impuestos utilizados', 'Impuestos sobrantes', 'Falta', ...(hasTransition ? ['Cotización que va al fondo'] : [])],
    [f.map(r => `<tr><th scope="row">${r.year}</th><td>${fx(r.cost, 2)}</td><td>${fx(r.contributions, 2)}</td><td>${fx(r.taxAllocation, 2)}</td><td>${fx(r.taxes, 2)}</td><td>${fx(r.taxesExcess, 2)}</td><td>${fx(r.missing, 2)}</td>${hasTransition ? `<td>${fx(r.transition, 2)}</td>` : ''}</tr>`).join('')], 'Cómo se pagan las pensiones públicas');
  const retro = report.system === 'retro1985';
  const which = table(['Año', retro ? 'Ganadas hasta 1984' : 'Ganadas hasta 2026 e incapacidad', retro ? 'Reparto, ganado desde 1985' : 'Reparto, ganado desde 2027', 'Cuentas nocionales', 'Otras pensiones públicas', ...(hasFund ? ['Rentas del fondo (privadas)'] : [])],
    [f.map(r => `<tr><th scope="row">${r.year}</th><td>${fx(r.legacy, 1)}</td><td>${fx(r.payg, 1)}</td><td>${fx(r.ndc, 1)}</td><td>${fx(r.other, 1)}</td>${hasFund ? `<td>${fx(r.funded, 1)}</td>` : ''}</tr>`).join('')], 'Qué pensiones se pagan');
  const state = table(['Año', 'Ingresos', 'Gasto', 'Saldo primario', 'Intereses', 'Saldo', 'Necesidad bruta de financiación', 'Deuda', 'De ella, por el recargo adicional de riesgo'],
    [report.accounts.map(r => `<tr><th scope="row">${r.year}</th><td>${fx(r.revenue, 1)}</td><td>${fx(r.spending, 1)}</td><td>${fx(r.primary, 1)}</td><td>${fx(r.interest, 1)}</td><td${hotAttrs(rules, 'deficitGDP', -r.balance)}>${numAtThreshold(r.balance, 1, -rules.deficitGDP.threshold, { fixed: true })}</td><td${hotAttrs(rules, 'financingNeedsGDP', r.financingNeeds)}>${hotNumber(rules, 'financingNeedsGDP', r.financingNeeds)}</td><td${hotAttrs(rules, 'debtGDP', r.debt)}>${hotNumber(rules, 'debtGDP', r.debt)}</td><td>${numAtThreshold(r.premiumDebt, 1, 0, { fixed: true })}</td></tr>`).join('')], 'Cuentas del Estado');
  return section('Cómo se pagan las pensiones públicas', paid
      + note(`En % del PIB, con redondeo. Los impuestos asignados se reparten entre utilizados y sobrantes. El sobrante no crea un fondo. El coste suma las cotizaciones y mutuas utilizadas, los impuestos utilizados y lo que falta por cubrir con otros recursos o deuda. «Falta» mide las necesidades sin cubrir en cada régimen. La brecha de «Cifras por años» descuenta también los sobrantes.${hasTransition ? ' «Cotización que va al fondo»: la que deja de pagar las pensiones de hoy, el coste de la transición. No es parte de la suma.' : ''}`)
      + '<h3>Qué pensiones se pagan</h3>' + which
      + note(`En % del PIB. ${retro ? '«Ganadas hasta 1984»: las pensiones y los derechos anteriores al cambio de sistema de este experimento.' : '«Ganadas hasta 2026 e incapacidad»: las pensiones de hoy, lo que ya llevan ganado quienes trabajan hoy y las pensiones de incapacidad que pasan a jubilación a los 65. Por eso siguen pesando en 2070.'}${hasNdc ? ' Los saldos de las cuentas nocionales son derechos, no dinero ahorrado.' : ''}${hasFund ? ' Las rentas del fondo no son gasto público: las paga el fondo, que no es caja del Estado ni cancela su deuda.' : ''}`))
    + section('Cuentas del Estado', state + note('En % del PIB. Saldo primario: sin intereses. Para calcular la necesidad bruta se suma a la deuda que vence, sin letras, la parte positiva de la necesidad de financiación (ajuste financiero menos saldo). Usar caja o amortizar deuda con el superávit puede reducir la emisión efectiva. La última columna mide la diferencia acumulada entre la deuda del escenario y la deuda a tipo base. El tipo base conserva el diferencial de referencia y el ajuste por plazo. El recargo adicional ya está incluido en la deuda total.'));
}

function yearsHtml(report) {
  const pay = report.payableDiffers, rules = hotRules(report.limitValues);
  // A narrative «Pagable» may differ from both the promise and the amount that enters the alarm.
  const showPaid = report.rows.some(r => Math.abs(r.pensionMonthly - r.paidPensionMonthly) >= .005);
  const floors = [report.limitValues.minReplacementRate, report.why.floor];
  const incomeRate = r => `<td${hotAttrs(rules, 'replacementPct', r.year > BASE_YEAR ? r.replacementPct : null)}>${numUnderFloor(r.replacementPct, 1, floors, { fixed: true })}</td>`;
  const hot = (key, value, digits) => `<td${hotAttrs(rules, key, value)}>${hotNumber(rules, key, value, digits)}</td>`;
  const head = ['Año', 'Deuda, años de ingresos', 'Intereses por 100 € que entran', 'Deuda % PIB', 'Déficit % PIB', showPaid ? 'Prometida €/mes' : 'Cobrada €/mes', ...(showPaid ? ['Pagada €/mes'] : []), ...(pay ? [`${report.paidLabel} €/mes`] : []), 'Pensión / salario %', 'Brecha % PIB', 'Intereses % PIB', 'Fondo % PIB', 'Gasto en pensiones % PIB'];
  const body = report.rows.map(r => `<tr${r.consulted ? ' class="is-year"' : ''}${r.broken ? ' data-broken' : ''}><th scope="row">${r.year}${r.broken ? ' †' : ''}</th><td>${fx(r.debtYears, 2)}</td>${hot('interestPer100', r.interestPer100, 1)}${hot('debtGDP', r.debtGDP, 1)}${hot('deficitGDP', r.deficitGDP, 1)}<td>${fx(r.pensionMonthly)}</td>${showPaid ? `<td>${fx(r.paidPensionMonthly)}</td>` : ''}${pay ? `<td>${fx(r.payableMonthly)}</td>` : ''}${incomeRate(r)}${hot('gapGDP', r.gapGDP, 2)}<td>${fx(r.interestGDP, 2)}</td><td>${r.fundGDP === null ? '—' : fx(r.fundGDP, 1)}</td><td>${fx(r.pensionSpendingGDP, 1)}</td></tr>`).join('');
  const paidNote = (showPaid ? ' «Pagada» recoge el recorte efectivo de «Calendario».' : '')
    + (pay ? ' «Pagable» añade la hipótesis de rescate o impago y queda fuera de las cuentas.' : '');
  const incomeNote = 'El rojo de «Pensión / salario» indica que la pensión está por debajo de tu mínimo.';
  return section('Cifras por años', table(head, [body], 'Cifras por años')
    + note(`Euros de 2026. La pensión es la media de jubilación, pública y del fondo, repartida en 12 pagas. Una brecha negativa indica superávit. «Prometida» es la pensión anterior a los recortes.${paidNote} «Pensión / salario» compara la pensión media abonada con el salario efectivo por persona del mismo año. ${incomeNote} Tu mínimo es el ${limitNumber(report.limitValues.minReplacementRate)} % y el del veredicto es el ${num(report.why.floor, 12)} %. El déficit es lo que el Estado gasta de más, intereses incluidos: sale de todo lo demás. ${HOT_LEGEND} En negrita, el año consultado.${report.verdict.breakYear ? ` Con †, desde ${report.verdict.breakYear}, cuando no aguanta.` : ''}`));
}

function assumptionsHtml(report) {
  const s = report.systemText;
  const card = s ? `<h3>${esc(s.name)}</h3>${note(`Tus reglas y la distribución de las cotizaciones en ${report.selectedYear}. Los porcentajes del año reflejan la composición de las generaciones que trabajan.`)}<dl class="ix-system">
    <div><dt>Qué es</dt><dd>${esc(s.what)}</dd></div><div><dt>La pensión</dt><dd>${esc(s.pension)}</dd></div>
    <div><dt>Quién entra y cuándo</dt><dd>${esc(s.entry)}</dd></div><div><dt>La cotización</dt><dd>${esc(s.contribution)}</dd></div>
    ${s.fund ? `<div><dt>El fondo</dt><dd>${esc(s.fund)}</dd></div>` : ''}<div><dt>Las pensiones de hoy</dt><dd>${esc(s.today)}</dd></div></dl>` : '';
  const verdict = '<h3>Cómo se juzga si aguanta</h3>' + table(['Supuesto', 'Valor', 'Tipo'],
    [report.verdictAssumptions.map(a => `<tr><th scope="row">${esc(a.name)}</th><td class="ix-text">${esc(a.value)}</td><td class="ix-text">${esc(a.kinds.join('; '))}</td></tr>`).join('')], 'Supuestos del veredicto');
  const common = `<h3>Supuestos de este escenario</h3><ul class="ix-list">${report.assumptions.map(a => `<li><strong>${esc(a.title)}.</strong> ${esc(a.text)}</li>`).join('')}</ul>`;
  return section('Supuestos', common + card + verdict);
}

function readingHtml() {
  return section('Cómo leer este informe', `<ul class="ix-list">
    <li>2026 es el punto de partida: datos publicados y algunas cifras reconstruidas a partir de ellos. Desde 2027 todo es simulación, con los supuestos de arriba.</li>
    <li>Los importes van en euros de 2026: con el poder de compra de hoy.</li>
    <li>La brecha de pensiones compara el gasto con las cotizaciones, las mutuas y los impuestos asignados. El déficit del Estado recoge el conjunto de ingresos y gastos públicos.</li>
    <li>«Gasto público en pensiones» suma todas las pensiones públicas. La «pensión media» es solo la de jubilación, con su parte pública y la del fondo.</li>
    <li>«No aguanta», el rescate y la quita son reglas del simulador para leer el riesgo. No son previsiones de lo que pasará.</li>
  </ul>`);
}

function sourcesHtml(stamp) {
  const methodology = `${appFolder()}/metodologia.html#fuentes`;
  return section('Fuentes principales', `<ul class="ix-list">
    <li>Población: Eurostat, EUROPOP2025. Empleo: INE, EPA.</li>
    <li>Pensiones: Seguridad Social, pensiones en vigor por edad; Ageing Report 2024 de la Comisión Europea.</li>
    <li>Cuentas públicas: IGAE, Tesoro Público y Banco de España. Impuestos: AEAT.</li>
    <li>Corto plazo y contraste: AIReF. Riesgo fiscal: Comisión Europea, Debt Sustainability Monitor 2022.</li>
  </ul>${note(`La lista completa, con la fecha y la huella de cada dato, está en Metodología, «Fuentes de datos»: ${esc(methodology)}`)}`);
}

function citeHtml(report, stamp) {
  const cite = stamp.cite.replace(` ${stamp.link}.`, '').replace('Escenario propio (en el enlace)', 'Escenario propio');
  const reopen = !report.link ? `Sus ajustes son los de ${esc(report.systemName)} al empezar: en la consola, pulsa «Reglas de hoy» y elige ese sistema.${report.limits.length ? ' Tus límites no van en el enlace: ponlos de nuevo en «Límites y mezcla».' : ''}`
    : report.link === 'long' ? 'El enlace sería demasiado largo: guarda el escenario en JSON desde la consola para volver a abrirlo.'
      : `Para volver a abrirlo: <a href="${esc(report.link)}">enlace del escenario</a>, en la versión digital de este informe. El enlace lleva los ajustes, pero no tus límites ni el año consultado. También puedes guardarlo en JSON desde la consola.`;
  return section('Reproducir y citar', `<p>${reopen}</p><p>Con otra versión del simulador, o con otros datos, las cifras pueden cambiar. Esta usa ${esc(stampLine(stamp))}.</p>
    <p><strong>Cita:</strong> ${esc(cite)}</p><p>${esc(stamp.licence)}</p>
    <p><strong>${esc(stamp.caveat)}</strong> La calibración es agregada y experimental: el informe no es un derecho legal ni una recomendación.</p>`);
}

function render(state, result) {
  sectionId = 0;
  const saved = findMatchingSavedScenario(state.config, state);
  const stamp = exportStamp(state.config, { budgetPlan: state.budgetPlan, squeezePlan: state.squeezePlan });
  const link = stamp.link ?? 'long';
  const report = buildScenarioReport(state, result, { name: saved?.name ?? null, link });
  $('[data-ix-doc]').innerHTML = headHtml(report, stamp) + changesHtml(report) + whyHtml(report)
    + section('Cuándo hace falta ayuda', report.milestones.length
      ? table(['Año', 'Qué pasa'], [report.milestones.map(m => `<tr><th scope="row">${m.year}</th><td class="ix-text">${esc(m.label)}</td></tr>`).join('')], 'Cuándo hace falta ayuda')
      : '<p>Ningún aviso hasta 2070.</p>')
    + moneyHtml(report) + yearsHtml(report)
    + section('Evolución de 2026 a 2070', `${breakNote(report)}<div class="ix-charts">${report.charts.map(c => chart(c, report, result)).join('')}</div>`)
    + assumptionsHtml(report) + readingHtml() + sourcesHtml(stamp) + citeHtml(report, stamp);
  document.title = `Pensiones Lab · Informe · ${report.name ?? report.systemName}`;
  // The page footer of the printed copy, with the version (CSS cannot read it).
  $('[data-ix-page]').textContent = `@page{@bottom-left{content:"Pensiones Lab ${APP_VERSION} (beta) · Informe del escenario · Simulación con supuestos, no una previsión oficial";font:7.5pt system-ui,sans-serif;color:#555}}`;
}

let token = 0;
async function run() {
  const mine = ++token;
  const state = getState();
  const doc = $('[data-ix-doc]');
  $('[data-ix-print]').disabled = true;
  doc.dataset.busy = 'true';
  say('Calculando…');
  let result;
  try {
    result = await simulateAsync(state.config);
  } catch (error) {
    if (mine !== token) return;
    doc.innerHTML = `<p class="ix-error" role="alert">No se ha podido calcular este escenario: ${esc(configErrorText(error, 'algún ajuste tiene un valor con el que el motor no sabe hacer las cuentas.'))} Vuelve a la consola y deshaz el último cambio.</p>`;
    delete doc.dataset.busy;
    say('');
    return;
  }
  if (mine !== token) return;
  try {
    render(state, result);
    $('[data-ix-print]').disabled = false;
    say('Informe listo.');
  } catch (error) {
    console.error('No se pudo componer el informe', error);
    doc.innerHTML = '<p class="ix-error" role="alert">El escenario se ha calculado, pero el informe no se ha podido componer. Es un fallo de esta página: avísanos con «Fallos y mejoras».</p>';
    say('');
  }
  delete doc.dataset.busy;
}

$('[data-ix-print]').addEventListener('click', () => window.print());
run();
// A change in the console (another tab) is drawn again here.
subscribe(() => run());
