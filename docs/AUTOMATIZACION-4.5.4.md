# Pensiones Lab 4.5.4 · Del primer empleo al último mes de ahorro

Versión local del ensayo `automatizacion-4.5.4`. Calibración `ES-PRD-2025def-EFPA25-LGSS2026-v2`. Se mantienen la metodología ordinaria `actuarial-4.2.60`, la biblioteca de escenarios, el contenido de los ajustes guardados y los enlaces rápidos de las ediciones 1 a 4. El diálogo trabaja con una copia temporal que se descarta al cerrarlo. Los informes JSON del ensayo se identifican con su versión y sus supuestos. El CSV incorpora las medidas anuales adicionales.

## Cómo probarlo

1. En la consola, abrir **Automatización y deuda** y seleccionar **Oficina, IA autónoma y robots**. En **Encontrar otro trabajo** elegir **España · prestaciones y subsidios**. La ayuda uniforme continúa como opción inicial. La vista rápida abre la misma prueba desde **Temporal · oficina y robots**.
2. En **Hogares de ejemplo** indicar ahorro inicial, gasto esencial mensual de 2027, variación anual real y porcentaje que se guarda del excedente. Pulsar **Calcular y comparar**.
3. En **¿Hasta cuándo alcanza el ahorro?** elegir generación, decil salarial y trayectoria. Cambiar entre control y automatización o entre cobrar antes y después de pagar. El deslizador y el clic en la gráfica solo cambian la fecha del hogar. Cada año tiene doce casillas en el mapa y una lectura mensual en texto.
4. Mirar **Primer empleo, trayectorias y agotamientos**, **Del SEPE al hogar y a la jubilación** y **Qué se ha calibrado y cuánto se desvía en 2026**. Las cifras del hogar son ejemplos condicionados. Los totales proceden del seguimiento de grupos de trabajo por generación, sector y fecha de exposición.

## Seis cambios y sus límites

### 1 · Remuneración y cotización

Una vacante con salario cero queda fuera del empleo remunerado, de la producción humana adicional y del cómputo de nuevas cotizaciones. Se conserva la posibilidad de cobrar derechos previos. Una actividad sin salario que reciba cotizaciones de un tercero exigiría modelar el pagador. No se presupone. Se conserva el límite del motor de cohortes cuando desaparece todo el trabajo pagado.

### 2 · Historial al cambiar los equipos

Cuando se restituye trabajo de referencia se conservan los saldos, los meses ya gastados y la historia de los grupos de horas. Cada año restituido suma su trabajo efectivo. Al volver a automatizar se reutilizan primero esos grupos, divididos proporcionalmente si solo reaparece parte de la capacidad. Se reinicia la fecha de exposición, con las reglas de espera del nuevo episodio. Los grupos sin solapamiento con la población de ese año se retiran. Es una hipótesis de continuidad por cohorte. La composición demográfica se actualiza cada año y no se observan identificadores personales reales.

### 3 · Mayores de 52 años

Se separan el cobro, la búsqueda de trabajo, la inscripción y los requisitos de renta. El control de inscripción tras una laguna parte del 0 % para poder reproducir el supuesto restrictivo de la edición anterior. Se puede ensayar hasta el 100 %. La inscripción administrativa no se infiere de la EPA. También se modifica la fracción del perfil que conserva la condición de renta tras los primeros doce meses del subsidio especial. Se aplica una vez y se supone que esa fracción la mantiene después.

El historial inicial queda limitado por la edad de incorporación y respeta los meses de la vía previa. El perfil largo parte de 20 años de cotización, 20 por desempleo y 24 meses recientes. Los meses nuevos se fechan sin reutilizar los consumidos para prestaciones. Se distingue la carrera de jubilación del tiempo cotizado por desempleo. Se exigen en el supuesto 180 meses, 24 en la ventana de 180 y 72 de desempleo en el hecho causante. Se admite alcanzar los 52 durante la ayuda o tras una laguna si se preservó la inscripción. No se reconstruyen interrupciones administrativas diarias, excepciones de cómputo o expedientes particulares. Referencias en los [artículos 205](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#a205) y [280 de la LGSS](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#a280).

El 90,32 % inicial se conserva como supuesto editable inspirado en la composición de perceptores de 2025. El acceso relativo multiplica ese peso y se limita al 100 %. La duración de la ayuda influye en el número de perceptores observados. Estos datos no identifican una probabilidad individual de acceso. Los perfiles sin historia acreditada parten de cero y las carreras cortas solo incorporan los meses conocidos.

### 4 · Entrada y salida del mercado laboral

Las nuevas generaciones empiezan sin cotizaciones heredadas. Su primera contratación sí genera historial. El perfil económico y familiar se conserva y permite comprobar las condiciones de asistencia después de trabajar. Se contabilizan el primer empleo, la espera acumulada de quienes siguen sin él, su inactividad, las nuevas pérdidas de empleo y los agotamientos de protección. El ejemplo de 2010 entra a la edad del modelo. Los años anteriores se muestran en gris.

En el año anterior a la edad configurada de jubilación se muestra qué fracción de las trayectorias seguidas no alcanza la carrera de referencia. El denominador abarca las trayectorias observadas en el ensayo, incluidos puestos recuperados. No se extrapola a toda la población. La prueba no asigna pensiones no contributivas ni anula derechos del motor. El hogar jubilado sigue recibiendo la media pagada a su generación, que puede diferir mucho de un derecho individual.

### 5 · Jornada parcial y complemento de apoyo al empleo

La proporción de recolocados a jornada parcial parte de cero. La jornada reducida parte del 50 % de la habitual. Se separan equivalentes con empleo y horas recuperadas. La jornada reduce producción humana, nómina, base y topes del nuevo derecho. Se mantienen los meses de alta. Una persona a jornada parcial no se cuenta también entre los desempleados. Se conserva la aproximación salarial media del motor. El salario por hora y el rendimiento de cada fase se pueden variar por separado.

El complemento de apoyo al empleo (CAE) está desactivado de partida. Activarlo supone nueva contratación admisible por cuenta ajena y cumplimiento de las condiciones del empleador. Se excluyen del supuesto las contrataciones incompatibles, por ejemplo el retorno a la misma empresa. Los puestos restituidos no abren CAE. El calendario de contratación sigue siendo anual. La cuantía dentro de cada año usa meses de 30 días.

- Subsidio con duración pendiente. Se aplican las cinco franjas trimestrales, las cuatro franjas de jornada y el límite de seis meses. Cuando procede se incorpora la continuación desde la contributiva larga.
- Contributiva posterior a la reforma. Duración reconocida superior a doce meses, nueve devengados y umbral del 375 % del IPREM para el salario bruto del trabajo. Se consume el saldo, respetando la duración máxima según el mes de inicio. El paso anual impide seleccionar libremente cualquier mes de contratación.
- Las bases protegidas del complemento se reducen por la jornada trabajada. Se aplica la aproximación de tipos de la [4.5.3](AUTOMATIZACION-4.5.3.md). La cuota del organismo se compensa al consolidar. La cuota personal se descuenta una vez. Los meses trabajados y protegidos a la vez cuentan una sola vez en la carrera. El IRPF agregado conserva su cálculo agrupado. El tipo del hogar es orientativo.

Se usan el [artículo 282.3](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#a282) y la [disposición adicional 59](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#da-35) de la LGSS. El ensayo no resuelve todas las compatibilidades, solicitudes y reanudaciones.

```text
Sin empleo = contributiva + agotamiento + cotización corta + mayores de 52 + sin cobertura
Ayudas = prestación bruta + subsidios brutos + CAE de ocupados
SEPE = ayudas + cuota del organismo
Coste consolidado antes de IRPF = SEPE − cuota del organismo − cuota del trabajador
```

El porcentaje de nómina repuesta del colectivo sin trabajo excluye el CAE de los ocupados. El gasto ordinario por desempleo ya está en el presupuesto. Se añade solo el cambio atribuible al ensayo.

### 6 · Contraste estadístico y liquidez del hogar

El [conjunto de datos local](../data/unemployment-es-2026.js) conserva los contrastes PRD y amplía los de movilidad laboral.

- INE, operación 205, Flujos de la Población Activa, [tabla 66258 de población por grupo decenal y actividad actual y anterior](https://www.ine.es/jaxiT3/Tabla.htm?t=66258). España, ambos sexos, miles de personas. Edades de 16–24 a 65 o más. Filtros de edad `360:10562, 360:10574, 360:10571, 360:10573, 360:10583, 357:10584`. Paro e inactividad actuales y anteriores con `386:21335, 386:20279, 539:21335, 539:20279`. Se suman los cuatro trimestres de 2025 antes de calcular probabilidades condicionadas a no estar ocupado, dado que la contratación se determina por separado. Se reservan 2026 T1 a T3 para contraste. Las transiciones de ida y vuelta tienen multiplicadores independientes. Si P es paro e I inactividad, con destino primero, se usan IP/(PP+IP) y PI/(PI+II).
- En 45–54 años el paso trimestral del paro a inactividad entre quienes no trabajan fue del 23,83 % en el ajuste y 25,90 % en la reserva. En 65 o más hay una diferencia de unos 17 puntos. La estimación de esta última franja es especialmente incierta. Ni los flujos de la EPA ni el registro de perceptores permiten deducir quién fue sustituido por IA.
- Ministerio de Trabajo, [diciembre de 2025 definitivo](https://www.mites.gob.es/estadisticas/PRD/prd25_republicaciones/prd_12_25_Datos_definitivos.xlsx) y [octubre de 2026](https://www.mites.gob.es/estadisticas/PRD/prd26_oct/prd_10_26.xlsx). PRD-5 aporta altas iniciales y reanudaciones contributivas. Se calcula como residuo el saldo anterior de PRD-E1 más entradas menos saldo final. Puede incluir ajustes. PRD-6 permite distinguir altas por agotamiento, carrera corta y mayores de 52. Los meses tienen estacionalidad distinta. La duración efectiva individual y la continuidad de inscripción siguen sin identificarse con estos agregados. No se han inventado bajas individuales ni enlazado personas entre tablas.

El presupuesto del hogar empieza una sola vez, en la primera observación válida. Por defecto el ahorro inicial es cero, el excedente mensual se guarda íntegro y el gasto esencial se mantiene en términos reales. La variación de esenciales es anual respecto a los precios generales. Un abaratamiento puede reducir el déficit del hogar. El control usa la misma senda de gastos. Un hueco después de empezar interrumpe el saldo para evitar reconstruir dinero no observado.

Las líneas superiores expresan ingresos netos y gasto mensual medio. El ahorro tiene escala propia y corresponde al cierre del año. La cuadrícula representa doce meses por año. Verde indica que se cubren los gastos con el ingreso disponible, ámbar que se usan ahorros, incluso como anticipo si se cobra tarde, rojo que queda una cantidad sin cubrir y gris falta de datos. El déficit no se financia con crédito ficticio. Se distingue entre el primer uso de todo el saldo y el primer impago de un gasto esencial. Un saldo de 24.000 € sin más ingresos y gastos de 1.000 €/mes se consume en 24 meses. El primer gasto sin cubrir llega en el mes 25.

## Comprobación en Chrome y contraste con el motor

El 31 de diciembre de 2026 se comprobó la compilación local con un perfil temporal de Chrome. El enlace siguiente reconstruye los parámetros de la vista rápida. Los importes de ahorro y gasto se introducen después en la consola. No se cargó la biblioteca personal.

[Escenario de prueba en la vista rápida](../rapida.html#rapida=4&metodo=actuarial-4.2.60&sistema=progressive&dato=pension&anio=2035&retraso=0&cuota=0&productividad=0&perfil=stages&cobertura=espana&recovery=50&officeShare=40&officeLoss=75&officeYear=2034&autonomy=2035&assistedWage=125&assistedOutput=150&manualAccess=60&manualWage=80&robotStart=2040&robotEnd=2045&robotLoss=100). Mixto progresivo inicial, calendario temporal, recolocación del 50 %, autonomía en 2035 y cobertura española. Se usaron 24.000 € iniciales, ahorro del 50 % del excedente y 1.200 € de gasto esencial constante para la gráfica. El complemento y el acceso tras lagunas de cobro se dejaron al 0 % en este ejemplo.

![Ingresos, gastos, ahorro y mapa mensual del hogar de ejemplo](COBERTURA-HOGAR-4.5.4.png)

En este ejemplo, para la generación de 1990 y el decil 5 con empleo asistido, sin cargas y sin subsidio, la primera falta aparece en febrero de 2042. El regreso a verde en la edad de jubilación depende del uso de la pensión media generacional. Esta lectura es condicional. Cambiar salario, gastos, ahorro, protección o edad puede desplazar o eliminar los cruces.

| Medida del ensayo agregado | 2035 | 2050 |
|---|---:|---:|
| Sin empleo por automatización, equivalentes | 4.053.786 | 17.213.770 |
| Contributiva | 1.086.618 | 0 |
| Subsidios | 470.099 | 1.162.141 |
| Sin estas ayudas | 2.497.069 | 16.051.629 |
| Sin primer empleo, incluidos en el total | 349.291 | 3.856.549 |
| Ayudas brutas anuales, M€ de 2026 | 19.190,41 | 6.693,93 |
| Coste consolidado antes de IRPF, M€ | 17.904,50 | 6.693,93 |

Redondeo independiente de cada fila. Las cifras de 2050 proceden del motor. El contraste de Chrome se hizo en 2035.

### Recorrido y resultado

| Acción en Chrome | Resultado observado |
|---|---|
| Abrir el enlace en la vista rápida y pasar a la consola | Coinciden los tres grupos de cobertura en 2035. La consola desglosa los subsidios en 120.404 por agotamiento, 4.192 por cotización insuficiente y 345.502 por edad. |
| Consultar el hogar de 1990 en 2035 | 922 € de prestación al mes frente a 1.200 € de gasto. Durante el año usa 3.333 € del ahorro y cierra con 77.112 €. Los importes se redondean por separado. |
| Cambiar a generación 2010, decil 2, y consultar 2070 con el teclado | En esta trayectoria el ahorro se agota en agosto de 2033 y el primer gasto sin cubrir llega en septiembre. En 2070 quedan doce meses sin cubrir. |
| Elegir el control sin automatización y cobrar después del gasto | En 2070 el hogar anticipa 14.400 € en el año. El mapa distingue el anticipo de la falta de cobertura. |
| Volver a la consola | El reloj sigue en 2035. No se detectaron cambios en el almacenamiento local del perfil de prueba. |

### Alcance de las comprobaciones

- Compilación local de Vite 6.4.5 en carpeta temporal. Chrome 159.0.8154.113 sin interfaz, perfil independiente y servicio temporal en 127.0.0.1. Vista de 320 × 820 sin desbordamiento, entrega del enlace a la consola de 1.440 × 940 y comprobación del desglose en ambas vistas. En la gráfica se revisaron las 528 casillas, el cambio de generación a 2010, decil 2, el teclado hasta 2070, el control sin automatización, el cobro posterior al gasto y la selección por clic. El año general permaneció en 2035 y el almacenamiento local de la prueba quedó idéntico tras el cierre.
- 32 pruebas de compatibilidad en `automation-450`, `automation-451`, `automation-452`, `automation-453`, `engine-reference` y `quick-view`. Se mantienen las cuatro trayectorias ordinarias de referencia. Siete [pruebas específicas](../tests/automation-454.test.mjs) adicionales cubren salarios nulos, sustituciones, inscripción, primer empleo, jornadas, complemento, datos reservados y liquidez. Una comprobación detectó que se ignoraba el ahorro parcial del excedente. Tras corregirlo se verificó que el 50 % de 200 € mensuales acumula 1.200 € en un año.
- En una prueba adicional se combinaron espera, parcialidad, continuidad de inscripción, renovación y compatibilidad. Se conciliaron desplazados, gasto, cuotas, importes fiscales y márgenes de los hogares en el horizonte. No se asignó una ganancia o pérdida objetivo a ningún sistema.
- El MCP se verifica por separado, con una referencia al commit exacto y el mismo caso agregado de 2035. La comparación de 2050 utiliza el motor. El empaquetador del portal y la publicación quedan fuera de esta comprobación.
