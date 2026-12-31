import { evidence } from '../domain/automation-export.js';
import { saveFile } from '../shared/save-file.js';
import { ranges, trialDefaults, checkTrial } from '../domain/automation-work.js';
import { automationMaxima } from '../automation-schedule.js';
import { scenarioSystemName } from '../shared/scenario-labels.js';
import { trialResults, thresholdTable } from '../views/automation-results.js';
import { bindHouseholdChart } from '../views/household-chart.js';
import '../automation-dialog.css';

function fields(s, config) {
  function field(key, label) {
    const [min, max, step = 'any'] = ranges[key];
    return `<label>${label}<input type="number" name="${key}" min="${min}" max="${max}" step="${step}"
      value="${Number(s[key].toFixed(8))}" required></label>`;
  }
  const maxima = automationMaxima(config);
  const percent = v => (100 * v).toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' %';
  return `<fieldset><legend>1 · Horas que pasan a máquinas</legend>
    <label>Calendario<select name="schedule">
    <option value="active">El de la consola</option><option value="custom">Rampa propia</option><option value="stages">Oficina, IA autónoma y robots</option></select></label>
    <p data-active>El calendario de IA y robots se aplica al sector privado (máximo ${percent(maxima.combined)}) y el administrativo al público (${percent(maxima.admin)}). Para probar otros ritmos elige «Rampa propia».</p>
    <p data-hours hidden></p>
    <div data-start hidden>${field('start', 'Primer año del experimento')}</div>
    <div data-stages hidden>
      <p>Ejemplo editable. Las horas de oficina y manuales suman el 100 % del sector privado. El sector público se mantiene. Las cuotas de horas no miden personas.</p>
      ${field('officeShare','Peso inicial de oficina (%)')}
      ${field('officeLoss','Horas de oficina sustituidas (%)')}
      ${field('officeYear','Año objetivo de oficina')}
      ${field('autonomy','IA autónoma desde (2071 si no llega)')}
      ${field('robotStart','Primera sustitución manual')}
      ${field('robotEnd','Año objetivo de robots')}
      ${field('robotLoss','Horas manuales sustituidas (%)')}
    </div>
    <div data-custom hidden>
      ${field('pace', 'Puntos adicionales cada año')}
      ${field('privateCap', 'Techo privado (%)')}
      ${field('publicCap', 'Techo público (%)')}
      <p>La rampa sustituye al calendario solo en esta prueba. Cada sector se detiene al llegar a su techo.</p>
    </div>
    <label>Cambio<select name="timing">
      <option value="announced">Anunciado</option><option value="surprise">Sobrevenido</option></select></label>
    <p>Si es sobrevenido, el MEI desconoce los cambios hasta el primer objetivo de automatización. Si los precios ya cambiaron antes, se tienen en cuenta. Se conservan las subidas aprobadas.</p>
    ${field('machine', 'Producción por tarea (%)')}
    ${field('pass', 'Ganancia que pasa al salario (%)')}
    <p>100 % por tarea significa que la máquina produce lo mismo que el trabajo sustituido.</p></fieldset>
    <fieldset><legend>2 · Encontrar otro trabajo</legend>
      ${field('redeploy', 'Recolocación inicial (%)')}
      ${field('wait', 'Espera en años')}
      ${field('duration', 'Duración del nuevo empleo en años')}
      <div data-regular>
        ${field('wage', 'Salario recuperado (%)')}
        ${field('output', 'Productividad recuperada (%)')}
        <p>Una recolocación por desplazamiento. Al terminar el contrato vuelve a contar entre quienes están sin empleo.</p>
      </div>
      <div data-bridge hidden>
        ${field('secondWait','Ejemplo de segundo puesto manual · años de espera (0 desactiva)')}
        <p>Solo si aún quedan vacantes. Se comparan pérdidas temprana, intermedia y tardía según el despliegue real de robots. Los ejemplos no añaden empleo al agregado.</p>
        ${field('assistedWage', 'Salario con ayuda de IA (%)')}
        ${field('assistedOutput', 'Producción con ayuda de IA (%)')}
        ${field('manualAccess', 'Acceso de los recolocados a tareas manuales (%)')}
        ${field('manualWage', 'Salario manual (%)')}
        ${field('manualOutput', 'Producción manual (%)')}
        <p>La recolocación se aplica solo a las horas de oficina. Al llegar la autonomía de la IA se acaba el puesto asistido. Quedan tareas manuales según el acceso y la parte todavía sin robotizar. La duración limita el conjunto de ambas etapas. Sin trabajo, salario cero y ayuda aparte.</p>
      </div>
      <label>Cobertura por desempleo<select name="coverage">
        <option value="flat">Ayuda uniforme del escenario</option>
        <option value="periods">Por periodos</option>
        <option value="spain">España · prestaciones y subsidios</option>
      </select></label>
      <div data-flat>${field('support', 'Ayuda mientras está sin empleo (%)')}</div>
      <div data-spain hidden>
        <p>Referencias del SEPE de 2025, flujos del INE de los cuatro trimestres de 2025 y reglas de 2026. Los supuestos siguientes se pueden variar. Los cambios de empleo son anuales y las prestaciones se calculan mes a mes.</p>
        ${field('esAccess','Con cotización previa a 2027 (%)')}
        ${field('esMonths','Meses disponibles al cierre de 2026 (12–72)')}
        ${field('esPay','Base frente a la calibrada del SEPE (100 % de partida)')}
        ${field('esHours','Jornada de referencia para la prestación (%)')}
        ${field('esFamily','Con cargas familiares (%)')}
        ${field('esChildren','Hijos a cargo en ese perfil (1 o 2 y más)')}
        ${field('esMeans','Cumple las condiciones económicas del subsidio (%)')}
        ${field('esLongShare','Perfiles con carrera larga entre quienes cumplen renta (%)')}
        ${field('esSenior','Acceso relativo a esa vía (100 % de partida)')}
        ${field('esCareer','Años cotizados previos del perfil largo')}
        ${field('esInsuredYears','De ellos, años cotizados por desempleo')}
        ${field('esRecent','Meses cotizados en los últimos 15 años')}
        ${field('esRegistration','Mantienen la inscripción sin cobrar (%)')}
        ${field('esRenew','Mantienen renta admisible tras el primer año de mayores de 52 (%)')}
        <p>La inscripción es independiente de cobrar y de buscar activamente. La carrera previa se limita por edad y respeta los meses ya cotizados del perfil. El acceso relativo multiplica la proporción de carrera larga hasta el 100 %. Son supuestos, incluida la proporción inicial inspirada en los perceptores de 2025.</p>
        ${field('esActivity','Paso a inactividad (100 % del patrón INE)')}
        ${field('esReturn','Vuelta a buscar desde la inactividad (100 % del patrón INE)')}
        ${field('esPart','Recolocados con jornada parcial no deseada (%)')}
        ${field('esPartHours','Jornada parcial frente a la habitual (%)')}
        ${field('esCae','Nuevo contrato compatible con el complemento de apoyo al empleo (0 no · 1 sí)')}
        <p>El complemento exige derecho pendiente y contrato admisible. Actívalo solo si se cumplen las condiciones de contratación. Con salario cero, la vacante queda sin cubrir. La jornada parcial reduce horas, producción humana y nómina.</p>
        <p>La base agregada sigue el salario anterior y los topes. Los ejemplos de hogar usan su propio decil. El gasto ordinario por desempleo ya está en el presupuesto.</p>
      </div>
      <div data-periods hidden>
        <p>Supuestos de ensayo por años completos. No calculan derechos individuales.</p>
        ${field('insuredShare', 'Con acceso a prestación contributiva (%)')}
        ${field('benefitRate', 'Prestación (% del salario de referencia)')}
        ${field('benefitYears', 'Años de prestación')}
        ${field('subsidyShare', 'Con acceso a subsidio al quedar sin prestación (%)')}
        ${field('subsidyMonthly', 'Subsidio mensual (€ de 2026)')}
        ${field('subsidyYears', 'Años de subsidio')}
        <p>Sin prestación, el subsidio puede empezar directamente. Al agotarlo o si no se accede, la ayuda es cero. Un año de trabajo interrumpe el paro. Si se pierde ese puesto se modela un nuevo periodo con los mismos supuestos.</p>
      </div>
    </fieldset>
    <fieldset><legend>3 · Costes y excedente</legend>
      <label>Maquinaria<select name="equipment"><option value="annual">Coste anual equivalente</option>
        <option value="stock">Equipos por instalación</option></select></label>
      ${field('operation', 'Operación sobre producción (%)')}
      <div data-stock hidden>
        ${field('purchase', 'Compra (% del valor de un año a plena capacidad)')}
        <label>Reposición<select name="renewal"><option value="reactive">Al causar baja</option>
          <option value="planned">Anticipar el vencimiento</option></select></label>
        <label>Pedidos privados<select name="financing"><option value="budget">Solo presupuesto</option>
          <option value="cash">Exigir caja al pedir</option></select></label>
        <div data-financing hidden>
          ${field('openingCash','Caja inicial privada (M€ de 2026)')}
          ${field('externalCap','Capital externo máximo por año (M€ de 2026)')}
          <p>Se usa el saldo anterior y se aporta capital solo si hace falta. Se retiene la caja después de pagos, recargo neto y reparto. El dinero de las ventas del año llega después del pedido. Esta prueba puede necesitar varias vueltas.</p>
        </div>
        ${field('lead', 'Entrega (años)')}
        ${field('life', 'Vida útil (años)')}
        ${field('maintenance', 'Mantenimiento sobre capacidad (%)')}
        ${field('businessBudget', 'Presupuesto privado (%)')}
        ${field('stateBudget', 'Presupuesto público (%)')}
        ${field('financeUntil', 'Último año con financiación')}
        ${field('lossYear', 'Año de obsolescencia anticipada')}
        ${field('obsolete', 'Equipos previos que se pierden (%)')}
        <p>Para comparar las dos políticas de reposición, calcula una, cambia solo «Reposición» y vuelve a calcular. Verás ambos recorridos en «Equipos y destino del excedente».</p>
        <p>Presupuestos anuales sobre producción sectorial de referencia antes de la caída de demanda. Se paga al pedir. La compra privada requiere recursos propios o financiación externa. La pública se carga al Estado. La pérdida afecta a equipos que ya estaban en servicio.</p>
      </div>
      <div data-annual>
      ${field('investment', 'Inversión anual equivalente (%)')}
      <label>Base de costes<select name="costMode">
        <option value="realized">Producción realizada</option>
        <option value="committed">Inversión comprometida</option>
        <option value="legacy">Bases de la 4.4.2</option></select></label>
      <p>En ambos sectores puedes ligar los costes a la producción o mantener la inversión sobre la capacidad prevista. La 4.4.2 aplicaba ambos costes públicos sobre la capacidad y los privados sobre la producción.</p>
      </div>
      ${field('distribution','Reparto de caja con beneficio (%)')}
      ${field('ownership','Participación del fondo en las empresas (%)')}
      <p>Desglose hipotético del rendimiento ya contabilizado. Sin activos al inicio del año la exposición es cero.</p>
      <label>Rendimiento del fondo<select name="capitalBoost">
        <option value="none">Sin extra de IA</option>
        <option value="legacy">Hipótesis de la 4.4.2</option></select></label>
      <p>El rendimiento ordinario sigue activo. La opción anterior supone un extra por empleo perdido, incluido el público. Se contrasta con un fondo sin ese extra.</p></fieldset>
    <fieldset><legend>4 · Impuestos adicionales</legend>
      ${field('tax', 'Tipo que se compara (%)')}
      <p>Se compara un mismo tipo sobre la producción de las máquinas privadas y sobre el excedente neto positivo, además del caso sin recargo. Un impuesto bruto puede superar el excedente.</p></fieldset>
    <fieldset><legend>5 · Precios y demanda</legend>
      <label>Origen<select name="prices"><option value="active">Precios de la consola</option>
       <option value="cost">Cambio de costes</option><option value="demand">Crisis de demanda</option></select></label>
      <div data-prices hidden>${field('inflation', 'Variación anual de precios (%)')}</div>
      <div data-demand hidden>${field('demand', 'Caída de volumen (%)')}</div>
      <p>Los precios pueden bajar. Solo la crisis añade una pérdida de volumen que se mantiene sin acumularse. Se respeta la regla de pensiones elegida.</p></fieldset>
    <fieldset><legend>6 · Emisión y refinanciación</legend>
      ${config.riskModel === 'european-linear' ? field('riskSlope', 'Pendiente europea (%)') +
        '<p>100 % conserva tu pendiente. Entre el 25 % y el 200 % se ensaya otro ritmo de aumento desde el inicio. La prima de referencia se mantiene.</p>'
        : '<input type="hidden" name="riskSlope" value="100" disabled><p>Se conserva la fórmula de prima de la consola. La sensibilidad solo se aplica a la regla europea.</p>'}
      <label>Suelo nominal de las emisiones<select name="floorEnabled">
        <option value="yes">Aplicar</option><option value="no">Desactivar</option></select></label>
      <div data-floor>${field('floor', 'Mínimo nominal anual (%)')}</div>
      <p>Se aplica al rendimiento nominal esperado de cada plazo, incluida la variación esperada del principal indexado.</p>
      ${field('conversion', 'Convertir deuda anterior (%)')}
      <label>Parte convertida<select name="legacy">
        <option value="indexed-zero">Índice · cupón cero</option>
        <option value="nominal-zero">Nominal · cupón cero</option>
        <option value="indexed-original">Índice · tipo original</option></select></label>
      <p>La conversión conserva los vencimientos. Con una fracción positiva se comparan las cuatro combinaciones de principal y cupón. Hipótesis de la Mesa 029.</p>
      <label>Emisión para los umbrales<select name="issuance">
        <option value="nominal">Nominal</option><option value="indexed">Indexada</option></select></label>
      ${field('indexing', 'Variación de precios que se aplica (%)')}
      <p>Se compara la emisión nominal con otra que actualiza el principal al alza y a la baja. Con 100 % sigue todos los precios y con 0 % coincide con la nominal.</p></fieldset>
    <fieldset><legend>7 · Hogares de ejemplo</legend>
      ${field('claimAge','Edad de cobro del ejemplo')}
      <label>Pensión del hogar<select name="pensionBasis">
        <option value="cohort">Media generacional</option><option value="career">Por carrera si se admite</option>
        <option value="screen">Por carrera con mínimos de cotización</option></select></label>
      ${field('priorMonths','Meses cotizados antes de 2027 (−1 usa el perfil)')}
      <div data-career hidden>${field('pensionTarget','Objetivo con complemento supuesto (€/mes, 0 desactiva)')}</div>
      <p>La carrera estima cada pilar. El filtro exige 180 meses y 24 en los últimos 180 para el reparto. El complemento es una hipótesis del hogar si pasa el filtro y cobra reparto. No cambia la caja pública.</p>
      ${field('householdTax','Descuento efectivo por impuestos y cuotas (%)')}
      <label>Gastos esenciales<select name="expenseMode"><option value="total">Total mensual</option><option value="basket">Por partidas</option></select></label>
      <div data-total>${field('essentials','Gastos al mes en 2027 (€)')}
      ${field('essentialsChange','Cambio anual real de los gastos (%)')}</div>
      <div data-basket hidden><p>Importes mensuales de 2027 y cambios anuales por encima o por debajo de los precios generales. Sustituyen al total.</p>
      ${[['housing','Vivienda'],['food','Alimentación'],['energy','Energía'],['travel','Transporte'],['other','Otros']].map(([key,title])=>
        field(key+'Cost',title+' (€/mes)')+field(key+'Change',title+' · cambio real (%/año)')).join('')}</div>
      ${field('buffer','Ahorro al incorporarse al recorrido (€)')}
      ${field('saveShare','Parte del excedente mensual que se ahorra (%)')}
      <label>Destino del ahorro<select name="savingsMode">
        <option value="real">Poder adquisitivo constante</option><option value="cash">Efectivo sin remunerar</option>
        <option value="deposit">Depósito remunerado</option><option value="invested">Inversión con posible pérdida</option>
      </select></label>
      <div data-rate hidden>${field('depositRate','Rendimiento nominal neto anual (%)')}</div>
      <div data-invested hidden>${field('savingsLossYear','Año de pérdida sobre el saldo inicial')}
      ${field('savingsLoss','Pérdida extraordinaria (%)')}</div>
      ${field('reserveMonths','Aviso si al retirar quedan menos de estos meses de gasto')}
      <p>Euros de 2026. El efectivo, el depósito y la inversión siguen los precios del ensayo. La pérdida se aplica una sola vez. Este ahorro se mantiene separado del fondo de pensiones.</p>
    </fieldset>`;
}

export function mountAutomation(button, snapshot) {
  button.addEventListener('click', () => openAutomation(snapshot()));
}

export function openAutomation(snapshot, trial = null) {
  const { config, selectedYear } = structuredClone(snapshot);
  const defaults = trialDefaults(config);
  const dialog = document.createElement('dialog');
  dialog.className = 'at-lab';
  dialog.setAttribute('aria-labelledby', 'at-title');
  dialog.innerHTML = `<header><div><h2 id="at-title">Automatización, precios y financiación del Estado</h2>
    <span data-name></span> · Ensayo experimental pendiente de validación. Copia temporal de tus ajustes. Al cerrar se descarta la prueba.</div>
    <button type="button" data-close>Cerrar</button></header>
    <div class="at-layout"><form><div class="at-fields">${fields(defaults, config)}</div>
    <div class="at-buttons"><button type="submit">Calcular y comparar</button>
    <button type="button" data-cancel hidden>Cancelar</button></div></form>
    <section aria-label="Resultados">
      <div class="at-status"><label>Consultar año <select data-year>${Array.from({ length: 44 }, (_, i) =>
        `<option>${i + 2027}</option>`).join('')}</select></label><span role="status"></span></div>
      <div class="at-output" tabindex="0">
        <h3>¿Cuánto tendría que recuperar el Estado?</h3>
        <p>El cálculo compara tu sistema sin automatización y con el calendario de la prueba, bajo los mismos precios y demanda. Se mantienen los supuestos de la consola salvo las palancas indicadas aquí.</p>
        <p>La prueba usa producción por tarea y sustituye los paquetes de automatización de la consola por recargos independientes. La productividad del nuevo empleo empieza en el 100 % y se puede modificar por separado.</p>
        <p>Con el calendario activo los nuevos contratos de deuda y el cambio de precios arrancan en 2027. Con una rampa propia se usa su primer año. La comparación cubre hasta 2070.</p>
        <p>Para probar una sustitución gradual, elige «Rampa propia», 2 puntos anuales y techo privado del 45 %. Ese porcentaje se aplica al empleo privado. El empleo público tiene su propio techo.</p>
      </div></section></div>`;
  const find = selector => dialog.querySelector(selector);
  const form = find('form'), controls = form.elements, status = find('[role=status]');
  const output = find('.at-output'), year = find('[data-year]'), cancel = find('[data-cancel]');
  find('[data-name]').textContent = scenarioSystemName(config) + (trial ? ' · Vista rápida, independiente del escenario abierto' : '');
  if (trial) for (const [k,v] of Object.entries(trial)) controls[k].value = String(v);
  year.value = String(selectedYear > 2026 && selectedYear <= 2070 ? selectedYear : 2070);
  let worker, result, previousFleet, chartState={};
  function rememberFleet(next) {
    const { renewal, ...rest } = next.settings;
    const key = JSON.stringify(rest);
    if (next.settings.equipment === 'stock' && key === previousFleet?.key && renewal !== previousFleet.renewal)
      next.previousFleet = { renewal: previousFleet.renewal, totals: previousFleet.totals };
    previousFleet = { key, renewal, totals: next.fleetTotals };
  }
  function loading(busy) {
    cancel.hidden = !busy;
    find('[type=submit]').disabled = busy;
    find('.at-fields').inert = busy;
    year.disabled = busy || !result || !worker;
    output.inert = busy;
  }
  function stop() {
    worker?.terminate();
    worker = null;
    if (result && result.rates.year !== Number(year.value)) {
      year.value = String(result.rates.year);
      render();
    }
    const search = find('[data-search]');
    if (search) { search.disabled = true; search.textContent = 'Vuelve a calcular para buscar'; }
    const stress = find('[data-stress]');
    if (stress) stress.disabled = true;
    loading(false);
  }
  function failed(message) {
    stop();
    status.textContent = message;
    status.classList.add('at-error');
  }
  function render() {
    if (!result) return;
    const selected = Number(year.value);
    output.innerHTML = trialResults(result, selected - 2026);
    bindHouseholdChart(output,result.households,chartState);
    const p = result.physical[selected - 2026], s = result.settings;
    const pct = v => v.toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' %';
    const hours = find('[data-hours]');
    hours.hidden = false;
    hours.textContent = selected + ' · Se automatiza el ' + pct(p.allHours) + ' de todas las horas.' +
      (s.schedule === 'custom' ? ' Con el peso de ese año, el techo privado equivale al ' +
        pct((1 - p.publicWeight) * s.privateCap) + ' del total y el público al ' + pct(p.publicWeight * s.publicCap) + '.' : '');
    if (!worker && find('[data-stress]')) find('[data-stress]').disabled = true;
    if (!worker) find('[data-search]').disabled = true;
    if (result.hits?.has(selected)) find('[data-thresholds]').innerHTML = thresholdTable(result.hits.get(selected));
  }
  function sync() {
    find('[data-hours]').hidden = true;
    controls.legacy.disabled = !(controls.conversion.valueAsNumber > 0);
    const active = controls.schedule.value === 'active';
    find('[data-active]').hidden = !active;
    const stock = controls.equipment.value === 'stock';
    const stages = controls.schedule.value === 'stages';
    controls.renewal.disabled = controls.financing.disabled = !stock;
    controls.costMode.disabled = stock;
    for (const [selector, hide] of [
      ['[data-rate]', !['deposit','invested'].includes(controls.savingsMode.value)],
      ['[data-invested]', controls.savingsMode.value!=='invested'],
      ['[data-career]', controls.pensionBasis.value==='cohort'],
      ['[data-total]', controls.expenseMode.value!=='total'],['[data-basket]',controls.expenseMode.value!=='basket'],
      ['[data-flat]', controls.coverage.value !== 'flat'],
      ['[data-spain]', controls.coverage.value !== 'spain'],
      ['[data-periods]', controls.coverage.value !== 'periods'], ['[data-annual]', stock], ['[data-stock]', !stock],
      ['[data-financing]', !stock || controls.financing.value !== 'cash'],
      ['[data-start]', active], ['[data-stages]', !stages], ['[data-bridge]', !stages], ['[data-regular]', stages], ['[data-floor]', controls.floorEnabled.value === 'no'], ['[data-custom]', active || stages], ['[data-prices]', controls.prices.value === 'active'],
      ['[data-demand]', controls.prices.value !== 'demand']]) {
      const node = find(selector);
      node.hidden = hide;
      for (const field of node.querySelectorAll('input')) field.disabled = hide;
    }
    status.classList.remove('at-error');
    status.textContent = '';
    if (result) {
      result = null;
      output.textContent = 'Han cambiado las hipótesis. Vuelve a calcular para comparar.';
    }
    year.disabled = true;
  }
  form.addEventListener('input', sync);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const s = { ...defaults, savingsMode:controls.savingsMode.value,expenseMode:controls.expenseMode.value,
      pensionBasis:controls.pensionBasis.value,coverage: controls.coverage.value, renewal: controls.renewal.disabled ? defaults.renewal : controls.renewal.value,
      financing: controls.financing.disabled ? defaults.financing : controls.financing.value, equipment: controls.equipment.value, capitalBoost: controls.capitalBoost.value, timing: controls.timing.value,
      costMode: controls.costMode.disabled ? defaults.costMode : controls.costMode.value, legacy: controls.legacy.value, issuance: controls.issuance.value,
      floorEnabled: controls.floorEnabled.value === 'yes', schedule: controls.schedule.value, prices: controls.prices.value };
    for (const key of Object.keys(ranges)) {
      const input = controls.namedItem(key);
      if (!input.disabled && input.value !== input.defaultValue) s[key] = input.valueAsNumber;
    }
    try {
      checkTrial(s);
      result = null;
      find('[data-hours]').hidden = true;
      loading(true);
      status.classList.remove('at-error');
      status.textContent = 'Preparando el cálculo local…';
      output.textContent = 'Puedes cancelar en cualquier momento. La consola conserva tu escenario.';
      if (!worker) {
        worker = new Worker(new URL('./automation-worker.js', import.meta.url), { type: 'module' });
        worker.onerror = () => failed('No se pudo ejecutar el cálculo local. Vuelve a intentarlo.');
        worker.onmessage = ({ data }) => {
          if (data.error) return failed(data.error);
          if (data.progress) { status.textContent = data.progress; return; }
          if (data.stress) {
            result.stressPanel = data.stress;
            loading(false);
            render();
            const block = find('[data-stress-block]');
            block.open = true;
            block.scrollIntoView({ block: 'nearest' });
            status.textContent = 'Contraste terminado · 2070';
            return;
          }
          if (data.rates) {
            result.rates = data.rates;
            loading(false);
            status.textContent = 'Cálculo actualizado · ' + data.rates.year;
            render();
            return;
          }
          if (data.year != null) {
            result.hits.set(data.year, data.thresholds);
            loading(false);
            status.textContent = 'Búsqueda terminada para ' + data.year;
            find('[data-thresholds]').innerHTML = thresholdTable(data.thresholds);
            return;
          }
          chartState={};
          result = data.result;
          rememberFleet(result);
          result.hits = new Map();
          loading(false);
          status.textContent = 'Cálculo local terminado · 2026–2070';
          render();
          output.scrollTop = 0;
        };
      }
      worker.postMessage({ config, settings: s, selectedYear: Number(year.value) });
    } catch (error) { failed(error.message); }
  });
  output.addEventListener('click', async event => {
    if (event.target.closest('[data-evidence]') && result) {
      const snapshot = evidence(result, config);
      try {
        status.textContent = await saveFile({ name: snapshot.version + '.json', ext: '.json', mime: 'application/json',
          make: () => new Blob([JSON.stringify(snapshot)], { type: 'application/json' }) });
      } catch (e) { status.textContent = e.message; }
      return;
    }
    if (event.target.closest('[data-stress]') && result && worker) {
      loading(true);
      worker.postMessage({ config, settings: result.settings, stress: true });
      return;
    }
    if (!event.target.closest('[data-search]') || !result || !worker) return;
    loading(true);
    status.textContent = 'Buscando los rendimientos. Puedes cancelar la búsqueda.';
    worker.postMessage({ config, settings: result.settings, year: Number(year.value) });
  });
  year.addEventListener('change', () => {
    status.textContent = '';
    render();
    if (!worker || !result || result.rates.year === Number(year.value)) return;
    loading(true);
    status.textContent = 'Actualizando la captación con la nueva fecha…';
    worker.postMessage({ config, settings: result.settings, rateYear: Number(year.value) });
  });
  cancel.addEventListener('click', () => { stop(); status.textContent = 'Cálculo cancelado.'; if (!result) output.textContent = ''; });
  find('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => event.stopPropagation());
  dialog.addEventListener('close', () => { stop(); dialog.remove(); });
  sync();
  document.body.append(dialog);
  dialog.showModal();
}
