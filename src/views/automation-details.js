import { debtSteps } from '../domain/automation-bridge.js';
import { EUROPEAN_RISK_CALIBRATION as calibration } from '../../data/risk-calibration-europe-2026.js';

export function cashLabel(path) {
  if (path.stress != null) return 'Sostenida desde ' + path.stress;
  return path.pending == null ? 'Sin racha sostenida ni pendiente' : 'Pendiente desde ' + path.pending;
}

export function endLabel(path) {
  return path.stable ? 'Estable o descendente' : 'Con algún aumento';
}

export function details({ table, fmt, pct, bn }) {
  function costs(result, p) {
    const mode = result.settings.costMode;
    const meaning = result.settings.equipment === 'stock' ?
      'La operación incluye mantenimiento sobre capacidad instalada. La inversión se paga al cursar el pedido.' :
      mode === 'realized' ? 'Operación e inversión siguen la producción realizada.' :
      mode === 'committed' ? 'La operación sigue la producción realizada. La inversión se calcula sobre la capacidad prevista.' :
        'Método 4.4.2. Ambos costes públicos usan la capacidad prevista y los privados usan la producción realizada.';
    return table('Costes de las máquinas · ' + p.year,
      ['Sector', 'Capacidad prevista', 'Producción realizada', 'Operación', 'Inversión', 'Coste efectivo'],
      [['Privado', bn(p.capacity), bn(p.machine), bn(p.operating), bn(p.investment),
        pct(p.machine > 0 ? (p.operating + p.investment) / p.machine * 100 : null)],
       ['Público', bn(p.publicCapacity), bn(p.publicMachine), bn(p.publicOperating), bn(p.publicInvestment),
        pct(p.publicMachine > 0 ? p.publicCost / p.publicMachine * 100 : null)]]) +
      `<p>${meaning} El coste efectivo divide ambos costes por la producción realizada. El Estado cubre los públicos.</p>`;
  }

  function funds(result, p, selected, index) {
    if (result.settings.capitalBoost !== 'legacy')
      return '<p>Se conserva la rentabilidad ordinaria. La automatización no añade por sí sola rendimiento al fondo.</p>';
    const paths = selected.map(path => path.years[index]);
    return `<h3>Fondo de pensiones · hipótesis de la 4.4.2</h3>
      <p>La regla anterior usa todo el empleo desplazado sin recolocar, incluido el público. Escala de la consola ${fmt(result.boostScale)}. El extra teórico de ${pct(p.boostPct)} depende también de la exposición de cada cartera.</p>` +
      table('Mismo trabajo con y sin bonificación', ['Magnitud', 'Sin extra', 'Con la hipótesis anterior', 'Cambio'],
        [['Rendimiento anual del fondo', bn(p.neutralReturn), bn(p.investmentReturn), bn(p.returnDelta)],
         ['Activos del fondo', bn(p.neutralFund), bn(p.fund), bn(p.fund - p.neutralFund)],
         ['Pensión mensual · €', fmt(p.neutralPension), fmt(p.pension), fmt(p.pension - p.neutralPension)]]) +
      table('¿Alcanzaría el flujo privado para explicar la diferencia de rendimiento?',
        ['Recargo', 'Queda tras costes y recargo', 'Diferencia de rendimiento', 'Exceso sin explicar'],
        paths.map((row, i) => [['Ninguno', 'Producción', 'Neto'][i], bn(row.privateAfterTax),
          bn(p.returnDelta), bn(row.uncoveredReturn)])) +
      '<p>La diferencia anual incluye la capitalización de años anteriores. La reciben los partícipes como rendimiento supuesto. El modelo no identifica un pagador ni transfiere el ahorro público. Se compara con el flujo privado positivo disponible una sola vez. Un exceso exigiría otra fuente.</p>';
  }

  function bridge(result, path, i) {
    const original = result.paths[0];
    const rows = debtSteps(result, path).map((series, k) => {
      const row = series[i];
      return [['Mismo contrato sin automatizar', 'Añadir automatización', 'Añadir recargo sobre el neto'][k],
        bn(row.debt), bn(row.delta), bn(row.primary), bn(row.interest), bn(row.adjustment), bn(row.cash), cashLabel(row)];
    });
    return table('Qué cambia la deuda · ' + path.years[i].year,
      ['Paso', 'Deuda', 'Cambio', 'Por saldo primario', 'Por intereses', 'Por principal', 'Por caja', 'Tensión hasta 2070'],
      [['Sin automatizar · deuda nominal', bn(original.years[i].debt), '—', '—', '—', '—', '—', cashLabel(original)], ...rows]) +
      '<p>Cada paso se compara con el anterior. El cambio suma el efecto del déficit primario, los intereses, los ajustes de principal y la variación de caja. Se acumulan en euros de cada año y se deflactan al cierre consultado. El desglose depende del orden de los pasos.</p>';
  }

  function pricing(result, selected, index) {
    const { european, sensitivity, settings, slopeBp } = result;
    const path = selected.find(p => p.base === 'net');
    const pricingRows = selected.map((p, k) => {
      const r = p.years[index];
      return [['Sin recargo', 'Producción', 'Neto'][k], pct(r.anchor), pct(r.indexDiscount), pct(r.tenor),
        pct(r.debtSpread), pct(r.extraSpread), pct(r.floorLift), pct(r.coupon)];
    });
    const breakdown = table('Cupón nuevo por componente · en puntos porcentuales',
      ['Recargo fiscal', 'Ancla', 'Por indexación', 'Por plazo', 'Prima por deuda', 'Prima extraordinaria', 'Por suelo', 'Cupón'],
      pricingRows) + '<p>El ancla incluye la prima de referencia. El descuento por indexación afecta al cupón. El suelo protege el rendimiento nominal esperado. Una raya indica que no hubo emisión.</p>';
    if (!european) return breakdown + '<p>La fórmula de la consola no utiliza la calibración europea.</p>';
    const { observedMinDebtRatio: low, observedMaxDebtRatio: high } = calibration;
    const outside = path.firstOutside != null ? ' Primera emisión fuera del intervalo en ' + path.firstOutside + '.' : '';
    const cap = path.firstCapped != null ? ' Se alcanza el tope de prima por deuda en ' + path.firstCapped + '.' : '';
    return breakdown + table('Sensibilidad europea · recargo sobre el neto · ' + path.years[index].year,
      ['Pendiente relativa', 'Deuda al fijar el tipo / PIB', 'Prima por deuda', 'Deuda en años', 'Primera extrapolación', 'Primer tope', 'Tensión hasta 2070'],
      sensitivity.map(({ riskSlope, path: candidate }) => {
        const r = candidate.years[index];
        return [pct(riskSlope) + (settings.riskSlope === riskSlope ? ' · elegida' : ''),
          pct(r.pricingRatio), pct(r.debtSpread), fmt(r.years), candidate.firstOutside ?? '—',
          candidate.firstCapped ?? '—', cashLabel(candidate)];
      })) + `<p>Al 100 % se usan ${fmt(slopeBp)} puntos básicos por diez puntos adicionales de deuda sobre PIB por encima del umbral. El intervalo observado va de ${pct(low * 100)} a ${pct(high * 100)}. Los avisos cubren hasta 2070. Una raya en los avisos indica que no se activaron.</p>
      ${outside || cap ? '<p><b>Pendiente elegida.</b>' + outside + cap + ' El tope limita el tipo simulado y no garantiza acceso a financiación.</p>' : ''}`;
  }
  return { costs, funds, bridge, pricing };
}
