# Pensiones Lab 4.5.5 · Automatización y ahorro de los hogares

## Cómo reproducir la comparación

En **Automatización y deuda**, elige el calendario por etapas y la cobertura española. En **7 · Hogares de ejemplo** puedes cambiar el ahorro, el gasto y la pensión. Tras calcular, busca **¿Hasta cuándo alcanza el ahorro?**. Selecciona generación, decil y trayectoria. Los botones saltan a los cambios de empleo, ayudas, robots y jubilación. El selector de año y el mapa consultan el resultado sin cambiar el reloj general. Cada casilla abre el detalle de los doce meses y señala el elegido. También se puede elegir año con el teclado y desplegar la tabla.

![Ingresos, esenciales, dos saldos, falta acumulada y cobertura mensual](COBERTURA-HOGAR-4.5.5.png)

La línea gris de puntos compara el saldo del mismo perfil en el otro recorrido. La primera escala muestra euros mensuales medios y la segunda euros acumulados, todos con poder de compra de 2026. La línea roja acumula los gastos esenciales que quedaron sin cubrir según el calendario. No representa una deuda contraída. Que los ingresos vuelvan a subir puede detener la acumulación sin reparar el consumo perdido.

## Seis cambios

### 1 · Qué se había cotizado al perder el puesto

El [seguimiento agregado](../src/domain/spanish-tracker.js) y los [ejemplos de hogar](../src/domain/automation-households.js) separan los antecedentes anteriores a 2027 de los meses posteriores trabajados antes del primer desplazamiento. Un grupo nuevo de horas sustituidas incorpora el trabajo previo desde la entrada laboral. Quien se incorpora a un grupo ya desplazado empieza sin heredar los derechos de otra persona. Al volver a perder un puesto se conserva su historial, incluidos los meses ya consumidos. Se mantienen los calendarios de 30 días y el límite de 72 meses utilizables para una nueva prestación.

El ejemplo de 2010 que se incorpora en 2032 y pierde el puesto manual en 2040 trabaja ocho años. Tiene 96 meses trabajados y 72 utilizables en la ventana de desempleo. No procede presentarlo también como alguien sin cotización. Las etiquetas separan los meses al desplazarse de los anteriores a 2027. Se agrupan las trayectorias equivalentes. Las medias agregadas siguen ponderadas por el modelo, nunca por el número de ejemplos visibles.

### 2 · Qué se sabe cuando faltan datos

Los años anteriores a la incorporación quedan fuera de los meses esperados. Una laguna posterior corta la cadena de caja. Se informa del último cierre, el primer año ausente, los meses observados y los esperados. El informe conserva los subtotales observados y exporta `null` en la falta total y el número total de meses con falta si el recorrido quedó incompleto. Los sucesos ya observados conservan su fecha. Si aún no ocurrieron, la fecha queda indeterminada. Se interrumpe el dibujo en los huecos.

Como prueba de límite, pedir la pensión a los 50 años en el ejemplo de 1990 deja de encontrar pensionistas de esa generación en 2040. Quedan 156 meses con saldo de 528 esperados. La caja que haya después no se reconstruye sumando ceros. Los márgenes anuales y sus diferencias se refieren a los años observados y comparables.

### 3 · Cuánto dura volver al trabajo

El perfil por etapas compara el empleo asistido por IA, el paso a otra tarea manual y el trabajo manual de origen. Se ensayan tres posiciones en el orden de sustitución de tareas manuales según la fracción de robots realmente desplegada. La salida temprana sucede al empezar la sustitución, la intermedia al alcanzar el 50 % y la tardía al 100 %. Si no se alcanza un umbral, ese motivo de pérdida no se activa. La fecha, los salarios, el acceso, la espera, la duración y la disponibilidad de trabajo siguen siendo supuestos.

Con una espera positiva se añade la posibilidad de encontrar un segundo puesto manual si se perdió el primero y aún hay tareas disponibles. Cero desactiva esta variante. Cada empleo remunerado genera meses y puede abrir o reanudar derechos. Las variantes son ejemplos condicionados. No crean vacantes ni alteran la nómina nacional.

### 4 · Qué pensión se imputa al hogar

Se mantiene de partida la media efectivamente pagada a la generación. El [cálculo por carrera](../src/domain/automation-career.js) permite comparar esa media con una estimación si se admite el derecho, o aplicar un filtro ilustrativo al reparto contributivo. El historial anterior a 2027 se puede indicar en meses. El valor −1 usa el perfil, siempre limitado por la edad de entrada.

Se prorratean los derechos previos por la fracción de meses iniciales. Para los pilares posteriores se ponderan los importes pagados a la generación según las aportaciones de la trayectoria y las de referencia. Se distinguen reparto nuevo, créditos nocionales y pensión financiada con capital. Las bases protegidas cuentan para reparto, sin duplicar meses en empleos compatibles. El capital atribuido antes del retiro es una aproximación proporcional. No se suma al ahorro que paga facturas.

El filtro usa 180 meses en total y 24 en los últimos 180. Si no se cumple, la opción restrictiva excluye únicamente el reparto convencional. El complemento opcional, cero de partida, cubre la distancia entre la suma de pilares y un objetivo bruto si se supera el filtro y se cobra reparto. El ensayo no comprueba todos los requisitos, rentas, residencia, jubilaciones especiales ni bases de una vida real. No liquida prestaciones legales ni altera el presupuesto estatal al elegir una variante individual. Referencias de alcance en los [artículos 205](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#a205) y [59 de la LGSS](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#a59).

### 5 · Cuánto compra el ahorro

El [libro mensual del hogar](../src/domain/automation-savings.js) conserva el supuesto anterior de poder adquisitivo constante y permite elegir efectivo sin remuneración, depósito o inversión. En las variantes nominales, el factor mensual es `[(1 + rendimiento nominal neto anual) / (índice actual / índice anterior)]^(1/12)`, con el rendimiento en tanto por uno. En efectivo el rendimiento nominal es cero. En inversión se puede aplicar una pérdida extraordinaria sobre el saldo al inicio del año elegido, una sola vez. No se aplica a los ingresos posteriores.

Los esenciales pueden seguir un total o cinco partidas con cambios reales independientes desde 2027. Vivienda, alimentación, energía, transporte y otros sustituyen al total. Se descuenta el gasto esencial y se ahorra la fracción elegida del excedente. El resto figura como otros gastos. Se verifica cada mes la igualdad

**Cierre = apertura + ajuste real + ingresos netos − esenciales − otros gastos + importe sin cubrir.**

La primera retirada, el primer agotamiento y el primer gasto sin cubrir pueden ocurrir en meses distintos. El gasto vence el 15. Se puede cobrar el 1, cobrar el 28 con vencimiento estricto o aplazar hasta el 28 la parte que se pueda pagar ese día. En el caso estricto, el cobro posterior queda disponible sin rehacer la compra perdida. No se presupone crédito, impago con intereses ni préstamo familiar.

### 6 · Qué indica el mapa

| Color | Interpretación del mes |
|---|---|
| Verde | Se cubre sin retirar ahorro. |
| Azul | Se repone un anticipo o se resuelve un aplazamiento al cobrar. |
| Amarillo | Hay retirada neta y se conserva la reserva elegida. |
| Naranja | La retirada deja menos meses de esenciales que el umbral, inicialmente tres. |
| Rojo | Queda un gasto sin cubrir al vencimiento aplicable. |
| Gris | No hay saldo observable, incluida la etapa anterior a la entrada. |

Si coinciden señales se muestra primero la falta, después el uso neto de ahorro y después el desfase resuelto. Las cantidades y los movimientos se consultan en la tabla. El mapa tiene 44 columnas de 2027 a 2070 y doce filas. El informe exportado conserva los códigos mensuales de los tres calendarios cuando hay saldo observable, los supuestos y los movimientos anuales con la versión `automatizacion-4.5.5`.

## Caso reproducible y alcance

[Escenario de prueba del sistema progresivo en la vista rápida](../rapida.html#rapida=4&metodo=actuarial-4.2.60&sistema=progressive&dato=pension&anio=2035&retraso=0&cuota=0&productividad=0&perfil=stages&cobertura=espana&recovery=50&officeShare=40&officeLoss=75&officeYear=2034&autonomy=2035&assistedWage=125&assistedOutput=150&manualAccess=60&manualWage=80&robotStart=2040&robotEnd=2045&robotLoss=100). Oficina supone el 40 % de las horas privadas. Se sustituye el 75 % de esas tareas hasta 2034. Se recoloca el 50 % de las horas desplazadas. Salario con IA del 125 % y productividad del 150 % hasta la autonomía en 2035. Acceso a trabajo manual del 60 %, salario del 80 % y robots del 0 al 100 % del segmento manual entre 2040 y 2045. Se usan los demás supuestos de partida y la cobertura española.

| Medida en 2035 | [4.5.4](AUTOMATIZACION-4.5.4.md) | 4.5.5 |
|---|---:|---:|
| Sin estas ayudas, equivalentes mensuales | 2.497.069 | 2.173.130 |
| Ayudas brutas anuales, M€ de 2026 | 19.190,41 | 23.140,84 |
| Coste consolidado antes de IRPF, M€ de 2026 | 17.904,50 | 21.527,62 |

La corrección del historial cambia quién puede cobrar y durante cuánto tiempo. En 2035 se obtienen 1.429.876 equivalentes mensuales con prestación y 450.780 con subsidio. Los gastos brutos aumentan 3.950,43 M€ frente al ejemplo anterior. Al consolidar se descuentan las cuotas correspondientes. La calibración de partida sigue siendo la de la 4.5.4. Las nuevas opciones de caja, pensión individual y segundo puesto son ilustrativas y no causan esta variación agregada.

### Cuándo aparece la primera falta

Ejemplo de 1990, decil salarial 5, 36 meses previos, sin cargas ni subsidio, 24.000 € iniciales, gasto mensual de 1.200 €, ahorro del 50 % del excedente, poder adquisitivo constante, cobro antes del gasto y pensión media generacional. Sin segundo puesto.

| Trabajo recuperado | Primera falta | Meses con falta hasta 2070 | Gasto sin cubrir en € de 2026 |
|---|---:|---:|---:|
| IA hasta la autonomía, sin paso manual | 02/2042 | 155 | 185.421 |
| Paso manual y sustitución temprana | 03/2048 | 82 | 97.956 |
| Paso manual y sustitución intermedia | 09/2050 | 52 | 62.364 |
| Paso manual y sustitución tardía | 06/2054 | 7 | 7.666 |

En el primer recorrido, el empleo asistido permite cerrar 2035 con 77.112 € de ahorro frente a 62.805 € sin automatización, aunque ya se retiran 3.333 € en ese año. En febrero de 2042 los 578,83 € disponibles dejan 621,17 € sin cubrir. La pensión media desde 2055 frena la acumulación de faltas. Con esa carrera el ejemplo solo registra 156 meses cotizados, incluidos 24 protegidos. Usar la media y estimar la pensión por carrera son hipótesis con consecuencias distintas. El momento en que se agota el ahorro depende también del gasto, los precios y las condiciones de cobro. No se asigna a estas trayectorias una frecuencia real ni se deduce una fecha de crisis general.

## Comprobación en Chrome y contraste con el motor

En Chrome 159.0.8154.113, el paso de la vista rápida a la consola conservó el escenario de la URL. En 2035 se vieron las mismas 1.429.876 personas equivalentes con prestación, 450.780 con subsidio y 2.173.130 sin cobertura. El desglose de la consola mostró 142.292 subsidios por agotamiento y 308.488 de mayores de 52, sin subsidios por cotización insuficiente ese año.

La [captura del ejemplo](COBERTURA-HOGAR-4.5.5.png) muestra la primera retirada en enero de 2035. Al pulsar la casilla de febrero de 2042 se abrió la tabla con doce mensualidades. La fila seleccionada mostró 578,83 € de saldo inicial, 0 € de ingresos, 1.200 € de gasto, 621,17 € sin cubrir y 0 € de saldo final. Coincidieron con el motor la primera falta, los 155 meses y los 185.421 € acumulados. Los recorridos manuales de la tabla anterior se calcularon en el motor. La prueba de Chrome se centró en el ejemplo asistido y en el cambio a la generación de 2010.

## Comprobaciones locales

- Vite 6.4.5 compiló la aplicación en una carpeta temporal. Chrome 159.0.8154.113 en un perfil aislado abrió la vista rápida a 320 × 820 y pasó a la consola a 1.440 × 940. Se comprobó que las cifras de cobertura coinciden y que las opciones de cesta, inversión y filtro de carrera activan los campos pertinentes.
- Se comprobaron las 528 casillas y el detalle de febrero de 2042, los hitos, las tres reglas de vencimiento, el control y la selección por teclado hasta 2070. La generación de 2010 del decil 2 en su primer recorrido agotó el saldo en agosto de 2033 y tuvo la primera falta en septiembre. El año general siguió en 2035. El almacenamiento local del perfil temporal quedó idéntico tras el cierre y no se abrieron ajustes ni escenarios del perfil habitual.
- La [prueba específica](../tests/automation-455.test.mjs) cubre los rendimientos, la pérdida única, la cesta, la caja al vencimiento, las lagunas, el historial, los puestos manuales, el cálculo de la pensión, la conciliación mensual y la inmutabilidad de las entradas. Un caso parcial detectó una escala sin valor numérico. La gráfica ahora descarta valores ausentes al calcular sus ejes.
- Se comprobaron los 42 casos de `automation-450` a `automation-455`, `quick-view` y `engine-reference`. El último recorrido conjunto dejó 41 correctos y una expectativa antigua. Se revisó el caso de equipos que tardan un año en instalarse. Sin cotización a finales de 2026, veinte puestos se mantienen durante 2027 y se pierden en 2028. El año trabajado da cuatro meses de prestación por puesto en el ensayo. Se corrigió la prueba que esperaba cero y se verificó además que la primera pérdida no cuenta como recaída. La repetición de ese bloque pasó los siete casos. Las cuatro trayectorias ordinarias de 2026 a 2070 conservan las cifras de referencia.
- Sin migraciones, cambios en el empaquetador ni despliegue. La referencia del MCP se actualiza por separado al consolidar la versión.
