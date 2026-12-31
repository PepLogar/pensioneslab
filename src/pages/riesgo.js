// «Riesgo de mercado»: bands of uncertainty for the debt and the fund when the funds' real return varies at
// random (src/domain/market-risk.js, from pensiones_lab_2). Runs on demand: «Calcular» launches the paths in
// the pool of workers. Exports the two fans in one SVG and the bands in CSV.
import { comparisonContext } from '../shared/comparison-context.js';
import { getState, subscribe } from '../shared/scenario-store.js';
import { simulateAsync, simulateWithRuntime } from '../shared/sim-client.js';
import { scenarioSystemName, isRetro1985Active } from '../shared/scenario-labels.js';
import { marketRiskOutput } from '../views/market-risk-output.js';
import { saveFile } from '../shared/save-file.js';
import { MARKET_RISK_DEFAULTS, MEMORY_OPTIONS, marketExposure, marketRiskChoices, returnPaths, summarizeMarketRun, aggregateMarketRuns } from '../domain/market-risk.js';
import { resultCacheKey, readResult, saveResult, savedWhen } from '../shared/result-cache.js';
import { num as formatNum, smallNumber } from '../shared/number-format.js';
import { mountSiteHeader } from '../shared/site-header.js';

mountSiteHeader();

const $ = selector => document.querySelector(selector);
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const say = text => { $('[data-rx-status]').textContent = text; };
// The real minus sign (−) and the comma, as everywhere (src/shared/number-format.js).
const num = (v, d = 0) => {
  if (!Number.isFinite(v)) return '—';
  // Near zero keep three significant figures even if the table normally uses one decimal.
  if (v !== 0 && Math.abs(v) < 10 ** -d) return smallNumber(v);
  return formatNum(v, d, { fixed: true });
};
const field = name => $(`[data-rx="${name}"]`);

const OWN = 'tu_escenario';
let done = null, token = 0, active = null;

function choices() {
  const { config, budgetPlan, squeezePlan } = getState();
  return [{ key: OWN, disabled: isRetro1985Active(config), label: `Tu escenario (${scenarioSystemName(config)})`, config, budgetPlan, squeezePlan }, ...marketRiskChoices(config, comparisonContext(config).preferences).map(e => ({ key: e.key, label: e.label, config: e.config, budgetPlan, squeezePlan }))];
}
function fillSystems() {
  const was = field('system').value || 'progressive';
  const list = choices();
  const selection = list.find(c => c.key === was && !c.disabled) ?? list.find(c => !c.disabled);
  field('system').innerHTML = list.map(c => `<option value="${c.key}"${c.disabled ? ' disabled' : ''}>${esc(c.label)}</option>`).join('');
  field('system').value = selection.key;
  $('[data-rx-unavailable]').hidden = !list[0].disabled;
  // 1.98.2: the page computes the system chosen below, by default one with a fund (review of 28/11/2026).
  $('[data-rx-scenario]').textContent = `Tu escenario en la consola: ${scenarioSystemName(getState().config)}. Aquí se calcula el sistema que elijas.${comparisonContext(getState().config).notice}`;
}
field('sigma').value = MARKET_RISK_DEFAULTS.sigma * 100;
field('paths').value = MARKET_RISK_DEFAULTS.paths;
field('seed').value = MARKET_RISK_DEFAULTS.seed;
field('memory').value = String(MARKET_RISK_DEFAULTS.memory);
fillSystems();

// Validate the numbers shown before looking up a run, including empty inputs.
// The generator takes a 32-bit seed. Avoid silently wrapping a larger integer.
function request() {
  const choice = choices().find(c => c.key === field('system').value);
  if (!choice || choice.disabled) return { error: 'Elige una alternativa compatible con el riesgo de mercado.', field: 'system' };
  const numeric = name => String(field(name).value).trim() ? Number(field(name).value) : NaN;
  const sigma = numeric('sigma'), paths = numeric('paths'), seed = numeric('seed');
  if (!(sigma >= 0 && sigma <= 30)) return { error: 'Escribe una volatilidad entre 0 y 30 %.', field: 'sigma' };
  if (!Number.isInteger(paths) || paths < 20 || paths > 1000) return { error: 'Elige entre 20 y 1000 trayectorias, en números enteros.', field: 'paths' };
  if (!Number.isInteger(seed) || seed < 1 || seed > 4294967295) return { error: 'Usa una semilla entera entre 1 y 4.294.967.295.', field: 'seed' };
  const tails = field('tails').value, memory = numeric('memory');
  if (!['normal', 'fat'].includes(tails)) return { error: 'Elige el tipo de colas.', field: 'tails' };
  if (!MEMORY_OPTIONS.includes(memory)) return { error: 'Elige un valor de memoria.', field: 'memory' };
  const p = { ...MARKET_RISK_DEFAULTS, sigma: sigma / 100, paths, seed, tails, memory };
  // Summary 5 retains the interpolated values, including very small positive funds.
  return { choice, p, cacheKey: resultCacheKey('riesgo', choice.config, { summary: 6, system: choice.key, params: p }) };
}

function clearResult() {
  done = null;
  $('[data-rx-summary]').innerHTML = $('[data-rx-fund]').innerHTML = $('[data-rx-debt]').innerHTML = '';
  $('[data-rx-svg]').disabled = $('[data-rx-csv]').disabled = true;
  $('[data-rx-rerun]').hidden = true;
}

// force: compute again even when a summary of a previous visit is kept (src/shared/result-cache.js).
async function run(force = false) {
  const mine = ++token;
  const next = request();
  clearResult();
  if (next.error) {
    active = null;
    $('[data-rx-run]').disabled = false;
    say(next.error);
    field(next.field).focus?.();
    return;
  }
  active = next;
  const { choice, p, cacheKey } = next;
  $('[data-rx-run]').disabled = true;
  say('Preparando el cálculo…');
  try {
    const kept = force ? null : await readResult(cacheKey);
    if (mine !== token) return;
    if (kept?.value?.agg?.base && Object.hasOwn(kept.value.agg, 'sample') && kept.value.agg.firstPensionPaid2070 && Number.isInteger(kept.value.agg.crisisCount) &&
        Number.isInteger(kept.value.agg.limitedPaths) && Number.isInteger(kept.value.agg.limitedYears)) {
      done = marketRiskOutput(active.choice, p, kept.value.agg);
      say(`Resultado ${savedWhen(kept.savedAt)}, con este escenario y estos ajustes: no se ha vuelto a calcular.`);
      render();
      $('[data-rx-rerun]').hidden = false;
      return;
    }
    let count = 0;
    say(`Calculando 0 de ${p.paths + 1}…`);
    const step = () => { if (mine === token && ++count % 5 === 0) say(`Calculando ${count} de ${p.paths + 1}…`); };
    // A system without a fund does not feel the market (1.99.1): every path is the deterministic run, at once.
    const plain = await simulateAsync(choice.config);
    if (mine !== token) return;
    const base = summarizeMarketRun(plain);
    const exposure = marketExposure(plain, choice.config);
    const { exposed } = exposure;
    const paths = exposed ? returnPaths(p) : null;
    const runs = exposed ? await Promise.all(paths.map(path => simulateWithRuntime(choice.config, { returnShocks: path }).then(r => (step(), summarizeMarketRun(r)))))
      : Array(p.paths).fill(base);
    if (mine !== token) return;
    done = marketRiskOutput(active.choice, p, { ...aggregateMarketRuns(runs, base, { paths, sigma: p.sigma }), exposure });
    saveResult(cacheKey, { agg: done.agg, base });
    say('');
    render();
  } catch (error) {
    if (mine === token) say(`No se ha podido calcular: ${error?.message ?? error}`);
  } finally { if (mine === token) $('[data-rx-run]').disabled = false; }
}

function render() {
  if (!done) return;
  const { agg, breakdown, choice } = done;
  const { base } = agg;
  const pct = q => (o, d = 0) => num(o?.[q], d);
  const row = (label, o, unit, d = 0) => `<tr><th scope="row">${esc(label)}</th>${[5, 25, 50, 75, 95].map(q => `<td class="num">${pct(q)(o, d)}</td>`).join('')}<td class="sx-muted">${esc(unit)}</td></tr>`;
  $('[data-rx-summary]').innerHTML = `<p><strong>${esc(choice.label)} · ${esc(breakdown[0])}</strong>
      ${breakdown.slice(1).map(line => '<br>' + esc(line)).join('')}</p>
    <p>${agg.medianCrisisYear == null ? '' : `El año mediano de ruptura es ${formatNum(agg.medianCrisisYear, 1)}, entre ${agg.firstCrisisYear} y ${agg.lastCrisisYear}. `}En la trayectoria de referencia, el sistema ${base.firstProblemYear ? `no aguanta en ${base.firstProblemYear}` : 'aguanta hasta 2070'}.</p>
    <table class="sx-table"><thead><tr><th scope="col">En 2070</th><th scope="col">p5</th><th scope="col">p25</th><th scope="col">mediana</th><th scope="col">p75</th><th scope="col">p95</th><th scope="col"></th></tr></thead><tbody>
    ${row('Fondo', agg.fund2070, '% del PIB', 1)}${row('Deuda', agg.debt2070, '% del PIB', 1)}
    ${row('Primera pensión cobrada', agg.firstPensionPaid2070, '€ de 2026 al mes', 2)}
    ${row('Primera pensión reconocida', agg.firstPension2070, '€ de 2026 al mes', 2)}</tbody></table>
    <p class="sx-muted">Primera pensión: la de quien se jubila en 2070. La consola da la pensión media de todos los jubilados, que es otra cifra. La primera pensión cobrada aplica el recorte vigente en 2070 solo a la parte pública. La reconocida recoge el derecho antes de ese recorte.</p>`;
  $('[data-rx-fund]').innerHTML = done.fund;
  $('[data-rx-debt]').innerHTML = done.debt;
  $('[data-rx-svg]').disabled = $('[data-rx-csv]').disabled = false;
}

const today = () => new Date().toISOString().slice(0, 10);
$('[data-rx-run]').addEventListener('click', () => run());
$('[data-rx-rerun]').addEventListener('click', () => run(true));
async function download(format, mime) {
  if (!done) return;
  const result = done;
  const report = text => { $('[data-rx-download]').textContent = result.choice.label + ' · ' + format.toUpperCase() + ' · ' + text; };
  try {
    const message = await saveFile({
      name: `pensiones-lab-riesgo-${result.choice.key}-${today()}.${format}`, mime, ext: '.' + format,
      make: () => new Blob([result[format]], { type: format === 'csv' ? 'text/csv;charset=utf-8' : mime })
    });
    report(message);
  } catch (error) {
    report(`No se ha podido exportar: ${error?.message ?? error}`);
  }
}
$('[data-rx-svg]').addEventListener('click', () => download('svg', 'image/svg+xml'));
$('[data-rx-csv]').addEventListener('click', () => download('csv', 'text/csv'));

// Invalidate even during the first read or calculation. An older response cannot re-enable exports.
function stale() {
  if (!active) return;
  const next = request();
  if (next.cacheKey === active.cacheKey) {
    // Cached numbers depend on the effective rules. The two export links
    // must also carry the current settings that are dormant under these rules.
    if (JSON.stringify(next.choice) !== JSON.stringify(active.choice)) {
      active = next;
      if (done) {
        done = marketRiskOutput(next.choice, next.p, done.agg);
        render();
      }
    }
    return;
  }
  ++token;
  active = null;
  clearResult();
  $('[data-rx-run]').disabled = false;
  say(next.error ?? 'Ajustes cambiados. Pulsa «Calcular».');
}
$('.gx-controls').addEventListener('input', stale);
$('.gx-controls').addEventListener('change', stale);
subscribe(() => { fillSystems(); stale(); });
say('Pulsa «Calcular».');
