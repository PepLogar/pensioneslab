import { householdChart } from './household-chart.js';
import { benchmark } from '../domain/spanish-benefits.js';
import { MARKET_SHOCK_YEAR } from '../shared/market-shock.js';
import { OBSOLESCENCE_YEAR } from '../domain/automation-work.js';
import { matchesTerms } from '../domain/automation-contracts.js';
import { cashLabel } from './automation-details.js';

export function transitionTables(result, index, { table, fmt, pct, bn }) {
  const { settings: s, scope, physical, reference, paths, controls } = result;
  const p = physical[index], b = reference[index];
  const control = controls.find(path => matchesTerms(path, s));
  const selected = paths.find(path => path.base === 'net' && matchesTerms(path, s));
  const r = selected.years[index];
  const label = value => value ?? '—';
  const date = value => value ?? 'Sin activar';
  const row = (name, a, path) => [name, fmt(a.pension), bn(a.fund), bn(path.years[index].debt),
    fmt(path.years[index].burden), cashLabel(path)];
  const compare = table('Mismo contrato y precios · ' + p.year,
    ['Recorrido', 'Pensión €/mes', 'Fondo', 'Deuda', 'Intereses por 100 €', 'Tensión hasta 2070'],
    [row('Sin automatizar', b, control), row('Automatización · recargo neto ' + pct(s.tax), p, selected)]);
  const u = p.unemployment;
  const spanish = () => {
    const data = benchmark(), million = x=>fmt(x/1e6), count = x=>fmt(Math.round(x));
    return table('Protección española · medias mensuales equivalentes en '+p.year,
      ['Situación','Equivalentes','Bruto anual · M€ de 2026'],
      [['Prestación contributiva',u.contributory,u.benefits],['Subsidio por agotamiento',u.exhausted,u.exhaustedAid],
        ['Subsidio por cotización insuficiente',u.short,u.shortAid],['Subsidio para mayores de 52',u.senior,u.seniorAid],
        ['Sin cobertura',u.uncovered,0],['Total desplazado sin empleo',p.displaced,u.benefits+u.subsidies],
        ['Con empleo y complemento de apoyo',u.caeWorkers,u.cae]]
        .map(([name,n,pay])=>[name,count(n),million(pay)])) +
      `<p>Las ayudas reponen <strong>${u.replaced == null ? '—' : pct(u.replaced*100)}</strong> de la nómina de referencia de las horas sin trabajo. Quedan ${count(u.seeking)} en búsqueda y ${count(u.inactive)} inactivos. Entre los desplazados hay ${count(u.firstEntry)} sin primer empleo. Entre los recolocados hay ${count(u.partTime)} equivalentes con jornada parcial no deseada, según tu supuesto.</p>
      <p>En el año se abren ${count(u.opened)} derechos contributivos y se reanudan ${count(u.resumed)}. Son entradas equivalentes. Las filas de la tabla son promedios de doce meses. La falta de cobertura solo se refiere a estas ayudas.</p>
      <details><summary>Primer empleo, trayectorias y agotamientos</summary>
      <p>En el año acceden a su primer empleo ${count(u.firstJob)} equivalentes. De quienes siguen sin estrenarse, ${count(u.inactiveFirst)} están inactivos. La espera media entre quienes aún no han trabajado es ${u.firstEntry?fmt(u.entryYears/u.firstEntry)+' años':'—'}. Se han recuperado ${count(u.restored)} puestos que antes ocupaban máquinas. Vuelven a perder el empleo ${count(u.relost)}.</p>
      <p>La parcialidad deja sin cubrir ${count(u.partLoss)} jornadas equivalentes dentro del empleo recolocado. Los complementos de apoyo corresponden a ocupados. Quedan fuera del total de personas sin trabajo y del porcentaje de su salario repuesto.</p>
      <p>Se agotan ${count(u.outOfBenefit)} prestaciones y ${count(u.outOfSubsidy)} subsidios ordinarios sin empleo. Empiezan ${count(u.enteringSubsidy)} subsidios. Entre los mayores de 52, ${count(u.seniorLate)} accedieron tras una laguna de cobro.</p>
      <p>De ${count(u.retirementSample)} equivalentes seguidos el año anterior a la edad de jubilación configurada, ${count(u.shortCareer)} no acreditan en esta trayectoria 15 años y dos en los últimos 15. Depende de la carrera previa supuesta. Este indicador orientativo no decide su pensión.</p></details>
      <details><summary>Del SEPE al hogar y a la jubilación</summary>` +
      table('Desempleo adicional · millones de euros de 2026',['Partida','Importe'],
        [['Nómina perdida de referencia',u.lostPay],['Ayudas brutas con complemento incluido',p.aid],['De ellas, complemento de apoyo',u.cae],['Base adicional protegida durante el complemento',u.caeBase],['Cuota a cargo del SEPE',u.agency],
         ['Gasto del SEPE con cuotas',u.sepe],['Cuota retenida al trabajador',u.employee],
         ['Estado consolidado antes de IRPF',u.consolidated],['Hogares tras cuotas e IRPF orientativo',u.netProxy],
         ['Bases protegidas por prestación',u.insuredBase],['Bases protegidas por mayores de 52',u.seniorBase],
         ['Derecho anual añadido en reparto antes de topes',u.annualRights]].map(([k,x])=>[k,million(x)])) +
      `<p>El SEPE desembolsa ayudas brutas y su cuota. El Estado descuenta las dos cuotas al consolidar. La estimación del hogar aplica el ${pct(s.householdTax)} tras la cuota personal. El modelo fiscal calcula sus propios impuestos. Los derechos se incorporan a la parte de reparto al jubilarse. Quedan fuera el saldo nocional y el fondo privado.</p></details>
      <details><summary>Qué se ha calibrado y cuánto se desvía en 2026</summary>
      <p>PRD definitivo de 2025. Base equivalente ${fmt(data.base30)} €/mes. Del par de vías contributiva y cotización corta, ${pct(100*data.insuredMix)} son altas iniciales contributivas. La proporción de mayores de 52 entre los subsidios de su tramo se aproxima al ${pct(100*data.seniorMix)}. Son referencias agregadas. Los perfiles de renta, cargas y cotización siguen siendo supuestos.</p>` +
      table('Contraste condicionado al volumen observado en 2026',['Indicador','Referencia aplicada','Observado','Diferencia'],
        data.checks.map(x=>[x.label,fmt(x.estimate),fmt(x.actual),fmt(x.error)])) +
      table('Referencia estacional · enero a octubre de 2026',['Indicador','Error absoluto medio mensual'],
        data.units.map((unit,j)=>[unit,fmt(data.mae[j])])) +
      `<p>La segunda tabla repite el mismo mes de 2025. Sirve de comparación histórica. No valida las trayectorias de IA, los plazos individuales ni la cobertura futura. Los flujos del INE están condicionados a seguir sin empleo. Se agrupan cuatro trimestres de 2025 y se contrastan con los tres primeros de 2026.</p>` +
      table('Transiciones trimestrales entre paro e inactividad · INE',
        ['Edad','Paro a inactividad 2025','Observado 2026','Inactividad a paro 2025','Observado 2026'],
        data.transitions.map((r,i)=>[['16–24','25–34','35–44','45–54','55–64','65 y más'][i],
          ...[r.out,r.observedOut,r.back,r.observedBack].map(v=>pct(100*v))])) +
      table('Prestación contributiva · PRD-5 y PRD-E1',['Mes','Inicio','Altas iniciales','Reanudaciones','Salidas por diferencia','Cierre'],
        data.movements.map(m=>[m.period,...[m.opening,m.initial,m.resumed,m.exitResidual,m.closing].map(count)])) +
      `<p>Las salidas por diferencia pueden incluir ajustes. Se muestran las altas de subsidio según su causa en PRD-6.</p>` +
      table('Subsidios · altas iniciales por vía', ['Mes','Agotamiento','Cotización corta','Mayores de 52'],
        data.movements.map(m=>[m.period,...[m.exhausted,m.short,m.senior].map(count)])) +
      `<p>Los recuentos cuentan entradas y pueden incluir varias de una misma persona. Los meses no son comparables estacionalmente. El peso de los perceptores de mayores de 52 no identifica su probabilidad de acceso.</p>
      <p>${Object.entries(data.sources).map(([id,url],i)=>'<a target="_blank" rel="noopener" href="'+url+'">'+['PRD 2025','PRD 2026','INE 66258','LGSS','Cotización'][i]+'</a>').join(' · ')}</p></details>`;
  };
  const coverage = u?.edition ? spanish() : u ? table('Desempleo por automatización · ' + p.year,
    ['Situación','Personas equivalentes','% sin empleo por automatización','Gasto anual · M€ de 2026'],
    [['Prestación contributiva', u.contributory, u.benefits], ['Subsidio', u.subsidy, u.subsidies],
      ['Sin cobertura', u.uncovered, 0], ['Total', p.displaced, p.aid]].map(([label, count, amount]) =>
      [label, fmt(Math.round(count)), p.displaced > 1e-6 ? pct(100 * count / p.displaced) : '—', fmt(amount / 1e6)])) +
    `<p>Al perder el trabajo, el ${pct(s.insuredShare)} tiene acceso a ${s.benefitYears} años de prestación al ${pct(s.benefitRate)} del salario de referencia. Sin prestación o al agotarla, el ${pct(s.subsidyShare)} accede a ${fmt(s.subsidyMonthly)} € al mes durante ${s.subsidyYears} años. Una duración o cuantía cero desactiva esa etapa.</p>
    <p>El gasto ya está incluido en las ayudas del Estado. Sin cobertura significa sin estas dos ayudas. Se excluyen el desempleo de partida y el apoyo por retrasar la jubilación. La población se estima a partir de horas, con redondeo por fila.</p>` :
    `<p>Ayuda uniforme del ${pct(s.support)} del salario de referencia mientras dure el desplazamiento. Para ver quién agota la prestación y el subsidio, elige la cobertura por periodos en el apartado 2.</p>`;
  const hours = table('¿Qué horas se sustituyen?', ['Consola · IA y robots / total', 'Objetivo ponderado',
    'Privadas / privadas', 'Públicas / públicas', 'Realizadas / total'],
    [[p.consoleHours,p.targetHours,p.privateSectorPct,p.publicSectorPct,p.allHours].map(pct)]);
  const scopeText = `<p>Ensayo ${result.version} · La comparación conserva el sistema y los ajustes de partida. El ensayo usa producción por tarea y sustituye la regla fiscal de consola (${scope.consoleFiscal}) por las alternativas indicadas. Extra de IA ${s.capitalBoost === 'legacy' ? 'activado' : 'desactivado'}.</p>
    <p>Primeras horas en consola · ${date(scope.consoleFirst)}. Objetivo del ensayo · ${date(scope.scheduled)}. Primer desembolso · ${date(scope.firstPurchase)}. Primeras horas efectivas · ${date(scope.firstHours)}. Inicio de los contratos · ${scope.contractStart}. ${s.timing === 'announced' ? 'Cambio anunciado.' : 'Cambio sobrevenido en ' + scope.news + '.'}</p>`;
  const equipment = result.installations[index];
  const machine = equipment.business ? table('Capacidad en % de las horas de cada sector',
    ['Sector','Objetivo','Instalada','En uso¹','Nueva en servicio','Caducada','Obsoleta','Reposición pedida','Ampliación pedida','En tránsito','Sin pedido','Espera','Ociosa','Menor demanda'],
    ['business','state'].map(key=>{
      const v=equipment[key];
      return [key==='business'?'Privado':'Público', ...[v.target,v.installed,v.used,v.commissioned,v.expired,
        v.obsolete,v.renewal,v.expansion,v.pipeline,v.unfunded,v.delayed,v.idle,v.demandIdle].map(x=>pct(100*x))];
    })) + '<p>¹ Horas sustituidas antes de la caída de demanda. El pedido anticipado cubre vencimientos conocidos según el objetivo vigente. La última columna mide la parte de esas horas cuyo producto se pierde por demanda. Los pedidos en tránsito ya están pagados.</p>' +
    table('Presupuesto y gasto de equipos', ['Sector','Límite de compra','Pagado','Mantenimiento','Amortización','Baja anticipada'],
      [equipment.business,equipment.state].map((v,i)=>[i?'Público':'Privado', ...[v.budget,v.purchase,v.maintenance,v.depreciation,v.writeOff].map(bn)])) +
    '<p>La compra privada sale de caja al encargar. Para la base de rentas de capital se descuentan operación, amortización y baja. El Estado registra su compra y operación una vez.</p>' :
    (s.equipment === 'stock' ? '<p>Antes del inicio del calendario de equipos.</p>' :
    '<p>Coste anual equivalente. Para seguir pedidos, financiación y reposición elige «Equipos por instalación».</p>');
  const cash = table('¿Quién recibe la caja privada? · recargo sobre el neto',
    ['Resultado contable','Caja tras recargo','Retenida o déficit','Repartida','Al fondo','A otros titulares','Pérdida atribuida al fondo','Resto del rendimiento'],
    [[r.accounting,r.privateAfterTax,r.retained,r.distributed,r.fundCash,r.otherCash,r.lossExposure,r.outsideReturn].map(bn)]);
  const stages = s.schedule === 'stages' ? table('Del trabajo con IA al trabajo manual · % de todas las horas',
    ['Año','Oficina sustituida','Manual sustituido','Recolocación con IA','Recolocación manual','Horas sin recuperar'],
    [...new Set([p.year, s.officeYear, s.autonomy - 1, s.autonomy, s.robotStart, s.robotEnd])]
      .filter(y => y >= s.start && y <= 2070).sort((a,b) => a-b).map(y => {
        const v = physical[y-2026];
        return [y, ...[v.officeHours,v.robotHours,v.assistedHours,v.manualHours,
          Math.max(0, v.allHours-v.assistedHours-v.manualHours)].map(pct)];
      })) + `<p>Oficina representa el ${pct(s.officeShare)} del sector privado. Su objetivo de sustitución equivale al ${pct(s.officeShare*s.officeLoss/100)} del trabajo privado. Los puestos asistidos pagan el ${pct(s.assistedWage)} del salario de referencia y los manuales el ${pct(s.manualWage)}. Los que desaparecen dejan de pagar salario. La ayuda se contabiliza aparte.</p>` : '';
  const accounts = equipment.business ? table('Pedidos del año · % de horas del sector',
    ['Sector','Solicitado','Autorizado','Pagado','Falta presupuesto','Falta caja'],
    [equipment.business,equipment.state].map((e,i) => [i?'Público':'Privado',
      ...[e.wanted,e.authorized,e.order,e.budgetShort,e.cashShort].map(n=>pct(n*100))])) +
    table('Servicio y pagos acumulados hasta 2070',
      ['Reposición','Sector','Años equivalentes al 100 %','Años con objetivo sin servicio','Compra total','En tránsito al cierre'],
      [{ renewal: s.renewal, totals: result.fleetTotals }, result.previousFleet].filter(Boolean).flatMap(({renewal,totals}) =>
        ['business','state'].map((key,i) => {
          const v = totals[key];
          return [renewal === 'planned' ? 'Anticipada' : 'Al causar baja', i?'Público':'Privado',
            fmt(v.service), v.interrupted, bn(v.paid), pct(100*v.pipeline)];
        }))) : '';
  const e = equipment.business;
  const funding = !e ? '' : s.financing !== 'cash' ?
    '<p>Solo se aplica el límite presupuestario. La procedencia del dinero privado queda sin acreditar.</p>' :
    table('Caja incremental privada · recargo neto · miles de millones de € de 2026',
      ['Saldo inicial','Capital externo','Pago al proveedor','Operación tras impuestos','Reparto','Saldo final','Falta sin cubrir'],
      [[e.opening,e.external,e.purchase,e.operatingCash,e.paidOut,e.closing,e.uncovered].map(bn)]) +
    '<p>Saldo final = saldo inicial + capital aportado − pago + operación − reparto. Las faltas pendientes reducen los recursos de la siguiente compra. Los otros tipos y bases fiscales recalculan el Tesoro con estos pedidos fijos. Su financiación alternativa no se acredita.</p>';
  const name = h => h.birth + ' · D' + h.decile + ' · ' + h.route;
  const household = table('Margen tras esenciales · euros de 2026 · 2027–2070',
    ['Nacimiento y decil','Años comparables','Δ de margen acumulado','Primer margen negativo','Años negativos observados','Déficits observados antes de ahorro','Primera recuperación','Mantenida hasta el final','Recaídas','Pérdida frente al control','Meses con falta antes / después','Carencia en 2070'],
    result.households.map(h=>[name(h),h.covered + '/44',fmt(h.difference),label(h.actual.first),label(h.actual.years),
      fmt(h.actual.shortfall),label(h.actual.recovery),label(h.actual.stable),h.actual.relapses,fmt(h.lost),
      h.actual.cash.early.complete ? h.actual.monthsEarly + ' / ' + h.actual.monthsLate : 'Incompleto',h.actual.open==null?'—':h.actual.open?'Sí':'No']));
  const yearRows = table('Cuentas anuales en euros de 2026 · ' + p.year,
    ['Perfil','Situación','Salario','Ayuda','Pensión','Impuestos y cuotas','Esenciales','Margen sin automatizar','Margen','Meses con falta · cobro antes / después','Falta € · antes / después'],
    result.households.map(h=>{
      const v=h.actual.rows[index-1], base=h.baseline.rows[index-1];
      return [name(h), v?.status ?? 'Sin dato', ...[v?.wage,v?.aid,v?.pension,v?.taxes,v?.expenses,base?.margin,v?.margin].map(fmt),
        v?.early ? v.early.months + ' / ' + v.late.months : '—',
        v?.early ? fmt(v.early.missing) + ' / ' + fmt(v.late.missing) : '—'];
    }));
  const safe = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  function exposure(a, i) {
    const { market, equipment } = a.exposure ?? {};
    const details = [];
    if (a.identical) details.push('Mismo supuesto');
    if (market) details.push(market.year + (market[i ? 'result':'control'].exposed ? ' · con cartera' : ' · sin cartera'));
    if (equipment) details.push(equipment.year + (i && equipment.exposed ? ' · con bajas' : ' · sin bajas'));
    return details.join(' / ') || '—';
  }
  const stress = result.stressPanel ? table('Resultados en 2070 · control y ensayo con idéntico contrato',
    ['Supuesto','Exposición','Pensión €/mes','Fondo','Deuda','Gasto adicional en cuidados','Ajuste de edad (años)','Tensión','Extrapolación','Tope'],
    result.stressPanel.flatMap(a=>a.reason ? [[a.label,'Fuera de alcance',safe(a.reason),'—','—','—','—','—','—','—']] :
      [a.control,a.result].map((v,i)=>[a.label+(i?' · ensayo':' · control'),exposure(a,i),fmt(v.pension),bn(v.fund),bn(v.debt),
        bn(v.care),fmt(v.delay),cashLabel(v),label(v.outside),label(v.capped)]))) :
    '<button type="button" data-stress>Calcular los contrastes</button>';
  return `${compare}${householdChart(result.households,p.year)}${coverage}${stages}
    <button type="button" data-evidence>Guardar informe del ensayo · JSON</button>
    <details><summary>Consola y ensayo · qué cambia y desde cuándo</summary>${scopeText}${hours}</details>
    <details><summary>Equipos y destino del excedente</summary>${machine}${accounts}${funding}${cash}
    <p>El reparto se limita al menor entre la caja y el resultado contable positivos. El fondo parte de ${bn(p.openFund)}. Se atribuye el ${pct(s.ownership)} si tenía saldo. La pérdida contable atribuida se limita a ese saldo. La diferencia hasta el rendimiento contabilizado agrupa otras fuentes y valoraciones sin identificar. Esta atribución no añade una segunda rentabilidad ni cambia las pensiones.</p></details>
    <details><summary>Hogares · quién llega a fin de mes</summary>
    <p>Ejemplos condicionados al desplazamiento desde las primeras horas sustituidas. Decil fijo dentro de cada edad. Se muestran recorridos distintos sin ponderar. Al cesar la sustitución reaparece el trabajo de referencia sin presumir una contratación. ${s.schedule === 'stages' ? 'El trabajo manual se pierde al empezar la sustitución, alcanzar la mitad o llegar al total de las tareas manuales. Las variantes son condicionales y carecen de peso poblacional.' : ''} Desde los ${s.claimAge} se usa ${s.pensionBasis==='cohort'?'la media de la generación':'la estimación condicionada a la carrera'}. La columna de déficit anual precede al uso de ahorro.</p>
    ${u?.edition ? '<p>Ejemplos por decil con historias ilustrativas. La cuantía depende de la última base, las cargas y la jornada. La rama de carrera larga comprueba los meses acreditados al cese o agotamiento. La inscripción y la renovación distinguen casos condicionales. Los meses anteriores a 2027 y las cotizaciones durante el ensayo se cuentan por separado.</p>' : u ? '<p>Se comparan vías de acceso a prestación y subsidio con presencia en el ensayo. En cada ejemplo se conserva la misma condición de acceso al volver a perder el empleo. No se promedian las ayudas de hogares distintos.</p>' : ''}
    ${household}${yearRows}
    <p>La carencia anual compara ingresos netos con esenciales. La recuperación mantenida exige al menos dos años seguidos sin carencia hasta 2070. Una recaída es volver a la carencia tras recuperarse. La pérdida suma solo las diferencias negativas frente al control, mientras el cambio de margen también suma las positivas. La prueba mensual empieza una sola vez con ${fmt(s.buffer)} € y ${u?.edition ? 'los importes de cada mes' : 'doce cobros iguales'}. Se paga el día 15 y se cobra el día 1 o el 28. Se conserva el ahorro entre años y se guarda el ${pct(s.saveShare)} del excedente. ${s.expenseMode==='basket'?'La cesta suma cinco gastos con variación real propia.':'Cambio real anual del gasto esencial de '+pct(s.essentialsChange)+'.'} Una laguna interrumpe el saldo. Las columnas antes / después usan vencimiento estricto.</p></details>
    <details data-stress-block><summary>Riesgos aislados y combinados · hasta 2070</summary>
    <p>Se prueba cada cambio por separado y después el conjunto. En ${MARKET_SHOCK_YEAR} se aplica un choque de −30 puntos al mercado. En ${OBSOLESCENCE_YEAR} se pierde el 50 % de los equipos previos que no caducan ese año. Se ensayan recolocación del 25 % con dos años de espera, precios por costes del −2 % anual, pendiente europea al 150 %, longevidad adicional de 0,3 años al año y 25 % de vida ganada con salud con cuidados activados. La regla de retiro se conserva.</p>
    <p>El control de cada pareja conserva los cambios externos sin automatizar. Las fechas de tensión aplican la regla de tres años. Son hipótesis de prueba sin probabilidad asignada. El cálculo puede tardar varios minutos.</p>${stress}</details>`;
}
