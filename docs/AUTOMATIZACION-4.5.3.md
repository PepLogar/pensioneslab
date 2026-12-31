# Pensiones Lab 4.5.3 · Desempleo, ingresos y jubilación

Versión local del 31 de diciembre de 2026. El modo **España · prestaciones y subsidios** es opcional. Permite preguntar qué parte del salario de las horas perdidas se repone, cuánto desembolsa el SEPE y qué derechos se devengan en reparto. El resultado depende del calendario laboral y de los perfiles elegidos.

## Cómo repetir el ensayo

En la consola, abrir **Automatización y deuda → Encontrar otro trabajo → Cobertura por desempleo**. En móvil, **Probar medidas → Temporal · oficina y robots → Si pierdes el empleo**. Elegir **España · prestaciones y subsidios**. La consola permite modificar las hipótesis. La vista rápida usa los valores iniciales y entrega una copia temporal a la consola.

La ayuda uniforme sigue siendo la opción de partida. «Por periodos» conserva las reglas de la [4.5.2](AUTOMATIZACION-4.5.2.md). El nuevo enlace móvil usa `rapida=4&…&cobertura=espana`. Se mantienen los enlaces anteriores, el estado ordinario y la biblioteca. El JSON del ensayo se identifica con `automatizacion-4.5.3` y la edición empírica `ES-PRD-2025def-EFPA25T4-LGSS2026-v1`. El CSV guarda columnas numéricas por vía y año, con las entradas separadas de los perceptores medios.

## Seis cambios

1. **Prestación contributiva.** El motor cuenta meses de 30 días. Cada seis meses cotizados sin consumir en los seis años previos dan dos de prestación desde doce meses de cotización, con un máximo de 24 meses. Toma la media de las seis últimas bases de trabajo. Aplica el 70 % durante seis meses y después el 60 %. Para jornada completa utiliza el IPREM multiplicado por 7/6. Sobre ese importe, los mínimos son 80 % o 107 % y los máximos 175 %, 200 % o 225 % según hijos. Ajusta topes por jornada. Las bases se acotan con la referencia general, mínimo de 1.424,40 € ajustado por jornada y máximo de 5.101,20 €.
2. **Tres subsidios.** Tras agotamiento se aplican seis meses sin cargas si se alcanza la edad o duración requerida, o 24/30 con cargas. Por cotización insuficiente, entre tres y seis meses, o hasta 21 con cargas. Se paga 95/90/80 % del IPREM en los primeros seis meses, los seis siguientes y el resto. La vía de mayores de 52 tiene prioridad al reunir el perfil y paga el 80 % mientras sigue la exposición antes de la jubilación. Se presupone la renovación de requisitos durante el cobro. Tras una laguna sin protección se deja de presumir la inscripción continuada. Una nueva pérdida con cotizaciones puede abrir otra vía.
3. **Recolocaciones.** Cada incremento de horas desplazadas se sigue por sector, año y generación. Se separan las vacantes que se ocupan de las que desaparecen. En el retorno se acumulan bases y se suspende el cobro. En una segunda pérdida, si se puede optar, el ensayo elige el mayor bruto pendiente entre el derecho anterior y el nuevo. Se identifican altas y reanudaciones. En caso de empate se conserva el anterior. Los meses consumidos no se reutilizan. Se trata de una convención de conducta. Las altas y bajas de empleo siguen el paso anual del motor. El cálculo mensual distribuye pagos dentro del año.
4. **Cuentas y pensión.** El presupuesto ordinario ya contiene desempleo. Solo se añade el desplazamiento del ensayo. La ayuda por retraso de jubilación va aparte. La prestación contributiva y el subsidio de mayores de 52 generan base protegida que aumenta el derecho anual futuro de la fracción de reparto de cada generación, antes de topes y ajustes. Se mantiene la fórmula de devengo por semestres. No se asigna a la vez esa base a saldo nocional, cartera privada o nómina. La pensión del ejemplo de hogar sigue siendo la media de su generación.
5. **Actividad y entradas.** Los grupos son equivalentes de trabajo. La suma mensual media de contributiva, tres subsidios y sin cobertura coincide con las horas desplazadas sin empleo expresadas en personas equivalentes. Búsqueda e inactividad constituyen otra partición del mismo total. Las generaciones que se incorporan después de la sustitución empiezan sin cotizaciones de quienes ocupaban antes el puesto. Solo acumulan meses con empleo. El indicador de parcialidad involuntaria clasifica parte de las recolocaciones, sin restar otra vez horas ni salarios.
6. **Prueba histórica.** Se separan el ajuste de 2025 y el contraste de enero a octubre de 2026. La consola y el JSON muestran las desviaciones. Ni la deuda, ni la pensión, ni el gasto futuro se fijan como objetivo.

## Fuentes y reconstrucción

Los datos necesarios están en [unemployment-es-2026.js](../data/unemployment-es-2026.js). Se leen sin red. La primera columna de PRD-E1 incluye programas residuales, por lo que su total histórico puede superar la suma de contributiva y asistencial.

- Ministerio de Trabajo y Economía Social, [PRD de diciembre de 2025 definitivo](https://www.mites.gob.es/estadisticas/PRD/prd25_republicaciones/prd_12_25_Datos_definitivos.xlsx). Se usaron PRD-E1 y E2, enero a diciembre y media anual, PRD-1 y 3 al cierre de diciembre y acumulados PRD-5 y 6. Se excluyó la serie 2025 anterior a la revisión que aún llevaba el libro de octubre de 2026. SHA-256 `2E2B38CB3F0170360A614BCB7673C1B73EF32C25E809A3B4590A44CECD46623E`.
- [PRD de octubre de 2026](https://www.mites.gob.es/estadisticas/PRD/prd26_oct/prd_10_26.xlsx). Mismos cuadros, meses de 2026 reservados para contraste. SHA-256 `E218D1CFF5035DCBBC9D5C4DB11B5201272F71B419B15D2D41C04213F8F69022`.
- INE, Flujos de la Población Activa, operación 205, [tabla 66258 de población por edad y relación con la actividad actual y anterior](https://www.ine.es/jaxiT3/Tabla.htm?t=66258). Cuarto trimestre de 2025, España, ambos sexos, seis grupos de edad, parados e inactivos en ambos trimestres. Filtros `386:21335, 386:20279, 539:21335, 539:20279`. Datos en miles. Se condiciona a seguir sin empleo porque el ensayo ya determina las contrataciones. Cada trimestre sin ayuda se aplican las fracciones paro a inactividad e inactividad a paro dentro de ese grupo. Un solo trimestre trasladado al futuro es una sensibilidad. La EPA no identifica desplazamiento causado por IA.
- [LGSS, artículos 269 a 280](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#a269), [Orden PJC/297/2026, especialmente arts. 2 a 4 y 25](https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296) y [referencia de IPREM, disposición adicional 90](https://www.boe.es/buscar/act.php?id=BOE-A-2022-22128). Se fija la referencia de 600 €/mes y se mantienen los parámetros de 2026 en términos reales durante el ensayo. No se proyectan futuras reformas.

### Qué está ajustado y qué se supone

- La media bruta de 1.008,421 €/30 días lleva a una base equivalente de 1.551,42 € al dividir entre 0,65. Se supone un año completo con seis meses a cada tipo y sin topes vinculantes. Esta equivalencia mantiene la escala del IPREM. Las estadísticas mensuales se comparan en euros corrientes de cada fecha. Las proyecciones usan euros de 2026. La base evoluciona con el índice salarial del control y la remuneración de la recolocación. En hogares se usa la senda salarial del decil.
- El peso de la vía contributiva entre dos posibles entradas se aproxima con 1.666.770 / (1.666.770 + 264.607) = 86,30 %. Se compara con las altas iniciales por cotización insuficiente. La vía corta se representa con seis meses. El agotamiento se calcula tras consumir el derecho. El 63,23 % de reanudaciones dentro de las altas contributivas de 2025 no es una probabilidad individual. Tampoco se utiliza la tasa general de cobertura como probabilidad de acceso.
- La referencia de mayores de 52 se obtiene de 456.041 / (0,6 × 88.478 + 184.819 + 267.015) = 90,32 %. El denominador usa la columna de subsidio de PRD-1, sin renta agraria ni subsidio agrario, interpolando tres edades del tramo 50–54. Se traslada una composición de perceptores a un peso condicional ajustable en la población que cumple renta y alcanza la edad. Esta es una aproximación especialmente sensible a la duración. Las carreras antiguas necesarias para esta vía se suponen en el perfil habilitado.
- Son hipótesis editables el 90 % con historial, 36 meses previos en la vía contributiva, 50 % de cumplimiento económico, 40 % con cargas, un hijo, jornada completa, escala de base, acceso de mayores y paso a inactividad al 100 % de sus referencias, y 0 % de parcialidad involuntaria entre recolocados. Se puede desactivar el acceso especial. Estos atributos se combinan con pesos independientes. Los hogares son ejemplos condicionados y no se ponderan como población.
- Faltan microdatos enlazados de vida laboral, bases, renta familiar y desplazamiento. No se identifican el paro de larga duración atribuible a la IA ni la duración efectiva con los agregados utilizados. Quedan fuera las compatibilidades con trabajo remunerado, expedientes de regulación temporal, regímenes especiales, sanciones, otras rentas de protección y las particularidades jurídicas de cada expediente.

## Contraste con 2026

Los tres primeros contrastes trasladan las referencias de 2025 al volumen observado de las dos vías de entrada o al tramo de edad observado en 2026. El error es estimación menos observación.

| Magnitud | Estimación | Observación | Error |
|---|---:|---:|---:|
| Altas iniciales contributivas entre dos vías, enero–octubre | 1.435.616 | 1.449.738 | −14.122 |
| Perceptores de mayores de 52, octubre | 472.659 | 467.063 | +5.596 |
| Contributiva bruta por 30 días, octubre | 1.008,42 € | 1.040,56 € | −32,14 € |

Como referencia sencilla, repetir el mismo mes del año anterior produce errores absolutos medios de 52.906 beneficiarios totales, 43.603 contributivos, 11.113 asistenciales, 95,99 M€ de gasto mensual con cuotas y 22,50 € de cuantía contributiva. Es una comparación estacional independiente del escenario. Las cifras no miden el error de una previsión de automatización. No se ha estimado la probabilidad de ese futuro.

## Qué paga cada cuenta

Se aproximan las cuotas de la prestación con un 4,85 % a cargo del trabajador y un 24,35 % del organismo, incluyendo el MEI de referencia. Para el subsidio de mayores de 52 se emplea el 125 % de la base mínima y, como aproximación al coste del organismo, el 28,30 % con deducción del 20 % más el 0,90 % del MEI. Los demás subsidios de este ensayo no generan base protegida.

- **Gasto SEPE** = prestación bruta + subsidios + cuota del organismo.
- **Ingreso de Seguridad Social por estas ayudas** = cuota del organismo + cuota personal retenida.
- **Coste público consolidado antes de IRPF** = gasto SEPE − las dos cuotas. Entra una sola vez en gasto adicional y renta sujeta al cálculo fiscal. La cuota del organismo queda dentro de las administraciones.
- **Ingreso orientativo de los hogares** = coste consolidado × (1 − tipo de hogar). Ese tipo se usa para la lectura doméstica. El modelo fiscal calcula el IRPF agregado por separado y no vuelve a ingresar esta retención ilustrativa.
- **Salario repuesto** = ayuda bruta / salario de referencia de las horas sin empleo. No mide la pérdida de ingresos de quienes sí se recolocan. Si no hay pérdida, queda sin valor.

## Ejemplo reproducido

Mixto progresivo de partida. En el sector privado se asigna a oficina el 40 % de las horas y se sustituye el 75 % de ellas hasta 2034. Recolocación del 50 %, salario asistido del 125 % y autonomía en 2035. El 60 % puede pasar al trabajo manual, sujeto a las vacantes que quedan con robots entre 2040 y 2045. La sustitución manual llega al 100 %. Son condiciones del ejemplo, no una proyección sobre España ni una lectura de escenarios privados.

| Medida | 2035 | 2050 |
|---|---:|---:|
| Horas sin empleo, en personas equivalentes | 4.053.786 | 17.213.770 |
| Con prestación contributiva | 1.086.618 | 0 |
| Con subsidio por agotamiento | 115.929 | 0 |
| Con subsidio por cotización insuficiente | 4.192 | 0 |
| Con subsidio de mayores de 52 | 345.500 | 1.153.649 |
| Sin estas ayudas | 2.501.547 | 16.060.121 |
| Prestación y subsidios brutos, M€ de 2026 | 19.118,25 | 6.645,02 |
| Gasto del SEPE con cuotas, M€ | 27.312,04 | 12.447,37 |
| Cuota del organismo, M€ | 8.193,79 | 5.802,34 |
| Cuota personal, M€ | 1.285,91 | 0 |
| Coste consolidado antes de IRPF, M€ | 17.832,34 | 6.645,02 |
| Ingreso de hogares con tipo ilustrativo del 15 %, M€ | 15.157,49 | 5.648,27 |
| Salario bruto repuesto | 14,24 % | 0,92 % |
| Nuevo devengo anual en reparto antes de topes, M€ | 71,79 | 37,05 |

Redondeo independiente. Con las mismas horas, el modo por periodos de la 4.5.2 da 21.062,68 M€ brutos en 2035 y cero en 2050. La diferencia cambia de signo. La prestación contributiva depende de bases y límites y las dos vías ordinarias de subsidio vencen. En 2050 persiste la protección de mayores de 52 para parte de quienes aún no se han jubilado. Un descenso del gasto no demuestra una recuperación del empleo.

## Recorrido reproducible en Chrome

Comprobación del 31 de diciembre de 2026 con Chrome 159.0.8154.113 sin interfaz, perfil temporal independiente y compilación local de Vite 6.4.5 en 127.0.0.1. El caso usa la plantilla progresiva inicial. No se consultaron datos del perfil habitual.

1. Abrir la [vista rápida de la prueba](../rapida.html#rapida=4&metodo=actuarial-4.2.60&sistema=progressive&dato=pension&anio=2035&retraso=0&cuota=0&productividad=0&perfil=stages&cobertura=espana&recovery=50&officeShare=40&officeLoss=75&officeYear=2034&autonomy=2035&assistedWage=125&assistedOutput=150&manualAccess=60&manualWage=80&robotStart=2040&robotEnd=2045&robotLoss=100) con la ventana de 320 × 820. La selección corresponde a **Temporal · oficina y robots** y **España · prestaciones y subsidios** en 2035.
2. Esperar al texto de coste consolidado. Comprobar que la página no desborda horizontalmente y que el enlace para escritorio conserva íntegro el fragmento `#rapida=4`.
3. Abrir ese enlace de la consola en 1.440 × 940. Confirmar que el formulario temporal conserva el valor `spain` y un hijo en el perfil con cargas. Pulsar **Calcular y comparar** y cotejar la tabla de 2035.

| Situación | Vista rápida | Consola | Bruto de la consola en M€ de 2026 |
|---|---:|---:|---:|
| Prestación contributiva | 1.086.618 | 1.086.618 | 16.371,56 |
| Subsidio por agotamiento | 115.929 | 115.929 | 732,46 |
| Subsidio por cotización insuficiente | 4.192 | 4.192 | 24,15 |
| Subsidio para mayores de 52 | 345.500 | 345.500 | 1.990,08 |
| Sin cobertura | 2.501.547 | 2.501.547 | 0 |

La vista rápida agrupó 465.621 equivalentes con subsidio. Mostró 19.118 M€ de ayudas brutas frente a 19.118,25 M€ en la consola para 4.053.786 equivalentes sin trabajo. El móvil mostró además 17.832 M€ de coste consolidado antes de IRPF y un 14,2 % de salario repuesto.

El contenido de `localStorage` permaneció idéntico antes y después de cada cálculo. No se registraron errores de página. Este recorrido verifica la interfaz en 2035. Las cifras de 2050 del informe proceden de la prueba del motor.

## Comprobaciones locales

- 26 pruebas superadas en `automation-453.test.mjs`, `automation-452.test.mjs`, `automation-450.test.mjs`, `engine-reference.test.mjs` y `quick-view.test.mjs`. Se repitieron las seis de la 4.5.3 tras corregir la entrada de nuevas generaciones y completar el control de hijos. Se comprueba también la posibilidad de dejar el acceso especial en cero. Sin cambio en las cuatro series ordinarias de referencia.
- Se probó directamente el adaptador del MCP con el progresivo y la nueva opción en 2035 y 2050. Coincidieron los importes y grupos. La referencia al commit y la comprobación por transporte MCP se documentan por separado en el repositorio hermano, en `pensioneslab-mcp/docs/ACEPTACION-4.5.3.md`.
- No se ha modificado la referencia del portal ni se ha publicado el proyecto.
