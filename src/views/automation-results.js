import { transitionTables } from './automation-transition.js';
import { cashLabel, endLabel, details } from './automation-details.js';
import { LEGACY_LABELS, matchesTerms, selectedContract } from '../domain/automation-contracts.js';
import { FISCAL_CASH_RULE } from '../shared/cash-stress.js';

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' });
const fmt = v => Number.isFinite(v) ? number.format(Math.abs(v) < .005 ? 0 : v) : '—';
const pct = v => Number.isFinite(v) ? fmt(v) + ' %' : '—';
const bn = v => Number.isFinite(v) ? fmt(v / 1e9) : '—';
const jobs = v => fmt(v / 1e6);
const name = (p, k) => k === 0 ? 'Sin automatización' :
  ({ none: 'Sin recargo fiscal', gross: 'Sobre producción', net: 'Sobre excedente' })[p.base];
function table(title, cols, rows) {
  return `<div class="at-table" tabindex="0" role="region" aria-label="${title}"><table>
    <caption>${title}</caption><thead><tr>${cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([head, ...data]) => `<tr><th scope="row">${head}</th>${data.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
}

const detail = details({ table, fmt, pct, bn });

export function thresholdTable(hits) {
  if (!hits) return '<p>Hasta el año elegido no se han automatizado tareas. Prueba con un año posterior.</p>';
  const labels = { restore: 'Recuperar el primario de referencia', balance: 'Equilibrar el primario',
    full: 'Cubrir los intereses de partida', dynamic: 'Equilibrar el saldo con intereses recalculados',
    stress: 'Sin tensión sostenida hasta 2070' };
  const multiple = v => fmt(v / 100) + ' ×';
  return table('Producción por tarea sustituida · primer cruce observado',
    ['Objetivo', 'Inferior que falla', 'Bruta que cumple', 'Neta de costes', '¿Vuelve a fallar?'],
    Object.entries(labels).map(([key, label]) => {
      const hit = hits[key];
      return hit ? [label, hit.below == null ? '—' : multiple(hit.below), multiple(hit.machine) + (hit.pending ? ' · pendiente desde ' + hit.pending : ''),
        hit.net == null ? 'Sin producción' : hit.net.toLocaleString('es-ES', { maximumFractionDigits: 4 }) + ' ×', hit.reversal ? 'Sí' : 'Sin indicios'] :
        [label, '—', 'Sin cruce observado de 1 a 4 ×', '—', '—'];
    })) + '<p>Se comparten los sondeos de los cinco objetivos y se afina el primer cruce a 0,01 ×. Una franja estrecha puede escapar al sondeo. Un retroceso indica que el resultado deja de cumplirse con más producción.</p>';
}

function rateTable(rates, year, row, start) {
  if (rates?.year !== year) return '<p>Para consultar la captación de este año se necesita el cálculo actualizado.</p>';
  const show = item => {
    const tail = item.pending != null ? ' · pendiente desde ' + item.pending : '';
    if (item.rate == null) return item.reason === 'no-base' ? 'Sin excedente positivo' : 'Sin cruce observado hasta el 100 %';
    return (item.rate === 0 ? 'Ya se cumple al 0 %' : pct(item.rate)) + tail + (item.reversal ? ' · vuelve a fallar' : '');
  };
  return table('Captación sostenida desde ' + start + ' · deuda e intereses recalculados',
    ['Objetivo', 'Tipo inferior que falla', 'Primer tipo que cumple', 'Con el tipo elegido', 'Al 100 %'],
    [[`Saldo final ≥ 0 en ${year}`, pct(rates.close.below), show(rates.close), bn(row.state), bn(rates.stateAt100)],
      ['Sin tensión sostenida hasta 2070', pct(rates.stress.below), show(rates.stress), row.stress,
        cashLabel({ stress: rates.stressAt100, pending: rates.pendingAt100 })],
      ['Estabilizar deuda en años de ingresos', pct(rates.stable.below), show(rates.stable),
        row.end, endLabel({ stable: rates.stableAt100 })]]) +
    '<p>Se aplica cada tipo al excedente positivo de cada año. La primera fila mide el saldo anual. La segunda conserva la regla de tres años. «Pendiente» significa que queda una racha de uno o dos años sin confirmar al terminar 2070. La tercera exige que la deuda en años de ingresos no aumente en ninguno de los tres últimos cambios anuales, de 2067 a 2070. Se sondea de 10 en 10 puntos y se afina a 0,01 puntos. Puede haber cruces entre los sondeos.</p>';
}

function privateTable(finance) {
  const cases = finance.slice(1).filter(r => !r.conversion && !r.indexed);
  return table('Flujo privado adicional tras el recargo · común a los contratos de deuda',
    ['Base', 'Recargo', 'Queda en el sector privado', 'Falta financiar', 'Por el recargo', 'Primer año negativo'],
    cases.map(r => [r.name, bn(r.tax), bn(r.privateAfterTax), bn(r.privateGap),
      bn(r.extraPrivateGap), r.firstPrivateGap ?? 'Ninguno'])) +
    (cases.some(r => r.privateGap > 0) ? '<p><b>Hay un flujo privado negativo.</b> El ensayo mantiene la inversión y el cobro. La diferencia requeriría otra financiación. Se mide el cambio frente al control, sin deducir la solvencia de las empresas.</p>' : '');
}

export function trialResults(result, index) {
  const { settings, paths, physical, reference, initialRealRate, rates } = result;
  const b = reference[index], p = physical[index], year = p.year;
  const legacy = selectedContract(settings);
  const issue = settings.issuance === 'indexed' ? 'indexada al ' + pct(settings.indexing) : 'nominal';
  const terms = LEGACY_LABELS[legacy] + (settings.conversion ? ' sobre el ' + pct(settings.conversion) : '');
  const selected = paths.slice(1).filter(path => matchesTerms(path, settings));
  const baseline = selected.find(path => path.base === 'none').years[index];
  const net = selected.find(path => path.base === 'net');
  const chosen = { ...net.years[index], stress: cashLabel(net), end: endLabel(net) };
  const finance = paths.filter(path => !path.conversion || path.contract === legacy).map((path, k) => {
    const row = path.years[index];
    return { ...row, name: name(path, k), contract: (path.indexed ? 'Índice ' + pct(settings.indexing) : 'Nominal') +
        (path.conversion ? ' · convierte ' + pct(path.conversion) : ''), conversion: path.conversion,
      indexed: path.indexed, firstPrivateGap: path.firstPrivateGap, stress: cashLabel(path), end: endLabel(path) };
  });
  const conflicts = finance.filter(r => r.opposite);
  const converted = finance.filter(r => r.conversion);
  const contracts = paths.filter(path => path.base === 'net' && path.indexed === net.indexed);
  const shares = [['Recuperar el saldo primario de referencia', p.gap, p.restore],
    ['Cubrir el déficit primario', -p.basePrimary, p.balance],
    ['Cubrir el déficit con los intereses del caso sin recargo', -baseline.state, p.full]];
  const threshold = shares.map(([goal, gap, rate]) => [goal, bn(Math.max(0, gap)), pct(rate),
    bn(Math.max(0, gap - chosen.tax))]);
  const dimensions = [
    ['Pensión mensual · 12 pagas · €', 'pension', fmt], ['Fondo invertido', 'fund', bn],
    ['Ocupación privada · millones', 'privateJobs', jobs], ['Ocupación pública · millones', 'publicJobs', jobs],
    ['En espera de recolocación · millones', 'waiting', jobs], ['Recolocados con empleo · millones', 'reemployed', jobs],
    [settings.schedule === 'stages' ? 'Fin del plazo o sin puesto de continuidad · millones' : 'Tras acabar el empleo · millones', 'expired', jobs], ['Desplazados sin empleo · millones', 'displaced', jobs],
    ['Remuneración privada con cargas', 'privatePay', bn], ['Remuneración pública con cargas', 'publicPay', bn],
    ['Vacantes sin salario excluidas · millones','noPaidJob',jobs], ['Ayudas por desplazamiento y compatibilidad', 'aid', bn], ['Coste de las máquinas públicas', 'publicCost', bn],
    ['Recargo del MEI · puntos porcentuales', 'meiExtraPct', fmt],
    ['Cotización por recargo del MEI', 'meiExtra', bn],
    ['Impuesto sobre Sociedades', 'corporateTax', bn],
    ['Producción real', 'production', bn], ['Precios · 2026 = 100', 'price', v => fmt(100 * v)],
    ['Revalorización nominal de pensiones', 'revaluation', v => pct(v * 100)]
  ];
  return `<h3>${year} · ¿Qué parte del excedente haría falta?</h3>
    <p><b>Horas automatizadas del total en ${year} · ${pct(p.allHours)}</b> (privadas ${pct(p.privateHours)}, públicas ${pct(p.publicHours)}). El índice es el de precios generales. Pensiones Lab carece de cesta de vida propia.</p>
    <p>Importes en miles de millones de euros de 2026, salvo indicación. Todas las alternativas fiscales mantienen la misma inversión, empleo y prestaciones.</p>
    ${transitionTables(result, index, { table, fmt, pct, bn })}
    ${table('Del resultado privado al excedente disponible', ['Producción de máquinas privadas', 'Cambio del excedente bruto', '− Sociedades adicional', '− Operación', '− Inversión anual', '= Neto adicional'],
      [[bn(p.machine), bn(p.change), bn(p.alreadyTaxed), bn(p.operating), bn(p.investment), bn(p.net)]])}
    <p>El cambio bruto compara la producción privada a coste de factores menos la remuneración con la referencia sin automatizar. La producción de las máquinas ya está incluida.</p>
    <p>La base fiscal de las rentas de capital cambia con el excedente privado. Ahorrar nómina pública por sí solo no genera beneficio privado.</p>
    ${privateTable(finance)}
    ${detail.funds(result, p, selected, index)}
    <details><summary>Producción y base de los costes de maquinaria</summary>${detail.costs(result, p)}</details>
    <h3>Captación sobre el excedente neto · ${pct(settings.tax)} elegido</h3>
    <p>Deuda anterior · ${terms}. Emisión nueva ${issue}. Los dos cálculos usan estos mismos contratos.</p>
    ${settings.financing === 'cash' ? '<p>El barrido de tipos mantiene las compras calculadas con el recargo neto elegido. Otros tipos podrían cambiar la caja disponible y las compras.</p>' : ''}
    ${rateTable(rates, year, chosen, settings.start)}
    ${table('Foto del año · intereses del caso sin recargo',
      ['Objetivo', 'Faltan', '% del neto', 'Faltan tras captar el ' + pct(settings.tax)], threshold)}
    <p>${p.net <= 0 ? 'Este año falta una base positiva para calcular el porcentaje.' :
      'Más del 100 % indica que el neto anual es insuficiente con los intereses de partida.'} La foto fija mantiene los intereses que se pagarían sin recargo. La captación sostenida también cambia los intereses de los años siguientes.</p>
    <div data-thresholds><button type="button" data-search>Buscar la producción necesaria por tarea</button></div>
    <p>Se mantiene el recargo elegido sobre el neto positivo y se varía la producción de las máquinas. La producción neta descuenta los costes efectivos de ambos sectores. La búsqueda recalcula las cohortes y puede tardar varios minutos.</p>
    <h3>Deuda y presión sobre la caja</h3>
    <p>Contrato elegido · ${terms} · emisión nueva ${issue} · recargo del ${pct(settings.tax)} sobre el neto.</p>
    ${detail.bridge(result, net, index)}
    ${detail.pricing(result, selected, index)}
    ${settings.conversion ? table('Deuda anterior · conversión del ' + pct(settings.conversion) + ' frente al contrato original · emisión ' + issue + ' · recargo sobre el neto',
      ['Contrato anterior', 'Intereses', 'Ajuste heredado', 'Deuda real', 'Años de ingresos', 'Inicio de tensión', 'Pérdida acumulada del tenedor'],
      contracts.map(path => {
        const r = path.years[index];
        return [LEGACY_LABELS[path.contract], bn(r.interest), bn(r.inheritedAdjustment), bn(r.debt),
          fmt(r.years), cashLabel(path), bn(r.holderCumulative)];
      })) + '<p>El tipo de cupón original se aplica al principal vigente. Las tablas detalladas comparan la deuda sin convertir con la modalidad elegida.</p>' : ''}
    <p><b>${settings.floorEnabled ? 'Suelo nominal del ' + pct(settings.floor) : 'Suelo nominal desactivado'}</b> · Si la emisión está indexada, el suelo incluye la variación esperada de su principal.</p>
    ${table('Impuestos y financiación · recargo del ' + pct(settings.tax), ['Base', 'Emisión', 'Recaudación extra', 'Saldo primario', 'Intereses', 'Saldo final', 'Deuda real', 'Caja', 'Intereses por 100 €', 'Años de ingresos', 'Tensión hasta 2070', 'Deuda en años · 2067–2070'],
      finance.map(r => [r.name, r.contract, bn(r.tax), bn(r.primary), bn(r.interest), bn(r.state), bn(r.debt), bn(r.cash), fmt(r.burden), fmt(r.years), r.stress, r.end]))}
    ${table('Presión financiera · euros por cada 100 € de ingresos públicos', ['Base', 'Emisión', 'Intereses de caja', 'Interés + ajuste', 'Necesidad bruta', 'Años de ingresos', 'Cambio en años'],
      finance.map(r => [r.name, r.contract, fmt(r.burden), fmt(r.adjustedPer100), fmt(r.needPer100), fmt(r.years), fmt(r.debtYearsChange)]))}
    <p>Los intereses se pagan en caja. El ajuste modifica el principal pendiente y puede tener cualquier signo. La necesidad bruta suma vencimientos y necesidades positivas de financiación antes de usar caja. Las dos últimas columnas se expresan en años.</p>
    ${conflicts.length ? '<p><b>El peso de los intereses y la deuda en años de ingresos van en sentidos opuestos frente al año anterior.</b> ' +
      conflicts.map(r => r.name + ' · ' + r.contract + (r.opposite === 'interestUp' ? ' (sube el peso de intereses y baja la deuda en años)' : ' (baja el peso de intereses y sube la deuda en años)')).join(' · ') + '.</p>' : ''}
    <p>${FISCAL_CASH_RULE} El indicador mide tensión de caja. La señal no implica impago. Un cupón alto puede coincidir con una reducción del principal. El ajuste no se suma al pago en caja.</p>
    ${table('Emisiones, vencimientos y coste financiero', ['Base', 'Emisión', 'Deuda anterior viva', 'Deuda total en € del año', 'Vence', 'Se refinancia', 'Emisión bruta', 'Ajuste del principal', 'Interés + ajuste', 'Cupón nuevo', 'Nominal esperado', 'Tipo real nuevo'],
      finance.map(r => [r.name, r.contract, bn(r.inherited), bn(r.nominal), bn(r.due), bn(r.refinance), bn(r.issue), bn(r.adjustment), bn(r.netCost), pct(r.coupon), pct(r.expectedNominal), pct(r.realRate) + (r.floorBinding ? ' *' : '')]))}
    <p>La deuda total en euros del año se expresa en miles de millones corrientes. Tipo real de partida de la consola ${pct(initialRealRate)} antes de plazo y prima. El asterisco señala que el suelo elevó el rendimiento en algún plazo. En los nuevos, el índice ajusta el principal desde el año siguiente y el cupón descuenta la variación esperada. Una raya indica que falta la base o que no hubo emisión.</p>
    ${converted.length ? table('Deuda anterior convertida · ' + terms,
      ['Base', 'Emisión nueva', 'Ajuste del principal heredado', 'Ajuste del nuevo', 'Cupón perdido', 'Principal perdido al cobro', 'Pérdida anual del tenedor', 'Acumulada'],
      converted.map(r => [r.name, r.contract, bn(r.inheritedAdjustment), bn(r.newAdjustment), bn(r.couponLost),
        bn(r.principalLost), bn(r.holderLoss), bn(r.holderCumulative)])) +
      '<p>Pérdida positiva si el tenedor cobra menos, negativa si gana. Se comparan los mismos vencimientos y recompras. La variación de principal pendiente no se suma de nuevo a lo cobrado. Hipótesis abierta de la Mesa 029.</p>' :
      '<p>Sin conversión, el principal heredado conserva su importe nominal. La variación atribuible al canje y la pérdida del tenedor son cero.</p>'}
    <h3>Empleo, pensiones y cotizaciones</h3>
    <p>${!result.clauseActive ? 'La cláusula de cierre del MEI está inactiva en este sistema.' :
      settings.timing === 'surprise' ? 'Cambio sobrevenido. Se conservan las decisiones del MEI tomadas antes de ' + result.scope.news + ', incluidas sus subidas pendientes.' :
        'Cambio anunciado. El MEI puede anticipar la reforma en las evaluaciones previas al arranque.'}</p>
    ${table('Empleo, pensiones y producción · mismos precios y demanda', ['Magnitud', 'Sin automatizar', 'Con automatización', 'Cambio'],
      dimensions.map(([label, key, format]) => [label, format(b[key]), format(p[key]), format(p[key] - b[key])]))}
    <p>Las ocupaciones son equivalencias estimadas con la remuneración media. Los fondos pertenecen a los partícipes. Los resultados dependen de los supuestos.</p>`;
}
