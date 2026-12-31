# Decisiones

## PL-4.5.5 · Del primer empleo al ahorro en la jubilación

El [ensayo 4.5.5](AUTOMATIZACION-4.5.5.md) distingue los antecedentes a cierre de 2026 de los meses trabajados hasta la primera sustitución. La corrección afecta a la cobertura agregada española. El segundo empleo manual, la pensión por carrera, el tratamiento del ahorro y las partidas del gasto son variantes temporales del hogar. Se conserva de partida la pensión media generacional, el gasto total y el poder adquisitivo constante. Se separan anticipo, aplazamiento y falta efectiva. Una laguna de caja impide afirmar un total. El mapa y las tablas proceden del mismo recorrido mensual. Las variantes individuales no se extrapolan al Estado. Se mantienen los escenarios y las referencias del motor ordinario.

## PL-4.5.4 · Trayectorias laborales y liquidez

El [ensayo 4.5.4](AUTOMATIZACION-4.5.4.md) separa puestos remunerados, tiempo de trabajo, historial de cotización, búsqueda de empleo y registro administrativo. La carrera sigue al grupo cuando se retiran los equipos. El complemento de apoyo a ocupados se suma una vez al gasto incremental. El hogar arrastra su ahorro desde la primera observación y distingue desfase de cobros y carencia efectiva. El mapa de 528 meses compara ejemplos condicionales. Las entradas nuevas son temporales. Se versionan los datos del ensayo y el informe, sin migrar escenarios. El motor ordinario y su base conservan la referencia de resultados, verificada con las cuatro trayectorias. No se altera la biblioteca ni el empaquetador.

## PL-4.5.3 · Protección por desempleo en España

El [ensayo español](AUTOMATIZACION-4.5.3.md) queda aislado del escenario ordinario. La exposición por generación solo se recoge en el control de esta modalidad. El ensayo traslada la protección a la fracción de reparto, con una cuenta separada del gasto y las cuotas. La calibración específica PRD y EFPA y el enlace rápido 4 tienen identidad propia. Las entradas antiguas y los modos uniforme y por periodos conservan su cálculo. Se mantiene la referencia del motor ordinario de 2026–2070 y su fichero de resultados porque no cambian su base ni sus reglas. Se contrasta el nuevo ensayo en `tests/automation-453.test.mjs`.

## PL-4.5.2 · El agotamiento de las ayudas por automatización

El ensayo permite escoger entre la ayuda uniforme anterior y una cobertura por periodos de desempleo. Se separan prestación contributiva, subsidio y falta de cobertura. Los plazos, cuantías y tasas de acceso son hipótesis visibles. La pérdida de una recolocación vuelve a iniciar el periodo solo para los afectados. En el cálculo fiscal se cuentan los perceptores y en el laboral todos los desplazados sin empleo. El pago por retraso de jubilación queda fuera del desglose.

La opción vive en el ensayo temporal y el enlace móvil v3. Se mantiene la configuración ordinaria, los enlaces v1 y v2, la calibración y el formato de los escenarios. No se regeneran las referencias de `actuarial-4.2.60` porque se reproducen sin cambios. [Hipótesis, cuentas y comprobación en Chrome](AUTOMATIZACION-4.5.2.md).

## PL-4.5.1 · Empleo temporal, tensión anual y financiación

La automatización móvil parte de cero. Se puede explorar una senda ordinaria o un ensayo temporal con prima por asistencia, autonomía y salida manual. Son hipótesis editables de horas de trabajo. Se separan las señales fiscales anuales del umbral de pensión y del veredicto histórico. Un hueco corta la racha. Mercado en 2035 y obsolescencia de contraste en 2039. La reposición anticipada y la comprobación de caja son opciones independientes. El seguimiento de hogares distingue la restitución del empleo de una nueva contratación.

No cambian los importes de partida, la referencia actuarial, la calibración, las preferencias ni el esquema guardado. Se conserva el enlace v1 y se exige revisión o ensayo temporal en el v2. [Método, ejemplos y comprobación local](AUTOMATIZACION-4.5.1.md).

## PL-4.5.0 · Del equipo al hogar

Se incorporan el calendario efectivo por sector, equipos instalados opcionales, separación de caja y resultado, atribución del rendimiento, hogares emparejados, longevidad en carreras y pruebas combinadas. Se conservan el modo anual, el estado 55 y el motor nacional actuarial-4.2.60. Los nuevos controles toman la 4.4.3 como punto de partida y preservan los históricos y la referencia económica. El contraste externo se reconstruyó sin diferencias numéricas. [Método, limitaciones y comprobaciones](AUTOMATIZACION-4.5.0.md).

## PL-4.4.3 · Automatización, deuda y límites de la comparación

Partida local `8237a01`. El ensayo pasa a `automatizacion-4.4.3`. [Guía, fórmulas y límites](AUTOMATIZACION-4.4.3.md) · [Ejemplo reproducible](ejemplo-ensayo-4.4.3.json). Se mantienen los ajustes y el formato de la biblioteca. Las palancas nuevas duran solo mientras esté abierto el ensayo.

1. El fondo conserva su rentabilidad ordinaria. La bonificación por IA de la 4.4.2 queda como hipótesis opcional. Se mide su efecto sobre rendimiento, patrimonio y pensión frente a la misma trayectoria sin bonificación. El contraste con el flujo privado disponible no atribuye derechos sobre ese dinero.
2. La señal de caja de la Mesa 006 conserva los tres años exigidos. Se identifican las rachas de uno o dos años abiertas al cierre y se mide aparte si la deuda en años de ingresos deja de subir en los tres cambios finales.
3. Se contrasta la pendiente de la prima europea, con el 100 % como punto de partida. Se detallan los componentes del cupón, el efecto del suelo y los años en que se extrapola o se alcanza el tope.
4. Cada contrato tiene su propio control sin automatización. Se separan los cambios de deuda debidos al contrato, a la automatización y al recargo sobre el neto, conciliando primario, indexación, intereses y caja.
5. El cambio anunciado mantiene la anticipación en la cláusula de cierre del MEI. El sobrevenido respeta las decisiones anteriores al arranque y sus subidas pendientes. Las nuevas evaluaciones ya incorporan el cambio.
6. La operación y la inversión se calculan inicialmente sobre la producción realizada en ambos sectores. Se puede ensayar inversión comprometida sobre capacidad prevista o reproducir las bases de la 4.4.2.

### Comprobaciones locales de la 4.4.3

- 32 de 32 pruebas superadas en `automation-lab`, `automation-441`, `automation-442`, `automation-443`, `engine-reference` y `closing-clause`. Compilación Vite correcta en una carpeta temporal. Se conserva `actuarial-4.2.60` porque los cambios del ensayo dejan intactos los siete indicadores ordinarios en cuatro sistemas y 45 ejercicios. No se regeneró `tests/fixtures/engine-reference-4.2.60.json` (objeto `cf7f9586a31843222550be9771df82be296af913`).
- El ejemplo de la 4.4.1 con conversión produjo 1.440 filas de 112 columnas, incluidas 360 de control sin automatización. Se verificaron los emparejamientos por contrato, la ausencia de valores no finitos y la conciliación de deuda con una tolerancia de 0,20 €.
- En el ejemplo de la 4.4.3, el 70,73 % del excedente neto positivo evita completar la señal hasta 2070, con tensión pendiente desde 2069. El 76,73 % evita que la deuda en años de ingresos suba en cualquiera de los tres cambios finales y el 92,12 % equilibra 2046 tras recalcular intereses. Se comprobó que una centésima de punto menos falla en cada objetivo. Son resultados condicionados a este ensayo.

### Chrome local · 4.4.3

Se abrió la compilación local con Chrome 159.0.8154.113 en modo sin interfaz, a 1366 × 768 y con perfil temporal. Se guardó un escenario ficticio con el reloj en 2046. El perfil habitual quedó fuera de la prueba.

**Recorrido en Automatización y deuda**

1. Con los supuestos del [ejemplo](ejemplo-ensayo-4.4.3.json) se comprobaron los umbrales de captación. El primero conserva el aviso de tensión pendiente desde 2069.
2. Se eligió una pendiente europea del 75 %, se convirtió el 50 % de la deuda heredada a principal indexado conservando el cupón y se seleccionaron nuevas emisiones indexadas. Se comprobaron cuatro pendientes y cuatro contratos. Empleo, producción, fondos y pensiones coincidieron entre contratos.
3. Se consultó 2070 y se probaron el cambio sobrevenido desde 2040, la inversión comprometida del 20 % y la bonificación anterior. En la búsqueda de producción se comprobó el inicio y la cancelación. No se repitió el barrido completo en Chrome.
4. Al cerrar el diálogo con Escape, el reloj seguía en 2046. Todas las claves y valores de `localStorage` coincidían con los de antes de abrirlo, incluido el escenario guardado. No hubo errores de página en el recorrido completado.

**Deuda observada en el paso 2**

| Caso en 2046 | Deuda en miles de millones de euros de 2026 |
| --- | ---: |
| Referencia nominal sin automatización | 2.610,89 |
| Contrato elegido sin automatización | 2.722,38 |
| Mismo contrato con automatización y sin recargo | 5.067,32 |
| Mismo contrato con automatización y recargo del 50 % sobre el excedente neto positivo | 3.164,68 |

Son cuatro alternativas para el mismo año. El [desglose de deuda](AUTOMATIZACION-4.4.3.md#4-de-dónde-procede-cada-cambio-de-deuda) explica el orden de la comparación.

## PL-4.4.2 · Excedente privado, captación y contratos de deuda

Partida local `9f5eeb7`. El ensayo pasa a `automatizacion-4.4.2`. [Guía, ecuaciones y ejemplos](AUTOMATIZACION-4.4.2.md) · [Ajustes de prueba](ejemplo-ensayo-4.4.2.json). La conversión empieza en el 0 % y la nueva emisión de referencia sigue siendo nominal con suelo cero desactivable. El canje y los recargos siguen siendo hipótesis. No se selecciona una alternativa ganadora.

1. El ensayo usa el cambio del excedente privado frente al control anual en Sociedades y en las aproximaciones de renta de capital. Antes, el ahorro de nómina pública podía convertirse en beneficio privado. Se comparten la fórmula del residuo y las remuneraciones con cargas. Se mantiene la comprobación agregada de las rentas.
2. La captación constante se estima volviendo a liquidar solo el Tesoro. Se separan el saldo anual con intereses iniciales, el recalculado y la ausencia de tensión sostenida hasta 2070.
3. Se aísla el efecto de indexar deuda anterior del de eliminar el cupón. El cálculo del tenedor descuenta el cupón efectivo y solo reconoce principal amortizado. Las emisiones nuevas se eligen por separado.
4. Se muestran intereses, coste con ajuste y financiación bruta por 100 € ingresados, junto con la deuda en años de ingresos y su cambio anual. Se mantiene la regla de caja de la Mesa 006.
5. Cada recargo conserva el flujo privado con signo y mide qué parte del déficit se añade por el impuesto. El cálculo no fuerza el cierre privado ni altera la inversión para obtener un resultado.
6. La búsqueda comparte las observaciones de los cinco objetivos de producción, acota los cruces e informa de retrocesos. Se distinguen las claves de cálculo de las cohortes y de las condiciones financieras. El CSV identifica cada contrato y toma la factura de intereses de su propio caso sin recargo.

### Comprobaciones locales de la 4.4.2

- 16 pruebas superadas en `automation-lab`, `automation-441`, `automation-442` y `engine-reference`. Cubren el caso exclusivamente público, los dos lados de cada umbral de captación, el flujo privado negativo, un éxito aislado en 112 % hallado por otro objetivo, canjes y recompras, cierre del nominal y prestaciones.
- Se actualizaron los controles del ensayo anterior porque el cambio de remuneración pública y producción sectorial también importa con transmisión de ganancias salariales y deflación. En el caso con recargo del 50 % sobre el neto, el primario de 2046 es negativo al 124 % de producción por tarea y positivo al 125 %. Sin suelo y con precios al −4 %, los intereses nominales por 100 € ingresados son −6,46775 y la deuda con emisión indexada equivale a 8,57102 años de ingresos. Son resultados de las pruebas, sin objetivos fijados en las fórmulas.
- Fuera del ensayo se conserva `actuarial-4.2.60`. Los siete indicadores ordinarios coinciden con la referencia en los cuatro sistemas y los 45 ejercicios. No se regeneró `tests/fixtures/engine-reference-4.2.60.json` (objeto `cf7f9586a31843222550be9771df82be296af913`). No hay migración de ajustes ni de biblioteca.
- El simulador de línea de comandos aceptó `docs/ejemplo-ensayo-4.4.1.json` con los valores por defecto para los nuevos campos. Produjo 1.125 filas de 77 columnas. Se cotejó `full` en los ocho contratos de 2046 con recargo cero. Compilación en carpeta temporal.

### Comprobación en Chrome de la 4.4.2

Chrome 159.0.8154.113 en perfil desechable, consola local compilada, ventana de 1366 × 768. Se fijó 2046, se guardó un escenario ficticio y se tomó una copia de todas las claves y valores del almacenamiento local.

- Con los supuestos del ejemplo se vio un 131,50 % en la foto fija y un primer tipo observado del 92,12 % para el saldo recalculado. Para evitar la señal hasta 2070 el cruce apareció en el 70,73 %.
- Se cambió a conversión del 50 % con principal indexado y tipo original y a emisión nueva indexada. La tabla comparó cuatro contratos y el detalle mostró trece sendas. Los dos tipos pasaron al 85,86 % y al 59,11 % respectivamente. La tabla de empleo, pensiones y producción permaneció idéntica.
- Se consultó 2070, se inició y canceló la búsqueda de producción y se cerró con Escape. El año de la consola seguía en 2046 y el almacenamiento completo coincidía con la copia inicial. Sin errores de página.

#### Búsqueda completa de producción en Chrome

En una segunda sesión aislada de Chrome 159.0.8154.113 se dejó terminar **Buscar la producción necesaria por tarea** en 2046 con los [ajustes del ejemplo](ejemplo-ensayo-4.4.2.json). Se mantuvo el recargo del 50 % sobre el excedente neto positivo, con deuda heredada sin convertir y emisión nominal. La búsqueda tardó 172 segundos en esta ejecución local.

| Objetivo | Último valor probado por debajo que falla | Primer valor observado que cumple |
| --- | ---: | ---: |
| Recuperar el saldo primario de referencia en 2046 | 1,10 × | 1,11 × |
| Equilibrar el saldo primario de 2046 | 1,24 × | 1,25 × |
| Cubrir los intereses de partida en 2046 | 1,60 × | 1,61 × |
| Equilibrar el saldo de 2046 con intereses recalculados | 1,38 × | 1,39 × |
| Evitar tensión sostenida hasta 2070 | 1,18 × | 1,19 × |

La unidad es la producción de la tarea sustituida. En este ejemplo se omiten los costes de operación e inversión, por lo que las columnas bruta y neta coinciden. No se observaron retrocesos en los puntos probados. El sondeo acota cruces con una resolución de 0,01 × y puede omitir intervalos estrechos.

Al consultar 2070 se ocultó la tabla de 2046. Al volver a 2046 se recuperaron las cinco filas idénticas. Se cotejaron todas las claves y valores de `localStorage` con la copia tomada al guardar el escenario ficticio, tanto antes de cerrar el diálogo como después de salir con Escape. Coincidieron en ambas comprobaciones. La consola conservó el año 2046 y no se registraron errores de página. La prueba no accedió al perfil habitual.

## PL-4.4.1 · Deuda heredada, suelo y rendimiento neto

Partida consolidada en `ac24f4d` con vista rápida y ensayo 4.4.0. El método experimental pasa a `automatizacion-4.4.1`. Los ajustes viven en el diálogo y en el fichero independiente de la línea de comandos. Se conservan el almacén, la biblioteca, la vista móvil, el motor ordinario y su método `actuarial-4.2.60`. [Guía de supuestos y comandos](AUTOMATIZACION-4.4.1.md) · [Cuatro años y cuatro sendas de precios](MESA-029-4.4.1.md) · [CSV](MESA-029-4.4.1.csv).

- **Conversión experimental.** La Mesa 029 sigue abierta. Se ofrece un contraste a la par al abrir el ejercicio inicial, con el 0 % convertido de partida, índice general completo y cupón real cero. Una fracción común porque el registro de vencimientos no observa residencia. Se informan por separado actualización de principal, cupones perdidos y diferencia de principal al vencimiento o recompra. Los menores cobros son un apunte del tenedor, sin otra entrada en el presupuesto. Se mantienen las restricciones sobre fondos cautivos, canjes ordinarios, 1985 y ausencia de base salarial.
- **Suelo experimental.** Mínimo nominal esperado por plazo del 0 % de partida, desactivable. Para emisión indexada incluye la actualización esperada del principal. El Tesoro liquida el cupón medio y cada lote conserva el suyo. El contrato anterior sin convertir permanece fijo. El cupón de la parte heredada convertida es independiente del suelo. Se conserva la señal de la Mesa 006. Se muestran juntas ambas medidas y se avisa cuando divergen frente al año anterior.
- **Rendimiento experimental.** Bisección compartida para los tres objetivos anuales y la tensión hasta 2070, en escalones de un punto de producción bruta. Se reutiliza el control sin automatizar. La búsqueda se lanza aparte porque exige nuevas simulaciones de cohortes. La interfaz indica la equivalencia del techo sectorial sobre las horas totales de cada año. La línea de comandos admite `--ensayo` y `--umbrales`. Los supuestos quedan pendientes de validación.
- **Resultado que corrige la lectura inicial.** No se cumple la expectativa de equilibrio primario entre 1 y 1,25 veces. Para 2046, recargo del 50 % y costes cero, a 1,25 × se necesita el 50,4513745 % y faltan 2.127 millones. El redondeo de la tabla anterior ocultaba el déficit. A 1,26 × se necesita el 49,6789100 % y sobran 1.529 millones. Con el 20 % de costes, el primer escalón que cubre el primario es 1,60 × bruto y 1,28 × neto. Para cada uno de los ocho umbrales de la tabla se verificó que el escalón anterior falla. Se conserva la diferencia entre equilibrar y evitar tensión.

### Comprobaciones locales de la 4.4.1

- Las 12 pruebas de `tests/automation-441.test.mjs` (4), `tests/automation-lab.test.mjs` (3) y `tests/engine-reference.test.mjs` (5) pasaron. Se ajustó la comparación antigua con el motor ordinario para apagar expresamente el suelo adicional y se repitió solo ese fichero. Los casos incluyen el principal de 300 con pagos de 60 o 180, indexación en ambos sentidos, cupón perdido y recompra, deflación del 4 %, tipos reales de emisión, control reutilizado y el umbral redondeado.
- La referencia ordinaria anual de reparto, nocionales, progresivo y mixto gradual coincide en los siete indicadores para 2026–2070. El objeto Git de `tests/fixtures/engine-reference-4.2.60.json` sigue siendo `cf7f9586a31843222550be9771df82be296af913`. Indicadores de control de las reglas de hoy y la automatización ordinaria de 2 puntos sin recolocación, 2049 y 2035.
- Se conservaron en una carpeta temporal las simulaciones previas de la 4.4.0 para el caso activo y los cuatro supuestos de precios. Al desactivar conversión y suelo, se reprodujeron el año de tensión y las series de intereses, deuda, saldo primario, carga y años de ingresos de las siete alternativas. La comparación de 128 observaciones incluye las emisiones nominal e indexada, sin suelo, con suelo y con conversión al 50 o al 100 %. Se verificó el cierre del principal en cada ejercicio.
- `npm run sim` con [el ejemplo](ejemplo-ensayo-4.4.1.json) produjo 585 filas, correspondientes a 13 trayectorias de 45 años. Las cifras de 2046 coincidieron con las del ensayo.

### Comprobación en Chrome de la 4.4.1

Se probó la compilación temporal de Vite en `/pensioneslab/consola.html` con Chrome 159.0.8154.113 de escritorio, automatizado sin interfaz visible, en español y a 1366 × 768. Se utilizó un perfil desechable. El perfil habitual y la biblioteca real quedaron fuera de la prueba.

1. Se eligió 2046, se guardó un escenario ficticio y se tomó una copia de todas las claves y valores de `localStorage` antes de abrir «Automatización y deuda».
2. Con la [rampa del ejemplo](ejemplo-ensayo-4.4.1.json), precios al −4 % por costes, sin recolocación ni recargo, suelo del 0 % y conversión al 50 %, se mostraron seis tablas y trece trayectorias. Se comprobó la equivalencia de horas para 2046. En emisión nominal, la fila sin conversión mostró 9,87 años de ingresos. En la variante convertida los tenedores cobraban 14,01 mil millones de euros de 2026 menos ese año, cifra compatible con el [CSV de contraste](MESA-029-4.4.1.csv).
3. Al desactivar el suelo y devolver la conversión al 0 %, se retiraron las tablas del cálculo anterior. Tras recalcular se mostraron cinco tablas y siete trayectorias. La emisión nominal volvió a −6,53 € de intereses por cada 100 € de ingresos y 8,39 años de ingresos. Apareció el aviso de movimientos opuestos. La tabla de empleo, pensiones y producción coincidió íntegramente con la anterior.
4. Se consultó 2070, se inició y canceló la búsqueda de rendimientos y se cerró el diálogo con Escape. La consola seguía en 2046. Todas las claves y valores de `localStorage` coincidieron con la copia inicial, incluido el escenario guardado. No se registraron excepciones de página.

La prueba en Chrome cubrió el inicio y la cancelación de la búsqueda. Los cuatro umbrales completos se calcularon en Node. La comprobación fue local, sin publicación ni despliegue.

## PL-4.4.0 · Automatización y deuda

La barra de la consola abre [un experimento temporal](AUTOMATIZACION-4.4.0.md) basado en el motor de cohortes de Pensiones Lab. Se separan empleo público y privado, recolocación y condiciones del nuevo empleo, fiscalidad, excedente, inflación y contratos de deuda. La referencia comparte precios y demanda. Sobre la trayectoria automatizada se cruzan tres reglas fiscales y dos contratos de emisión. La comparación conserva las hipótesis físicas y deja a la vista porcentajes inviables, pérdidas y años sin señal de tensión.

La versión de aplicación pasa de 4.3.0 a 4.4.0. El método experimental `automatizacion-4.4.0` solo se activa en el diálogo. Los puntos de entrada ordinarios conservan el método `actuarial-4.2.60`, la referencia `tests/fixtures/engine-reference-4.2.60.json` y los contratos de almacenamiento e intercambio. Se ha comprobado la referencia original sin regenerarla porque el experimento no debe alterar ninguna trayectoria ordinaria. Tampoco se ha cambiado la vista rápida ni la separación con Demarquía Lab.

### Comprobaciones locales de la 4.4.0

- Las 42 pruebas dirigidas de la 4.4.0 se reparten entre `tests/engine-reference.test.mjs` (5), `tests/quick-view.test.mjs` (4), `tests/import-review.test.mjs` (30) y `tests/automation-lab.test.mjs` (3). Para reproducirlas sobre `ac24f4d`, ejecutar `node --test tests/engine-reference.test.mjs tests/quick-view.test.mjs tests/import-review.test.mjs tests/automation-lab.test.mjs`. Tras afinar el ajuste de principal se repitió solo el último fichero. Las comprobaciones de la referencia cubren año a año las pensiones, deuda, fondos, brecha e intereses de los sistemas y las mezclas.
- La prueba de transición progresiva combina descenso de precios del 1 % anual, techo privado del 100 %, público del 10 %, recolocación cero y recargo del 50 %. Llega a 2070 con empleo público. Se comprobaron los ingresos incrementales, el suelo legal de revalorización, la identidad de deuda y caja por ejercicio, la primera actualización del principal y la equivalencia sin impuesto ni indexación. Se rechaza el caso sin base salarial. El ajuste se calcula directamente sobre el principal elegible. En las cifras extremas se usa el margen de redondeo de 64 épsilon de máquina sobre la escala monetaria, como el Tesoro.
- Compilación Vite en directorio temporal y Chrome 159 de escritorio en modo sin interfaz, con un perfil desechable y sin leer el perfil habitual. Se guardó un escenario ficticio en 2046. Se probaron una rampa de 2 puntos anuales hasta el 45 % privado, 75 % de recolocación con un año de espera y doce de contrato, 70 % de salario, 100 % de productividad, precios al −1 % y volumen al −3 %. Se comprobaron las cinco tablas y las siete trayectorias. Al pasar del 50 al 20 % de recargo cambió la tabla fiscal y se mantuvo idéntica la de empleo, pensiones y producción. Se consultó 2070 y se cerró con Escape. El año de la consola siguió en 2046 y todas las entradas de almacenamiento local coincidieron con las de antes de abrir. Sin errores de página.
- Son comprobaciones contables y de funcionamiento. Los supuestos del experimento siguen pendientes de contraste empírico. Sin publicación, envío a GitHub ni intercambio de escenarios reales.

## PL-4.3.0 · Vista rápida para teléfonos

La portada ofrece una entrada independiente en [rapida.html](../rapida.html). Destaca la vista rápida hasta 860 px y la consola por encima de ese ancho. Ambas rutas siguen disponibles. La portada no carga el motor y mantiene el envío de los enlaces antiguos `#escenario=` a la consola.

### Comparación y alcance

- La versión de la aplicación sube a 4.3.0 sobre `16c2962`. Se mantienen el método `actuarial-4.2.60`, la calibración, los archivos de referencia, el formato de los escenarios y las claves de almacenamiento. La consola conserva los controles avanzados. Vite y los dos empaquetadores locales incluyen la novena página.
- `src/domain/quick-view.js` parte de `DEFAULT_CONFIG` y usa `settingsPatch`, `validateConfig` y `comparisonConfigs`. Enfrenta el reparto al mixto progresivo, las cuentas nocionales o la capitalización de golpe. Los cambios se aplican a ambos lados. Con medidas activas, la columna de reparto también las incluye.
- La vista permite retrasar la jubilación entre cero y tres años respecto a la senda de partida, subir la cotización hasta tres puntos del salario y variar conjuntamente el crecimiento anual de la productividad y el salario real entre −1 y +1 puntos. Son opciones discretas del modelo. El retraso adicional no representa una edad legal.
- El cliente de simulación ejecuta las dos configuraciones en los mismos trabajadores de cálculo de la consola. La página conserva en memoria hasta ocho resúmenes y descarta las respuestas de una comparación que ya no está en pantalla. El año y el indicador se cambian sin recalcular el motor.
- `retirementIncome` da la media mensual de jubilación en euros de 2026 y doce pagas. El fondo invertido de los partícipes y la deuda pública se muestran por separado en porcentaje del PIB. La diferencia se calcula antes del redondeo, en porcentaje relativo para la pensión y puntos de PIB para el fondo y la deuda. `computeVerdict` evalúa todo el horizonte. Se muestran por separado la tensión fiscal y la insuficiencia de la pensión. No se ordenan las alternativas.

### Privacidad y paso al ordenador

La vista rápida no abre el almacén de escenarios ni lee los ajustes personales de la consola. «Compartir» conserva en el fragmento `#rapida=1` el método, el sistema, el indicador, el año y las tres medidas. Se rechazan los enlaces incompletos, duplicados, con campos adicionales, otro método o valores fuera de las opciones. El destinatario debe tener acceso al servidor que figura en la dirección. Un enlace de 127.0.0.1 solo sirve en el equipo que lo genera.

En el ordenador, «Revisar en la consola» prepara la alternativa y el año como una comparación y abre el diálogo habitual de importación con revisión obligatoria. Se comparan los ajustes completos, incluidos los límites de partida y las alternativas temporales. «Cancelar» conserva lo abierto. Solo «Sustituir escenario» aplica la propuesta. Se mantiene la comprobación de cambios concurrentes y el comportamiento habitual de Deshacer para los ajustes y límites. El año consultado se controla aparte. La biblioteca de Guardados no se sustituye.

### Comprobación local

- Compilación Vite aislada con nueve entradas. Las 53 pruebas seleccionadas pasaron en `quick-view`, `landing`, `site-header`, `credits`, `import-review` y `audit-185-texts`. La prueba nueva compara las 45 filas anuales de reparto y mixto progresivo con la referencia actuarial anterior. También cubre enlaces inválidos, las medidas comunes y las dos decisiones del diálogo.
- Chrome 159.0.8154.113 en un perfil temporal, bajo la ruta local `/pensioneslab/`. Se revisó la vista con anchos de 320, 375, 390 y 430 px, los tres indicadores, las tres alternativas y el año. En 2050, con los valores de partida, reparto y mixto progresivo dieron 2201 y 1968 €/mes respectivamente. Se comprobó el enlace de WhatsApp sin enviarlo.
- Se usó exclusivamente un escenario ficticio guardado y un año inicial de 2037. Se compartió y volvió a abrir una simulación de capitalización de golpe en 2070 con dos años de retraso, un punto de cotización y medio punto anual de productividad y salario. Se recuperó la misma deuda del 364,4 % del PIB. Abrir la vista y cancelar en consola mantuvo los datos de almacenamiento idénticos. Tras esperar el cierre del diálogo y el guardado al aceptar, la consola reprodujo el año, el sistema y los tres cambios. La biblioteca permaneció idéntica.
- La prueba cubre ventanas estrechas de Chrome de escritorio. Quedan fuera un teléfono físico, el envío real, el portapapeles del usuario y la publicación. Las dos incidencias previas de referencias del catálogo y formato en Riesgo quedan fuera de esta entrega.

## PL-4.2.60 · Autonomía, crisis y horizontes equivalentes

Base f60c0d0. Método actuarial-4.2.60 y consulta distributiva 29. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4260). Se conserva el esquema de escenarios personales. Las consultas de la 4.2.59 se leen con el formato 28 y se propone recalcular tras confirmación sin reutilizar evaluaciones de otro método.

1. El resumen del hogar y la matriz permiten consultar la financiación elegida, la financiada o ambas. Cada fila identifica la trayectoria. El selector no cambia la regla del escenario.
2. El agotamiento entre parejas se mide hasta la última fecha observada en común. Se separan los empates de las cuentas con saldo y se identifican las exclusiones.
3. Los años ausentes interrumpen la liquidez y los acumulados dependientes. Una reapertura explícita restablece el saldo desde esa fecha. Se mantienen los rendimientos independientes.
4. Si hay episodio, cada cuenta calcula sus propios rendimientos, retiradas y carencias tanto en el recorrido central como bajo la crisis.
5. Se añaden recuentos, medianas de diferencias positivas y negativas fuera del margen, avisos de muestra reducida y un criterio común de mediana para las edades.
6. La ficha impresa incorpora las rentas, la autonomía y las pérdidas. La estimación de extensión considera las filas del resumen y de la matriz. Se comprueban las claves de las tablas antes de combinarlas y los nombres de las hojas antes de empaquetar el Excel.

### Comprobaciones de la 4.2.60

Pasaron las 30 pruebas dirigidas de las series 455–459, las seis nuevas de actuarial-460 y las comprobaciones de versión y referencia nacional de round-13 y engine-reference. La referencia numérica coincide con la anterior al sustituir únicamente la versión. Se comprobó el intercambio de formatos 28 y 29 con datos ficticios.

En el caso sintético de 1.200 € de liquidez inicial, dos años con 200 €/mes programados, retorno del 10 % y retirada posterior de hasta 200 €/mes, quedan 3.144 € teóricos frente a cero financiados en 2029. Los ingresos mensuales por retirada son 200 y 121 €, respectivamente. Las carencias esenciales ascienden a 9.600 y 10.548 €. Con un choque del −50 % en el segundo año, la retirada financiada baja de 1.452 a 660 €. En el caso de cortes 2030 y 2028, el agotamiento de 2029 queda fuera de la comparación común. A cierre de 2028 ambas cuentas conservan saldo.

### Comprobación de la interfaz en Chrome de la 4.2.60

Chrome 159.0.8154.113 en perfil temporal, sensibilidad.html#tramos. Mixto por tramos y Reparto, 1985 D8, cierre 2050, 200 €/mes programados, gastos de 4.000 €/mes y tipos personalizados. En D7–D8 se abrieron dos parejas financiadas. Al seleccionar solo la trayectoria financiada el resumen central pasó de cuatro a dos filas. Sin errores de página registrados.

Se comprobó la integridad del libro, la unicidad de las hojas y el contenido XML de seis tablas. Hay 96 movimientos de trayectoria, 10 filas de impacto, 20 parejas y 600 resultados. La conciliación dio cero en ambos casos. En D8 la alternativa llegó a 57.600 € con la regla programada y a 26.400 € con recursos identificados. El PDF temporal contiene 14 páginas y 24 secciones. Se verificó su estructura sin imprimir. La descarga alternativa se activó solo en el perfil temporal.

Al cotejar la exportación de Chrome, ResumenTrayectorias contenía cuatro filas centrales. En D8, los 31.200 € de diferencia entre patrimonios de la alternativa coincidían con la diferencia entre los importes totales pendientes (89.227,38 € y 58.027,38 €). El gasto esencial pendiente fue de 58.027,38 € en ambas trayectorias. La conciliación de los dos sistemas mantuvo cero de diferencia sin explicar. En el PDF se localizaron la economía del hogar y la autonomía en la página 5, la dispersión en la 9 y los recuentos y la cobertura en la 12. Son resultados de la consulta ficticia descrita, sin extrapolación a otros perfiles.

La verificación del bloqueo de escritura por el selector nativo sigue abierta. Se preparó un ensayo aislado con nombre aleatorio para bloquear un JSON vacío tras elegir el destino. La herramienta devolvió «could not capture accessibility state for browser window 5772672» al abrir el diálogo y al volver a identificar la ventana. No se confirmó el destino, no se creó el archivo previsto y no se llegó a la escritura. Se cerró el perfil temporal. Continúa pendiente inspeccionar la hoja física ya enviada a la ET-5800. No se repitió la impresión.

## PL-4.2.59 · Comparar años comunes y patrimonio financiado

Base f02c06f. Método actuarial-4.2.59 y consulta distributiva 28. [Reglas de cálculo](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4259). Se mantiene el esquema de escenarios y la lectura del formato 27 con sus parámetros para recalcular tras confirmación. Se conserva la redirección local de la consola.

1. El gasto esencial conocido se compara año a año dentro de cada pareja. Se identifican coberturas completas, parciales y periodos sin comparación.
2. CapitalHogar y la matriz muestran el saldo teórico y el obtenido con recursos identificados, recalculando rendimientos y retiradas.
3. FinanciacionHogar separa necesidad, reservas utilizadas, carencias y ahorro sin financiar. La financiación de la deuda pública conserva su hoja Financiacion.
4. HitosHogar distingue la fecha de cada evento de la disponibilidad de su importe. Se añade la pensión privada a los hitos de corte.
5. Cada tramo permite abrir sus réplicas. Se muestran denominadores de pensión, carencia y agotamiento y la mediana de la diferencia de patrimonio financiado.
6. La impresión incorpora el resumen de financiación, los hitos, la dispersión y las frecuencias. El Excel incluye ImpactoHogares y ParesHogares con el detalle temporal.

### Comprobaciones de la 4.2.59

Pasaron las pruebas dirigidas 457–459, round-13 y engine-reference. La referencia nacional coincide con la versión anterior salvo el identificador. Con datos ficticios, 12.000 € observados frente a cero con un año ausente producen cero de diferencia en el año común y 2028 excluido. Con 4.800 € de reservas para dos aportaciones de 2.400 €, la necesidad acumulada llega a 4.800 € y quedan cero pendientes. En otro perfil con 1.200 € iniciales de liquidez, dos aportaciones programadas de 2.400 €, rendimiento del 10 % y retirada posterior de hasta 2.400 €, la cuenta financiada permite retirar 1.452 € y se agota. La teórica conserva 3.144 €. También se probaron pérdidas, hitos con datos ausentes, tolerancias y formatos 27 y 28.

### Comprobación de la interfaz en Chrome de la 4.2.59

Chrome 159.0.8154.113 en perfil temporal, Mixto por tramos frente a Reparto, nacimiento 1985 D8, cierre 2050, 200 €/mes programados, gastos de 1.000 €/mes y tipos personalizados. El primer guion esperaba «Análisis completo» para un cálculo central cuyo mensaje es «Estimación». Ajustada la espera, se desplegaron dos parejas en D7–D8. La revisión del primer Excel detectó una colisión de nombres entre las hojas de financiación. Se separaron y se repitió la comprobación.

La comprobación final verificó los encabezados de la financiación doméstica y el desglose de D7–D8, sin errores de página. Se revisó el contenedor y el XML de ocho hojas. Financiacion y FinanciacionHogar contienen cada una 48 registros. La matriz contiene 300 resultados, cinco grupos y diez parejas en sus hojas de detalle. La conciliación dio cero en ambos casos. Se comprobó la estructura del PDF temporal de 12 páginas, incluidos financiación, hitos, dispersión y cobertura.

Al cotejar la exportación final, ParesHogares confirmó 24 años comunes de 24 (2027–2050) tanto en D7 como en D8, réplica 1. En la ficha D8, CapitalHogar registró 57.600 € aportados en cada caso (200 € × 12 meses × 24 años), sin aportaciones pendientes de financiación. El patrimonio teórico y el financiado coincidieron en 57.600 € en ambos casos. Estos importes corresponden al ensayo ficticio. En el PDF se localizaron el resumen de reservas y los hitos en la página 6, la dispersión en la 9 y la cobertura de años comunes en la 10.

En Chrome con ventana temporal y selector nativo se confirmó «No se ha guardado: cancelado.» con Escape. La herramienta de Windows perdió la captura de la ventana al cerrar el diálogo, y el módulo devolvió la cancelación. En el ensayo con un JSON ficticio bloqueado, el foco siguió en el buscador y no se pudo seleccionar con seguridad el destino. Se canceló sin intentar sustituirlo y se verificó el contenido original. Falta comprobar el rechazo de la escritura desde el selector y revisar la hoja física ya enviada a la ET-5800. No se imprimió de nuevo. La descarga del Excel usó la ruta alternativa solo en el perfil temporal.

## Consola en el servidor local de desarrollo

Vite devolvía la portada con estado 200 para /demarquialab/consola.html. Se redirige esa ruta a /consola.html en el mismo origen, conservando la consulta y el fragmento del navegador. La compilación publicada y los escenarios quedan intactos.

## PL-4.2.58 · Necesidades del hogar y diferencias por parejas

Base 852d7d9. Método actuarial-4.2.58 y consulta distributiva 27. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4258). Se conserva el esquema de escenarios. La consulta 26 recibe los valores iniciales de la matriz y requiere confirmación para recalcular. Las evaluaciones del método anterior se descartan al recalcular.

1. Cada decil usa su ventana laboral en la matriz opcional. Se distinguen entrada futura, ausencia de fila y corte fuera del horizonte.
2. Ficha y matriz comparten el cálculo de necesidades. Se separan primera carencia observada, primera confirmada, cobertura, suma conocida y total completo.
3. Necesidades y VidaHogar separan el gasto esencial del ahorro sin financiación. Autonomia mide gasto esencial. El déficit total conserva las dos partidas.
4. Cuatro hitos y tres comienzos de acumulación permiten distinguir el primer cobro de la salida laboral. Los años de corte se calculan sobre los datos válidos de cada indicador.
5. Se comparan pares de la misma generación, decil y réplica, con diferencias de pensiones, renta, reservas y necesidades. Se informa de dispersión y exclusiones sin ordenar los sistemas por preferencia.
6. La vista conserva generaciones, indicador, perspectiva, corte, hito y periodo. La matriz se recalcula a petición. El Excel recoge las tres perspectivas y la impresión del perfil incluye los gráficos y la selección calculada. El listado local distingue origen, ficha, réplica y umbral.

### Comprobaciones de la 4.2.58

Pasaron las pruebas dirigidas 455–458, round-13 y engine-reference. La referencia nacional coincide con la anterior al sustituir únicamente la versión. En una simulación local de la generación 2005, entrada a los 35 solo en D3, corte a los 25, conservación del 100 % del excedente y gastos de 500 €/mes, D3–D4 conservó 1/2 y D7–D8 dio 67.555,31 € de patrimonio medio con 2/2. En dos ejercicios con 1.000 €/mes de ingresos y gastos esenciales y 200 €/mes de ahorro programado, se identificaron 4.800 € sin financiar y cero de gasto esencial pendiente. Una laguna en 2027 seguida de reapertura en 2028 permitió observar la carencia a los 43 sin confirmar que fuese la primera.

### Comprobación de la interfaz en Chrome de la 4.2.58

Chrome 159.0.8154.113 mediante Playwright y Vite local, perfil temporal independiente. En sensibilidad.html#tramos se compararon Mixto por tramos y Reparto con la ficha 1985 D8, réplica 1, episodio bancario y cierre 2070. Se cambió la perspectiva después de guardar QA458 y se recuperó Diferencia, patrimonio al corte, edad 70 y nacimientos 1985 y 2010. Sin errores de página registrados.

La descarga alternativa, con selector desactivado solo en la prueba, produjo un Excel cuyo contenedor y XML se revisaron en siete hojas. RiesgoGeneraciones contenía 510 filas de resultados. En 1985 D7–D8, 2055, ambos casos dieron 58.800 € de patrimonio con dos perfiles y diferencia cero. Para 2010 el año 2080 excedía el horizonte y el valor quedó vacío. La conciliación del hogar dio cero en ambos casos. Se comprobó la estructura del PDF temporal de 11 páginas con gráficos y matriz, sin imprimir.

Al recuperar QA458, Chrome indicó cero evaluaciones pendientes y dejó el autoguardado pendiente de reactivación. El Excel permite distinguir dos comparaciones. A los 70 años la diferencia entre sistemas fue cero en D7–D8 de 1985. En la ficha D8 al cierre de 2070, el episodio redujo el patrimonio de 58.800 € a 56.726,26 € en ambos sistemas (−2.073,74 € frente a su propio escenario central). Estos resultados corresponden a la consulta ficticia ensayada. En el PDF se localizaron los dos gráficos en la página 7 y la matriz de diferencias en la 8. Tras la prueba de Chrome se ajustaron el redondeo de residuos inferiores a medio céntimo y la etiqueta del umbral. Se repitieron las pruebas 457 y 458 y la comprobación de sintaxis de la página.

Siguen pendientes la cancelación en el selector nativo de Windows, la escritura sobre un archivo bloqueado desde ese selector y la inspección de la hoja de la ET-5800 ya enviada. No se repitió la impresión. No se accedió al perfil habitual ni se publicó.

## PL-4.2.57 · Cobertura salarial, reservas y comparación de generaciones

Base 193a19d. Método actuarial-4.2.57 y consulta distributiva 26. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4257). Se conserva el esquema de escenarios personales. La consulta 25 conserva sus parámetros y requiere confirmación para recalcular, sin reutilizar evaluaciones de otro método. La referencia nacional mantiene sus cifras salvo la versión.

1. Hogar distingue empleo desconocido de interrupción conocida. Se separan salarios y cuotas identificables, total completo y cobertura.
2. VidaHogar y CrisisPersonal muestran también la evolución de la cuenta anterior al comienzo de la carrera seguida.
3. CosteCrisis separa la liquidez previa, el ajuste por reapertura y su efecto aritmético sobre la comparación final.
4. Autonomia distingue agotamiento de cuenta, consumo de liquidez y necesidades sin cubrir. Dos gráficos y su tabla anual muestran reservas, ingresos y gastos.
5. La matriz opcional cruza generaciones y pares de deciles por año, edad o tiempo desde el primer cobro. Muestra denominadores, años de corte y límites del horizonte. El cálculo puede cancelarse y acompaña al Excel de la vista.
6. El estado local distingue las evaluaciones de la vista que se ha guardado, con nacimiento, decil, réplica y ahorro solicitado. Se mantienen los detalles de la copia anterior y del archivo externo.

### Comprobaciones de la 4.2.57

Pasaron las seis pruebas de tests/actuarial-457.test.mjs y la regresión dirigida de las series 436–438, 452–456, versión y referencia nacional. En los casos sintéticos se comprobó cobertura salarial del 50 % con un ejercicio ausente, una pérdida de 800 € anterior al empleo y un ajuste de reapertura de 9.600 € frente a 10.560 € que igualaba ambos saldos finales. Agotar una cuenta personal con 77.000 € de liquidez restante no generó un gasto sin cubrir. Se probaron los tres criterios de corte y el intercambio de formatos 25 y 26.

### Comprobación de la interfaz en Chrome de la 4.2.57

Chrome 159.0.8154.113 mediante Playwright, perfil temporal y Vite local. En sensibilidad.html#tramos se compararon Mixto por tramos y Reparto, 1985 D8 estable, acceso a los 67, exposición histórica parcial y cierre en 2070.

- Se generaron los dos gráficos y la matriz a los 70 años. El Excel se descargó mediante la ruta de descarga del navegador con el selector desactivado solo en la prueba. Se verificaron el contenedor y las celdas XML de seis hojas, sin abrir Excel de escritorio. RiesgoGeneraciones contenía 480 filas de resultados. En D7–D8 de 1985 el corte fue 2055, con 58.800 € sobre dos perfiles en ambos casos. En 2010 el corte de 2080 quedó fuera del horizonte. La conciliación dio cero en ambos casos. En la réplica 1 de D8, la vista previa situó los rendimientos de 2008 y 2009 en 2047 y 2048. La cuenta partió de 1.200 € y recibió 200 €/mes durante 24 años, con aportaciones limitadas al excedente. En 2070, con exposición histórica del 50 %, el saldo fue 56.726,26 € frente a 58.800 € centrales. La diferencia de −2.073,74 € mide el efecto del episodio dentro de cada sistema. Ambos dieron el mismo saldo personal en esta prueba.
- Al pasar de D8 a D9, QA457 mantuvo cero evaluaciones pendientes y pasó a indicar que la vista estaba sin guardar.
- En una prueba independiente del módulo de almacenamiento, dos pestañas del mismo contexto de Chrome leyeron una consulta ficticia. La segunda no pudo sustituir la revisión actualizada por la primera. Se provocó después la interrupción de una transacción de IndexedDB. Se conservaron tanto la revisión vigente como la copia manual anterior. El primer intento de prueba requería crear explícitamente un contexto compartido de Playwright.
- El PDF de perfil pasó de nueve a ocho páginas tras agrupar el agotamiento con el coste de crisis. Se revisaron visualmente las páginas 5 a 8.
- En la prueba del selector real de Windows, la habilidad de control del equipo no pudo capturar el estado de la ventana de Chrome en dos intentos. El selector acabó guardando el JSON de prueba en Descargas y el módulo confirmó la relectura. Se retiró exclusivamente ese fichero de dos bytes tras comprobar nombre, fechas y contenido vacío de objeto JSON. No se verificó la cancelación. Tampoco se verificó el bloqueo mediante el selector real. La prueba anterior del bloqueo con adaptador sigue siendo parcial. Sigue pendiente inspeccionar la hoja física de la ET-5800, sin nueva impresión.

## PL-4.2.56 · Conciliación del hogar, coste de las crisis y autoguardado

Base f8794b1. Método actuarial-4.2.56 y consulta distributiva 25. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4256). Se conserva el esquema de escenarios. Las consultas previas se recalculan tras confirmación sin reutilizar evaluaciones de otro método. La nueva hipótesis de ahorro histórico parte de cero. Esto puede cambiar la referencia salarial disponible de una consulta anterior. Los parámetros guardados de ahorro moderno se conservan.

1. ConciliacionHogar separa las aperturas, el ajuste por reapertura, los rendimientos anteriores al seguimiento y los movimientos posteriores. La liquidez declarada antes del primer empleo cuenta al iniciar el seguimiento.
2. El ahorro programado a futuro deja de reducir el salario disponible de los años anteriores a 2027. Se puede declarar una hipótesis histórica independiente.
3. Una ausencia de rentabilidad de cartera solo impide valorar el ejercicio si hay capital expuesto. Se diferencia una cuenta que aún no ha abierto de un saldo nulo y de un retorno no disponible.
4. CosteCrisis contrasta retiradas, agotamiento, gastos equivalentes, déficit y patrimonio. Agotamiento resume la primera pérdida completa de saldo por réplica, incluido el caso de reposición posterior.
5. El autoguardado informa del destino, de las evaluaciones locales pendientes y de la última escritura automática. Al cambiar de nombre o selección se suspende y se desmarca.
6. Las tablas nuevas se incluyen en el conjunto de datos para Excel y en el anexo de perfil para impresión. Se revisó el PDF de prueba y se ensayó el bloqueo de un destino temporal.

### Comprobaciones de la 4.2.56

Pasaron las seis pruebas de tests/actuarial-456.test.mjs y la regresión seleccionada de carreras, liquidez, formatos, método y referencia nacional. Los valores del fichero de referencia coinciden con 4.2.55 salvo la versión. En un ejercicio reconstruido y dos simulados con salario de 1.000 €/mes y sin aportaciones efectivas, la referencia disponible pasó de 933,33 a 1.000 €/mes. En otro control, los dos saldos finales de cuenta fueron cero. Con una pérdida del 40 % sobre 2.000 €, las retiradas se redujeron de 2.000 a 1.200 € y el déficit aumentó de 10.000 a 10.800 €. Casos sintéticos, sin modificar la calibración nacional.

### Comprobación de la interfaz en Chrome de la 4.2.56

Chrome 159.0.8154.113, Playwright, servidor local y perfil temporal. En sensibilidad.html#tramos se compararon Mixto por tramos y Reparto, «Solo perfiles», 1985 D8 estable, acceso a los 67 y cierre en 2070.

- Se guardó la vista previa QA456 con cero evaluaciones. Al recuperar se calcularon dos. Tras reactivar el autoguardado se confirmó una escritura automática con dos evaluaciones y cero pendientes locales. Cambiar el nombre desmarcó la casilla. Después de recargar, la biblioteca mostró una copia anterior y se recuperó la automática con suma verificada, dos evaluaciones y exposición de cartera. Persistían dos evaluaciones pendientes de exportar. No hubo errores de página.
- Episodio de 2008 y 2009 trasladado a 2047 y 2048. En el mixto se observaron −19,65 % y +10,95 % netos sobre exposición. En el escenario central, los 1.200 € iniciales más 57.600 € aportados a razón de 200 €/mes durante 24 años sumaron 58.800 €. Con exposición a la cartera del mixto, la cuenta cerró 2047 con 41.933,06 €, 2048 con 48.925 € y 2070 con 53.725 €. La diferencia final de −5.075 € compara el episodio con el caso central del mismo sistema. Reparto carecía de serie neta con capital personal expuesto y quedó sin estimación. Los casos sin capital y de apertura posterior se comprobaron en las pruebas de dominio.
- El PDF de perfil de esta selección tuvo ocho páginas. Se revisaron las páginas 5 a 8 con conciliación, agotamiento, pares, episodio, coste y riesgo. La conciliación central dio cero en ambos casos. No se imprimió en papel ni se verificó un libro Excel descargado.
- Un proceso de Windows mantuvo un JSON temporal con exclusividad de escritura y lectura. El módulo saveFile, con un adaptador de archivo de Node, no confirmó ni alteró el destino bloqueado. Tras liberarlo se guardó y releyó el contenido correcto. Queda por verificar el recorrido del bloqueo con el selector real de Chrome.
- La herramienta de control de Windows detectó otra ventana sobre el botón de prueba incluso tras reactivar Chrome. No se alcanzó la cancelación nativa del selector. Sigue pendiente leer la hoja ya enviada a la ET-5800.

## PL-4.2.55 · Financiación del ahorro y comparación de hogares

Base daa04b4. Método actuarial-4.2.55 y formato 24 de consulta distributiva. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4255). Se mantiene el esquema de escenarios personales. Las consultas anteriores se recalculan tras confirmación, sin reutilizar evaluaciones de otro método. El formato 23 conserva el ahorro programado, la apertura al comenzar el seguimiento, los huecos sin resolver y la independencia ante crisis. No se modifican la calibración nacional ni los criterios del buscador.

1. El hogar puede programar una aportación, limitarla al excedente o usar también su liquidez. AhorroPersonal muestra la solicitud, lo realizado, lo omitido y la parte sin financiación identificada.
2. La apertura de la cuenta puede preceder al primer empleo. Se distinguen las lagunas de cobro de las de cotización. Puente e Intervalos muestran los tramos conocidos y los límites condicionados al ingreso declarado.
3. Hogar reúne flujos, importes pendientes y saldos de cierre. Distingue la parte del excedente que el hogar no retiene.
4. ParesPerfil y Convergencia comparan renta, pensiones, patrimonio, recuperación y necesidades no cubiertas entre réplicas. Las frecuencias son descriptivas y se indica cuántas parejas se excluyen.
5. CrisisPersonal separa el caso central de las hipótesis de exposición personal al episodio. Se puede usar la rentabilidad neta del sistema si está disponible o el retorno histórico completo o parcial.
6. Los JSON de consulta y progreso se comparan byte a byte tras el cierre cuando el navegador permite releerlos. Ante una discrepancia no se confirma la copia. La recuperación de la versión local vigente permite reactivar el autoguardado con confirmación y control de revisión. Recuperar la copia anterior no lo activa. Se amplía el anexo de perfil.

### Comprobaciones de la 4.2.55

Regresión dirigida de carreras, liquidez, impuestos, prestaciones, intercambio y referencia nacional. Pasaron 32 pruebas de las series 436–438 y 452–455. Se comprobó además la referencia del motor, idéntica a la anterior salvo la versión. Las seis pruebas de tests/actuarial-455.test.mjs se repitieron tras añadir la exposición a cartera. Con salario y gastos de 1.000 €/mes y ahorro solicitado de 200 €/mes, en un ejercicio se aportan 2.400 € programados sin financiación, 0 € si solo se usa el excedente o 900 € si se permite usar los 900 € de liquidez inicial. Son tres ensayos independientes. La prueba de agotamiento admite un error numérico inferior a 0,00000001 €.

### Comprobación de la interfaz en Chrome de la 4.2.55

Chrome 159.0.8154.113 mediante Playwright sin interfaz visible, perfil temporal y servidor local. En sensibilidad.html#tramos se compararon Mixto por tramos y Reparto, «Solo perfiles», 1985 D8 estable, acceso a los 67 y cierre en 2070. Se aplicó el episodio de 2008 y 2009 en 2047 y 2048 con exposición histórica del 50 %. El saldo inicial de 1.200 € más las aportaciones de 200 €/mes durante 24 años dio 58.800 € centrales al 0 % real y 56.726,26 € expuestos en ambos casos.

- La consulta temporal QA455 guardó dos evaluaciones. La primera espera buscaba el texto de una consulta sin evaluaciones. Corregida la espera, se recuperaron el límite por excedente y la exposición parcial y se confirmó la reactivación del autoguardado. Sin errores de página. No se probó una escritura automática posterior. La opción de rendimiento neto de cartera se añadió después y se comprobó en el dominio.
- El PDF de perfil pasó de siete a seis páginas tras ajustar las columnas. En la página 4 se comprobaron los 57.600 € aportados y los 58.800 € de saldo central. La página 5 mostró una diferencia de −2.073,74 € frente al saldo central en ambos sistemas. En la 6 cupo la tabla de riesgo completa. Al haber una sola réplica, los percentiles 10 y 90 quedaron sin estimar. La extensión varía según los anexos y la orientación.
- La cancelación y el bloqueo de escritura tienen cobertura simulada. Siguen sin comprobación nativa el selector de Windows y el bloqueo por otra aplicación. Queda pendiente inspeccionar la hoja ya enviada a la ET-5800. No se envió otra impresión ni se usó el perfil habitual.

## PL-4.2.54 · Carreras incompletas, ahorro personal y variación entre réplicas

Base 58515e4. Método actuarial-4.2.54 y consulta distributiva 23. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4254). Se conservan el esquema de escenarios personales, los ajustes guardados y la calibración nacional.

1. El perfil conserva los años de empleo hipotético sin colectivo de referencia. Los huecos en las bases impiden afirmar densidad completa o recuperación de las cuotas.
2. El calendario de crisis distingue empleo individual, empleo colectivo, cobros y exposición a la jubilación. La vista previa permite revisar las fechas antes de reanudar los ensayos.
3. La cuenta voluntaria distingue saldo inicial, depósitos, ganancias, pérdidas y retiradas. Se puede seguir dejando el ahorro fuera del cálculo patrimonial.
4. Disperse distingue la prestación del motor de los importes tras el filtro público, la fiscalidad y las ayudas. Pares compara el bruto tras el filtro.
5. RiesgoPerfil muestra la variación de la carrera, la pensión, la renta, los saldos y la recuperación entre réplicas del decil consultado. Identifica magnitudes constantes por diseño y observaciones únicas.
6. Antes de sustituir una copia local se muestran sus datos. El guardado externo comunica el nombre elegido tras cerrar la escritura. El anexo de perfil incluye el riesgo y repite la identificación del ensayo en cada página.

### Comprobaciones de la 4.2.54

Regresión seleccionada y cinco pruebas nuevas en tests/actuarial-454.test.mjs. Cubren años ausentes, fechas, conservación del ahorro, réplicas, intercambio de formatos 22 y 23 y cierre de escritura. En el control sintético de 24 años a 200 €/mes sin rendimiento, la cuenta suma 57.600 € y la liquidez 518.400 €. Se comprobó también una pérdida y una retirada superior al saldo. La referencia nacional conserva los valores anteriores.

### Comprobación de la interfaz en Chrome de la 4.2.54

Chrome 159.0.8154.113 mediante Playwright sin interfaz visible, perfil temporal y Vite local. En sensibilidad.html#tramos se compararon Mixto por tramos y Reparto, «Solo perfiles», 1985 D8 estable, acceso a los 67 y cierre en 2070.

- La vista previa tomó 2050 como último empleo de la referencia D3, réplica 1. Con desplazamiento de −3 años, 2008 y 2009 se trasladaron a 2047 y 2048.
- Se guardó QA454, se confirmó la sustitución por D9 y se recuperó la copia previa D8 con integridad verificada. Se recalcularon dos evaluaciones y se volvieron a guardar. La interfaz distinguió las dos protegidas localmente de las dos pendientes de exportación. Sin errores de página.
- Se revisaron visualmente las cuatro páginas del PDF de perfil tras reagrupar las referencias salariales. Se comprobaron cabeceras, tablas y numeración en esta selección. En la segunda página, la misma pensión del Mixto supone el 61,27 % del salario previo al primer cobro y el 50,54 % del último salario. En la cuarta, la cuenta voluntaria muestra 57.600 € en ambos casos y la única réplica deja sin estimar los percentiles 10 y 90. El recuento previo es orientativo en otras combinaciones.
- Quedan pendientes la cancelación en el selector nativo de Windows, el bloqueo real del fichero por otra aplicación y la lectura física de la hoja ya enviada a la ET-5800. Las simulaciones de errores de escritura solo cubren el comportamiento de la aplicación. Sin nueva impresión ni uso del perfil habitual.

## PL-4.2.53 · Carreras comparables, jubilación y copias de progreso

Base e6eb4b9. Método actuarial-4.2.53 y consulta distributiva 22. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4253). Cambia la identificación de carreras completas y, con ella, puede cambiar la admisibilidad de un ensayo. La referencia nacional solo cambia de versión. Se conservan el esquema de escenarios personales y la calibración económica.

1. La edad de primera cuota se aplica al mismo origen en todas las generaciones intervenidas. La TIR estricta y los filtros dejan de depender del nacimiento que se está consultando.
2. La tabla Referencias compara la pensión de cierre con cinco salarios brutos y disponibles. Relevo identifica los años utilizados y omite la comparación inicial si el salario incluye años posteriores o simultáneos al primer cobro.
3. «Solo perfiles» aplica la trayectoria hipotética sobre una distribución estable. «Aplicar a todos · colectivo» contrasta la ventana común con las cuentas nacionales antes de repartir las cuotas. Si resulta incompatible detalla nacimientos, edades e importe afectado.
4. Jubilacion muestra el primer cobro y los primeros ejercicios observados en que la jubilación equivalente alcanza el 10, 25, 50, 75 y 90 %. Se distinguen medias del colectivo y perfil. Las tablas nuevas se incluyen en el libro y en el anexo impreso de perfil.
5. Precisión y CrucesVitales comparten dictamen. Una frontera de cobertura sin cambio de signo deja de anunciar un cruce en grupos secundarios. Se distingue coincidencia matemática de admisibilidad y se conserva la indicación del límite de presupuesto.
6. La consulta muestra el plan, la vista, el número de evaluaciones y el estado de las copias conocidas de la sesión. Guardar la vista y las evaluaciones en copias incompatibles conserva el aviso. La recuperación de formatos anteriores requiere confirmación para recalcular, sin sobrescribir los originales.

### Comprobaciones de la 4.2.53

- 48 pruebas de regresión seleccionadas y cuatro pruebas nuevas. Incluyen referencia del motor, transición, escenarios, TIR, referencias salariales, umbrales de jubilación, exposición incompatible, cobertura secundaria y copias. Se actualizaron dos expectativas de diagnóstico del buscador para distinguir una frontera de un cambio de signo.
- Caso de control con primera cuota a los 22 años en D3 de 2006. La TIR estricta, la cobertura y la marca del buscador coinciden al consultar 1985 o 2006. Con salida a los 60 en «Solo perfiles» termina el empleo del perfil de 1985 en 2045 y las filas anuales colectivas coinciden con la referencia.

### Comprobación de la interfaz en Chrome de la 4.2.53

Chrome 159.0.8154.113 mediante Playwright sin interfaz visible, perfil temporal y servidor Vite en bucle local. Se cargó sensibilidad.html#tramos con arranque completo. Mixto por tramos frente a Reparto, «Solo perfiles», nacimiento 1985 D8, sin movilidad, acceso público a los 67 y cierre en 2070.

- En la alternativa, la misma pensión de cierre supone el 61,27 % del salario previo al primer cobro (2039, 3.935,67 €/mes) y el 50,54 % del último salario (2050, 4.771,42 €/mes). En 2040 la exposición inicial aparece como 0,0039389 %. La fila distingue 1.486,12 €/mes por jubilado antes del filtro, 0,06 €/mes por integrante y 45,37 €/mes del perfil tras el filtro. El primer ejercicio observado con al menos un 50 % de exposición fue 2052 (66,41 % en la alternativa). En Reparto, ambas referencias salariales correspondieron a 2050 y la tasa fue del 62,21 %. Son resultados de la muestra.
- Se guardó «QA453» en la biblioteca local temporal. La pantalla mostró el método actuarial-4.2.53, el formato 22 y cero evaluaciones adicionales, al estar la búsqueda desactivada. El primer intento esperaba por error el mensaje de una consulta con evaluaciones. Corregida la espera, se comprobó el aviso de otra vista al pasar a D9 y se recuperó D8 con su copia completa y sin excepciones de página. La combinación de copias con diferentes recuentos se probó por separado con datos sintéticos.
- Siguen pendientes la cancelación nativa del selector de Windows, el bloqueo externo por otra aplicación de Windows y la lectura de la hoja de la ET-5800 ya enviada. Sin nueva impresión ni acceso al perfil habitual. No se revisó visualmente la paginación de los nuevos anexos.

## PL-4.2.52 · Carrera individual, reservas y recuperación de ensayos

Base 866423d. Método actuarial-4.2.52 y formato distributivo 21. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4252). Se conserva el formato de los escenarios personales. La referencia del motor cambia solo de versión. Las hipótesis económicas, la asignación del fondo y los umbrales de sostenibilidad quedan intactos.

1. El salario, el ahorro laboral, la cuota, la liquidez y la recuperación del perfil usan la misma ventana de empleo. Se enumeran los años excluidos. El decil conserva sus movimientos agregados.
2. La ficha separa jubilación equivalente, pensión del motor y primeros cobros público y privado del perfil. Relevo usa el primer cobro positivo tras el filtro público y solo cuenta solapamientos efectivos en la serie sintética.
3. La primera cuota configurada determina los años previos posibles de los orígenes intervenidos en la ficha, la TIR estricta y los filtros de la búsqueda. Se conserva la cautela sobre las otras carreras.
4. Patrimonio del decil, capital individual agregado y reserva común se presentan separados. La media individual utiliza la población al cierre. El modelo carece de un censo de titulares individuales por decil.
5. Se controlan los límites del VAN por descuento. Precisión separa la distancia bruta de la admisible, los cambios de cobertura, la ausencia de comparación y el máximo de 90 niveles.
6. El cierre confirmado del archivo distingue consulta de progreso completo. La descarga delegada, la cancelación, el fallo y Excel dejan pendientes las evaluaciones sin guardar. Las actualizaciones automáticas conservan la última copia manual. Se admite recalcular con confirmación las consultas y progresos de la 4.2.51 sin reutilizar sus evaluaciones.

### Comprobaciones de la 4.2.52

- Pruebas dirigidas de carrera, renta y liquidez, TIR, VAN, precisión, persistencia, referencia del motor, transición y escenarios. Se corrigió el uso de cobros anteriores a 2027 en una muestra reconstruida. La prueba de liquidez contrasta ahora una salida a los 65 con otra a los 68 para distinguir salario excluido de salario desconocido.
- Muestra aislada con configuración de referencia, carrera estable, 1985 D8 y cierre 2070. Última cuota del perfil en 2050, salario del perfil en 2051 igual a cero y empleo del colectivo hasta 2058. Con filtro público a los 67, la parte privada ya genera cobros en 2040. Al cierre hay 0 M€ individuales y 601,78 M€ comunes en el decil. Son resultados de la muestra. Se empaquetó y recuperó en memoria una evaluación del formato 21 con 255 grupos.
- Chrome 159.0.8154.113 sin interfaz, contexto temporal y módulo de progreso compilado en memoria. En IndexedDB, dos actualizaciones automáticas conservaron la copia manual 1. Tras guardar manualmente la 4, la actualización 5 conservó la 4. Prueba del módulo independiente de la interfaz completa. Se comprobó también la compilación en memoria de la página de ensayos y su trabajador.
- Siguen pendientes la cancelación nativa del selector de Windows, el bloqueo de un archivo por otra aplicación de Windows y la lectura de la hoja de la ET-5800 ya enviada. Se simularon cancelación y errores de escritura. Sin nueva impresión, sin usar el perfil personal y sin publicación.

### Comprobación de la interfaz en Chrome de la 4.2.52

Playwright con Chrome 159.0.8154.113 sin interfaz visible, perfil temporal y servidor Vite en bucle local. Se cargó la página completa sensibilidad.html#tramos, incluido el arranque general. Se comprobaron los controles y las tablas renderizadas. El perfil habitual quedó al margen.

- Mixto por tramos frente a Reparto, generación 1985 D8, carrera estable en modo consulta, cierre 2070 y acceso público a los 67 años. La ficha situó el último empleo en 2050 en ambos casos y enumeró 2051–2058 como actividad del grupo fuera del perfil. Primer cobro público en 2052 en ambos sistemas. El mixto mostró cobro privado desde 2040 y Reparto dejó ese campo vacío. Capital individual agregado al cierre de 0 M€ en ambos casos y reserva común de 601,78 M€ frente a 0 M€. Cifras de esta muestra aislada.
- Búsqueda sobre la pensión media durante la percepción con cinco niveles de rentabilidad y dos sistemas. La tabla de precisión distinguió la distancia más próxima de la admisible. Se guardaron diez evaluaciones en la biblioteca local temporal. Tras pasar a D9 y aceptar los avisos de recuperación, la consulta volvió a D8. El cálculo central se reconstruyó y se reutilizaron las diez evaluaciones de búsqueda sin ejecutar otras nuevas. Sin excepciones de página detectadas.
- Esta comprobación complementa la prueba independiente de IndexedDB. No incluyó revisión visual de la impresión, diálogos nativos de Windows ni una nueva impresión física.

## PL-4.2.51 · Generaciones, cobros efectivos y precisión de los ensayos

Base ddbec39. Método actuarial-4.2.51 y formato distributivo 20. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4251). Se mantiene el formato del escenario personal. El fichero de referencia cambia únicamente de versión. Las series económicas, la calibración y los criterios de sostenibilidad se conservan.

1. El buscador concilia el VAN de cada grupo con los componentes descontados y el de cada generación con sus diez deciles cuando están disponibles. El validador del progreso permite descartar y recalcular evaluaciones incompatibles.
2. La ficha distingue jubilación, cobro positivo de pensiones y otros cobros privados. El plazo de recuperación se mide desde la primera pensión positiva.
3. Se separan generación, decil de origen y perfil. Se muestran salarios previo y final, años con base antes y desde el acceso, solapamiento y reconstrucción histórica.
4. La tabla de precisión identifica cruces pendientes en grupos secundarios. Se puede dirigir el refinamiento a uno de ellos conservando los niveles previos.
5. Se avisa de un plan modificado incluso sin nuevas simulaciones. La biblioteca y el informe registran la procedencia de la consulta recuperada.
6. Se desglosan las tablas de impresión y se incluyen márgenes. En la presentación a dos decimales se evita el cero negativo. Las diferencias se calculan antes del redondeo. La tabla de sensibilidad y su gráfico usan «Aguanta hasta 2070» y conservan la clave histórica del CSV.

### Comprobaciones de la 4.2.51

- 85 pruebas dirigidas correctas, incluidas las series de referencia y la carga de configuraciones anteriores. Tras ampliar el resumen de la generación y la comprobación de grupos al importar se repitieron 17 pruebas de ese conjunto, todas correctas. Con datos sintéticos se rechazó un descuadre de 991 M€ incluso modificando simultáneamente el VAN y uno de sus componentes. Se comprobaron descuentos de −5 %, 0 % y 10 %. Un cruce secundario pasó de 1 a 0,25 puntos de anchura tras dos rondas. Se reprodujo el mismo plan al recuperarlo.

### Comprobación en Chrome de la 4.2.51

Se utilizó Playwright con Chrome 159.0.8154.113 en un perfil temporal. Se abrió sensibilidad.html#tramos con una compilación en memoria que omitía el arranque general de sensibilidad. Las pruebas usaron datos aislados y dejaron intactos los ajustes y escenarios del perfil habitual.

- **Búsqueda y recuperación.** Mixto por tramos frente a Reparto, generación 1985, cierre en 2070. Se comparó la pensión media durante la percepción con cinco niveles de rentabilidad, los diez deciles y el filtro de esfuerzo. Tras cancelar y reanudar el ensayo se guardaron diez evaluaciones locales. Al añadir la generación 1926 se mostró «Refinamiento sin guardar» aunque no aumentó el número de evaluaciones. Se guardó el cambio y se recuperó la consulta. Chrome conservó la selección y reutilizó las diez evaluaciones sin nuevas simulaciones de búsqueda. El cálculo central se reconstruyó.
- **Vista e impresión.** De D8 a D9 se conservaron el inicio de los anexos en 2069, la separación por caso y el gasto por origen. Restablecer la impresión devolvió el inicio a 2027 y desmarcó ambas opciones. Al cambiar de vista durante una cancelación simulada, el aviso tardío identificó la consulta D9 como «Vista anterior».
- Se revisaron visualmente las 21 páginas del PDF final de 1985 D8 con reservas y gasto por origen entre 2027 y 2070. Se separaron las tablas para que el encabezado del decil no se repitiera sobre la media de la generación completa. La página 3 distingue el salario de 2039 anterior al primer cobro del de 2050 al final del empleo simulado. La página 14 cambia de alternativa a referencia y la 21 termina en 2070. Se comprobó aparte la presencia de márgenes y diagnósticos desglosados en la ventana de impresión con búsqueda. Esta revisión corresponde a la 4.2.51 y a esta selección de anexos.

### Guardado y comprobaciones pendientes de la 4.2.51

- Se simularon la cancelación del selector y el rechazo de apertura de un archivo bloqueado para comprobar los mensajes de la aplicación.
- En almacenamiento privado de Chrome se mantuvo abierto un escritor exclusivo real sobre una muestra temporal. Se proporcionó el identificador de archivo al módulo de guardado, que informó del bloqueo al abrir y conservó el contenido original. Falta confirmar el comportamiento con un archivo bloqueado por otra aplicación de Windows.
- El control de Windows devolvió dos veces «could not capture accessibility state for browser window 71000». El intento de cancelación acabó guardando PL4251-CANCELAR-PRUEBA.json. Se retiró exclusivamente la muestra vacía tras verificar ruta, fecha y contenido de dos bytes. La cancelación nativa sigue pendiente. Tampoco se verificó la hoja física anterior de la ET-5800. No se envió otra impresión.


## PL-4.2.50 · Veredicto, búsqueda reproducible y ficha generacional

Base 6675c82. Método actuarial-4.2.50 y formato distributivo 19. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4250). Se conserva el formato del escenario personal. El progreso de 4.2.49 se abre para recalcular los parámetros con confirmación, sin reutilizar grupos que carecen de denominadores.

La consola, el semáforo, el informe, la ayuda y la salida de simulación usan «Aguanta», «Aguanta, con avisos» y «No aguanta». «Qué límite se supera» explica el motivo. El año identifica el incumplimiento bajo estos supuestos. No implica que se interrumpa el pago de pensiones. Se conservan las claves internas, la calibración y las series económicas de referencia.

1. El esfuerzo se mide por cuotas ordinarias acumuladas con MEI y por ahorro adicional por separado. La tabla de márgenes distingue redondeo numérico y tolerancia económica.
2. Abrir o reanudar repite el plan de búsqueda. Refinar guarda la malla de partida y añade hasta dos rondas. Se evita que la caché amplíe por sí sola el ensayo.
3. Un incumplimiento conocido conserva su efecto aunque falte información de otro filtro. El diagnóstico recoge los motivos concurrentes.
4. Los grupos calculados y recuperados concilian años-persona, pagos, población y magnitudes aditivas por decil. Se mantienen los ceros y los VAN negativos válidos.
5. La ficha conserva los anexos, el intervalo y la separación por caso durante la sesión de página. Permite restablecerlos. En papel se separan movimientos y continuidad, con residuo en euros. Excel conserva los datos numéricos originales.
6. Los avisos de consulta, progreso y Excel identifican el cálculo y la hora. Una operación anterior no sustituye el aviso de otra posterior. Un resultado tardío identifica la vista anterior. El guardado local indica la consulta a la que corresponde.

### Comprobaciones de la 4.2.50

- 62 pruebas dirigidas correctas en actuarial-439, 442, 445 a 450, engine-reference, round-13, console-understandable, verdict-light-one-rule, scenario-report y sim-cli. Se corrigió una expectativa nueva para comprobar la fila de exclusión con cero puntos admisibles. Reparto y Progresivo sin extra superaron el filtro de cuotas en ambos sentidos en 2050, 2060 y 2070. Se detectó un euro añadido. En la prueba sintética permanecieron estables las mallas de 7, 9 y 11 puntos al reproducir cada plan tres veces con una evaluación ausente.

### Comprobación en Chrome de la 4.2.50

Se utilizó Playwright con Chrome 159.0.8154.113 en un perfil temporal. Se abrió `sensibilidad.html#tramos` con una compilación en memoria que omitía el arranque general de sensibilidad para aislar el ensayo. Se mantuvieron intactos los ajustes y escenarios del perfil habitual.

- **Búsqueda generacional.** Mixto por tramos y Reparto, nacimiento en 1985 y cierre en 2070. Se comparó la pensión media durante la percepción con cinco niveles de rentabilidad entre el 0 % y el 4 %, sin refinamiento, con los diez deciles y el filtro de esfuerzo. Chrome indicó diez simulaciones nuevas, ninguna reutilizada, y mostró la tabla de márgenes.
- **Ficha e impresión.** Al pasar de D8 a D9 se conservaron el inicio de los anexos en 2069, la separación por caso y el gasto por origen. «Restablecer impresión» devolvió el inicio a 2027 y desmarcó ambas opciones. Con reservas y gasto por origen para 2027–2070 se generó un PDF de 20 páginas. Se extrajo texto de todas y se revisaron visualmente las páginas 5, 13 y 20. En la quinta se leen completos «Rendimiento» y los importes de caja. La página 13 muestra el cambio de caso y la última llega hasta 2070.
- **Guardado simulado.** Se comprobó el aviso de cancelación de la consulta D8 y el de bloqueo al abrir el archivo de progreso D9. Al cancelar con retraso una consulta D9 después de volver a D8, el aviso conservó D9 y mostró «Vista anterior».

**Pendientes.** Lectura visual de las demás páginas, cancelación y bloqueo en el selector nativo de Windows y lectura física de la hoja de la ET-5800 del ciclo previo. No se envió otra página a imprimir.

## PL-4.2.49 · Refinamiento acumulativo, recuperación y anexos por años

Base `a0e0a9a`. Método `actuarial-4.2.49`, consulta 18. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4249). La versión añade datos de control al progreso distributivo. Se mantienen los campos del escenario personal, la calibración, las fórmulas y las series económicas de referencia.

1. Al refinar, reanudar o recuperar el progreso se incorporan los niveles compatibles antes de asignar el presupuesto restante. Malla distingue los niveles anteriores y los nuevos. Ejecución cuenta simulaciones por caso.
2. El sondeo opcional explora intervalos donde empieza o termina la percepción comparable. Diagnostico identifica los puntos pendientes de esa frontera por grupo y distingue niveles sin comparación de comparaciones parciales.
3. Los ensayos compactos y las evaluaciones recuperadas comprueban prestaciones, cotizaciones, financiación y brecha estructural. Se validan los grupos generacionales y se mantienen los valores negativos admisibles del VAN y los rendimientos.
4. La importación mide lectura y validación, cálculo central y ensayos. Excluye la espera de los diálogos de confirmación. Solo sustituye la consulta al completar la operación. Se conserva el tiempo acumulado de un progreso compatible y se informa de evaluaciones descartadas.
5. Se identifica si el fallo sucede al abrir, escribir o cerrar. Cancelar el selector evita preparar el archivo. Solo se confirma la escritura al terminar el cierre. La consulta JSON muestra el mensaje junto a la exportación.
6. La ficha admite acotar los años de los anexos y separar los dos casos por página. Repite el nombre y el periodo del anexo. Estima la extensión a partir de las filas seleccionadas y su altura en A4 horizontal.

### Comprobaciones de la 4.2.49

- Pasaron 37 pruebas de actuarial-442, 445, 446, 447, 448, 449, engine-reference y round-13. El ejemplo sintético conserva el punto 3,125 % al pasar de 21 a 31 niveles y detecta la igualdad al 0,50 % en la frontera de percepción. Son controles del buscador, sin interpretación como previsión. Se comprobó un Progresivo con un 2 % adicional en 45 ejercicios. Se rechazaron series de prueba con prestaciones públicas incoherentes, pagos negativos o supervivencia fuera de rango.

### Comprobación en Chrome de la 4.2.49

- Playwright con Chrome local y perfil temporal en `sensibilidad.html#tramos`. Se compiló en memoria con el arranque general desactivado. El entorno de prueba omitió `favicon.svg`. Al recuperar el JSON de Mixto por tramos y reparto hasta 2070, el informe registró 22,9 s de sesión frente a los 0 s de la 4.2.48. El JSON de formato 18 exportado tras recuperar la consulta registró 0,019 s de lectura y validación, 22,884 s de cálculo central y 0 s de ensayos adicionales. La espera externa hasta observar el formulario actualizado fue de 25,2 s e incluye la presentación. También se recalculó una copia de prueba identificada como formato 17 de la 4.2.48. Sin excepciones de página.
- PDF de prueba para 1985 D8. Se estimaron 16 páginas de anexos para 440 filas y se obtuvieron 20 páginas en total, con el anexo ocupando parte de la quinta hasta la vigésima. Se revisó la composición de las 20 páginas en miniatura. Para 2069–2070 se obtuvieron dos tablas con diez filas por caso y encabezados distintos. Se verificaron los encabezados de versión y números de página y se comprobaron los límites de los caracteres extraídos del PDF. La primera extracción dejó 79 filas sin cotejar por la codificación de entrada. Al leer en UTF-8 y contrastar el texto por celdas, las 537 filas encontraron correspondencia dentro de sus páginas. Queda pendiente la lectura visual a escala real de las 20 páginas. La estimación depende de la escala y del navegador.

### Guardado en Windows y comprobaciones pendientes

- Se probó el módulo de guardado en una página local aislada con el selector real de Chrome y una muestra JSON exclusiva en Descargas. Se confirmó la sustitución al volver a leer el valor 2 en lugar de 1. El control de Windows no pudo capturar el diálogo. En otra muestra con bloqueo de escritura se agotó la espera de 90 s sin respuesta registrada y se verificó que el contenido original seguía intacto. La cancelación y el error de bloqueo nativos quedan sin confirmar. Se probaron por simulación la cancelación, el bloqueo al abrir y cerrar, la falta de espacio al escribir y la sustitución correcta. Se retiraron las dos muestras tras comprobar sus nombres y contenido.
- No se envió ninguna página a la impresora. La lectura física de la página de la ET-5800 del ciclo anterior sigue pendiente. No se modificaron los escenarios personales ni se publicó la versión.

## PL-4.2.48 · Continuidad de fondos, exploración por grupo e importación protegida

Base `81a2cc7`. Método `actuarial-4.2.48` y consulta 17. [Método y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4248). Se conserva la referencia numérica de la 4.2.47. Los campos nuevos permiten comprobar saldos y flujos. No cambian las reglas de pensiones, deuda, rentabilidad, fiscalidad, ni el almacén de escenarios personales.

1. CajaOrigen enlaza cada apertura con el cierre anterior. Informa del salto, la base y la tolerancia. Se rechazan ejercicios no consecutivos y saldos sin conciliar.
2. El sondeo opcional examina ambos extremos y posibles máximos y mínimos interiores. Malla muestra la separación mínima y máxima entre puntos. Se mantiene el límite de evaluaciones.
3. Diagnostico cuenta cobertura y tolerancia de manera independiente. Un cruce particular de D4 deja de aparecer como trabajo pendiente de D3.
4. La consulta importada se valida y recalcula en un trabajador separado. Solo se aplica tras terminar correctamente y si el usuario conserva la misma vista. Cancelar o fallar mantiene el cálculo anterior.
5. Se usa el mismo control de caja en los ensayos nuevos y al recuperar series de la versión actual. La recuperación parcial descarta evaluaciones incompatibles y recalcula las necesarias. Los progresos de la versión anterior aportan parámetros para recalcular.
6. La copia para Excel distingue las filas de datos de la cabecera. La exportación del libro muestra el resultado del guardado junto al botón. La impresión de la ficha identifica los casos en el encabezado y conserva la numeración.

**Comprobaciones dirigidas**

- 33 pruebas superadas en actuarial-442, 445, 446, 447, 448, engine-reference y round-13. Se contrastaron las cuatro series de referencia de 2026 a 2070. Se rechazó el salto sintético de 100 a 120 sin movimientos. En una simulación independiente de Mixto Progresivo con un 2 % adicional, las 132 filas de caja de 2027–2070 tuvieron salto máximo absoluto de 0 €. La serie compacta se recuperó sin errores.
- Con límite 150, las curvas sintéticas 149,98 + (x − c)² para c = 0,25 y 3,75 dieron puntos admisibles con mallas de 5, 9 y 17. Con 150,16 − (x − 2,5)² se distinguieron dos zonas con malla inicial de 5. También se ensayó un presupuesto de 6. Cinco trayectorias parciales fuera de tolerancia se contabilizaron como parciales. El cruce pendiente en 1,5 % se atribuyó a D4.

### Comprobación en Chrome de la 4.2.48

- Playwright con Chrome local y perfil temporal sobre `sensibilidad.html#tramos`, compilación en memoria, arranque general desactivado y sin cargar el icono. Mixto por tramos y reparto en 2070. Al intentar importar un cierre en 2060 con rentabilidad desde el 3 % hasta el 1 %, Chrome mostró «Desde debe ser menor que Hasta». Se conservaron el año 2070, los 201 botones y la exportación JSON habilitada. La cancelación de una segunda importación mantuvo los 201 botones de resultados y el cierre en 2070. Se recuperó una copia del JSON exportado en la prueba, cambiando su método a actuarial-4.2.47 y su formato a 16. Se comprobó el recálculo de parámetros compatibles, sin reutilizar series históricas ni acceder a escenarios personales. Sin excepciones de página. El libro de 54 hojas se abrió con openpyxl. En las 264 filas de CajaOrigen se comprobó la suma de ambos orígenes, el residuo anual y el enlace entre ejercicios.
- El PDF con ficha, reservas y 440 filas de gasto por origen generó 20 páginas con texto e identificador de versión en todas ellas. El aviso de 20–37 páginas se refiere solo a anexos anuales y es orientativo. No se comprobó visualmente cada página.
- Windows y Chrome con perfil temporal, datos ficticios y autorización para sustituir el portapapeles. El selector nativo confirmó el guardado de un JSON en Descargas y se leyó su método, formato 17 y D8. La cancelación del selector de guardado y el bloqueo de archivo se simularon. Quedan pendientes esos dos casos en el selector nativo y la sustitución de un fichero de prueba existente. No se sobrescribió un archivo de usuario. La tabla de 1.171 caracteres, 28 filas de datos más cabecera y cuatro columnas coincidió con el portapapeles tras normalizar saltos de línea. Se pegó en un libro vacío de Excel y se observaron decimales y diferencias negativas. Se deshizo el pegado y se cerró el libro sin guardarlo.
- Se revisó la primera página de la comparación neta y se envió desde el PDF a la única cola EPSON ET-5800 elegida. Trabajo 11, una página y una copia. Tras un estado inicial en pausa la cola quedó vacía y la impresora en estado normal. La salida física y su legibilidad requieren observación en la impresora. No se reenvió el trabajo.

Sin publicación.

## PL-4.2.47 · Márgenes fiscales, recuperación de consultas y caja por origen

Base 593b1fb, actuarial-4.2.47, consulta 16. [Método y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4247). La referencia económica conserva los importes de 2026–2070 y cambia el identificador de metodología para versionar la búsqueda y los informes. Se conserva el almacenamiento de los escenarios personales y se recalculan las series del formato 15 con sus parámetros.

- El buscador examina extremos del margen de cada límite cuando se solicita exploración local. Diagnostico separa datos ausentes, coincidencias inadmisibles, cobertura y puntos admisibles. Los motivos pueden solaparse.
- Los cortes de salario se validan en función del tipo de tramo. La consulta central se identifica aunque no haya ensayos adicionales. Se distingue una edición numérica vacía del cero. La copia para Excel separa avisos y tabla. La impresión estima el volumen de los anexos anuales.
- CajaOrigen concilia total, adicional y ordinario derivado. Se permiten rendimientos negativos y se rechazan pagos desconocidos o negativos fuera de tolerancia. En un Mixto Progresivo de prueba con un 2 % adicional, las 132 filas de las tres series de 2027–2070 tuvieron un residuo máximo absoluto inferior a 0,09 €.

**Pruebas dirigidas.** Pasaron 21 pruebas de actuarial-442, 445, 446, 447 y engine-reference. Con la deuda sintética 149,84 + (x − 2,5)², máximo 150 y exploración local activada se obtuvieron 5, 7 y 9 puntos admisibles sobre 16, 19 y 27 evaluados con mallas iniciales de 5, 9 y 17 y presupuesto 45. Con el mínimo por encima del límite no se encontró ninguna coincidencia admisible. También se verificaron una ratio sin denominador, límites simultáneos, caja incompleta, denegación de permiso y archivo bloqueado simulados.

**Chrome temporal.** Playwright con Chrome local, compilación en memoria de sensibilidad.html#tramos y arranque general desactivado. Mixto por tramos frente a reparto, 2070, generación 1985, supervivencia +20 % y presupuesto global. Se guardó la consulta central sin ensayos. La liquidez vacía activó el aviso y la protección ante un cierre sintético y deshabilitó la exportación. Se repuso el cero. Se exportaron cortes 15000 y 20000. El primer intento de comprobar el rechazo de cortes monetarios vacíos agotó la espera porque se mostraba el aviso genérico. Se unificó la validación y se verificó el aviso específico, conservando los cortes válidos. La importación del JSON por deciles con cortes vacíos restauró la consulta y completó el recálculo.

**Alcance de la comprobación en Chrome.** Se comprobó el mensaje de guardado local de la consulta central. La recuperación se probó importando el JSON exportado por deciles. Para el caso inválido se vaciaron los cortes de una copia en memoria del JSON monetario y se verificó que el formulario mantuviera los valores 15.000 y 20.000 €. El evento sintético beforeunload permitió verificar la protección de la página sin abrir el diálogo de cierre de Windows.

**Lectura independiente.** Se abrió el Excel con las advertencias tratadas como errores. En CajaOrigen se contrastaron apertura, cuotas, rendimiento, pagos, herencias, pérdidas, cierre y residuo para dos sistemas y 44 ejercicios. En CajaExtra y CompararRetorno se verificó el recuento de 88 y cuatro filas de datos, respectivamente.

**Salidas.** Al pasar a D8 se confirmó la copia numérica simulada de 1.171 caracteres, rectangular y sin fila de aviso. La copia documentada sí incluyó la advertencia. Para 440 filas anuales se indicaron 20–37 páginas adicionales orientativas. Se generó un PDF de 149.060 bytes sin validar cada página. Tras simular la cancelación del selector, la descarga alternativa generó un Excel de 7.881.871 bytes y 54 hojas. openpyxl verificó las 264 filas de CajaOrigen, sus residuos y la suma ordinario + adicional = total con tolerancia de 0,001 M€, además de 88 reservas, ocho filas de composición, 440 de gasto por origen y 352 de desglose patrimonial. Sin excepciones de página. El entorno de prueba omitió favicon.svg. Quedan pendientes el portapapeles de Windows, el selector nativo y la impresión física. Sin publicación.

## PL-4.2.46 · Fronteras, origen de reservas y consultas

Base 08f4e34. Método actuarial-4.2.46, consulta 15. [Método y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4246). Solo se actualiza el identificador de metodología en la referencia de 2026–2070. Se mantienen los importes, los supuestos centrales y el almacenamiento personal.

- El buscador refina los cambios de cada filtro aunque ambos extremos estén excluidos. Zonas informa de puntos admisibles consecutivos. VanObservado separa la diferencia de flujos del equilibrio con percepción en ambos sistemas.
- OrigenFondo separa ordinario y extra por reserva. CajaExtra concilia los flujos anuales. La sensibilidad global conserva el total anual y muestra el ajuste hipotético de cada fuente, sin transferencias en el motor.
- Se protege la vista modificada y se puede guardar sin repetir simulaciones. El formato anterior conserva parámetros y recalcula las series. Se añaden avisos de vigencia, estado de preparación de Excel y secciones de impresión seleccionables.

**Comprobaciones dirigidas.** Pasaron 19 pruebas distintas de actuarial-444 a 446 y engine-reference. Se corrigió el índice de una aserción nueva que sumaba importes en vez de variaciones y se repitió el archivo afectado. Con 5, 9 y 17 puntos iniciales se detectaron muestras admisibles en el intervalo sintético 2,30–2,70 %. Se probaron tres coberturas de VAN y sensibilidades −20 %, 0 y +20 %. En un progresivo sintético con 2 % adicional, el residuo anual absoluto de la caja extra fue inferior a 0,014 € en 2027–2070.

**Chrome 159.0.8154.113.** Playwright con perfil temporal, compilación en memoria de sensibilidad.html#tramos y arranque general desactivado. Mixto por tramos frente a reparto, 2070, generación 1985, rentabilidad real, VAN, búsqueda conjunta y supervivencia +20 % con presupuesto global. Se interrumpió Prueba46 tras una evaluación y se recuperó desde la lista local. Se reutilizó una y se calcularon nueve. Se comprobó edición a 2080 y vuelta a 2070. Al pasar de D3 a D8 se activaron el aviso y la protección ante un evento de cierre sintético. Se guardó la vista, se volvió a D3 y se restauró D8 con 10 reutilizaciones y 0 evaluaciones nuevas. Sin excepciones de página. El entorno de prueba omitió favicon.svg.

**Alcance de la comprobación en Chrome.** El progreso exportado registró D8 en el campo `payload.query.view.inspectOrigin`. La restauración desde la lista local devolvió D8 al selector tras cambiarlo a D3. El evento sintético comprobó la respuesta del manejador de cierre. No se abrió el diálogo de cierre de Windows.

**Verificación del Excel.** La lectura independiente trató las advertencias como errores. Se contrastaron la suma de las tres reservas, el gasto original más composición y ajuste, la conservación de cada partida en el supuesto por componente y la suma de ordinario y adicional. La tolerancia absoluta fue inferior a 0,001 M€. En CajaExtra y CompararRetorno se verificó el recuento de 88 y cuatro filas de datos, respectivamente.

**Salidas.** Copia simulada de 1.171 caracteres, cancelación simulada del selector y descarga alternativa. openpyxl abrió el libro de 59 hojas y 8.006.778 bytes. Se comprobaron 88 filas de reservas, ocho de composición, 440 de gasto por origen y 352 de desglose patrimonial, los recuentos de CajaExtra y CompararRetorno y la presencia de datos de búsqueda y VAN. La revisión visual en miniatura del PDF D8 con búsqueda de 12 páginas (130.037 bytes) motivó mantener juntas las tablas cortas y sus títulos y reducir los decimales en las tablas generales. Tras el ajuste se revisaron las nueve páginas en miniatura de una segunda ficha D3 sin búsqueda (110.479 bytes). Se comprobó la disposición general y la continuidad de las tablas, sin validar cada celda impresa. Quedan pendientes el portapapeles de Windows, el selector nativo y la impresión física. Sin publicación.

## PL-4.2.45 · Reservas, continuidad y comparación de retornos

Base 32aa1c6. Método actuarial-4.2.45, consulta 14. [Método y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4245). La nueva referencia de los cuatro sistemas en 2026–2070 cambia únicamente el identificador de metodología. No se modifican las hipótesis centrales, los importes de referencia ni el almacenamiento de escenarios personales.

- Se contrastan las reservas con los saldos de cohorte y las altas. Se protege el ensayo al cambiar de configuración, cerrar con ediciones o eliminar la copia correspondiente. La recuperación comprueba el recorrido acumulado, los flujos y los usos efectivos. El formato 13 se recalcula conservando parámetros.
- CompararRetorno separa el decil del perfil sintético. ComposicionAnual, GastoOrigen y BrechaDeciles distinguen gasto por componente, exposición y diferencias anuales y acumuladas. No se imputan derechos previos ni mortalidad individual.
- La copia para Excel recuerda el botón antes de esperar al portapapeles. Se aplaza la construcción del libro hasta elegir destino y se comprueba que el resultado siga vigente. La impresión con anexos usa A4 horizontal y avisa de cambios pendientes.

**Pruebas dirigidas.** Pasaron 24 pruebas de actuarial-435, actuarial-444, actuarial-445, engine-reference y round-13. Incluyen saldos que cuadran pero son imposibles, conversión incoherente, filtro y datos desconocidos, perturbaciones de ambos signos y nula, pasos ajenos a la sensibilidad, magnitudes incompletas y orden de selección, escritura y cancelación.

**Chrome 159.0.8154.113.** Playwright con perfil temporal, compilación en memoria de sensibilidad.html#tramos y arranque general desactivado. El primer intento superó el límite de espera de 65 s. Con más margen, la sesión reanudada terminó en 68,3 s. Prueba45, Mixto por tramos frente a Reparto, 2070, generación 1985 D3, rentabilidad real, búsqueda conjunta y supervivencia +20 % con prestación fija. Se recargó tras guardar una evaluación y se restauró desde la lista local. El JSON registró 1 reutilizada, 9 nuevas y 0 anteriores sin usar. Al editar a 2080 se conservó la tabla y el manejador canceló un evento de cierre de prueba. Deshacer devolvió 2070. Sin excepciones de página. El servidor simulado no incluyó el icono favicon.svg.

**Alcance de la comprobación.** En Generaciones y salarios se verificó la restauración desde la lista local. El JSON exportado permitió comprobar los contadores de ejecución. El ensayo de cierre usó un evento beforeunload sintético y comprobó que la página lo cancelaba al editar el horizonte. No se comprobó el diálogo de cierre del sistema. El lector independiente abrió el libro de 55 hojas y revisó las tablas seleccionadas, incluida la presencia de la cabecera de Ficha y el valor 5 de Malla en A2. La prueba de PDF confirmó la generación del archivo, sin inspección visual de cada página.

**Salidas.** Progreso de 564.310 bytes, copia simulada de 1.174 caracteres con confirmación de filas y columnas, PDF A4 con anexos de 103.774 bytes. Tras cancelar un selector simulado, la descarga alternativa produjo un XLSX de 7.744.815 bytes y 55 hojas. openpyxl con advertencias tratadas como errores verificó 88 filas de reservas, seis de composición, cuatro filas de CompararRetorno y conservación del presupuesto en 440 filas por origen. Quedan sin verificar la copia y el pegado reales en Windows, el diálogo nativo de guardado y la impresión física. Los cambios de configuración entre pestañas y el borrado de la copia se revisaron en código, sin prueba interactiva específica. Sin publicación.

## PL-4.2.44 · Reservas, recuperación y distribución

Se refinan las fronteras fiscales junto a los cruces, se separan las tres reservas y se distingue la recuperación tras déficit del primer saldo positivo. El perfil sintético se presenta aparte del grupo. La sensibilidad compara simultáneamente el gasto original, la prestación fija y el presupuesto fijo y su distribución ponderada. Se validan los progresos por evaluación y se avisa antes de sustituir trabajo pendiente. Se amplían impresión y Excel. Véase [el detalle del método](modelo/03-pensiones-sistemas.md).

El formato 13 recalcula las series del 12 conservando parámetros. Sin migrar ajustes ni escenarios guardados. La referencia del motor cambia solo de identificador metodológico porque se mantienen las cifras ordinarias de los cuatro sistemas en 2026–2070.

**Comprobación local.** Pasaron 27 pruebas dirigidas, incluidas las de referencia. Se reprodujo una frontera admisible del 2,5 % con mallas de 5 y 9 puntos y un cobro anterior a la primera cuota sin recuperación ficticia.

**Comprobación en Chrome 159.0.8154.113.** Base 359e6d0, actuarial-4.2.44, consulta 13. Playwright usó un perfil temporal y una compilación en memoria de sensibilidad.html#tramos con el arranque general desactivado. Se probó Generaciones y salarios de forma aislada.

- Mixto por tramos frente a Reparto en 2070, generación 1985 D3, rentabilidad real, búsqueda conjunta y supervivencia +20 % con prestación fija. Se guardó Prueba44 con actualización automática, se recargó tras la primera evaluación confirmada y se recuperó desde la lista local. El JSON exportado registró 1 evaluación reutilizada y 9 nuevas. Al editar el horizonte a 2080 aparecieron el aviso y la tabla anterior. Deshacer devolvió el horizonte a 2070.
- En la segunda ejecución sin búsqueda se generaron un PDF A4 con el anexo de reservas (75.625 bytes) y un Excel de 47 hojas (7.161.083 bytes). Tras declarar el estilo Normal, openpyxl 3.1.5 leyó el libro con las advertencias tratadas como errores. Se conciliaron 88 filas de Reservas y seis de Composicion con tolerancia inferior a 0,001 en las unidades de cada hoja. Se verificaron la cabecera de Ficha y dos filas de datos en RetornoPerfil. Sin errores de página.
- Copia simulada de 1.174 caracteres, descarga alternativa y PDF en memoria. Siguen pendientes el portapapeles real de Windows, el selector nativo de archivos y la impresión física. Sin publicación.

## PL-4.2.43 · Saldos del fondo y sensibilidad de prestaciones

Base c8c2572, actuarial-4.2.43, consulta 12. [Método y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4243). Se versionan la corrección de los saldos presentados, la malla y los indicadores. Se mantienen los importes de referencia ordinarios y los escenarios personales.

- En la ficha nacional, Niveles e Impactos se sustituye el flujo de redistribución anual usado como saldo colectivo por las reservas de cierre de las cohortes. Ensayo de control en 2070 con FLAGSHIP_PROGRESSIVE y retorno real 6,3125 %. Reserva colectiva 6.337.716,06 M€ frente a 10.494,16 M€ redistribuidos en activo ese año. Máximos absolutos anuales de los residuos de caja y desglose de saldos inferiores a 0,13 € en 2027–2070.
- Pasaron 29 pruebas de actuarial-438 a 443 y engine-reference en dos grupos. Se verificaron la tangencia en 1,5 % seleccionando D3 o D4, dos cruces con presupuesto corto, recuperación con recaída, escenarios de supervivencia y saldos independientes del flujo.
- Chrome 159.0.8154.113 aislado. Mixto por tramos y reparto hasta 2070, D3, rentabilidad, búsqueda conjunta y supervivencia +20 % con prestación fija. En Generaciones y salarios se activó la actualización automática y se guardó Prueba43. Se recargó la página tras la primera evaluación confirmada y se recuperó la consulta desde la lista local. Al cambiar el cierre a 2080 se verificaron el aviso de edición y la permanencia de la tabla. Recuperar parámetros anteriores restableció 2070. El bloque execution del JSON exportado confirmó 10 evaluaciones, 1 reutilizada y 9 nuevas. Progreso de 564.152 bytes, PDF de ficha de 60.578 bytes y XLSX de 7.328.760 bytes. En otra ejecución sin búsqueda, la ficha con anexo de supervivencia produjo un PDF de 68.117 bytes. Sin errores de página.
- Portapapeles simulado de 1.174 caracteres, descarga alternativa y PDF en memoria. Siguen sin verificarse el portapapeles real de Windows, su selector de archivos y la impresión física. Sin publicación.

## PL-4.2.42 · Condiciones, cobertura y recuperación

Base 6c28b47, actuarial-4.2.42, consulta 11. [Método y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4242). Se actualiza el identificador de referencia por los indicadores y el nuevo formato sin cambiar los importes del motor. Se conservan escenarios y ajustes personales.

- 19 pruebas de actuarial-439 a 442 y engine-reference. Se reprodujo una igualdad sintética fuera de límites por deuda y cobertura y se distinguió de un decil admisible. Se comprobaron TIR parcial y residual, conservación de totales con contrastes de ambos signos y cuatro referencias 2026–2070.
- Chrome 159.0.8154.113 aislado. Mixto por tramos y reparto hasta 2070, media D3, rentabilidad, diez deciles, cero refinamientos y sensibilidad del 20 %. En Generaciones y salarios se activó la actualización automática y se guardó Prueba42. Tras la primera evaluación confirmada se recargó la página durante el cálculo y se recuperó Prueba42 desde la lista local. El bloque execution del JSON exportado registró 10 evaluaciones, 1 reutilizada y 9 nuevas. Se comprobó que aparecía el ensayo de supervivencia y se abrió la ficha generacional para imprimirla en PDF. Sin errores de página en el recorrido completado. Progreso de 543.405 bytes, ficha generacional PDF de 58.544 bytes y XLSX de 7.272.427 bytes.
- En IndexedDB aislado se rechazó una revisión desactualizada y se conservó el respaldo 2 al sustituir una revisión 3 dañada por la 4. Cerrar una pestaña durante una transacción conservó el estado previo. En otra prueba se terminó únicamente el proceso Chrome temporal durante una eliminación sin confirmar. Al abrir el mismo perfil y origen se recuperó y verificó la revisión anterior. Se retiró el perfil temporal.
- La copia simulada produjo 1.174 caracteres. Se verificó escritura y lectura de JSON en almacenamiento privado con selector sustituido. Quedan sin validar el portapapeles de Windows, el selector nativo y la impresión física. No se usaron los datos del perfil habitual.

## PL-4.2.41 · Cobertura y equilibrios por decil

Base 983c1ff, actuarial-4.2.41, consulta 10. [Criterios y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4241). La referencia cambia de identificador porque cambian los indicadores y los datos reutilizables del buscador. Se conservan las cifras económicas de los cuatro casos ordinarios. Sin migración de escenarios personales.

- En dos simulaciones de reparto y progresivo para D3 de 2000 al cierre de 2050 se observan cero cobros y ninguna jubilación. Al pasar esos grupos al clasificador de pagos se obtiene «Sin jubilación observada». Los ceros no producen un umbral. Esta comprobación aisló la clasificación sin estimar una rentabilidad.
- Pasaron 22 pruebas seleccionadas de engine-reference y actuarial-438 a 441. Tras ajustar el diagnóstico final y los cortes se repitieron las 17 de análisis. Se comprueban también el denominador, los componentes, el presupuesto compartido y la compatibilidad de progreso.
- Chrome 159.0.8154.113 aislado. Mixto por tramos y reparto hasta 2070, rentabilidad, media de D3, diez deciles habilitados, sin refinamientos. En Generaciones y salarios se activó la actualización automática y se guardó manualmente el progreso con el nombre Prueba40. Al confirmar la primera evaluación se recargó la página durante la búsqueda. Se seleccionó Prueba40 en Progresos locales y se recuperó la consulta. El bloque execution del JSON exportado confirmó 10 evaluaciones, 1 reutilizada y 9 nuevas. La matriz central se recalculó. No se observaron errores de página. Progreso de 543.392 bytes, consulta JSON y XLSX de 7.180.966 bytes. Dos pestañas de prueba conservaron las revisiones 2 y 1 y rechazaron escribir desde una revisión desactualizada.
- El informe añade fecha y cobertura. PDF generado de 68.386 bytes y copia simulada de 1.174 caracteres. Escritura y lectura de JSON con acentos en un archivo privado de Chrome con selector sustituido. Siguen sin comprobarse el portapapeles de Windows, su selector nativo, la impresora física y la terminación forzosa del proceso durante la propia transacción. No se usó el perfil personal.

## PL-4.2.40 · Prestaciones y trayectorias por generación y decil

Base 4b3c241, metodología actuarial-4.2.40, consulta 9. [Método, límites y ejemplo](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-en-4240). Sin cambios en los ajustes ni en el almacenamiento de escenarios personales. Trabajo local.

- Conciliación nacional, transición por edad y decil, seguimiento hasta 2100, flujos y patrimonio separados, equilibrio por grupos con malla compartida y progreso con nombre. Se espera a la generación asíncrona del archivo antes de descargarlo.
- Pasaron 18 pruebas seleccionadas de actuarial-438, 439, 440 y engine-reference. Se conservan las cifras ordinarias de los cuatro casos en 2026–2070. Se conciliaron además 74 ejercicios por sistema en reparto y progresivo.
- Chrome 159.0.8154.113 aislado, compilación local en memoria. Mixto por tramos frente a reparto, 2070, rentabilidad y media de la generación para D3. En Generaciones y salarios se eligieron cero refinamientos y se completaron 10 evaluaciones nuevas. Se guardó manualmente Prueba40 y se descargó el progreso (491.940 bytes). Tras recargar la página y recuperar Prueba40 desde la lista local, la consulta JSON confirmó 10 evaluaciones reutilizadas y 0 nuevas. La matriz central se recalculó. El XLSX descargado ocupó 6.029.759 bytes. Sin errores de página observados.
- La copia produjo 1.174 caracteres con portapapeles simulado y la vista de impresión produjo un PDF de 67.604 bytes. Quedan sin verificar el portapapeles del sistema, el selector nativo, la impresión física y el cierre forzoso durante la escritura automática. La recarga probó un guardado manual ya completado.

## PL-4.2.39 · Comparación conjunta, recaídas y progreso persistente

Base e81f79d, metodología actuarial-4.2.39, consulta 8. [Método, límites y ejemplo](modelo/03-pensiones-sistemas.md#equilibrio-recuperación-y-progreso-en-4239). Sin cambios en la biblioteca personal ni publicación.

- Malla y precisión configurables, indicadores y filtros simultáneos, recuperación mantenida, liquidez por tramo e historial, progreso voluntario separado y estado al exportar. Los cambios analíticos conservan los 1.260 valores de referencia ordinarios. Pasaron 22 pruebas seleccionadas de engine-reference y actuarial-435 a 439.
- Doce simulaciones del motor predeterminado en 2070. Con 6,3125 % real, el progresivo queda 0,8820 €/mes por encima de reparto y 37,3932 puntos de PIB por encima en deuda. Tolerancia de 1 €/mes, sin igualdad exacta ni criterio de ganador. Las doce series pasaron el intercambio en memoria.

### Chrome 159.0.8154.113 aislado

- Compilación en memoria de Sensibilidad sin arranque automático de la matriz general. Mixto por tramos frente a reparto, 2055. Dos simulaciones nuevas del episodio en 11,3 s. Guardado en IndexedDB, descarga de progreso y recarga de página. Tras reconstruir el central se reutilizaron dos evaluaciones y no se ejecutó ninguna adicional. Sesión de recuperación de 15,3 s con central incluido, 40,1 s acumulados entre ambas sesiones. Se comprobó la persistencia tras recargar la página en el mismo perfil aislado. No se reinició Chrome.
- La descarga de progreso ocupó 68.948 bytes. Tras recuperar, el JSON de ejecución registró dos evaluaciones anteriores, cero nuevas y dos reutilizadas. Se generaron un PDF de 67.478 bytes y un Excel de 4.595.122 bytes. La prueba de copia tabular usó un portapapeles simulado. No se registraron errores de página en ese recorrido.
- Con selector sustituido por un destino privado del navegador, una primera lectura prematura del JSON falló. Tras la confirmación de cierre se leyeron los archivos de 8.032 y 4.556.526 bytes, con cabeceras de JSON de consulta 8 y XLSX. No se verificaron todas las celdas. Quedan sin comprobar el selector nativo del escritorio, el portapapeles del sistema y la impresión física.

## PL-4.2.38 · Hogar, umbrales y recuperación

Base 42776bf. Metodología actuarial-4.2.38, consulta 7, sin migrar escenarios personales. [Cálculos y límites](modelo/03-pensiones-sistemas.md#hogar-y-experimentos-en-4238).

- El cierre comparte flujo con el puente anual y distingue la pensión aislada. Cotas opcionales sobre renta total, cruces comparables y búsqueda acotada. Ensayos reanudables en la pestaña con estado en informes, crisis aisladas y recuperación. Acumulados de jubilación por nacimiento en la primera réplica, con pagos privados fuera de la media separados. La referencia ordinaria conserva las 1.260 cifras de la versión anterior porque la separación de canales del motor es opcional.
- Pasaron 19 pruebas seleccionadas entre engine-reference, actuarial-435 a 438 y guardado de 427. Casos sintéticos de margen familiar, límites, cruce asimétrico, dos equilibrios, interacción, permisos y agregación generacional. El buscador se verificó con una respuesta controlada, sin barrido real de todos los parámetros.

### Comprobación local en Chrome 159.0.8154.113

Perfil aislado y compilación en memoria de Sensibilidad sin arranque automático de la matriz general. Mixto por tramos y reparto en 2055, movilidad y cinco réplicas. Ocho simulaciones adicionales de crisis en 44,6 s. Copia tabular simulada, PDF en memoria, JSON y Excel generados. Una consulta sintética del formato 6 conservó la matriz al cancelar y se reanudó hasta completar dos evaluaciones en total. Sin errores de página.

En la comprobación final de 2055 sin movilidad, se abrió la tabla de prestaciones acumuladas por generación. En sus 108 filas se verificaron las 324 diferencias visibles entre alternativa y referencia (pública, privada y otros pagos), con tolerancia de redondeo inferior a 0,016 M€. Se generó el Excel en memoria (4.544.359 bytes) sin errores de página. La comprobación aritmética corresponde a la tabla de Chrome, sin revisión celda por celda del libro. Pendientes el selector nativo real, portapapeles del sistema e impresión física. Sin publicación.

## PL-4.2.37 · Crisis, cobertura, liquidez y sensibilidad

Base 0c7991d. Metodología actuarial-4.2.37 y consulta 6. [Fórmulas, criterios y límites](modelo/03-pensiones-sistemas.md#crisis-cobertura-y-saldos-en-4237). Sin migración de escenarios personales ni publicación.

- Se separan jornada fiscal y crisis, inicio supuesto y primera prestación simulada. Se añade ahorro opcional y reapertura de saldos. Se conserva el central al detener ensayos adicionales y se distinguen pasos recortados. Conciliación de deuda con caja y quitas independientes, anclas de episodio comunes e informe de supuestos separado.
- Pasaron 13 pruebas seleccionadas de engine-reference, actuarial-435, 436, 437 y guardado de 427. Referencia con los mismos 1.260 valores de 4.2.36. La prueba de deuda detectó un millón de euros de descuadre sintético. Se corrigió el aviso de déficit por residuos de redondeo.

### Comprobación en Chrome 159.0.8154.113

- Perfil aislado. Compilación en memoria de Sensibilidad sin iniciar la matriz general. Mixto por tramos y reparto en 2055 con movilidad y cinco réplicas. 20 simulaciones adicionales en 130,1 s y 149,7 s desde el clic. La medición previa de 141,62 s en Node solo cubría los ensayos y no permite concluir una aceleración. Segundo recorrido con episodio combinado 2008–2009 anclado en 2040, 15,2 s adicionales. Una consulta sintética de formato 5 recuperó la misma matriz. Cancelar los ensayos mantuvo el central.
- JSON, Excel y PDF generados en memoria, sin desbordamiento horizontal en la ventana del informe. Se comprobaron el selector simulado al cancelar, el guardado y fallo con dobles de prueba y la igualdad entre copia simulada y alternativa manual. Quedan fuera el diálogo nativo real, portapapeles del sistema e impresión física. Los intervalos de cruce no se refinan mediante nuevas simulaciones. No se imputan saldos desconocidos sin datos que los acoten.

## PL-4.2.36 · Relevo salarial, liquidez y comparación emparejada

Base f7d3348. Metodología actuarial-4.2.36, consulta 5. Sin migrar el estado personal ni escribir escenarios. [Seis bloques, fórmulas y límites](modelo/03-pensiones-sistemas.md#salarios-liquidez-y-pruebas-emparejadas-en-4236).

- Se corrigió el filtro de edad que exigía además cotizaciones y el uso de empleo posterior como referencia. Se añadieron el puente anual, la evidencia congelada europea, episodios opcionales de cartera y tensión, sensibilidad emparejada y conciliación bruta con informes trazables.
- Pasaron las nueve pruebas de engine-reference, actuarial-435 y actuarial-436. Se conservan las 1.260 cifras ordinarias de 4.2.35. Se reprodujo el JSON europeo. Se probó el episodio combinado con motor real y los pasos y cruces con una función de respuesta controlada. Queda sin medir el recorrido completo de diez simulaciones adicionales por caso.

### Comprobación local en Chrome 159.0.8154.113

- Perfil aislado, compilación en memoria de Sensibilidad sin arranque automático de la matriz general. Mixto por tramos y reparto en 2055, movilidad y cinco réplicas. Se ensayó 2008–2009 combinado. Tras corregir el filtro se comprobó Solo edad con doble escala, D4 y réplica 2, sin alterar la matriz. Se verificó la metodología actuarial-4.2.36 del JSON. En la segunda ejecución se generaron un Excel de 4.544.263 bytes y un PDF de 53.035 bytes. El tamaño acredita la generación de los archivos, sin validar cada celda ni la maquetación impresa. Una consulta sintética con estructura 4 de la 4.2.35 se recalculó con idéntica matriz. Sin errores de página.
- Se capturó la copia con portapapeles simulado y se generó PDF en memoria desde la ventana de impresión. Quedan fuera el guardado nativo, el portapapeles del sistema y la impresión física. Sin perfil habitual ni publicación.

## 22/12/2026 · PL-4.2.35 · Consulta independiente y renta disponible

Base 04bfab8. Metodología actuarial-4.2.35, consulta 4, estado personal 55 sin migración. [Modelo y límites](modelo/03-pensiones-sistemas.md#consulta-jubilación-e-ingreso-disponible-desde-4235).

1. El cálculo conserva las diez carreras del nacimiento por réplica. La vista elige decil y réplica sin cambiar la matriz. Las intervenciones se declaran aparte.
2. Un ingreso autónomo desconocido conserva el valor ausente y tiene columna propia. Las bases se mantienen.
3. Edad de inicio y filtro contributivo opcionales sobre la parte pública imputada. No se calcula una nueva base reguladora individual.
4. Escenario neto aislado del presupuesto, tipos efectivos o doble escala estatal ilustrativa, segundo perceptor y gastos. Fiscalidad desactivada de inicio.
5. Resultados por origen y convergencia entre réplicas, sin percentiles extremos con un único dato. Continúa pendiente una validación con historiales externos independientes.
6. Movimientos patrimoniales y mutualización nacional de referencia separada del ajuste del perfil. Sin atribuir solidaridad no identificada. Copia e impresión de la comparación.

### Verificación local

- Pasaron 9 pruebas de actuarial-435, actuarial-434 y engine-reference. La referencia conserva las 1.260 cifras ordinarias de 4.2.34. Se recorrieron D1–D10, se compararon matrices y se probaron ingresos desconocidos, filtro, netos y tramos.

### Comprobación en Chrome 159.0.8154.113

Se usó Playwright con Chrome sin interfaz en contextos temporales, compilación en memoria, red externa bloqueada y cálculo independiente de tornado omitido. El perfil habitual y la biblioteca personal quedaron fuera del ensayo.

1. En Sensibilidad → Experimentar con los tramos salariales → Generaciones y salarios se comparó el mixto por tramos con reparto en 2055. Se guardó una consulta sin movilidad con los módulos de la 4.2.34 (04bfab8).
2. En la 4.2.35 se eligió movilidad estadística con cinco réplicas para la generación de 1985. Se pasó de D3 a D4, se consultó la segunda réplica y se activó la doble escala estatal ilustrativa sin filtro contributivo. El texto de la matriz permaneció idéntico al cambiar de decil y tras activar la estimación fiscal.
3. Se recuperaron los JSON de ambas versiones. Tras cada recálculo se comparó el texto completo de la matriz visible con el de la consulta de origen. Ambas comparaciones coincidieron y el recorrido terminó sin excepciones de página.

### Excel y recuperación de cifras

Excel de escritorio abrió en lectura las 23 hojas. Carrera contenía 99 filas y Trayectorias 11, incluidas las cabeceras. En Disponible se verificó para ambos sistemas que la pensión bruta menos los dos impuestos estimados coincidía con la pensión neta. Los importes mensuales del ensayo fueron 1.283,72 € en mixto por tramos y 1.583,26 € en reparto.

Al exportar de nuevo tras recuperar el JSON 4.2.35 se cotejaron 92.082 celdas de las hojas XML. Todas las cifras coincidieron. Solo cambiaron dos identificadores de origen en B6 y B7 de la hoja 13, de bands y payg a import0 e import1. La comprobación de la 4.2.34 se limitó a la matriz visible.

### Copia e impresión

La copia simulada recibió 1.216 caracteres. En el primer intento se solaparon dos órdenes de impresión. Se repitió la prueba con una única salida automatizada a PDF y se revisó visualmente la página A4 vertical, sin cortes visibles. Se utilizó la descarga alternativa. Quedan sin comprobar el selector nativo de guardado, el portapapeles real y la impresión física.

## 22/12/2026 · PL-4.2.34 · Seguimiento laboral por origen

Base c361b39. Metodología actuarial-4.2.34, consulta 3, estado personal 55 sin migración. [Modelo y límites](modelo/03-pensiones-sistemas.md#seguimiento-por-origen-desde-4234).

1. Datos INE versionados de las operaciones 140 y 205. Contrastes anuales por recuentos externos y continuidad oficial trimestral separada. Pendiente el contraste anual independiente de historiales reales.
2. Entrada, primera base y salida del perfil. Personas y exposición equivalente se distinguen en la media salarial. Los años sin base dejan de confundirse con años sin desvío.
3. Hasta cien réplicas emparejadas para el nacimiento elegido, con percentiles y selección de trayectoria. La matriz conserva la primera. Se informa de exposición insuficiente sin crear cotizaciones.
4. Escala relativa histórica 2008–2024 y referencia de apertura. Las obligaciones nacionales permanecen en el motor.
5. Sensibilidades salariales por sexo y base autónoma hipotética, sin aplicar a esa base el desvío por umbral del Régimen General.
6. Detalle anual y libro por origen. Las partidas de grupo se distinguen de los importes representativos individuales. Ajustes incluye reasignaciones y no identifica transferencias solidarias puras.

### Comprobaciones dirigidas

- Pasaron 10 pruebas de actuarial-434, actuarial-433 y engine-reference. La referencia conserva las 1.260 cifras ordinarias de 4.2.33 al cambiar únicamente la consulta distributiva.

### Comprobación en Chrome 159.0.8154.113

Se utilizó Playwright con Chrome sin interfaz, en contextos temporales, con compilaciones en memoria y solicitudes externas bloqueadas. Se omitió el cálculo independiente del gráfico de tornado. La prueba dejó fuera el perfil habitual y la biblioteca personal.

1. En Sensibilidad → Experimentar con los tramos salariales → Generaciones y salarios se comparó el mixto por tramos con reparto en 2030. Los módulos de consulta y motor de 9ed567b (4.2.32) y c361b39 (4.2.33) generaron sus propios JSON sin movilidad.
2. En 4.2.34 se seleccionó movilidad estadística con cinco réplicas y seguimiento de la segunda. Se descargaron JSON y XLSX por la vía alternativa del navegador y se abrió «Seguir una vida laboral».
3. En el primer intento, la automatización leyó el estado de la consulta anterior. Se corrigió la espera del ensayo y se confirmó cada importación por separado. Tras cada recálculo se comprobó que la matriz tenía celdas consultables y que el selector de seguimiento coincidía con el formato recuperado. Las tres consultas se completaron sin excepciones de página.

| JSON de origen | Formato | Seguimiento tras importar en 4.2.34 |
|---|---|---|
| 4.2.32 | 1 | Desactivado, referencia anterior |
| 4.2.33 | 2 | Desactivado, referencia anterior |
| 4.2.34 | 3 | Activado, movilidad estadística |

El recorrido comprueba la recuperación y el recálculo. No se cotejó cada cifra de las matrices importadas con su original.

### Excel e impresión

Excel de escritorio abrió en modo de lectura el XLSX de 19 hojas. Carrera tenía 49 filas y Trayectorias 11, incluidas las cabeceras. Chrome generó en memoria un PDF A4 apaisado de 135.623 bytes. Quedaron sin comprobar los cortes visuales, la impresión física, el portapapeles del usuario y el selector nativo de guardado.

## 22/12/2026 · PL-4.2.33 · Calibración por edad y carreras

Base 9ed567b. Metodología actuarial-4.2.33. Consulta distributiva 2. Estado personal 55 sin migración. [Modelo, fuente y límites](modelo/03-pensiones-sistemas.md#calibración-y-saldos-por-origen-desde-4233).

1. EPA 2025, uniforme corregida, índices propios y reproducción 4.2.32. La matriz condiciona la composición a la edad. Los perfiles internos son reconstruidos.
2. Cálculo por centil de jornada, tope y umbral con los tres criterios del motor.
3. Derechos, altas y pagos anteriores por bases previas estimadas o por décimas.
4. Movilidad estadística con semilla, interrupciones y jornada parcial. Tasas experimentales.
5. Saldos ordinarios y adicionales por origen con rendimiento imputado por exposición y conciliación con las reservas de cierre.
6. Contraste temporal 2024–2025 y sensibilidad factorial opcional de dos variables. El error máximo absoluto del perfil relativo fue 2,78 % en 25–34 años. No se validan historiales individuales, probabilidades de transición ni pensiones futuras.

La referencia de motor conserva las 1.260 cifras de 4.2.32. Solo cambia su identificación porque el nuevo detalle se solicita bajo demanda sin alimentar la proyección nacional. Las consultas JSON 1 de 4.2.32 se abren en modo anterior. Los progresos de ensayo formato 4 de esa versión ofrecen recálculo. No se escribe en la biblioteca de escenarios.

### Verificación local

- Pasaron las ocho pruebas de actuarial-432 y engine-reference en conjunto. La prueba nueva de márgenes detectó una salida incompleta de cinco columnas. Tras corregirla pasaron las tres pruebas de actuarial-433, incluidos los diez márgenes, las cuentas con ahorro adicional, la continuidad de saldos y la compatibilidad. Un ensayo exploratorio anterior del mixto por tramos hasta 2070 completó 748 conciliaciones.

### Comprobación en Chrome 159.0.8154.113

Se utilizó Chrome sin interfaz con Playwright, perfiles temporales, compilación local en memoria y solicitudes externas bloqueadas. El perfil habitual y sus escenarios quedaron fuera de la prueba.

1. **Comparación de 2030.** En Sensibilidad → Experimentar con los tramos salariales → ¿A quién afecta la reforma? se eligió movilidad estadística experimental y se activaron las cuatro combinaciones de crecimiento salarial y rentabilidad. Se comprobó que la consulta del mixto por tramos frente a reparto terminó y generó una matriz con celdas consultables. Al guardar el JSON mediante el selector nativo, la automatización agotó el tiempo de espera sin detectar una descarga.
2. **Descarga alternativa.** En un segundo recorrido se aisló el cálculo independiente del gráfico de tornado y se deshabilitó el selector nativo solo en el perfil de prueba. Se mantuvieron el año, los sistemas y la movilidad, esta vez sin el contraste conjunto. Se leyó el JSON exportado con metodología actuarial-4.2.33 y trayectoria sample. Se descargó un XLSX de 2.820.907 bytes.
3. **Compatibilidad.** Sobre una copia en memoria del JSON anterior se cambió la cabecera a formato 1 y metodología actuarial-4.2.32 y se fijó la trayectoria estable. Tras confirmar la importación y el recálculo se verificaron la selección del modo anterior y la aparición de la matriz sin movilidad. El archivo era sintético y conservaba campos de la versión nueva.

Los dos recorridos completaron la consulta sin excepciones de página. Quedaron sin verificar el guardado nativo de extremo a extremo y la apertura del libro en Excel de escritorio.

## 22/12/2026 · PL-4.2.32 · Generaciones y salarios

Base `62dcdbd`, metodología `actuarial-4.2.32`, consulta distributiva 1, estado personal 55. [Modelo y límites](modelo/03-pensiones-sistemas.md#generaciones-y-salarios-desde-4232).

- La vista se calcula bajo demanda en un trabajador independiente. El cruce es sintético. Se conservan las cuentas por nacimiento y se estiman los pesos internos mediante diez perfiles de origen. Se separan datos del motor, hipótesis laborales y partidas sin historia salarial. Los saldos de los grupos se estiman en cada cierre. Las reasignaciones y ajustes no son rentabilidad. No hay un panel longitudinal observado ni una simulación jurídica de cada persona.
- Se comparan configuraciones compatibles desde 2027, con tipos adicionales propios, igualados o a cero. La matriz presenta composición, movilidad, desigualdad entre perfiles, brechas y detalle temporal. Consulta JSON independiente con recálculo y libro con auditoría anual. Los criterios no ordenan sistemas.
- Las carreras admiten rendimientos al cierre, durante las doce mensualidades siguientes o en caja para la meta. Los saldos líquidos se conservan al fallecer o cerrar la observación.

### Comprobaciones locales con datos ficticios

1. Pasaron 13 pruebas de actuarial-432, actuarial-431 y engine-reference. Las 1.260 cifras de referencia coinciden con 4.2.31. Se contrastaron cuotas, agrupación por 1/5/10 años, perfiles, desigualdad, referencia nula, calendarios de caja y compatibilidad del progreso anterior.
2. En la primera comprobación hasta 2070 conciliaron los cuatro sistemas ensayados (reparto, nocionales, capitalización y mixto por tramos). Al ampliar el detalle de fondos se verificaron de nuevo reparto y tramos con y sin ahorro extra. Se comprueba cada año con tolerancia numérica relativa. Una discrepancia detiene la consulta.

### Comprobación en Chrome 159.0.8154.108

Se usó Chrome local sin interfaz mediante Playwright, con un perfil temporal aislado y datos ficticios. En sensibilidad.html, desde Tramos, se comparó el mixto por tramos con reparto en 2050. El umbral anual era de 30.000 € de 2026 y se destinaba a capitalización el 50 % del exceso. Ambos sistemas tenían el ahorro adicional a cero.

1. **Sin movilidad.** Se pasó de la pensión a la cuota desviada y se abrió el cuarto decil de la generación 1975–1979. La pensión mensual estimada fue de 1.849,62 € en el mixto y 2.100,19 € en reparto. La diferencia mostrada (−250,56 €) se calcula antes de redondear cada importe. Se descargaron JSON y Excel. Tras cambiar a quintiles, se importó el JSON y se confirmó el recálculo. La consulta recuperó los diez deciles.
2. **Con ascenso.** Tras ampliar el detalle de fondos, se ensayó el paso del tercer al quinto decil a partir de los 40 años. Se abrió la generación 1975–1979 en el tercer decil, agrupada por posición de origen. Se exportaron JSON y Excel, se pasó a quintiles y se verificó el corte de 30.000 € en la vista por importes.

Ambos recorridos terminaron sin excepciones de página. El ensayo comprueba la consulta y su intercambio con datos sintéticos. El perfil habitual y sus escenarios quedaron fuera de la prueba.

### Verificación del libro en Excel

Excel de escritorio abrió en lectura el libro de ascenso sin reparación. Once hojas, 314 filas de cuotas verificadas, 816 conciliaciones y residuo absoluto máximo de 0,02099609375 en la columna F. El residuo se mide en unidades originales antes de presentar los importes en millones. La comprobación de sumas no valida la distribución imputada como dato observado.

## 22/12/2026 · PL-4.2.31 · Suficiencia, supervivencia y riesgo financiero

Base `c7bb93c`. Metodología `actuarial-4.2.31`, carreras 4, progreso 4, estado personal 55. [Detalle del modelo individual](modelo/03-pensiones-sistemas.md#riesgo-durante-la-jubilacion-desde-4231).

- Se separan cumplimiento contractual y suficiencia hasta el horizonte elegido. Los cierres distinguen herencia, garantía pendiente y saldo de supervivientes. Se identifican las cuentas inicialmente vacías.
- La referencia fija y la alternativa comparten calendario financiero y supervivencia. Se incorporan persistencia, crisis, estrategias de cobro, intervalos de muestreo y comparación entre semillas. Las hipótesis son ilustrativas. La renta externa se introduce manualmente.
- Los cálculos de carreras se ejecutan en segundo plano. Los gráficos, las tablas y el libro de carreras proceden del mismo resultado. Sin cambios en la financiación nacional ni en el almacén personal.

### Comprobaciones locales con datos ficticios

Pasaron 17 pruebas de actuarial-429, actuarial-430, actuarial-431 y engine-reference en la primera ejecución. Tras completar el desglose por edad se repitieron las cinco específicas de 431, incluida la nueva comprobación de la retirada automática sin meta. Coinciden con 4.2.30 los 1.260 valores de referencia de cuatro sistemas.

### Recorrido verificado en Chrome 159.0.8154.108

Se abrió sensibilidad.html desde un servidor local en un perfil temporal con tráfico limitado al servidor. Se usó una carrera ficticia de centil 75. El perfil habitual y los escenarios personales quedaron al margen.

1. Se compararon la retirada fija y la reserva heredable en 100 trayectorias sin choques, con semilla 72 y supervivencia fija hasta los 90 años inclusive. Desde los 65 años se solicitaron 500 €/mes durante diez años para completar 300 € de renta externa hasta una meta de 800 €. La estrategia fija cumplió los 120 pagos. Desde los 75 quedaron 192 meses con insuficiencia y una brecha de 96.000 €. La reserva de 30.000 € adelantó la primera insuficiencia a los 70 años y dio una brecha de 120.591,37 € en este ejemplo.
2. Se exportó la carrera en JSON de formato 4. Se inició y canceló una ejecución de 10.000 trayectorias. La interfaz indicó que conservaba el último resultado en pantalla y en Excel. Tras vaciar la lista temporal se importó el JSON y se comprobó el horizonte de necesidades hasta el final.
3. Con crisis, fallecimiento simulado y retirada adaptable se repitió el cálculo cambiando solo la semilla de 72 a 73. Apareció la comparación con la ejecución anterior y se descargó el libro de carreras.
4. Se completó otra ejecución de 10.000 trayectorias con persistencia, supervivencia ponderada y agotamiento automático al plazo. Se contaron seis gráficos, tres por estrategia. Se importó después una copia sintética de formato 3 y se verificaron los valores anteriores de plazo contractual y retirada fija. El recorrido terminó sin excepciones de página.

### Comprobación del libro exportado

Excel de escritorio abrió en lectura el libro de la comparación con crisis. Se cotejaron las semillas y se conciliaron los ingresos de 52 filas de supervivencia con la renta externa, la vitalicia y la cuenta.

## 22/12/2026 · PL-4.2.30 · Modalidades, riesgo e informes comparativos

Base `ec19bbc`, metodología `actuarial-4.2.30`, progreso 4, carreras 3 y estado personal 55. La biblioteca y las reglas nacionales se conservan. [Fórmulas y alcance](modelo/03-pensiones-sistemas.md#ensayos-desde-4230).

- Cada modalidad desglosa su propio capital. El objetivo opcional de renta permite descontar una renta externa real constante introducida por el usuario. Sin objetivo positivo el impago queda sin evaluar. Se identifican agotamiento anticipado y pérdida neta.
- El progreso valida criterios antes de guardar. La restauración avisa y permite rescatar las cuentas si fallan preferencias visuales. Se puede repetir el muestreo con su semilla. La frontera admite media ponderada, duración exigida, recaída posterior y motivos de exclusión.
- El informe compara con A o R cuando esté disponible. Resumen, texto, tabla, HTML e impresión separan el detalle técnico. Se ofrece selección manual si se deniega copiar.

### Comprobaciones focalizadas

1. Pasaron 17 pruebas de actuarial-428, actuarial-429, actuarial-430 y engine-reference. Se contrastaron directamente los 1.260 valores de referencia de cuatro sistemas con 4.2.29. La compatibilidad con progreso 3 se comprobó en la decisión de recalcular, sin migrar archivos personales.

### Comprobación en Chrome 159.0.8154.108

Se abrió sensibilidad.html desde un servidor local en un perfil temporal con datos ficticios y tráfico limitado al servidor. El perfil habitual y su biblioteca quedaron al margen. La primera ejecución detectó que el selector de trayectorias se leía como un campo numérico. Tras corregir la lectura se repitió el recorrido.

1. Se calcularon siete posiciones. En 2050 las dos posiciones de la matriz quedaron en la frontera al maximizar la pensión media y minimizar la deuda en años de ingresos. Se seleccionó después la transición completa (2027–2070).
2. Se simularon dos carreras con semilla 72, meta de 800 €/mes y renta externa de 300 €/mes. La retirada objetivo de la cuenta fue de 500 €/mes.
3. Para M1-1 frente a R (reparto independiente) se verificó la referencia en el resumen, el informe y la tabla de copia. Los textos de esta prueba midieron 1.438, 2.530 y 594 caracteres respectivamente. Se simuló la escritura y la denegación del permiso. Al denegarlo apareció el campo de copia manual. Se conservó el portapapeles del sistema.
4. Se interceptó la llamada de impresión y se generaron PDF en memoria desde las ventanas de Chrome. El resumen ocupó una página A4 sin anexo y el informe completo cuatro con anexo. No se probó una impresora física.
5. Con duración cero se bloqueó el guardado. Con dos años se exportó el JSON incluyendo las carreras. Tras vaciar la lista temporal y cambiar la semilla a 44, la importación recuperó las siete posiciones, la referencia R, la duración de dos años y la semilla 72. Se repitió el muestreo. Otra copia con criterios visuales dañados permitió recuperar las siete posiciones y avisó del restablecimiento de criterios. El recorrido final terminó sin excepciones de página.

### Comprobación de las exportaciones

Excel de escritorio abrió ambos libros en lectura sin reparación. Se comprobaron catorce asignaciones de capital, ocho filas de trayectorias, objetivo de cuenta 500 €, semilla 72, diferencia de pensión frente a R y periodo 2027–2070. El residuo absoluto máximo en 264 filas de conciliación fue de 0,00666 € aproximadamente.

## 22/12/2026 · PL-4.2.29 · Cobros, trayectorias y comparación por periodos

Base `8854392`. Metodología `actuarial-4.2.29`, progreso 3 y estado 55. Sin migración de la biblioteca ni cambios en los supuestos nacionales. [Criterios y fórmulas](modelo/03-pensiones-sistemas.md#ensayos-desde-4229).

- La devolución se valora comprobando si existe una renta financiable. La cuenta distingue vencimiento previsto y falta de pago. Las trayectorias comparan carreras con los mismos choques de calendario.
- Se cotejan bases generacionales, se guardan las preferencias de la frontera y se genera un informe relativo al control A. Las opciones de comparación no asignan pesos ni modifican el escenario.

### Comprobación local con datos ficticios

- 16 pruebas superadas en actuarial-427, actuarial-428, actuarial-429 y engine-reference. Coinciden los 1.260 valores de referencia de cuatro sistemas con 4.2.28. Se probaron garantías a tipos negativos, cero y positivos, vencimiento en el mes 720, cancelación del muestreo, volatilidad cero, orden de las carreras y ocho cambios de columnas generacionales.

### Recorrido verificado en Chrome 159.0.8154.108

Se utilizó un perfil temporal con datos ficticios y tráfico limitado al servidor local. En sensibilidad.html se cargó el módulo de ensayos sin inicializar el análisis general de la página. El perfil habitual y su biblioteca quedaron al margen de la prueba.

1. En 4.2.28 se detuvo la matriz tras la primera de siete posiciones y se guardó el progreso. Tras reanudar y guardar la consulta completa, la parcial quedó como respaldo.
2. En 4.2.29 se recuperaron por separado la última copia y el respaldo. Se confirmó el recálculo de los ejes. Los resultados de las siete configuraciones coincidieron en ambos recorridos.
3. Se eligieron mayor pensión media y menor deuda en años de ingresos. En 2050 las dos posiciones de la matriz quedaron en la frontera. Se cambió a la transición completa y se seleccionó una posición. El HTML descargado contenía el apartado de generaciones y no mostraba undefined ni NaN.
4. Se exportó el progreso con dos carreras, se vació la lista de prueba y se cambió el periodo a un año. Al importar el JSON se recuperaron las siete posiciones, ambas carreras, la transición completa y la ficha elegida. No se registraron excepciones de página.
5. Tras incorporar la hoja Trayectorias se repitió la importación en otro perfil temporal, se ejecutó el muestreo y se descargó el libro de carreras. Quedaron sin probar la impresión y el portapapeles.

### Comprobación de los libros exportados

- Excel de escritorio en lectura abrió los dos libros sin reparación. Informe tenía quince apartados y Frontera dos posiciones. En 264 filas de conciliación el mayor residuo absoluto fue de 0,00666 € aproximadamente. Tras añadir Trayectorias se repitió la importación en Chrome y se comprobaron en Excel ocho filas y la semilla 2026. Los libros y las copias usados son temporales.

## 21/12/2026 · PL-4.2.28 · Valoración, generaciones y frontera de Pareto

Base `0c4ec6c`, metodología `actuarial-4.2.28`, progreso 2 y estado 55. La biblioteca personal mantiene sus claves. Los contratos individuales y las trayectorias ilustrativas no se trasladan a la financiación nacional. [Supuestos y fórmulas](modelo/03-pensiones-sistemas.md#tramos-salariales).

1. El progreso aporta denominadores de los indicadores y acumuladores de generaciones. Al recuperar se contrastan los cocientes, los saldos y las fechas de riesgo y límites. Las versiones 4.2.25–27 permiten recuperar ejes y recalcular con las hipótesis actuales.
2. La edad visible, el plazo de cobro y la duración actuarial son independientes. La vitalicia incluye el factor completo del motor. El saldo terminal de las cuentas y la cola vitalicia se identifican por separado.
3. Hay bloques de crisis, series netas personalizadas e inversión del orden. Se miden caídas, recuperación, rentabilidad del partícipe y agotamiento. La retirada calculada con rendimientos conocidos es ilustrativa.
4. Garantía temporal, devolución parcial y capital dividido se valoran como alternativas excluyentes. Solo la parte invertida asume las variaciones de mercado posteriores a la contratación.
5. Se registran por generación patrimonio, reservas colectivas, saldos nocionales, derechos anuales, herencias transmitidas, cobertura y valor de flujos a 2026. Se evita sumar promesas y patrimonio.
6. La matriz permite elegir objetivos y sentido de preferencia sin asignar pesos. Las posiciones incompletas no dominan. El Excel recoge la frontera si se han elegido criterios suficientes.

### Comprobación en Chrome 159.0.8154.108

Se usaron datos ficticios, un perfil temporal y compilaciones locales en memoria. Se bloqueó la red externa y se omitió el cálculo independiente del gráfico de tornado para aislar Sensibilidad.

1. Se compiló la 4.2.27 desde el commit 0c4ec6c. Con un suelo de 35.000 € y objetivos del 0 % y del 57 %, se canceló tras completar una de siete posiciones y se guardó el progreso. Se reanudó el cálculo y se guardó la copia completa, dejando la parcial como respaldo.
2. En la 4.2.28 se recuperaron los ejes de ambas copias por separado. Tras recalcular, los siete conjuntos de resultados coincidieron exactamente.
3. En 2050 se eligieron mayor pensión media y menor deuda en años de ingresos. Las dos posiciones de la matriz quedaron en la frontera bajo esos criterios.
4. Se duplicó una carrera del centil 75 y se aplicó a la copia una crisis al jubilarse con retiradas de 1.200 €/mes. Se descargaron los dos libros y el JSON de progreso con las carreras. Tras vaciar el comparador se recuperaron ambas carreras y las siete posiciones.
5. Tras incorporar la validación de fechas, se exportó y recuperó otro ensayo con descuento generacional del 2 %. Chrome confirmó las cinco posiciones con las cuentas comprobadas.

### Excel y comprobaciones del motor

- Excel de escritorio abrió en lectura los dos libros ficticios con macros desactivadas. Valoración contenía doce filas para dos carreras, Riesgo cincuenta y Frontera dos. Se comprobaron los residuos técnicos de las dos vitalicias puras y sus variantes garantizadas y con devolución. En la primera carrera, con 56.204,38 € de capital, se observaron 222,95 €/mes de vitalicia pura, 221,12 € con garantía y 216,53 € con devolución. El residuo absoluto máximo en las 264 filas de conciliación fue inferior a 0,007 €.
- Se superaron las 15 pruebas seleccionadas de actuarial-426, actuarial-427, actuarial-428 y engine-reference. Se repitieron las siete de 427 y 428 para comprobar las fechas. Se rechazaron las ocho alteraciones aisladas y una alteración de la fecha estructural. La referencia nacional conserva las 1.260 cifras anteriores.
- Para 240.000 € y jubilación femenina a los 65 en 2066, con tipo técnico y descuento del 2 %, el cambio de plazo temporal de 20 a 60 años conservó la vitalicia pura de 952,03 €/mes y su valor actual de 240.000 €. Al cierre de los 100 años, el valor de los cobros hasta entonces era 236.254,54 € y el posterior 3.745,46 €. El cierre a la prima en este ejemplo se debe a usar las mismas bases de valoración y tarificación. No es una restricción impuesta al escenario.

## 21/12/2026 · PL-4.2.27 · Integridad, generaciones y cobro

Base local `48f14de`. Aplicación 4.2.27, metodología `actuarial-4.2.27`, formato de progreso 1 y estado 55. Sin migración de escenarios personales ni cambios de calibración. [Criterios y fórmulas](modelo/03-pensiones-sistemas.md#tramos-salariales).

1. La recuperación contrasta pensiones, fondos, componentes de deuda, deciles, fechas y sumas generacionales. Identifica la partida y el año cuando es posible. Una configuración defectuosa se descarta tras confirmación y sus posiciones pueden recalcularse con Reanudar.
2. El progreso guarda versión, metodología y formato. Al guardar localmente se conserva el respaldo anterior. Las copias 4.2.25 y 4.2.26 ofrecen recuperar los ejes sin importar resultados. Las carreras se incluyen de manera opcional.
3. R añade el reparto independiente en las comparaciones de apertura actual. Se muestran exposiciones y cobertura por nacimiento, diferencias de D frente a R o A y saldo observado. No se asigna un resultado a generaciones fuera del periodo.
4. Carreras editables, duplicables y transportables. Comparación de tres modalidades al mismo tipo o con supuestos separados, cruces, cobro acumulado, supervivencia y valores actuales esperados de pagos y herencias.
5. Se desglosan seis componentes de la variación de deuda con gráfico, cascada por año, residuo en euros y acceso al mayor descuadre. Recuperación financiera, pagos acumulados y pensión media se calculan por separado.
6. Los archivos identifican el contenido y la versión. El selector de destino se solicita antes de construir los libros. La cancelación y el fallo de escritura se distinguen del cierre correcto.

### Comprobaciones dirigidas

- 11 pruebas superadas en actuarial-426, actuarial-427 y engine-reference. Se comprobaron la coincidencia de las 1.260 cifras con 4.2.26 y las versiones de paquete, referencia y estado. Tres ensayos del motor (reparto, tramos y retrospectiva) superaron la comprobación contable inicial.

### Comprobación en Chrome 159.0.8154.108

- Se utilizó un perfil temporal con datos ficticios, sin red externa, compilación en memoria y gráfico independiente de tornado omitido. Una copia de 4.2.25 compilada desde 3cab427 guardó un ensayo completo y, en otra prueba, uno cancelado tras una trayectoria. La 4.2.27 recuperó los ejes y calculó siete posiciones. Las siete configuraciones del caso parcial coincidieron con las de una ejecución nueva. Se verificó que el respaldo seguía ofreciendo recuperar 4.2.25.
- Con ahorro adicional, 11 posiciones, 9 configuraciones distintas y 2 reutilizaciones. Se observaron 9 filas para 1980. Se descargaron series (405 registros), escenarios, progreso y carreras. Cuatro carreras se exportaron, vaciaron y recuperaron. Se restauró el progreso tras recargar y se conservó M1-2, año 2067 y suelo 35.000 €. Los datos pertenecen al ensayo ficticio.
- Al añadir 500 M€ de deuda en 2030 a un resultado se identificó el año, se pudo cancelar sin perder la entrada visible y, al aceptar, se recuperaron diez posiciones. Reanudar completó la undécima y los nueve conjuntos de resultados coincidieron con el original. Gráfica de prestaciones con 123 generaciones comparables.
- Excel de escritorio, instancia de prueba con macros desactivadas y libros de Chrome en lectura. Cuatro hojas de carreras (160 filas de acumulación y 144 de cobro) y trece del experimento. Primera carrera con capital 56.204,38 € y temporal de 283,85 €/mes. Las 264 filas de conciliación tenían residuos numéricos con máximo absoluto de 0,00666 € aproximadamente. Excel no devolvió un indicador explícito de reparación. No se guardaron cambios en los libros.
- Guardado nativo comprobado en Chrome 159 mediante una página local aislada que carga el módulo real save-file.js. En Descargas se identificó el diálogo por el nombre aleatorio del CSV, se confirmó Guardar, Chrome devolvió «Guardado» y se leyó el contenido exacto PL427-test. Se retiró exclusivamente ese CSV. En AppData/Temp no se confirmó la escritura, sin concluir la causa. Cancelación y fallo de escritura se probaron con dobles de prueba. Los Excel se obtuvieron por descarga alternativa.
- En la última revisión de Chrome se recuperaron las 11 posiciones y se seleccionaron las prestaciones acumuladas de 123 generaciones. Al pulsar «Ver mayor residuo», el desglose mostró «Residuo entre −0,005 y 0 €». Se volvió a exportar el progreso y se comprobó que los nueve conjuntos de resultados seguían siendo idénticos a los originales.

## 21/12/2026 · PL-4.2.26 · Generaciones, deuda y cobro

Base local `3cab427`. Metodología `actuarial-4.2.26`, estado 55. Sin migración de la biblioteca ni cambios en la calibración, los criterios de sostenibilidad o la asignación del dinero.

1. Por generación se observan cuotas, desvíos, ahorro extra, derechos, altas, capital y pagos en los ensayos por tramos. Las medias iniciales se ponderan por altas. Se muestra el intervalo observado.
2. La apertura cuenta para el pico y el primer descenso de deuda. La retrospectiva distingue historia, proyección y recorrido conjunto sin duplicar 2026.
3. Los seis contrastes separan reexpresión, quita, ajuste financiero, caja y efecto frente al tipo base. Gráfico anual y hojas de transición, recuperación, conciliación y generaciones. [Detalle del cálculo](modelo/03-pensiones-sistemas.md#tramos-salariales).
4. Carreras con año inicial, crecimiento real, indexación y jornadas por etapas. Se conserva el redondeo protector del suelo. La carrera usa la media exacta, que puede cambiar céntimos en esta ilustración.
5. Con un mismo capital se comparan renta temporal, vitalicia y retirada de rendimientos. Hasta cuatro carreras en memoria y Excel propio.
6. Copia de progreso local o JSON con comprobación de estructura, años, configuración, límites y resultados. Si falla se restituyen los controles. Con 4.2.25 se ofrece recalcular los ejes previa confirmación. La validación no certifica el origen de un archivo ni recalcula todos sus importes.

### Comprobaciones dirigidas

- 12 pruebas superadas en actuarial-425, actuarial-426 y engine-reference. Se repitieron las tres relativas a carreras y centiles tras separar salario y suelo. Las 1.260 cifras de referencia coinciden. En la retrospectiva de prueba se cotejaron los flujos por generación con el motor y los 86 residuos anuales de deuda entre los controles A y D con tolerancia de un euro.

### Comprobación en Chrome 159.0.8154.108

Se usó un perfil temporal con datos ficticios y una compilación en memoria. Se omitió el cálculo independiente del gráfico de tornado para aislar Sensibilidad. El perfil habitual y su biblioteca quedaron intactos.

1. En la carrera individual del centil 75 se observaron 40 años con desvío, 33.148,55 € de cuotas y 23.055,83 € de rendimiento neto.
2. Con el contraste adicional de ahorro activado se completaron diez posiciones, nueve configuraciones distintas y una reutilización, sin errores. Para la generación de 1980 aparecieron seis filas por tramos.
3. En D − A el residuo anual máximo fue inferior o igual a 1 €. La deuda adicional alcanzó su máximo en 2045 y se recuperó en 2059 sin recaída hasta 2070. La pensión media fue inferior a la del control interno los 44 años. Estos resultados describen únicamente este ensayo.
4. Se descargaron los dos Excel, el CSV sin duplicados (9 × 45 = 405 registros de datos) y los JSON de progreso y escenario.
5. Se eliminó el dato de intereses de 2027 de una copia de prueba. Chrome mostró el rechazo y conservó el suelo visible de 32.100 €. Con el JSON íntegro se recuperaron las diez posiciones y el suelo de 35.000 €. Tras guardar en IndexedDB y recargar, se recuperaron de nuevo las diez posiciones. El JSON de M1-2 conservó el año 2067 y el suelo de 35.000 €.

### Límites de la comprobación

- Se comprobó la descarga alternativa. El intento separado con el selector nativo de Windows no confirmó la escritura del CSV temporal. Continúa pendiente esa validación interactiva. No se probó en Chrome la recuperación de una copia antigua ni se abrió Excel de escritorio.

## 21/12/2026 · PL-4.2.25 · Coste de transición, carreras y reproducción de ensayos

Base local `9ce68eb`. Metodología `actuarial-4.2.25`, estado 55. La referencia de escenarios existentes se conserva. Sin cambios en la prima de riesgo, los límites del veredicto ni las claves de la biblioteca.

1. El ensayo por centil toma el primer céntimo que cubre la media elegida. No se recalculan importes manuales ni suelos guardados. Se distinguen salario y base sobre el umbral, tope, último grupo bajo el tope y exceso excluido.
2. Las posiciones C y M apuntan a configuraciones E comparadas por contenido completo. Excel conserva todas las posiciones y evita repetir supuestos, series, fondos y deciles. El CSV permite elegir ambas vistas. Las claves E son locales al ensayo.
3. En Sensibilidad, seis contrastes muestran diferencias anuales y acumuladas, el máximo de deuda adicional, la recuperación y las recaídas. La carrera representativa se calcula aparte. Véase [metodología](modelo/03-pensiones-sistemas.md#tramos-salariales).
4. Guardar o descargar usa el año consultado. Aplicar permite conservar el reloj o cambiarlo. La procedencia incluye la posición, el escenario de ensayo, el control, el suelo, el centil cuando procede y la metodología.
5. Permanencia, movilidad quinquenal y etapas personalizadas con interrupción y jornada parcial. El experimento es individual, con parámetros ilustrativos. No estima la distribución nacional de pensiones ni modela mortalidad por renta o ingresos del RETA.
6. Cálculo por configuración, tiempos, errores por posición y reanudación. Una copia voluntaria en IndexedDB, separada de biblioteca y ajustes, permite recuperar resultados después de recargar. Requiere la misma metodología, configuración de origen y límites. No hay guardado automático.

### Comprobaciones dirigidas

- Las 14 pruebas seleccionadas de referencia, conciliación, centiles, transición, carrera e intercambio superaron los controles. Se probaron los 100 centiles a jornada completa y al 75 %, y un caso sintético de recuperación con recaída.
- Motor local con seis trabajadores Node, sin duplicar configuraciones. Matriz de 7 × 11 en 110,4 s y de 20 × 10 en 188,7 s adicionales (70 coincidencias y 130 nuevas). Se comprobaron los balances y valores finitos de 207 simulaciones distintas. Memoria residente al cierre de cada lote de aproximadamente 1,68 y 1,64 GB. Son mediciones del motor en este equipo, no tiempos ni picos de memoria del navegador.

### Comprobación en Chrome 159.0.8154.108

Se usó un perfil temporal y una compilación local en memoria. Se omitió el cálculo independiente del gráfico de tornado para aislar la prueba de la matriz. El perfil habitual y su biblioteca quedaron intactos.

1. En Consola se configuró el progresivo con 35.000 € protegidos, objetivo del 57 %, derechos protegidos de reparto, ingresos efectivos y ahorro adicional del 2 % en cartera equilibrada. Se recargó antes de abrir Sensibilidad.
2. En la carrera individual se eligió el centil 75. En 40 años con desvío se acumularon 33.148,56 € de cuotas y 23.055,83 € de rendimiento neto.
3. Se combinaron cuatro contrastes y dos celdas con el mismo suelo y objetivos del 0 % y el 57 %. Chrome completó seis posiciones con cuatro configuraciones únicas, dos reutilizaciones y cero errores. En D − A la primera mejora primaria fue en 2063 y la deuda adicional seguía pendiente de recuperación al cierre de 2070. Son resultados del ensayo ficticio.
4. Se seleccionó 2067. El CSV único contenía 180 filas de datos (4 × 45 años) más la cabecera. Se descargó también el XLSX. Tras guardar el progreso local y recargar la página, se recuperó la posición M1-2. Su JSON conservó el año 2067 y el suelo de 35.000 €. La biblioteca temporal confirmó el alta de «Ensayo aislado».

- Descarga alternativa verificada en Chrome. En el ensayo separado con Chrome visible y el módulo de guardado local no se confirmó la escritura del CSV temporal por el selector nativo. Queda pendiente su validación interactiva.

## 21/12/2026 · PL-4.2.24 · Cobertura, criterios y distribución de las aportaciones

Trabajo local sobre `407621f`. Metodología `actuarial-4.2.24`. Se mantiene el estado 55, las claves de almacenamiento y la calibración. La nueva referencia conserva las 1.260 cifras anteriores. El motor añade información de cobertura y procedencia sin variar la financiación.

1. Altas y perceptores tienen cotas por procedencia. Se recupera el 100 % cuando todas las altas tienen ahorro adicional. Se actualiza la prueba de 4.2.22 que esperaba un dato vacío en ese caso.
2. Sensibilidad separa el primer problema estructural del primer incumplimiento personal, su causa, duración acumulada y primera recuperación.
3. La matriz concilia pensión, saldos, retornos, aportaciones y pérdidas por origen. Se puede aislar el ahorro adicional mediante nuevas simulaciones con igual porcentaje para ambos sistemas.
4. Las etiquetas identifican rentabilidad y comisión aplicada de cada inversión. El código corto PL depende de la configuración ordenada y la metodología. Sirve de referencia visual en el ensayo, las exportaciones e informes. Puede haber colisiones. La comparación completa sigue usando los parámetros, con nombre, año y límites aparte.
5. Se admiten céntimos y último paso reducido. La matriz permite cancelar, reanudar en la misma página, descargar resultados parciales por CSV o Excel y guardar una variante en la biblioteca con confirmación ante nombres repetidos. El libro de análisis incluye siete hojas y no sustituye al JSON de escenario. Un cambio de configuración o límites invalida la consulta.
6. Deciles y suelo experimental por centil con los datos del Régimen General. Se mantienen pendientes movilidad individual, mortalidad diferencial, bases propias del RETA y pensiones por decil. Véase [método y límites](modelo/03-pensiones-sistemas.md#tramos-salariales).

### Comprobaciones dirigidas

- Pruebas actuariales 4.2.22–24, referencia del motor, comparación, sensibilidad, créditos e intercambio de límites y año. Se verificaron la conciliación de fondos y pensiones, las cotas, la suma de las nuevas aportaciones por decil, los identificadores y la separación de criterios. El control de versiones confirmó la coincidencia de las series anteriores.

### Comprobación en Chrome 159.0.8154.108

Se usó un perfil temporal sin interfaz gráfica y una compilación local en memoria. El recorrido fue Consola → El sistema → recarga → Sensibilidad → Experimentar con los tramos salariales → cancelar y reanudar → vista previa → descargas → guardar para comparar → volver a la consola. No se registraron excepciones de página.

- Ensayo de 35.000 € y 57 % con ahorro adicional del 2 %. Cancelación y reanudación, cuatro contrastes y una celda de 20.000 € y 0 %. En 2070 la renta ordinaria de la celda fue cero y la adicional 120,96 €/mes. Descarga alternativa CSV de 225 filas y XLSX, alta en biblioteca aislada y vuelta a la consola conservando los dos controles originales. No se usaron datos del perfil habitual.
- La variante PL-4.2.24-EF2CD179 conservó en 2070 un fondo adicional de 942.960,49 M€ y un fondo ordinario de 0 €. La pensión descontando la renta adicional fue de 2.183,94 €/mes. El CSV reunió cinco trayectorias de 45 años. Tras guardar «Ensayo aislado», se verificaron de nuevo el suelo de 35.000 € y el objetivo del 57 % en la consola.
- Comprobación separada del renderizado de 77 y 200 celdas, reutilizando una trayectoria real mediante una sustitución temporal en memoria. No mide la carga de 200 simulaciones económicas distintas. El selector nativo de Chrome sin interfaz devolvió cancelación. Se comprobó escritura, cierre y cancelación con un selector simulado. Sigue pendiente elegir una ruta y confirmar el guardado en un diálogo visible del sistema operativo.

## 21/12/2026 · PL-4.2.23 · Tramos salariales y carteras independientes

Trabajo local sobre `38385f0`. Estado 55 y metodología `actuarial-4.2.23`. Sin cambio de claves de almacenamiento, calibración soberana o criterios de sostenibilidad. La migración conserva jornada completa, derechos según el puente y ahorro ligado al principal. Las opciones nuevas requieren elección expresa.

1. El suelo puede generar derechos de reparto, nocionales o una mezcla. Sensibilidad cruza reforma pública y desvío ordinario en cuatro trayectorias, con interacción y sin clasificación automática.
2. El salario a jornada completa, los ingresos efectivos y la protección proporcional son hipótesis distintas. Se recalculan los excesos y el peso de las bases topadas sin repetir el ajuste de nómina.
3. Los pasos de comisión toman como origen el coste aplicado en cada cartera. Tabla, gráfico y CSV distinguen el valor elegido y el efectivo. La cartera adicional independiente tiene sus propios ensayos de coste y, cuando procede, rendimiento.
4. El ahorro adicional admite cartera propia y conserva su regla de titularidad. Se separan reservas, pagos y exposición a quitas. Los títulos cautivos se asignan con el límite de deuda disponible. Las etiquetas identifican la inversión y sus parámetros.
5. Se cuentan por separado altas y perceptores según el origen del saldo. Los grupos pueden solaparse. Se conserva el cero observado, se omite la media sin participantes y se indica cuándo los centiles no permiten identificar personas.
6. La matriz de Sensibilidad admite hasta 200 combinaciones por consulta, cancelación, consulta por año, CSV, vista previa, copia JSON y aplicación confirmada. La caché temporal se invalida al cambiar los supuestos o límites. Véanse [fórmulas y límites](modelo/03-pensiones-sistemas.md#tramos-salariales).

### Comprobaciones locales con datos ficticios

- `tests/actuarial-423.test.mjs`, `tests/actuarial-422.test.mjs`, `tests/engine-reference.test.mjs` y `tests/sensitivity.test.mjs` superados. Las 1.260 cifras de referencia coinciden con 4.2.22. Excel recuperó la cartera personalizada, el suelo y los derechos. Un JSON de estado 54 recuperó los valores compatibles y el año 2053. Se corrigió una mutación de la referencia en la propia prueba de lectura.
- Quita del 20 % en 2045 con cartera principal global o cautiva y combinaciones de ahorro adicional equilibrado, global o cautivo. Cuatro ensayos sin fallos de conciliación anual. Residuo absoluto máximo del ahorro adicional inferior a 0,03 €.

### Comprobación en Chrome 159.0.8154.108

Se utilizó un perfil temporal sin interfaz gráfica y una compilación local en memoria. El recorrido fue Consola → El sistema → recarga → Sensibilidad → Experimentar con los tramos salariales → vista previa → descarga CSV → descartar → Consola. No se registraron excepciones de página.

- Ensayo con 35.000 € protegidos, objetivo del 57 %, derechos protegidos de reparto, ingresos efectivos y 2 % adicional en cartera equilibrada. Tras recargar se recuperaron los controles. Contraste A–D y una celda de 20.000 € y 0 % en 2070. Desvío ordinario nulo y renta privada de 120,96 €/mes por el ahorro adicional. Es un caso de prueba, sin interpretación predictiva.
- En la celda consultada, la pensión media fue de 2.304,91 €/mes y la parte pública de 2.183,94 €/mes. El desglose se redondea por separado. El fondo privado alcanzó 942.960,49 M€ pese al desvío ordinario nulo.
- Descarga alternativa CSV verificada con 225 filas de datos (5 trayectorias × 45 años). Tras descartar la vista previa y regresar a la consola seguían vigentes los 35.000 € y el 57 %. Sin aplicar variantes al perfil habitual, modificar la biblioteca ni probar el selector nativo. No se ha ejecutado la matriz máxima ni una calibración de movilidad individual.

## 21/12/2026 · PL-4.2.22 · Tramos salariales y procedencia del ahorro

Trabajo local sobre `1dffd21`. Metodología `actuarial-4.2.22`, estado 54. Se mantienen los identificadores de almacenamiento, la calibración europea, el resto de parámetros y los criterios del veredicto. Los escenarios anteriores conservan la regla de cartera y la vinculación del ahorro adicional al fondo principal. Los tramos requieren una elección expresa.

1. **Intereses.** Gráficos suma cada pago a precios de su ejercicio desde 2027, incluso cuando la ventana empieza más tarde. Una laguna deja sin suma nominal los años afectados. La lectura real mantiene la suma en euros de 2026 y el porcentaje compara esa suma con el PIB real de un solo año. El cálculo fiscal permanece igual.
2. **Origen del capital.** El desglose de rentas distingue cuota ordinaria desviada y ahorro adicional sobre el salario. El extra tiene saldo, retorno, reservas, pagos, herencias, traspasos internos, pérdidas y conciliación propios dentro del total. Se puede heredar, redistribuir entre supervivientes o seguir al principal. Ambas fuentes comparten cartera, comisión y condiciones de conversión a renta.
3. **Transición.** Se puede fijar la titularidad principal y elegir participación nula, reducida o personalizada desde el corte. La regla anterior conserva la vinculación con la cartera. Para aislar la inversión hay que fijar ambas decisiones. Los cupones, la caja y las quitas de la cartera cautiva conservan su tratamiento.
4. **Salario protegido.** La nueva modalidad experimental aplica el objetivo al exceso sobre un suelo de la base ordinaria topada del Régimen General. Se usan los 100 centiles internos. Los demás regímenes mantienen su parte pública. Se puede indexar el suelo, incorporar solo nuevas altas y escalonar la entrada. Véase [el cálculo y sus límites](modelo/03-pensiones-sistemas.md#tramos-salariales).
5. **Cobertura.** Se separan las medias sobre todas las altas y sobre altas con capital positivo, y los jubilados con cobros. Con tramos se dejan vacías las magnitudes individuales que los centiles transversales no identifican. Sensibilidad añade la tasa técnica independiente, la comisión efectiva y el objetivo mixto cuando proceden, con renta inicial por alta y reserva de jubilados en 2070. La deuda cautiva usa cupones y queda fuera de las variantes de rentabilidad general.
6. **Intercambio.** Excel incorpora las once series pendientes de la 4.2.21 y los nuevos desgloses. El CSV permite proyección, historia o ambas con control de reparto. «JSON comparación» guarda el escenario y las alternativas de la pestaña, incluidas las recuperables. El JSON individual y la biblioteca mantienen su alcance. Véase [la reproducción de escenarios](modelo/05-contrafactual-comparacion.md#intercambio-de-la-comparación).

### Evidencia dirigida con escenarios ficticios

- `tests/actuarial-422.test.mjs` comprueba importes corrientes incluso con deflación, bases y extremos del tramo, rampa y altas, separación patrimonial con quita en dos carteras, cobertura, CSV y retorno de Excel y JSON. Con suelo de 30.000 € y objetivo del 50 %, el exceso da el 9,47 % de la cuota del Régimen General a escala de 2026. En el ensayo inmediato con todas las generaciones y freno apagado, en 2027 se destina el 8,18 % de la cuota ordinaria total de jubilación. Difieren tanto el año como el denominador.
- Se copia la referencia 4.2.21 con la nueva metodología porque los cambios del motor son opcionales. `tests/engine-reference.test.mjs` contrasta las 1.260 cifras de los cuatro sistemas con la simulación. Se conserva la referencia histórica 1.64.0. Migración con escenario y biblioteca de estado 53, alternativas, vista previa, sensibilidad, informes, controles y CSV comprobados con pruebas dirigidas.

### Comprobación final en Chrome 159.0.8154.108

Prueba local con compilación en memoria, perfil temporal y datos ficticios. Se repitió después de ajustar la validación de alternativas. El perfil personal y su biblioteca quedaron fuera de la prueba.

1. En Mixto progresivo se eligieron tramos salariales, 35.000 € protegidos, 57 % del exceso, fondo principal común y ahorro adicional heredable del 2 %.
2. Se pasó a Reparto, se descargó «JSON comparación» y se recargó la consola. Al importar el archivo, la vista previa mantuvo Reparto activo y mostró el progresivo como alternativa que se iba a recuperar.
3. Tras aceptar, seleccionar el progresivo y recargar de nuevo, se verificaron la modalidad, el suelo, el objetivo, las dos titularidades y el porcentaje adicional. No se detectaron errores de página.
4. En «Del capital a la renta vitalicia», para 2050, el 24,92 % de la base topada del Régimen General superaba el suelo. El fondo recibió el 12,15 % de la cuota ordinaria total de jubilación. Los pagos de ambas fuentes conciliaron en millones de euros de 2026.

| Pagos ordinarios | Pagos del ahorro adicional | Total mostrado |
| ---: | ---: | ---: |
| 6.175,71 | 9.121,38 | 15.297,09 |

El selector nativo de guardado se canceló en el primer intento automatizado. La descarga alternativa y la reimportación sí se comprobaron. Queda sin verificar la escritura mediante el selector nativo.

## 21/12/2026 · PL-4.2.21 · Cuota cero, comparaciones y rentas vitalicias

Trabajo local sobre `247202f`. Metodología `actuarial-4.2.21`, estado 53, mismas claves de almacenamiento. Se conservan las modalidades anteriores, la calibración europea, la adaptación del gasto elegida y los umbrales del veredicto. Los resultados se calculan a partir de las cuentas.

1. **MEI.** Con tipo ordinario nulo se ponderan las participaciones de las cohortes por sus bases efectivas de cada semestre. El freno utiliza esa proporción para valorar la diferencia con el tipo de referencia. Se contabiliza solo el dinero aportado. Las aportaciones voluntarias siguen su propia regla.
2. **Importación.** Los parches mantienen las alternativas temporales. Si un libro incluye una comparación, mandan sus reglas y se aplican las celdas editadas. Año, límites, edad e impuestos son comunes. La revisión identifica lo que desaparece al sustituir el escenario. Cancelar permite conservar el estado y Deshacer recupera la situación anterior.
3. **Comparaciones.** El nombre incorpora las reglas de la transición, la cartera y el reparto público. El diálogo contrasta cada alternativa. Se pueden recuperar hasta tres versiones desplazadas por categoría desde el selector, con intercambio al recuperar. Para conservar una de forma duradera hay que seleccionarla y guardarla en la biblioteca. Las copias completas de la biblioteca siguen siendo independientes.
4. **Deuda y sensibilidad.** «¿Por qué cambia la deuda?» separa producción, base de gasto de referencia y aplicada, variación directa, otras prestaciones, MEI, saldo primario e intereses. El contraste directo conserva el PIB, los precios y las medidas del año. Para ver la respuesta completa de empleo, recaudación y financiación hay que comparar dos trayectorias. Sensibilidad distingue hipótesis incompatibles, pendientes y evaluadas sin efecto. Gráficos y CSV comparten las series.
5. **Rentas.** El capítulo Pensiones permite desvincular el descuento de la renta inicial del rendimiento de la cartera. La opción nace apagada. La tasa independiente propuesta es del 2 % real anual, editable entre el 0 % y el 6 % en pasos de 0,25 puntos. Son parámetros de ensayo. El tipo se fija en cada alta y la reserva se remunera con el resultado efectivo. El desglose separa capital, tasa, renta inicial, inversión, pagos, reservas y revisión de rentas.
6. **Altas.** La nueva modalidad `new-entrants` usa el año de entrada al sistema simulado, desde 2027 o desde 1985. Las cohortes de apertura siguen en la parte pública elegida. No se infieren historiales laborales individuales. Las altas migratorias sin derechos nacionales previos se tratan como nuevas. Sigue disponible la modalidad por edad. Queda fuera la capitalización por tramos salariales, que requeriría modelar una distribución salarial.

### Evidencia dirigida con escenarios ficticios

- `tests/actuarial-421.test.mjs` y `tests/engine-reference.test.mjs`. En el progresivo, con cuota ordinaria cero, lectura estricta extendida y respuesta completa de horas apagada, las dos mezclas inactivas extremas dan 18,3476 % en la evaluación neta de 2028 y deuda del 300,84 % del PIB en 2070, con fondo cero. Se contrastó la continuidad con un tipo de 0,000001 y las bases del modo de capitalización y de la retrospectiva. Las 1.260 referencias ordinarias de la 4.2.20 se mantienen.
- Con tasa técnica fija del 2 %, variar la rentabilidad configurada del 0 % al 6 % conserva capital al alta, renta inicial, pagos y reservas de 2025 dentro de medio céntimo. La serie histórica determina la inversión de mercado de esos años. Cambiar la tasa de alta sí cambia la renta. En otra prueba, retrospectiva con nuevas altas, cartera cautiva, tasa del 4 %, productividad adicional de −0,5 puntos y adaptación del 50 %, cuadran los dos tramos del libro y se leen las once series nuevas en el CSV de 2070.
- En Reparto de partida, las ocho variantes pendientes dieron individualmente los mismos cuatro indicadores que la base. Se programan 25 en lugar de 33, más la referencia. El conjunto depende del escenario.
- Copias simuladas de estado 51 y 52, biblioteca y año conservados. Parche JSON de edad y edición de año en Excel con progresivo del 73 % a 24 años. Vista previa frente a 12 años, recuperación de 57/73/81 %, enlace de comparación, cancelación e intercambio de los controles nuevos. Pruebas en `migration-copy-30f`, `comparison-context`, `console-transition-memory`, `import-review`, `sensitivity` y `report-assumptions`.

### Comprobación en Chrome de la 4.2.21 · 21/12/2026

**Resultado satisfactorio** en Google Chrome 159.0.8154.108, automatizado con Playwright sin interfaz visible, en español y con un perfil temporal. Vite compiló la aplicación en memoria. El servidor escuchó en `127.0.0.1` con puerto temporal y el navegador solo tuvo acceso a ese origen.

| Paso en la Consola | Resultado observado |
|---|---|
| Elegir Mixto progresivo y la transición exclusiva para nuevas incorporaciones | La explicación situó las primeras altas en 2027. Se configuró un objetivo del 73 % y una tasa técnica independiente del 3 %. |
| Pasar a Reparto e importar un JSON que solo cambia la edad de jubilación a 67 años | El diálogo permitió aplicar el cambio sin aviso de descarte. Al volver al progresivo seguían seleccionadas las nuevas altas, el 73 % y el 3 %. |
| Recargar la Consola y abrir Pensiones | La tasa independiente seguía en el 3 %. |
| Abrir «¿Por qué cambia la deuda?» en 2050 | El PIB real y ambas bases de gasto coincidían en 2.721.536,44 M€ de 2026. Con adaptación del 100 % y productividad de referencia, el efecto directo era 0 M€. |
| Abrir «Del capital a la renta vitalicia» en 2050 | Se mostraron 6.230,12 € de capital medio por alta, 393,36 € de renta inicial anual por alta y un tipo del 3 %. |

No se detectaron errores de página ni valores `undefined`, `NaN` o `Infinity` en los dos desgloses. Las cifras identifican este ensayo ficticio. La conservación de la biblioteca se comprobó por separado con copias simuladas de estados 51 y 52. El perfil habitual quedó fuera de la prueba. Se cerraron el navegador temporal y el servidor local sin publicar la aplicación.

## 21/12/2026 · PL-4.2.20 · Cuotas públicas, gasto y comparaciones reproducibles

Versión local sobre `6b872fb`. Metodología `actuarial-4.2.20`, estado 52 y las mismas claves de almacenamiento. Se conserva la calibración, los límites del veredicto y la decisión de cada escenario. Una copia del estado 51 abre con adaptación del gasto al 100 %. Guardados y JSON individuales siguen representando el sistema activo.

### Decisiones

1. **Freno de 2023.** La revisión proyectada descuenta la variación de ingresos públicos sobre una nómina común. Del cambio en la cuota de jubilación excluye la fracción que cada año se dirige al fondo. La parte protegida sigue en la caja pública. Se mantienen las revisiones publicadas y el cobro único del MEI. En Los ingresos se puede elegir AIReF o estricta y apagar el freno sin perder la lectura. El código `off-strict` guarda la estricta apagada.
2. **IRPF en pausa.** Si un cambio fiscal invalida el desglose de Ricos y empresas, se conserva el umbral en pausa incluso a 150.000 € y sin destino reservado. Se evita que al reactivar el impuesto aparezcan los 30.000 € de una fila nueva. Una edición explícita del tramo prevalece.
3. **Comparaciones.** Gráficos y Riesgo reciben las reglas de las alternativas al abrir su pestaña. Si la configuración activa ya es distinta, se avisa y se pide reabrir la comparación. Los enlaces, CSV de sistemas y Excel incluyen las reglas del selector, verificadas al leer. El diálogo permite recuperar esas alternativas al importar el CSV o el libro intacto. Un Excel editado da prioridad a las celdas y avisa. La memoria temporal de alternativas no se vuelca en la biblioteca.
4. **Transiciones.** Si al editar el ritmo o el pilar se entra en otra categoría que tenía reglas propias, el selector ofrece recuperarlas. La rampa lineal con pilar del sistema y fondo común se identifica como tal. Los porcentajes de las alternativas son objetivos sobre la cuota de jubilación.
5. **Productividad.** En Cómo responde la economía se elige qué fracción de la desviación de productividad se traslada a la base del gasto desde 2027. La palanca se aplica también a los dos recorridos de 1985. Se conserva la regla anterior al 100 %. El 0 % sigue la senda de referencia y el 50 % interpola la base. Las cuentas determinan los saldos y el veredicto.
6. **Riesgo y Sensibilidad.** Una cartera cautiva solo en efectivo se distingue de la ausencia de fondo. Se consideran ambos semestres y se indica si la caída configurada para 2035 carece de exposición ese año. La descarga mantiene el resultado del clic. Sensibilidad separa las hipótesis que no aplican de las evaluadas sin efecto y omite las simulaciones inactivas.

### Contrastes reproducibles con datos de prueba

- Capitalización de golpe, cuota del 17 %, lectura estricta extendida y respuesta completa de horas apagada. La variación total media en la ventana 2022–2050 fue de −1,680 puntos del PIB, de los que −0,445 correspondían a la caja pública y −1,234 al fondo (redondeos independientes). La revisión de 2028 pasa del 13,71 % al 12,47 % neto y deja de iniciar una subida en 2029. La prueba contrasta el cálculo con las cotizaciones públicas de cada año, también en el progresivo.
- Con la plantilla de 1985 y `productivityGrowth = −0,005`, los tres ensayos dan el mismo PIB en 2070, 2.692.310 M€, y la misma pensión media dentro de cada recorrido. La deuda cambia al variar la respuesta de los gastos. Son ensayos de sensibilidad con el resto de parámetros de partida.

| Adaptación | Base de gasto en 2070 (M€) | Deuda de la reforma (% PIB) | Deuda del control de 1985 (% PIB) |
| --- | ---: | ---: | ---: |
| 0 % | 3.356.677 | 179,42 | 267,07 |
| 50 % | 3.024.494 | 71,31 | 160,33 |
| 100 % | 2.692.310 | 0,00 | 63,36 |

El último caso deja 685.473 M€ de tesorería en la reforma. La tesorería y el fondo de pensiones se contabilizan por separado. La base de gasto de la tabla es una referencia de cálculo, no el importe gastado.

### Comprobaciones locales

- Pruebas dirigidas del motor, identidades anuales, MEI, importación, biblioteca, transiciones, Gráficos, Riesgo, Sensibilidad e informe. La referencia ordinaria conserva los 1.260 valores de 4.2.19. Se conserva la referencia anterior y se añade `tests/fixtures/engine-reference-4.2.20.json`.
- En almacenamiento ficticio se abrió un estado 51 con año 2039 y un guardado con año 2042. Se conservaron los ajustes y los textos originales de ambos. CSV y Excel se comprobaron en memoria, incluido el diálogo de revisión mediante sus funciones de importación.

### Comprobación en Chrome de la 4.2.20 · 21/12/2026

**Resultado satisfactorio** en Google Chrome 159.0.8154.108. Se usó un perfil temporal en español con datos ficticios. Vite compiló la aplicación en memoria y la sirvió en `127.0.0.1` con un puerto temporal. El navegador de prueba solo pudo solicitar recursos de ese origen.

1. En «Los ingresos» se eligió la lectura estricta del freno, se desmarcó la casilla y se volvió a marcar. El selector mantuvo la lectura en ambos pasos.
2. En «Cómo responde la economía» la adaptación del gasto partió del 100 % y se cambió al 50 %. Al recargar la consola al final del recorrido se conservaron el 50 % y la lectura estricta.
3. En «El sistema» se fijó el mixto con ahorro propio al 57 % y el progresivo al 73 %. Al pasar este último a rampa lineal y pilar público del sistema, el selector identificó el fondo común. «Recuperar» devolvió el objetivo anterior del 57 %.
4. De vuelta en Reparto, se abrieron los enlaces de Riesgo y Gráficos en pestañas separadas. Ambas indicaron que utilizaban las alternativas de la consola y mostraron «Mixto progresivo · 73 %» y «Mixto con ahorro propio · 57 %». El primer intento detectó que los enlaces dejaban de actualizarse al cambiar su dirección. Tras conservar las rutas relativas, el recorrido completo terminó sin errores de página.

La comprobación de las dos vistas abarcó los objetivos mostrados y la procedencia de las alternativas. Las identidades contables, la migración y la importación de CSV y Excel se comprobaron por separado en pruebas automatizadas. Se cerraron el navegador de prueba y el servidor temporal. El perfil habitual y su biblioteca quedaron al margen de la prueba.

## 21/12/2026 · PL-4.2.19 · Decisiones fiscales, transiciones y valoración de los fondos

Versión local sobre `f2efe18`. Se mantienen la versión 51 del estado, las claves de guardado, las reglas del veredicto, los supuestos europeos de riesgo y los valores iniciales. La metodología pasa a `actuarial-4.2.19` para recalcular los resultados sin reutilizar las cifras antiguas. Los escenarios conservan sus entradas. Pueden cambiar las revisiones del MEI cuando varía el peso salarial, las cifras del subgrupo de carreras de 1985 y el desglose de las pérdidas por canje.

### Seis bloques

1. **Partidas e IRPF.** Un recorte de 2027 que exceda los topes conserva el resto sin asignar al editar una partida. Se muestran porcentaje y euros, con vista previa y confirmación para retirarlo. El ahorro ya incluye ese resto. El umbral del IRPF se conserva por separado si cambia el desglose de «Ricos y empresas». Una copia antigua que solo guarda el destino recibe un aviso y la referencia de 30.000 €. F3 y M3 del Excel permiten editar el umbral y el destino en pausa sin reactivar la medida. Se distingue el cero escrito en F3 del antiguo cero de relleno. Véanse [ingresos y gasto](modelo/02-ingresos-gasto.md).
2. **MEI y automatización.** La primera ejecución proyecta las nóminas sin recargo. Cada subida fija puntos de cotización con la base del primer año. La siguiente revisión descuenta lo que recaudarían los tipos ya decididos sobre la base de cada año. El cuadro del actuario y el informe comparan ese cálculo con el objetivo teórico. La última decisión queda fuera de su propia revisión. La ejecución completa registra los cobros una sola vez y puede incorporar una respuesta de las horas trabajadas. Se conservan las evaluaciones publicadas de 2025 y 2026 y el fin del recargo en 2050. Véase [apartado 3.11](modelo/03-pensiones-sistemas.md).
3. **Transiciones.** La Consola recuerda por sistema las reglas, el objetivo, la cartera y la mezcla aplicable durante la edición. El selector, «Todos los sistemas», «Usar» y las exportaciones comparativas de la Consola recuperan la misma alternativa. «Restablecer sistema» permite volver a la plantilla disponible y admite deshacer. Solo se persiste el escenario activo y lo que se guarda expresamente. Recargar, abrir, importar, restablecer las reglas generales o recibir una edición externa descarta las preferencias temporales. La ayuda, el panel, el informe y la plantilla Excel distinguen el plazo de referencia de la duración efectiva. Con 24 años desde 2027 la acelerada llega al ritmo completo en 2044, la anual y el relevo anunciado en 2050 y el escudo en 2058. La modalidad por edad sin rampa incluye a cotizantes actuales. La acelerada carece de umbral salarial. No cambian las fórmulas ni los identificadores de los modos.
4. **Experimento de 1985.** Con el tope de productividad, las notas de las dos ramas muestran ingresos, gasto, saldo primario, intereses, deuda y caja. Se distingue el rendimiento histórico de la inversión de la tasa que convierte el capital en renta vitalicia desde 1985. La cartera cautiva usa su propio tipo. El filtro del subgrupo de carreras ignora el retraso por tramos, inactivo en la retrospectiva. Las altas totales y sus prestaciones permanecen intactas. Véase [contrafactual y comparación](modelo/05-contrafactual-comparacion.md).
5. **Patrimonio y quitas.** Se muestra por separado el principal nominal cancelado, expresado en euros de 2026. La cartera de mercado reparte la pérdida económica entre la quita, valorada al precio previo, y las condiciones sobre el resto. La cautiva registra la quita a nominal y cobra después los nuevos cupones. Se descuenta solo el total. La apertura del fondo en euros corrientes usa el índice del cierre previo, incluso al empezar el gráfico en mitad de la serie o en el año 2026 del contrafactual. Véase [valoración del canje](modelo/04-deuda-veredicto.md).
6. **Riesgo y Sensibilidad.** La referencia de Riesgo excluye las desviaciones aleatorias y conserva la caída fija de 2035 según la exposición de la cartera. Esta distinción figura también en CSV y SVG. Sensibilidad mantiene las primas pequeñas, ajusta los decimales para distinguir los resultados y separa las barras y etiquetas coincidentes. El CSV conserva las 15 columnas anteriores y añade `valor_escenario_numerico`, `variante_numerica`, `realWageGrowth_escenario` y `realWageGrowth_variante` en unidades del modelo.

### Contrastes reproducibles

Son ejercicios con entradas ficticias. Los contrastes verifican identidades y efectos de los supuestos sin fijar qué sistema ha de obtener mejores resultados.

- **MEI.** En `tests/closing-clause-engine.test.js`, lectura estricta, cotización del 15 %, sustitución del 95 %, IA del 30 % en 2050, recolocación del 10 % y sin respuesta de horas. La revisión de 2049 obtiene 1,8011 puntos del PIB de objetivo previo y 1,5578 proyectados en la media 2022–2050. El exceso es 0,0730 puntos. Al incluir la primera quinta parte de esa última subida en 2050, la recaudación media simulada alcanza 1,5583 puntos. Con peso salarial constante, creciente y decreciente se verifica la fórmula en los tres sentidos. En el ensayo independiente del control de 1985 el máximo resulta de 6,658 puntos y el recargo acumulado de 1.061.512,76 M€.
- **Productividad de 1985.** El cambio que motivó la revisión era el de la 4.2.17 a la 4.2.18. Sobre `DEFAULT_CONFIG` y `FLAGSHIP_RETRO_1985`, con `productivityHistoric: 1`, la deuda del mixto en 2070 bajó del 125,47 % al 62,71 % del PIB. La menor producción redujo también la referencia para parte del gasto público. En esa comparación de versiones la diferencia de deuda se explica por 1.865.957,50 M€ de mejora acumulada del saldo primario y 998.766,40 M€ menos de intereses. Cada diferencia de flujo se pondera por el índice de precios de su año dividido por el de 2070. El fondo se mantuvo en 7.023.417,72 M€. El efecto depende de las bases de ingresos y gastos y de la financiación de cada trayectoria. No se ha añadido una regla para reducir deuda.
- **Rentas y carreras.** En `tests/retro-productivity-mei.test.mjs`, al variar la rentabilidad elegida del 0 % al 6 %, las altas de 2025 mantienen 337.713,66 € de capital medio y la renta anual inicial pasa de 16.641,35 a 30.213,26 €. En otra prueba con edad de 70 años y tramos de cero o cuatro años, la hoja `9_Altas_y_mochilas` conserva en 2036 los 514.665,52 € de todas las altas y 528.054,79 € del subgrupo.
- **Canjes de 2045.** En `tests/award-and-exchange.test.mjs` la quita parcial de mercado registra 11.957,62 M€ por quita y 1.309,33 M€ por condiciones. El total sigue en 13.266,95 M€. Con el 15 % del fondo expuesto, descuento del 8 % y quita del 100 %, se cancelan 74.831 M€ de principal. El fondo pierde 59.788,09 M€ y el efecto por condiciones es cero. La quita del 20 % de la cautiva de prueba sigue siendo 64.723,02 M€.
- **Gráficos.** Se comprueba la apertura nominal con inflación del 10 % y con historia anterior a 2026. En salidas de prueba se contrastan la caída fija de cero o 40 puntos, primas de 0,015, 0,03 y 0,045 pb y variantes próximas o coincidentes en el gráfico de tornado.

### Comprobación local y alcance

- Pruebas dirigidas de fiscalidad, intercambio, guardados, transiciones, saldos, MEI, carrera histórica, canjes, gráficos, informe, versión y ayuda. Los cuatro recorridos ordinarios de 2026 a 2070 coinciden con la referencia de 4.2.18 en los siete indicadores, 1.260 valores. Se conserva la referencia anterior y se añade `tests/fixtures/engine-reference-4.2.19.json`.
- Excel se comprobó generando y leyendo los libros en pruebas locales. La comprobación de navegador se limita a los recorridos siguientes.

### Comprobación en Chrome de la 4.2.19 · 21/12/2026

**Resultado satisfactorio** en Chrome 159.0.8154.108, automatizado con Playwright sin interfaz visible, en español y con un área de 1.630 × 940 píxeles. Se usaron perfiles temporales, datos ficticios y una compilación de Vite en memoria servida en `127.0.0.1`. El navegador solo podía acceder al servidor local de prueba.

| Recorrido | Operación | Resultado observado |
|---|---|---|
| Comparar y volver | En Mixto con ahorro propio, elegir el 57 % para el fondo y un reparto público 60/40. Pasar por Reparto y pulsar «Usar» en la fila personalizada de «Todos los sistemas». | Se recuperaron el objetivo del 57 % y la mezcla 60/40. |
| Plantilla y deshacer | Pulsar «Restablecer sistema» y después «Deshacer». | La plantilla devolvió el objetivo al 33 % y deshacer recuperó el 57 %. |
| Partidas de 2027 | En Calendario, cambiar el año propuesto de 2030 a 2027. Fijar un recorte del 50 % y bajar Sanidad del 13,2 % al 13,1 %. | El recorte total quedó en el 49,9641 %, incluido el 18,0979 % sin asignar a partidas. |
| Cancelación y recarga | Pulsar «Retirar la parte sin asignar…», revisar la propuesta, cancelar y recargar. | La propuesta indicaba el 31,8662 % y una reducción del ahorro de 158.275,16 a 100.945,04 M€ de 2026. Tras cancelar y recargar se mantuvo el 49,9641 %. |
| Escenario guardado | Abrir después de la recarga el mixto de prueba guardado antes de cambiar de sistema. | Se recuperaron el 57 % y el 60/40. |
| Importación y MEI | Importar el JSON parcial del ensayo de automatización descrito arriba, aceptar el diálogo y contrastar el cuadro del actuario con el informe. | Ambos mostraron en la revisión de 2049 un objetivo de 1,8011 y una proyección de 1,5578 puntos del PIB, medias de 2022 a 2050. |

El primer intento de comprobar Partidas dejó el año propuesto en 2030. La vista de Partidas corresponde a 2027, por lo que se repitió ese recorrido con la fecha correcta. Las comprobaciones se hicieron sin abrir el perfil habitual, modificar los escenarios personales ni publicar la versión.

## 21/12/2026 · PL-4.2.18 · Sistemas comparables, proyección de 1985 y continuidad de los ajustes

Versión local sobre `3fe2f7f`. Se mantiene el estado 51, con sus claves de almacenamiento, los escenarios guardados, la calibración europea del riesgo y las reglas del veredicto. La metodología pasa a `actuarial-4.2.18` por el cambio en la proyección histórica y en las medias de las altas. Los escenarios conservan sus entradas. Al recalcular una retrospectiva con «Estancamiento español» activado pueden variar la deuda y el veredicto. Las nuevas medias de capital pueden variar sin modificar la pensión pagada.

### Seis correcciones

1. **Identidad del sistema.** «Capitalización con transición» dirige al fondo un objetivo del 100 % de la cuota ordinaria de jubilación. La proporción que llega cada año depende de la transición. «Mixto progresivo» usa el objetivo elegido. Se distingue cada sistema en los selectores, la comparación, la revisión de importaciones y el informe. El diálogo muestra ambos objetivos incluso cuando solo se cambia `system`. El valor del mixto se conserva. Se mantiene la clave `progressive` de los gráficos guardados. En Excel se conserva el identificador de la hoja anual, se usa el nombre efectivo en el título y se indica «personalizado» para la transición a capitalización. Se reconoce la etiqueta anterior en libros con copia completa para que abrirlos no aplique la plantilla mixta.
2. **Experimento y control de 1985.** Al activar el estancamiento se aplica desde 2028 el tope anual del 0,4 % al crecimiento de referencia de salarios y productividad en las dos ramas, antes de los ajustes elegidos. La productividad limitada alimenta la producción y la referencia de gasto. Consola, Sensibilidad e informe siguen el mismo criterio. Las notas de cada recorrido distinguen el freno apagado, el freno activo sin recargo y la recaudación efectiva del MEI adicional. Se conserva el distinto alcance de la cláusula de cierre que elija el usuario. Véase [el contrafactual](modelo/05-contrafactual-comparacion.md).
3. **Mezcla.** El mixto de golpe admite tres pesos. Con «La del sistema» en la transición mixta se edita el reparto interno de la parte pública. El objetivo del fondo se muestra por separado. La comparación y «Usar» recuperan las proporciones personalizadas. La mezcla antigua 0/0/100 conserva sus tres valores y explica por qué la parte pública restante se asigna a reparto.
4. **IRPF y Partidas.** Calendario y «Ricos y empresas» comparten el umbral durante la pausa del recargo de 2027, incluso si es cero o tiene decimales. En una copia antigua contradictoria se usa la fila fiscal visible de 2027 si existe y, en su ausencia, la preferencia del plan. Cuando el destino del ahorro se decide por años, borrar la última marca o fila mantiene la regla. Un recorte posterior queda sin traspaso hasta elegirlo. Véanse [los ingresos y el gasto](modelo/02-ingresos-gasto.md).
5. **Patrimonio y quitas.** La mochila y la ilustración anual de solo rendimientos se calculan sobre todas las altas contributivas, incluidas las de saldo cero. Excel separa el subgrupo de carrera y los dos recuentos en `9_Altas_y_mochilas`. Las medias sin altas quedan vacías. Se mantienen las columnas existentes y las dos primeras hojas editables. En el informe cada canje es una operación puntual. Se muestran la exposición solicitada y la efectiva antes del canje, el capital expuesto, la quita, el efecto de las condiciones y la pérdida total. Se respetan la deuda disponible y el tratamiento de los cupones de la cartera cautiva. Véanse [los sistemas y el fondo](modelo/03-pensiones-sistemas.md).
6. **Riesgo.** Los percentiles interpolados mantienen la precisión hasta presentarlos. El gráfico y el CSV usan los valores sin redondear. La tabla distingue cantidades pequeñas del cero. La versión 5 del resumen descarta resultados antiguos redondeados. Si cambia un ajuste inactivo, se reutiliza el cálculo válido y se renuevan los datos de reproducción del CSV y los enlaces del SVG.

### Contrastes reproducibles con datos de prueba

- **1985 con estancamiento.** Sobre `DEFAULT_CONFIG` y `FLAGSHIP_RETRO_1985`, con `productivityHistoric: 1`, las dos ramas mantienen sus respectivas series hasta 2027 al activar el tope. Antes de esta versión solo se limitaba el salario. En el ejercicio de 2070 el salario anual de referencia del mixto sigue en 37.378,12 € y la pensión media en 2.398,45 €/mes. El PIB baja de 3.356.677 a 2.147.778 M€. También disminuye la referencia de gasto, por lo que la variación de deuda/PIB incluye cambios en ambas magnitudes. Importes en euros de 2026.

| Recorrido de prueba | Deuda/PIB 2070 en 4.2.17 | Deuda/PIB 2070 en 4.2.18 | Primera ruptura en 4.2.17 | Primera ruptura en 4.2.18 |
|---|---:|---:|---:|---:|
| Mixto desde 1985 | 125,47 % | 62,71 % | 2051 | Ninguna hasta 2070 |
| Reparto de control desde 1985 | 206,85 % | 184,47 % | 2055 | 2059 |

- **MEI.** En el ensayo independiente de tensión de `tests/retro-productivity-mei.test.mjs`, la lectura estricta solo rige en el control. Este cobra recargo desde 2029, con máximo de 6,657 puntos en 2050 y 1.062.173,05 M€ adicionales acumulados. Se suma únicamente el recargo ya contabilizado por el motor.
- **Condiciones equivalentes.** Con tres puntos extra de ahorro, cartera equilibrada y freno apagado, Reparto y un mixto sin desvío de cuota ni parte nocional coinciden año a año. En 2070 las 542.649,25 altas ponderadas de cada recorrido tienen una media de 83.285,55 € y una ilustración de 2.082,14 €/año de rendimientos. El subgrupo de 318.904,59 altas da 91.352,26 €. La diferencia anterior procedía de utilizar el subgrupo solo en el mixto.
- **Canjes.** En `tests/award-and-exchange.test.mjs`, con acuerdos en 2027 y 2045, quita del 20 % y exposición solicitada del 15 %, en 2045 la cartera equilibrada está expuesta al 15 % y pierde 13.266,95 M€ por principal y condiciones. La cautiva está expuesta al 100 % en este ejemplo y pierde 64.723,02 M€ de principal. Sus cupones posteriores se contabilizan al cobrarse. En 2046 no se repite el cargo.
- **Riesgo.** Un mixto de golpe con 0,004 % al fondo y el resto a reparto dio 319,21 M€ de fondo en 2070. Con volatilidad cero los cinco percentiles conservan el 0,009551774493322071 % del PIB. La pantalla muestra 0,00955 %. Las pruebas recuperan también el escenario actualizado del CSV y de los tres enlaces del SVG al reutilizar un cálculo.

Estos ejemplos ilustran los mecanismos de cada caso. No son resultados del perfil personal ni previsiones. Las pruebas comprueban las reglas y las identidades contables sin exigir que un sistema supere a otro.

### Comprobaciones y límites

- Se ejecutaron las pruebas dirigidas de identidad y mezcla, importación, pausa fiscal, asignación por años, productividad, MEI, altas, canjes, informe, Riesgo, exportación, versión y ayuda. Los siete indicadores de referencia de 2026 a 2070 de Reparto, Cuentas nocionales, Mixto progresivo y Mixto con ahorro propio coinciden con 4.2.17 a diez cifras significativas. Se conserva la referencia anterior y se actualizan la identificación y la explicación de la nueva.
- Se probaron los archivos Excel con el escritor y el lector de la aplicación y las exportaciones de Riesgo con pruebas dirigidas de Node. Las 1.260 comparaciones de referencia corresponden a siete indicadores, 45 ejercicios y cuatro sistemas. Se limitaron las pruebas a las áreas afectadas.

### Comprobación en Chrome de la 4.2.18

Se realizaron dos recorridos automatizados con Playwright en Google Chrome 159.0.8154.108, sin ventana, en español y con un área de 1.630 × 940 píxeles. En cada recorrido se abrió `consola.html` desde una compilación de Vite en memoria servida en `127.0.0.1` con puerto temporal. Se bloquearon las solicitudes externas. Se usaron perfiles temporales con datos ficticios, sin abrir el perfil habitual ni su biblioteca.

| Caso | Pasos reproducibles | Resultado observado |
|---|---|---|
| Importación parcial | Guardar un Mixto progresivo con objetivo del 50 % e importar un JSON que solo cambie `config.system` a `funded`. | El diálogo mostró ambos sistemas, el objetivo efectivo del 100 % y el 50 % reservado para el mixto. |
| Recarga y guardado | Aceptar la importación, recargar la página y volver a abrir el escenario guardado antes de importar. | Tras la recarga seguía seleccionada «Capitalización con transición». Al abrir el guardado se recuperó «Mixto progresivo». |
| Mezcla pública | En «Mixto con ahorro propio», abrir «Límites y mezcla», asignar el 60 % de la parte pública a reparto, pasar a Reparto y volver al mixto. | Se mostraron dos controles. Se mantuvieron el 60 % de reparto, el 40 % de nocionales y el objetivo independiente del 33 % para el fondo. |
| IRPF de 2027 | Con el recargo en pausa y el 40 % destinado a pensiones, añadir 2027 en Calendario, cambiar el umbral de 150.000 € a 72.500,25 €, reactivar con cinco puntos brutos en «Ricos y empresas» y recargar. | El segundo panel recogió el nuevo umbral. Tras recargar, Calendario conservó 72.500,25 €, 3,55 puntos efectivos y el 40 % para pensiones. |

Los cuatro casos pasaron sin errores de página. Se cerraron los navegadores y servidores temporales. La prueba de Chrome cubrió estos recorridos de la consola. La lectura de libros Excel y la recuperación de escenarios desde CSV y SVG se verificaron por separado en Node. La versión queda en local.

## 21/12/2026 · PL-4.2.17 · Control de 1985, continuidad de las medidas y lectura de los resultados

Versión local sobre `01ed8f3`. La metodología pasa a `actuarial-4.2.17` porque la comparación histórica puede cambiar si hay ahorro adicional y porque los hitos del control incluyen los flujos calculados de 2026. El estado sigue en 51. Se mantienen los identificadores de almacenamiento, la calibración, los límites del veredicto y la estructura de los escenarios. No se convierte la biblioteca ni se elige un sistema preferido.

### Seis correcciones

1. **Control comparable desde 1985.** El control estaba obligado a usar la cartera equilibrada y omitía la serie histórica al invertir la aportación adicional. Ahora comparte con el experimento el estilo elegido y, en las carteras de mercado, la referencia histórica hasta 2025. En la cartera cautiva, las dos ramas liquidan los cupones de la deuda que poseen. En el control, la cotización ordinaria permanece en reparto. En ambos recorridos se reconocen la emisión y la refinanciación de 2026 cuando existen. Véase [el contrafactual](modelo/05-contrafactual-comparacion.md).
2. **IRPF en Calendario.** Al añadir la fila que faltaba tras la pausa, «Añadir 2027» propone el umbral del escenario y muestra el destino reservado. Crear la fila deja el recargo a cero. Si la copia solo conserva el destino, se muestra el umbral de plantilla de 30.000 €. Editar expresamente un valor, incluido cero, prevalece. Cambiar de año una fila existente conserva los datos de esa medida. El recargo efectivo editado a mano no permite reconstruir de forma única los controles brutos.
3. **Destino del ahorro en JSON parcial.** Con o sin sello, al retirar un tramo de un calendario con destinos diferentes se conserva la asignación por año. Por ejemplo, si se deja marcado solo 2027, añadir un recorte en 2040 sin marcarlo ya no lo dirige a pensiones por defecto. Se distingue omitir el plan, retirarlo con `null` y sustituirlo por un plan compatible. Un plan contradictorio detiene la importación antes de escribir. Véanse [las reglas fiscales](modelo/02-ingresos-gasto.md).
4. **Gráficos.** Con el eje ajustado, 30 y 30,000000000000004 podían dejar sin avance el bucle de marcas. Se acota su número y se amplía solo la escala si los extremos son casi idénticos. Un fallo de dibujo queda en su panel y permite editar la selección. Los intervalos sin nuevas jubilaciones se distinguen de los datos desconocidos y del valor observado cero. La pantalla nombra las series ausentes. El SVG conserva el aviso, dibuja solo las series con puntos y cita únicamente los escenarios que aportan datos.
5. **Conciliación de la aportación adicional.** El comprobador omitía `fundedExtraContributions` en la identidad del fondo y generaba falsos descuadres. Se incluye una vez, separada del reparto de la cuota ordinaria. La prueba detecta tanto omitirla como duplicarla. La corrección corresponde a la comprobación contable y deja intactos los flujos ya calculados por el motor. Véanse [los pilares y el fondo](modelo/03-pensiones-sistemas.md).
6. **Explicaciones e informe.** Las notas de la consola y del informe leen los saldos de deuda y caja de cada rama al cierre de 2026 y separan caja utilizada, refinanciación y deuda adicional durante ese año. Se describe la cartera que realmente invirtió. Si falta el veredicto del control se avisa. Se retiró la afirmación universal sobre cómo se paga la transición. Los porcentajes efectivos de la cuota y de la parte pública conservan los decimales necesarios para distinguir 0,004 % y 99,996 % de los extremos reales.

### Comprobación local y alcance

- **Control sin reforma efectiva.** Con el 100 % de la cuota ordinaria en reparto, tres puntos de ahorro adicional y la cláusula de cierre desactivada para aislar la comparación, coincidieron los 87 años de 1984 a 2070 en ambas carteras ensayadas. En 2026, experimento y control dieron 2.299,52 €/mes y 1.353.873,54 M€ de fondo en la equilibrada, y 2.026,61 €/mes y 627.076,22 M€ en la cautiva. La igualdad se comprueba dentro de cada pareja. Son escenarios sintéticos, no previsiones.
- **Casos de contraste.** En el ensayo cautivo con recorte histórico del 50 % de la parte recortable ambas ramas cerraron 2026 con caja positiva y deuda adicional de ese año igual a cero. En otro ensayo de Reparto, reactivar por Calendario con 3,55 puntos efectivos o por «Ricos y empresas» con cinco puntos brutos en modo realista produjo la misma configuración. Con umbral de 150.000 € y destino del 40 %, en 2027 resultaron 460,36 M€ disponibles y un traspaso de 184,14 M€.
- **Referencia y pruebas.** `tests/fixtures/engine-reference-4.2.17.json` conserva la serie de la 4.2.16 y actualiza la explicación y el identificador. Se contrastaron los siete indicadores anuales de 2026 a 2070 para Reparto, Cuentas nocionales, Mixto progresivo y Mixto con ahorro propio. Pasaron 59 casos distintos en selecciones acotadas de Node (3 de control y contabilidad, 4 de pausa fiscal, 8 de importación, 26 de gráficos, 16 de versión, referencias e informes y 2 de ayuda). Se cuentan una sola vez los casos repetidos tras corregirlos.
- **Chrome 159.0.8154.108.** Compilación Vite en memoria, servidor temporal en la interfaz local, peticiones externas bloqueadas y perfil vacío. Se importó una pausa ficticia, se guardó una copia, se añadió 2027 y se reactivó el recargo. Tras recargar siguieron 150.000 €, 40 % y 3,55 puntos. Al reabrir el guardado se recuperó la pausa original sin fila y al volver a añadirla se conservaron el umbral y el destino con cero puntos. Sin errores de página. Se cerraron el navegador de prueba y el servidor. No se abrió el perfil habitual ni se publicó.

## 21/12/2026 · PL-4.2.16 · Historia, comparación, calendario, Excel y gráficos

Versión local sobre `ad2bbda`. El estado pasa de 50 a 51 y la metodología a `actuarial-4.2.16` para identificar la separación entre el supuesto histórico y las medidas futuras. Se mantienen la calibración, los límites del veredicto, las claves de almacenamiento y el criterio de cada sistema. La referencia `tests/fixtures/engine-reference-4.2.16.json` hereda los valores de la 4.2.13. Solo cambian la identificación y la explicación. Se comprobaron los siete indicadores de cada año de 2026 a 2070 para Reparto, Cuentas nocionales, Mixto progresivo y Mixto con ahorro propio.

### Seis correcciones

1. **Experimento de 1985.** En la 4.2.15, repetir en 2050 el recorte del 5 % de otros gastos de 2027 cambiaba la deuda de 2026 del 99,94 % al 148,15 % del PIB. El cálculo infería la historia contando filas. «Los ingresos» y la hoja 1 de Excel permiten ahora fijar `retroOtherSpendingCut` de 1985 a 2025. En nuevos escenarios parte de cero. El experimento y su reparto de control comparten el supuesto. La prueba compara todas las filas anteriores a 2050 y verifica las identidades de fondo, cuotas, gasto, caja y deuda en ambos recorridos. En el informe, la primera emisión, refinanciación y prima aplicada pueden fecharse en 2026 si se calcularon operaciones. La primera decisión interactiva sigue siendo posterior a la apertura. Véanse [el contrafactual](modelo/05-contrafactual-comparacion.md) y [los hitos financieros](modelo/04-deuda-veredicto.md).
2. **Fila del escenario activo.** «Todos los sistemas» conserva la configuración íntegra de esa fila. Las alternativas siguen sus propias recetas. En ocho configuraciones se comprobó la selección de sistema, cartera y transición, incluida capitalización con rampa. Con tres puntos extra en Reparto y cartera AP7, se cotejaron la serie anual y el CSV, la cartera recibida por Gráficos y las cifras de pensión, fondo y deuda de 2070 del Excel.
3. **IRPF en pausa.** En la segunda hoja, reactivar con 3,55 en E3 sin fila fiscal previa conserva el umbral de 150.000 € y el destino del 40 % del libro del ensayo. La plantilla distingue F3 vacía de un cero escrito. Con el impuesto en pausa, M3 vacía conserva el destino, 0 lo cancela y 25 lo cambia al 25 % sin crear una cuota. En plantillas antiguas, un cero de relleno puede resultar indistinguible de un cero vuelto a escribir. La ayuda explica cómo fijarlo expresamente. Véanse las [reglas de ingresos y gasto](modelo/02-ingresos-gasto.md).
4. **Destino del ahorro.** Tras importar dos tramos con destinos distintos y retirar el segundo, cambiar del 5 % al 6 % el recorte de 2027 en «Los ingresos» da la misma configuración y el mismo plan que editar «Calendario». Mantiene `routeSavings` y la asignación por año. Al anular el recorte desaparece esa marca sin borrar recortes de pensiones ni otras fechas.
5. **Coordenadas de Excel.** La importación se detiene si se repite una celda o una fila o si una referencia pertenece a otra fila. El aviso identifica la hoja y la posición. Se admiten referencias omitidas válidas. Se corrigió el generador de una plantilla antigua de prueba que, al retirar columnas, mezclaba dos filas. El parámetro histórico ocupa el espacio del antiguo encabezado del reloj, conservando las posiciones del año y la copia completa.
6. **Lectura de los gráficos.** Se separan mensualidades, flujos anuales y saldos, también cuando se expresan respecto al PIB. Las selecciones antiguas con diferentes bases temporales se abren y se exportan en paneles separados. El CSV conserva el formato y las claves anteriores. La serie anual `pension_publica_de_las_altas` sigue midiendo lo reconocido y `pension_publica_cobrada_de_las_altas` descuenta el recorte público vigente. Ambas excluyen el fondo privado y distinguen cero de ausencia de altas. El color identifica al escenario y el trazo a la variable dentro de la selección. Los gráficos densos incluyen un aviso y permiten resaltar temporalmente una curva. El SVG lleva la leyenda íntegra y todas las líneas sin resaltar.

### Conservación y comprobación local

- Al leer un estado, guardado, enlace o copia completa anterior, se conserva una sola vez el efecto histórico de la fila única de 2027 sin recorte de pensiones. Un calendario con varias filas ya tenía un recorte histórico de cero. Los ajustes parciales conservan el supuesto del escenario receptor salvo que lo cambien explícitamente. Se comprobaron la migración, la lectura repetida, los límites, el año, las copias al fallar el almacenamiento y los intercambios JSON, enlace, CSV y Excel. Se usaron datos ficticios y copias reconstruidas en memoria.
- Pasaron **94 pruebas dirigidas**. Se cubrieron Excel e intercambio fiscal (29), series y gráficos (22), comparación e hitos (4), retrospectiva, presupuesto y referencia anual (23), estado, versiones y controles (8), plantillas y migración de archivos anteriores (4) y ayuda (4). Se contabiliza una vez cada caso. Se omitió la batería completa.

### Comprobación en Chrome

**Resultado del 21/12/2026.** La comprobación de la 4.2.16 terminó sin errores de página. Se utilizó Chrome 159.0.8154.108 mediante Playwright sin interfaz gráfica, en español, con ventana de 1630 × 940 y perfiles temporales vacíos. Vite compiló en memoria. El servidor solo escuchó en `127.0.0.1` y se bloquearon las peticiones externas. Los escenarios y los archivos eran ficticios.

1. **Recortes independientes y guardados.** En `consola.html` se revisó un JSON de 2042 y se guardó con ambos recortes al 5 %. Se modificó el histórico al 2,5 % y el de 2027 al 6 %. La recarga mantuvo ambos cambios. Al reabrir el guardado volvieron los dos 5 % y el año 2042.
2. **Gráfico anterior.** En `graficos.html` se abrió una selección que mezclaba una media mensual y las altas anuales. El gráfico separó los paneles y mantuvo la selección almacenada. Al retirar la media mensual, el selector impidió añadirla al eje anual y permitió comparar las altas reconocidas y cobradas. Se habilitó «Exportar SVG». El contenido de la descarga se comprobó en las pruebas automatizadas.
3. **Plantilla final de Excel.** Tras el último ajuste de la hoja 1 se comprobaron las claves del recorte histórico, del año y de la copia completa en A48, A49 y A50. Desde Reparto en 2050, Chrome abrió directamente el libro íntegro del experimento de 1985 con el año 2042, un 5 % histórico y un 6 % desde 2027. «Deshacer» recuperó Reparto y mantuvo la consulta en 2042, conforme a la separación entre el historial de ajustes y el reloj en `src/pages/consola.js`.
4. **Cancelar, aceptar y recuperar.** Al cambiar C48 de 0,05 a 0,025 en el mismo libro, el diálogo mostró el 2,5 % histórico. Cancelar mantuvo Reparto en 2042. Al aceptar se aplicaron el 2,5 % histórico y el 6 % futuro. Se guardó «Copia Excel 4216», se subió el recorte de 2027 al 7 % y se recargó. Persistieron el 2,5 % y el 7 %. Reabrir la copia recuperó el 2,5 %, el 6 % y el año 2042.
5. **Ayuda final.** Se verificaron en `ayuda.html` las indicaciones del recorte histórico, las celdas F3 y M3 del IRPF y «Resaltar en pantalla».

La importación se verificó en la aplicación con archivos XLSX generados en memoria, sin abrir Excel de escritorio. Los perfiles habituales, ajustes y escenarios reales quedaron fuera de los ensayos. El servidor temporal se cerró al terminar. Sin publicación.

## 21/12/2026 · PL-4.2.15 · Ajustes decimales, importación fiscal, informe y gráficos

Versión local sobre `f1f6e65`. Se mantienen la metodología `actuarial-4.2.13`, la calibración, los umbrales del veredicto, las claves locales y la versión 50 del estado. Abrir una copia conserva sus parámetros. Solo una nueva edición o la aceptación de una importación puede cambiar los valores de entrada. Las ecuaciones de la simulación y la referencia anual permanecen intactas.

### Seis correcciones

1. **Precisión de los ajustes.** La consola, el resumen, la vista previa y el informe distinguen el 77,4 % del 77 % del último sueldo y un IPC menos 0,04 puntos de la subida completa con el IPC. El paso de las flechas deja de redondear las casillas. Una regla nominal fija heredada se identifica como tal. En las nuevas ediciones se conservan también incrementos pequeños de cotización sobre la base calibrada. Los valores de partida se muestran abreviados y se recuperan con su precisión original. Si un valor importado coincide solo con la cifra abreviada, la comparación amplía la referencia. Al fijar nocionales en el 50 % en la mezcla 34/33/33, el informe muestra 25,3731 % de reparto y 24,6269 % de fondo. La prueba anterior esperaba dos cifras redondeadas al 25 %. Ahora contrasta los tres porcentajes con la mezcla que usa el escenario.
2. **IRPF en pausa.** Con el 40 % reservado para pensiones, IVA general del 23 % y umbral de 150.000 €, reactivar cinco puntos efectivos en «Calendario», Excel o JSON parcial produjo la misma configuración. En el caso de prueba de 2027, de 642,64 M€ de IRPF marginal disponible se destinaron 257,06 M€ a pensiones. Mientras dura la pausa el porcentaje recordado no mueve dinero. Un libro nuevo deja M3 vacía y permite escribir un destino explícito, incluido cero. En los anteriores, un cero que ya venía impreso es indistinguible de volver a escribir cero. Si coincide con la copia interna se recupera el destino y se avisa. [Reglas de importación](modelo/02-ingresos-gasto.md).
3. **Sociedades.** Poner a cero en Excel o CSV el recargo efectivo sobre otros tributos descarta el desglose que dejó de encajar. En la prueba, el 0,5 % de Sociedades generaba un 0,23 % efectivo. Tras retirarlo, añadir cinco puntos de IRPF mantuvo el recargo a cero. Las copias anteriores con importes originalmente ignorados conservan su compatibilidad al editar otros parámetros.
4. **Déficit, deuda y primas.** El informe distingue el déficit de apertura de 2026, sin desglose de financiación, de las primeras emisiones para endeudamiento adicional y para refinanciar vencimientos. Se separan las primas teóricas de los recargos aplicados, incluida la prima opcional por crisis. En Reparto con referencia del 60 % del PIB, recorte del 20 % del gasto recortable y quita del 10 % en 2027, el recargo calculado fue de 23,35 puntos básicos ese año. Sin emisión, el coste del recargo sobre deuda emitida fue cero. [Criterios del informe](modelo/04-deuda-veredicto.md).
5. **Mixto progresivo.** La ficha explica los derechos públicos aunque la generación más joven destine al fondo el 100 % de su cuota ordinaria de jubilación. Con entrada por generaciones, corte a los 48 años en 2026 y puente nocional del 85 %, del total de esas cuotas de 2027 se destinó el 49,53 % al fondo, el 42,90 % a nocionales y el 7,57 % a reparto. En 2070 la cuota nueva fue íntegra al fondo y seguían pagándose derechos de reparto y nocionales generados durante la transición. Se mantienen aparte las pensiones en curso y los derechos previos. [Reglas por generación](modelo/03-pensiones-sistemas.md).
6. **Altas y gráficos.** La media de la pensión pública inicial queda vacía en el CSV y sin punto en la serie cuando no hay altas. Una media real de cero sigue siendo cero. El SVG representa con un punto los valores aislados, respeta los huecos y marca los años inicial y final de la consulta. En «Deuda que vence» de 2026 a 2027 se ve el único importe de 2027. Se conserva el espacio de trazado y la leyenda de la 4.2.14.

### Comprobaciones dirigidas

- Pasaron las pruebas de precisión de consola (4), revisión de importaciones (30), medidas anuales en Excel (7), intercambio fiscal (4) y gráficos y series (16). Se seleccionaron además los casos afectados de informe, crisis, supuestos, controles de consola, ayuda, versión y referencia anual. Se repitieron los casos afectados por una corrección o por un cambio en el código comprobado. No se ejecutó la batería completa.
- Los siete indicadores de referencia de Reparto, Cuentas nocionales, Mixto progresivo y Mixto con ahorro propio coinciden año por año entre 2026 y 2070. Se aplicó `ledgerFailures` a los dos recorridos de los apartados 2 y 5. Las identidades de cotizaciones, fondo, presupuesto, caja, deuda y principal por emisión cuadraron en ambos.

### Comprobación en Chrome

**Resultado del 21/12/2026.** La comprobación de la 4.2.15 terminó sin errores de página. Se utilizó Chrome 159.0.8154.108 mediante Playwright sin interfaz gráfica, con perfil temporal vacío en español y ventana de 1630 × 940. Vite compiló en memoria. El servidor escuchó solo en 127.0.0.1 y se bloquearon las peticiones externas.

1. **Importar o cancelar.** En `consola.html` se abrió la vista previa de un JSON ficticio. Mostró el 77,4 % del último sueldo y una subida anual de 0,04 puntos por debajo del IPC. Al cancelar, ambas casillas conservaron los valores de partida (77 % e IPC completo). Al volver a abrir el archivo y aceptar, Chrome admitió los dos decimales y el año de consulta pasó a 2042.
2. **Guardar, deshacer y volver a abrir.** Se guardó la prueba como «Decimales 4215». Tras editar la primera pensión al 78,35 %, «Deshacer» y la recarga recuperaron y mantuvieron el 77,4 %. Después se cambió la revalorización a −0,125 puntos. Al abrir el guardado volvieron el 77,4 %, los −0,04 puntos y el año 2042. Chrome consideró válidas las casillas en cada paso.
3. **Informe.** En `informe.html` se comprobaron las dos cifras originales del guardado. La cronología indicó que la apertura de 2026 no desglosa cómo se financia el déficit. En 2027 identificó un recargo teórico sin emisión ni refinanciación a la que aplicarlo.
4. **Gráfico de nuevas jubilaciones.** En `graficos.html` se dejó como única variable «Pensión pública inicial de las nuevas jubilaciones». Con jubilación a los 70 años sin escalones, el intervalo 2026–2032 mostró los dos extremos y un único punto en 2032 (25.783,67 € anuales en este escenario). Al terminar en 2031 desapareció el punto, se mantuvo la etiqueta de 2031 y apareció «Sin datos».

La comprobación utilizó exclusivamente datos ficticios. El perfil y la biblioteca personales quedaron fuera de la prueba. Los intercambios Excel y CSV se comprobaron por separado mediante pruebas en memoria.

### Pendientes

Quedan para otra revisión la separación de magnitudes mensuales y anuales en el mismo eje, la diferenciación visual de muchas series y la detección de celdas duplicadas o desplazadas en Excel malformados.

## 21/12/2026 · PL-4.2.14 · Decisiones fiscales, cronología de crisis y gráficos

Versión local sobre `dae7eef`. Se mantiene la metodología `actuarial-4.2.13`. Cambian la traducción de decisiones a parámetros, la conservación de preferencias y la explicación de los resultados. Para los mismos parámetros efectivos siguen rigiendo las mismas ecuaciones anuales, la misma prima de riesgo y los mismos umbrales de suficiencia y tensión financiera. Se conservan la versión 50 del estado, las claves locales y la referencia del motor. Sin migración general ni publicación.

### Seis correcciones

1. **Importes pequeños de «Ricos y empresas».** Se elimina el umbral que condicionaba todo el conjunto a la presencia de una medida grande. Se comprueba cada tipo efectivo con su precisión. En modo realista, un 0,5 % adicional de Sociedades aporta un 0,23 % a la base de otros tributos tanto solo como con cinco puntos adicionales de IRPF. También se verificaron Patrimonio al 1 %, cotización empresarial de 0,05 puntos, fraude al 1 % y empleo sumergido al 1 %. Una subida marginal de 0,14 puntos deja 0,10 puntos efectivos. Los cambios de recaudación que correspondan se calculan con esos parámetros. Una copia que guarda medidas antes ignoradas conserva las cifras con las que se guardó si coinciden con el cálculo anterior. El aviso permite aplicar los importes expresamente. Editar esa pestaña también actualiza el cálculo. [Precisión y compatibilidad](modelo/02-ingresos-gasto.md).
2. **IRPF en pausa e IVA.** Una fila de 2027 sin recargo marginal puede coexistir con la preferencia en pausa. Mover una medida de IVA a 2027 y devolverla a 2030 conserva el destino recordado. Reactivar el IRPF con una fila de IVA mantiene los tipos de esa fila. Se respetan los cambios expresos de destino, incluido cero, y la retirada voluntaria de las medidas. El porcentaje por sí solo redistribuye los ingresos del Estado. Mientras el IRPF está en pausa no hay traspaso marginal. El IVA sí puede cambiar la recaudación.
3. **JSON sin versión.** Un archivo de ajustes sueltos conserva los planes compatibles omitidos aunque enumere los 111 parámetros económicos. Un valor nulo explícito permite retirar un plan. Si cambia un total y solo deja de cuadrar el desglose por partidas, se conserva el destino compatible. El diálogo avisa sobre incompatibilidades antes de aceptar. Se respetan los valores propios de las copias completas con versión. Al pasar de 65 a 67 años con ambos formatos de cambios sueltos permanecen la pausa del 40 % y la transferencia anual al añadir un recorte del 5 % en 2031.
4. **Crisis.** La explicación consulta los importes de los años de tensión. Un recorte que empieza en 2055 no interviene en la ruptura de 2049 a 2051. La ficha usa los plazos elegidos. Con cuatro años para la solicitud, cinco de deuda creciente y uno más para la quita, la hipótesis del caso probado sitúa la solicitud en 2052 y la quita en 2053. En otro caso de Reparto con relato y prima por crisis activados, la hipótesis de caja concede el rescate en 2050, la regla europea en 2051 y el recargo adicional de tres puntos queda excluido desde 2052 para nuevas emisiones y refinanciaciones. [Reglas de caja y prima de crisis](modelo/04-deuda-veredicto.md).
5. **Gráficos.** El SVG adapta su altura al título, la leyenda y el pie. En Gráficos, los casos de 64, 72 y 80 curvas conservan 300 píxeles de trazado con la leyenda visible. Antes quedaban 12, −24 y −78. Se avisa desde 16 series o cuando se repiten estilos. Las diez primeras variables tienen trazos distintos. Plegar la leyenda solo cambia la vista. La exportación conserva las curvas, la leyenda y las citas. El informe mantiene sus formatos compactos.
6. **Recuperación de guardados.** Si se escribe la biblioteca y falla la marca de migración, el siguiente intento reconoce las copias por su identificador de origen, nombre generado y contenido. Se coteja una copia por original. Se probaron dos fallos consecutivos, tres escenarios homónimos y dos entradas preexistentes. Se conservaron las cinco entradas y los originales. No se eliminan duplicados previos.

### Comprobaciones dirigidas

68 pruebas distintas superadas con datos ficticios. Importación de escenarios (30), recuperación de guardados (5), medidas fiscales y pausa (9), crisis y explicación de la ruptura (5), gráficos (9), referencia del motor (5) y controles de versión, ayuda y consola (5). Los siete indicadores de referencia de Reparto, Cuentas nocionales, Mixto progresivo y Mixto con ahorro propio coinciden año por año entre 2026 y 2070 con la referencia de 4.2.13. No se ejecutó la batería completa.

### Comprobación en Chrome

**Resultado del 21/12/2026.** Los cuatro recorridos de la 4.2.14 se completaron sin errores de página. Se ejecutó Chrome 159.0.8154.108 mediante Playwright sin interfaz gráfica, en perfiles temporales vacíos en español (1630 × 940). Vite compiló la aplicación en memoria. Se sirvió en 127.0.0.1 con los accesos externos bloqueados.

1. **Sociedades, IVA e IRPF en pausa.** En «Ricos y empresas» se introdujo un 0,5 % adicional de Sociedades por sí solo. Se comprobó el indicador de actividad, se añadieron cinco puntos de IRPF y se eligió el 40 % para pensiones. Durante la pausa se creó una fila con IVA general del 23 % y se trasladó a 2027. Tras recargar y reactivar, el calendario mostró 40 % de destino, 23 % de IVA y 3,55 puntos efectivos de IRPF.
2. **Compatibilidad con importes antiguos.** Se importó un JSON ficticio que reproduce un desglose anterior con el 0,5 % de Sociedades aún sin aplicar. El panel conservó el importe y el indicador siguió apagado hasta pulsar «Aplicar importes pequeños». Después se encendió el indicador y desapareció el aviso.
3. **Cronología del informe.** Se importó en la consola un caso de Reparto con `stressPremium` y `narrativeMilestones` activados y 2070 como año de consulta. En la tabla «Cuándo hace falta ayuda» de `informe.html` se verificaron las filas de 2050 (rescate hipotético por tensión de caja), 2051 (concesión según la regla europea) y 2052 (exclusión del recargo de crisis en las nuevas emisiones y refinanciaciones). Las fechas pertenecen a este escenario de prueba.
4. **Gráfico de 80 series.** En `graficos.html` se añadieron nueve variables compatibles al gráfico de deuda sobre el PIB con las ocho opciones iniciales seleccionadas. Chrome mostró 80 curvas y 80 muestras de leyenda. El SVG midió 1.449 píxeles de alto y reservó 300 al trazado. Al pulsar «Ocultar leyenda» se mantuvieron las 80 curvas y desaparecieron las muestras. Al volver a mostrarla se recuperaron las 80 muestras y las 80 curvas siguieron visibles. La conservación de la leyenda al exportar se comprobó aparte en `tests/charts-page.test.mjs`.

Se cerraron los servidores y navegadores de prueba. Se usaron exclusivamente escenarios ficticios, sin acceder a los ajustes ni a los guardados personales.

## 21/12/2026 · PL-4.2.13 · Financiación, IRPF, Excel e interpretación del informe

Versión local sobre `1fb002c`. La metodología pasa a `actuarial-4.2.13` para distinguir el diagnóstico de financiación de las versiones anteriores. Se mantienen los valores iniciales, la calibración del riesgo, los umbrales de ruptura, las claves locales y la versión 50 del estado. Sin migración general ni publicación.

### Seis correcciones

1. **Necesidad bruta de financiación.** La consola, el riesgo y las series exportadas usan el mismo numerador por cada 100 € de ingresos y en porcentaje del PIB. Se suman los vencimientos y la parte positiva de la necesidad liquidada. El ajuste stock-flujo se cuenta una sola vez. Si faltan los vencimientos, el indicador queda sin dato. En Reparto con un recorte del 40 % de otros gastos desde 2027, en 2050 ya no hay deuda ni vencimientos. El indicador pasa de −7,35 a 0 € por cada 100 € ingresados y marca el 0 % del PIB. El superávit sigue aumentando la caja. Puede cambiar el aviso de financiación superior a 40 € por cada 100 € ingresados. [Fórmula y diferencia con la emisión efectiva](modelo/04-deuda-veredicto.md).
2. **IRPF heredado y presupuesto manual.** Al borrar, trasladar o poner a cero una fila antigua de IRPF de 2027 sin destino anual, se libera una sola vez el componente fijo incluido en la referencia del presupuesto. Con cinco puntos de recargo y un 15 % manual, borrar directamente dejaba un 14,7 %. Ahora se obtiene el mismo 15 % que al fijar primero el destino en cero y borrar después. Se mantiene la regla de reconstrucción de 4.2.12 para copias sin desglose. [Presupuesto y destinos](modelo/02-ingresos-gasto.md).
3. **Calendario de Excel.** La lectura reconoce los elementos XML aunque tengan prefijo, incluidas las relaciones del libro, las cadenas compartidas y las celdas. Una hoja de medidas declarada pero ausente, truncada o ilegible detiene la importación antes de aplicar cambios. Se conserva la compatibilidad con los formatos antiguos sin esa hoja ni su declaración y se mantienen las comprobaciones de fórmulas.
4. **Supuestos del informe.** La ficha se construye con el escenario y el año consultados. Distingue objetivo, reparto del tramo público y distribución efectiva de la cuota, aportación adicional, herencia o fondo común, salarios, comisión aplicada y rentabilidades netas por etapa. Se distinguen los supuestos de cartera del rendimiento contabilizado y la apertura de la retrospectiva del primer ejercicio simulado. [Sistemas y fondos](modelo/03-pensiones-sistemas.md).
5. **Pausa del IRPF en «Ricos y empresas».** Al bajar a cero el recargo de 2027 se recuerda el destino positivo por escenario en el campo opcional `squeezePlan.pausedIrpfPensionShare`. Durante la pausa no hay fila activa ni transferencia. Reactivar el recargo desde esos controles recupera el porcentaje. «Quitar estas medidas» lo descarta. El calendario conserva las medidas de otros años. La revisión de importación muestra la pausa. Para intercambiar esta nueva preferencia se necesita un lector que la reconozca.
6. **Veredicto y crisis.** Se identifican por separado la quita del calendario que efectivamente reduce la deuda, la solicitud y concesión de un rescate, la quita hipotética y el impago supuesto. La pensión pagable bajo esa hipótesis se explica aparte. En un caso de Reparto con rescate desactivado y quita del 50 % programada en 2051, se ven la solicitud en 2050 y el impago supuesto en 2051 junto a «Aguanta hasta 2070, con avisos». En ese caso no se acumulan tres años seguidos con intereses superiores a 9 € por cada 100 € ingresados y deuda creciente en años de ingresos. Se conserva también el criterio de suficiencia de la pensión. Un impago hipotético impide describir el escenario como solvente durante todo el periodo.

### Comprobaciones dirigidas

- Pasaron 86 pruebas distintas con datos ficticios. Presupuesto, IRPF y revisión de importación (40), Excel (21), financiación, informe y veredicto (14), supuestos del informe (6) y referencias del motor (5). Se comprobó la conservación de la pausa al guardar y abrir y en los intercambios por JSON, Excel, CSV y enlace. No se ejecutó la batería completa.
- Las cifras de Reparto, Cuentas nocionales, Mixto progresivo y Mixto con ahorro propio coinciden con 4.2.12 entre 2026 y 2070 en los casos de referencia. Antes de actualizar las firmas completas de Reparto, Progresivo y el escenario con medidas, las tres coincidieron con las anteriores al restituir únicamente el identificador de metodología. Estos controles permiten detectar cambios en los casos de partida y se complementan con las pruebas específicas anteriores.

### Comprobación en Chrome

**Resultado del 21/12/2026.** Los tres recorridos de la 4.2.13 se completaron sin errores de página. Se ejecutó Chrome 159.0.8154.108 mediante Playwright sin interfaz gráfica, en un perfil temporal vacío en español (1630 × 940). Vite compiló la aplicación en memoria. Se sirvió en 127.0.0.1, con las conexiones a otros orígenes bloqueadas.

1. **Pausar y reactivar el IRPF.** En `consola.html` se fijaron cinco puntos adicionales en «Ricos y empresas» y un destino a pensiones del 40 % en «Calendario». Al bajar el recargo a cero apareció el aviso de pausa. Se guardó una copia de prueba y se recargó la página. El escenario activo mantuvo el recargo a cero y el aviso. Al reactivar los cinco puntos, el calendario recuperó el 40 %. La reapertura de una copia guardada se comprobó aparte en las pruebas automatizadas.
2. **Revisar el Excel antes de aplicarlo.** Se importó un XLSX generado por el laboratorio con el prefijo XML `x:` en la segunda hoja. El diálogo mostró el recorte de pensiones públicas del 10 % en 2027. Tras aceptar, se comprobó el 10 % en el calendario y se conservó 2070 como año de consulta. No se abrió Microsoft Excel.
3. **Contrastar los supuestos del Progresivo.** En `informe.html` se comprobó el corte a los 55 años y el destino del 30 % de la parte pública a cuentas nocionales. En 2070 el objetivo del 20 % para el fondo correspondía a un 19,97 % efectivo de la cuota ordinaria. La ficha indicó una comisión aplicada del 0,15 % frente al 0,5 % elegido y rentabilidades reales netas supuestas del 4,1 % en activo y el 3,85 % en jubilación.

Se cerraron el navegador y el servidor de prueba. Solo se utilizaron escenarios ficticios, sin acceder a los ajustes ni a los escenarios personales.

## 21/12/2026 · PL-4.2.12 · IRPF, intercambio de escenarios y financiación de las pensiones

Versión local sobre `20db5ef`. La metodología pasa a `actuarial-4.2.12` para separar en caché las simulaciones en las que coinciden ambos recargos del IRPF. Se mantienen los datos, los valores iniciales, la prima de riesgo, los umbrales del veredicto, las claves locales y la versión 50 del estado. Sin migración general ni publicación.

### Seis correcciones

1. **Paso del IRPF de 2027 al destino anual.** El plan conserva por separado el componente fijo incluido en el porcentaje manual. Al elegir destino anual se descuenta una sola vez. Una fila antigua de cinco puntos, una asignación manual del 15 %, un destino anual del 40 % y un recargo de IVA del 5 % dejan un 15,55 % ordinario en ambos órdenes. Al retirar ese IVA se recupera el 15 %, también tras pasar por Partidas, guardar y abrir. En una copia sin desglose solo se atribuye el coeficiente heredado a la referencia si cabe completo en el total guardado. Con referencia cero sigue rigiendo el cálculo automático. La copia por sí sola no identifica cambios anteriores de los tipos. [Regla y límite de la reconstrucción](modelo/02-ingresos-gasto.md).
2. **Respuesta laboral.** Se retiran del IRPF observado del ejercicio anterior tanto el recargo general como el marginal bruto antes de aplicar el recargo general en la cuña laboral. El marginal neto incluye efectos sobre el consumo que no forman parte de esa base. La prueba combina un recargo general del 10 % con cinco puntos marginales desde 30.000 € en 2027, retirados en 2035. Verifica la fórmula en 2028, 2035 y 2036. No se añade otra penalización del empleo ni se reajusta la calibración.
3. **Citas y enlaces.** El SVG identifica una vez cada escenario con datos en el gráfico y usa los ajustes y desgloses que le corresponden. Al superar los 6.000 caracteres del código, la aplicación indica que se comparta el JSON y omite el enlace inutilizable. El CSV conserva el código como comentario de archivo y sigue leyendo los antiguos enlaces largos. Excel mantiene su copia interna.
4. **Excel.** Las hojas de entrada conservan la precisión de los valores. La copia interna marca los libros nuevos con `rawInputs`. Al abrir uno antiguo se reconstruye el redondeo que se mostraba para distinguir una casilla intacta de una edición. Se rechazan fórmulas en las entradas de parámetros y en las columnas A a M de medidas, con o sin resultado almacenado. Se comprueba la columna M con la fórmula `=20+20` y un resultado obsoleto de 100.
5. **JSON sin versión.** La revisión incorpora el año y los límites presentes, conserva lo omitido y permite cancelar. Un límite inválido detiene la importación. Un año fuera del intervalo genera un aviso y se mantiene el año local. Las copias con versión siguen validando su formato y su calibración.
6. **Financiación pública.** El cuadro del actuario, las columnas opcionales de la consola y el informe distinguen asignación, uso y sobrante. El CSV y el Excel mantienen `impuestos_a_pensiones` y añaden al final `impuestos_utilizados_pensiones` e `impuestos_sobrantes_pensiones`. La brecha conserva su signo. La parte sin utilizar no crea un fondo ni amortiza deuda por sí sola.

### Comprobaciones dirigidas

Se usaron escenarios ficticios. En Reparto, 2027, en millones de euros de 2026, el redondeo individual puede producir diferencias de una centésima.

| Parte de los demás ingresos para pensiones | Asignados | Utilizados | Sobrantes | Falta por cubrir |
|---|---:|---:|---:|---:|
| 20 % | 117.652,58 | 76.028,15 | 41.624,43 | 0,00 |
| 5 % | 29.413,14 | 29.413,14 | 0,00 | 46.615,00 |

- Las cifras de los cuatro sistemas de partida entre 2026 y 2070 permanecen iguales en `tests/fixtures/engine-reference-4.2.12.json`. Antes de renovar las tres firmas completas de Reparto, Progresivo y el escenario con medidas se verificó la coincidencia con 4.2.11 restituyendo únicamente el identificador de metodología. Estos casos de control no combinan ambos recargos.
- Pasaron 87 pruebas distintas. Se cubrieron presupuesto e IRPF (13), referencias y conservación de guardados (7), Excel y revisión de importaciones (41), gráficos, CSV y exportación (12), conciliación de fondos y series (4), informe y recuperación de año y límites (10). No se ejecutó la batería completa.
- Se comprobó también un libro con 44 filas fiscales y un código de 8.756 caracteres. La hoja de información aconsejó JSON y la configuración se pudo recuperar íntegra desde el propio libro.

### Comprobación en Chrome

**Resultado satisfactorio en Pensiones Lab 4.2.12.** Playwright abrió la consola, el informe y los gráficos en Chrome 159.0.8154.108 sin interfaz, con un perfil temporal vacío, idioma `es-ES` y ventana de 1630 × 940 píxeles. La compilación de Vite se sirvió desde memoria en `127.0.0.1`, en un puerto temporal. Se bloquearon las peticiones a otros orígenes.

1. **Importar y cancelar.** En la consola se guardó un Reparto de prueba con el 20 % de los demás ingresos destinado a pensiones y el año 2027. Al abrir `{"config":{"retirementAge":67},"selectedYear":2051,"limits":{"maxDebtGDP":99}}`, el diálogo mostró los cambios de 2027 a 2051, del 150 % al 99 % del PIB en deuda máxima y de 65 a 67 años. Avisó de que se conservarían los límites omitidos. Tras pulsar Esc se comprobaron de nuevo el año 2027 y el 20 %.
2. **Conciliar el informe.** En «Cómo se pagan las pensiones públicas» se leyó la fila de 2027. En porcentaje del PIB, el 6,47 % de impuestos asignados se repartía entre el 4,18 % utilizado y el 2,29 % sobrante. El coste del 13,17 % se cubría con el 8,99 % de cotizaciones y mutuas utilizadas y el 4,18 % de impuestos utilizados. Faltaba el 0,00 %.
3. **Comprobar la cita.** Se aplicó un recargo de IVA del 10 % solo al escenario abierto. En Gráficos se seleccionó el guardado y se desmarcó «Tu escenario». La descripción del SVG en pantalla contenía el nombre del guardado y una sola cita. Al decodificar el enlace se recuperaron la asignación del 20 %, su referencia manual del 20 % y el IVA sin recargo.
4. **Reabrir el guardado.** Al volver a la consola seguían el recargo del 10 % y el año 2027. Al abrir el guardado se recuperaron el recargo del 0 % y la asignación del 20 %. No hubo errores de página. Se cerraron el navegador temporal y el servidor. El perfil personal, sus ajustes y su biblioteca quedaron intactos.

**Alcance de la exportación.** En Chrome se examinó el SVG representado en pantalla. Por separado, `tests/charts-page.test.mjs` simuló el selector de archivos y verificó que el SVG obtenido conservaba la imagen y la cita del momento del clic aunque se cambiara el escenario durante la descarga.

## 20/12/2026 · PL-4.2.11 · Destino del IRPF, conservación de decisiones y rentabilidad de los fondos

Versión local sobre `b9001e2`. Se identifica la metodología como `actuarial-4.2.11` para separar los resultados en caché. Se conservan la calibración, los criterios de «Aguanta / Se rompe», la prima de riesgo, los ajustes de partida, la versión 50 del estado y las claves de almacenamiento. Sin publicación.

### Seis cambios

1. **Destino del IRPF marginal.** Cada tramo nuevo de Calendario tiene un porcentaje adicional de 0 a 100 %. Parte de 0 % para que el usuario decida cuánto dedicar a pensiones por encima del reparto ordinario. La recaudación neta compara los mismos ingresos y tipos de IVA con y sin los puntos adicionales de IRPF. Se descuenta lo ya asignado y se respeta el ahorro comprometido por Partidas. Si se retira la medida o el neto es nulo, el traspaso también lo es. La regla de 2027 de las copias anteriores se conserva hasta que se elija un destino en esa fila. Se distinguen el recargo general, el marginal y sus traspasos en la consola y las series CSV y Excel. La segunda hoja del Excel añade la columna M. Véase [la fórmula y los supuestos](modelo/02-ingresos-gasto.md#29-parte-de-los-demás-ingresos-que-va-a-pensiones).
2. **Contrafactual de 1985.** La cartera cautiva usa los cupones sobre la deuda que posee, con su coste para el Tesoro. Se elimina el desvío de la cesta histórica de mercado que restaba una rentabilidad general que la cartera no cobraba. Cambiar la hipótesis general del 3 % al 4 % deja iguales el rendimiento de esta cartera, el fondo, la pensión y la deuda durante la trayectoria histórica contrastada. [Modelo de 1985](modelo/05-contrafactual-comparacion.md).
3. **Partidas por año.** Un calendario con destinos individuales conserva sus marcas también cuando llega sin plan global. Se respeta el desglose al editar una hipótesis ajena, la fila de 2027 o un recargo. La persona puede aplicar expresamente un destino común. La revisión de importación identifica los tramos y permite cancelar.
4. **Ricos y empresas.** El desglose opcional `squeezePlan` viaja con el escenario, los guardados, el historial, la biblioteca, la copia completa y los enlaces. Se comprueba que los nueve controles reproducen los ajustes fiscales y laborales. Elegir el destino del IRPF es independiente. Se deja intacta la antigua clave global. Si falta un desglose fiable se enseñan los valores efectivos y se pide confirmación antes de sustituirlos.
5. **Riesgo.** La cartera estándar aplica el mismo factor anual mínimo de 0,05 que las otras carteras de mercado antes de calcular los semestres. Es un supuesto técnico que puede suavizar las pérdidas extremas. Se informa del número de trayectorias y años afectados en pantalla, CSV y SVG. Se mantienen los sorteos. [Rentabilidades y comisiones](modelo/03-pensiones-sistemas.md).
6. **Entrada numérica.** Una casilla vacía o inválida conserva el valor y se distingue del cero expreso. Los recargos generales conservan decimales en consola, resumen, informe y revisión. El Calendario muestra también la precisión efectiva del IRPF tras aplicar la respuesta de las bases.

### Comprobaciones dirigidas

- Las series de referencia de Reparto, Cuentas nocionales, Mixto progresivo y Mixto con ahorro propio coinciden de 2026 a 2070 con las de 4.2.10. La referencia de 4.2.11 conserva esas cifras. En Reparto, Progresivo y el escenario con medidas se verificaron las firmas anteriores antes de renovar `engine-identity-hashes.json`. Bastó restituir el identificador de metodología y omitir los campos informativos nuevos `irpfNetRevenue`, `irpfAvailable` e `irpfToPensions`.
- `tests/dated-irpf.test.mjs` compara dos trayectorias con los mismos impuestos y distintos destinos. Cubre IRPF con umbral de un millón y subida simultánea de IVA, inicio posterior a 2027, retirada, reactivación, traspaso de Partidas y cierre de las dos cajas. Coinciden deuda, saldo primario, ingresos totales y pensión abonada. También se probaron el porcentaje manual, el paso voluntario desde la regla anterior, Excel y la conservación de los destinos de 2027 y 2031 al importar incluso la misma edad.
- Se contrastaron almacenamiento y escenarios ficticios, historial, importación y cancelación, enlaces, CSV, Excel y tablas del informe. Se amplió el cotejo de las columnas del libro con el CSV y se actualizó la expectativa del CSV de Sensibilidad a su columna de cota ya existente en 4.2.10.
- En Riesgo se reprodujo la trayectoria de índice 3 de la semilla 2026 con volatilidad del 30 %, rendimiento real del 0 %, comisión del 0,5 % y caída programada de 50 puntos en 2035. El sorteo de otros −50 puntos produce una pérdida teórica del 100,5 % en la cartera base. La trayectoria alcanza 2070 con cifras finitas y el año se cuenta una vez. Se comprobaron también la salida y el aviso. No se repitió la campaña completa de 200 simulaciones.

### Comprobación en Chrome · 20/12/2026

**Resultado satisfactorio en la Consola de la 4.2.11.** Playwright abrió `consola.html` en Chrome 159.0.8154.108 sin interfaz, con idioma español de España y una ventana de 1630 × 940 píxeles. La compilación de Vite se sirvió desde memoria en `127.0.0.1`. Se bloquearon las peticiones a otros orígenes y se utilizó un perfil temporal vacío. Al terminar se cerraron el navegador y el servidor. El perfil personal y sus guardados quedaron intactos.

#### IRPF de 2027

1. Partir de Reparto con los valores iniciales. En «Ricos y empresas», introducir 5 puntos adicionales desde 150.000 € en modo realista.
2. En «Calendario → Impuestos», comprobar el destino inicial del 0 % y cambiarlo al 40 % para la prueba. Consultar 2027.

| Concepto mostrado en la consola | Millones de euros de 2026 |
| --- | ---: |
| Recargo general de IRPF | 0,00 |
| IRPF marginal bruto | 607,24 |
| Neto tras el efecto en el consumo | 521,65 |
| Disponible tras la asignación ordinaria | 460,36 |
| **Traspaso adicional a pensiones** | **184,14** |

El traspaso corresponde al 40 % del importe disponible. Las cifras se muestran redondeadas a dos decimales.

#### Guardado, historial y precisión

1. Guardar «Prueba A», subir de 5 a 10 puntos, deshacer y rehacer. El control volvió a 5 y después a 10.
2. Abrir «Prueba A» y cambiar solo la subida de Patrimonio al 25 %. Se mantuvieron los 5 puntos introducidos y el 40 % de destino para pensiones.
3. Revisar el IRPF efectivo. En el primer recorrido, Calendario mostraba 3,5 puntos. Tras corregir el redondeo y repetir el recorrido, mostró los **3,55 puntos** que aplica el motor en modo realista. La tabla cabía en los 539 píxeles disponibles del panel.
4. En «Los ingresos», introducir un recargo del IVA del 0,4 % y vaciar la casilla. Se conservó el 0,4 %. Al escribir 0 se eliminó el recargo.

El recorrido final terminó sin errores de página. Las comprobaciones de archivos, cartera cautiva y riesgo descritas en el apartado anterior se hicieron mediante pruebas automatizadas independientes de este recorrido en Chrome.

Quedan fuera de esta entrega la identificación de series seleccionadas en la cita del SVG y el tratamiento de límites de archivos JSON sin versión.

## 20/12/2026 · PL-4.2.10 · Asignación de ingresos, pensión cobrada y límites de la simulación

Versión local sobre `24b905c` (4.2.9). La aplicación pasa a 4.2.10 y la metodología a `actuarial-4.2.10`. No cambian la calibración, los criterios de «Aguanta / Se rompe», las reglas de prima de riesgo, los valores iniciales, la versión 50 del estado ni las claves de los guardados. Se mantiene la regla del IRPF adicional de 2027, que se dejó para una decisión aparte. Sin publicación.

### Seis correcciones

1. **Asignación manual y orden de edición.** Escribir el porcentaje de «Los ingresos» registra la decisión de no añadir el ahorro anual, incluso antes de crear el primer recorte. Con un 15 % manual y un recorte del 10 % en Servicios generales sin intereses, se obtiene la misma configuración y el mismo plan al empezar por cualquiera de los dos controles o al subir el recargo del IVA al 5 % y devolverlo al 0 %. El usuario puede volver a activar el traspaso. La regla anterior del [porcentaje fijo](modelo/02-ingresos-gasto.md#29-parte-de-los-demás-ingresos-que-va-a-pensiones) se conserva al abrir copias históricas.
2. **Archivos y Consola.** Los cambios parciales en CSV y JSON y las celdas editadas de Excel se procesan con la misma regla fiscal, con o sin plan previo. En Reparto inicial, cambiar solo el IVA adicional al 5 % da un 12,0092 % de asignación en los tres formatos y en la Consola. En la versión anterior se podía obtener un 11,4592 %, con una diferencia de 3.269,56 M€ en la transferencia de 2027. Un libro con copia completa parte de esa copia. Una orden expresa de traspaso en JSON parcial se refleja en la revisión. Si se fija además un porcentaje manual, prevalece este y se avisa antes de aceptar. La casilla anual se aplica al calendario entero y la revisión avisa si solo se marcaron algunos tramos.
3. **Congelación hipotética.** Se suprimen únicamente las subidas nominales positivas de las pensiones públicas ya en pago. Se distinguen altas, índices ordinarios, puntos y pagos semestrales nocionales. El recorte efectivo de Calendario se aplica una sola vez. La quita hipotética sigue separada y las rentas privadas mantienen sus pagos. En Reparto, con aportación del 16 %, IPC menos dos puntos, rescate en 2046, congelación de cuatro años y recorte hipotético cero, la subida nominal ya era cero. En 2049 la pensión pagable pasa de 1.660,32 a 1.797,18 €/mes y en 2070 de 1.891,69 a 2.047,62 €/mes. En ambos años coincide con la cobrada. [Cálculo y límites de esta hipótesis](modelo/03-pensiones-sistemas.md#312-pensión-pagable-tras-rescate-o-quita).
4. **Informe y Consola.** Se distinguen pensión prometida, cobrada y pagable cuando difieren. El porcentaje sobre salario efectivo usa la cobrada. El relato fecha los cambios del calendario y distingue la suspensión del pago de su reanudación. El resumen identifica el superávit y las tablas amplían la precisión para distinguir importes pequeños con signo, ceros y datos ausentes.
5. **Veredicto y Sensibilidad.** Una tasa de 67,12088 % en 2044 queda por debajo de un suelo elegido del 67,13 %. La explicación ya no lo redondea a 67,1 %. Se mantiene la separación entre el suelo del veredicto y la alarma personal. Si una variante evita dentro del horizonte la ruptura de 2049, se indica «Sin ruptura hasta 2070» y «al menos 22 años más». El caso inverso expresa años menos. El gráfico marca SR en el extremo y el CSV mantiene `delta_anios` para dos fechas observadas. La columna nueva `cota_delta_anios` recoge la diferencia mínima si solo se observa una fecha. Sin ruptura en las dos trayectorias no se inventa una fecha ni una diferencia exacta.
6. **Riesgo.** La página, el CSV y el SVG identifican la volatilidad solicitada y la dispersión de las desviaciones generadas tras el límite de ±50 puntos, su media, la proporción que alcanza el límite y la correlación entre años consecutivos de cada trayectoria. Los sistemas sin fondo se identifican aparte. La deuda y los fondos se redondean después de interpolar los percentiles. Se invalida el resumen anterior de caché. Se conserva el generador y no se reajustan las muestras.

### Comprobaciones locales con datos de prueba

- **Referencias del motor.** La información adicional `pensionFreezeBasis` por año de alta solo se registra con relato activo y congelación de duración positiva. Se cambia el identificador de metodología para evitar reutilizar simulaciones sin ese desglose. Antes de actualizar las firmas se compararon Reparto, Progresivo y el escenario con medidas. Al omitir únicamente el campo nuevo y restaurar el identificador anterior, los tres resultados completos coincidieron con las firmas de 4.2.9. La nueva referencia de cuatro sistemas conserva las mismas cifras de 2026 a 2070.
- **Pruebas dirigidas.** Identidades contables, combinaciones y transiciones, retrospectiva de 1985, guardados, enlaces, importación, relato, tablas, umbrales, Sensibilidad y Riesgo. Se contrastó la variación de la congelación frente a cero años. Las filas económicas del caso comprobado coinciden al retirar el desglose auxiliar. Se adaptaron la comprobación de indexación anterior y la llamada del titular al relato para que usen los índices y la trayectoria de la simulación.
- **Riesgo.** Con semilla 2026, memoria 0,3 y volatilidad solicitada del 30 %, se comprobaron 1.000 trayectorias de 44 ejercicios del generador en cada distribución. La desviación típica poblacional fue del 27,39 % con la normal y del 25,55 % con colas gruesas. Alcanzaron el límite 4.069 y 3.758 sorteos respectivamente de cada 44.000. La correlación usa 43.000 pares internos por muestra. Es una comprobación del generador. No se ejecutaron 2.000 simulaciones actuariales completas. Se probaron los manejadores de Riesgo con respuestas simuladas y los libros de Excel con código, sin abrir Excel de escritorio.

### Comprobación en Chrome · 20/12/2026

**Resultado satisfactorio en Consola e Informe.** Se comprobó el rótulo 4.2.10 en ambas páginas. Se utilizó Chrome 159.0.8154.108 instalado, automatizado con Playwright sin interfaz, con un servidor Vite en `127.0.0.1` y dos contextos temporales independientes en español. Ambos partieron de Reparto con datos ficticios y el año de consulta en 2070. Se mantuvo cerrado el perfil personal.

#### Consola · asignación manual y guardados

1. En `consola.html`, fijar el 15 % en «Parte de los demás ingresos que va a pensiones» antes de configurar recortes. En «Partidas del Estado», comprobar que la casilla de traspaso anual está desmarcada y recortar el 10 % en Servicios generales sin intereses.
2. Guardar la copia «Control de prueba 4210». Subir el recargo del IVA del 0 al 5 % y devolverlo al 0 %. La configuración completa coincidió con la guardada y la casilla continuó desmarcada.
3. Activar «Pasar lo recortado a pensiones». El recorte de 2027 adquirió la marca anual y se observaron estos importes en 2070, en millones de euros de 2026.

| Decisión | Ahorro de otros gastos | Ahorro transferido a pensiones |
| --- | ---: | ---: |
| Porcentaje manual del 15 % | 10.750,11 | 0 |
| Con traspaso anual activado después | 10.750,11 | 10.750,11 |

Al deshacer el traspaso se recuperó la configuración inicial de la prueba. Tras recargar, la casilla seguía desmarcada y el contenido de la biblioteca de prueba coincidía byte a byte con la copia guardada.

#### Informe · pensiones de 2070

En el segundo contexto se abrió `informe.html` con un recorte público del 20 % desde 2050 y la narración del rescate activada. El relato identificó el inicio del recorte en 2050. La cabecera y la tabla distinguieron las tres pensiones.

| Concepto | Importe mensual en euros de 2026 |
| --- | ---: |
| Prometida antes del recorte | 2.566,71 |
| Cobrada según el calendario | 2.053,37 |
| Pagable en la hipótesis de rescate o impago | 1.811,23 |

La pensión cobrada sustentó el 43,6 % del salario efectivo por persona. La cabecera identificó un superávit de pensiones del 0,4 % del PIB. La hipótesis de 4.2.9 daba 1.707,29 €/mes porque descontaba también subidas anteriores al alta.

No se registraron errores de página. Se cerraron los contextos, el navegador y el servidor temporal. La comprobación de Chrome se limitó a estos dos recorridos. Las pruebas de importación, Sensibilidad y Riesgo se describen en la sección anterior.

## 20/12/2026 · PL-4.2.9 · Ahorro anual, intercambio, Riesgo e Informe

Revisión local sobre `f6c355b` (4.2.8). Aplicación 4.2.9 y metodología `actuarial-4.2.9` para que una simulación anterior no se reutilice con la nueva regla presupuestaria. Se mantienen los datos de calibración, los criterios de sostenibilidad, los valores iniciales, el estado 50 y las claves de almacenamiento. Sin migración obligatoria ni publicación.

### Qué cambia

1. **Partidas del Estado.** La nueva casilla anual transfiere el ahorro efectivo del ejercicio hasta agotar el ingreso repartible que queda tras la transferencia ordinaria. Al parar o reanudar el recorte, se para o reanuda el traspaso. Cada euro entra en la caja de pensiones y sale del resto del presupuesto una vez. Cambiar solo el destino modifica la brecha de pensiones y el saldo de la otra caja, con la misma deuda, pensión pagada y saldo primario consolidado. Partidas muestra los dos importes en el año consultado. El Informe identifica el destino en el calendario de recortes. Se usa una escala común de Reparto inicial de 2027 para convertir los porcentajes de las partidas en un recorte agregado, evitando que el orden de edición altere la medida. Ver [fórmulas y procedencia de la escala](modelo/02-ingresos-gasto.md#29-parte-de-los-demás-ingresos-que-va-a-pensiones).
2. **Excel y acuerdos de deuda.** En la hoja 2 una quita nueva sin condiciones explícitas sigue los valores iniciales del Calendario. Escribir 20 solo en G6 da una quita del 20 % en 2030 a 10 años y al 2 %. Para indicar un cupón cero se escribe 1 en L6 y 0 en I6. Se respeta una quita del 90 % y se avisa si supera el 100 %. Al editar recortes en la hoja se recalcula el destino anual de los tramos modificados.
3. **Riesgo.** Se distinguen los percentiles de la primera pensión reconocida y la cobrada en 2070, también en CSV (`primera_pension_2070` y `primera_pension_cobrada_2070`). Un recorte público vigente desde 2069 reduce solo la parte pública. Se explica por qué la retrospectiva de 1985 queda fuera de esta prueba. Se validan volatilidad del 0 al 30 %, entre 20 y 1000 trayectorias enteras y semilla entera de 1 a 4294967295. Se renueva la caché del resumen y se actualizan las referencias al escenario en CSV y gráficos aunque solo cambie el desglose de Partidas.
4. **Copias y biblioteca.** Los JSON sin año o sin todos sus límites pasan por revisión con los valores locales que se conservarían. Se detectan identificadores de formato contradictorios, versiones o calibraciones incompatibles y desgloses de Partidas que contradicen la asignación. Los identificadores vacíos, repetidos o reservados de la biblioteca se distinguen en memoria sin reescribir los originales al leerlos. Se comprobó una biblioteca de ocho entradas y su segunda importación sin duplicarlas.
5. **Límites y deuda.** Consola, Informe y relato distinguen los límites con decimales y aplican las alertas sobre la cifra sin redondear. Por ejemplo, Reparto inicial en 2049 muestra 9,03 € de intereses por cada 100 € ingresados. Exactamente 9 no cruza el umbral. El veredicto sigue requiriendo la persistencia y evolución de la deuda previstas en la regla. La deuda a tipo base incluye el riesgo de referencia. El recargo adicional empieza en 2047 en esa simulación y la diferencia de deuda en 2050 se muestra como 0,03 puntos de PIB. Se ha retirado una afirmación de crecimiento inevitable de la deuda.
6. **Calendario.** Impuestos, recortes y acuerdos buscan el primer año libre desde 2027 cuando ya se ha usado 2070. Se comprueban años únicos, campos vacíos, rangos y plazos enteros. Solo se agota la lista con los 44 años ocupados.

### Compatibilidad y comprobaciones acotadas

- Los planes anteriores con porcentaje fijo siguen aplicándolo aun al acabar el recorte. Para adoptar el cálculo anual hay que desmarcar y volver a marcar la casilla de Partidas. Si falta un desglose fiable se respeta el total guardado. Un porcentaje manual sustituye la asignación y desactiva el traspaso. La regla anual viaja en las medidas fechadas (`routeSavings`) y en el plan opcional (`budgetPlan.annual`). Se probó su recuperación mediante guardados, enlace, JSON, CSV y Excel.
- Se cotejaron las tres referencias de cálculo con el identificador de metodología anterior. Coincidieron antes de actualizar la referencia y las firmas por el nuevo identificador. Se conservaron los valores económicos de la referencia 4.2.6. En `tests/methodology-175.test.mjs` se sustituyó una comparación aproximada entre bases fiscales diferentes por la identidad de la transferencia sobre la base del propio escenario, con tolerancia de un céntimo en cada año de 2027 a 2070.
- Pruebas dirigidas de Partidas y calendario, referencias e identidades del motor, Riesgo, Informe, importación de archivos y biblioteca. Se usaron escenarios sintéticos, incluidos un tope de asignación del 100 %, una parada en 2030 y una reanudación en 2045. Los libros se generaron, editaron y reimportaron con código. No se utilizó Excel de escritorio ni se hizo una campaña extensa de simulaciones aleatorias.

### Comprobación en Chrome · 20/12/2026

Chrome 159.0.8154.108 instalado, en modo sin interfaz con Playwright y un servidor Vite en la dirección local `127.0.0.1`. Se verificó el rótulo de la versión 4.2.9. Se usaron perfiles temporales en español, con datos ficticios y sin abrir el perfil personal.

**Consola.** Con Reparto, recorte del 10 % en Servicios generales sin intereses y casilla anual activada, Partidas mostró los siguientes importes en millones de euros de 2026.

| Fin del recorte | Año consultado | Ahorro de otros gastos | A pensiones |
| --- | ---: | ---: | ---: |
| Sin fecha de fin | 2070 | 10.750,11 | 10.750,11 |
| Desde 2030 | 2029 | 6.059,77 | 6.059,77 |
| Desde 2030 | 2070 | 0 | 0 |

- El recargo del IVA pasó del 0 al 5 % y volvió al 0 % con la casilla en ambas posiciones. En cada caso se recuperó la configuración inicial completa. Cambiar solo el destino conservó el porcentaje permanente y el porcentaje del recorte.
- Con medidas en 2027 y 2070, «Añadir un año» insertó 2028. Se probó deshacer y rehacer la asignación, recargar con la casilla marcada, recuperar «Control de prueba 429» con la casilla desmarcada y deshacer «Reglas de hoy». La biblioteca guardada coincidió byte a byte al recuperar la copia.

**Informe.** En tres contextos independientes se guardó una copia de Reparto desde la Consola. Se abrió `informe.html` para comprobar la última columna de la tabla de recortes, «Destino del ahorro». Los tres casos aplican un recorte del 8,4595 % sobre el gasto recortable desde 2027 y lo retiran desde 2030.

| Regla probada | Destino del ahorro en 2027 | Destino del ahorro en 2030 |
| --- | --- | --- |
| Asignación anual | A pensiones cada año | — |
| Porcentaje fijo heredado | Porcentaje fijo anterior | Porcentaje fijo anterior |
| Casilla desmarcada | Sin traspaso | — |

En los tres casos se compararon la configuración, el plan presupuestario, el año, los límites y la biblioteca antes y después de abrir el Informe. Coincidieron todos. Para esta comparación se partió de bibliotecas con una copia, ya que el primer acceso a un perfil vacío crea la lista vacía. No hubo errores de página. Se cerraron los navegadores y servidores temporales.

## 20/12/2026 · PL-4.2.8 · Destino del ahorro, copias, cuentas anuales y sensibilidad

Revisión local sobre `ddba4d4` (4.2.7). Se actualizan la aplicación y sus sellos a 4.2.8. Se conservan `actuarial-4.2.6`, las referencias de cálculo, la calibración, los criterios de sostenibilidad, los valores iniciales, las claves locales y el estado 50. No hay que volver a guardar las copias anteriores. No se toca el perfil del usuario.

### Seis correcciones y cómo comprobarlas

1. **Partidas del Estado.** En 4.2.7, con un recorte ponderado del 5 % y la casilla desmarcada, mover el recargo del IVA del 0 al 5 % y de vuelta al 0 % elevaba la parte para pensiones del 11,4592 % al 15,8581 %. Se aplicaba automáticamente un coeficiente de 0,52 al recorte agregado. Ahora el ahorro se asigna solo al marcar la casilla. Los recargos se calculan por diferencia respecto de la asignación de partida. Cambiar solo el destino respeta el calendario y reutiliza la misma proporción de 2027, incluso si el propio recorte altera la base fiscal. Fijar a mano el porcentaje sustituye el total y desmarca la casilla. El traspaso entre cajas no aporta ingresos consolidados. Ver [regla y límites del cálculo](modelo/02-ingresos-gasto.md#29-parte-de-los-demás-ingresos-que-va-a-pensiones).
2. **Escenario activo.** Antes de migrar una copia de estado 48, 49 o 50 se comprueban su configuración completa, el año y los límites. Si falta un dato obligatorio o es inválido, se avisa y se protege el original de escrituras posteriores. Se probaron seis daños sobre el estado 50 y uno sobre el 48, incluida la clave anterior compartida. Consultar 2056 dejó intacto el contenido original. Las copias válidas 48 y 49 se abrieron con sus propios ajustes, año y límites.
3. **Excel.** Se rechazan las claves de parámetros repetidas, incluida la copia interna. Una edad de 69 en C14 y otra de 65 en C80 ya no dejan que la última gane en silencio. Si faltan límites en la copia interna, la revisión identifica los que se conservan del escenario abierto. Se probó un mínimo local de 39,97 % frente al 40 % inicial. Un límite inválido invalida la copia.
4. **Cierre del fondo.** El CSV, el diccionario y las hojas anuales de Excel permiten reconstruir el saldo. Al inicial se suman aportaciones y rendimientos, y se restan prestaciones capitalizadas, herencias y pérdida total por reestructuración. La quita y el cambio de condiciones desglosan esa pérdida y no vuelven a restarse. La diferencia de cierre se conserva en euros de 2026. En el Progresivo de prueba con quita del 20 % en 2045, plazo de 20 años, interés y descuento del 3 % y exposición del 15 %, omitir la pérdida daba 503.114,94 M€. Descontar los 15.453,08 M€ una vez deja 487.661,86 M€.
5. **Cotizaciones y salarios.** La parte desviada al fondo ya estaba dentro de las cotizaciones ordinarias. Se identifica aparte la aportación adicional y se incluye una sola vez en los totales, sin añadirla al coste de transición. Se distingue salario bruto y neto por equivalente a jornada completa del efectivo por persona. El neto efectivo es la masa salarial neta dividida por las personas ocupadas. En el Progresivo de prueba, con cinco puntos más de cotización, tres adicionales para el fondo, respuesta completa y autofinanciación del 60 %, en 2050 se obtienen 293.718,55 + 29.722,87 = 323.441,42 M€. El neto anual es 29.996,05 € por equivalente y 28.942,16 € por persona. Los huecos sin dato se distinguen del cero observado.
6. **Sensibilidad.** Una variante que parte de un valor importado fuera del intervalo avanza hacia él como máximo el paso indicado. Con rentabilidad real del −5 % se prueba −4 %. Desde 5,8 % hasta el tope de 6 % se declara el paso real de 0,2 puntos. Una prima de 80 puntos básicos llega a 100 y el paso se identifica como 20. Si la prima de partida es cero y la variación relativa no genera otra trayectoria, se indica «Sin evaluar». Tabla, CSV y SVG separan este caso de una variación medida sin efecto. No se dibuja un gráfico vacío.

### Conservación y pruebas locales

- El dato opcional `budgetPlan` viaja fuera de la configuración actuarial. Guarda el destino, la referencia fiscal, la proporción de 2027 y el desglose conocido. Se valida al leerlo. Se conserva al deshacer, rehacer, guardar, abrir, exportar e importar. Se comprobó con biblioteca, JSON, XLSX, CSV con enlace y enlace directo. Una copia anterior conserva su porcentaje. El desglose local antiguo solo se aprovecha si concuerdan recorte y asignación. Si falta información, la consola identifica la estimación y no vuelve a sumar el ahorro al mover impuestos.
- Se cotejaron las 17 columnas de AZ a BP en las hojas anuales con las series CSV de 2045 y 2050. Las 51 anteriores siguen en su posición. Se probaron los archivos en memoria, sin abrir Excel de escritorio. Los casos se reproducen en `budget-plan.test.mjs`, `migration-copy-30f.test.mjs`, `excel-inputs.test.mjs`, `fund-and-wage-series.test.mjs` y `sensitivity.test.mjs`, en `tests/`.
- Se verificaron las identidades contables con medidas y los resultados de referencia de Reparto, Nocionales, Mixto progresivo y Mixto con ahorro propio para 2026–2070. Se conserva la comparación íntegra con la referencia del motor. El cambio puede afectar a nuevas decisiones presupuestarias o a las variantes ensayadas. No se reajustó el motor para favorecer ningún sistema.

### Comprobación en Chrome · 20/12/2026

**Entorno y caso de prueba.** Chrome 159.0.8154.108, perfil temporal y servidor local efímero. Se abrió `consola.html` de la 4.2.8 con los ajustes iniciales y el reloj en 2070. En «Partidas del Estado» se desmarcó «Pasar lo recortado a pensiones», se recortó un 10 % en «Servicios generales de las administraciones (sin intereses)» y se guardó esa configuración con el nombre «Control de prueba 428». El 10 % se aplica a una sola partida. El ejemplo del 5 % ponderado del apartado 1 corresponde a otra prueba.

**Reversibilidad del recargo.** En cada posición se subió el recargo del IVA del 0 % al 5 % y se devolvió al 0 %. La proporción de los demás ingresos asignada a pensiones aumentó al aplicar el recargo y recuperó su valor de partida al retirarlo.

| Pasar el ahorro a pensiones | Antes de subir el recargo | Después de retirarlo | Comparación de todos los ajustes |
|---|---:|---:|---|
| Desmarcada | 11,4591717 % | 11,4591717 % | Idénticos |
| Marcada | 12,4523 % | 12,4523 % | Idénticos |

La diferencia entre ambas decisiones fue de 0,9931 puntos porcentuales. Al alternar la casilla se conservaron el calendario de recortes y la proporción de 2027 usada para asignar el ahorro. Se compararon los valores internos completos, antes de redondearlos para la tabla.

**Persistencia y recuperación.**

1. Deshacer y Rehacer recuperaron la posición de la casilla y el desglose presupuestario correspondiente. Al desmarcar y volver a marcar se recuperaron ambas configuraciones completas.
2. Al recargar la página, la casilla seguía marcada. Al abrir «Control de prueba 428», volvió a quedar desmarcada, con la configuración guardada. El contenido almacenado de la biblioteca de prueba coincidió byte por byte con el que tenía justo después de guardar.
3. «Reglas de hoy» retiró la asignación personalizada. Deshacer restauró la configuración y el desglose del escenario recuperado.

La prueba terminó sin errores de página. Se cerraron el navegador de prueba y el servidor temporal. Solo se utilizaron datos ficticios. El perfil personal, sus ajustes y sus escenarios quedaron fuera de la prueba.

## 20/12/2026 · PL-4.2.7 · Personas, importaciones y exportaciones

Revisión local sobre `f637752` (4.2.6). La aplicación y los archivos exportados llevan la versión 4.2.7. Se conserva `actuarial-4.2.6` porque los dos cambios de medición se hacen después de simular. Se mantienen los datos, los supuestos iniciales, el veredicto, las claves locales, el estado 50 y las referencias del motor. No hace falta volver a guardar los escenarios.

### Seis correcciones

1. **Empleo y ayudas.** El CSV, el diccionario y las hojas anuales de Excel separan a quienes quedan sin recolocar por IA o robots de quienes se quedan sin trabajo durante la demora de jubilación. También desglosan las ayudas por causa. En archivos anteriores, `desplazados_sin_recolocar` podía incluir ambos colectivos. La suma de las dos partes reproduce la partida original.
2. **Personas y pensiones.** El cálculo de pensionistas de otras clases deja de depender de la pensión media, que incluye el fondo. Usa el índice demográfico del Ageing Report 2024 descrito en [el modelo](modelo/01-estructura-poblacion-economia.md#dos-cocientes-por-persona-en-el-cuadro-actuarial). La consola identifica la estimación y muestra junto a ella el recuento directo de ocupados por jubilado, también en «Todos los sistemas». En Reparto de partida, la estimación por pensionista de 2050 pasa de 1,59 a 1,63. La de 2026 sigue en 2,32.
3. **Entradas de Excel, CSV y TSV.** Si hay una fórmula en una entrada de parámetros o medidas anuales, se detiene la importación y se indica la hoja y la celda para pegar los valores. El resultado guardado por Excel puede faltar o estar desactualizado. Se respetan las fórmulas en las hojas de resultados. La lectura de tablas distingue columnas de clave y valor de las que sitúan el valor activo en C. Admite comillas, saltos de línea y tabuladores. Se avisa ante separadores mezclados, filas ambiguas o claves repetidas.
4. **Integridad de Guardados.** La biblioteca local y los archivos validan la copia antes de migrar. Los estados 48 a 50 requieren el año, los límites y los ajustes de su versión. Las entradas dañadas se conservan aparte de las legibles al guardar, con aviso. Una versión ilegible no se toma por una antigua sin sello. Al unir bibliotecas se reservan los nombres explícitos, incluidos «A» y «A (2)» con iguales datos. Repetir la importación conserva las dos entradas sin multiplicarlas.
5. **Cambio de pestaña durante una exportación.** Los archivos de la consola toman el escenario o la biblioteca al pulsar el botón. Sensibilidad fija entonces el SVG o CSV, limpia el gráfico, la tabla y los avisos al recalcular y descarta mensajes tardíos. El cálculo anterior no puede aparecer bajo un nombre nuevo.
6. **Qué se va a importar.** En lugar de «ingreso» figura «Pensión mínima de jubilación», expresada sobre el salario efectivo por persona. Los otros dos límites se expresan sobre el PIB. El diálogo y los controles conservan los decimales. La agenda desglosa años, canales, hitos añadidos y eliminados, interpolación y parámetros continuos, con el borrador inactivo identificado. Un parche conserva el valor local de la antigua escala de Demarquía. Las copias completas mantienen ese dato de compatibilidad sin mostrarlo como palanca. «Cerrar» no escribe ni crea un paso en Deshacer.

### Comprobaciones locales con datos de prueba

- En Reparto con edad de referencia 69, permanencia del 70 % y sin automatización, en 2050 hay 718.127 personas sin empleo por demora y 12.084,43 M€ de ayuda. Las dos salidas por automatización valen cero. También se reconcilian personas e importes cuando coinciden las dos causas.
- En el Progresivo de referencia se sumaron cinco puntos a la cotización, con respuesta completa y autofinanciación del 60 %. Solo se varió la rentabilidad real. En 2070, al 0 % y al 6 %, el fondo equivale al 92,68 % y al 221,10 % del PIB y la pensión media anual es de 23.626,16 € y 32.877,18 €. En ambos casos se estiman 25.105.704 cotizantes y 17.008.965 pensionistas. El cociente anterior era 1,323 y 1,434. Ahora es 1,476 en los dos. El recuento directo da 1,677 ocupados por jubilado. Es un contraste de sensibilidad con ajustes ficticios.
- Las pruebas de referencia reproducen 2026–2070 en Reparto, Nocionales, Progresivo y Mixto con ahorro propio. Pasan las identidades contables de los sistemas y los casos con medidas, además de la comparación íntegra de las salidas del motor con la referencia 4.2.6. Se mantienen los resultados de pensiones, fondos y deuda. El control de 2050 de `pl40c.test.mjs` calcula ahora la estimación a partir de las series de población.
- Se probaron en memoria las fórmulas con y sin resultado almacenado, los valores literales, el CSV entrecomillado y el TSV (69 años y 25 %), y la espera del selector de archivos con cambios de escenario. Se comprobaron entradas dañadas y copias creadas con los escritores 4.0 y 4.2.1. La migración conservó los 109 y 110 ajustes de origen, respectivamente, además del año, los límites, el nombre y el identificador. No se abrió Excel de escritorio.

### Comprobación en Chrome de la 4.2.7 · 20/12/2026

Playwright abrió `consola.html` en Google Chrome 159.0.8154.108 sin interfaz, con un servidor Vite local temporal. La barra mostró «Beta · versión 4.2.7». Se usaron dos contextos aislados con datos ficticios. Se compararon el escenario activo y la biblioteca del navegador antes y después de cada operación. Chrome no registró errores de página.

#### Importar una biblioteca con un nombre repetido

En el primer contexto se guardaron dos escenarios de cuentas nocionales con edad de referencia de 69 años, uno en 2043 y otro en 2056. Los controles conservaron los tres límites con decimales. «Biblioteca JSON» descargó los dos escenarios sin modificar el origen. En el segundo contexto se abrió Reparto en 2039, con edad de referencia de 66 años y un guardado llamado «Prueba propia».

Al tomar la captura, el encabezado «Año» y las cuatro cifras de cada ejercicio se repartían en dos líneas. Se ajustó el formato de esa columna y se repitió la revisión. Con una ventana de 1540 × 940 píxeles, Chrome mostró «Año», «2056» y «2043» en una línea cada uno. Al cancelar, el estado del destino permaneció intacto.

![Revisión de dos guardados en Chrome. La deuda y la brecha se expresan sobre el PIB, la pensión mínima sobre el salario efectivo por persona y el nombre repetido recibe el sufijo (2).](4.2.7-biblioteca-chrome.png)

| Acción en el destino | Resultado observado |
|---|---|
| Revisar la copia | 150,4 % y 4,5 % del PIB. «Pensión mínima de jubilación 39,97 % del salario efectivo por persona». |
| Cancelar con Esc | El escenario y la biblioteca coincidieron con los de antes de abrir el archivo. |
| Añadir a Guardados | Se pasó de uno a tres guardados. Se conservó «Prueba propia» y se añadió «Prueba propia (2)». Los ajustes, el año y los límites de las dos altas coincidieron con los de la copia. Reparto siguió abierto en 2039. |
| Volver a importar el mismo archivo | Dos ya guardados y cero nuevos. No apareció el botón para añadir. La biblioteca y el escenario activo se conservaron. |

#### Ajustes sueltos y comparación

- El diálogo de agenda identificó IA, el año 2032 y el 50 %. Omitió la antigua escala de Demarquía y el aviso genérico «cambios internos».
- El TSV mostró 69 años y un 25 % de cotización. Se cancelaron ambas propuestas y se comprobó que seguían intactos Reparto y los tres guardados.
- «Todos los sistemas» presentó 16 columnas en la cabecera y la fila activa. Mostró por separado «Cotizantes por pensionista 2039 (est.)» y «Ocupados por jubilado 2039».

La prueba usó la descarga directa del navegador. La espera del selector «Guardar como» se reprodujo en `tests/export-snapshot.test.mjs` con los manejadores reales de exportación y un selector simulado. No se usó el perfil personal ni se publicó la aplicación.

## 20/12/2026 · PL-4.2.6 · Cupones, biblioteca y comparaciones reproducibles

Versión local sobre `e778dc2`. La metodología pasa a `actuarial-4.2.6` por la liquidación semestral de la cartera cautiva y la exclusión del dividendo ciudadano de Demarquía. La versión de estado sigue siendo 50. Se mantienen la calibración, los valores de partida, los límites y las claves de guardado. Se separan las cachés de resultados por versión. Esta actualización no requiere importar ni volver a guardar escenarios.

### Seis correcciones

1. **Cupones del fondo cautivo.** La 4.2.5 limitaba el nominal al abrir el año, pero podía seguir pagando el segundo cupón de bonos ya recomprados. El fondo recibe ahora el cupón de cada libro de deuda. El primero recoge la quita. El segundo incorpora los vencimientos, las recompras y las emisiones. El descuento por represión financiera se aplica a la tenencia media de los dos semestres y se reparte entre deuda anterior y nueva. El efectivo de los partícipes sigue al 0 % nominal. La [fórmula del modelo](modelo/03-pensiones-sistemas.md) distingue cotización de la renta, cupones, rendimiento y saldo. Se aplica a `sovereign-captive`. El fondo común ordinario conserva sus reglas.
2. **Copia de Guardados.** «JSON» sigue exportando el escenario abierto. «Biblioteca JSON» exporta juntos los guardados legibles de Pensiones Lab. Un escenario abierto con cambios sin guardar requiere guardarse primero si se quiere incluir. «Importar» ofrece una revisión con nombre, sistema, año, límites y acción. Solo se añaden entradas compatibles, sin sustituir el escenario activo ni los guardados previos. Una coincidencia de nombre con distintos datos recibe un sufijo. Una segunda importación del mismo archivo reconoce el cambio de nombre. Se comprueban la versión y la calibración, también para copias individuales agrupadas. Los parches se abren sueltos. Si cambia la biblioteca durante la revisión, se pide abrir de nuevo el archivo. Las entradas locales incompatibles se conservan y se avisa de su exclusión de la copia.
3. **Comparativa de Excel.** La hoja de sistemas separa el tipo de transición, la disponibilidad en consola y el veredicto del recorrido completo. La primera ruptura muestra su año y su causa cuando corresponde. Los hitos financieros se distinguen de la insuficiencia de la pensión. La etiqueta de transición inmediata ya no presupone una ruptura. Se utiliza el mismo cálculo que en la aplicación.
4. **Ediciones de 1985 en Excel.** La primera hoja aplica primero la plantilla elegida en `preset_modelo` y luego las celdas que se han modificado respecto al archivo original. `reforma_1985` abre el contrafactual. Ajustar corte y duración a 41/41 conserva la apertura elegida. Una plantilla desconocida o un cambio incompatible genera un aviso y se conservan las ediciones compatibles.
5. **Gráficos y SVG.** Cada cálculo comparte una instantánea de los ajustes y los guardados. Las respuestas de una tanda anterior se descartan, incluso si se vuelve rápidamente al primer escenario. Cada gráfico se puede exportar en cuanto están listas todas sus curvas. Si un guardado seleccionado se borra o falla, se conserva la selección con aviso hasta que el lector la cambie o vuelva a estar disponible. El SVG y el enlace quedan fijados al pulsar el botón, aunque se cambie de escenario mientras se elige el archivo. El enlace corresponde al escenario abierto. La biblioteca personal no viaja en el enlace.
6. **Pensión y salario efectivo.** Por indicación de Pep, el dividendo ciudadano pertenece exclusivamente a Demarquía, que se desarrolla en otra aplicación. En la 4.2.5 dos modalidades de automatización aún lo sumaban a la renta de los jubilados para la suficiencia, sin registrar un desembolso público correspondiente. La 4.2.6 elimina esa transferencia y su palanca. La pensión media abonada tras los recortes del calendario, dividida por el salario anual efectivo por persona, es la única tasa para suficiencia, límites, comparaciones, informe y Sensibilidad. La pensión prometida precede al recorte. La pagable ilustra la hipótesis de rescate y quita. Ninguna de las dos reemplaza a la cobrada en esta tasa.

### Alcance de la separación de Demarquía

- Se conservan las modalidades de IA, sus ingresos públicos, el empleo, el apoyo por desplazamiento laboral y la rentabilidad de los activos. Los dividendos financieros de una cartera siguen siendo rendimientos de inversión. El [modelo de automatización](modelo/01-estructura-poblacion-economia.md) y el [criterio de suficiencia](modelo/04-deuda-veredicto.md) documentan la distinción.
- Los nombres técnicos antiguos `capital-boom-dividend` y `paradigmDividendScale` siguen siendo legibles para conservar la configuración. La escala queda inactiva, aunque un guardado conserve un valor distinto de cero. Las salidas heredadas de transferencia valen cero. El tercer régimen se llama «Mayor rentabilidad del capital con IA». La hoja editable emplea `capital-boom` y admite ambas grafías al importar. La copia íntegra mantiene los datos originales.
- Las series `salario_efectivo_anual` y `pension_prometida_mensual` completan `pension_media_mensual` y `pension_sobre_salario`. Las cuatro aparecen en Excel con los valores del diccionario. El salario a jornada completa sigue en `salario_medio`. En el CSV de Sensibilidad, `pension_salario_2050_pct` y `delta_pension` miden solo la pensión. En archivos 4.2.5 esas columnas podían incluir la transferencia. Un guardado de entonces puede dar hoy un aviso de suficiencia más temprano con las mismas pensiones abonadas, fondos y deuda.

### Evidencia local y alcance

- **Recompra completa en 2043.** Progresivo con cartera cautiva, jubilación a los 69 y recorte del 30 % de otros gastos desde 2027. Tras una quita del 20 % se recompran 28.257,64 M€ nominales sin nueva emisión. Al pasar del 0 % al 7 %, la diferencia de intereses del Tesoro y del cupón recibido es de 989,02 M€ en el primer semestre y cero en el segundo. La 4.2.5 atribuía al fondo 1.978,04 M€ adicionales de rendimiento. La diferencia de rendimiento real anual en la 4.2.6 es de 986,00 M€ tras inflación y gastos. La conciliación se hace en cupones nominales y también cubre tenencia parcial, quita y renovación.
- **Controles de neutralidad.** En el libro sintético, el mixto de golpe con jubilación a los 69 y recorte de otros gastos del 10 % desde 2027 aguanta. El caso nocional con automatización y suelo del 55 % registra insuficiencia. Son ejemplos de prueba con supuestos distintos. Se verificaron los archivos XLSX en memoria, incluido el caso de 1985 con corte 44, duración 38 y destino del 33 % al fondo, jubilación a los 69 y consulta en 2043. No se abrió Excel de escritorio.
- **Series.** En una fila de prueba con recorte del 20 % y salario efectivo anual de 30.000 € frente a 40.000 € a jornada completa, el gráfico da 1.250 € prometidos, 1.000 € cobrados y una tasa del 40 %. Una transferencia antigua de 200 €/mes en la fila se ignora. También se contrastaron el CSV y Sensibilidad con el motor bajo reducción de horas. Las pruebas de Gráficos usan el generador real de SVG y respuestas controladas para reproducir cálculos tardíos, cambios de pestaña y selección incompleta.
- **Automatización.** Se compararon las escalas antiguas 0 y 1,5 en los tres regímenes, dos reglas de producción y 45 años. Coinciden los 270 contrastes de efectos de automatización. Se verificó el cierre del saldo público en los tres preajustes de IA sin sumar transferencias.
- **Referencia.** Se conserva la referencia 4.2.5 y se genera `tests/fixtures/engine-reference-4.2.6.json` con las nuevas huellas. Coinciden con la 4.2.5 las 1.260 cifras de partida a diez cifras significativas, siete indicadores por 45 años en reparto, nocionales, progresivo y mixto gradual. Se verificaron las huellas de reparto, progresivo y medidas con la nueva metodología.
- **Contraste y entregables.** Se regeneró `data/external-contrast.json` con los datos locales y se comprobó su coincidencia con el motor. Frente a la 4.2.5 cambian versión, metodología y fecha de generación. Las cifras de referencia permanecen iguales. La prueba de Sensibilidad en memoria cotejó tabla, gráfico y CSV de 14 columnas. Sin publicación ni cambios de acceso.

### Comprobaciones en Chrome · 20/12/2026

Playwright abrió [la consola local](http://127.0.0.1:5180/consola.html) en Google Chrome 159.0.8154.108 sin interfaz. La barra confirmó «Beta · versión 4.2.6». Se usaron datos ficticios en contextos temporales aislados del perfil habitual. Chrome no registró errores de página en estos recorridos.

#### Recuperación de Guardados

En origen se guardaron dos escenarios de cuentas nocionales con jubilación a los 69 años y límite personal de pensión del 51 %. En la vista previa ese límite figura como «ingreso 51 %» y mide únicamente la pensión cobrada sobre el salario efectivo. «Prueba propia» consultaba 2043 y «Prueba segunda», 2056. En destino estaba abierto reparto en 2039, con jubilación a los 66 años y un guardado llamado también «Prueba propia».

| Operación en Chrome | Resultado comprobado |
|---|---|
| Descargar «Biblioteca JSON» | El archivo contiene las dos entradas. El escenario y la lista de origen se mantienen intactos. Se usó la descarga del navegador con el selector nativo de destino desactivado para la prueba. |
| Abrir «Importar» y pulsar Esc | La vista previa propone «Prueba propia (2)». Tras cancelar, el escenario activo y la lista coinciden con los anteriores a la importación. |
| Volver a importar y pulsar «Añadir a Guardados» | Se añaden los dos escenarios sin sustituir el homónimo. Se cotejan configuración, límites y año de ambos con el archivo. El guardado original y el escenario de reparto en 2039 permanecen íntegros. |
| Repetir el mismo archivo | La vista previa indica cero nuevos y dos ya guardados. Solo permite cerrar. El total se mantiene en tres. |

![Vista previa de Chrome con dos escenarios nuevos y el nombre «Prueba propia (2)» para evitar la sustitución](4.2.6-biblioteca-chrome.png)

#### Escenario de automatización heredado

En otro contexto se abrió una copia sintética nocional en 2050 con un 20 % de automatización por IA. La cotización subía cinco puntos respecto a la base, la respuesta completa de horas estaba activada y la autofinanciación se fijó en el 60 %. El mínimo del veredicto y la alarma personal se situaron en el 55 %.

La consola mostró **1.962 €/mes de pensión y una tasa de sustitución del 57,6 %**. Se comprobaron la ausencia del control de dividendo ciudadano y la conservación del régimen, del año, de los límites y del dato heredado `paradigmDividendScale = 1,5`. La prueba del motor descrita arriba comprueba por separado que esa escala carece de efecto económico.

## 20/12/2026 · PL-4.2.5 · Guardados, cartera cautiva, suficiencia y comparación

Versión local sobre `b28825f`. La metodología pasa a `actuarial-4.2.5` por la corrección del rendimiento de la cartera cautiva y la medida de suficiencia. Se conservan el estado 50, las claves de almacenamiento, la calibración, los ajustes de partida y los umbrales. El cambio de versión separa las cachés de resultados anteriores. No se migran los escenarios por este cambio.

### Qué cambia

1. **Biblioteca.** Si falla el acceso a la lista, se cancela la edición. «Reintentar» vuelve a leerla y deja al lector decidir si repite la operación. Las operaciones que cambian la biblioteca exigen una lectura correcta. Un nombre automático ocupado recibe un sufijo libre. Escribir explícitamente el mismo nombre sigue permitiendo sustituirlo.
2. **Cartera cautiva.** Solo el tramo respaldado por deuda viva cobra el cupón y soporta la rebaja de tipo y los choques del mercado. El exceso se modela como efectivo al 0 % nominal antes de inflación y comisiones. Es una hipótesis para el saldo que no puede adquirir bonos. El efectivo pertenece a los partícipes. Se separan bonos y efectivo de apertura y del segundo semestre en las filas del motor. El Tesoro calcula el ahorro de intereses sobre los bonos de apertura después de la quita. El [modelo de pensiones](modelo/03-pensiones-sistemas.md) detalla los importes y el ajuste semestral. Esta regla corresponde a `sovereign-captive` y deja intacto el fondo común ordinario.
3. **Ingreso de jubilación.** El cociente se calcula con la pensión abonada y doce mensualidades de dividendo efectivo sobre el mismo salario anual por persona. Cuando se reducen las horas trabajadas, el salario efectivo sustituye al equivalente a jornada completa también para el dividendo. Se mantiene la tasa de la pensión por separado. La [regla de suficiencia](modelo/04-deuda-veredicto.md) alimenta el veredicto y la alarma personal con sus respectivos umbrales.
4. **Sensibilidad.** Productividad y salario se desplazan hasta medio punto anual desde sus propios valores, conservando el diferencial. Se acorta el paso al primer límite. Desde un valor importado exterior se permiten movimientos hacia el intervalo. Si no hay paso común, se avisa. Tabla, gráfico y CSV indican el desplazamiento efectivo.
5. **Riesgo.** Un cambio de entradas que altera el cálculo retira las cifras y bloquea CSV y SVG hasta obtener un resultado vigente. Una respuesta anterior de caché o de los trabajadores queda descartada aunque llegue después. Las tareas ya enviadas pueden terminar en segundo plano. Consultar otro año conserva el resultado.
6. **Compartir las reglas de hoy.** Los archivos y el botón «Enlace» llevan un código explícito de escenario incluso cuando no hay diferencias con la base. El código incluye versión de estado, calibración y cláusula de cierre. La dirección genérica de la consola sigue abriendo los ajustes del navegador. Se conservan el año y los límites del destinatario y se puede deshacer la apertura.

### Comprobaciones dirigidas

- **Guardados.** Con dos copias ficticias, un error de lectura al guardar la tercera conserva los bytes anteriores. Se comprobaron también fallos en la biblioteca compartida y en la marca de migración, la recuperación, los nombres automáticos repetidos y la sustitución explícita.
- **Deuda y fondo.** En el progresivo con cartera cautiva, edad 69 y recorte del 30 % de otros gastos desde 2027, la deuda al abrir 2070 es cero. Añadir ese año una quita del 20 % y un cupón del 7 % sobre principal cero cambia en exactamente cero el rendimiento, el fondo, la pensión media, los intereses, la caja y la deuda. En la 4.2.4 la diferencia de fondo era de 111.920 M€ en ese ejemplo. Se verificaron también cobertura parcial, total, quita total y las identidades anuales de los recorridos con canje sin deuda y con cobertura parcial.
- **Salario efectivo.** Con Nocionales, IA del 20 %, dividendo ciudadano, cotización elevada cinco puntos y respuesta completa de las horas al 60 % de autofinanciación, el ingreso de 2060 equivale al 55,14 % del salario efectivo. El cálculo anterior daba 54,96 %. Con ambos umbrales fijados en el 55 % para la prueba, la primera insuficiencia pasa de 2060 a 2061. La prueba deriva el año de los importes de cada fila.
- **Experimentos.** Al partir de productividad 0 y salarios −1 punto, la variante inferior da −0,5 y −1,5, respectivamente. Se verificaron los límites y los valores importados. Los manejadores de Riesgo se probaron en Node con respuestas diferidas de caché y de trabajadores simulados. No se necesitó una campaña de Monte Carlo.
- **Referencia.** Se conserva la referencia histórica 4.2.3 y se genera `tests/fixtures/engine-reference-4.2.5.json` con las huellas correspondientes. Los siete indicadores de los cuatro sistemas de partida durante los 45 años coinciden con la referencia anterior a diez cifras significativas. Los casos con cartera cautiva y dividendo con jornada reducida se comprueban por separado.
- **Contraste de Metodología.** El archivo `data/external-contrast.json` todavía correspondía a la 4.1.0. Se regeneró mediante `scripts/contrast-external.mjs` con las fuentes ya incluidas en el proyecto. La prueba `external-contrast.test.mjs` verificó la metodología y el gasto del escenario de referencia frente al motor. No se actualizaron las fuentes ni se calibró el modelo para ajustarlo a ellas.
- **Intercambio.** En Node se comprobó el enlace con versión y calibración de las reglas de hoy, el uso de una dirección sin código para la navegación normal y la importación de CSV de la base y de un escenario modificado. También se verificaron las claves de caché y los textos de ayuda.

### Comprobación de la 4.2.5 en Chrome · 20/12/2026

Playwright abrió [la consola local](http://127.0.0.1:5180/consola.html) en Chrome 159.0.8154.108 sin interfaz, con un perfil temporal y datos ficticios. La barra confirmó la versión 4.2.5. Se partió de Cuentas nocionales, edad de referencia de 69 años, año consultado 2043 e ingreso mínimo personal del 51 %. El perfil habitual quedó fuera de las pruebas.

**Recuperación de la biblioteca.** Tras guardar «Inicial» y «Cambio», se provocó un fallo en una sola lectura de la lista al intentar guardar «Tercero». Chrome mostró el aviso y mantuvo el nombre escrito. Se comparó el texto almacenado antes del fallo, inmediatamente después y tras pulsar «Reintentar». Las tres lecturas de control coincidieron byte por byte. Al pulsar «Guardar» de nuevo, la lista contenía «Tercero», «Cambio» e «Inicial».

![Aviso de lectura con «Tercero» todavía escrito y el botón «Reintentar» disponible](4.2.5-reintento-chrome.png)

**Apertura de «Reglas de hoy».** La primera prueba reveló que al cambiar solo el fragmento de la dirección en una consola abierta se conservaba el escenario anterior. Se añadió el manejo de `hashchange` y se repitió la prueba con el enlace generado por `exportStamp(DEFAULT_CONFIG)`. Se comprobaron los valores guardados tras abrirlo y tras pulsar «Deshacer».

| Recorrido | Al abrir el enlace | Al deshacer |
|---|---|---|
| Misma pestaña, sin recargar | Reparto, 65 años | Nocionales, 69 años |
| Carga nueva de la página | Reparto, 65 años | Nocionales, 69 años |

En ambos recorridos se conservaron el año 2043, el límite del 51 % y la biblioteca de tres escenarios. Las capturas muestran la barra de la consola. La edad, el límite y la integridad de la lista se verificaron en el almacenamiento del perfil temporal.

![Reparto en 2043 tras abrir el enlace, con «Deshacer» disponible y «Tercero» en Guardados](4.2.5-enlace-chrome.png)

## 20/12/2026 · PL-4.2.4 · Ingreso de jubilación, comparación, Riesgo y guardado

Versión local sobre `cad2dfd` (4.2.3). El motor sigue usando `actuarial-4.2.3` y su referencia anual. Se mantienen los supuestos, las reglas de ruptura, la calibración, los sistemas seleccionables, los límites del lector y el estado 50. No hay migración, cambio de claves ni reescritura de la biblioteca por actualizar la aplicación.

### Decisiones

1. **Pensión e ingreso de jubilación.** La tasa de sustitución sigue midiendo la pensión media de las cuentas sobre el salario medio. El ingreso suma a esa pensión el dividendo ciudadano efectivo, si existe. El cero efectivo se respeta aunque haya un valor nominal positivo. La consola, «Todos los sistemas» y el informe usan `pensionToWage` para evaluar el ingreso y `retirementIncome` para separar los importes. La alarma personal «Ingreso mínimo de jubilación» conserva la clave `minReplacementRate`. El umbral del veredicto sigue siendo independiente. La igualdad con el mínimo queda dentro. Cuando hay dividendo, el color por este límite se aplica al porcentaje de ingreso total y la tasa de la pensión sigue visible. Una pensión hipotética del relato de crisis queda fuera de la suma.
2. **Comparación.** «Solo para comparar» describe la disponibilidad de «Capitalización de golpe» y «Mixto de golpe» en el selector. La columna «Veredicto» usa el cálculo del sistema con los ajustes del lector. La ayuda y la metodología explican la financiación sin anticipar el desenlace. Al volver a una comparación ya calculada, una petición anterior pendiente pierde vigencia.
3. **Riesgo de mercado.** El CSV y el SVG identifican la configuración calculada, también al recuperar un resumen de la caché. Los parámetros de la prueba, incluida la semilla, se indican por separado. El enlace reconstruye el escenario económico. Cada trayectoria que se rompe cuenta una vez según la primera causa del veredicto. Pantalla y archivos distinguen el porcentaje del total y el porcentaje entre las rupturas. Si no se rompe ninguna, la proporción entre rupturas queda sin definir.
4. **Varias pestañas y cambios temporales.** La consola adopta los cambios de configuración o límites de otra pestaña, descarta el historial de deshacer y rehacer que pertenecía al estado anterior y retira el mensaje obsoleto. Se comprueba también antes de deshacer por si el evento del navegador aún está en cola. El año de consulta de cada pestaña abierta se conserva. Cambiar solo el año o la biblioteca mantiene el historial. Una pestaña nueva abre el último año persistido. Si no se puede leer o escribir el estado, un aviso independiente de los mensajes de cálculo permite descargar en JSON el escenario de esa pestaña con sus límites y su año. Ante un cambio externo con trabajo local sin guardar, se mantienen ambas copias separadas. Conviene descargar la temporal antes de recargar.

### Comprobación de la 4.2.4 en Chrome · 20/12/2026

Se abrió la versión local en `127.0.0.1:5180` con Chrome 159.0.8154.108 automatizado en modo sin interfaz, con perfiles temporales y escenarios sintéticos. Se comprobaron la consola, el informe y Riesgo. Las pruebas quedaron aisladas de los ajustes y escenarios del perfil habitual. La tabla distingue las comprobaciones del navegador de los cálculos complementarios en Node.

| Caso | Resultado |
|---|---|
| Nocionales, 20 % de IA, propiedad ciudadana, 2070. Límites de deuda y brecha del 500 % y 30 % del PIB para aislar el ingreso | Pensión de 1.760 €/mes (37,4 %), dividendo de 246 € e ingreso de 2.006 €/mes (42,6 %). Con mínimo del 40 % no se activa la alarma. Al subirlo al 45 % se marca el 42,6 % en el resumen y las dos tablas de la consola. El veredicto se mantiene. El informe muestra el desglose y las dos series. Con recorte efectivo del 10 % desde 2030 se verificó aparte que el ingreso suma 1.584 € de pensión pagada y 246 € de dividendo, aunque la prometida sea 1.760 €. |
| Mixto de golpe | Con los ajustes iniciales se rompe en 2036. Con edad de referencia de 69 años y recorte del 10 % de otros gastos desde 2027, aguanta hasta 2070 y la deuda final es el 95,87 % del PIB. En Chrome el segundo resultado apareció junto a «Solo para comparar». Se verificaron las identidades contables en las dos trayectorias de 45 años. Son pruebas de sensibilidad del rótulo. |
| Reparto con edad de referencia de 69 años en la consola y Progresivo en Riesgo | Chrome recuperó de IndexedDB un resumen sintético de 20 trayectorias sin recalcularlo. Se utilizó la descarga del navegador con el selector de archivos desactivado solo en la prueba. Al leer el CSV y decodificar los tres enlaces del SVG se recuperaron el Progresivo y los 69 años. El escenario inicial de Reparto permaneció intacto. Cinco rupturas por pensión de 20 trayectorias son el 25 % del total y el 50 % de las 10 rupturas. Se comprobó también el caso sin rupturas en Node. |
| Dos pestañas y una copia de control | Tras cambiar de Progresivo a Nocionales y desde la otra pestaña a Reparto, Ctrl+Z ya no recupera el estado anterior. También se invalidó Rehacer tras otro cambio externo. Se mantuvieron los años 2070 y 2066 en sus respectivas pestañas y el texto íntegro del guardado de control. |
| Estado 51 en un lector de estado 50 | El aviso de guardado permaneció visible después de cambiar el año y el sistema. Se leyó el JSON descargado y se comprobó que contenía Nocionales, 2066 y estado 50. La copia original de estado 51, con año 2050, quedó idéntica. También se probaron en Node lectura bloqueada, falta de espacio, recuperación y conflictos durante un fallo de escritura. |

**Ingreso y límite personal.** En el segundo paso de la prueba, la consola señala el primer incumplimiento del mínimo del 45 % en 2068. En la fila de 2070 solo queda marcado el 42,6 % de ingreso sobre salario. La tasa de sustitución del 37,4 % sigue visible por separado.

![Resumen de Nocionales en 2070 con el mínimo personal del 45 % y el ingreso del 42,6 % resaltado](4.2.4-ingreso-chrome.png)

**Recuperación de cambios temporales.** Se descargó la copia desde el aviso «Sin guardar». La captura muestra el año y el sistema de la pestaña que generó el archivo.

![Consola con Nocionales en 2066 y el aviso que permite descargar el escenario en JSON](4.2.4-recuperacion-chrome.png)

**Informe.** Se midieron las 16 columnas de «Cifras por años» en pantalla y al emular la hoja de estilos de impresión. La tabla ocupó los 760 y 688 píxeles disponibles, respectivamente, sin desbordamiento de las celdas. La prueba se limitó al navegador, sin impresión física.

### Alcance de las pruebas dirigidas

Las regresiones se recogen en `tests/retirement-income.test.mjs`, `tests/system-assumptions.test.mjs`, `tests/market-risk-output.test.mjs` y `tests/scenario-tabs.test.mjs`. Se ejecutaron comprobaciones relacionadas de informe, ayuda, consola, metodología, importación, migración y guardado. Para comprobar los archivos y los denominadores de Riesgo bastaron trayectorias controladas. No se lanzó una campaña de Monte Carlo ni la batería completa.

## 20/12/2026 · PL-4.2.3 · Rescates, actividad tecnológica e importación

Versión local sobre `5225721` (4.2.2). Metodología `actuarial-4.2.3`. Se mantienen la calibración española y europea, los umbrales, el estado 50, las claves de almacenamiento y el formato de los guardados. Se recalculan las simulaciones. Con los mismos ajustes pueden cambiar los resultados afectados por las reglas siguientes.

1. **Solicitud y concesión de un rescate.** En «Camino sin rescate» se examinan las cuentas cerradas del año de la solicitud. Se admite una medida vigente con recaudación adicional neta positiva, un recorte con ahorro efectivo o una reestructuración de principal existente en ese año. Una fila futura, sustituida o sin efecto no concede el rescate. Si se deniega, el relato supone impago al año siguiente, dentro del horizonte. Una concesión en el año t retira el recargo opcional de crisis de las emisiones a partir de t+1. El recargo sigue la señal S0 y el veredicto sigue la tensión de caja. Pueden señalar fechas distintas. Es una hipótesis del simulador, sin anticipación de anuncios.
2. **Cero horas automatizadas.** Con productividad por tarea del 20 % y sin horas de IA ni robots, desaparecen los 4.800 M€ anuales y los 0,288 puntos adicionales de rentabilidad del calendario heredado en el régimen de propiedad ciudadana. En el régimen de impuesto a robots desaparecen los 4.400 M€ por productividad. El ahorro de la Administración conserva su propia base.
3. **Hitos futuros.** Los ingresos, la prima tecnológica y el dividendo de propiedad se calculan proporcionalmente a las horas del año. Se conserva el valor de los coeficientes a plena actividad. Es una elección de modelización para los casos intermedios. Con las escalas a 1, IA del 20 % y ganancia por tarea del 20 %, en 2030 se obtienen 270 €/mes y 4.560 M€ de ingreso adicional, tanto si se añade un escalón al 80 % en 2060 como si se mantiene el 20 %. Las trayectorias por escalones coinciden hasta 2059. Una interpolación que sí cambia las horas intermedias puede cambiar los resultados. [Fórmulas del modelo](modelo/01-estructura-poblacion-economia.md).
4. **Excel.** En la hoja 2, cada celda editada se compara con su exportación. Se conservan ceros, decimales y campos no editados de la copia interna. Si falta un año con medida, está fuera del horizonte o está duplicado, se avisa y se conserva la medida de origen. Se mantienen las columnas A–J y se añaden K y L para impuestos y deuda. En un libro con copia completa, pasar una marca de 1 a 0 solicita eliminar esa medida. Para terminar un recorte se deja `Medida_Pagos=1` y se ponen ambos recortes a cero. En altas sin marca explícita, los ceros de IVA y umbral se siguen interpretando como casillas de plantilla. Marcar 1 permite introducir ceros literales.
5. **JSON y revisión.** Desde el estado 48 se comprueban las claves de la versión antes de sustituir la configuración. La agenda aparece en el 49 y la apertura explícita de 1985 en el 50. Una copia parcial compatible se propone sobre los ajustes abiertos. Se conservan los límites omitidos y se avisa de años inválidos. Para versiones anteriores al 48 se exige un conjunto mínimo de claves históricas y se revisa la migración. La consola muestra los valores anteriores y propuestos al revisar cambios sueltos, avisos o ediciones de Excel. Las copias completas compatibles sin cambios de hoja ni avisos siguen abriéndose directamente.

### Comprobaciones locales con datos sintéticos

- En Reparto con recargo, relato y «Camino sin rescate», una fila fiscal neutra en 2070 conserva la denegación de 2050, el impago supuesto de 2051 y la deuda de 2069 del caso sin fila (289,08 % del PIB). En otro caso con productividad histórica e IRPF adicional desde 2030, se concede en 2045 y el recargo cesa en 2046. Pruebas dirigidas en `methodology-176` y `round-13`.
- Las pruebas de automatización comprueban calendarios equivalentes, horas nulas, plena actividad y el escalón futuro. Con el Mixto progresivo y ambos regímenes tecnológicos se verificaron las identidades anuales de cotizaciones, fondo, presupuesto, caja, deuda y emisiones de 2026 a 2070 con `tests/helpers/ledger.mjs`.
- `scripts/engine-reference.mjs` actualiza las huellas y crea `tests/fixtures/engine-reference-4.2.3.json` por el cambio de metodología. Los siete indicadores de los cuatro sistemas de partida durante los 45 años coinciden con la 4.2.2 a la precisión de la referencia. Se conservan las referencias anteriores.
- Las pruebas de importación y guardado cubrieron Excel anterior, calendario, CSV, JSON, año, límites y errores de almacenamiento.

### Comprobación de la 4.2.3 en Chrome · 20/12/2026

Playwright abrió [la consola local](http://127.0.0.1:5180/consola.html) en Google Chrome 159.0.8154.108 sin ventana. La página respondió con HTTP 200, el módulo de versión indicó 4.2.3 y se cargaron las cinco opciones de sistema y el botón «Importar».

Para comprobar el diálogo se usó un perfil temporal con el Mixto progresivo, el año 2043 y una edad de referencia de 69 años. Se configuró un recorte del 10 % de la pensión pública en 2030 y la vuelta a cero en 2032. Se guardó una copia con el nombre «Control aislado». Los archivos se abrieron con «Importar» y el selector de Chrome.

| Acción | Resultado observado |
|---|---|
| Abrir `edad.json` con versión de estado 50 y solo `retirementAge` en la configuración | La vista previa identificó la copia parcial y mostró el cambio de 69 a 68 años. «Cancelar» recibió el foco. |
| Pulsar Esc | El diálogo se cerró. El estado completo y la biblioteca coincidieron con los de partida. |
| Volver a abrir el JSON y pulsar «Aplicar cambios» | Solo cambió la edad. Se conservaron el sistema, el calendario, el año 2043 y los límites. |
| Abrir `sin-2032.xlsx` y pulsar «Sustituir escenario» | Se había eliminado la fila de 2032 en la hoja 2 del libro original. El diálogo avisó de la ausencia. Se recuperaron los 69 años y las dos medidas de la copia interna, incluida la vuelta a cero que termina el recorte. |
| Pulsar «Deshacer» | Se recuperó la configuración posterior al JSON, con 68 años. Se mantuvieron el año y los límites. |

En una primera lectura al cerrarse el diálogo de Excel, el almacenamiento todavía indicaba 68 años. Para verificar el resultado se repitió el recorrido esperando el aviso «Importado» de la consola y la actualización del estado guardado. Se confirmó la secuencia de edades 69 → 68 → 69 → 68.

Se comparó la configuración campo a campo y el texto íntegro de la biblioteca guardada después de cada operación. La biblioteca permaneció idéntica. Chrome no registró errores de JavaScript en la página. Las pruebas y las capturas usaron datos sintéticos en perfiles desechables. El perfil habitual quedó fuera de la comprobación.

![Chrome muestra el cambio de edad de 69 a 68 años en un JSON parcial](4.2.3-importacion-json-chrome.png)

![Chrome avisa de que falta la fila de 2032 en la hoja de medidas del Excel](4.2.3-importacion-excel-chrome.png)

## 20/12/2026 · PL-4.2.2 · Apertura histórica, dividendo, informes e importación

Versión 4.2.2 sobre la 4.2.1 (`c151e55`). Estado 50 y metodología `actuarial-4.2.2`. Se mantienen la calibración, las claves de almacenamiento y los identificadores de los guardados.

1. **Elegir 1985.** En el mixto actual, edad de corte 41 y duración 41 eran valores válidos que también abrían el contrafactual. Ahora el selector de sistema escribe `retro1985`. El valor 1 identifica el experimento en un mixto con transición activa. Cambiar la edad o la duración conserva la apertura elegida. Al comparar se conservan los ajustes de la retrospectiva activa y se desactiva la marca en los otros sistemas y en el control de reparto. Con el progresivo de partida, doble relevo y 41/41, el motor actual vuelve a dar 239,18 % de deuda sobre PIB en 2070. Es una comprobación de la ruta del cálculo, sin objetivo de deuda.
2. **Dividendo tecnológico.** Con el régimen `capital-boom-dividend` y la rampa heredada, el calendario avanzaba aun con cero horas de IA y robots. En esa prueba aparecían 95 €/mes en 2027 y 380 €/mes en 2070. Ahora cada año exige horas efectivamente automatizadas. A cero horas, el dividendo mensual y el efectivo son cero y la medida de suficiencia vuelve a la pensión sobre salario. Se mantienen los ahorros administrativos y la fórmula con automatización positiva.
3. **Nombre del informe.** Solo se usa un nombre guardado si coinciden configuración, año consultado y límites con una única entrada. Si hay dos coincidencias o cambios pendientes, el informe muestra el sistema. Se conserva la biblioteca sin renombrar ni fusionar escenarios.
4. **Revisar antes de importar.** La consola pide confirmación si se aplican ajustes sueltos o el lector informa de correcciones o descartes. Expone los avisos y qué año o límites se conservan. Cancelar, no cambiar nada o detectar otro ajuste durante la revisión evita escribir y añadir un paso al historial. Se rechazan las copias completas de Excel dañadas o incompatibles detectadas por el lector. Un Excel antiguo sin esa copia se puede revisar como parcial. Deshacer restaura ajustes y límites como hasta ahora.

### Compatibilidad y alcance de las pruebas

- Al migrar un mixto con transición activa de estado 49 o anterior, `preserveRetro1985` conserva la apertura que usaba esa versión. Con 41/41 se conserva 1985 incluso si la intención original era otra. Los datos antiguos no permiten distinguirlo. La regla se limita a la lectura de versiones anteriores, incluidas las copias y los enlaces. Las versiones nuevas identifican el sistema explícitamente.
- La migración usa el respaldo versionado existente antes de sobrescribir el estado o la biblioteca. Si el almacenamiento rechaza el respaldo, se protege el original. Se probó sobre estados simulados, sin abrir ni reescribir el perfil del usuario.
- Se generaron la referencia `tests/fixtures/engine-reference-4.2.2.json` y las huellas de identidad con `scripts/engine-reference.mjs`. Cambia la metodología para invalidar resultados antiguos. Las cuatro series de partida conservan los siete indicadores de 2026 a 2070 de la referencia 4.1.0, a su precisión de diez cifras significativas.
- Regresiones específicas en `retro-selection`, `pl41-automation`, `pension-to-wage-one-measure`, `report-saved-name` e `import-review`. Se comprobaron la migración y el respaldo, los límites y el año, y la recuperación de escenarios en JSON, CSV y Excel según el contenido de cada formato. En las pruebas de Node se simularon el diálogo y la escritura. La comprobación posterior en Chrome se detalla a continuación.
- Pasaron las nueve pruebas de `import-review` y las ocho comprobaciones seleccionadas del motor. El contraste con `ade29ee` cubrió siete sistemas en tres escenarios, con las mismas cifras por año. La comparación histórica exige que la nueva marca coincida con la apertura realmente ejecutada antes de excluirla de las huellas antiguas. La prueba contable de la retrospectiva verificó los 87 años desde la apertura de 1984 hasta 2070.

### Comprobación del diálogo en Chrome · 20/12/2026

Playwright abrió la consola local de Pensiones Lab 4.2.2 en Google Chrome 158.0.8127.108, sin ventana y con un perfil temporal vacío. En ese perfil se guardó «Prueba aislada 4.2.2» con Reparto, año 2043 y edad de jubilación de 65 años. La prueba usó el botón «Importar» y el selector de archivos del navegador. Los datos del perfil habitual quedaron fuera de la prueba.

| Acción | Resultado observado |
|---|---|
| Abrir `revisar.csv` | El diálogo mostró tres avisos antes de escribir. Limitó la edad de 101 a 100 en la propuesta y descartó el sistema «invalido» y el año 2101. El foco inicial quedó en «Cancelar». |
| Pulsar «Cancelar» y, en otra importación, Escape | Ambos cerraron el diálogo y conservaron el estado y la biblioteca. «Cancelar» también mantuvo el estado del botón «Deshacer». |
| Aplicar `parcial.csv` con `retirementAge;69` | Solo cambió la edad de jubilación, de 65 a 69. Se conservaron el año, los límites y el escenario guardado. |
| Pulsar «Deshacer» | Se recuperaron los 65 años y todos los valores de partida. Cambió el orden de las claves de la configuración en el JSON. La comparación campo por campo confirmó la igualdad y la biblioteca permaneció idéntica byte a byte. |
| Importar `roto.xlsx` con el JSON de la copia completa dañado | La consola rechazó el archivo y mostró el motivo. El estado y la biblioteca siguieron intactos. |
| Recargar la consola | Continuaban el año 2043, todos los ajustes iniciales y el guardado de control. Chrome no registró errores de JavaScript en la página durante el recorrido. |

![Diálogo en Chrome con los tres avisos y las opciones Cancelar y Aplicar](4.2.2-importacion-chrome.png)

## 14/12/2026 · PL-4.2.1 · «Automatización e IA», capítulo y pestaña propios

Versión 4.2.1. El motor sigue siendo el de la 4.1.

**Por qué.** Pep, con la 4.2.0 abierta en «5 El mundo»: «Prepara una pestaña propia para automatización e IA, sacándola de El mundo». La agenda de automatización y sus trece ajustes colgaban del final de «El mundo», debajo de once ajustes de población y economía: había que desplazarse para verlos.

**Qué cambia. Solo dónde están: el motor, las claves y las cifras no se tocan.**

- **Capítulo nuevo en el catálogo** (`SETTINGS_CHAPTERS`): `automation`, «Automatización e IA», detrás de «El mundo» y en la misma parte («Lo que nadie decide»). Su pregunta: «Cuánto trabajo hacen la IA y los robots, desde cuándo y quién lo paga. Mueve todos los sistemas a la vez.» Lleva los catorce ajustes del grupo `automation`: la agenda y sus trece efectos. Como es un capítulo del catálogo, lo siguen la consola, el informe («6 Automatización e IA») y Metodología.
- **Numeración.** Los capítulos pasan de siete a ocho: «Cómo responde la economía» es ahora el 7 y «La vara de medir», el 8. Ningún texto los citaba por su número.
- **«5 El mundo»** se queda con población y economía (once ajustes a la vista de partida), y su pregunta ya no nombra la IA.
- **En la pestaña**, primero la agenda («Automatización de las horas y del empleo público») y debajo sus efectos, con el mismo plegado de siempre. La consola ya no tiene caso especial para «El mundo».
- **Nombres que apuntaban a «El mundo»:** el modo «Continuo · El mundo» pasa a «Continuo · Automatización e IA»; el enlace de «Calendario», a «Editar las sendas en Automatización e IA»; el informe, a «Continua en Automatización e IA»; y la nota del Excel, a «Se edita en Automatización e IA o en Calendario».
- **La ayuda** cuenta doce pestañas, ocho de ellas capítulos, y tiene una sección nueva, «La IA y los robots: una pestaña propia».
- **`docs/modelo`:** las nueve referencias a líneas del catálogo bajan una línea, porque el capítulo nuevo añade una antes de las entradas.

**Lo que no se hace.** Cambiar el orden o el nombre de los ajustes, ni sacar los hitos de «Calendario». La versión se cambió al publicar (4.2.1), con el visto bueno de Pep.

**Pruebas.** Las de siempre, sin tocarlas, salvo `tests/automation-agenda-console.test.mjs`, que llama a la agenda por su sitio nuevo.

## 14/12/2026 · PL-4.2 · La consola se explica: qué se rompe, frente a qué, y una ayuda que cuenta lo que hay

Versión 4.2.0. El motor es el de la 4.1: mismas cifras, misma metodología (`actuarial-4.1`), misma referencia (`tests/fixtures/engine-reference-4.1.0.json`) y mismo contraste externo, que no se regenera. Cambia la versión de la aplicación, y con ella la clave de la caché de resultados.

**Por qué.** Pep: «mira en la consola cómo se puede mejorar para hacer más entendible su uso y su ayuda». Tres lectores de prueba simulados (una periodista de economía, un profesor de bachillerato y un ingeniero jubilado) leyeron la consola 4.1.0 y su ayuda. Los tres tropezaron en lo mismo:

- «Se rompe en 2049» lo leían como «en 2049 no se cobra». La consola decía lo contrario tres párrafos más abajo.
- «Edad de jubilación: 65 · Hoy: 65» lo tomaban por un dato mal puesto (la edad legal de 2026 es 66 años y 10 meses), y el «?» no lo aclaraba. Ahí dejaban la consola.
- Al cambiar un ajuste, el resultado de antes desaparecía: había que acordarse.
- De las catorce cifras bajo el veredicto no pasaban de la tercera. Sus definiciones existían, pero solo como rótulo nativo del cabecero de la tabla.
- La ayuda describía la consola de antes de la 4.0: otro veredicto, cuatro gráficos con otros nombres y un glosario sin ninguna de las catorce cifras.
- Subir un impuesto o recortar se puede en cuatro pestañas, y nada decía cuál usar.

**Qué cambia. Solo la presentación: el motor, la regla del veredicto y las cifras no se tocan.**

- **El titular dice qué se rompe** (`breakGloss`, `src/domain/break-story.js`): «las cuentas del Estado, no las pensiones: se siguen pagando, con más deuda»; o la suficiencia de las pensiones, con su suelo; o, si aguanta, qué quiere decir aguantar. El recuadro de esa frase da la regla exacta y de dónde sale el 9 (`INTEREST_REFERENCE`).
- **Frente a las reglas de hoy** (`againstToday`). Cada cálculo ya corría las reglas de hoy para la línea discontinua. Con algún cambio, bajo el titular sale «10 años más tarde que con las reglas de hoy (2049)» y la lista «Tus cambios (n)», con el valor de partida y el nuevo de cada ajuste. La lista se escribe al hacer el cambio, mientras aún calcula. Sin cambios no hay línea.
- **Las cifras, en dos renglones, y ni una menos.** Primero las que busca casi todo el mundo: pensión, tasa de sustitución, deuda, déficit, brecha contributiva, fondo y límites; con cambios, cada una lleva al lado su valor con las reglas de hoy. Debajo, rotulado «Cuadro del actuario», el resto del cuadro de la PL-4.0.
- **Cada cifra dice qué es** al dejar el ratón o el foco sobre su nombre, con la misma definición que su columna (`TIP`, en `consola.js`: una sola para el resumen y para la tabla). Los cabeceros de las dos tablas pasan del rótulo nativo al recuadro de la consola. «Año» tiene el suyo.
- **Retoques de nombre en el resumen.** «Fuera de los límites: 2060» pasa a «Tus límites: el escenario se sale en 2060, por la deuda» (se leía como un segundo veredicto, y no decía por cuál de los tres). La salvaguarda dice «puntos al año de media». «Déficit por encima del 3 %: 2034» pasa a «primer año, 2034». «Gasto primario sin intereses: 3,8 % nominal» pasa a «crece un 3,8 % nominal en el año». La tasa de sustitución deja a la vista «(OIT 40 %, orientativo)» y lleva la salvedad entera («se define para un beneficiario tipo») en su recuadro y en el cabecero.
- **El freno de 2023.** Su «?» decía «si el gasto neto en pensiones pasa del 13,3 %», con un gasto del 16,1 % a la vista y «no se supera el umbral». Ahora dice lo mismo que la cifra del resultado: el gasto medio de 2022 a 2050, descontadas las medidas de ingresos.
- **«9 € … por encima de 9».** Una cifra que rompe la regla nunca se escribe como el umbral: con 9,03 se da un decimal más (`overThreshold`).
- **«Edad de jubilación» pasa a «Retraso de la jubilación»** (decisión de Pep, 14/12/2026, tras la segunda lectura). La casilla se llamaba como una edad y marcaba 65, 66, 67; ahora se llama como lo que hace y cuenta años sobre el punto de partida: 0, 1, 2, y en negativo, antes. Es solo cómo se ve (`RETIREMENT_AGE_START` y `delayText`, en `src/shared/retirement-age-steps.js`; el control, en `settings-panel.js`): el escenario, los enlaces, el JSON y el Excel guardan la edad de referencia del motor, 65 más el retraso, y Excel la sigue llamando «Edad de jubilación de referencia». El informe dice «Retraso de la jubilación: 2 años» (de partida, «sin retraso»). «La edad sube: de golpe o por tramos» pasa a «El retraso llega: de golpe o por tramos». La ayuda del ajuste nombra la senda del Ageing Report (auditoría 1.85, puntos 8 y 9: nunca «0 conserva las edades de 2026»). Buscando «edad» se sigue encontrando.
- **El «?» de cada ajuste, en dos pisos** (`plain` y `detail` en `ROWS`): la frase llana del catálogo y, debajo de una raya, el detalle. Venían pegadas y a veces decían lo mismo dos veces. `hint` sigue siendo el texto entero, como lo leen Metodología y las pruebas.
- **Por dónde empezar.** La primera vez, una franja de tres líneas («Cómo se usa») que se cierra con «Entendido» y no vuelve (se recuerda en el navegador). Cada capítulo empieza con su pregunta del catálogo, que solo enseñaba Metodología. «3 Los ingresos» dice además qué hacen las otras tres pestañas que suben impuestos o recortan. «Calendario» dice qué es, y cada tabla vacía, qué hace «Añadir un año».
- **«Qué se rompe»** ya no manda a tres tablas vacías: «prueba impuestos o recortes en «3 Los ingresos», o con fecha en «Calendario»».
- **«Todos los sistemas»** dice que cada fila lleva los cambios del lector y cuáles solo se comparan. «El abierto» pasa a «El que tienes abierto».
- **Las leyendas.** La de los gráficos se queda en una línea (la causa entera, en su recuadro). La de la tabla va junto a sus vistas, en otra línea, y ya no habla de «columnas» bajo los gráficos.
- **La altura.** Con todo lo anterior, la tabla conserva su altura en una ventana de 1366 × 800 (medido: 124–129 px con la franja de la primera vez; antes, unos 140). Si la ventana es más baja, la columna del resultado se desplaza antes que dejar la tabla sin altura (`.cx-road`, mínimo de 118 px para la tabla).
- **En un teléfono**, una línea en letra grande dice que la consola es para ordenador y enlaza la ayuda y la portada. Sigue sin haber versión para móvil.
- **La ayuda** (`ayuda.html`) cuenta la consola que hay: el veredicto y sus cifras, los cinco gráficos con sus nombres, las once pestañas, un solo nombre para el experimento de 1985 y para el freno de 2023 con sus variantes dichas, por qué 9 €, qué son los límites, y dieciocho entradas nuevas en el glosario. Sección nueva: «Subir impuestos o recortar: cuatro pestañas». «Cómo leer el veredicto» y «Primeros pasos» suben justo detrás de «Las partes»; «Empezar una partida nueva» sigue la primera (decisión del 25/11/2026).

**Segunda lectura**, con los mismos tres perfiles y la consola nueva. Lo que antes tropezaba y ya no: el titular («esa coletilla me evita el titular equivocado»), el antes («10 años más tarde que con las reglas de hoy» y el valor junto a cada cifra), «Año», la pensión en doce pagas, la franja «Cómo se usa» y adónde ir a subir impuestos o recortar. De esa lectura salieron el texto de la edad que hay ahora, el del freno de 2023, el «por cuál» de los límites y el «al año» de la salvaguarda, que ya no se han vuelto a leer. Lo que sigue tropezando, y no se arregla con palabras:

- **La edad de jubilación.** Los tres seguían parándose ahí: una casilla llamada «Edad de jubilación» con 65, 66 y 67 se lee como una edad, y es un retraso. De ahí salió el cambio a «Retraso de la jubilación», que no se ha vuelto a leer. Piden además la edad real que hay detrás del punto de partida, que la consola no tiene.
- **La pensión de 2026** (1951 €/mes en doce pagas, 1672 en catorce) no les cuadra con la media que publica la Seguridad Social. No es presentación: es qué cuenta el motor como pensión media.
- **El cuadro del actuario** les sobra a los tres; uno lo plegaría de entrada. Sigue a la vista, como decidió la Mesa 008.
- **La fila de 1985** en «Todos los sistemas» se lee como «la solución».
- **«Con la senda, los años de más no suben la pensión»** no tiene frase llana, y su nombre va en negativo.

**Lecturas mías, reversibles, que conviene que Pep mire.**

1. El texto de «Retraso de la jubilación»: es el significado de un dato del motor dicho en llano.
2. La franja «Cómo se usa» y la línea de cada capítulo son texto en la página. La cabecera de `consola.js` decía «sin recorridos» y «la ayuda… nunca como texto en la página». No es un recorrido (nada se mueve ni se tapa) y son una línea, pero rozan esa regla.
3. El orden y los nombres del resumen bajo el veredicto, que salió de las Mesas 006 y 008. No se ha quitado ni cambiado ninguna cifra.
4. «La media que suele publicarse va en catorce pagas y es más baja», en la definición de la pensión: la consola da lo cobrado en el año entre doce.

**Lo que no se hace.** Versión para móvil, quitar densidad, quitar cifras del cuadro, tocar el motor ni cambiar las claves de los ajustes, que son las que viajan en Excel y en los enlaces. El número de versión se cambió al publicar (4.2.0), con el visto bueno de Pep.

**Pruebas.** `tests/console-understandable.test.mjs` (seis): la glosa del titular en los tres estados, el decimal de más, `againstToday`, los dos pisos de cada ayuda y la de la edad, y que la ayuda nombra las cifras, los gráficos y las pestañas como la consola. Las de `help-page`, `break-story`, `audit-185-texts` y `console-folds` pasan sin tocarlas.

## 06/12/2026 · PL-4.1 · Agenda de automatización y veredicto actuarial

Pensiones Lab conserva los seis sistemas convencionales. Todas las páginas identifican a Demarquía Planetaria, Cabeza Propia y Pep Logar AI Solutions. La navegación del proyecto permite volver al Portal, consultar Herramientas o pasar a Demarquía Lab para explorar un cambio de reglas.

En «5 El mundo» se eligen el primer año, el incremento inicial en puntos porcentuales, la aceleración anual de ese incremento y el techo de cada canal. Un avance inicial de dos puntos con aceleración del 50 % añade dos, tres y cuatro puntos y medio en los tres primeros ejercicios, hasta el techo. IA y robots cubren fracciones disjuntas de horas de trabajo. Administración utiliza su propio denominador de empleo público. El modo por hitos se edita en Calendario, debajo de los acuerdos de deuda. Admite años de 2027 a 2070. Antes del primer hito los tres niveles valen cero y el último valor se mantiene. Entre dos hitos se conserva el último valor o se interpola con la misma curva suave para los tres canales. El lector conserva ambos borradores y solo la senda activa entra en las cuentas.

La aplicación sigue leyendo los antiguos objetivos y su fecha con la aritmética original. La configuración explícita de la agenda viaja con los escenarios, el enlace y Excel. La versión 49 identifica el nuevo formato. Las huellas de comparación con ade29ee conservan las cifras de los sistemas convencionales. La biblioteca privada y su marca de importación permiten a los dos laboratorios convivir bajo el mismo origen. Una escritura que falla por falta de espacio deja el original accesible.

El déficit sostenido superior al 3 % del PIB y la evolución de la deuda sobre el PIB describen la trayectoria fiscal. La fecha de ruptura financiera se obtiene del primer ejercicio de tres consecutivos con intereses por encima de nueve euros por cada cien de ingresos públicos y deuda creciente en años de ingresos. La consola, el informe impreso y la metodología remiten a la misma regla. El suelo actuarial inicial es el 40 % del salario medio. El Convenio 102 de la OIT sirve de referencia para este supuesto agregado. [Protocolo n.º 12, art. 1](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:12016E/PRO/12) · [Convenio 102, parte XI y cuadro](https://www.ilo.org/public/libdoc/ILO_Chronology/C102eng.pdf#page=23).

## 05/12/2026 · PL-4.0c: las tres salvedades del visto bueno de GPT a PL-4.0b

Se cierran las salvedades de `Visto_Bueno_PL40b_y_DL02b_GPT.md` (Mesa 008). Las cifras del motor no cambian. Prueba: `tests/pl40c.test.mjs` y las tres nuevas de `tests/migration-copy-30f.test.mjs`.

- **Ocupados y cotizantes.** El motor cuenta personas ocupadas: 22,44 M en 2026. No son todos los cotizantes, que el *Ageing Report 2024* cifra en 24,42 M. Cambian estos nombres:
  - Diccionario de series: `cotizantes` pasa a `ocupados` y `cotizantes_por_jubilado`, a `ocupados_por_jubilado`. Se añaden `cotizantes_todas_clases` y `cotizantes_por_pensionista`, las cifras del cuadro del actuario (`personAnchors` y `personsOf`). Dan 2,32 en 2026 y 1,59 en 2050.
  - Excel: `Ocupados`, `Ocupados_por_Jubilado`, `Deuda_Por_Ocupado_EUR` y `Capital_Fondo_Por_Ocupado_EUR`, más las dos series nuevas al final.
- **«Qué se rompe» sin S0.** El texto ya no nombra el índice ni los umbrales que usaba la Comisión. La rotura se explica con la regla de caja, la falta de las pensiones y el filo. El S0 sigue como señal interna.
- **El enlace al recargar.** La consola que Demarquía Lab heredó comparte con Pensiones Lab la clave del escenario en el navegador. Esa consola lee hasta el estado 47. Si Pensiones Lab había escrito un estado 48, la consola no podía leerlo ni escribir encima: abría el escenario del enlace, pero lo perdía al recargar. Se ha reproducido con los dos almacenes sobre el mismo `localStorage`. Los cambios son estos:
  - Pensiones Lab guarda su estado en una clave propia (`pensioneslab:…`). La compartida solo la lee mientras la propia está vacía.
  - Un estado 48 encontrado en la clave compartida es de Pensiones Lab: se mueve byte a byte a la propia y la compartida queda libre. Uno anterior queda donde estaba, intacto.
  - Los originales conservan su clave de siempre.
  - La consola solo quita el enlace de la dirección si el escenario quedó guardado.
  - Si no se puede escribir, la barra lo dice.
- **Pendiente.** «Guardados» (`custom-presets-v1`) sigue compartido. Cuando Pensiones Lab guarda, vuelve a sellar como estado 48 las entradas de Demarquía Lab. Se conservan, pero esa consola deja de verlas. Lo resuelve el prefijo propio `demarquialab:` previsto para DL-1.0.

## 05/12/2026 · PL-4.0b: remate de la auditoría de GPT a PL-4.0

Se cierran los puntos de la auditoría (`PL-4.0_Auditoria_GPT.md`, Mesa 008). Las cifras del motor no cambian.

- **Rastros de Demarquía:**
  - Sale el apartado 2.14 del capítulo 2 del modelo.
  - La imagen al compartir (`public/og-image.png`) se rehízo sin «Demarquía Planetaria».
  - La cabecera estática de la tabla de `consola.html` lleva las columnas actuariales.
- **Migración y enlaces:**
  - Una lista de «Mis escenarios» importada ya no convierte en Reparto un escenario de Demarquía: lo cuenta aparte y lo deja en el archivo.
  - Un enlace de Demarquía conserva su dirección y ofrece «Abrir en Demarquía Lab» con el mismo escenario.
  - Un enlace convencional sin versión vuelve a abrirse: la migración ya no le añade `housingInPDE`.
- **Cuadro del actuario:**
  - Marco UE: deuda y déficit se comparan con el 60 % y el 3 % como hechos. La salvaguarda y la senda de gasto neto del Reglamento 2024/1263 son «no evaluables», porque faltan el período del plan y los ajustes del art. 2. El crecimiento del gasto primario sin intereses se muestra como lectura orientativa.
  - Índice S0: sale de Ajustes y de las dos hojas del Excel. Sigue como señal interna del motor.
  - Cotizantes por pensionista: se cuentan pensionistas de todas las clases, por persona, con ancla en el Ageing Report 2024 en 2026. Aparte queda «ocupados por jubilado».
  - El 40 % de la OIT es un contraste orientativo, porque se define para un beneficiario tipo.
  - Productividad: por ocupado y por equivalente a jornada completa, que difieren cuando cambian las horas.
- **`.gitattributes`:** LF para todo el texto, y `-text` para las copias de `data/sources`, guardadas byte a byte. Así `git archive` pasa también en Windows.

## 22/11/2026 · Publicada Pensiones Lab 3 en el Site existente

Sustituida la distribución completa por la consola y su motor, como versión 3 de Sites. Se conservaron identificador, URL y acceso privado solo al propietario, sin cambios de permisos. La aplicación alojada carga y termina el cálculo; la petición sin sesión recibe 401. Se reutilizó el paquete verificado, sin repetir compilación ni batería de pruebas. [Recibo y documentación de la actualización](SITES-PUBLICACION-2026-11-22.md).

## 22/11/2026 · Paquete para sustituir la versión de Sites

Preparado el ZIP local de motor y consola para el Site existente, cuya identidad y acceso privado se verificaron por consulta. Cinco archivos web, configuración de alojamiento, inventario e instrucciones. Sin publicar, traer páginas antiguas ni modificar el motor. Seis comprobaciones focales correctas y arranque/cálculo de la compilación comprobados en Chrome. Detalles, huellas y límites en [PAQUETE-SITES-2026-11-22.md](PAQUETE-SITES-2026-11-22.md).

## 22/11/2026 · Nace Pensiones Lab 3: solo el motor y la consola

**Por qué.** El autor, sobre pensiones_lab_2: «migra únicamente motor y la consola, es lo único que se salva; el resto, en lugar de ayudar, resulta lioso para alguien normal como para el experto, demasiadas páginas». Un simulador que valga a la vez para expertos y para cualquiera es difícil; este se hace como herramienta de trabajo, «como si fuera para el CERN»: sin concesiones a móvil ni a vistosidad, funcional.

**De dónde.** pensiones_lab_2 1.64.0, commit 5643450 (21/11/2026), metodología `common-fund-1.64.0`, datos y estado guardado de la misma versión (`CALIBRATION_ID` y `STATE_VERSION` no cambian). pensiones_lab_2 no se tocó: solo se leyó y se copió de él (copia binaria, con sus finales de línea).

### Qué se migró

- El grafo de imports de `consola.html` → `src/pages/consola.js` (143 archivos) y el worker `src/shared/sim-worker.js`.
- Los datos que el motor lee o cita: los módulos de `data/*.js`, `data/official-mortality.js` (citado por el contrafactual de 1985), `data/mutuas-v7-income-research.json` y `data/mutuas-v7-spending-research.json` (citados como procedencia por `data/mutuas-v7.js`; no se descargan en ejecución).
- Las 45 fuentes de `data/sources/` que citan el motor y la consola (≈52 MB), con la misma ruta. Las completas (612 MB) siguen en `pensiones_lab_2/data/sources`. `.gitignore` aplica la misma regla que pensiones_lab_2 (`scripts/ignore-large-sources.mjs`): fuera de git los archivos de más de 1 MiB, salvo los que pensiones_lab_2 comprueba byte a byte; aquí son 4.

### Qué se quitó, y por qué

| Quitado | Por qué |
|---|---|
| `site-nav.js` (cabecera, menú, banda beta, barra del escenario, pie) | Es del sitio divulgativo. La barra de la consola hace lo que hacía falta de ella: guardar, abrir, exportar, importar y enlace. |
| `glossary.js` y su marcado automático | Del sitio. La ayuda de cada ajuste está en su «?». |
| `domain/help.js` (PAGE_HELP), `methodology-notes.js`, `doc-links.js`, `reveal.js`, `sticky-top.js` | Ayudas y navegación de páginas que ya no existen. |
| `expert-mode.js` (Modo experto) | En la consola todo está siempre a la vista. El estado guardado conserva el campo `expert` por compatibilidad, sin uso. |
| `last-answer.js`, `publish-answer.js`, `domain/scenario-answer.js`, `scenario-change-list.js` | Respuestas y avisos entre páginas del sitio. |
| `series-export.js`, `chart-image*.js`, la parte de botones de `excel-models-io.js` | La consola descarga los mismos archivos (CSV largo, diccionario, JSON del escenario, Excel) llamando directamente a `export-files.js` y a `buildModelsXlsxBytes`; importa con `parseImportedModelFile`. |
| Panel de Ajustes de `settings-panel.js` (HTML y `createSettingsPanel`) | Se conservan solo las definiciones de los controles (`SETTINGS_CONTROLS`, `settingsPatch`, `settingChanged`, `choiceMatches`). |
| Enlaces a páginas del sitio en `settings-catalog.js` (`SETTINGS_PLACES`, `SETTINGS_TOOLS`, `LAB_ELSEWHERE`, `LAB_CONTROL_KEYS`, `labControlHref`, `settingsCrossRef`, `settingLocalName`, `LEVER_SETTINGS`) | Apuntaban a páginas que no existen. Un ajuste sin casilla propia dice ahora en qué pestaña se cambia. |
| Panel interactivo de `viaje.html` en `wealth-corporate-squeeze.js` | Era de otra página. Se conservan el análisis y los parches de configuración, que usa la pestaña «Ricos y empresas». Con él se va la lectura de `data/retro1985-taxcuts.json`, que no se copia. |
| `data/precomputed-scenarios.json` y su lectura en `sim-client.js` | Sin caché precalculada: todo se calcula en el worker (unos 3–4 s por sistema la primera vez; luego, caché en memoria). Así no hay que recalcular nada al cambiar el motor. |
| `base.css`, `site.css` | Hoja propia y única: `src/consola.css`. |
| Scripts del sitio (precompute, build de páginas, check:pages…) y sus pruebas | No hacen falta. |

Archivos de pensiones_lab_2 que dejan de importarse y se borraron tras podar: 17 módulos (los de la tabla). El grafo queda en 126 archivos de `src/` y `data/`.

### La consola

- Una página, `index.html`, solo de escritorio: la página no se desplaza; lo hacen la lista de ajustes y la tabla, cada una en su caja. Sin media queries para móvil, sin animaciones ni adornos, tipografía del sistema, números con `tabular-nums` y decimales fijos en las tablas.
- Barra: sistema, año, deshacer/rehacer, reglas de hoy; escenarios guardados en el navegador (guardar, abrir, borrar); exportar CSV (escenario o todos los sistemas), diccionario, Excel y JSON; importar (.json, .xlsx, .csv); copiar enlace; atajos.
- Ajustes: los once capítulos de antes (los siete del catálogo, Ricos y empresas, Partidas del Estado, Calendario, Límites y mezcla), con unidad, valor de hoy y ayuda en el «?»: primero la del catálogo (`SETTING_HELP`), después la del Laboratorio. La búsqueda usa la del catálogo (sin tildes, singular o plural, sinónimos) y además la clave del motor.
- Resultado: veredicto, cifras del año, cuatro gráficos y la tabla por años o «Todos los sistemas».
- Un enlace `index.html#escenario=…` abre ese escenario; «Deshacer» devuelve el anterior. El sello de los archivos exportados enlaza a `index.html` (antes, a `resumen.html`).
- Puertos propios (5180 y 5181) para no compartir el almacenamiento del navegador con pensiones_lab_2 (4173).

### El motor es idéntico

Comprobado al migrar, con la configuración de partida y con cada sistema de la comparación (Reparto, Cuentas nocionales, Capitalización de golpe, Mixto de golpe, Mixto progresivo, Mixto con ahorro propio y el contrafactual de 1985): el hash de las filas 2026–2070 es el mismo en los dos proyectos. Lo fijan dos pruebas:

- `tests/engine-identity.test.mjs` (de pensiones_lab_2): hash del resultado completo de tres configuraciones, bit a bit.
- `tests/engine-reference.test.mjs` (nueva): siete indicadores por año, 2026–2070, de Reparto, Cuentas nocionales, Mixto progresivo y Mixto con ahorro propio, frente a `tests/fixtures/engine-reference-1.64.0.json`, generado con el motor de pensiones_lab_2.

Un cambio del motor cambia esas referencias a propósito y se explica aquí.

### Pruebas

Se copiaron de `pensiones_lab_2/tests` las que solo tocan archivos que existen aquí y pasan: identidades contables, transiciones, mezclas, conservación de escenarios y el motor. Más `tests/index-page.test.mjs` (la página carga la consola y nada apunta a archivos que no existen). En total, 30 archivos y 113 pruebas; `npm test` tarda unos 40 s.

Se dejaron fuera, aunque solo tocan archivos de aquí: `setting-needs-engine` y `setting-systems-engine` (reglas de la interfaz contra el motor, cientos de ejecuciones, varios minutos) y `startup.test.js` (lee `laboratorio.html`). Las pruebas de páginas, textos y scripts del sitio no se copiaron.

## 22/11/2026 · Exportar, importar y el enlace, probados en el navegador

Con un escenario cambiado (edad de jubilación 67: «Se rompe en 2050»):

- **Exportar:** salen bien los cinco archivos.
  - CSV del escenario: 3.201 líneas.
  - CSV de todos los sistemas: 25.566 líneas.
  - Diccionario.
  - JSON del escenario.
  - Excel (.xlsx válido).
  - Cada uno lleva su sello: versión, metodología, datos, fecha y enlace.
- **Importar:**
  - El JSON y el Excel devuelven el escenario («Se rompe en 2050»).
  - Un JSON roto da un aviso claro.
  - **Arreglado:** el CSV de series que exporta la propia consola no se podía importar, porque no trae una tabla de ajustes. Ahora se lee el enlace de su cabecera (`# Escenario: …#escenario=…`). Si la cabecera no trae enlace, es el escenario de las reglas de hoy. Un CSV sin ajustes ni enlace se sigue rechazando. Lo fija `tests/csv-roundtrip.test.mjs`.
- **Copiar el enlace:** el enlace copiado abre el escenario y se quita de la barra de direcciones.
- **Texto:** «1 ajustes» pasa a «1 ajuste».

Las pruebas son ahora 31 archivos y 116 pruebas.

## 22/11/2026 · Escenarios e intercambio comprobados en Sites

Revisión de la versión 3 publicada con dos agentes y tres escenarios sintéticos: Reparto base, Reparto a 67 y Mixto progresivo de referencia. Se contrastaron 9.585 filas CSV, 1.080 celdas de interfaz y 1.395 celdas de la serie activa Excel, sin diferencias respecto a las referencias al redondeo previsto. JSON/CSV/Excel conservan la configuración económica en los recorridos probados. Los nuevos guardados y sus límites sobreviven a recarga y reapertura.

Se reproducen dos defectos pendientes: el año visible está separado del año guardado/exportado; importar JSON omite los límites que contiene. Excel y CSV no transportan esos límites; CSV tampoco el año de consulta. No se han corregido ni desplegado cambios en esta ronda de revisión. Tres simulaciones locales, ninguna batería general.

Las pruebas se hicieron en el navegador integrado, separado de Chrome. Las nueve entradas de almacenamiento personal de Chrome coinciden byte por byte antes y después. Su biblioteca estaba vacía: no se acredita migración histórica de escenarios ausentes. La limpieza de los registros sintéticos del navegador integrado quedó sin verificar por bloqueo del diálogo en la herramienta.

Informe y evidencias: [SITES-ESCENARIOS-IO-2026-11-22.md](SITES-ESCENARIOS-IO-2026-11-22.md) y [recibo resumido](SITES-ESCENARIOS-IO-2026-11-22.json).

## 22/11/2026 · Corregidos los dos defectos de la revisión en Sites

Sobre [SITES-ESCENARIOS-IO-2026-11-22.md](SITES-ESCENARIOS-IO-2026-11-22.md):

- **Año consultado.** La consola ya no lleva su propio año: lee y escribe el `selectedYear` del escenario guardado. Elegir un año (casilla, fila de la tabla o Alt+flechas) lo guarda. Guardar, abrir, exportar, importar y recargar llevan el mismo año. Un navegador sin escenario empieza en 2050, como antes. Un estado ya guardado abre en el año que tenga (antes se guardaba 2026 aunque se viera 2050).
- **Límites al importar.** El JSON trae sus límites y se aplican. El Excel los lleva ahora en su copia íntegra (`escenario_completo`) y también se aplican. Un archivo sin límites (CSV de series, JSON antiguo o de claves sueltas, Excel anterior) deja los de aquí, y el aviso lo dice: «El archivo no trae tus límites: siguen los de aquí». Igual con el año.
- **Deshacer.** Guarda configuración y límites, no solo la configuración: deshacer una importación devuelve también los límites anteriores. Cambiar un límite se puede deshacer. El año consultado no se deshace: no es un cambio del escenario.

Comprobado en el navegador: 2035 en la tabla se guarda y sobrevive a la recarga. Importar un JSON con 172 / 7 / 45 y 2040 los aplica, y Deshacer vuelve a 150 / 5 / 40. Nuevas pruebas en `tests/scenario-file-limits-year.test.mjs` (JSON y Excel con límites y año; un archivo sin límites deja los abiertos). Son 32 archivos y 119 pruebas, todas correctas. Motor sin cambios.

## 22/11/2026 · Exportar abre su propio «Guardar como»

**Qué pasaba.** La consola decía «Descargado.» y Chrome no mostraba ninguna descarga, ni en local ni en Sites. Los archivos sí llegaban enteros a la carpeta de descargas, pero con nombres provisionales (`<guid>.tmp`) que Chrome nunca renombró. El Chrome del autor tiene «Preguntar dónde guardar» activado y su última carpeta es `A:\`, que no existe; lo más probable es que su diálogo falle sin avisar y la descarga quede a medias. La consola no podía saberlo: decía «Descargado» al entregar el archivo, no al guardarse.

**Qué cambia.**
- Donde el navegador lo permite (Chrome, Edge), cada botón abre el «Guardar como» de la propia consola, empezando en Descargas, antes de calcular. Solo dice «Guardado: nombre» cuando el archivo está escrito. Cancelar dice «No se ha guardado: cancelado».
- Donde no (Firefox, Safari o un marco que lo impida), el archivo se pasa al navegador como antes. El aviso ya no dice «Descargado», sino «Pasado al navegador: nombre. Si no aparece, mira sus descargas (Ctrl+J)».
- El enlace temporal del archivo dura 60 s en vez de 1,5 s.

Comprobado en el navegador integrado con un diálogo simulado: CSV y Excel se escriben enteros, cancelar no guarda nada, y sin diálogo el archivo pasa al navegador con el nuevo aviso. Falta probar el diálogo real en Chrome y dentro de Sites.

## 22/11/2026 · Página de metodología, fase 1

**Por qué.** El autor quiere ir añadiendo utilidades prácticas, empezando por una página con toda la metodología, los supuestos y las fuentes. Decidido: una página aparte (`metodologia.html`), enlazada desde la barra de la consola, y por fases.

**Fase 1 (hecha).** Todo se genera de los módulos que usa el motor, para que la página no pueda contar una cifra distinta de la que calcula la consola:

- **Ficha:** versión, metodología, datos, versión del estado, horizonte, unidades y cómo citar. Qué es y qué no es, y las cuentas que se llevan separadas.
- **Supuestos:** 39, con su tipo (O observación, R reconstrucción, S supuesto), valor, fuente, dónde se cambia en la consola y su auditoría. El catálogo viene de pensiones_lab_2 (`src/domain/assumptions-catalog.js`), pero «dónde se cambia» ya no es texto: son claves del catálogo de ajustes o pestañas de la consola, y la página escribe el capítulo y el nombre. Se quitaron las referencias a páginas de lab2 que no existen aquí. Se añadió «Tus límites».
- **Valores de partida:** los 118 ajustes por capítulo, con su clave, su valor de partida, lo que admite y qué mueve; y las pestañas propias (Ricos y empresas, Partidas del Estado, tus límites). Las filas de la consola pasan a `src/shared/console-rows.js`, que usan las dos páginas.
- **Fuentes de datos:** 57, leídas de `data/*.js` (`src/domain/source-registry.js`): enlace, editor, página u hoja, copia en el proyecto con su SHA-256 y qué módulos la usan.
- **Próximas citas:** publicaciones que cambiarían datos.

**Fase 2 (pendiente).** El modelo y sus ecuaciones, sección a sección, comprobado contra el motor 1.64: `MODELO.md` de pensiones_lab_2 describe la 0.23 y no sirve. Las auditorías que cita la tabla de supuestos siguen en `pensiones_lab_2/docs`.

Prueba nueva `tests/methodology.test.mjs`: cada supuesto apunta a ajustes y pestañas que existen; cada ajuste tiene valor de partida; cada fuente tiene enlace y su copia local coincide con su SHA-256. La compilación saca las dos páginas.

## 22/11/2026 · Página de metodología, fase 2: el modelo

**Qué hay.** La sección «Modelo» de `metodologia.html` muestra `docs/modelo/01` a `05`, en este orden:

1. Estructura del cálculo, población y economía.
2. Ingresos y gasto público.
3. Pensiones y sistemas.
4. Deuda, intereses y veredicto.
5. El contrafactual de 1985, la comparación de sistemas y la calibración de 2026.

Cada mecanismo lleva qué calcula, su ecuación, su lugar en el bucle anual, la clave y el valor de su ajuste, su tipo (O, R, S) y referencias `ruta:línea` al código. La página los pinta con `src/shared/markdown.js`, que viene de pensiones_lab_2.

**Cómo se escribió.**
- Cinco lectores independientes, uno por sección, describieron solo lo que hace el código de la metodología `common-fund-1.64.0`.
- Un revisor intentó refutarlos con 100 afirmaciones comprobadas contra el código y el motor: 87 correctas, 2 errores y 11 imprecisiones. Las ecuaciones centrales coinciden. Las 13 se corrigieron.
- `tests/methodology.test.mjs` comprueba que las más de 300 referencias `ruta:línea` existen, para que no se queden viejas sin aviso.

**Preguntas abiertas para el autor (marcadas en el texto o en «Límites»).**
- `budget-share-rule.js`: los coeficientes 0,14 / 0,11 / 0,08 / 0,06 / 0,52 no dicen de dónde salen.
- `budget-partitioner.js:173`: fija `basePensionShare` = 0,0959, frente al 0,1146 por defecto de `pensionBudgetShare`.
- El veredicto (`verdict.js`) y el semáforo (`sustainability-light.js`) dan etiquetas distintas al riesgo alto sostenido sin quita.
- La suficiencia de la pensión suma el dividendo ciudadano. Tus límites y `firstOutsideYear` no lo suman.
- «Pensión pagable»: sus dos ajustes no cambian las cuentas y ninguna vista de lab3 los enseña. Siguen en la consola sin efecto visible.
- El contrafactual de 1985 tiene textos desfasados: la mortalidad que cita y las «cinco vías».
- El 0,77 de la tasa de sustitución no lleva fuente.
- El motor separa `productivityGrowth` y `realWageGrowth`; el control de la consola mueve los dos a la vez.
- Desde 2051 el MEI vale 0, porque su calendario acaba en 2050.

## 22/11/2026 · Respuestas a las preguntas del modelo (metodología 1.65.0)

El autor pidió arreglar las preguntas abiertas de la fase 2. Decidió que el PIB de referencia del gasto siga a la productividad. Se hizo en dos tandas.

**Sin cambiar resultados.**
- **MEI.** Vale 0 desde 2051 porque la ley lo aplica hasta 2050. Es una observación, no un fallo, y se añade a Supuestos.
- **0,77 de la tasa de sustitución.** Es la tasa bruta de sustitución de las altas de jubilación de España en el Ageing Report 2024 (ficha de España, tabla 17), redondeada. Es el punto neutro de la escala y se añade a Supuestos.
- **Contrafactual de 1985.** Se corrigen dos textos: la mortalidad que cita y «seis vías».
- **Pensión pagable.** Ahora se ve: columna «Pagable €/mes» en la tabla año a año y serie `pension_pagable_mensual` en el CSV (72 variables). Es la pensión media congelada desde el rescate y recortada desde la quita. Con las reglas de hoy, en 2050 son 1.849 €/mes, frente a 2.224 prometidos.

**En el motor y sus lecturas.**
- **Veredicto y semáforo.** Siguen una sola regla: «se rompe» es riesgo alto durante `riskSustainYears` años seguidos, o una pensión insuficiente. El rescate, la quita y el impago solo cambian la frase. Las etiquetas pasan a «Aguanta», «Aguanta, con avisos» y «Se rompe» (`src/domain/verdict.js`, `src/domain/sustainability-light.js`).
- **Una sola medida de la pensión frente al salario.** `pensionToWage` (`src/sustainability.js`) incluye el dividendo ciudadano y el bono. La usan la suficiencia, tus límites y `describeSustainability`. Con las reglas de hoy, el dividendo es 0.
- **Partidas del Estado.** El desglose usa la parte de partida de los datos (0,1146, no 0,0959) y el gasto elegible del motor (no un 0,57 fijo). La consola también lo usa: antes, el primer recorte por partidas escribía en el motor un recorte un 7 % mayor del elegido.
- **Coeficientes de la regla de reparto.** Los coeficientes 0,14 / 0,11 / 0,08 / 0,06 / 0,52 no son «la mitad del ingreso extra»; se comparó y no cuadra. Quedan como supuestos con nombre y comentario. Calcularlos cambiaría la parte cada vez que se aplica una medida.
- **PIB de referencia del gasto.** Sigue a `productivityGrowth`, no a `realWageGrowth` (`src/current-simulation-core-v10.js:287`). La natalidad, la IA y el capital público siguen fuera, a propósito, como dicen el código y los comentarios. Hallazgo: si la productividad sube y los salarios no, la deuda de 2070 queda en el 286 %, frente al 277 % con las reglas de hoy. El gasto sigue al PIB, pero la mayor parte de los ingresos sigue a la masa salarial. Sociedades sí cobra sobre el margen que se abre: su base es el excedente bruto (PIB menos remuneración de asalariados). En 2070 recauda 2,2 veces más, del 3,1 % al 4,4 % del PIB. No basta, porque el IRPF, el IVA y las cotizaciones siguen a los salarios, y los «impuestos sin modelo propio» (57.000 M€) son constantes en euros reales. Los impuestos bajan del 25,3 % al 21,9 % del PIB. (Corregido el 22/11: una primera nota decía, por error, que Sociedades no cobraba sobre ese margen.)

**Metodología 1.65.0.** Con los ajustes de partida, los resultados son bit a bit los de la 1.64.0. Se comprobó así:
- Los hashes de identidad de la 1.64.0 (reparto, Mixto progresivo y un caso con medidas) se reproducen exactos quitando solo la etiqueta de metodología. Después se regeneraron.
- La referencia de cifras pasa a `tests/fixtures/engine-reference-1.65.0.json` con las mismas cifras.

Pruebas nuevas:
- `verdict-light-one-rule`
- `pension-to-wage-one-measure`
- `budget-share-sources`
- `spending-gdp-follows-productivity`

## 22/11/2026 · Impuestos sin modelo propio: fijos o con el PIB, a elegir

**Por qué.** El autor pidió que la elección entre los dos supuestos quede en manos de quien usa la consola. Los «impuestos sin modelo propio» son patrimonio, transmisiones y otros, unos 57.000 M€ en 2026. El motor no tiene una base propia para ellos.

**Qué cambia.**
- Hay un ajuste nuevo, `unmodeledTaxesFollowGDP`: «Los impuestos sin modelo propio crecen con el PIB». Está en el capítulo 6, «Cómo responde la economía».
- Apagado, por defecto, se quedan fijos en euros de 2026, como hasta ahora.
- Encendido, siguen al PIB nominal (`src/revenue-bases-v10.js`).

**Efecto.**
- Con las reglas de hoy, encender el ajuste baja la deuda de 2070 del 277 % al 221 %. Fijos, estos impuestos bajan del 4,3 % al 3,8 % del PIB, porque el PIB real crece.
- Con productividad +1 % y salarios planos, la deuda baja del 286 % al 218 %.

**Comprobación.** Por defecto, los resultados no cambian. La metodología sigue siendo la 1.65.0 y no cambia la versión del estado guardado. Los hashes de identidad se reproducen exactos quitando la clave nueva del eco de la configuración, y se regeneraron con ella. Las cifras de referencia no cambian. Prueba nueva: `tests/unmodeled-taxes-choice.test.mjs`.

## 23/11/2026 · Página de gráficos exportables

**Por qué.** El autor pidió una página para generar gráficos detallados y exportarlos. Eligió:
- un constructor, no un panel fijo;
- comparar el escenario abierto con los sistemas;
- exportar en SVG.

**Qué hay.** `graficos.html` se abre desde la barra de la consola, en otra pestaña.
- **Datos.** Calcula el escenario abierto en la consola y cada sistema con sus mismos ajustes, incluido el contrafactual de 1985, como «Todos los sistemas».
- **Variables.** Cada gráfico elige variables entre las 72 series del CSV. Todas deben tener la misma unidad: un gráfico con dos ejes engañaría.
- **Ajustes de cada gráfico.** Se eligen los sistemas, los años y la unidad: euros de 2026, euros de cada año (por el índice de precios) o % del PIB. También si el eje empieza en 0.
- **Colores y trazos.** Cada sistema tiene su color, de la paleta Okabe–Ito, legible con daltonismo. Cada variable tiene su trazo.
- **Cifras.** Salen de las mismas funciones que el CSV (`src/domain/chart-data.js`): el gráfico y el archivo no pueden diferir.
- **Exportar SVG.** El archivo es autónomo, con todos los estilos en el propio SVG, para abrirlo en el navegador, Inkscape o Illustrator. Lleva al pie el sello y la advertencia, y dentro (`<desc>`) la cita completa con el enlace del escenario. Se guarda con el mismo «Guardar como» que la consola, ahora en `src/shared/save-file.js`.
- **Memoria de la página.** Los gráficos se recuerdan en este navegador. Empieza con tres: deuda de todos los sistemas, pensión media y pagable, e ingresos y gasto en % del PIB.

**Comprobado en el navegador:**
- Rechaza mezclar unidades.
- Las unidades cambian el eje.
- Los años y los sistemas filtran.
- El SVG exportado es válido y lleva la cita.

Prueba nueva `tests/charts.test.mjs`: la vista en % del PIB coincide con la ratio del motor, la nominal es la real por el índice de precios y el SVG no depende de hojas de estilo.

## 23/11/2026 · Página de sensibilidad: qué supuesto decide

**Por qué.** Era la primera mejora propuesta: un evaluador pregunta qué supuesto decide el resultado, y nada en la herramienta lo decía. Ejemplo: un solo interruptor, el de los impuestos sin modelo propio, mueve la deuda de 2070 en 56 puntos.

**Qué hay.** `sensibilidad.html` se abre desde la barra de la consola.
- **Supuestos que mueve.** Son 19, de «El mundo», «Cómo responde la economía», la deuda y la vara de medir (`src/domain/sensitivity.js`).
- **Cómo los mueve.** De uno en uno, alrededor del valor que tienen en el escenario abierto y con todo lo demás fijo: un paso abajo y otro arriba, o la otra opción de un interruptor.
- **Los pasos.** Son elección del proyecto (S) y cada uno dice el suyo; por ejemplo, ±1 punto de interés real o 1,0 y 1,6 hijos por mujer.
- **Medidas.** La deuda de 2070, el año en que se rompe, la pensión frente al salario en 2050 (la misma medida única, con el dividendo) y lo que falta para pensiones en 2050.
- **Tornado.** Muestra la medida elegida, con el mayor efecto arriba.
- **Tabla.** Lleva las cuatro medidas, con su diferencia respecto al escenario.
- **Supuestos sin efecto.** Los que no mueven nada en ese escenario se nombran aparte. Por ejemplo, la respuesta de Laffer no actúa si el escenario no sube impuestos.
- **Exportar.** El tornado en SVG, con sello y cita, y la tabla en CSV, con el sello.
- **Cálculo.** Son unas 33 ejecuciones, todas a la vez en los workers: unos 36 s en este equipo, frente a casi 3 minutos una tras otra.

**Con las reglas de hoy.** La deuda de 2070 es del 277 % y se rompe en 2042. Lo que más la mueve:
- Vidas más largas (+0,3 años por año): +134 puntos.
- Interés real ±1 punto: −71 / +112.
- Hijos por mujer, 1,0 / 1,6: +40 / −96.
- Sanidad y dependencia sin crecer con el envejecimiento: −81.
- Productividad ∓0,5 puntos: +79 / −58.
- Impuestos sin modelo propio con el PIB: −55.

Con deuda nueva a 7 años, se rompe en 2034.

Prueba nueva `tests/sensitivity.test.mjs`.

## 23/11/2026 · Contraste con otras proyecciones

**Por qué.** Sin contraste, nadie puede saber si el punto de partida es razonable. Era la segunda mejora propuesta.

**Qué hay.** En `metodologia.html` hay una sección nueva, «Contraste con otras proyecciones». Lee `data/external-contrast.json`, que escribe `scripts/contrast-external.mjs` a partir del motor y de las fuentes guardadas. El script viene de pensiones_lab_2, sin su sección 5, porque necesitaba archivos que no se migraron. Nada se calibra a las fuentes. Compara con estas proyecciones:
- **Ageing Report 2024, España, largo plazo.** El anexo, hojas ESa y ESb, se comprueba con su SHA-256. Se contrastan el gasto, la jubilación, la pensión frente al salario, la dependencia, la inflación, el PIB, el empleo, el interés, los pensionistas y los cotizantes, en 2026, 2030, 2040, 2050, 2060 y 2070.
- **El mismo escenario con los cotizantes del Ageing Report.**
- **Sus sensibilidades**, hechas con las palancas del simulador.
- **AIReF.** La regla de gasto de 2023 con la misma ventana y la misma lectura, frente a su Estudio 1/2026. Es nueva respecto al script de lab2.
- **FMI (mayo de 2026) y Funcas (octubre de 2026), corto plazo.** Sus datos se copian de pensiones_lab_2 (`data/external-forecasts-*-20261017.json`).

**Lo que dice, con las reglas de hoy.**
- **AIReF.** El simulador coincide casi exacto: gasto bruto medio 2022–2050 del 14,59 % frente al 14,60 %, y neto del 12,99 % frente al 13,00 %.
- **Ageing Report: gasto.** El gasto en pensiones queda entre 0,5 y 1,3 puntos de PIB por debajo, del 16,0 % frente al 17,3 % en 2050. Con los cotizantes del Ageing Report (−12 % en 2070) sigue por debajo hasta 2060 y lo supera en 2070 (17,3 % frente a 16,7 %).
- **Ageing Report: pensionistas.** El simulador hace crecer más los jubilados (índice 189 frente a 149 en 2070), aunque cuenta solo jubilación y el Ageing Report todas las pensiones. Es una diferencia que conviene revisar.
- **FMI y Funcas.** La deuda a corto plazo está a menos de un punto en 2026–2028. Hacia 2031 se separa del FMI: 96,5 % frente a 90,7 %.

**Comprobación.** `tests/external-contrast.test.mjs` exige que el archivo sea de la metodología actual y que sus cifras del escenario sean las del motor de hoy. Si el motor cambia, hay que volver a ejecutar el script; la página también avisa.

## 23/11/2026 · Por qué los jubilados crecen más que en el Ageing Report

**Pregunta.** En el contraste, los jubilados del simulador crecen hasta un índice 189 en 2070 (2026 = 100) y los pensionistas del Ageing Report hasta 149. Aun así, el gasto del simulador queda por debajo.

**Respuesta.** No es un error.

De 2026 a 2070 la diferencia se descompone exacta en tres factores (`scripts/contrast-external.mjs`, apartado 1b):
- **Demografía, ×1,118.** EUROPOP2025, la del simulador, da 17,4 millones de mayores de 65 en 2070. La proyección del Ageing Report, de la edición anterior, da 15,8.
- **Definición, ×1,099.** El Ageing Report cuenta todas las pensiones, también viudedad e incapacidad de menores de 65, que crecen menos.
- **Edad, ×1,034.** El Ageing Report sube la edad de salida del empleo de 65,0 a 66,4. El simulador la deja en 65.

El gasto empieza más bajo por dos motivos (apartado 1c):
- **Alcance, ya en 2022.** El año base del Ageing Report da 13,09 % y la medida de la AIReF y el Ministerio, 12,64 %. Abarcan cosas distintas.
- **Senda 2022–2025.** El Ageing Report preveía una subida de 0,63 puntos y la observada fue de 0,33, porque el PIB creció más que su crecimiento potencial (1,2–1,5 %).

El simulador arranca del dato observado. Desde 2026, las sendas suben parecido: +2,5 puntos en el simulador y +2,9 en el Ageing Report. Por eso coincide con la AIReF, que usa la misma medida.

**En la página.** La metodología lo explica bajo la tabla del Ageing Report, con las cifras que escribe el script. Se recalculan cuando cambia el motor.

## 23/11/2026 · El motor sin navegador: npm run sim

**Por qué.** Era la tercera mejora propuesta. Sirve a quien trabaja en R o Python, o necesita lanzar muchos escenarios seguidos, y permite reproducir un resultado fuera de la página.

**Qué hay.** `npm run sim -- [opciones] [escenario.json …]` (`scripts/sim.mjs`).
- **Entrada.** Lee cada archivo como lo lee «Importar»: el .json o el .xlsx de la consola, o el .csv de series con su enlace. Sin archivos, usa las reglas de hoy.
- **Salida.** Escribe las series anuales en el mismo CSV que «CSV». Cada escenario lleva su nombre de archivo en la columna «sistema». Arriba va el sello del primero, con su enlace sin dirección: la consola lo abre desde su «#escenario=…».
- **Opciones.**
  - `--sistemas`: añade cada sistema con los ajustes del primer escenario, como «CSV sistemas».
  - `--diccionario`: escribe el diccionario de variables.
  - `--salida`: escribe en un archivo.
  - `--ayuda`: muestra la ayuda, en español.
- **Veredicto.** Sale por el canal de errores, una línea por ejecución, para que el CSV quede limpio.

Prueba nueva `tests/sim-cli.test.mjs`. Ejecuta el comando con un escenario exportado y comprueba que sus cifras son las del motor y que rechaza una opción desconocida.

## 23/11/2026 · Riesgo de mercado: bandas de incertidumbre

**Por qué.** Era la cuarta mejora propuesta: un solo camino de rentabilidad oculta lo que puede pasar con un fondo.

**Qué hay.** `riesgo.html`, que se abre desde la barra de la consola, con «Riesgo».
- **Las trayectorias.** Cada una suma una desviación al azar a la rentabilidad real de los fondos, cada año desde 2027. El motor calcula el escenario entero con ella, como opción de la ejecución que no se guarda.
- **Las desviaciones.** Son independientes, de media cero y con la volatilidad que se elija (10 % por defecto). Pueden ser normales o de colas gruesas (t de Student con 5 grados de libertad) y tener memoria (−0,3, 0 o 0,3). La semilla las hace reproducibles. No tienen relación con el crecimiento ni con los tipos: es un supuesto (S) y se dice en la página.
- **De dónde viene.** El módulo es el de pensiones_lab_2 (`src/domain/market-risk.js`), sin su archivo precalculado.
- **Qué se compara.** Tu escenario o los sistemas con fondo (Mixto progresivo, Capitalización de golpe, Mixto de golpe).
- **Qué enseña:**
  - la proporción de trayectorias que se rompen antes de 2071, con su año mediano y su rango;
  - los percentiles de 2070 del fondo, la deuda y la primera pensión;
  - dos abanicos, fondo y deuda, con la mediana y el camino sin choques.
- **Exportar.** Los dos abanicos en un SVG, con sello y cita, y las bandas en CSV.
- **Cálculo.** Se hace al pulsar «Calcular», en los workers: 61 ejecuciones en unos 34 s.

**Lo que se ve con el Mixto progresivo de partida** (volatilidad del 10 %):
- El fondo de 2070 va del 71 % al 180 % del PIB (p5–p95).
- La deuda apenas se mueve: del 318 % al 324 %.
- Se rompe en 2040 en todas las trayectorias, porque lo que lo rompe es la deuda.

La rentabilidad del fondo común no pasa a las cuentas del Estado. Es coherente con un fondo que no hereda nadie y que no paga deuda, pero merece leerse: el riesgo de mercado lo corren las pensiones, no el Estado.

Prueba nueva `tests/market-risk.test.mjs`:
- la misma semilla da las mismas trayectorias;
- la volatilidad es la pedida, con y sin memoria;
- una trayectoria de ceros no cambia nada;
- un mercado mejor da más fondo;
- el abanico es un SVG autónomo.

## 23/11/2026 · Escenarios guardados en los gráficos

**Por qué.** Era la última mejora propuesta: comparar en un gráfico los escenarios propios, no solo los sistemas.

**Qué cambia en `graficos.html`.**
- **Los guardados.** Los escenarios guardados en este navegador aparecen como «Guardado: nombre», después de tu escenario y los sistemas. Cada uno se calcula con su propia configuración.
- **Por defecto.** Un gráfico muestra tu escenario y los sistemas; los guardados se añaden marcándolos, para que una biblioteca larga no llene los gráficos.
- **Guardar o borrar en la consola.** Si la consola está abierta en otra pestaña, la página vuelve a leer los guardados sin recalcular lo demás. Un guardado que se borra sale de los gráficos que lo mostraban.
- **Colores.** La paleta pasa de 8 a 14: primero Okabe–Ito y después seis más para los guardados. Pasado el 14, los colores se repiten.

Comprobado en el navegador con dos escenarios de prueba, borrados después: se calculan, se añaden al marcarlos, salen en la leyenda y desaparecen al borrarlos.

## 23/11/2026 · Por qué la deuda se separa de la del FMI

**Pregunta.** En 2031 el simulador da una deuda del 96,5 % del PIB y el FMI del 90,7 %.

**Respuesta.** No es un error. La deuda cumple la identidad `d_t = d_{t−1}·Y_{t−1}/Y_t + intereses_t − saldo primario_t`, y se cambian en el simulador sus bloques por los del FMI, de uno en uno (`scripts/contrast-external.mjs`, apartado 4b).

| Cambio en el simulador | Deuda 2031 | Efecto |
|---|---:|---:|
| Ninguno | 96,5 | |
| Saldo primario del FMI | 93,4 | −3,1 |
| PIB nominal del FMI | 93,6 | −2,9 |
| Intereses del FMI | 96,9 | +0,4 |
| Los tres | 91,0 | −5,5 |
| Y su deuda de partida | 91,6 | |

- **Saldo primario.** El simulador sigue las reglas de hoy: su gasto primario pasa del 43,0 % al 44,1 % del PIB, con más pensiones y más sanidad. En el FMI pasa del 43,6 % al 43,4 %. Su escenario central no es la meta de consolidación del Gobierno: según la fuente guardada, incorpora medidas ya identificadas, la progresividad en frío, subidas graduales de cotizaciones y el calendario de los fondos europeos.
- **Crecimiento.** El simulador frena hacia el 1,2 % real en 2031 por la demografía. El FMI mantiene el 1,7 %, y el Ageing Report da un 0,8 % en 2030: el simulador queda entre los dos.
- **Lo que queda.** Unos 0,9 puntos son el ajuste entre déficit y deuda del propio FMI: su deuda publicada no sale entera de sus cifras.

**En la página.** La metodología lo explica bajo las tablas del FMI y Funcas, con las cifras del script.

Corregido antes de publicarlo: una primera versión decía que el FMI suponía el ajuste comprometido con Bruselas, y su fuente dice lo contrario.

## 24/11/2026 · Senda de edad efectiva del Ageing Report, como opción

**Por qué.** El simulador congela hasta 2070 el perfil de edades de jubilación de 2026, con una media de 65,4 años. En cambio, el Ageing Report sube la edad de salida del empleo de 65,0 a 66,4 por la ley y las conductas. Esa diferencia explicaba parte del contraste de los pensionistas.

**Qué hay.** Un ajuste nuevo, `retirementAgeExitPath`: «La edad efectiva sigue la senda del Ageing Report». Está en el capítulo 2 y apagado por defecto.

Encendido, hace tres cosas (`src/current-cohorts-v10.js`):
- **Cada generación se jubila más tarde.** Recibe la subida de la senda en el año en que cumple 65. Se mueve su perfil de edades, sin redondear: la generación de 1980 sube 1,37 años, igual que la senda.
- **El empleo sigue siendo el del Ageing Report.** La referencia de empleo se construye con la misma senda, así que lo que cambia es que hay menos jubilados.
- **No es un retraso forzoso.** Nadie se queda sin empleo esperando por la senda.

**Efecto con las reglas de hoy:**
- se rompe en 2044, no en 2042;
- la deuda de 2070 es del 255 %, no del 277 %;
- hay un 12 % menos de jubilados en 2070;
- los cotizantes son los mismos;
- la pensión frente al salario de 2050 sube del 61,5 % al 63,4 %, por carreras más largas.

**Por qué es opción y no el defecto** (decisión del autor). Con la senda, el gasto medio en pensiones de 2022–2050 se aleja de la AIReF: 14,18 % frente a 14,60 %, cuando sin ella coincide (14,59 %). También queda más por debajo del Ageing Report. Antes de hacerla el defecto hay que entender por qué el simulador gasta menos que ellos con su misma edad.

**Comprobación.** Con el ajuste apagado, los resultados son bit a bit los de antes. Los hashes de identidad se reproducen quitando la clave y se regeneraron con ella. La metodología sigue en la 1.65.0 y el estado guardado no cambia.

**Otros cambios:**
- La sensibilidad incluye la senda.
- El supuesto «Edad de jubilación» ya no dice «Todos a los 65 años». Dice lo que hace el motor: el perfil observado de 2026, congelado.

Prueba nueva: `tests/retirement-exit-path.test.mjs`.

## 24/11/2026 · Por qué el simulador gasta menos que el Ageing Report con su misma edad

**Pregunta.** Con la senda de edad del Ageing Report encendida, el gasto en pensiones de 2050 es del 15,6 % del PIB y el del Ageing Report del 17,3 %. Además, el gasto medio de 2022–2050 se aleja del de la AIReF.

**Respuesta para el Ageing Report.** De 2026 a 2050, el gasto en jubilación crece ×1,30 en el simulador y ×1,37 en el Ageing Report. Las demás pensiones (viudedad e incapacidad) evolucionan igual en los dos. Se descompone en jubilados por cotizante × pensión frente al salario:
- **Jubilados.** Crecen igual en los dos: índice 163 en 2050.
- **Cotizantes.** En el simulador suben un 6 % y en el Ageing Report bajan un 7 %, una diferencia del 13 %. Tiene dos causas:
  - **Población.** EUROPOP2025, la del simulador, tiene un 11 % más de personas de 20 a 64 años en 2050 que la proyección del Ageing Report (EUROPOP2023): 28,8 frente a 25,9 millones.
  - **Tasa de empleo.** Las tasas por edad del Ageing Report, aplicadas a esa población más joven, dan una proporción de ocupados que sube más (×1,11 frente a ×1,06).
- **Pensión frente al salario.** Baja algo menos en el simulador (×0,84 frente a ×0,82) y compensa una parte en sentido contrario.

Más cotizantes significan más PIB por jubilado y menos gasto en % del PIB. No es un error: son ediciones distintas de la proyección de población. El Ageing Report de 2027, hecho ya con EUROPOP2025, lo dirá.

**AIReF: abierto.** Su Estudio 1/2026 cita EUROPOP2025, pero el proyecto no guarda su proyección demográfica ni su senda de edad. No se puede saber si su 14,6 % ya cuenta con esa población mayor. Sin la senda, el simulador coincide con la AIReF (14,59 %). Esa coincidencia podría deberse a que la edad congelada compensa los cotizantes de más, pero no está comprobado.

## 24/11/2026 · La AIReF: su población y su edad de jubilación

Cierra el punto que quedó abierto arriba. Fuentes guardadas en `data/sources/airef-2026/` (fuera de git por tamaño):
- `estudio-1-2026.pdf`: AIReF, Estudio 1/2026, 29/05/2026. SHA-256 a41ffe17…27787.
- `opinion-sostenibilidad-2025.pdf`: AIReF, Opinión sobre la sostenibilidad de las AA. PP. a largo plazo, 31/03/2025. SHA-256 2af1f49f…0ea1.

**Qué es cada cifra de la AIReF** (O, Estudio 1/2026, págs. 13–14):
- **14,6 %** es el gasto bruto medio de 2022–2050 con que la AIReF evalúa la regla. No es un cálculo propio. Es la senda del Ageing Report 2024 que le pasa la Seguridad Social: el gasto observado hasta 2025 y, desde 2026, los crecimientos del Ageing Report, hechos con EUROPOP2023. En 2050 da un 16,3 %.
- **14,5 %** es la media con los modelos propios de la AIReF y su propia proyección de población. En 2050 da un 16,4 %.
- **Con EUROPOP2025** en esos modelos, la media sigue en 14,5 % y 2050 queda en 16,3 %.

**Su edad de jubilación** (O, Opinión 2025, pág. 101; el Estudio 2026 mantiene «el retraso efectivo de la edad de jubilación» sin cifra nueva). La edad efectiva pasa de 65,2 años (2024) a 66,2 en 2050, un año más. Supone que un 30 % de las altas demoran la jubilación 3 años o hasta los 68. La senda del Ageing Report sube algo más: +1,37 años.

**Frente al simulador** (gasto bruto en pensiones, % del PIB):

| | Media 2022–2050 | 2050 |
|---|---|---|
| AIReF, sus modelos, con EUROPOP2025 y +1 año de edad | 14,5 | 16,3 |
| AIReF, para la regla (Ageing Report actualizado) | 14,6 | 16,3 |
| Simulador, edad congelada | 14,59 | 16,00 |
| Simulador, senda del Ageing Report (+1,37) | 14,18 | 15,59 |

**Lectura:**
- La AIReF, con la misma población que el simulador y una edad que sube un año, gasta más que el simulador con la edad congelada. Encender la senda agranda la diferencia: en 2050 pasa de 0,3 a 0,7 puntos.
- Así que la población mayor de EUROPOP2025 no explica toda la distancia con la AIReF. Su gasto en 2050 casi no cambia al pasar a EUROPOP2025 (16,4 → 16,3).
- La coincidencia de la media sin senda (14,59 frente a 14,6) se da con la cifra del Ageing Report actualizado, no con la propia de la AIReF. Es una compensación: la edad congelada sube el gasto y los cotizantes de más de EUROPOP2025 lo bajan.
- Una posible causa de lo que falta (S, sin medir): con la demora, la AIReF paga pensiones más altas, porque cada año de demora tiene premio. La senda del simulador retrasa la salida, pero no sube la pensión.

**Decisión que sostiene.** La senda sigue apagada por defecto. Con el material de la AIReF, encenderla aleja al simulador de las dos referencias.

## 24/11/2026 · Lo que pesa el premio por retrasar la jubilación

**Pregunta.** Con la senda de edad, ¿explica el premio por demora la distancia con la AIReF?

**Cómo lo hace hoy el motor.** Cada año trabajado suma 1/43 de la pensión de una carrera completa, un 2,3 %. Los años que añade la senda cuentan igual. La ley da un 4 % por cada año de demora pasada la edad legal (LGSS art. 210.2), y la AIReF lo modela.

**Experimento** (copia del motor fuera del proyecto; nada cambia en `src/`). Los años que añade la senda suman un 4 % en vez de 1/43. Es una cota alta, porque también premia a quien sale antes de la edad legal y la ley permite cobrar el premio de una vez.

Gasto bruto en pensiones, % del PIB:

| | Media 2022–2050 | 2050 | 2070 | Pensión/salario 2050 | Deuda 2070 |
|---|---|---|---|---|---|
| Edad congelada | 14,59 | 16,00 | 15,56 | 61,5 % | 277 % |
| Senda, 1/43 por año (motor actual) | 14,18 | 15,59 | 15,27 | 63,3 % | 255 % |
| Senda, 4 % por año (premio de la ley) | 14,26 | 15,82 | 15,57 | 64,5 % | 264 % |
| AIReF, sus modelos con EUROPOP2025 | 14,5 | 16,3 | | | |

Con la edad congelada, el resultado del experimento es idéntico al del motor (control).

**Lectura:**
- **El premio pesa.** Con la senda, devuelve más de la mitad del gasto que la senda quitaba en 2050 (0,23 de 0,41 puntos), y todo el de 2070. La deuda de 2070 sube 9 puntos.
- **No cierra la distancia con la AIReF.** Con la senda y el premio, el simulador sigue 0,5 puntos por debajo en 2050. Con la edad congelada ya estaba 0,3 por debajo. Esa parte no viene de la edad ni del premio, y queda por buscar.
- **Lo más fiel a la ley** sería la senda con premio. Si un día se enciende la senda, debería ir con él.

**Decisión pendiente del autor:** si se añade el premio al motor como parte de la senda. Con la senda apagada no cambiaría nada.

## 24/11/2026 · La senda de edad lleva el premio por demora

**Decisión del autor:** añadir al motor el premio por demora, como parte de la senda.

**Regla.** Con `retirementAgeExitPath` = 1, un año que añade la senda y que cae en la edad legal o después suma el 4 % de una pensión de carrera completa (LGSS art. 210.2), en vez del 1/43 de un año corriente (`paygAccrualYears` en `src/current-cohorts-v10.js`).
- **Más fiel a la ley que el experimento.** Solo cuentan los años desde la edad legal: la de una célula de perfil 65, movida por los ajustes de edad. Un año que la senda añade antes de la edad legal es corriente.
- **Simplificaciones (S).** El 4 % se aplica a la pensión de carrera completa y no a la propia. Se ignora el cobro del premio de una vez.

**Resultado con la senda** (antes → ahora):

| Medida | Antes | Ahora |
|---|---|---|
| Gasto medio 2022–2050 | 14,18 % | 14,24 % |
| Gasto en 2050 | 15,59 % | 15,76 % |
| Gasto en 2070 | 15,27 % | 15,50 % |
| Pensión frente al salario en 2050 | 63,3 % | 64,2 % |
| Deuda en 2070 | 255 % | 261 % |

Sigue rompiéndose en 2044.

**Comprobación.** Con la senda apagada, el resultado es el mismo bit a bit: los hashes de identidad no cambian. La metodología sigue en la 1.65.0 y el estado guardado no cambia. Solo cambia lo que da un escenario con la senda encendida.

**Corrección.** Arriba y en `docs/modelo/01` se decía que con la senda hay «un 12 % menos de jubilados en 2070». Medido, es un 6 % (13,0 frente a 13,9 millones). El premio no cambia ese número.

**Referencias del modelo.** Al moverse las líneas se corrigieron las de `docs/modelo/01` y `03`. Algunas (`initialCohorts`, `entrantCohorts`, la nota de natalidad) ya estaban desplazadas desde la entrada de la senda.

## 24/11/2026 · La diferencia con la AIReF es la productividad

**Pregunta.** Con la edad congelada, el simulador gasta en 2050 un 16,00 % del PIB y la AIReF un 16,3 %. ¿De dónde sale la diferencia? ¿Podrían estar mal las cifras de la AIReF?

**Respuesta.** De la productividad. El simulador usa la del Ageing Report 2024: 1,34 % al año por hora de 2026 a 2050, y el salario real crece un 1,38 % al año. La AIReF supone menos:
- **Opinión 2025** (pág. 59–60): 1,1 puntos de productividad por hora de media en 2025–2050, y el salario real sigue a esa productividad (O).
- **Estudio 1/2026** (gráfico 15): la productividad aporta 1,0 punto al crecimiento potencial del 1,5 % de 2022–2050 (O).

Con salarios que crecen menos y pensiones revalorizadas con el IPC, la pensión pesa más frente al salario y frente al PIB. Que coincidieran las medias con la edad congelada era una compensación de dos diferencias de signo contrario:
- la edad congelada sube el gasto, porque la AIReF retrasa la edad un año;
- la productividad del Ageing Report lo baja.

**Medición** (gasto bruto en pensiones, % del PIB; productividad y salario real movidos juntos, como en la consola):

| Escenario | Media 2022–2050 | 2050 | Salario real, %/año | Pensión/salario 2026→2050 |
|---|---|---|---|---|
| Edad congelada, productividad del AR | 14,59 | 16,00 | 1,38 | 75,0 → 61,5 (×0,82) |
| Edad congelada, −0,2 puntos | 14,75 | 16,30 | 1,18 | 75,0 → 62,9 |
| Senda con premio, productividad del AR | 14,24 | 15,76 | 1,38 | 75,0 → 64,2 |
| Senda con premio, −0,3 puntos | 14,46 | 16,19 | 1,08 | 75,0 → 66,4 (×0,885) |
| Senda con premio, −0,35 puntos | 14,50 | 16,26 | 1,03 | 75,0 → 66,8 |
| **AIReF**, sus modelos con EUROPOP2025 | **14,5** | **16,3** | ≈ 1,0–1,1 | 68,4 → 60,2 (×0,880) |

Con la edad y la productividad de la AIReF, el simulador da su media y su cifra de 2050 a la vez. También da la misma caída de la pensión frente al salario (×0,885 frente a ×0,880). El nivel de esa ratio no es comparable: la AIReF cuenta todas las pensiones contributivas, viudedad incluida, y el simulador solo las de jubilación. Si la senda subiera la edad lo mismo que la AIReF (+1 año, no +1,37), bastaría con unos −0,3 puntos.

**¿Está mal la AIReF?** No se ha encontrado nada. Sus cifras cuadran entre sí:
- **Pensiones:** suben ×1,50 (de 11,6 a 17,4 millones, gráfico 6).
- **Pensión frente al salario:** baja ×0,880 (gráfico 7).
- **Gasto:** pasa del 13,0 % al 16,4 % del PIB (×1,262).

Para que esas tres cifras encajen, el PIB por salario medio tiene que crecer un 4,6 %, es decir, unos ocupados un 4,6 % más. Es coherente con su población y su empleo. En el simulador suben un 6,0 % con EUROPOP2025.

**Lectura.** El simulador no está mal ni la AIReF tampoco: difieren en un supuesto, la productividad. Es de los que más pesan, y la AIReF lo llama «exigente» para España. La consola ya lo deja mover («Productividad»). Lo que cambia es la lectura del contraste: coincidir con la AIReF con la edad congelada no validaba la edad congelada.

## 24/11/2026 · Perfiles «Supuestos de otros»: la AIReF sí, el Ageing Report todavía no

**Qué es.** En la consola, el desplegable «Guardados» tiene un grupo nuevo, «Supuestos de otros». Abrir un perfil pone la configuración de partida con las palancas de esa institución. Se puede deshacer, y no se puede borrar. Al abrirlo, la consola dice qué cambia y que es una aproximación: reproduce su gasto en pensiones, no su deuda ni sus ingresos, ni es su previsión (`src/domain/reference-profiles.js`).

**Supuestos de la AIReF (Estudio 1/2026):**
- **Palancas:** senda de edad del Ageing Report con premio por demora, y productividad y salarios a −0,35 puntos al año.
- **Resultado:** gasto medio 2022–2050 del 14,50 % y 16,26 % en 2050, frente al 14,5 % y el 16,3 % publicados.
- **Prueba:** `tests/reference-profiles.test.mjs` exige que siga a 0,1 puntos o menos de los dos.
- **Cambio en la palanca:** «Productividad y salarios» va ahora de 0,05 en 0,05 puntos (antes, de 0,25 en 0,25), para que el perfil se vea tal cual.

**Supuestos del Ageing Report: no se añade.** Su población es EUROPOP2023 y la del simulador EUROPOP2025, sin palanca para cambiarla. El intento fue aproximarla bajando las nuevas incorporaciones al empleo, con la senda encendida, y no reproduce su senda. Comparado con el Ageing Report actualizado (sus crecimientos sobre el gasto observado de 2025: 2040 15,3; 2050 16,3; 2070 15,8):

| Calibrado a | Incorporaciones | Media 2022–2050 | 2040 | 2050 | 2070 |
|---|---|---|---|---|---|
| Sus cotizantes de 2070 (−12 %) | −0,63 %/año | 14,41 | 14,75 | 16,34 | 17,24 |
| Sus cotizantes de 2050 (−7 %) | −1,89 %/año | 14,74 | 15,11 | 17,51 | 21,24 |

La palanca solo toca a quienes entran a trabajar desde 2027, así que su efecto crece con los años. No puede dar la estructura por edades de otra proyección. Para tener este perfil haría falta poder elegir la población: EUROPOP2023 o EUROPOP2025.

## 24/11/2026 · La población del Ageing Report, como opción

**Qué es.** Nuevo ajuste `europop2023` («Población del Ageing Report (EUROPOP2023)», pestaña «El mundo»), apagado por defecto.
- **Encendido:** toda la demografía es EUROPOP2023 (población, migración y mortalidad), y las filas del Ageing Report se usan tal cual, sin rebase.
- **Modelo aparte:** el motor construye uno para esta población, una sola vez.
- **Límite:** no hay horizonte largo, porque EUROPOP2023 acaba en 2071.
- **Dónde aparece también:** en la sensibilidad (cambiar de población) y en el supuesto «Población y empleo».

**Comprobación.**
- **Apagado, nada cambia:** sin la clave, los hashes de identidad se reproducen exactos; el archivo de hashes se regeneró con ella.
- **Metodología y estado:** la metodología sigue en la 1.65.0 y el estado guardado no cambia.
- **Encendido, el empleo es el del Ageing Report:** los ocupados de 2050 quedan en el 98,0 % de 2026, y el crecimiento del PIB coincide año a año.
- **Prueba nueva:** `tests/population-edition.test.mjs`.

**Gasto bruto en pensiones**, % del PIB, frente al Ageing Report actualizado (sus crecimientos sobre el gasto observado de 2025, como la regla):

| Escenario | Media 2022–2050 | 2030 | 2040 | 2050 | 2060 | 2070 |
|---|---|---|---|---|---|---|
| Ageing Report actualizado | 14,62 | 13,55 | 15,33 | 16,34 | 15,94 | 15,80 |
| EUROPOP2023, edad congelada | 15,14 | 14,08 | 15,97 | 17,17 | 16,60 | 16,20 |
| EUROPOP2023 + senda con premio (motor actual) | 14,72 | 13,83 | 15,20 | 16,87 | 16,64 | 16,18 |
| EUROPOP2023 + senda, años añadidos al 1/43 | 14,66 | 13,82 | 15,11 | 16,68 | 16,41 | 15,95 |
| EUROPOP2023 + senda, años añadidos sin pensión extra | 14,53 | 13,79 | 14,94 | 16,34 | 16,00 | 15,52 |

Las dos últimas filas salen de una copia del motor fuera del proyecto.

**Hallazgo: doble cuenta de la senda frente al Ageing Report.** Con su población, su empleo y su PIB, el motor solo da el gasto del Ageing Report en 2050 y 2060 si los años que añade la senda no suben la pensión. La razón es que la tasa de sustitución de las altas del Ageing Report (de 77 % a 64,6 % en 2050), que el motor usa para la primera pensión, ya es la de su propia edad de salida. Sumarle los años de más, y el premio, cuenta dos veces el efecto de jubilarse más tarde.
- **Pensión frente al salario en 2050:** 64,7 % con premio y 62,2 % sin pensión extra.
- **En el Ageing Report:** su ratio de prestación baja ×0,815 de 2026 a 2050.

**Lo contrario con la edad congelada (sin medir):** el motor da la tasa del Ageing Report a quien se jubila antes que en el Ageing Report, con carreras más cortas, y así sobrestima algo la pensión. Ese es el defecto de siempre; cambiarlo movería todos los resultados y pediría nueva metodología.

**Pendiente de decisión del autor:** cómo cuentan los años que añade la senda (premio, 1/43 o nada). De eso depende el perfil «Supuestos del Ageing Report», que aún no se añade. También el de la AIReF, calibrado con premio, si cambia la regla.

## 24/11/2026 · Cómo cuentan los años de la senda, a elegir; perfil del Ageing Report

**Decisión del autor:** que se pueda elegir en cada perfil.

**Ajuste nuevo.** `exitPathNoExtraPension`, «Con la senda, los años de más no suben la pensión» (pestaña «Las pensiones»), apagado por defecto.
- **Apagado (como antes):** los años que añade la senda llevan el premio por demora desde la edad legal. Es la ley, como la modela la AIReF.
- **Encendido:** no suman pensión. Es la lectura del Ageing Report, cuya pensión de entrada ya cuenta con su edad.
- **Sin la senda:** no hace nada.
- **Comprobación:** sin la clave, los hashes de identidad se reproducen exactos; el archivo de hashes se regeneró con ella.

**Perfil «Supuestos del Ageing Report 2024»** (en «Guardados» → «Supuestos de otros»): población EUROPOP2023, senda de edad y años de más sin pensión extra. Productividad y empleo son los del Ageing Report, que ya son los de partida.

| Gasto bruto, % del PIB | Media 2022–2050 | 2030 | 2040 | 2050 | 2060 | 2070 |
|---|---|---|---|---|---|---|
| Perfil | 14,53 | 13,79 | 14,94 | 16,34 | 16,00 | 15,52 |
| Ageing Report actualizado | 14,62 | 13,55 | 15,33 | 16,34 | 15,94 | 15,80 |

- **Lo que coincide:** 2050 y 2060.
- **Lo que no:** el perfil va 0,2 puntos por encima en 2030 y 0,4 por debajo en 2040.
- **Por qué:** el perfil parte de 2026 con el gasto y los pensionistas observados, y el Ageing Report de su base de 2022.
- **Prueba:** `tests/reference-profiles.test.mjs` lo mantiene a 0,1 puntos o menos de 14,6 y 16,3, las cifras que publica la AIReF para la regla.

El perfil de la AIReF no cambia: sigue con premio.

## 24/11/2026 · «Subida anual de las pensiones»: puntos frente al IPC de verdad

**Fallo.** El ajuste dice «puntos frente a los precios», pero escribía una subida nominal fija: 2 % más el valor (modo 'manual'). Con la inflación de partida (2 %) daba igual. Con otra inflación, no: con un 3 % y −1, las pensiones perdían 2 puntos al año, no 1.

**Corrección.** Nuevo modo `'cpi-points'`: la subida es el IPC del año anterior (con su suelo de 0) más los puntos del ajuste, sea cual sea la inflación (`src/current-policy-v2.js`). Es lo que escribe la consola desde ahora.
- **Escenarios antiguos:** el modo 'manual' sigue existiendo, así que un escenario guardado con él da lo mismo que antes. La consola lo muestra frente a la inflación de ese escenario, y al tocar la casilla pasa a puntos.
- **Etiqueta del escenario:** también mide frente a la inflación del escenario, no frente al 2 %.

**Comprobación.**
- **Por defecto no cambia nada:** el modo por defecto sigue siendo 'cpi' y los hashes de identidad no cambian.
- **Prueba nueva:** en `tests/current-policy-choice-v2.test.js`, con −1 punto, la pensión pierde exactamente un punto al año frente a los precios con inflación del 2 %, 3 % o 5 %.
- **Consola:** −1 se guarda como 'cpi-points' −0,01.

## 24/11/2026 · Cuánto sobrestima la edad congelada

**Pregunta.** La primera pensión es la tasa de sustitución de las altas del Ageing Report, que ya cuenta con su edad de salida, cada vez más alta. Con la edad congelada (el defecto), el motor da esa tasa a quien se jubila hasta 1,37 años antes, con una carrera más corta. ¿Cuánto pesa?

**Medición** (copia del motor fuera del proyecto; nada cambia en `src/`). Para las generaciones que alcanza la senda, la pensión baja por los años que no trabajan frente al Ageing Report, de dos formas. Es una cota baja: solo toca lo que se devenga desde 2027, no el derecho anterior.

| Edad congelada | Media 2022–2050 | 2040 | 2050 | 2070 | Pensión/salario 2050 | Deuda 2070 | Se rompe |
|---|---|---|---|---|---|---|---|
| Como hoy | 14,59 | 15,23 | 16,00 | 15,56 | 61,5 % | 277 % | 2042 |
| −1/43 por año no trabajado | 14,57 | 15,20 | 15,90 | 15,30 | 61,0 % | 273 % | 2042 |
| −4 % por año (el premio, al revés) | 14,55 | 15,17 | 15,83 | 15,09 | 60,7 % | 269 % | 2042 |

**Lectura.** El efecto es pequeño hasta 2050 (0,1–0,2 puntos) y crece después (0,3–0,5 puntos en 2070). La deuda de 2070 baja de 4 a 8 puntos y el año en que se rompe no cambia.

**Propuesta.** No cambiar la metodología ahora por esto solo. Merece entrar en la próxima versión de la metodología, junto con lo que se acumule. Hasta entonces, queda como sesgo declarado: con la edad congelada, el gasto de 2070 puede estar sobrestimado en torno a 0,3–0,5 puntos.

## 24/11/2026 · Los perfiles en el contraste y en los gráficos

- **Contraste** (`scripts/contrast-external.mjs`, apartado 2; página de metodología, «El mismo escenario con los supuestos del Ageing Report»): ya no ajusta las nuevas incorporaciones al empleo para imitar sus cotizantes. Usa el perfil «Supuestos del Ageing Report 2024» y lo pone junto al Ageing Report publicado y al actualizado como la regla. El resto del contraste no cambia.
  - **Resultado:** 16,3 % en 2050, como el actualizado, con los ocupados de 2070 en el mismo 92,4 (2026 = 100).
- **Gráficos:** los dos perfiles aparecen junto a los escenarios guardados y se añaden a un gráfico marcándolos. Se calculan una vez por visita, porque no dependen del escenario abierto.

## 24/11/2026 · La sensibilidad «edad constante» del Ageing Report, con la senda

**Cambio.** En el contraste (apartado 3, página de metodología), la fila del Ageing Report «Constant retirement age» (ESb:38) ya no se compara subiendo `retirementAge` uno o dos años, que es otra pregunta y con el signo contrario. Ahora se compara con el mismo interruptor: senda de edad apagada frente a encendida, con los años de más sin pensión extra, como en el Ageing Report. Se mide de dos formas: con la población del simulador y con el perfil del Ageing Report.

Cambio del gasto en pensiones, puntos de PIB:

| | 2040 | 2050 | 2070 |
|---|---|---|---|
| Ageing Report: edad constante frente a su línea base | 2,89 | 2,57 | 2,13 |
| Simulador: senda apagada frente a encendida (EUROPOP2025) | 0,90 | 0,74 | 0,71 |
| Lo mismo con el perfil del Ageing Report (EUROPOP2023) | 1,03 | 0,83 | 0,68 |

**Lectura: el simulador recoge un tercio del efecto del Ageing Report.**
- **El canal que falta, casi seguro:** en el simulador, el empleo es el del Ageing Report sea cual sea la edad. Apagar la senda deja los mismos ocupados y el mismo PIB, y solo cambia cuántos cobran. En el escenario del Ageing Report, jubilarse antes también quita ocupados mayores, y con ellos PIB, lo que sube la ratio de gasto.
- **Sin medir:** cuánto del resto se explica así.
- **Consecuencia:** con la senda apagada (el defecto), el simulador puede quedarse corto en lo que cuesta no retrasar la jubilación.

**Comprobación.** El resto del contraste no cambia; las demás sensibilidades se miden frente al escenario base, como antes.

## 24/11/2026 · Por qué el simulador recoge solo parte de la «edad constante»: el empleo, y una incoherencia del defecto

**Dos correcciones de la comparación** (anexo del Ageing Report, hoja ESa, fila 55, y hoja ESb, filas 34 y 38, O):
- **El año de referencia.** El escenario «Constant retirement age» del Ageing Report fija la edad de salida en la de 2022 (64,0), y su línea base la sube 2,4 años hasta 2040 (66,4). La senda del simulador solo añade los 1,37 posteriores a 2026: lo de 2022–2026 ya está en el perfil observado. Se corrige la etiqueta del contraste, que decía «1,4 años».
- **El canal del empleo.** El propio Ageing Report lo publica aparte: 10 puntos más de empleo de los trabajadores mayores bajan el gasto 1,45 puntos de PIB en 2050 (ESb:34).

**Medición** (copia del motor fuera del proyecto). En el motor, con la senda apagada, las entradas de jóvenes se ajustan para que el empleo total siga siendo el del Ageing Report, aunque la gente se jubile antes. El «empleo coherente» usa las entradas de la senda, de modo que jubilarse antes quita ocupados mayores. Gasto en pensiones, % del PIB, y diferencia con la senda encendida (sin pensión extra):

| | 2030 | 2040 | 2050 | 2070 | Ocupados 2040 | Deuda 2070 | Se rompe |
|---|---|---|---|---|---|---|---|
| EUROPOP2025, senda encendida | 13,59 | 14,32 | 15,27 | 14,85 | 24,2 M | 244 % | 2045 |
| EUROPOP2025, senda apagada, empleo fijo (**el defecto**) | 13,87 (+0,28) | 15,23 (+0,90) | 16,00 (+0,74) | 15,56 (+0,71) | 24,2 M | 277 % | 2042 |
| EUROPOP2025, senda apagada, empleo coherente | 13,96 (+0,37) | 15,60 (+1,27) | 16,37 (+1,11) | 15,30 (+0,45) | 23,5 M | 290 % | 2040 |
| Perfil del Ageing Report (EUROPOP2023), senda encendida | 13,79 | 14,94 | 16,34 | 15,52 | 23,0 M | 293 % | 2042 |
| Lo mismo, senda apagada, empleo fijo | 14,08 (+0,29) | 15,97 (+1,03) | 17,17 (+0,83) | 16,20 (+0,68) | 23,0 M | 327 % | 2040 |
| Lo mismo, senda apagada, empleo coherente | 14,19 (+0,40) | 16,48 (+1,54) | 17,70 (+1,36) | 15,96 (+0,43) | 22,2 M | 339 % | 2039 |

**Lectura:**
- **Con empleo coherente, el efecto crece a la mitad más.** Escalado a los 2,4 años del Ageing Report (×1,75), el perfil da 2,7 puntos en 2040 y 2,4 en 2050, frente a sus 2,89 y 2,57. La diferencia que quedaba era el empleo y el año de referencia. En 2070 el simulador sigue por debajo (0,8 frente a 2,1), sin explicar.
- **El defecto mezcla dos supuestos.** Las jubilaciones siguen las edades de 2026, congeladas. Los ocupados son los del Ageing Report, que cuenta con jubilaciones cada vez más tardías: el motor rellena con más entradas de jóvenes. Si la gente sigue jubilándose a las edades de 2026, habría un 3 % menos de ocupados en 2040, el gasto de 2050 sería 0,37 puntos mayor, la deuda de 2070 13 puntos mayor y se rompería en 2040, no en 2042.
- **Sesgo opuesto, más pequeño:** la sobrestimación de la pensión con la edad congelada (entrada anterior, 0,1–0,2 puntos en 2050). En neto, el defecto se queda corto.

**Decisión pendiente del autor**, porque mueve los resultados por defecto y pide nueva metodología:
- **(a) Edad congelada coherente:** quien se jubila antes deja de trabajar, sin relleno.
- **(b) Senda encendida por defecto:** la edad del Ageing Report y la AIReF, coherente con su empleo y su pensión de entrada.
- **(c) Dejarlo como está**, declarado como sesgo.

## 24/11/2026 · Metodología 1.66.0: edad congelada con empleo coherente

**Decisión del autor:** «Edad congelada coherente». Se mantiene que, por defecto, la gente se sigue jubilando a las edades de 2026, pero se quita el relleno de empleo.

**Regla nueva** (`src/current-cohorts-v10.js`, `buildReferenceEntrants`, `frozenEntrants`, `entrantCohorts`). Las entradas al empleo se fijan una sola vez, con la senda del Ageing Report: son las personas, por edad y sexo, que dan su empleo si la gente se jubila tan tarde como él prevé.
- **Con la senda encendida:** se usan tal cual. Los resultados son los mismos bit a bit que en la 1.65, comprobado con la senda y con los dos perfiles.
- **Con la senda apagada (el defecto):** entran las mismas personas, repartidas con las edades de jubilación de 2026. Quien se jubila antes deja de trabajar y nadie lo sustituye.
- **Antes:** había unas entradas propias de la edad congelada, con más jóvenes para llegar al empleo del Ageing Report.

**Con las reglas de hoy** (1.65 → 1.66):

| | 1.65 | 1.66 |
|---|---|---|
| Ocupados 2040 | 24,2 M | 23,5 M |
| Gasto medio 2022–2050 | 14,59 % | 14,84 % |
| Gasto 2050 | 16,00 % | 16,42 % |
| Gasto 2070 | 15,56 % | 15,89 % |
| Deuda 2070 | 277 % | 299 % |
| Se rompe | 2042 | 2040 |
| Pensión frente al salario 2050 | 61,5 % | 61,5 % |

- **El freno de 2023:** la media bruta pasa a 14,84 % y la neta a 13,24 %, aún bajo el tope de 13,3 %, así que no hay recargo por defecto.
- **Frente a la AIReF:** el simulador gasta ahora algo más (14,84 frente a 14,6 de media). Su edad sube un año y la del simulador no.

**Versiones y archivos cambiados:**
- **Versiones:** metodología `common-fund-1.66.0` y aplicación 1.66.0. El estado guardado no cambia, porque no hay claves nuevas.
- **Referencias de las pruebas:** `tests/fixtures/engine-reference-1.66.0.json` sustituye a la de la 1.65.0 (las cifras de pensiones_lab_2 1.64.0, que siguen en git), y los hashes de identidad se regeneraron.
- **Pruebas con años del defecto:** round-13 (riesgo alto sostenido desde 2040, rescate 2041, quita 2044; cuentas nocionales, 2042) y el recargo del caso de presión (≈ 0,0057).
- **Textos:** el contraste externo se regeneró. Se actualizaron los supuestos «Edad de jubilación», «Población y empleo» e «Impuestos sin modelo propio» (299 → 245 %; 301 → 234 %; 3,9 % del PIB en 2070), y el modelo 1.10.

## 24/11/2026 · La deuda frente a la AIReF: es el saldo primario

**Pregunta.** La AIReF da una deuda del 123 % del PIB en 2050 (Estudio 1/2026, gráfico 2 y págs. 70–71; escenario a políticas constantes, sin reglas fiscales). El simulador 1.66, con las reglas de hoy, da un 152,6 %. ¿De dónde salen esos 30 puntos?

**Cifras de la AIReF** (O, Estudio 1/2026):
- **Deuda:** 101 % (2025) → 95 (2030) → 94 (2035) → 99 (2040) → 123 (2050).
- **Saldo primario:** 0,0 % (2025) → −2,1 % (2050); saldo total, −2,4 → −6,5.
- **Intereses:** 2,4 → 4,4 % del PIB; tipo implícito, 2,7 → 3,8 %.
- **Recursos:** 42,1 → 43,3 (2030) → 45,0 % (2050). El IRPF aporta +1,3 puntos, Sociedades +0,3 y las cotizaciones +0,4; la imposición indirecta, −0,1.
- **Empleos:** 44,5 → 45,7 (2030) → 51,6 % (2050). Hasta 2030 siguen la senda del Plan Fiscal y Estructural (PFEMP).

**Simulador 1.66**, reglas de hoy (% del PIB):

| | 2026 | 2030 | 2040 | 2050 |
|---|---|---|---|---|
| Deuda | 97,8 | 96,9 | 114,4 | 152,6 |
| Ingresos | 42,9 | 43,2 | 43,6 | 43,7 |
| Gastos | 45,3 | 46,8 | 50,3 | 53,5 |
| Intereses | 2,4 | 2,8 | 3,9 | 5,7 |
| Saldo primario | 0,0 | −0,8 | −2,8 | −4,1 |
| Pensiones | 13,0 | 14,0 | 15,6 | 16,4 |

**Identidad de la deuda** (crecimiento nominal e intereses del simulador; se cambia solo el saldo primario):

| Saldo primario | 2030 | 2040 | 2050 |
|---|---|---|---|
| El del simulador | 97 | 114 | 153 |
| El de la AIReF, lineal de 0 a −2,1 | 96 | 104 | **123** |
| El de la AIReF con superávit hacia 2030 | 94 | 95 | 111 |

Con el saldo primario de la AIReF, las cuentas del simulador dan su 123 %. El crecimiento y los intereses del simulador son compatibles con los suyos: la diferencia es toda del saldo primario, unos 2 puntos de PIB en 2050.

**De dónde sale el saldo primario:**
- **Pensiones:** iguales (16,4 % en 2050 los dos).
- **Ingresos, unos −1,2 puntos en 2050.** El IRPF sube igual que en la AIReF (+1,3 puntos de 2030 a 2050, por la progresividad), así que no es eso.
  - Los impuestos sin modelo propio, fijos en euros de 2026, pierden 0,8 puntos (de 5,2 a 4,4 %).
  - Sociedades se queda en el 3,1 % (la AIReF, +0,3).
  - Las cotizaciones apenas suben (la AIReF, +0,4).
- **Gasto primario sin pensiones, ≈ +0,6 a +0,9 puntos.** Sobre todo desde el principio: en 2030 el simulador gasta 0,9 puntos más (44,0 frente a unos 43,1). La AIReF aplica hasta 2030 la senda de gasto del plan fiscal acordado con Bruselas; el simulador mantiene las políticas de hoy.

**Lectura.** No hay error en ninguno de los dos. El simulador es más pesimista por tres supuestos:
- impuestos sin modelo propio fijos en euros (ya se puede elegir que sigan al PIB: la deuda de 2070 pasa del 299 % al 245 %);
- ni Sociedades ni cotizaciones suben su peso;
- no se aplica el ajuste de gasto del plan fiscal hasta 2030.

Ninguno se cambia sin decisión del autor.

**Añadido al contraste** (24/11/2026). La comparación de deuda con la AIReF está ahora en `scripts/contrast-external.mjs` (apartado 5b, `airefDebt` en `data/external-contrast.json`) y en la página de metodología, en «AIReF: la deuda a largo plazo». Muestra sus cifras publicadas junto a las del simulador y la identidad con su saldo primario: 123,9 % en 2050, frente a su 123 %.

## 24/11/2026 · Los coeficientes de la regla de reparto, en Supuestos

Los coeficientes 0,14 / 0,11 / 0,08 / 0,06 / 0,52 (`src/shared/budget-share-rule.js`) ya estaban declarados como supuesto en el código y aquí (22/11), pero no en la lista de Supuestos de la página de metodología. Se añade la entrada «Parte de una medida fiscal que va a pensiones» (grupo Presupuesto, tipo S, sin fuente conocida), enlazada a los ajustes de los recargos y a «Parte de los demás ingresos que va a pensiones».

**Comprobado:** solo mueven el reparto de la cuenta, no la deuda ni el veredicto. Subir 3 puntos la parte de pensiones deja la deuda de 2070 en el mismo 298,5 % y baja lo que falta para pensiones en 2050 del 3,6 % al 2,6 % del PIB.

## 24/11/2026 · Las cotizaciones frente a la AIReF: las bases máximas aportan la mitad

**Pregunta.** La AIReF da +0,4 puntos de PIB de cotizaciones entre 2030 y 2050, «influidas por las medidas adoptadas» (Estudio 1/2026, pág. 62). En el simulador, con las reglas de hoy, suben +0,06. ¿Por qué?

**Primero, una pista falsa.** Con 0,35 puntos menos de productividad y la edad congelada, las cotizaciones suben +0,36, como en la AIReF. No es por las medidas, sino por el freno de 2023: con ese gasto se pasa del tope y entra el recargo del MEI (0,87 puntos en 2050). Sin el freno, son +0,11.

**Lo que modela el motor:**
- **MEI:** fijo desde 2029, así que no explica nada después de 2030.
- **Bases máximas:** +1,2 puntos sobre la revalorización hasta 2050 (`data/pension-policy-2026.js`).
- **Cuota de solidaridad:** sube hasta 2045.
- **Cómo:** las dos últimas actúan sobre la distribución de salarios por centiles de 2024 (`salaryBaseMasses`, `src/current-policy-v5.js`).

**Medición** (copia del motor fuera del proyecto; freno apagado; cada medida apagada de una en una). Cotizaciones, % del PIB:

| | 2030 | 2040 | 2050 | Media 2026–2050 | Aporte medio |
|---|---|---|---|---|---|
| Con las dos medidas | 9,21 | 9,28 | 9,27 | 9,27 | |
| Sin la subida de las bases máximas | 9,16 | 9,13 | 8,98 | 9,14 | **0,135** (AIReF: 0,3) |
| Sin la subida de la cuota de solidaridad | 9,18 | 9,17 | 9,10 | 9,18 | **0,09** (AIReF: 0,1) |

Con la productividad de la AIReF los aportes casi no cambian (0,12 y 0,08). La AIReF da medias de 2022–2050 (cuadro 1), que pesan años tempranos con poco efecto, así que su cifra comparable desde 2026 sería algo mayor.

**Lectura.**
- **La solidaridad cuadra.**
- **Las bases máximas aportan en el simulador la mitad que en la AIReF.**
  - **Causa probable, sin comprobar:** el motor usa la media de cada centil de salarios y no la dispersión dentro de cada uno. En el centil más alto, donde está casi todo lo que supera la base máxima, eso puede quedarse corto.
  - **Peso:** de las 0,4 décimas de la AIReF, unas 0,15–0,2 serían de aquí. Es una parte de los 1,2 puntos de ingresos que separan la deuda de 2050 (`docs/DECISIONES.md`, «La deuda frente a la AIReF»).

**Propuesta, sin hacer:** revisar la cola alta de la distribución de salarios (centil 100 de la AEAT o MCVL) antes de tocar nada. Cambiarla movería todos los resultados y pediría nueva metodología.

## 24/11/2026 · Revisión de la cola alta de salarios: la hipótesis no se sostiene

**Lo que se revisó.** La distribución de salarios del motor es el módulo de salarios de la AEAT de 2024: 100 centiles, 14,19 millones de asalariados, salario anualizado a 360 días. La fuente y su SHA-256 están en `pensiones_lab_2/data/contribution-bases-v5-research.json`.
- **Base máxima de 2026:** 61.214 € al año. La superan 8 centiles, con un 7,2 % de la masa salarial.
- **Lo que vale usar medias:** para los centiles que quedan enteros por encima o por debajo de la base máxima, la media da la cuenta exacta, porque lo que se cotiza crece en línea recta con el salario. Solo hay error en el centil que la base atraviesa, y es pequeño.
- **Conclusión:** la dispersión dentro del centil más alto no cambia nada, porque está entero por encima. La causa propuesta en la nota anterior no es.

**La comparación era la que fallaba.** La AIReF dice que la subida de las bases máximas «ha incrementado la recaudación hasta el momento en dos décimas de PIB» y que en promedio de 2022–2050 serán tres (Estudio 1/2026, pág. 19). Esas dos décimas ya están en las cotizaciones observadas de 2026, el punto de partida del simulador. La medición del simulador solo apaga lo que viene después de 2026. Comparado igual con igual, su aporte (0,29 puntos en 2050 sobre lo de 2026) es coherente con el de la AIReF. La solidaridad también: su perfil crece hasta algo más de una décima en 2045.

**Lo que sí falta: la reforma de los autónomos (RETA).**
- **En la AIReF:** cotizar por rendimientos reales aporta tres décimas de PIB de media en 2022–2050, con el efecto pleno desde 2032 (págs. 20–21). Además, la base máxima pasa a afectarles a ellos también.
- **En el simulador:** las bases del RETA siguen a los salarios (`selfEmployedBaseMode` = 'payroll-proxy', `src/current-policy-v6.js`), sin el despliegue de la reforma.
- **Peso:** probablemente una parte de las 0,4 décimas que las cotizaciones ganan en la AIReF de 2030 a 2050.
- **Lo que no se sabe:** qué parte ya está en 2026.

**Propuesta, sin hacer:** buscar cuánto de la reforma del RETA queda por desplegar desde 2026 (regularizaciones de 2023 y 2024, calendario de tramos hasta 2032) antes de modelarla. Corrige la nota anterior: la cola alta de salarios no es la causa.

## 24/11/2026 · La reforma de los autónomos (RETA): lo que queda por desplegar

**Lo que dice la AIReF** (O, Estudio 1/2026, págs. 20–21). Los ingresos de cotizar por rendimientos reales llegan en tres momentos:
1. **2024:** unos 300 M€ más que con la estructura de bases de 2022, permanentes.
2. **2026:** los autónomos societarios y familiares cotizan por la base mínima del régimen general (1.424 €) en vez de la transitoria de 1.000 €. Casi una décima de PIB, permanente.
3. **2032:** cotizar por los rendimientos, con base mínima y máxima. Cinco décimas de PIB desde 2032, *incluidas las dos anteriores*; tres décimas de media en 2022–2050.

**Lo que no está decidido** (prensa de oct. 2025–oct. 2026, sin norma en el BOE para 2027–2031):
- La ley solo fija que desde 2032 se cotiza por rendimientos reales. El periodo transitorio de 2027 a 2031 está por concretar, como dice la propia AIReF.
- La propuesta del Ministerio de octubre de 2025 subía las cuotas en 2026–2028 y después de forma lineal hasta 2031; el Gobierno la retiró en parte.
- Un análisis de BBVA (octubre de 2026) ve probable que las bases de 2027 se queden como las de 2026.

**En el simulador.** Las cotizaciones observadas de 2026 ya recogen los pasos 1 y 2: las bases del RETA del punto de partida son las de ese año (`data/current-spain-v8.js`, TGSS enero–agosto de 2026). Desde ahí, siguen a los salarios (`selfEmployedBaseMode` = 'payroll-proxy'). Falta el paso 3: unas **0,38 décimas de PIB** (0,5 menos lo ya recogido), si se despliega como estima la AIReF.

**Peso estimado** (identidad de la deuda del simulador; reglas de hoy, rampa lineal de 2027 a 2032 y 0,38 puntos desde entonces). Es una cota baja, porque no cuenta los intereses más bajos de una deuda menor:

| Deuda, % del PIB | 2032 | 2040 | 2050 | 2070 |
|---|---|---|---|---|
| Sin la reforma pendiente | 99,3 | 114,4 | 152,6 | 298,5 |
| Con ella | 98,0 | 110,1 | 144,4 | 279,3 |

**Decisión pendiente del autor:**
- **(a) Como opción, apagada por defecto.** El perfil de la AIReF la enciende, porque ella la cuenta. Sin nueva metodología.
- **(b) Encendida por defecto,** porque es la ley vigente desde 2032, aunque sin tablas. Pide la metodología 1.67.

## 24/11/2026 · La reforma pendiente del RETA, como opción

**Decisión del autor:** «Opción, perfil AIReF».

**Ajuste nuevo.** `retaReform2032`, «Los autónomos cotizan por sus ingresos reales desde 2032» (pestaña «Los ingresos»), apagado por defecto.
- **Qué hace:** suma al tipo protegido lo que falta de la reforma, unas 0,38 décimas de PIB, en línea recta de 2027 a 2032. Lo hace como un tipo sobre la masa salarial, así que mantiene ese peso mientras la masa salarial mantenga el suyo.
- **Qué no hace:** es solo recaudación, como la cuenta la AIReF, y no crea derechos.
- **Código:** `src/current-policy-v7.js` (`RETA_REFORM`, `retaReformShare`).

**Con las reglas de hoy:**

| | Apagado | Encendido |
|---|---|---|
| Cotizaciones 2032, % del PIB | 9,29 | 9,67 |
| Deuda 2050 | 152,6 % | 145,0 % |
| Deuda 2070 | 298,5 % | 277,2 % |
| Se rompe | 2040 | 2042 |
| Gasto en pensiones 2050 | 16,42 % | 16,42 % |

**Comprobación.**
- **Apagado, nada cambia:** sin la clave, los hashes de identidad se reproducen exactos; se regeneraron con ella. Metodología 1.66.0, sin cambios.
- **Prueba nueva:** `tests/reta-reform.test.mjs`.
- **El perfil «Supuestos de la AIReF»** la enciende. Su gasto en pensiones no cambia, así que su prueba sigue igual.
- **Consola:** con el ajuste encendido sale «Se rompe en 2042» y una deuda del 145,0 % en 2050.
- **Supuestos:** entrada «Cotizaciones de los autónomos (RETA)».
- **Modelo:** `docs/modelo/02`, apartado 2.2.

## 24/11/2026 · La «edad constante» del Ageing Report: el hueco de 2070 era el freno de 2023

**Pregunta.** En la sensibilidad «Constant retirement age» (ESb:38), el simulador quedaba cerca del Ageing Report en 2040 y 2050, escalado a sus 2,4 años, pero lejos en 2070: 0,8 puntos frente a 2,1. ¿Por qué solo en 2070?

**Medición** (copia del motor fuera del proyecto, con una clave de prueba que baja el perfil de edades congelado 1,03 años a quienes cumplen 65 desde 2027; así se jubilan a las edades de 2022, como en el escenario del Ageing Report). Perfil del Ageing Report (EUROPOP2023); diferencia de gasto en pensiones frente a la senda encendida sin pensión extra, puntos de PIB:

| | 2030 | 2040 | 2045 | 2050 | 2055 | 2060 | 2070 |
|---|---|---|---|---|---|---|---|
| Ageing Report, edad constante (ESb:38) | 1,26 | 2,89 | 2,97 | 2,57 | 2,25 | 2,10 | 2,13 |
| Simulador, edades de 2022, reglas de hoy | 0,90 | 2,82 | 2,77 | 2,25 | 1,53 | 1,40 | 1,45 |
| Simulador, edades de 2022, sin el freno de 2023 | 0,87 | 2,43 | 2,37 | 1,85 | 1,60 | 1,49 | 1,56 |

**Qué pasaba:**
- **El freno de 2023 inflaba el efecto hasta 2050.** Con el perfil del Ageing Report y la edad congelada, el gasto neto pasa del tope y sube el MEI. Con la respuesta de Laffer completa (encendida por defecto), ese MEI más alto quita horas: −1 % con las edades de 2026 y −2,4 % con las de 2022. Menos horas son menos PIB, y la ratio de gasto sube. El MEI acaba en 2050: en 2051 vuelven las horas y el efecto cae de golpe. El Ageing Report no tiene esa reacción automática.
  - Se vio en los ocupados: por edades, la diferencia entre las dos corridas baja suave (−737, −714 y −695 miles en 2049, 2050 y 2051), pero los ocupados equivalentes, con horas, saltan de −925 a −695 miles en 2051.
  - Con la población del simulador (EUROPOP2025) el freno no salta, y esa fila del contraste no cambia.
- **El escalado por 1,75 no sustituye al experimento.** Con las edades de 2022 y sin el freno, el simulador recoge entre el 70 y el 84 % del efecto del Ageing Report, de forma pareja: no hay un hueco propio de 2070.
- **2030 queda más corto** porque la clave de prueba solo mueve a quienes cumplen 65 desde 2027; el Ageing Report ya retrasa a los de 2022–2026.

**Sin explicar: unos 0,6 puntos.** Sospecha, sin medir: la pensión. Jubilarse 1,03 años antes baja la pensión media de jubilación del simulador un 3,6 % en 2070 (unos 0,45 puntos), porque se cotiza menos. No se sabe si el Ageing Report la baja igual en su escenario.

**Cambio.** En el contraste (apartado 3), las dos variantes de la fila ESb:38 se miden con el freno apagado (`closingClause` 'off') en las dos corridas. Con el perfil del Ageing Report: 1,40 / 1,24 / 1,06 (antes 1,55 / 1,39 / 1,01). Con EUROPOP2025: 1,29 / 1,15 / 1,04, igual que antes. Ni el motor ni la metodología cambian.

**No se hizo:** llevar la variante con las edades de 2022 al contraste, que pide una clave nueva en el motor. Si se hace, la caché de perfiles de edad por generación (`exitProfiles`, `src/current-cohorts-v10.js`) debe guardarse por generación y subida: en la copia, guardarla solo por generación reutilizaba la senda.

## 24/11/2026 · La «edad constante» del Ageing Report: la pensión explica poco; se cierra como diferencia declarada

**Pregunta.** Sin el freno de 2023, el simulador recoge entre el 70 y el 84 % del efecto «Constant retirement age» (ESb:38). ¿Lo explica la pensión? Hoy cada año cotizado vale 1/43 de la pensión (`src/current-simulation-core-v10.js`, `paygAnnual`), así que jubilarse 1,03 años antes la rebaja un 2,4 %.

**Medición** (copia del motor fuera del proyecto, freno apagado, perfil del Ageing Report). Las generaciones que se jubilan a las edades de 2022 cobran la pensión entera aunque coticen menos años, el caso más favorable. Diferencia de gasto frente a la senda encendida, puntos de PIB:

| | 2040 | 2050 | 2060 | 2070 |
|---|---|---|---|---|
| Ageing Report (ESb:38) | 2,89 | 2,57 | 2,10 | 2,13 |
| Edades de 2022 | 2,43 | 1,85 | 1,49 | 1,56 |
| Edades de 2022, con la pensión entera | 2,47 | 1,95 | 1,64 | 1,79 |

Con la población del simulador (EUROPOP2025), lo mismo: 1,54 → 1,76 en 2070.

**Lectura:**
- **La pensión explica poco:** como mucho 0,04 puntos en 2040, 0,10 en 2050 y 0,23 en 2070.
- **Ese máximo seguramente sobra.** Con la ley, jubilarse antes de la edad ordinaria lleva coeficientes reductores (LGSS art. 208). No es probable que el Ageing Report mantenga la pensión entera en su escenario.
- **Quedan entre 0,3 y 0,6 puntos sin explicar.** El candidato más probable es su modelo de empleo, que reparte la salida entre los 55 y los 74 años. No se puede comprobar: para este escenario, su anexo solo publica el gasto, sin cotizantes ni pensionistas.

**Decisión del autor: se cierra como diferencia declarada.** El simulador recoge entre el 70 y el 85 % del efecto del Ageing Report. La parte de la pensión está medida y es pequeña; el resto no se puede comprobar con lo que publica. Sin cambios en el motor ni en el contraste.

## 24/11/2026 · Metodología 1.67.0: los impuestos sin modelo propio crecen con el PIB, y el devengo con la edad congelada

**Decisión del autor:** «Con el PIB (1.67)».

**Por qué.** Son unos 57.000 M€ en 2026, el 3,2 % del PIB: patrimonio, transmisiones, tasas y otros. El motor no tiene una base propia para ellos. Hasta la 1.66 se quedaban fijos en euros de 2026, así que su peso caía con el PIB real: al 2,2 % en 2050 y al 1,8 % en 2070. Era un recorte de impuestos implícito que nadie había decidido.
- **Fuente (O):** AIReF, *Opinión sobre la sostenibilidad de las AA. PP. a largo plazo* (31/03/2025), cuadro 8, págs. 92–93. Elasticidad al PIB nominal, sin medidas, media 2030–2070: «Resto», 1,00 (17 % de los recursos); impuestos especiales, 1,00; IVA, 0,98; IRPF, 1,14; Sociedades, 1,12; cotizaciones, 1,02.
- La AIReF añade que los gobiernos actualizan los impuestos que se quedan obsoletos, como los especiales.
- Era una de las causas de que la deuda del simulador se separase de la suya (entrada «La deuda frente a la AIReF»: −0,8 puntos de ingresos en 2050).

**Cambio.** `unmodeledTaxesFollowGDP` pasa de 0 a 1 por defecto (`src/config-current-v10.js`). El ajuste sigue en el capítulo 6: apagado, vuelven a quedarse fijos en euros.

**Segundo cambio, en la misma versión: el devengo con la edad congelada** (decisión del autor, «Sí, en la 1.67»). Es el sesgo medido en «Cuánto sobrestima la edad congelada». La primera pensión usa la tasa de altas del Ageing Report, que cuenta con su edad de salida, más alta. Con la edad congelada, el motor la daba entera a quien se jubila antes y trabaja menos años.
- **Regla nueva** (`paygAccrualYears`, `src/current-cohorts-v10.js`): sin la senda, cada año trabajado vale 1/(43 + R), con R lo que la senda retrasaría a esa generación (0 para quien cumple 65 hasta 2026; 1,37 desde 2040). Es el valor de un año corriente (S); no supone jubilación anticipada ni sus coeficientes. Solo toca lo devengado desde 2027, así que es una cota baja.
- **Con la senda encendida, nada cambia.**

**Con las reglas de hoy:**

| | 1.66 | 1.67, solo impuestos | 1.67 |
|---|---|---|---|
| Se rompe | 2040 | 2042 | 2042 |
| Deuda 2050 | 152,6 % | 139,5 % | 138,9 % |
| Deuda 2070 | 298,5 % | 245,1 % | 240,8 % |
| Gasto en pensiones 2050 | 16,42 % | 16,42 % | 16,32 % |
| Gasto en pensiones 2070 | 15,89 % | 15,89 % | 15,62 % |
| Pensión frente al salario 2050 | 61,5 % | 61,5 % | 61,1 % |
| Gasto medio 2022–2050 (freno de 2023) | 14,84 % | 14,84 % | 14,81 % |

- **El freno de 2023:** media neta 13,21 %, bajo el tope de 13,3 %. Sin recargo por defecto.
- **Con la senda de edad encendida:** se rompe en 2047 y la deuda de 2070 es del 207 %.
- **Con productividad +1 % y salarios planos:** deuda de 2070 del 231 % (298 % con los impuestos fijos).
- **Frente a la AIReF:** la deuda de 2050 baja de 152,6 a 138,9 %, frente a su 123 %.
- **Las entradas siguientes de este día** («Sociedades y cotizaciones», «La deuda frente a la AIReF: la diferencia se abre antes de 2030») se midieron con la 1.67 sin el devengo (deuda de 2050, 139,5 %). Sus conclusiones no cambian: el gasto en pensiones de 2030 baja solo 0,01 puntos.
- **La fila «edad constante» del contraste** baja con el devengo, porque jubilarse antes ya cuesta pensión: 1,37 / 1,13 / 0,78 puntos con el perfil del Ageing Report (antes 1,40 / 1,24 / 1,06), frente a sus 2,89 / 2,57 / 2,13. Coherente con lo medido en «la pensión explica poco»: el Ageing Report seguramente también rebaja la pensión de quien se jubila antes.

**Estado guardado 33.** Todo escenario guardado antes pasa a 1 (`moveUnmodeledTaxesWithGDP`, `src/risk-state-migration.js`), como en la 1.54, la 1.56 y la 1.59. La clave llegó el 22/11 con 0 por defecto y sin estado nuevo, así que un 0 guardado antes no se distingue de un defecto. Desde el estado 33, un 0 es una elección y se conserva.

**Versiones y archivos cambiados:**
- **Versiones:** metodología `common-fund-1.67.0`, aplicación 1.67.0, estado 33.
- **Referencias de las pruebas:** `tests/fixtures/engine-reference-1.67.0.json` sustituye a la de la 1.66.0, y los hashes de identidad se regeneraron.
- **Pruebas con años del defecto:** round-13 (riesgo alto sostenido desde 2042, rescate 2043, quita 2046; sin rescate, impago 2044; cuentas nocionales, primer problema 2047), `tests/unmodeled-taxes-choice.test.mjs` (defecto 1 y migración del estado) y `tests/retirement-exit-path.test.mjs` (el devengo sin la senda).
- **Textos:** supuestos «Impuestos sin modelo propio» y «Edad de jubilación», ayuda del ajuste, lectura de la deuda frente a la AIReF en la página de metodología y modelo (01, 1.10, con las referencias de línea movidas; 02, `R0`). El contraste externo se regeneró.

## 24/11/2026 · Sociedades y cotizaciones frente a la AIReF: los ingresos ya cuadran

**Pregunta.** La entrada «La deuda frente a la AIReF» señalaba que ni Sociedades ni las cotizaciones ganan peso en el simulador. ¿Cuánto pesa eso con la 1.67?

**Ingresos y gasto primario, % del PIB** (simulador 1.67 con las reglas de hoy; AIReF, Estudio 1/2026, págs. 60–62 y gráfico 19, interpolada entre 2025, 2030 y 2050; su gasto primario es el total menos los intereses):

| | 2030 | 2040 | 2050 |
|---|---|---|---|
| Ingresos, simulador | 43,4 | 44,2 | 44,7 |
| Ingresos, AIReF | 43,3 | 44,2 | 45,0 |
| Gasto primario, simulador | 44,0 | 46,4 | 47,8 |
| Gasto primario, AIReF | 43,1 | 45,2 | 47,2 |

**Identidad de la deuda** (crecimiento nominal e intereses del simulador; deuda de 2050): 139,5 % la del simulador; 140,2 % con los ingresos de la AIReF; 122,5 % con su gasto primario; 123,1 % con los dos. Su publicada: 123 %.

**Por partidas** (cambio de 2025–2026 a 2050):
- **Sociedades:** el simulador lo deja en el 3,1 % del PIB, porque su base es el excedente bruto y su peso no cambia. La AIReF lo lleva del 3,1 al 3,7 % (gráfico 18; elasticidad 1,12 al PIB nominal, Opinión 2025, cuadro 8). Con esa elasticidad desde 2026, el simulador llegaría al 3,41 % en 2050 y la deuda de 2050 bajaría unos 3 puntos.
- **Cotizaciones:** el simulador sube 0,22 puntos (0,60 con la reforma del RETA); la AIReF, 0,7. Lo explica la opción `retaReform2032`, ya encendida en el perfil de la AIReF.
- **El reparto es distinto, el total no.** El simulador recauda menos por Sociedades, IRPF y cotizaciones y más por el resto. Las dos fuentes no agrupan igual, así que la comparación partida a partida es poco fiable.

**Decisión del autor: sin cambios.** Subir Sociedades sin tocar lo demás pondría los ingresos totales por encima de los de la AIReF y contaría dos veces. La diferencia de deuda que queda es del gasto primario: +0,9 puntos en 2030, +1,2 en 2040 y +0,6 en 2050.

## 24/11/2026 · La deuda frente a la AIReF: la diferencia se abre antes de 2030 y se declara

**Pregunta.** Con la 1.67, la deuda de 2050 es del 139,5 %, frente al 123 % de la AIReF. ¿En qué años y en qué partidas se forma la diferencia?

**Gasto de la AIReF** (Estudio 1/2026, cuadro 12, pág. 65; % del PIB, 2025 / 2030 / 2050): pensiones 13,0 / 13,5 / 16,4; sanidad 6,5 / 6,6 / 7,9; cuidados de larga duración 0,8 / 0,9 / 1,6; educación 4,0 / 4,0 / 3,3; desempleo 1,4 / 1,2 / 1,3; no modelizado 16,4 / 16,7 / 16,7; intereses 2,4 / 2,8 / 4,4. Total, 44,5 / 45,7 / 51,6.

**Saldo primario, % del PIB:**

| | 2030 | 2050 | Cambio 2030–2050 |
|---|---|---|---|
| Simulador 1.67 | −0,60 | −3,10 | −2,50 |
| AIReF | +0,40 | −2,20 | −2,60 |

**Lectura:**
- **Desde 2030 van en paralelo.** Pensiones (+2,45 el simulador, +2,9 la AIReF), resto del gasto (+1,36 y +1,4) e ingresos (+1,3 y +1,7) cambian casi lo mismo. La distancia de 1 punto de saldo primario ya está en 2030 y se mantiene: es la que da los 16 puntos de deuda.
- **Entre 2026 y 2030:**
  - **Pensiones, +0,4:** 14,0 % del PIB en 2030 en el simulador; 13,55 % el Ageing Report actualizado como la regla, como la AIReF. Es la edad congelada, elección del autor (24/11): el Ageing Report y la AIReF suben la edad de salida 0,6 años hasta 2030.
  - **Ingresos, −0,5:** el simulador sube 0,5 puntos desde 2026; la AIReF, en torno a 1 desde 2025, sobre todo por el IRPF sin deflactar. La AIReF solo publica 2025, 2030 y 2050, así que no se puede comprobar año a año.
  - **Resto del gasto:** cambia casi igual.
- **Los niveles engañan.** El simulador arranca unos 0,6 puntos por encima de la AIReF en ingresos y en gasto (su 2026 observado frente a la AIReF de 2025, interpolada). Por eso, en niveles, los ingresos de 2050 parecen cuadrar y la diferencia parece toda del gasto (entrada anterior).
- **El FMI** (contraste, apartado 4) cuadra en ingresos, pero su gasto casi no sube hasta 2030 (+0,1 puntos, frente a +1,5 en el simulador). La AIReF y el FMI coinciden en que hasta 2030 hay contención; el simulador mantiene las políticas de hoy.

**Decisión del autor: se declara.** Es una diferencia de corto plazo. La mitad sale de la edad congelada, que es una elección del autor, y a largo plazo los dos van en paralelo. Sin cambios en el motor. La lectura de la deuda frente a la AIReF, en la página de metodología, lo dice. Queda como posible opción la senda de gasto del plan fiscal hasta 2030 (PFEMP).

## 24/11/2026 · El paquete de Sites con un solo comando

**Por qué.** El sitio publicado está en la 1.65. El script del paquete (`scripts/prepare-sites-package.mjs`) era de la primera entrega del 22/11: solo admitía `index.html`, así que fallaba con las cinco páginas de ahora. Además pedía compilar a mano y comprimir aparte.

**Cambio.** `npm run sites` hace todo en local:
- comprueba que no hay cambios sin commit, porque el inventario nombra el commit;
- compila aparte en `output/sites/pensioneslabs3-<versión>-<fecha>/dist`;
- exige las cinco páginas, el worker y el módulo de cálculo, y no admite archivos que no sean páginas, JS o CSS;
- comprueba cada referencia local: en las páginas, `src` y `href`; en los módulos, los módulos y estilos hermanos y las páginas que enlazan. Las rutas de fuentes que la metodología cita como texto («../../data/…js») no son recursos y no se comprueban;
- escribe `inventory.json` (commit, versión, metodología, estado guardado, calibración, huellas de fuentes y de archivos), `README-SITES.md` y `.openai/hosting.json` con la identidad del Site;
- hace el ZIP con el `tar` de Windows y su SHA-256.

No sube, no registra versión y no publica. Eso lo hace el autor con el flujo de Sites.

**Primer paquete:** `output/sites/pensioneslabs3-1.67.0-2026-11-24.zip`, 788.848 bytes, 21 archivos publicables (2.215.605 bytes), 65 referencias comprobadas, del commit `357a919`. SHA-256 `4DB0E0655DE03FAAFD96E936D6C436996F2A73A8F9F5E06A23F234A38E3A9138`. Servido en local, las cinco páginas abren sin errores y la consola calcula: «Se rompe en 2042», deuda de 2070 del 241 %.

**Segundo paquete, con la caché de sensibilidad y riesgo** (mismo día): `output/sites/pensioneslabs3-1.67.0-2026-11-24-cache.zip`, 790.621 bytes, 22 archivos publicables (2.218.924 bytes), 71 referencias comprobadas, del commit `47aa0bb`. SHA-256 `E7BF91470EA6A4172B26DB7EE92D0688E09128D74D90268AAE0CA965C13C3E04`. Servido en local, las cinco páginas abren, la consola calcula lo mismo y la segunda visita a sensibilidad sale en 2,6 s con la misma tabla. **Es el que hay que subir**; el primero queda sustituido.

## 24/11/2026 · Los resultados de sensibilidad y riesgo se guardan entre visitas

**Por qué.** Medido con el servidor de desarrollo y 8 workers en una máquina de 32 núcleos: una corrida del motor tarda 3–4,5 s. «Sensibilidad» lanza unas 40 corridas y tardaba 23,5 s en cada visita. «Riesgo» lanza 201 y tardaba unos 105 s por «Calcular». Solo había una caché en memoria dentro de cada página: al volver se calculaba todo otra vez. Con menos núcleos, que es lo normal, tarda bastante más.

**Cambio** (`src/shared/result-cache.js`):
- **Qué se guarda:** solo el resumen que muestra cada página, unos kilobytes en IndexedDB del navegador. En sensibilidad, las cuatro medidas de cada variante; en riesgo, los percentiles, las bandas y la corrida sin choques. Como mucho, los 40 últimos.
- **Cuándo se reutiliza:** solo si coinciden la página, la versión de la aplicación, la metodología, la calibración, el escenario canónico (`src/shared/sim-key.js`) y los parámetros de la página: en sensibilidad, los pasos de cada variante; en riesgo, el sistema, la volatilidad, las trayectorias, la semilla, las colas y la memoria. Una versión nueva o un escenario distinto no reutilizan nada.
- **En la página:** el estado dice «Resultado guardado el …, no se ha vuelto a calcular», y aparece «Recalcular».
- **Lo que no toca:** el motor, los resultados y el estado guardado de los escenarios. Es una caché: si se pierde (ventana privada, datos borrados), se calcula de nuevo.

**Comprobación.**
- `tests/result-cache.test.mjs`: la clave cambia con la página, el escenario, el sistema y los parámetros; coincide en escenarios equivalentes; sin IndexedDB, las lecturas fallan sin romper nada.
- **En el navegador:**
  - en sensibilidad, la segunda visita sale en menos de 3 s, con la misma tabla y el mismo gráfico; «Recalcular» calcula de nuevo y da lo mismo;
  - en riesgo, con 20 trayectorias, la segunda vez sale al instante con el mismo resumen y el mismo abanico, y otra semilla vuelve a calcular.

## 24/11/2026 · La AIReF hasta 2030 no supone contención: corrección, IRPF y plan fiscal

**Fuente nueva (O):** AIReF, *Informe de seguimiento 2026 del Plan Fiscal y Estructural de Medio Plazo 2025-2028* (Informe 24/26, 14/05/2026): cuadro 3 (gasto primario neto), cuadros 17, 19 y 20 (recursos y empleos sin PRTR, 2025–2030), págs. 6–7, 16, 22, 67–72. Leído, no guardado en `data/sources`.

**Corrección.** La entrada «La diferencia se abre antes de 2030» decía que la AIReF y el FMI coinciden en que hasta 2030 hay contención. Para la AIReF es falso. Su escenario a largo plazo, el de la deuda del 123 % en 2050, parte de su senda de medio plazo **a políticas constantes**: el gasto primario neto crece un 5 % al año en 2025–2028 (5,8 / 5,2 / 4,2 % en 2026–2028), frente al 3,4 % que compromete el plan (3,5 / 3,2 / 3,0 %). Cumplir el plan pediría un ajuste medio de 0,7 puntos de PIB al año entre 2026 y 2031 (pág. 22). La conclusión de aquella entrada (la diferencia es de corto plazo y se declara) se mantiene; su explicación cambia.

**2026–2030 frente a la AIReF**, % del PIB, sin PRTR (simulador 1.67, reglas de hoy):

| | 2026 | 2027 | 2028 | 2029 | 2030 |
|---|---|---|---|---|---|
| Ingresos, simulador | 42,9 | 43,1 | 43,2 | 43,3 | 43,4 |
| Ingresos, AIReF | 42,5 | 43,0 | 42,9 | 43,2 | 43,3 |
| Gasto, simulador | 45,3 | 45,7 | 46,0 | 46,4 | 46,8 |
| Gasto, AIReF | 45,0 | 45,2 | 45,2 | 45,5 | 45,7 |
| Saldo, simulador | −2,4 | −2,6 | −2,8 | −3,0 | −3,4 |
| Saldo, AIReF | −2,6 | −2,2 | −2,3 | −2,3 | −2,4 |

**Lectura:**
- **Ingresos:** el simulador sube 0,5 puntos y la AIReF 0,8. Hay más diferencia por partidas, pero se compensa:
  - el IRPF de la AIReF pasa del 9,9 al 10,8 % (+0,9), por salarios y progresividad en frío; el del simulador, del 9,55 al 9,82 % (+0,27);
  - la AIReF baja los impuestos especiales, los otros impuestos sobre la producción y el resto de recursos (unos −0,6 entre los tres); el simulador los mantiene.
  - De 2030 a 2050 los dos suben el IRPF lo mismo (+1,3). **Sin cambios:** subir solo el IRPF a corto plazo pondría los ingresos por encima de los de la AIReF.
- **Gasto:** el simulador sube 1,5 puntos y la AIReF 0,7. Los intereses suben igual (0,4 y 0,3). La diferencia es casi toda de pensiones: el simulador pasa del 13,03 al 13,96 % (+0,93); la AIReF, de unos 13,1 al 13,5 % (+0,4). Con la senda de edad encendida, el simulador sube 0,59. La edad congelada explica unos 0,35 puntos; el resto, unos 0,2, es gasto no explicado en pensiones y en otras partidas.
- **Plan fiscal (PFEMP):** no es lo que hace la AIReF, así que no explica la diferencia. Una opción «cumplir el plan» sería una política de consolidación, no una calibración. Se puede ensayar ya con los recortes de gasto por año de la consola. **No se añade al motor.**

## 24/11/2026 · El back-test, aplazado; su semilla ya existe

**Por qué no ahora.** El motor arranca en 2026 con lo observado (población, empleo, stock de pensiones, cuentas y deuda). Arrancarlo en un año pasado, por ejemplo 2015, pediría una calibración entera de ese año. El modelo retrospectivo de 1985 (`src/retrospective-model-1985.js`) es un contrafactual de sistemas, no una comprobación de previsiones.

**Lo que ya sirve de semilla.** Cada metodología guarda su proyección de 2026–2070 con la configuración de partida: `tests/fixtures/engine-reference-<versión>.json`, en git desde la 1.65. Trae la deuda, el gasto en pensiones, los intereses, la pensión media y la tasa de sustitución, con diez cifras significativas. Cuando se cierren las cuentas de 2026 (INE, IGAE y Seguridad Social, en 2027), se comparan con lo observado: es un back-test sin calibrar nada hacia atrás.

**Cambio.** La cita de 2027 en «Próximas citas» (`UPCOMING_DATES`, `src/domain/assumptions-catalog.js`) lo dice.

## 24/11/2026 · La AIReF a medio plazo en el contraste: en euros el gasto crece igual, el PIB no

**Fuente guardada (O):** `data/sources/airef-2026/informe-seguimiento-pfemp-2026.pdf`, SHA-256 `7104e1a01f5b4d40322888fc00bec29b7b0b38c25e239fa6c7fce9e28da3420c`. Pesa 1,7 MB, así que queda fuera de git, como los otros PDF de la AIReF. Sus cifras, con cuadro y página, están en `data/external-forecasts-airef-pfemp-20260514.json`: cuadros 3 (pág. 16), 16 (pág. 46), 17 (pág. 67), 19 (pág. 68) y 20 (pág. 72).

**Cambio.**
- **Contraste** (`scripts/contrast-external.mjs`, apartado 5c; `airefMediumTerm` en `data/external-contrast.json`): ingresos, gastos, saldo, intereses, IRPF, cotizaciones y pensiones frente a prestaciones en efectivo, 2026–2030. Además, el crecimiento del gasto primario (simulador, plan y AIReF) y el del PIB nominal y el empleo. El script comprueba la huella del PDF.
- **Página de metodología:** apartado «AIReF: medio plazo, 2026–2030». La lectura de la deuda frente a la AIReF remite a él.
- **Prueba** (`tests/airef-medium-term.test.mjs`): los componentes suman los totales, el saldo es ingresos menos gastos y el acumulado del plan sale de sus tasas, todo dentro del redondeo. El acumulado de la AIReF del cuadro 3 no sale de componer sus tasas (15,7 frente a 15,4 en 2026); se guarda como se publica.

**Nueva lectura, que corrige la de la entrada anterior** («La AIReF hasta 2030 no supone contención»). Aquella atribuía la diferencia de 2026–2030 casi toda a las pensiones. En euros no es así:
- **Gasto primario:** +17,8 % el simulador y +18,4 % la AIReF.
- **Pensiones:** +23,2 % y +21,1 %. La edad congelada pesa poco, unos 0,3 puntos de PIB.
- **PIB nominal:** +15,0 % el simulador y +17,5 % la AIReF. Su empleo crece entre el 1,5 y el 1,9 % al año hasta 2030, por la inmigración; el del simulador, el del Ageing Report, entre el 0,3 y el 0,6 % desde 2028.
- **Con el PIB de la AIReF**, el gasto del simulador en 2030 sería el 45,7 % del PIB, el mismo que el suyo. Los ingresos siguen a la economía en los dos, y la diferencia de saldo sale del PIB.

**Consecuencia.** La diferencia de deuda con la AIReF es, sobre todo, de crecimiento a corto plazo: cuánta gente trabaja de aquí a 2030. Sigue declarada, sin cambios en el motor. El empleo de referencia del simulador es el del Ageing Report de 2024 (`docs/modelo/01`). Una opción de empleo a corto plazo como el de la AIReF sería otra mejora, que el autor tendría que decidir.

## 24/11/2026 · Opción: empleo hasta 2030 como prevé la AIReF

**Decisión del autor:** «Sí, como opción», apagada por defecto.

**Por qué.** Hasta 2030, la diferencia con la AIReF es de crecimiento, no de gasto en euros (entrada anterior). Su empleo equivalente crece 1,9 / 1,8 / 1,6 / 1,5 % en 2027–2030, por la inmigración, con la productividad casi plana. El del simulador, el del Ageing Report, crece 1,7 / 0,6 / 0,4 / 0,3 %.

**Ajuste nuevo.** `airefShortRunEmployment`, «Empleo hasta 2030 como prevé la AIReF», en el capítulo «El mundo», apagado por defecto (`src/shared/short-run-employment.js`).
- **Más entradas al empleo** en 2027–2030: las del año por 1 + 0,0798 / 0,3767 / 0,4236 / 0,4779. Se quedan, cotizan y se jubilan como los demás.
- **Algo menos de producto por ocupado y de salario:** −0,61 / −0,68 / −0,59 / −0,61 % cada año, para que el PIB real crezca como el de la AIReF. El nivel queda más bajo y desde ahí siguen las tasas de referencia. El PIB de referencia del gasto público sigue a ese producto por ocupado.
- **Calibrado con los ajustes de partida** (S): el empleo crece 1,90 / 1,80 / 1,60 / 1,50 % y el PIB real 2,00 / 1,90 / 1,80 / 1,70 %. Con otros ajustes, los multiplicadores son los mismos.
- **Límite:** los recién llegados no se suman a la población. No suben el gasto que el motor liga a ella.

**Con las reglas de hoy:**

| | Apagado | Encendido |
|---|---|---|
| Se rompe | 2042 | 2042 (al filo: 2044 con una diezmilésima más de productividad) |
| Deuda 2050 | 138,9 % | 132,8 % |
| Deuda 2070 | 240,8 % | 227,2 % |
| Gasto en pensiones 2050 | 16,32 % | 15,92 % |
| Saldo 2030 (AIReF: −2,4) | −3,4 | −3,2 |

- **Con la senda de edad:** se rompe en 2050, no en 2047; la deuda de 2050 baja de 121 a 116 %.
- **Perfil de la AIReF:** no se enciende. Su productividad está ajustada para reproducir su gasto en pensiones; con esta opción habría que recalibrarla.
- **Medido antes en una copia del motor:** con solo el empleo de la AIReF y la productividad del simulador, la deuda de 2050 sería del 124,7 %, pero el PIB nominal crecería más que el suyo (+19,4 % en 2026–2030, frente al 17,5 %).

**Comprobación.**
- **Apagado, nada cambia:** las series año a año dan la misma huella antes y después. Los hashes de identidad se regeneraron porque la configuración que devuelve el motor tiene una clave más. Metodología 1.67.0, sin cambios; estado guardado, sin cambios.
- **Prueba nueva:** `tests/short-run-employment.test.mjs`.
- **Sensibilidad:** el supuesto entra en «El mundo».
- **Contraste:** el apartado «AIReF: medio plazo» muestra el saldo con la opción.
- **Consola:** al encenderla, la deuda de 2070 pasa del 241 al 227 %.
- **Textos:** supuesto «Población y empleo», ayuda del ajuste y modelo (01, empleo; también se corrige que el empleo por defecto ya no coincide con el del Ageing Report desde la 1.66: 23,46 M en 2040).

## 24/11/2026 · El perfil de la AIReF toma sus supuestos tal cual, con su empleo hasta 2030

**Decisión del autor:** «a) Sus supuestos».

**El dilema.** Con la opción «Empleo hasta 2030 como prevé la AIReF», el perfil no puede reproducir a la vez su productividad y su gasto en pensiones:

| Perfil de la AIReF | Productividad | Media 2022–2050 | Gasto 2050 | Deuda 2050 | Deuda 2070 | Se rompe |
|---|---|---|---|---|---|---|
| Hasta hoy (sin la opción) | −0,35 | 14,50 | 16,26 | 130,6 | 239,9 | 2047 |
| **Con la opción, sus supuestos tal cual (elegido)** | −0,35 | 14,30 | 15,88 | 125,0 | 225,6 | 2047 |
| Con la opción, recalibrado a su gasto | −0,65 | 14,52 | 16,32 | 140,4 | 278,3 | 2043 |
| AIReF (Estudio 1/2026) | ≈ −0,3 | 14,5 | 16,3 | 123 | — | — |

**Cambio** (`src/domain/reference-profiles.js`):
- **El perfil** suma `airefShortRunEmployment: 1` a sus supuestos (senda de edad con premio, productividad y salarios −0,35, reforma del RETA).
- **Deja de ajustarse a su gasto en pensiones:** con más empleo, el PIB es mayor y el gasto pesa menos. Su texto lo dice.
- **Su prueba** (`tests/reference-profiles.test.mjs`) toma el margen de cada perfil (`tolerance`). Para la AIReF, 0,5 puntos de gasto en pensiones y 3 de deuda en 2050, frente a su 123 %. El del Ageing Report sigue en 0,1 puntos.

**Lectura.** Con sus propios supuestos, el simulador da casi su deuda (125 % frente a 123 %). El gasto en pensiones queda 0,4 puntos por debajo en 2050. Recalibrar la productividad para igualar ese gasto pediría casi el doble de recorte del que ella supone, y alejaría la deuda. Queda sin explicar por qué su gasto en pensiones es mayor con un PIB parecido. Una posibilidad: que sus recién llegados también cobren o pesen en otras prestaciones; el simulador no los suma a la población.

**Comprobación.** En la consola, el perfil abre con «Se rompe en 2047» y una deuda de 2070 del 226 %, con el texto nuevo. El escenario guardado del navegador se restauró después.

## 24/11/2026 · Los recién llegados de la opción de empleo no dejan gasto sin contar

**Pregunta.** Con «Empleo hasta 2030 como prevé la AIReF», los recién llegados no se suman a la población. Las dos entradas anteriores lo daban como límite («no suben el gasto que el motor liga a ella») y como posible causa de que el perfil de la AIReF gaste 0,4 puntos menos en pensiones. ¿Pesa?

**Lo que hace el motor desde 2026.** Ningún gasto depende de la población:
- **Sanidad y dependencia:** la presión del Ageing Report, en puntos de PIB, por el PIB de referencia del gasto (`src/ageing-care.js`; `src/model-current-v10.js:170`).
- **Otras pensiones (viudedad, incapacidad):** su peso de 2026, movido con la senda del Ageing Report, por ese mismo PIB (`otherPensionSpendingShare`, `src/model-current-v10.js:186`; `src/current-simulation-core-v10.js:538`).
- **El resto del gasto:** un porcentaje fijo de ese PIB.
- **Ese PIB** son los ocupados por el producto por ocupado de referencia (`src/current-simulation-core-v10.js:288`), así que crece con los recién llegados.
- **Sus pensiones** salen de sus propias cohortes.
- La población solo se lee para construir el punto de partida y las entradas al empleo.

**Corrección.** No es un límite ni una causa del gasto menor. Si acaso, va al revés: las sendas de sanidad, dependencia y otras pensiones son las del Ageing Report, con su demografía, más envejecida. Con más jóvenes podrían pesar algo menos, así que el simulador queda del lado prudente. Por qué la AIReF gasta 0,4 puntos más en pensiones con una deuda parecida sigue sin explicar.

**Cambio.** Solo textos: comentario de `src/shared/short-run-employment.js` y modelo (01, empleo). Sin cambios en el motor.

## 24/11/2026 · La opción de la AIReF hasta 2030 incluye su inflación

**Decisión del autor:** «Sí, añádela».

**Cambio.** La opción pasa a llamarse «Empleo e inflación hasta 2030 como prevé la AIReF» (misma clave, `airefShortRunEmployment`). Con ella, los precios suben en 2027–2030 como el deflactor del PIB de la AIReF: 2,6 / 2,3 / 2,1 / 2,0 % (Informe de seguimiento 2026 del plan fiscal, cuadro 16). Desde 2031, la inflación del escenario.
- **El tipo de interés nominal** del escenario se mantiene: baja el real (`annualConfig`, `src/model-current-v10.js`).
- **El salario oficial de 2027** se deflacta con esa inflación (`src/wage-path-v6.js:18`): su subida nominal sigue siendo la publicada.
- **El motor tiene un solo índice de precios**, así que las pensiones se revalorizan con él. El IPC de la AIReF es 2,3 / 1,9 / 2,1 / 2,0 %.

**Medido antes en una copia del motor:** el PIB nominal de 2026–2030 crece un 17,6 %, frente a su 17,5 %. Con el salario de 2027 aún deflactado al 2 %, el saldo de 2030 pasaba de −3,19 a −3,02. Con la corrección del salario, el efecto es algo menor.

**Con las reglas de hoy:**

| | Apagada | Solo empleo (antes) | Empleo e inflación |
|---|---|---|---|
| Se rompe | 2042 | 2042 | 2045 (al filo) |
| Deuda 2050 | 138,9 % | 132,8 % | 130,6 % |
| Deuda 2070 | 240,8 % | 227,2 % | 222,5 % |
| Saldo 2030 (AIReF: −2,4) | −3,4 | −3,2 | −3,1 |
| Gasto en pensiones 2050 | 16,32 % | 15,92 % | 15,84 % |

**Perfil de la AIReF** (con la opción): deuda de 2050 del 122,8 %, frente a su 123 %, y se rompe en 2047. Su gasto en pensiones de 2050 queda en el 15,80 %, frente al 16,3 %. El margen de su prueba pasa de 0,5 a 0,6 puntos y su texto se actualiza.

**Lectura.** La inflación erosiona algo más la deuda ya emitida y cierra unas tres décimas del saldo. El PIB nominal ya crece como el de la AIReF. Queda una parte de la diferencia de saldo sin explicar (−3,1 frente a −2,4 en 2030).

**Comprobación.** Apagada, las series no cambian, con la misma huella. `tests/short-run-employment.test.mjs` comprueba ahora también los precios. Se regeneró el contraste. Se actualizaron los textos: ayuda y nombre del ajuste, supuesto «Población y empleo», sensibilidad, metodología y modelo 01.

## 24/11/2026 · Metodología 1.68.0: la edad efectiva sigue la senda del Ageing Report por defecto

**Decisión del autor:** «Pues ajustémonos a lo de Ageing Report y la AIReF».

**Por qué.** Hasta la 1.67, el defecto congelaba el perfil de edades de jubilación de 2026 (media de 65,4 años). El Ageing Report y la AIReF cuentan con que la gente se jubile cada vez más tarde, por las reformas y por carreras más largas. La senda del Ageing Report retrasa 1,37 años a quien cumple 65 desde 2040. La AIReF lleva la edad efectiva de 65,2 a 66,2 años en 2050. La edad congelada explicaba buena parte de lo que separaba al simulador de los dos.

**Cambio.**
- **Nuevo defecto:** `retirementAgeExitPath` pasa de 0 a 1, con el premio por demora (`exitPathNoExtraPension` = 0, la ley y la lectura de la AIReF). La edad congelada queda como opción, con el devengo de la 1.67.
- **Estado guardado 34:** todo escenario guardado antes pasa a la senda (`moveToRetirementExitPath`, `src/risk-state-migration.js`), como en la 1.54, la 1.56, la 1.59 y la 1.67. La clave llegó el 24/11 con 0 por defecto y sin estado nuevo, así que un 0 guardado antes no se distingue de un defecto. Desde el 34, un 0 es una elección y se conserva.
- **Opción «Empleo e inflación hasta 2030 como prevé la AIReF»:** recalibrada con el nuevo defecto, porque con la senda hay más ocupados de partida. Las entradas pasan a 0,0289 / 0,2826 / 0,3316 / 0,3976; la productividad queda en −0,61 / −0,68 / −0,59 / −0,61 %. Con los ajustes de partida, el empleo crece 1,900 / 1,800 / 1,600 / 1,501 % y el PIB real 1,997 / 1,897 / 1,797 / 1,695 %.
- **Contraste:** la fila «edad constante» pone explícita la senda apagada (antes contaba con el defecto). La etiqueta de «Reglas de hoy» dice «senda de edad del Ageing Report».

**Con las reglas de hoy** (1.67 → 1.68):

| | 1.67 | 1.68 |
|---|---|---|
| Se rompe | 2042 | 2047 |
| Deuda 2050 | 138,9 % | 121,3 % |
| Deuda 2070 | 240,8 % | 207,4 % |
| Gasto en pensiones 2050 | 16,32 % | 15,76 % |
| Gasto medio 2022–2050 (freno de 2023) | 14,81 % | 14,24 % |
| Ocupados 2040 | 23,5 M | 24,2 M |
| Jubilados 2070 | 13,7 M | 13,0 M |
| Saldo 2030 (AIReF: −2,4) | −3,4 | −3,0 |

- **Con la opción de empleo e inflación:** se rompe en 2050 y la deuda de 2050 es del 117,4 %; el saldo de 2030, −2,9.
- **Perfiles:** el de la AIReF da una deuda de 2050 del 126,4 %, frente a su 123 %, y un gasto en pensiones del 15,9 % en 2050, frente al 16,3 %. El margen de deuda de su prueba pasa a 4 puntos. El del Ageing Report no cambia: ya llevaba la senda.

**Versiones y archivos cambiados:**
- **Versiones:** metodología `common-fund-1.68.0`, aplicación 1.68.0, estado 34.
- **Referencias de las pruebas:** `tests/fixtures/engine-reference-1.68.0.json` sustituye a la de la 1.67.0, y los hashes de identidad se regeneraron.
- **Pruebas:**
  - round-13: riesgo alto sostenido desde 2047, rescate 2048, quita 2051, impago sin rescate 2049. En cuentas nocionales, la pensión baja del suelo en 2066 y el primer problema es la deuda en 2057.
  - Freno de 2023: el caso de presión fija la edad congelada, para seguir pasando del tope.
  - Senda de edad: ahora encendida por defecto.
  - Opción de empleo: umbrales ajustados (un 2,7 % más de ocupados en 2050).
- **Textos:** supuestos «Edad de jubilación», «Impuestos sin modelo propio» y «Población y empleo»; ayuda del ajuste; lectura de la AIReF a medio plazo; perfil de la AIReF; modelo 01 (empleo, 1.10, jubilados y opción). El contraste se regeneró.

## 24/11/2026 · Metodología 1.69.0: empleo e inflación de la AIReF hasta 2030 por defecto

**Decisión del autor:** «Que se parezca a corto plazo lo más posible a la AIReF, para que no haya dudas de su buen funcionamiento».

**Cambio.**
- **Nuevo defecto:** `airefShortRunEmployment` pasa de 0 a 1. De 2027 a 2030, el empleo, el PIB real y los precios siguen el cuadro macro de la AIReF (Informe de seguimiento 2026 del plan fiscal, cuadro 16). Desde 2031, el empleo crece como el de referencia del Ageing Report, desde un nivel más alto, y los precios con la inflación del escenario.
- **Estado guardado 35:** todo escenario anterior pasa al nuevo defecto (`moveToAirefShortRun`, `src/risk-state-migration.js`), como en la 1.67 y la 1.68.
- **El perfil del Ageing Report** apaga el ajuste de forma explícita: su empleo es el del Ageing Report.
- **Contraste:**
  - La fila «edad constante» usa el empleo del Ageing Report en las dos corridas, como su escenario.
  - El apartado «AIReF a medio plazo» muestra ahora qué pasaría sin el ajuste.
  - La lectura de la deuda frente a la AIReF se actualiza.

**Antes de decidir se avisó:**
- la AIReF y el Ageing Report no coinciden en el empleo de aquí a 2030;
- la previsión a cinco años deja huella en el nivel de empleo para siempre;
- los multiplicadores son una calibración del proyecto (S);
- el cambio va en la dirección optimista;
- el Ageing Report de 2027 traerá nuevas proyecciones de empleo.

**Con las reglas de hoy** (1.68 → 1.69):

| | 1.68 | 1.69 |
|---|---|---|
| Se rompe | 2047 | 2050 |
| Deuda 2050 | 121,3 % | 117,4 % |
| Deuda 2070 | 207,4 % | 197,8 % |
| Gasto en pensiones 2050 | 15,76 % | 15,41 % |
| Gasto medio 2022–2050 (freno de 2023) | 14,24 % | 14,06 % |
| Saldo 2030 (AIReF: −2,4) | −3,0 | −2,9 |
| PIB nominal 2026–2030 (AIReF: +17,5 %) | +16,0 % | +17,6 % |
| Ocupados 2040 | 24,2 M | 24,9 M |
| Jubilados 2070 | 13,0 M | 13,1 M |

- **Perfiles:** el de la AIReF no cambia (ya lo llevaba): deuda de 2050 del 126,4 %. El del Ageing Report tampoco (lo apaga): 138,9 %.
- **Cuentas nocionales:** lo primero que falla pasa a ser la pensión, que baja del suelo de la OIT en 2066. Hasta la 1.68 era la deuda, en 2057.

**Versiones y archivos cambiados:**
- **Versiones:** metodología `common-fund-1.69.0`, aplicación 1.69.0, estado 35.
- **Referencias de las pruebas:** `tests/fixtures/engine-reference-1.69.0.json` y hashes de identidad, regenerados.
- **Pruebas:**
  - round-13: riesgo alto sostenido desde 2050, rescate 2051, quita 2054, impago sin rescate 2052; en cuentas nocionales, el primer problema es la pensión (2066).
  - Población EUROPOP2023: usa el empleo del Ageing Report de forma explícita.
  - Opción de empleo: encendida por defecto.
- **Textos:** supuestos «Población y empleo», «Edad de jubilación» e «Impuestos sin modelo propio», ayuda del ajuste, lecturas de la AIReF en metodología y modelo 01. El contraste se regeneró.

## 24/11/2026 · Metodología 1.70.0: lote 1 de la revisión adversarial

**Origen.** `docs/REVISION-ADVERSARIAL-2026-11-24.md`: revisión con agentes, 60 hallazgos confirmados por tres escépticos cada uno, más uno del crítico final. **Decisión del autor:** corregir primero el lote 1, los errores que cambian resultados o pierden escenarios.

**Correcciones** (el número es el del informe):
- **«Mis escenarios» usa la cadena única de migraciones (14).** `src/shared/scenario-library.js` tenía su propia copia, parada en el estado 32. Una entrada guardada antes de la 1.67–1.69 volvía con impuestos fijos, edad congelada y sin el empleo de la AIReF, y quedaba sellada como estado 35 sin vuelta atrás. Ahora pasa por `configForStateVersion`, como el estado del navegador, las copias JSON y Excel. Una entrada sin sello cuenta como del estado 23, porque el sello empezó en el 24.
- **La clave de caché ya no junta escenarios distintos (13, 30).** En reparto y nocionales, `canonicalConfig` borraba el modo de transición y el estilo de cartera. Pero el modo decide si se aplica el freno de 2023, y el estilo cuenta si hay aportación extra. La consola, que calcula con la clave canónica, y `npm run sim` podían dar cifras distintas. Ahora solo se borran el reparto de la cuota y, sin transición, sus parámetros.
- **El contrafactual de 1985 ya no aplica a medias la opción de la AIReF (6, 18).** Tomaba solo su salario más bajo, sin empleo ni precios: la deuda de 2050 subía del 45,45 al 54,3 %. Ahora corre sin la opción (`src/retrospective-model-1985.js`) y vuelve al 45,45 %.
- **La base máxima de cotización sigue la inflación de cada año (7).** Usaba la del escenario (2 %) también en 2027–2030, cuando los precios suben como la AIReF. Ahora toma la del año anterior: la observada, la de la AIReF con la opción encendida, o la del escenario (`src/current-policy-v5.js`).
- **Con la opción de la AIReF, las desviaciones de productividad, salario y entradas empiezan en 2031 (9).** Hasta 2030, el cuadro de la AIReF ya incluye su productividad: restarla también, como hacía su perfil, contaba dos veces. Lo hace `shortRunDeviationYears` (`src/shared/short-run-employment.js`), que usan `deviationFactor` y el salario de `src/wage-path-v6.js`. Por defecto las desviaciones son 0 y nada cambia por esto.
- **Excel acepta exactamente los estilos de cartera del motor (2).** Rechazaba `collective-cdc` y aceptaba `global-equities-index`, que no existe. Ahora la lista sale de `CAPITALIZATION_STYLES`.

**Con las reglas de hoy** (1.69 → 1.70; solo la base máxima mueve el defecto):

| | 1.69 | 1.70 |
|---|---|---|
| Se rompe | 2050 | 2050 |
| Deuda 2050 | 117,4 % | 117,2 % |
| Deuda 2070 | 197,8 % | 197,4 % |
| Gasto en pensiones 2050 | 15,41 % | 15,41 % |

**El perfil de la AIReF** reproduce ahora su PIB real de 2027–2030 (2,00 / 1,90 / 1,80 / 1,69 %, antes 1,6 / 1,5 / 1,4 / 1,3). Su deuda de 2050 pasa del 126,4 al 121,6 %, frente a su 123 %. Su texto se actualiza.

**Comprobación.**
- `tests/adversarial-review-batch1.test.mjs`: una prueba por corrección. La biblioteca migra como la cadena única en cada estado; claves distintas para lo que cambia el resultado y la misma clave con los mismos años para lo que no; el contrafactual de 1985 da lo mismo con la opción y sin ella; la base máxima crece con la inflación del año anterior más los puntos legales; el perfil de la AIReF reproduce su PIB real; Excel acepta los estilos del motor.
- `tests/spending-gdp-follows-productivity.test.mjs` usa la nueva regla de inicio.
- La expresión de round-13 acepta la 1.70 y siguientes.
- **Versiones:** metodología `common-fund-1.70.0` y aplicación 1.70.0; estado guardado sin cambios (35). Referencia `engine-reference-1.70.0.json`, hashes regenerados y contraste regenerado.

## 24/11/2026 · Lote 2 de la revisión adversarial: textos, contraste y páginas

**Decisión del autor:** «Sí, lote 2». Sin cambios en el motor ni en los resultados (metodología 1.70.0).

**Contraste** (`scripts/contrast-external.mjs`):
- **PRTR (46).** La apertura trae los fondos de recuperación en ingresos y gastos (cifras con PRTR de 2025), y el motor mantiene esa parte del PIB a los dos lados, sin efecto en el saldo. Ahora se compara con la AIReF sin PRTR, restando al simulador los 0,8 puntos de la apertura (cuadros 17 y 18 del informe de seguimiento; `prtrOpening`).
  - **Lectura nueva:** hasta 2030, los ingresos del simulador quedan unos 0,9 puntos por debajo de los de la AIReF, sobre todo por el IRPF. Sus gastos quedan 0,4 por debajo. Saldo: −0,5.
  - Llevar el PRTR al calendario real en el motor sería otra mejora.
- **Identidad frente al FMI (47).** El saldo primario del FMI es ahora su saldo total más los intereses pagados, como el del simulador y como piden las reglas del propio fichero, y ya no su saldo primario sin ingresos por intereses. El residuo cambia de signo: su ajuste entre déficit y deuda sube la deuda en 1 punto. La lectura lo dice según el signo.
- **Fuentes con huella (51, 52):**
  - Las tres copias de Funcas pasan de pensiones_lab_2 a `data/sources/external-forecasts/` (huella comprobada).
  - Las cifras del Estudio 1/2026 de la AIReF pasan a `data/external-forecasts-airef-estudio-20260529.json`, con la huella del PDF, la cita completa (también el gráfico 20 y el cuadro 12) y el interés de 2030 (2,8).
  - El script comprueba las tres huellas.
- **Etiquetas (50, 54):** la tabla de largo plazo avisa de que en 2030 el simulador lleva el empleo y la inflación de la AIReF. La inflación del corto plazo dice qué es en cada fuente: deflactor, IAPC o IPC.

**Lecturas de la página de metodología:** ahora salen de las cifras, sin frases fijas.
- **Deuda frente a la AIReF (38, 48):** con su saldo primario, la deuda de 2050 pasa del 117,2 al 118,1 %, frente a su 123 %. El saldo primario explica 0,9 puntos; los otros 4,9, el crecimiento nominal y los intereses. Se quitan «el gasto en pensiones es el mismo» y «toda del saldo primario».
- **Jubilados frente a pensionistas (39, 49):** el simulador sigue la senda de edad desde la 1.68; el factor que queda es de cobertura. De 2026 a 2050, el gasto del simulador sube 2,37 puntos y el del Ageing Report 3,47 (antes decía «parecido»).

**Textos con defectos o cifras viejas:**
- **Inflación (11, 20):** actúa desde 2031; de 2027 a 2030 manda la de la AIReF. Corregidos la ayuda, el control del Laboratorio, el supuesto y las fórmulas del modelo.
- **RETA (21, 22):** «0,38 décimas» pasa a «casi cuatro décimas (0,38 puntos)»; las cifras se actualizan a la 1.70 (deuda de 2050 del 117,2 al 110,1 %, se rompe en 2052). La ayuda ya no da a entender que el defecto aplica la ley: el defecto la omite. Encenderla por defecto queda para el lote 3.
- **Comentarios y respaldos (12, 29, 37, 60):** `?? 0` pasa a `?? 1` en los impuestos sin modelo propio.
- **EUROPOP2023 (23):** su empleo del Ageing Report pide apagar también el de la AIReF.
- **Perfil de la AIReF (53):** su deuda objetivo es la de su escenario base, con su demografía.
- **Versión (43):** `package.json` lleva la versión de la aplicación, y una prueba lo comprueba.

**Modelo:**
- Salario de 2027 y 2070 (19): 31 107 € y 56 534 €, con la inflación y la productividad de la AIReF.
- Efecto de la productividad (24): cifras de la 1.70.
- Límites (25): el empleo de la AIReF a corto plazo.
- Contraste propio en el modelo 05 (28).
- Referencias de línea (26, 27): las del catálogo de ajustes apuntaban a otro ajuste. La prueba nueva comprueba que cada referencia con una sola clave apunte a su línea.

**Páginas:**
- **Números (40):** el signo menos de verdad (−) y la coma en metodología, sensibilidad, riesgo y los SVG de gráficos, abanicos y tornado, con `src/shared/number-format.js`.
- **Tornado (41):** colorea por el valor, no por la posición, así que una sola variante por debajo ya no sale como «arriba».
- **Riesgo (44):** el sello exportado cita el escenario que se calculó.
- **Importar (45):** el tamaño máximo sale con coma y desde su constante.

**Comprobación.** `tests/adversarial-review-batch2.test.mjs`:
- versión de `package.json`;
- referencias del modelo al catálogo de ajustes;
- saldo primario del FMI;
- comparación sin PRTR;
- huellas de las tres fuentes;
- sin `toLocaleString` en las páginas y vistas.

En el navegador, la página de metodología no tiene ningún guion delante de un número.

## 24/11/2026 · Metodología 1.71.0: lote 3 de la revisión adversarial (decisiones de método)

**Decisiones del autor:**
- **Veredicto:** declarar el margen y lo que queda fuera del índice.
- **RETA:** encenderla por defecto.
- **Salario de la AIReF:** declararlo.
- **Deuda cautiva:** declararla y que en una quita su exposición sea total.

**1 · El año en que se rompe, al filo (55, 56).**
- `describeRiskPath` guarda el «casi» más cercano (`nearMiss`): antes del primer año de riesgo alto, la variable que sola lo habría disparado, a la menor distancia de su umbral (`src/shared/sovereign-risk.js`).
- El veredicto lo dice cuando queda a menos de 0,5 unidades (`EDGE_GAP`, `src/domain/verdict.js`; lo pasa `src/shared/crisis-narrative.js`). Con las reglas de hoy: «Está al filo: en 2051, el indicador "Necesidades brutas de financiación" quedó a 0,30 puntos del PIB de su umbral…».
- En la consola, el titular del semáforo dice «Se rompe en 2052 (al filo)», y el texto al pasar el ratón lo explica (`src/domain/sustainability-light.js`).
- El modelo 04 declara que el índice deja fuera el saldo ajustado por el ciclo y la deuda neta, y lo que pesaría: con la deuda neta, el riesgo alto sostenido empezaría en 2027. La regla no cambia.

**2 · La reforma pendiente del RETA, por defecto (57).**
- `retaReform2032` pasa a 1: es ley y la AIReF la cuenta. Las cuotas de 2027–2031 no están aprobadas: su reparto es supuesto.
- **Estado 36:** los escenarios anteriores pasan a 1 (`moveToRetaReform`), como en la 1.67–1.69.
- **Con las reglas de hoy** (1.70 → 1.71): se rompe en 2052 (antes 2050); deuda de 2050 del 110,1 % (antes 117,2 %) y de 2070 del 179,7 % (antes 197,4 %). El gasto en pensiones no cambia.

**3 · El salario más bajo del ajuste de la AIReF (58).** Se declara en el modelo 01 (límites) y en `src/shared/short-run-employment.js`. Baja el salario de todos los ocupados, no solo el de los recién llegados, y con él las pensiones nuevas: unos 0,27 puntos de PIB menos de gasto en 2050. Explica parte de lo que el simulador gasta menos que la AIReF. Sin cambios en el motor.

**4 · Deuda pública cautiva (1, C1).**
- Su texto dice ahora que es un escenario estilizado: su bajo rendimiento es un supuesto, y el Estado no paga menos intereses por ello.
- En una quita, su exposición a la deuda pública es total (`src/current-simulation-core-v10.js`), sea cual sea la de la fila. Ejemplo: sistema mixto, transición lineal y quita del 30 % en 2045. El fondo cautivo pierde 226 000 millones; uno equilibrado, 37 000. Solo afecta a ese estilo, que no es el defecto.

**Comprobación.**
- `tests/adversarial-review-batch3.test.mjs`: el veredicto marca «al filo» cuando el «casi» queda por debajo de `EDGE_GAP`; el RETA está por defecto y migran los estados anteriores; la quita del estilo cautivo no depende de la parte de la fila.
- Se actualizaron las pruebas de la reforma del RETA y de round-13: rescate en 2053, quita en 2056, impago sin rescate en 2054, y la estación del primer año de riesgo alto en lugar de un año fijo.
- **Versiones:** metodología `common-fund-1.71.0`, aplicación 1.71.0, estado 36. Referencia `engine-reference-1.71.0.json`, hashes y contraste regenerados.
- **Textos:** supuestos (RETA, edad, impuestos sin modelo, población), ayuda del RETA y modelos 02 y 04.
- **Referencias de línea:** el script del diff ahora mueve todos los números de cada lista, no solo el primero. Las listas citadas antes de este lote pueden conservar algún número desplazado.

## 25/11/2026 · Lote 4 de la revisión adversarial: las pruebas que faltaban

**Decisión del autor:** «Sí, lote 4». Sin cambios en el motor ni en los resultados (metodología 1.71.0, estado 36).

**Pruebas nuevas** (`tests/adversarial-review-batch4.test.mjs`):
- **Los libros del motor hacia delante (34).** Cada año cuadran el fondo, el presupuesto, la deuda y sus añadas, la caja y el destino único de cada cotización. Se prueba en los sistemas de la comparación y en dos escenarios con medidas: recortes, rescate fiscal y quita. El bucle está en `tests/helpers/ledger.mjs`, y el contrafactual de 1985 usa el mismo.
- **La cadena de migraciones (35).** Una tabla de los estados 32 a 36 dice qué defectos recibe cada estado anterior: impuestos con el PIB, senda de edad, corto plazo de la AIReF y RETA.
- **El enlace compartido (15, 35).** Ida y vuelta sin perder lo apagado; un enlace del estado 33 migra; otra base, una versión desconocida o un ajuste desconocido se rechazan con una frase.
- **Misma clave, mismo resultado (30).** Para cada ajuste que la clave deja fuera (la mezcla en reparto, la transición sin transición, el estilo sin parte capitalizada, la mezcla en capitalización de golpe), las dos ejecuciones dan las mismas cifras. Se probó con presión: edad de 64 y edad congelada. Un campo que una ejecución omite y la otra escribe como 0 cuenta igual.
- **El tamaño del estado guardado (17).** Un estado con tres comparaciones y todos los calendarios llenos se escribe y se vuelve a leer.

**Arreglos que pedían las pruebas:**
- **Enlaces que no se abrían (15).** La consola ya no copia un enlace demasiado largo: dice «Este escenario es demasiado grande para un enlace: guárdalo en JSON y comparte el archivo.» (`linkTooLong`, `src/shared/share-link.js`). Al abrirlo, un código demasiado largo o con ajustes que esta versión no conoce da una frase (`rejected`) en lugar de abrir sin aviso el escenario del lector. La importación del CSV de series muestra la misma frase. Además, el aviso del enlace ya no desaparece: antes, «Calculando…» lo tapaba y luego se borraba, tanto el rechazo como «Abierto el escenario del enlace». Ahora queda en pantalla tras el primer cálculo (`src/pages/consola.js`; comprobado en la consola con los dos tipos de enlace).
- **Estados que no se volvían a leer (17).** Leer y escribir usan el mismo límite, `MAX_STATE_CHARS` (200 000 caracteres; antes solo leía hasta 50 000). Un estado completo ronda los 70 000. Si alguno lo pasara, `save()` no lo escribe y lo marca como fallo de guardado: la barra de cabecera avisa de que el cambio solo dura mientras la página está abierta.

**Pruebas que se aflojan o se refuerzan:**
- **Cuentas nocionales (32).** Ya no fijan que la pensión falle antes que la deuda: en 2066, la deuda queda a 0,014 puntos del umbral. Se comprueba la relación: el primer problema es el que llega antes, y el veredicto lo nombra (`tests/round-13.test.mjs`).
- **Perfil de la AIReF (36).** Su texto da la deuda (122 %) y el gasto de 2050 (15,9 %). La prueba comprueba que son las cifras del motor (`tests/reference-profiles.test.mjs`).

**Quedan fuera:**
- Un residuo de asignación medido de verdad (3): necesita acumular por cohortes la parte de reparto, que es un cambio del motor.
- Una huella del motor en la caché (16): hoy la protegen la metodología y los hashes de identidad.

## 25/11/2026 · Lote 5 de la revisión adversarial: inventario de Sites y alcance del empleo de la AIReF

**Decisión del autor:** «continúa», tras proponer un lote corto sin cambios en el motor. Metodología 1.71.0, estado 36: sin cambios en los resultados.

**1 · El inventario del paquete Sites nombra todo lo que se empaqueta (42).**
- `scripts/prepare-sites-package.mjs` añade a las huellas de las fuentes `data/external-contrast.json` y los capítulos de `docs/modelo/`. La página Metodología los muestra, así que forman parte de lo publicado.
- El README del paquete ya no dice que no va documentación interna. Dice que los capítulos del modelo van a propósito y que el resto de `docs/` no se publica.
- `tests/sites-inventory.test.mjs` busca cada archivo o carpeta fuera de `src/` que importan las páginas y comprueba que está en el inventario. Sin el arreglo, la prueba falla.

**2 · El empleo de la AIReF con otros ajustes (10): se declara, no se recalibra.**
- Los multiplicadores dan su empleo y su PIB con los ajustes de partida. Con otros ajustes son los mismos multiplicadores, y las palancas mueven el empleo. Medido en la 1.71, crecimiento del empleo en 2027–2030:
  - con la edad congelada: 1,74 / 1,50 / 1,35 / 1,31 %;
  - con 3 puntos más de cotización: 1,75 / 1,65 / 1,45 / 1,35 %;
  - con la jubilación a los 67: 2,74 / 3,25 / 2,04 / 1,33 %;
  - con EUROPOP2023: 1,29 / 1,06 / 0,93 / 0,90 %, porque su población de base no es la de la AIReF.
- La productividad no lo cambia, porque su desviación cuenta desde 2031.
- **Por qué no se recalibra:** que tus palancas muevan el empleo es lo que se espera de ellas. Recalibrar el impulso para cada escenario borraría su efecto.
- **Textos:** la ayuda de la opción lo dice en dos frases, y lo detallan el modelo 01 y el comentario de `src/shared/short-run-employment.js`.

## 25/11/2026 · Metodología 1.72.0: los arreglos del motor que quedaban de la revisión adversarial

**Decisión del autor:** «Sí, la 1.72». Juntos, con una sola regeneración de las referencias.

**1 · La revalorización con el desfase de la ley (8).**
- **Antes:** las pensiones en pago subían con la inflación del mismo año. Desde 2028, la lista de inflaciones del año anterior estaba vacía.
- **Ahora:** suben con la inflación del año anterior de la senda (`src/current-policy-v2.js`). Con la opción de la AIReF, en 2028–2031 es su deflactor de 2027–2030 (2,6 / 2,3 / 2,1 / 2,0 %); después, la del escenario.
- Con una inflación constante da lo mismo que antes. El contrafactual de 1985 no cambia.
- Así se cumple lo que ya decían la ayuda («índice rezagado») y los supuestos («Prior-year inflation proxy»).

**2 · El freno de las cuentas nocionales mira lo que se debe (4).** Con un recorte de pagos, compara las cotizaciones con la pensión prevista (`scheduledNdcBenefits`), no con la pagada. La reserva nocional se sigue cargando entera (`src/shared/ndc-options.js`). Antes, un recorte del 5 % aflojaba el freno un 1,7 %.

**3 · La quita alcanza al capital preservado (5).** El capital que guarda la lectura «conservar el capital» pierde la misma parte que el fondo (`src/creditor-fund-loss.js`). En el ejemplo, con estilo cautivo y una quita del 30 % en 2045, ese capital quedaba un 7,6 % por encima del fondo; ahora queda un 1,9 %, como el año anterior. Ninguna página lo muestra.

**4 · El residuo de asignación mide (3).** Las cohortes suman también la parte de reparto de su cotización (`paygContributions`). El residuo compara las tres partes (fondo, nocional y reparto) con la cotización de jubilación de la masa salarial. El peso de reparto se mide como los otros dos. Hoy da un error relativo de 3·10⁻¹⁴ en los seis sistemas: no hay fuga, y ahora se vería.

**5 · La pensión pagable pierde la inflación de cada año congelado.** Usa la de la AIReF en 2027–2030 y la del escenario después (`src/shared/payable-pension.js`). Solo cuenta si el rescate llega antes de 2031.

**Efecto con las reglas de hoy (1.71 → 1.72).** Solo lo mueve el desfase: en 2028–2030 las pensiones suben con la inflación del año anterior, que era más alta.

| Sistema | Deuda 2050, % PIB | Deuda 2070, % PIB | Se rompe |
|---|---|---|---|
| Reparto de hoy | 110,1 → 110,7 | 179,7 → 180,5 | 2052, al filo (a 0,23 puntos en 2051) |
| Cuentas nocionales | 97,8 → 98,3 | 113,4 → 114,1 | 2066 |
| Mixto progresivo | 129,0 → 129,6 | 217,4 → 218,3 | 2047 → 2046 |

- Con el RETA apagado, la deuda de 2050 pasa al 117,8 % (antes 117,2 %).
- El gasto en pensiones de 2050 sube 0,01 puntos.

**Comprobación.**
- `tests/methodology-172.test.mjs`: una prueba por arreglo.
- **Versiones:** metodología `common-fund-1.72.0`, aplicación 1.72.0, estado guardado sin cambios (36). Referencia `engine-reference-1.72.0.json`, hashes y contraste regenerados.
- **Textos:** supuestos (RETA) y modelos 03 y 04.

## 25/11/2026 · Metodología 1.73.0: el PRTR con su calendario

**Decisión del autor:** «El PRTR en el motor», la mejora que quedó abierta en el lote 2 de la revisión adversarial (46).

**Antes.** La apertura de 2026 son las cuentas de 2025 ×1,055, y trae el Plan de Recuperación de 2025: 0,8 puntos de PIB en ingresos y en gastos. El motor los mantenía para siempre en los otros ingresos y en los otros gastos. No movía el saldo, pero inflaba los dos lados, la base que se reparte a pensiones y la base de un recorte de otros gastos.

**Ahora** (`data/prtr-calendar-2026.js`, `src/fiscal-composition-v3.js`):
- **Calendario.** Es la diferencia entre los cuadros con y sin PRTR de la AIReF (informe de seguimiento del PFEMP, cuadros 17, 18 y 19): 1,25 % del PIB en 2026, 0,3 % en 2027, 0,2 % en 2028, 0,1 % en 2029 y 0 desde 2030. En 2026 la AIReF da 1,2 en ingresos y 1,3 en gastos con el mismo saldo; se toma la media de las dos cifras redondeadas.
- **Mismo importe a los dos lados.** Entra en ingresos y en gastos sobre el PIB del año, también cuando el gasto sigue su propio PIB de referencia (`src/fiscal-composition-v10.js`). No mueve el saldo, y el nivel de los demás ingresos no lo escala.
- **Fuera del reparto a pensiones.** Los fondos van a sus proyectos, así que no entran en la base de la que sale la parte de pensiones (`earmarkedRevenue`, `src/current-fiscal-v13.js`). La parte de 2026 se midió con una base que traía el PRTR de 2025. Para dar la misma transferencia sobre la base sin él, el motor la multiplica por 1,02537 (`pensionShareScale`). El ajuste guardado no cambia, así que no hace falta un estado nuevo. El desglose del presupuesto hace la misma cuenta (`src/budget-partitioner.js`).
- **Fuera de un recorte.** Un recorte de otros gastos no lo toca: ya lo protegía la regla de los programas casados. La cuenta que lee esa base de una ejecución sin recorte (`otherSpendingEligibleOf`, el coste de una receta en «Quién paga») ahora también lo quita.

**Efecto con las reglas de hoy (1.72 → 1.73).**
- La deuda, el gasto en pensiones, la pensión media y los intereses salen iguales a diez cifras en los cuatro sistemas de la referencia.
- Lo que falta a las pensiones cambia como mucho 0,005 puntos.
- Ingresos y gastos bajan 0,8 puntos de PIB desde 2030. En 2026 suben 0,45, porque el PRTR de 2026 es mayor que el de 2025.
- **Un recorte de otros gastos ahorra menos:** su base ya no lleva fondos europeos que se han acabado. Con un recorte del 5 % desde 2030, la deuda de 2050 pasa del 93,6 al 94,4 %, y el año en que se rompe, del 2062 al 2061.

**Contraste.** Contra las tablas sin PRTR de la AIReF, el simulador resta cada año su propio PRTR, no los 0,8 fijos. El crecimiento del gasto primario también va sin PRTR, como el gasto neto de la AIReF, y da las mismas cifras que en la 1.72. `prtrOpening` pasa a ser `prtr` en `data/external-contrast.json`.

**Comprobación.**
- `tests/methodology-173.test.mjs`: el calendario y el mismo importe a los dos lados; la base de pensiones sin el PRTR; un recorte no lo toca.
- `tests/adversarial-review-batch2.test.mjs` comprueba el calendario en el contraste. `tests/budget-share-sources.test.mjs` usa la base sin el PRTR y la escala; las cifras del modelo 02 §2.9 (0,295, 0,209 y 0,165) no cambian.
- **Versiones:** metodología `common-fund-1.73.0`, aplicación 1.73.0, estado guardado sin cambios (36). Referencia `engine-reference-1.73.0.json`, hashes y contraste regenerados.
- **Textos:** modelo 02 (§2.3, §2.9 y §2.10) y metodología.

## 25/11/2026 · Metodología 1.74.0: los intereses del fondo cautivo y la huella del motor

**Decisión del autor:** «hazlo», sobre lo que quedaba de la revisión adversarial: el hallazgo 1 (el estilo cautivo) y el 16 (la caché).

**1 · El fondo cautivo cobra lo que paga el Estado (1).**
- **Antes:** el estilo «Deuda Pública Cautiva» rendía un número fijo (como mucho un 1,4 % real, menos la represión). El Estado pagaba el tipo de mercado por toda su deuda. La diferencia no le llegaba a nadie: en 2070, cerca de 1,5 puntos de PIB al año.
- **Ahora** (`src/progressive-transition.js`, `src/current-fiscal-v13.js`):
  - El fondo cobra el cupón medio de la deuda que entra en el año (el tipo efectivo del año anterior), menos la represión, en términos reales.
  - La represión no cambia: actúa desde el 135 % del PIB de deuda y llega como mucho a 0,7 puntos.
  - El Estado se ahorra esa represión sobre los bonos del fondo: los activos del fondo al empezar el año, como mucho la deuda, y después de una quita si la hay (`captiveInterestSaving`). Así, lo que paga por esos bonos es lo que cobra el fondo antes de comisiones.
  - La comisión sigue siendo de al menos un 0,6 %. La guía, que no tiene el tipo del Estado, sigue mostrando la aproximación antigua.
- **Efecto.** La configuración de partida no cambia: las cifras de referencia son las mismas a diez cifras. Solo cambia el estilo cautivo, que no es el de por defecto. En el sistema mixto con ese estilo:
  - en 2070 el Estado se ahorra 0,35 puntos de PIB de intereses;
  - la deuda de 2070 pasa del 238,3 al 233,4 %;
  - el fondo pasa del 57,8 al 64,8 % del PIB y la pensión media de 23 423 a 23 907 €;
  - se sigue rompiendo en 2039.
  - Su rendimiento neto va de −0,75 % en 2027 a 1,33 % en 2070. Sigue por debajo de una cartera equilibrada: en el mixto progresivo, el fondo de 2070 es del 74,4 % del PIB, frente al 88,5 %.
- La etiqueta del estilo pasa a «~−0,7 %–1,3 % neto». Su texto y el modelo 03 lo explican.

**2 · La huella del motor en la caché (16).**
- `scripts/engine-fingerprint.mjs` calcula un SHA-256 de los ficheros .js y .json de `src/` y `data/`. `vite.config.js` lo pasa como `__ENGINE_FINGERPRINT__` al arrancar el servidor y al compilar.
- La clave de la caché de Sensibilidad y Riesgo lo lleva (`src/shared/result-cache.js`): un cambio del motor o de sus datos ya no reutiliza resultados viejos, aunque no se suba la versión. Fuera de Vite vale 'node'. En el servidor de desarrollo se calcula al arrancar: un cambio hecho después no la mueve hasta reiniciarlo. La compilación, de la que sale el paquete de Sites, la calcula siempre con los ficheros del momento.
- El inventario del paquete de Sites incluye el script.

**Comprobación.**
- `tests/methodology-174.test.mjs`: el rendimiento del fondo cautivo es el cupón del Estado menos la represión, y el Estado se ahorra la represión sobre los bonos del fondo, y nada con otro estilo.
- `tests/result-cache.test.mjs`: la clave lleva la huella, y la huella cambia con un fichero de datos.
- **Versiones:** metodología `common-fund-1.74.0`, aplicación 1.74.0, estado guardado sin cambios (36). Referencia `engine-reference-1.74.0.json` con las mismas cifras. Los hashes cambian porque las filas llevan dos campos nuevos. Contraste regenerado.

## 25/11/2026 · Metodología 1.75.0: lo que encontró la revisión de la 1.72–1.74

**Origen.** «Sigue con las mejoras», sin nada abierto. Una revisión independiente de los tres últimos cambios del motor encontró cuatro fallos, que se comprobaron en el código. **Decisión del autor:** «Sí, la 1.75».

**1 · El fondo cautivo pagaba dos veces los cupones de una quita (lo introdujo la 1.74).**
- **Antes:** la quita rebajaba el fondo por el valor presente del canje, que ya incluye los cupones más bajos y el plazo más largo. Después, el fondo cobraba esos mismos cupones bajos cada año. El año de la quita, en cambio, aún cobraba el cupón antiguo.
- **Ahora:** con el estilo cautivo, la quita le quita solo el nominal (`faceValueOnly`, `src/creditor-fund-loss.js`), y desde ese mismo año cobra el cupón de la deuda canjeada (`src/current-simulation-core-v10.js`). Las demás carteras siguen valorando el canje a precios de mercado.
- **Ejemplo:** sistema mixto, quita del 30 % en 2045 a 20 años, cupón del 0,5 % y descuento del 4 %. La pérdida del fondo pasa del 63,6 al 30,2 % (30 % del nominal; los bonos viejos valían algo menos que el nominal). El fondo de 2070 pasa de 1 523 000 a 1 642 000 millones, y la deuda de 2070 del 124,3 al 123,4 %. Con un cupón del 3 %, la pérdida pasa del 39,3 al 30,2 %.

**2 · El contrafactual de 1985 deflactaba el rendimiento del fondo cautivo con la inflación del escenario.** Antes de 2026, sus precios son los históricos (2 %). Ahora el modelo da su propia subida de precios (`inflationAt`, `src/retrospective-model-1985.js`). Antes, con una inflación del escenario del 3 %, el fondo llegaba a 2026 con el 75,5 % del PIB en vez del 85,3 %; ahora, con el 85,3 % en los dos casos.

**3 · Partidas del Estado mandaban a pensiones algo más de lo que ahorraban (se pasó en la 1.73).** La base para repartir el ahorro de un recorte por partidas aún llevaba el PRTR y no tenía la escala de la parte de pensiones. Desde 2030 mandaba un 1,7 % de más. Ahora hace la misma cuenta que el motor (`src/domain/consola-measures.js`).

**4 · La pensión pagable de la tabla de la consola lee la configuración de la ejecución** (`src/pages/consola.js`), no la de la pantalla. Solo cambiaba algo en el contrafactual de 1985, que corre sin el corto plazo de la AIReF, con un rescate antes de 2031.

**Efecto con las reglas de hoy:** ninguno; las cifras de referencia son las mismas.

**Comprobación.**
- `tests/methodology-175.test.mjs`: la quita del fondo cautivo es solo nominal y desde ese año cobra el cupón nuevo; en 1985 el fondo no depende de la inflación del escenario; un recorte por partidas manda a pensiones lo que ahorra (±1 %).
- **Versiones:** metodología `common-fund-1.75.0`, aplicación 1.75.0, estado guardado sin cambios (36). Referencia `engine-reference-1.75.0.json` con las mismas cifras; hashes (llevan la versión) y contraste regenerados. Modelo 03.

## 25/11/2026 · Aplicación 1.76.0: créditos, licencias y aviso legal

**Origen.** `docs/PUBLICACION-CUESTIONES-LEGALES-2026-11-25.md`. **Decisión del autor:** «Usa CC BY y AGPL y también el desarrollador Pep Logar AI Solutions».

- **Licencias.** El código, con GNU AGPL-3.0 o posterior, más un término de la sección 7 b: la interfaz de toda versión debe conservar el crédito «Pensiones Lab · Demarquía Planetaria · Cabeza Propia · desarrollo Pep Logar AI Solutions». Textos, gráficos y resultados, con CC BY 4.0. Los datos y documentos de terceros quedan fuera. Lo explica `LICENSE.md`; `package.json` declara `AGPL-3.0-or-later` y su autor.
- **Titular del copyright:** Todo en Tinta Pep Logar S.L. (Pep Logar AI Solutions), la empresa que el aviso legal de pensiones_lab_2 ya nombraba como responsable.
- **Pie común a las cinco páginas:** proyecto, desarrollador con enlace y correo, las dos licencias, «No es asesoramiento financiero» y un enlace al aviso. Es HTML estático, así que se ve aunque falle el JavaScript. `src/shared/credits.js` guarda los datos.
- **Cita de las exportaciones** (`src/shared/citation.js`): ahora nombra la iniciativa, el desarrollador y la licencia CC BY 4.0, que es la atribución que pide. El aviso añade «ni asesoramiento financiero».
- **Aviso legal y privacidad:** sección nueva al final de Metodología (`#aviso`), adaptada del borrador de pensiones_lab_2. Explica quién responde, qué es y qué no es, qué se guarda en el navegador y cómo borrarlo, por qué no hay aviso de cookies, el correo y su tratamiento, el alojamiento, y las licencias con la forma de citar.
  - Siguen marcados «Pendiente»: la inscripción en el Registro Mercantil, el plazo de conservación del correo, el proveedor y país del alojamiento, y el enlace público al código fuente.
  - La página va al ancla del enlace después de dibujar las secciones.
- **Fuentes de datos:** una frase dice que las cifras son elaboración propia y que las instituciones citadas no las avalan.
- **«Supuestos de otros»:** los dos perfiles empiezan por «Aproximación del simulador a los supuestos de…» y terminan con «No es una previsión ni un resultado de … ni está revisado por ella». Antes, el de la AIReF decía «tal cual».

**Sin cambios en el motor:** la metodología sigue en la 1.75.0 y la aplicación pasa a la 1.76.0.

**Comprobación.**
- `tests/credits.test.mjs`: el mismo pie en las cinco páginas, la cita con desarrollador y licencia, las licencias del repositorio y los perfiles.
- `tests/index-page.test.mjs`: ya no toma por páginas propias los enlaces externos a las licencias.
- Navegador: el pie cabe en la consola sin desplazar nada, y `metodologia.html#aviso` abre el aviso.

**Falta:** el texto completo de la AGPL en `LICENSE`. Tiene que ser la copia oficial (gnu.org), no reescrita.

**Completado el mismo día** (decisión del autor):
- **Licencia:** `LICENSE` es el texto oficial de la AGPL-3.0, descargado de gnu.org (34 523 bytes; SHA-256 0d96a4ff…abcb0).
- **Registro Mercantil:** la línea se quita.
- **Correo:** se guarda lo que haga falta para atender el mensaje y mejorar la aplicación; después se borra. El aviso da ese criterio en lugar de un plazo fijo.
- **Alojamiento:** Hostinger, con el centro de datos en Alemania (UE), según el autor (`CREDITS.hosting`).
- **Código fuente:** el aviso y `LICENSE.md` enlazan https://github.com/PepLogar/pensioneslabs3. El repositorio sigue privado hasta que el autor lo abra; antes habrá que decidir qué hacer con las copias de `data/sources`.
- El aviso ya no tiene nada «Pendiente». `tests/credits.test.mjs` lo comprueba.

## 25/11/2026 · Aplicación 1.77.0: «Beta» con la versión, y fallos y mejoras por correo

**Decisión del autor:** «Que aparezca claro, en la cabecera, la versión y que es una beta. También sería bueno incluir algo para que puedan enviar fácilmente comentarios sobre fallos y mejoras».

- **Etiqueta de versión.** La cabecera de las cinco páginas lleva, junto al nombre, la etiqueta «Beta · versión 1.77.0», en naranja. Al pasar el ratón: «Versión de pruebas: puede tener fallos y cambiar», con la metodología. «Beta» está en el HTML; el script (`src/shared/site-header.js`) añade la versión, que lee de `APP_VERSION`.
- **«✉ Fallos y mejoras»**, al lado. Abre el programa de correo del lector, dirigido a info@aisolutions.peplogar.com, con:
  - el asunto «Pensiones Lab 1.77.0 (beta): fallo o mejora»;
  - un hueco para el comentario;
  - debajo, los datos para reproducirlo: versión y metodología, página, enlace del escenario abierto y navegador.

  La página no envía nada. El lector ve el texto y puede cambiarlo o borrarlo antes de mandarlo. Si el escenario no cabe en un enlace, o el correo pasaría de 1 900 caracteres, se omite con una nota (adjuntar el JSON o pegar el enlace). Sin JavaScript, el enlace abre el correo con el asunto.
- El aviso legal ya cubre ese correo: quién lo recibe, para qué, cuánto tiempo se guarda y los derechos del lector.

**Comprobación.** `tests/site-header.test.mjs`: las cinco cabeceras, el contenido del correo y su límite de longitud. En el navegador, el correo de la consola sale con 609 caracteres, y Metodología carga sin errores.

## 25/11/2026 · Aplicación 1.78.0: portada, iconos e imagen para compartir

**Decisión del autor.** Una página de entrada con buen diseño, que sí se pueda navegar en el móvil. Debe:
- decir que la consola está pensada para ordenador: tiene demasiados ajustes para usarse en un teléfono, y por eso no hay versión para móvil;
- describir qué es Pensiones Lab y sus características;
- tener un único botón evidente para ir a la consola;
- decir que no es un simple simulador: hace falta conocer cómo funciona una economía, y «tú vas a ser el Consejo de Ministros», que decide impuestos, recortes en sanidad, deuda, reestructuraciones y rescates para encontrar la mejor solución.

**Hecho.**
- **La portada es `index.html`; la consola pasa a `consola.html`.**
  - Un enlace antiguo (`index.html#escenario=…`) sigue llevando a la consola con su escenario: la portada lo detecta en la cabecera, antes de dibujarse, y redirige.
  - Las exportaciones, el correo de comentarios y «Volver a la consola» apuntan ya a `consola.html`.
  - La importación del CSV de series acepta las dos direcciones en su cabecera.
- **Contenido de la portada, en bloques cortos:**
  1. «Tú eres el Consejo de Ministros», con el botón «Abrir la consola» y la nota de que es para ordenador.
  2. «No es un simple simulador»: las decisiones se mueven unas a otras, y hace falta entender la economía. La consola no da la respuesta: la busca el lector.
  3. «Lo que puedes decidir», en seis tarjetas: impuestos, gasto público (por partidas, sanidad incluida, con su tope), pensiones, el sistema, deuda y crisis (plazo, interés, rescate y quita) y el mundo.
  4. «Cómo está hecho», en ocho rasgos: por generaciones de 2026 a 2070, datos oficiales con fuente, contraste, veredicto, herramientas, escenarios que se guardan y comparten, privado y abierto.
  5. «¿Y en el móvil?»: el porqué de no tener versión para teléfono.
  6. «Qué no es».
  7. «Es una versión beta», con el enlace de comentarios.
  8. El pie común de créditos y licencias.

  Todo lo que se promete existe en la consola. Se comprobaron las siete partidas con sus topes (sanidad hasta el 13 %), los capítulos y los ajustes (105) y hasta 1 000 trayectorias en Riesgo.
- **Diseño.**
  - Sin nada de fuera: tipografía del sistema, ilustración e iconos en SVG propios.
  - Modo claro y oscuro, foco visible y sin movimiento si el lector lo pide.
  - A 375 px de ancho no hay desplazamiento lateral y el botón ocupa todo el ancho.
  - Su script (`src/pages/inicio.js`) solo pone la versión y el correo: unos 2 kB, sin motor ni datos.
- **Iconos e imagen para compartir** (`public/`, que ahora se copia tal cual al compilar):
  - `favicon.svg` en las seis páginas;
  - `apple-touch-icon.png` (180 px);
  - `og-image.png` (1 200 × 630), para la tarjeta que aparece al compartir el enlace.

  Las dos imágenes se generaron con Edge sin ventana a partir de HTML propio.
- **Límite:** `og:image` es una ruta relativa. Algunas redes piden la dirección completa: cuando haya dominio, conviene ponerla.

**Comprobación.** `tests/landing.test.mjs`: un solo botón a la consola, el aviso del móvil, la redirección de los enlaces antiguos, los iconos y que la portada no carga el motor. `credits` y `site-header` cuentan ya seis páginas. En el navegador se comprobaron escritorio, móvil (375 px), modo oscuro y la redirección.

**Dirección pública** (decisión del autor, el mismo día): https://demarquia.org/pensioneslab/, una carpeta del dominio, no su raíz.
- **Los enlaces que se escriben mantienen la carpeta.** El enlace del escenario que va en las exportaciones, el que se copia en la consola y el del correo de comentarios se construían con el dominio solo (`location.origin`), y habrían apuntado a demarquia.org/consola.html. Ahora usan la carpeta de la página (`appFolder`, `src/shared/credits.js`).
- **Portada.** `og:image` lleva la dirección completa (con su tamaño, 1 200 × 630), con `og:url` y un enlace canónico a https://demarquia.org/pensioneslab/.
- **Comprobado.** Se compiló y se sirvió `dist/` desde una carpeta `/pensioneslab/` en un servidor local:
  - la portada carga icono y versión;
  - la consola calcula (con el worker) y da «Se rompe en 2052 (al filo)»;
  - un enlace antiguo `index.html#escenario=…` llega a `consola.html` con su escenario.

  `tests/landing.test.mjs` comprueba los enlaces con la carpeta.

## 25/11/2026 · Aplicación 1.79.0: página de ayuda

**Decisión del autor.** Una ayuda en página aparte, que explique las partes básicas de la aplicación y cómo empezar. Lo importante:
- cómo volver a la configuración de hoy y resetear todos los ajustes, para empezar una partida nueva sin añadidos no deseados;
- cómo cambiar de sistema de pensiones;
- para qué sirven los preset y cómo usarlos.

**Hecho:** `ayuda.html`, con el aspecto de la portada y legible en el móvil. Su script es el de la portada (`src/shared/light-header.js`), sin motor ni datos.
- **1 · Empezar una partida nueva**, en primer lugar y destacada:
  - qué hace «Reglas de hoy»: devuelve todos los ajustes a España en 2026, también los de Ricos y empresas, Partidas y Calendario;
  - qué no toca: los escenarios guardados y tus límites;
  - que el botón apagado indica que ya estás ahí, y que Deshacer vuelve atrás;
  - el consejo de guardar antes de empezar y de cambiar una sola cosa cada vez.
- **2 · Las partes de la consola**, con un esquema propio en SVG de las cinco zonas numeradas: barra, ajustes, veredicto, gráficos y tabla.
- **3 · Cambiar de sistema**:
  - el desplegable «Sistema», con una línea para cada uno de los cinco;
  - que cambiar de sistema conserva el resto de los ajustes (para compararlos en limpio, primero «Reglas de hoy»);
  - la vista «Todos los sistemas», con su botón «Usar».
- **4 · Guardados y «Supuestos de otros»**: cómo guardar, abrir, borrar y llevar los escenarios a otro equipo. Los preset son los dos perfiles preparados, AIReF y Ageing Report: para qué sirven y cómo se abren. Abrir uno sustituye todos los ajustes, y Deshacer vuelve atrás.
- **5 · Primeros pasos:** cinco pruebas para aprender a mirar, sin respuesta correcta.
- **6 a 9:** cómo leer el veredicto (con las etiquetas exactas del motor), las otras herramientas, un glosario breve y «Si algo no va».
- **Enlaces:** «? Ayuda» en la cabecera de las cinco páginas de trabajo, y en la portada como texto bajo el botón, que sigue siendo el único.

**Comprobación.** `tests/help-page.test.mjs` compara los nombres de la ayuda con los de la consola, así que si se renombra algo, la prueba falla:
- los botones, incluido «Usar»;
- los cinco sistemas del desplegable;
- los siete capítulos y las cuatro pestañas;
- los dos grupos de «Guardados».

También comprueba que «Reglas de hoy» sustituye la configuración entera. En el navegador se comprobaron escritorio y móvil (375 px, sin desplazamiento lateral).

## 25/11/2026 · Paquete para Hostinger

**Decisión del autor:** «prepara el paquete para subirlo» a https://demarquia.org/pensioneslab/.

- **`npm run hostinger`** (`scripts/prepare-hostinger-package.mjs`). Hace una compilación aislada y la comprueba:
  - solo las siete páginas, los tres archivos de `public/` y `assets/`;
  - todas las referencias locales resuelven;
  - ninguna ruta empieza en la raíz del dominio, porque no funcionaría dentro de la carpeta.
- **El ZIP** lleva solo los archivos de la web, en su raíz, para descomprimirlo dentro de `public_html/pensioneslab`. Al lado, fuera del ZIP para no publicarlos, van el README con los pasos en hPanel, `inventory.json` (commit, versiones y huella de cada archivo) y la SHA-256 del ZIP.
- **Corrección en los dos empaquetadores:** una página nombrada dentro de un módulo (`'consola.html'`) se resuelve desde la raíz del documento, como hace el navegador, no desde `assets/`.
- **Generado:** `output/hostinger/pensioneslab-1.79.0-2026-11-25.zip`, desde el commit 6190f56.
  - 33 archivos y 129 referencias comprobadas.
  - SHA-256 F928E177…4C3D.
  - Descomprimido y servido desde `/pensioneslab/`, responden las siete páginas, el icono y la imagen, y la consola da «Se rompe en 2052 (al filo)».
  - No se ha subido nada.

**Publicado el 25/11/2026.** El autor subió la 1.79.0 a https://demarquia.org/pensioneslab/. Hubo dos tropiezos:
- primero, el ZIP se subió sin extraer, y la carpeta daba 403;
- después, se extrajo en una subcarpeta y en el administrador de archivos de otra web de la cuenta.

Desde fuera, saltando la caché del CDN, responden las siete páginas, los iconos y la imagen, y el ZIP ya no está. En el navegador, la consola calcula sin errores: «Se rompe en 2052 (al filo)», con la deuda en el 111 % en 2050 y el 180 % en 2070. El README del paquete avisa ahora de esos dos tropiezos.

## 25/11/2026 · Aplicación 1.80.0: los sistemas y sus supuestos

**Decisión del autor.** Una parte que diga de qué supuestos parte cada sistema, «bien detallado, porque es lo primero que se debe mirar: los supuestos desde los que se parte y cómo los maneja cada sistema».

**Hecho.**
- **Metodología › «Los sistemas y sus supuestos»**, la segunda sección, justo después de la Ficha (`src/domain/system-assumptions.js`).
  - **Lo que comparten todos**, en nueve puntos:
    - la misma España de 2026;
    - lo ganado hasta 2026 se respeta;
    - se cotiza lo mismo, el 22,15 %, y solo cambia a dónde va la parte de jubilación;
    - cada aportación va a un solo destino;
    - no hay fondo puente;
    - la edad sube como en el Ageing Report y la AIReF;
    - el mismo mundo y los mismos mercados (3 % real, 0,5 % de comisión);
    - el freno de 2023 solo actúa por defecto en Reparto.
  - **Una ficha por cada uno de los siete sistemas** de la comparación, incluidos Capitalización de golpe y Mixto de golpe, marcados como fuera de la lista «Sistema». Cada ficha dice:
    - qué es y cómo se calcula la pensión;
    - quién entra y cuándo, y a dónde va la cotización;
    - dónde se invierte el fondo, con la rentabilidad neta del motor (4,1 % con el fondo común y la cartera de dividendos; 2,5 % con la equilibrada);
    - qué pasa con las pensiones de hoy y si actúa el freno de 2023;
    - los ajustes que fija al elegirlo, con los nombres y las opciones de la consola;
    - la parte de la cotización que va a reparto, nocionales y fondo en 2027, 2030, 2035, 2040, 2050, 2060 y 2070, según la mide el motor;
    - en las transiciones, la parte que va al fondo según la edad en 2026, con la función del propio motor;
    - la deuda de 2050 y 2070, la pensión frente al salario y el fondo.
  - Las cifras medidas se guardan en `data/external-contrast.json` (sección 6 de `scripts/contrast-external.mjs`), así que la página no calcula nada al abrirse.
- **Corrección de lo dicho antes en la conversación:** en el Mixto progresivo los mayores de 48 también entran, con menos. Hasta 40 años en 2026 llevan el 50 %; con 44, el 37 %; con 48, el 24 %; con 60, el 14 %. En 2027 todavía no va nada al fondo: es el 21 % en 2040 y el 50 % en 2070, a medida que fallecen los pensionistas de hoy.
- **Ayuda › «De qué supuestos parte cada sistema»**, después de «Cambiar de sistema»: lo común y cómo los maneja cada uno, en lenguaje llano, con enlace a las fichas.
- **Consola:** al elegir un sistema (en el desplegable o con «Usar»), la barra de estado dice en una frase de qué parte y dónde están sus supuestos. Como el aviso de un enlace, se mantiene después del primer «Calculando…».

**Comprobación.** `tests/system-assumptions.test.mjs`:
- cada sistema tiene ficha, cifras y aviso;
- las partes guardadas son las del motor;
- los textos coinciden con las constantes de cada sistema;
- el reparto por edad es el que dicen las fichas;
- el freno solo actúa en Reparto;
- la sección va justo después de la Ficha, y la ayuda la enlaza.

En el navegador, al elegir Mixto progresivo sale el aviso y «Se rompe en 2046 (al filo)», y Deshacer vuelve a Reparto.

**Publicada la 1.80.0 el 25/11/2026** en https://demarquia.org/pensioneslab/, desde el paquete `pensioneslab-1.80.0-2026-11-25.zip` (commit 1fc69bc, SHA-256 82B615AE…66D5).

Comprobado desde fuera, saltando la caché del CDN:
- las siete páginas, los iconos y la imagen responden;
- el ZIP ya no está;
- la portada carga el script del paquete nuevo.

En el navegador:
- la cabecera dice «Beta · versión 1.80.0»;
- Metodología abre con «Los sistemas y sus supuestos» y sus ocho apartados;
- la consola da «Se rompe en 2052 (al filo)», sin errores.

## 1.81.0 · La consola apaga lo que no actúa con el sistema elegido (25/11/2026)

**Qué se vio.** Con «Reparto (hoy)», el capítulo «El sistema» mostraba en negro, como si actuaran:
- los ajustes del cambio a un fondo (edad de corte, años, parte que acaba en el fondo, cómo se hace, parte pública, doble relevo);
- dónde se invierte el fondo;
- la mezcla, con sus claves internas en inglés: «payg 34 % · ndc 33 % · funded 33 %».

Los de nocionales, en cambio, sí salían en gris.

**Medido con el motor.** Moviendo cada ajuste en cada sistema:
- en Reparto y en Nocionales ninguno cambia nada: no hay fondo;
- la cotización adicional a una cuenta propia sí actúa en todos;
- la mezcla actúa en el Mixto de golpe y en el Mixto con ahorro propio;
- dónde se invierte y el doble relevo actúan en los cuatro sistemas con fondo.

**Cambio.** Esos ajustes pasan a la lista de sistemas en que actúan (`SETTING_SYSTEMS`):
- los del cambio a un fondo y dónde se invierte: en los cuatro sistemas con fondo;
- la mezcla: en los tres mixtos.

Con Reparto o Nocionales salen en gris, como los de nocionales; se conservan y vuelven a negro al elegir un sistema con fondo. La mezcla se lee «Reparto 34 % · Nocionales 33 % · Fondo 33 %». El motor no cambia: los resultados son los mismos.

**Pendiente, sin tocar.** Dentro de un sistema con fondo, algunos ajustes solo actúan con ciertas formas de hacer el cambio. Por ejemplo, «años que dura» no cambia nada en el Mixto progresivo, que pasa al fondo según fallecen los pensionistas. Siguen en negro.

**Comprobación.** `tests/setting-systems.test.mjs`:
- en Reparto y Nocionales, moverlos todos a la vez deja el resultado igual, y salen en gris;
- la mezcla se lee en castellano.

En el navegador, con Reparto todos salen en gris salvo la cotización adicional, y con el Mixto progresivo vuelven a negro.

**Paquete 1.81.0 para Hostinger (25/11/2026).** `output/hostinger/pensioneslab-1.81.0-2026-11-25.zip`, del commit 4841310:
- 33 ficheros y 1,1 MB comprimido;
- SHA-256 3639B27A…D5133;
- las páginas en la raíz del ZIP;
- lleva la mezcla en castellano y las listas nuevas de sistemas.

**Publicada la 1.81.0 el 25/11/2026** en https://demarquia.org/pensioneslab/.

Comprobado desde fuera, saltando la caché:
- las siete páginas y los iconos responden;
- el ZIP y la carpeta anidada no están;
- la consola carga el script del paquete.

En el navegador:
- la cabecera dice «Beta · versión 1.81.0»;
- con Reparto, los ajustes de fondo y la mezcla salen en gris;
- la mezcla dice «Reparto 34 % · Nocionales 33 % · Fondo 33 %»;
- «Se rompe en 2052 (al filo)», sin errores.

## 1.82.0 · Consola y textos de la revisión adversarial (26/11/2026)

Arregla los puntos 9 a 22 de `docs/REVISION-ADVERSARIAL-2026-11-25.md`. El motor no cambia: los resultados son los mismos y no hace falta recalcular.

**Ajustes en gris.** Corrige dos errores de la 1.81.0 y uno anterior, medidos con el motor:
- **Cotización adicional:** con una cotización adicional a una cuenta propia, «Dónde se invierte el fondo» y la comisión actúan también en Reparto y en Nocionales, porque hay un fondo.
- **«Cómo se hace» en Reparto:** actúa mientras el freno de 2023 pueda aplicarse, porque cualquier modo distinto de «Ninguno» deja la ley de hoy y apaga el freno. En Nocionales no actúa. Los demás ajustes de transición no actúan en Reparto ni en Nocionales con ningún modo.
- **Comisión del Mixto progresivo:** actúa, porque su fondo común la limita al 0,15 % pero por debajo sí cuenta. Su ayuda lo dice.

**Pensión pagable.** La congelación y el recorte se aplican solo a la parte pública: pagable = (jubilación pública × Φ + renta de los fondos) / jubilados. Afecta a la columna «Pagable €/mes» y a la serie `pension_pagable_mensual`. Con Capitalización devuelve unos 200 €/mes en 2070 que antes se recortaban. Está explicado en `docs/modelo/03` §3.12.

**Casillas de la consola:**
- **Valores fuera de la lista.** Un valor que no está en la lista, por ejemplo de un enlace, un fichero o un escenario guardado, se muestra como «Otro valor (…)» en vez de pasar por la primera opción. Pasa también en el selector de sistema.
- **Límites.** La consola aplica el mínimo y el máximo de cada casilla. Fuera de ellos, dice «Entre X e Y» y no cambia nada.
- **Recorte de otros gastos.** Con un plan del Calendario, la casilla dice «Un plan propio», y el plan se cambia en esa pestaña. Antes mostraba «−1 % recorte», y escribir en ella borraba el plan.
- **«Reglas de hoy».** Se apaga cuando la configuración ya es la de hoy: compara valores, no el orden de las claves.
- **«Ricos y empresas».** Sin puntos de cotización extra, deja el tipo de hoy exacto, y «Cotización» ya no sale como cambiada.

**Textos:**
- **El semáforo** dice los años seguidos de `riskSustainYears`, no siempre «dos».
- **«Al filo»** dice «menos de 0,01» en vez de «0,00 puntos».
- **«Y con él llega a 2070»** solo aparece si la medida del lector llegó con el riesgo ya alto y el rescate deja años por delante.
- **El Excel** rotula las filas anteriores a 2026 del contrafactual «Contrafactual simulado 1985-2025», no «Histórico».
- **`docs/modelo/03`** ya no contradice al código:
  - explica `paygAccrualYears`;
  - da la revalorización real de 2028-2030 con la opción de la AIReF.

**Comprobación.** `tests/review-console-182.test.mjs` y `tests/setting-systems.test.mjs`, que miden con el motor los casos de los ajustes en gris.

**Pendiente.** Los ocho fallos del motor de la revisión (1-8), que piden versión de metodología y recálculo.

## 1.83.0 · Metodología 1.76.0: los fallos del motor de la revisión adversarial (26/11/2026)

Arregla los puntos 1 a 8 de `docs/REVISION-ADVERSARIAL-2026-11-25.md`. Cambian los resultados, así que se regeneran:
- la referencia del motor (`tests/fixtures/engine-reference-1.76.0.json`);
- las huellas;
- `data/external-contrast.json`.

El estado guardado no cambia (STATE_VERSION 36), porque no hay ajustes nuevos.

**1. Mortalidad de las cohortes.**
- **Qué pasaba:** una cohorte se construye con la población de mitad de año, así que la mitad nació un año antes que su etiqueta. EUROPOP2025 aplica m_x según la edad que se cumple en el año, y el motor la aplicaba medio año más joven.
- **Cambio:** supervivencia y divisores de renta a la edad + 0,5, con `COHORT_AGE_SHIFT` (`src/current-cohorts-v10.js`). También en el contrafactual de 1985.
- **Lo que no cambia:** la esperanza de vida a los 65 del vínculo legal y los años de cobro a los 65 siguen en la edad exacta.
- **Efecto en Reparto, medido solo:** un 1,8 % menos de jubilados en 2050. La deuda de 2050 baja unos 2,5 puntos, y la de 2070, unos 7,5.

**2. Bulto de jubilaciones de 2027.**
- **Cambio:** los ocupados de 65 años o más en 2026 siguen a los de 64: el mismo tamaño por unidad de peso, con su edad de jubilación aún por delante. Lo que el 65–74 del Ageing Report pide de más va a los grupos jóvenes, así que el total de ocupados de 2026 no cambia (22,44 millones).
- **Efecto:** las altas de 2027 pasan de 540.000 a 368.000 (observadas, unas 371.000), y las de 2028, de 433.000 a 382.000.

**Recalibración del corto plazo de la AIReF.** Sin el bulto, salen menos jubilados en 2027 y el empleo crece distinto en 2027-2030. Se recalibran `boost` y `productivity` (`src/shared/short-run-employment.js`) con los ajustes de partida, para que el empleo equivalente y el PIB real vuelvan a crecer como los de la AIReF: 1,9, 1,8, 1,6 y 1,5 %, y 2,0, 1,9, 1,8 y 1,7 %. Los impulsos de entrada pasan a 3,3 %, 33,3 %, 35,2 % y 40,9 % (antes 2,9 %, 28,3 %, 33,2 % y 39,8 %).

**3. Fondo cautivo.** Los jubilados cobran lo que el Estado paga por los bonos, menos la comisión. Se quita la media represión que nadie pagaba.

**4. Quita al fondo cautivo.** Con «solo nominal», el fondo pierde exactamente la quita sobre su valor, porque tiene los bonos a su nominal. Ya no depende del tipo de descuento.

**5. Rentas del fondo.** Cada cohorte guarda el tipo de su renta al jubilarse (`annuityHalfRate`) y la ajusta por lo que rinde por encima de ese tipo. Lo que se deje de pagar porque una reserva se agota sale en `fundedAnnuityShortfall`.

**6. «Sin rescate» con una medida propia.** El motor usa la misma regla que el texto (`hasActiveRescue`, `src/shared/stress-premium.js`): si el lector tiene una medida fechada, hay rescate y la prima de crisis se retira en él.

**7. Objetivo del 0 % al fondo.** Un sistema mixto con un 0 % no manda nada al fondo, de forma continua con objetivos pequeños. Antes saltaba al mixto de golpe, con un 33 %.

**8. Letras en los vencimientos de 2027.**
- **Cambio:** se quitan de la banda de 2027 los 58.000 M€ de letras, el 3,70 % del total, leído en la escala del gráfico del Tesoro. El resto se normaliza como antes (`es-treasury-2026-09-debt-policy-v3`).
- **Efecto:** las necesidades brutas de 2027 bajan unos 3,6 puntos de PIB, y el Mixto de golpe ya no tiene un año de riesgo alto falso en 2027.

**Resultados con los ajustes de partida, de la 1.82 a la 1.83:**

| Sistema | Se rompe | Deuda 2050 | Deuda 2070 | Gasto en pensiones 2050 |
|---|---|---|---|---|
| Reparto | 2052 → 2054 (al filo) | 110,7 → 104,4 | 180,5 → 169,5 | 15,42 → 15,21 |
| Nocionales | 2066 → 2066 (pensión) | 98,3 → 92,2 | 114,1 → 105,7 | 13,62 → 13,44 |
| Mixto progresivo | 2046 → 2047 | 129,6 → 124,1 | 218,3 → 208,0 | 13,74 → 13,55 |
| Mixto con ahorro propio | 2046 → 2047 | 129,9 → 123,6 | 215,1 → 203,3 | 14,22 → 14,02 |
| Mixto de golpe | 2039 → 2040 | 151,9 → 145,0 | 234,8 → 221,4 | 13,71 → 13,52 |
| Capitalización de golpe | 2027 → 2027 | 259,1 → 251,2 | 500,3 → 476,8 | 12,05 → 11,84 |
| Fondo desde 1985 | aguanta | 80,4 → 69,8 | 34,0 → 22,0 | 6,40 → 6,37 |

El orden de los sistemas no cambia.

**La palanca de la edad pesa más.** Con Reparto y la edad de jubilación en 66, se rompe en 2062, al filo, con una deuda del 142 % en 2070. Con 67, aguanta hasta 2070, con un 121 %. Hasta la 1.75, con 67 se rompía, y la prueba de `npm run sim` lo daba por hecho. Ahora acepta los dos veredictos.

**Reparto sigue al filo.** En 2053, las necesidades brutas quedan a 0,08 puntos del umbral, y con +10 puntos básicos de tipo real la ruptura vuelve a 2053. La narrativa:
- rescate en 2055 y quita en 2058;
- con «sin rescate», impago en 2056.

**Los perfiles de otros se alejan de lo publicado.** Sus ajustes siguen tal como los publican las instituciones (decisión del 24/11); solo cambian los márgenes de las pruebas y los textos:
- **Ageing Report:** gasto medio de 2022–2050 del 14,25 % (publicado, 14,6 %) y del 16,1 % en 2050 (16,3 %). Hasta la 1.75 quedaba a menos de 0,1 puntos, en parte porque las cohortes morían medio año más jóvenes. Margen: 0,4 puntos.
- **AIReF:** 15,7 % en 2050 (16,3 %) y deuda de 2050 del 115 % (123 %). Márgenes: 0,7 puntos y 9 de deuda.

**Textos actualizados con las cifras nuevas:**
- **Impuestos sin modelo propio:** fijos, deuda de 2070 del 220 % y ruptura en 2047, no en 2054.
- **RETA:** sin la reforma, deuda de 2050 del 111,4 % y ruptura en 2051.
- **`docs/modelo/04`, «Al filo»:** 0,08 puntos en 2053.

**Comprobación.** `tests/methodology-176.test.mjs` tiene una prueba por punto. Se actualizan:
- los años de la narrativa (`tests/round-13.test.mjs`);
- el exceso del caso de presión del freno de 2023 (unos 0,0008).

## Por qué los perfiles del Ageing Report y de la AIReF se alejan de lo publicado (26/11/2026, 1.83.0)

Medido con el motor, sin cambiar nada.

**1. Antes coincidían, en parte, por dos errores.** Gasto en pensiones del perfil del Ageing Report:

| | Media 2022–2050 | 2050 |
|---|---|---|
| 1.82 | 14,53 % | 16,34 % |
| 1.83 sin la mortalidad nueva | 14,37 % | 16,34 % |
| 1.83 | 14,25 % | 16,12 % |
| Publicado, actualizado como la regla | 14,6 % | 16,3 % |

- **El bulto de altas de 2027** sumaba 0,16 puntos a la media, porque inflaba los primeros años.
- **La mortalidad medio año más joven** sumaba 0,12 a la media y 0,22 a 2050.
- **En el perfil de la AIReF** pasa lo mismo: 14,28 → 14,01 de media y 15,88 → 15,67 en 2050.
- **La recalibración del corto plazo** apenas cuenta: 0,02 puntos.

**2. La mortalidad nueva es la buena también para el Ageing Report.** La convención se comprobó en las dos ediciones: P(x+1, t+1) − migración = P(x, t) · (1 − q(m_t(x+1))).
- **EUROPOP2023:** error medio de 0,00001 con m_t(x+1), frente a 0,0049 con m_t(x).
- **EUROPOP2025:** 0,00002 frente a 0,0049.

**3. Dónde queda la distancia.** Se compara con el Ageing Report actualizado (× 0,9457), con su población:
- **No está en 2050:** −0,22 puntos.
- **Está a mitad de camino:** 14,58 % frente a 15,33 % en 2040 (−0,75).
- **Viene de la jubilación:** 11,25 % frente a 12,31 % en 2040 (−1,06). Las otras pensiones, que siguen la ratio del Ageing Report, salen 0,31 por encima.

**4. Ni las altas ni la pensión media lo explican.**
- **Altas:** en 2030–2040 crecen más en el simulador (+52 %) que las implícitas del Ageing Report (+43 %, gasto en altas entre tasa de sustitución inicial). Las de 2027 coinciden con las observadas (368.000 frente a unas 371.000).
- **Pensión media frente al salario:** cae casi igual (−6,9 % frente a −7,4 %).
- **Lo que difiere es el número de jubilados acumulado.** El Ageing Report implica unos +25 % de pensionistas de jubilación en la década (su gasto de jubilación, +18,1 %, ajustado por su pensión media y sus cotizantes). El simulador hace +21 %.
- **Cobertura (jubilados entre población de 65 años o más, EUROPOP2023):** en el simulador baja de 0,69 en 2026 a 0,64 en 2035–2040 y sube a 0,71 en 2050. Los pensionistas de 65 años o más del Ageing Report entre esa población van de 0,81 a 0,79 y a 0,86, pero incluyen viudedad e incapacidad, así que no son comparables del todo.
- **Mortalidad de los jubilados:** en el simulador mueren un 3,9 % al año en 2030, frente al 3,3 % de toda la población de 65 años o más. Encaja con que entre los jubilados haya más hombres, y con las bajas observadas de jubilación, alrededor del 4 % del stock.

**5. Lo que no se puede cerrar con el anexo.** El anexo no da el número de pensionistas de jubilación ni su mortalidad, solo el total, los de 65 años o más y el gasto por clases. Para saber si el Ageing Report supone más entradas, menos muertes o más cobertura de las mujeres (su «efecto cohorte»), haría falta la ficha de España del Ageing Report, que no está en el proyecto.

**Deuda de la AIReF, 115 % frente a 123 %.** Sigue la explicación del 24/11 (saldo primario), con unos 7 puntos menos por el menor gasto en pensiones de la 1.76.

**Sin cambios.** Los perfiles siguen tomando los supuestos como los publican.

### Ficha de España del Ageing Report 2024: la incapacidad que pasa a jubilación a los 65 (26/11/2026)

**Fuente.** Comisión Europea, *2024 Ageing Report – Country fiche for Spain* (18/04/2024), descargada de economy-finance.ec.europa.eu el 26/11/2026. Está en `data/sources/ar2024-fiche-es/2024-ageing-report-country-fiche-Spain.pdf`, fuera de git: 1.305.914 bytes, SHA-256 073dca6b182b575cb78abe236e77db5014e78319cd0a0563e7ddaa161a307e3d.

**Lo que dice la ficha:**
- **Cuadro 13:** la cobertura de la jubilación contributiva, como parte de todos los pensionistas, es del 67 % en 2022, el 69 % en 2030, el 73 % en 2040, el 77 % en 2050 y el 78 % en 2060 y 2070. Con su total de pensionistas, salen 7,68 millones de jubilados en 2030, 9,85 en 2040 y 12,02 en 2050.
- **Cuadro 17:** altas de jubilación, 427.000 en 2030, 550.000 en 2040 y 527.000 en 2050. Las del simulador, con el perfil, son 429.000, 585.000 y 535.000: las entradas coinciden.
- **Págs. 11 y 60 de la ficha (10 y 59 del PDF):** las pensiones de incapacidad se registran como de jubilación a los 65 años, y el modelo no tiene altas de incapacidad después de los 64. Esas personas entran en el stock de jubilación sin contar como altas.

**Lo que falta en el simulador:**
- **Dónde se pierden:** sus «otras pensiones» siguen la ratio del Ageing Report (gasto total − jubilación contributiva), que ya saca la incapacidad a los 65 (`otherPensionSpendingShare`, `src/model-current-v10.js:186`). Sus jubilados solo salen de quienes trabajan. Así, quienes pasan de incapacidad a jubilación después de 2026 no están en ningún sitio.
- **Cuánto son:** la Seguridad Social, a 1/9/2026, cuenta 330.614 pensiones de incapacidad de 60–64 años (62 % hombres, 1.344 €/mes), 119.171 de 65–69 y casi ninguna desde los 70. Son unas 66.000 personas al año.
- **Estimación (supuestos):** las entradas siguen la población de 65 años y la tasa de incapacidad de 60–64 del cuadro A2; mortalidad de EUROPOP y pensión constante en euros reales. Gasto que falta, en % del PIB:

| | 2030 | 2035 | 2040 | 2045 | 2050 | 2060 | 2070 |
|---|---|---|---|---|---|---|---|
| Perfil del Ageing Report (EUROPOP2023) | 0,26 | 0,54 | 0,77 | 0,94 | 1,01 | 0,95 | 0,84 |
| Reglas de hoy (EUROPOP2025) | 0,25 | 0,53 | 0,74 | 0,89 | 0,97 | 0,93 | 0,86 |

**Lo que explica:**
- **Hasta 2040, casi toda la distancia en jubilación** con el Ageing Report: −0,41, −0,91 y −1,06 en 2030, 2035 y 2040.
- **Después la sobrepasa.** En 2050 faltan 0,55 y la estimación da 1,01. En los años 2040 el simulador da más altas que el Ageing Report (585.000 frente a 550.000 en 2040). Aún no está medido por qué.
- **En 2050, la coincidencia de antes era otra vez casual:** dos diferencias de signo contrario.

**Pendiente, decisión del autor.** Arreglarlo es un cambio del motor que afecta a todos los sistemas: añadir esas entradas a la jubilación pública a los 65, con la pensión media de incapacidad y la mortalidad de las cohortes. Sumaría alrededor de 0,75 puntos de gasto en 2040 y 1 punto en 2050, y adelantaría las rupturas.

## 1.84.0 · Metodología 1.77.0: la incapacidad pasa a jubilación a los 65 (26/11/2026)

Decisión del autor («Sí, añádela»), tras la ficha de España del Ageing Report (entrada anterior).

**Cambio.**
- **Quién entra:** cada año, desde 2027, entran en la jubilación pública a los 65 los pensionistas de incapacidad que cumplen esa edad. Son un quinto del stock de 60–64 de 2026, según la población de 65 años y la tasa de incapacidad del cuadro A2 (`data/disability-retirement-2026.js`).
- **Con qué pensión:** la media de incapacidad de 60–64, que sigue a los salarios hasta la entrada.
- **Cómo entran:** como jubilados con pensión protegida, sin fondo, sin cuenta nocional y sin reparto nuevo, por el enganche `retirementEntries` del núcleo. Se cuentan en `reclassifiedRetirementEntries`, no en las altas.
- **Lo que no cambia:** las otras pensiones siguen la ratio del Ageing Report, que ya las sacaba a los 65.
- **El contrafactual de 1985** no lo lleva: es un experimento sintético con su propia apertura.

**Efecto.** Unas 66.000 entradas al año, 1,3 millones de jubilados más en 2050 y alrededor de 1 punto de PIB de gasto. Afecta a todos los sistemas, porque esas pensiones son públicas en todos.

| Sistema | Se rompe (1.76 → 1.77) | Deuda 2050 | Deuda 2070 | Gasto en pensiones 2050 |
|---|---|---|---|---|
| Reparto | 2054 → 2049 (al filo) | 104,4 → 117,1 | 169,5 → 209,1 | 15,21 → 16,32 |
| Nocionales | 2066 → 2057 (al filo) | 92,2 → 104,9 | 105,7 → 141,8 | 13,44 → 14,55 |
| Mixto progresivo | 2047 → 2043 (al filo) | 124,1 → 137,1 | 208,0 → 251,0 | 13,55 → 14,66 |
| Mixto con ahorro propio | 2047 → 2043 (al filo) | 123,6 → 136,6 | 203,3 → 246,1 | 14,02 → 15,13 |
| Mixto de golpe | 2040 → 2037 (al filo) | 145,0 → 158,6 | 221,4 → 267,0 | 13,52 → 14,62 |
| Capitalización de golpe | 2027 → 2027 | 251,2 → 266,0 | 476,8 → 544,8 | 11,84 → 12,94 |

El orden de los sistemas no cambia.

**Reparto.**
- **Al filo:** las necesidades brutas de 2048 quedan a 0,18 puntos del umbral, y con +10 puntos básicos de tipo real la ruptura pasa a 2047.
- **Narrativa:** rescate en 2050 y quita en 2053; con «sin rescate», impago en 2051.
- **La edad:** con 66 se rompe en 2053, y con 67, en 2058 (en la 1.76 aguantaba).

**El Ageing Report, ahora.** Con sus supuestos, el simulador sigue su gasto actualizado hasta 2040: 13,68, 14,58 y 15,42 % en 2030, 2035 y 2040, frente a 13,55, 14,61 y 15,33 %. Después lo supera: +0,58 en 2045, +0,97 en 2050 y +1,19 en 2060.
- **Por qué:** en los años 2040 el simulador da más altas de jubilación (unas 600.000 al año, frente a unas 540.000 del Ageing Report, cuadro 17).
- **Hasta la 1.76** esa diferencia tapaba la de la incapacidad.
- **Es lo siguiente que hay que mirar.**

**Perfiles.**
- **Ageing Report:** 14,85 % de media y 17,3 % en 2050 (margen de 1,1 puntos).
- **AIReF:** 16,8 % en 2050 y deuda del 129 % (márgenes sin cambio).
- **Los textos de los perfiles** lo dicen con las cifras del motor.

**Textos actualizados:**
- **Impuestos sin modelo propio:** fijos, deuda de 2070 del 263 % y ruptura en 2045.
- **RETA:** sin la reforma, deuda de 2050 del 124,3 % y ruptura en 2047.
- **`docs/modelo/01`, `03` y `04`.**

**Comprobación.** `tests/methodology-177.test.mjs`:
- las entradas y su tamaño;
- que se pagan como pensión protegida;
- que las otras pensiones no cambian;
- que el gasto sigue el del Ageing Report hasta 2040.

Se regeneran la referencia del motor (`engine-reference-1.77.0.json`), las huellas y el contraste.

### Por qué el simulador da más altas de jubilación en los años 2040 (26/11/2026, 1.84.0)

Medido con el motor y el perfil del Ageing Report, sin cambiar nada.

**Dónde está el exceso.** Altas por década, frente al cuadro 17 de la ficha (interpolado entre sus años):
- **2030–2040:** 4,91 millones en los dos.
- **2040–2050:** 5,97 millones frente a unos 5,4–5,6. El exceso es de unas 400.000–500.000 altas, con un pico de 633.000 en 2044.
- **2050–2060:** 4,89 frente a 4,93.

**Altas entre población de 66 años:**

| | 2030 | 2035 | 2040 | 2044 | 2050 | 2060 |
|---|---|---|---|---|---|---|
| Simulador | 0,63 | 0,64 | 0,76 | 0,82 | 0,85 | 0,83 |
| Ageing Report | 0,62 | — | 0,72 | — | 0,84 | 0,80 |

El simulador salta entre 2035 y 2040, y el Ageing Report sube poco a poco.

**Causa: el escalón de la apertura.**
- **Quién se jubila:** en el simulador, solo los que estaban ocupados en 2026, más las entradas posteriores.
- **Cómo se reparten esos ocupados por edad** (`initialCohorts`, `src/current-cohorts-v10.js`): con una tasa plana dentro de cada grupo del Ageing Report. Con EUROPOP2025 es el 80 % de la población a todas las edades de 25 a 54, y el 67 % desde los 55 (con EUROPOP2023, 83 % y 68 %).
- **Qué produce:** las generaciones nacidas hasta 1971 llegan a la jubilación con una cobertura del 67 %, y las nacidas desde 1972, que se jubilan hacia 2038, con la del 80 %.
- **Lo que pasa en la realidad:** el empleo baja poco a poco desde los 45.
- **Lo que hace el Ageing Report:** su modelo de empleo por edad simple lo suaviza.

**Lo que haría falta.** Repartir los ocupados de 2026 por edad simple con una tasa que baje dentro de cada grupo, por ejemplo con las tasas de empleo por grupos de 5 años de la EPA del INE, manteniendo el total de cada grupo. Bajaría el pico de altas de los años 2040 y el exceso sobre el Ageing Report desde 2045. Pide un dato que no está en el proyecto y un cambio del motor.

### Las altas de los años 2040: el escalón no basta, la causa es de estructura (26/11/2026, 1.84.0)

**Dato descargado.** INE, EPA, tabla 65109 «Ocupados por sexo y grupo de edad», media de 2025 T4 a 2026 T3 (`data/sources/epa-2026/ine-65109-ocupados-sexo-edad.json`, SHA-256 6fff72fa674247c4e50cce8e89ada4db03eee4db5cfe7a2cc129d3bf3b443e70). Se resume en `data/epa-employment-2026.js`, que el motor todavía no usa.

**Prueba (deshecha).** Se repartieron los ocupados de 2026 dentro de cada grupo del Ageing Report con la tasa de la EPA por grupos de 5 años y sexo.
- **El reparto queda escalonado:** 84 % a los 40–44, 82 % a los 45–49, 80 % a los 50–54, 73 % a los 55–59 y 60 % a los 60.
- **Las altas no mejoran:**

| | 2030 | 2040 | Década 2040–2050 | 2050 |
|---|---|---|---|---|
| 1.84 | 429.000 | 585.000 | 5,97 M | 535.000 |
| Con la EPA | 394.000 | 576.000 | 6,06 M | 560.000 |
| Ageing Report | 427.000 | 550.000 | ≈5,5 M | 527.000 |

**Lo que revela.**
- **Quién se jubila:** en el simulador, solo quienes estaban ocupados en 2026, más los que entran después. La cobertura de cada generación es su tasa de empleo de 2026.
  - **Generaciones de 1962–1971:** del 60 al 73 %. Se quedan cortas: en la realidad, y en el Ageing Report, también se jubila quien estaba en paro o inactivo con una carrera cotizada.
  - **Generaciones de 1972–1986:** del 80 al 84 %, más las entradas, todas se jubilan. Se pasan.
- **Por qué casaba 2030:** el reparto plano de 55–64 inflaba el empleo de los 60–64 y compensaba lo primero por casualidad.
- **Altas entre población de 66 años** con la EPA: 0,58 en 2030 y 0,89 en 2050. El Ageing Report da 0,62 y 0,84.

**Arreglo de fondo, pendiente de decisión del autor.** Dar a cada generación la cobertura de jubilación de toda su carrera, no la de su empleo en 2026:
- jubilar también a los no ocupados con carrera;
- no jubilar a todos los ocupados.

Por ejemplo, calibrar por generación la parte de la población que llega a una pensión contributiva con las altas del cuadro 17 y la población de su edad (R), y usar la EPA para el reparto por edad y sexo. Es un cambio del motor mayor que los anteriores.

### Cobertura de jubilación por generación: diseño y código, apagado (26/11/2026)

Decisión del autor: adelantar el diseño y el código esta noche; calibrar y encender otro día. Apagado, el motor da exactamente los mismos resultados (pasan `tests/engine-reference` y `tests/engine-identity`), así que no hay que recalcular nada.

**Interruptor.** `data/career-coverage-2026.js` (`enabled: false`). El modelo acepta otra tabla con la opción `careerCoverageTable` de `createCurrentModelV10`; así lo prueban los tests y así se calibrará.

**Qué hace encendido** (`src/current-cohorts-v10.js`, `initialCohorts`; `src/current-simulation-core-v10.js`, al jubilarse):
1. **Reparto de los ocupados de 2026** por edad y sexo, dentro de cada grupo del Ageing Report, con las tasas de la EPA por grupos de 5 años (`data/epa-employment-2026.js`). Los totales de cada grupo no cambian. Los de 65 años o más siguen continuando a los de 64.
2. **No ocupados con carrera (`extra`).** Una parte de la población de cada generación y sexo, sin empleo en 2026, se añade a las cohortes.
   - No trabaja ni cotiza, y no cuenta como ocupada (`inactive`).
   - Lleva su derecho anterior por `inactiveCareerShare` (0,7) de una carrera completa.
   - Se jubila a su edad, como jubilada y como alta.
3. **Carrera incompleta (`noClaim`).** Una parte de los ocupados de 2026 de cada generación trabaja y cotiza, pero al jubilarse no llega a la pensión contributiva pública.
   - Pierde el derecho anterior y el de reparto nuevo, y su saldo nocional se anota como extinguido.
   - Cobra su fondo privado si lo tiene.
   - No cuenta como jubilada (S).

**Comprobación.** `tests/career-coverage.test.mjs`, con una tabla de ejemplo:
- apagado no hace nada;
- los ocupados de 2026 suman lo mismo;
- los no ocupados con carrera no trabajan y suman jubilados;
- los de carrera incompleta cotizan, no suman jubilados, y las cuentas nocionales cuadran.

**Falta, para encenderlo:**
- calibrar `extra` y `noClaim` por generación y sexo (R), con las altas del cuadro 17 de la ficha del Ageing Report entre la población de su edad, de modo que 2030 y los años 2040 cuadren a la vez;
- recalibrar el corto plazo de la AIReF;
- metodología 1.78, con las referencias, el contraste y los textos rehechos.

## 1.85.0 · Metodología 1.78.0: cobertura de jubilación por generación, calibrada y encendida (26/11/2026)

Continúa la entrada anterior («Cobertura de jubilación por generación: diseño y código, apagado»). La tabla, `data/career-coverage-2026.js`, ya está calibrada y encendida.

**Calibración (R).**
- **Forma de la curva:** un cambio neto de cobertura por año de nacimiento, lineal entre nodos y plano fuera de ellos.
- **Nodos:** las generaciones que se jubilan en los años publicados del cuadro 17 de la ficha del Ageing Report: 1964 → 2030, 1974 → 2040, 1984 → 2050 y 1994 → 2060.
- **Ajuste:** con los supuestos del Ageing Report (`ref:ageing-report-2024`), sus altas igualan las de esos años: 427.000, 550.000, 527.000 y 458.000.
- **Resultado:**
  - nacidos hasta 1964, +6,1 % de su población como no ocupados con carrera, que baja a cero hacia 1969;
  - nacidos desde 1974, entre el 5,2 % y el 6,2 % de los ocupados de 2026 sin pensión contributiva.
- **Lo que se descartó:**
  - una calibración año a año contra el cuadro interpolado, porque la interpolación lineal borra el pico de los años 2040 que el Ageing Report sí tiene: salían proporciones con ruido de hasta el 17 %;
  - el nodo de 2070, porque pedía añadir no ocupados de 22 años, que ya entran después como nuevas entradas. 2070 queda por debajo: 460.000 frente a 502.000.
- **Ritmo de altas** con los supuestos del Ageing Report: 380.000 en 2028, 495.000 en 2035, 604.000 en 2044 (el pico), 527.000 en 2050 y 499.000 en 2052.

**Corto plazo de la AIReF recalibrado.** Impulsos de entrada de 3,4 %, 35,3 %, 37,3 % y 43,4 % en 2027–2030 (1.77: 3,3 %, 33,3 %, 35,2 % y 40,9 %). El empleo y el PIB vuelven a crecer como los suyos.

**El Ageing Report, ahora.** Gasto frente a su senda actualizada:

| | 2030 | 2035 | 2040 | 2045 | 2050 | 2060 |
|---|---|---|---|---|---|---|
| 1.77 | +0,13 | −0,03 | +0,09 | +0,58 | +0,97 | +1,19 |
| 1.78 | +0,05 | −0,03 | +0,07 | +0,34 | +0,64 | +0,77 |

Lo que queda en 2050 está a medias entre la jubilación (+0,31) y las otras pensiones (+0,33). Las otras pensiones ya arrancan en 2026 con 0,23 puntos más, por diferencias de definición.

**Resultados con los ajustes de partida, de la 1.84 a la 1.85:**

| Sistema | Se rompe | Deuda 2050 | Deuda 2070 | Gasto en pensiones 2050 |
|---|---|---|---|---|
| Reparto | 2049 → 2050 (al filo) | 117,1 → 115,9 | 209,1 → 199,1 | 16,32 → 16,07 |
| Nocionales | 2057 → 2060 (al filo) | 104,9 → 104,0 | 141,8 → 135,2 | 14,55 → 14,36 |
| Mixto progresivo | 2043 → 2043 (al filo) | 137,1 → 136,0 | 251,0 → 243,6 | 14,66 → 14,47 |
| Mixto con ahorro propio | 2043 → 2043 (al filo) | 136,6 → 135,5 | 246,1 → 237,8 | 15,13 → 14,92 |
| Mixto de golpe | 2037 → 2037 | 158,6 → 157,5 | 267,0 → 258,9 | 14,62 → 14,43 |
| Capitalización de golpe | 2027 → 2027 | 266,0 → 265,0 | 544,8 → 536,8 | 12,94 → 12,80 |

**Reparto.**
- **Al filo:** las necesidades brutas de 2049 quedan a 0,22 puntos del umbral, y con +10 puntos básicos de tipo real la ruptura pasa a 2049.
- **Narrativa:** rescate en 2051 y quita en 2054; con «sin rescate», impago en 2052.
- **La edad:** con 66 se rompe en 2054, y con 67, en 2060.

**Perfiles.**
- **Ageing Report:** 14,76 % de media y 17,0 % en 2050 (margen de 0,75).
- **AIReF:** 16,6 % en 2050 y deuda del 128 %.

**Textos actualizados:**
- **Impuestos sin modelo propio:** fijos, deuda de 2070 del 253 % y ruptura en 2046.
- **RETA:** sin la reforma, deuda de 2050 del 123,0 % y ruptura en 2047.
- **`docs/modelo/01` y `04`.**

**Comprobación.** `tests/career-coverage.test.mjs`:
- encendida, cumple su definición;
- con la tabla calibrada, las altas del Ageing Report de 2030 a 2060 quedan a menos del 1 %.

Se regeneran la referencia (`engine-reference-1.78.0.json`), las huellas y el contraste.

## 1.86.0 · Metodología 1.79.0: arreglos de la auditoría de la 1.85 (26/11/2026)

Arregla los puntos 1 a 23 y 25 a 27 de `docs/AUDITORIA-1.85-2026-11-26.md` (decisión del autor: «Sí, todos»). Los hicieron tres agentes en ficheros separados, cada uno revisado por otro, y yo los ajustes que tocaban ficheros comunes. El punto 24 es del autor: abrir el repositorio de GitHub al publicar.

**Motor.**
1. **Pensión media, tasa de sustitución, pensión preservada y pensión pagable.** Dejan fuera la renta del fondo de quien no llega a pensión contributiva, que tampoco cuenta como jubilado. Esa renta se sigue pagando: está en `fundedBenefits` y en el fondo, y aparte en `fundedBenefitsNoClaim` y `preservedFundedBenefitsNoClaim`, que solo aparecen cuando no son cero.
   - **Reparto y Nocionales:** idénticos.
   - **Tasa de sustitución en 2070:** Capitalización de golpe, del 45,3 % al 44,2 %; Mixto de golpe, del 45,8 % al 45,4 %; Mixto progresivo, del 44,3 % al 43,9 %; Mixto con ahorro propio, del 45,7 % al 45,4 %.
2. **Remuneración por encima de la renta del PIB.** Se rechaza, igual que por debajo de la nómina pública, con un mensaje claro. Antes se tapaba con un suelo y salía una deuda del 0 % con ingresos del 124–181 % del PIB.
   - **Cuándo pasa:** desde unos +1,7 puntos al año de salario sobre la productividad.
   - **Consecuencia:** la casilla «Salarios, por separado de la productividad» llega ahora como mucho a +1,5, igual que el laboratorio y el Excel.
   - **Comprobado:** las recetas de «Ricos y empresas» siguen funcionando.
3. **Ingresos fiscales** (`taxRevenueGDP`): el mínimo es el 5 %, como en la casilla, también en el Excel. Con 0, el veredicto fallaba.
4. **Mensaje de error:** el de la remuneración por debajo de la nómina pública nombra ahora sus dos causas: la productividad muy por encima de los salarios, o la automatización sin recolocación.
22. **Edad ligada a la esperanza de vida.** Con 1/3 o 2/3, cada cálculo vuelve a tardar unos 7 s, frente a 27 s, con resultados idénticos.

**Textos y fuentes.**
- **Supuestos con cifras al día:**
  - congelar la senda adelanta la ruptura de 2050 a 2043;
  - sin el corto plazo de la AIReF, la deuda de 2050 pasa del 115,9 % al 119,7 % (una prueba lo compara con el contraste);
  - los impuestos sin modelo propio bajan al 1,7 % del PIB;
  - las partidas del presupuesto citan COFOG 2024.
- **Ayudas** de «Rentabilidad real» y de «Edad de jubilación» corregidas.
- **`docs/modelo` 01, 02, 03, 04 y 05 al día**, con la cita de la ficha corregida (págs. 11 y 60 de la ficha; 10 y 59 del PDF).
- **«Fuentes de datos»** lee todos los módulos de datos, también los de la 1.77 y la 1.78: INE (EPA 65109), Imserso, Seguridad Social y la ficha del Ageing Report. Los punteros a ficheros que solo están en pensiones_lab_2 lo dicen así.
- **Contraste:** guarda los resultados sin redondear, así que Metodología y la consola dan el mismo porcentaje.

**Consola.**
- **Importar desde Excel:** las filas de impuestos nuevas mantienen el IVA reducido al 10 % y el superreducido al 4 %, y el umbral del IRPF en 30.000 €.
- **«Ricos y empresas»:** muestra las medidas del escenario abierto. Si el escenario sube impuestos por otro lado, lo dice y explica qué se sustituiría.
- **Recorte de otros gastos:** cada recorte nombra su base. La casilla mide sobre el gasto recortable, sin sueldos públicos ni programas cofinanciados, y Partidas sobre el resto del gasto.
- **Mixto progresivo:** elegirlo ya no marca su forma estándar como cambios.
- **Enlace:** la ayuda y el botón dicen que lleva los ajustes, sin los límites ni el año.
- **Pruebas:** `tests/setting-systems.test.mjs` compara campos reales.
- **Simulaciones que fallan:** el error llega directo, sin repetir el cálculo en el hilo principal.

**Robustez y publicación.**
- **Sensibilidad:** las variantes no salen del rango del validador. Si alguna falla, la página enseña las demás y el error en castellano.
- **Nombre:** «Pensiones Lab» en todas las páginas.
- **Empaquetador para Sites:** admite los iconos.
- **Sellos:** dicen «España».

**Pendiente.**
- **El punto 24:** abrir `github.com/PepLogar/pensioneslabs3` al publicar, o cambiar el texto «Código fuente».
- **Citas `ruta:línea`:** algunas de `docs/modelo/01` a `src/current-cohorts-v10.js` apuntan a líneas desplazadas. Existen, pero no siempre son la línea exacta.

**Comprobación.**
- Pruebas nuevas en `tests/audit-185-engine.test.mjs`, `tests/audit-185-console.test.mjs` y `tests/audit-185-texts.test.mjs`.
- Se regeneran la referencia del motor (`engine-reference-1.79.0.json`), las huellas y el contraste.

## 1.87.0 · La consola pliega los ajustes que no cambian nada (26/11/2026)

**Decisión del autor:** «Sí, pliégalos». Sustituye al gris de la 1.81 y la 1.82: la consola ponía en gris los ajustes que no actúan con el escenario. Con «Reparto (hoy)», casi todo el capítulo «El sistema» salía en gris y había que leer veinte filas para dar con las tres que hacen algo.

**Qué hace ahora.** En cada capítulo se ven primero los ajustes que actúan. Debajo, en dos líneas plegadas:
- **«Ajustes de otros sistemas (N)»:** los que `settingActsOn` da por inactivos con el sistema elegido (`src/shared/setting-systems.js`).
- **«Sin efecto con tu escenario (N)»:** los que esperan una decisión que el escenario no ha tomado (`settingWaits`, `src/shared/setting-needs.js`).

**Reglas.**
- **Nada se pierde.** Los tres grupos suman el capítulo, en el orden del catálogo (`splitRows`, `src/shared/console-rows.js`). Los valores plegados se conservan.
- **Los cambios no se esconden.** Si un pliegue oculta ajustes cambiados, lo dice («· 1 cambiado») y lleva la marca de cambio. La cuenta de la pestaña sigue incluyéndolos.
- **El buscador** encuentra también los ajustes plegados y abre su pliegue.
- **Un ajuste con error** abre su pliegue, que sigue abierto al corregirlo.
- **Cada pliegue** recuerda si está abierto, por capítulo, mientras dura la visita. Al abrirlo o cerrarlo, el foco vuelve a su botón.
- **El freno de 2023** decide si los ajustes de la respuesta a los impuestos esperan, y eso se sabe con el resultado. Mientras se calcula el nuevo se usa el anterior. Sin ningún resultado, esas filas saldrían del pliegue y volverían a entrar al llegar el nuevo: la tabla saltaría dos veces en cada cambio.
- **La nota de «otros sistemas»** avisa de que, en Reparto y Nocionales, la comisión y dónde se invierte el fondo vuelven también con una cotización adicional.
- **Metodología** sigue enseñando todas las filas: es una referencia.

**Sin cambios en el motor:** la metodología sigue en la 1.79.0 y el contraste solo cambia la versión.

**Revisión:** tres revisores (lógica, reglas y uso) y dos escépticos por hallazgo. Sobrevivieron tres problemas, arreglados: el salto de filas mientras se calcula, el pliegue que un error abría sin poder cerrarse, y la nota que no mencionaba la cotización adicional. Se rebatieron tres.

**Pruebas:** `tests/console-folds.test.mjs`.

## 1.87.1 · Mientras calcula, la consola dice de qué sistema son las cifras (26/11/2026)

**Problema (prueba del autor, gravedad media).** Al pasar de «Reparto (hoy)» a «Mixto con ahorro propio», el selector y el aviso ya nombraban el mixto. Pero durante el cálculo, de 1,5 a 3,5 s, el veredicto, los gráficos, la leyenda y la tabla seguían mostrando Reparto, solo atenuados al 50 %. En 2050 se veían 2.201 €/mes y ningún fondo. Al terminar salían 2.049 €/mes y un fondo del 26,4 % del PIB. Era fácil atribuir las cifras al sistema equivocado.

**Qué hace ahora.** Mientras calcula:
- **El veredicto** se sustituye, sin atenuar, por «Calculando «Mixto con ahorro propio»…» y «Hasta que termine, los gráficos y la tabla son aún de «Reparto»». Si el sistema es el mismo, dice «del escenario anterior».
- **La leyenda** dice que la línea continua es la del escenario anterior. Ya no muestra la raya roja de ruptura del anterior.
- **Los gráficos y las tablas** se atenúan más, al 35 %.
- **Para los lectores de pantalla,** el resultado lleva `aria-busy` y solo se anuncia el veredicto final.

El texto sale de `calculatingText` (`src/shared/console-rows.js`) y lo prueba `tests/console-folds.test.mjs`.

**Revisión:** dos revisores, uno del flujo y otro de lo que se lee, y dos escépticos por hallazgo. Sobrevivieron dos problemas, ya arreglados: la leyenda que seguía diciendo «este escenario» y el doble anuncio a los lectores de pantalla. Se rebatieron cuatro.

## 1.87.2 · Repositorio público aparte (26/11/2026)

**Decisión del autor:** abrir el código en un repositorio nuevo y limpio, `github.com/PepLogar/pensioneslab`, y dejar `PepLogar/pensioneslabs3` privado, con todo su historial. Es el punto 24 de la auditoría de la 1.85.

**Por qué un repositorio nuevo.** El historial del privado guarda copias de documentos ajenos en `data/sources`: PDF, hojas de cálculo y páginas guardadas de la AIReF, la AEAT, el Tesoro, el Banco de España y otros. Además, sus commits llevan el correo personal del autor. Reescribir ese historial habría cambiado todos los identificadores de commit sin vuelta atrás.

**Qué lleva el público.** El código y los documentos de este repositorio, en un solo commit, con autor «Pep Logar AI Solutions <info@aisolutions.peplogar.com>». No lleva:
- `data/sources/*`, salvo su `README.md`, que da el origen y la huella SHA-256 de cada copia;
- `.openai/`, la identidad privada del Site de prueba.

Una auditoría previa, con tres revisores y dos escépticos por hallazgo, encontró restos que se quitaron también aquí, en el commit d544823:
- los identificadores y la dirección del Site de prueba en los documentos;
- los textos que decían que las copias estaban en el proyecto;
- las menciones visibles a `pensiones_lab_2`;
- dos pruebas que leían las copias.

**Enlace.** «Código fuente», en Metodología y en `LICENSE.md`, apunta ya al repositorio público. Una prueba comprueba que la página no nombra el privado.

**Cómo se actualiza el público.** Se exporta el último commit del privado sin esas carpetas y se sube como un commit nuevo en el público.

## 1.88.0 · La consola enseña solo los ajustes que actúan, medido con el motor (27/11/2026)

**Origen.** El autor vio que la pestaña «Límites y mezcla» decía «Mezcla del Mixto «de golpe». Solo actúa en ese sistema», y dedujo que solo el Mixto de golpe, que no se puede elegir, deja repartir la cotización. Era falso, y pidió corregirlo y buscar más errores del mismo tipo.

**Cómo se buscó.**
1. **Medición de la regla de plegado.** Se movió cada uno de los 100 ajustes de la consola en los cinco sistemas que se pueden elegir. En Reparto y Cuentas nocionales se añadieron variantes con cotización adicional, con subida de impuestos y con IA. Fueron 909 cálculos.
2. **Condiciones exactas.** Cinco agentes buscaron en el código cuándo actúa cada ajuste sospechoso, y lo comprobaron con cálculos dirigidos.
3. **Textos.** Se reunieron 325 frases que dicen dónde o cuándo actúa un ajuste. Tres agentes marcaron 78 como falsas o engañosas, otros tres las corrigieron y otros tres revisaron la corrección.

**Resultado de la medición.**
- **Ningún ajuste que actúa estaba plegado.**
- **Muchos ajustes a la vista no hacían nada.** Ejemplos:
  - la mezcla en el Mixto progresivo;
  - la edad de corte en el Mixto con ahorro propio, que va por rampa anual;
  - los años del cambio en el Mixto progresivo, cuyo ritmo lo marca la muerte de los pensionistas;
  - la parte nocional en el Mixto con ahorro propio;
  - la tasa de sustitución en Cuentas nocionales;
  - la rentabilidad sin fondo;
  - los ajustes que dependen de un interruptor apagado: la entrada por generaciones, los años ya cotizados, los puntos y la edad por tramos;
  - en el experimento de 1985, la senda de edad, la edad ligada, EUROPOP2023, el corto plazo de la AIReF, la prima por crisis y la pérdida de capital público por recortes.

**Qué cambia.**
- **Reglas** (`SETTING_SYSTEMS`, `SETTING_NEEDS`, `setting-systems.js`, `setting-needs.js`):
  - el experimento de 1985 se mide como un sistema más;
  - hay esperas nuevas por forma del cambio, tipo de parte pública e interruptor propio;
  - la automatización espera a lo que de verdad la mueve.
- **Medición tras el cambio:** los mismos 909 casos. Sigue sin haber ningún ajuste que actúa plegado. Los que se ven y no mueven nada dependen del resultado (crisis, freno, prima de riesgo), son de presentación, o llevan su condición en la ayuda: la IA con recolocación completa y la comisión por encima del tope del fondo común.
- **«Límites y mezcla».** La nota dice, según el sistema, qué casillas cuentan y dónde se elige lo demás. Las casillas que no cuentan salen en gris.
  - **Mixto con ahorro propio:** la mezcla reparte la parte pública entre reparto y nocionales. Cuánto va a la cuenta propia se elige en «parte de la cuota que acaba en el fondo».
  - **Mixto progresivo:** se usan «parte de la cuota que acaba en el fondo» y «parte pública nocional o de reparto».
- **Pliegue «Sin efecto con tu escenario».** Cada fila dice debajo a qué decisión responde.
- **Textos corregidos** en la consola, el catálogo, la ayuda, Supuestos, los sistemas, Metodología y `docs/modelo/03`. Por ejemplo:
  - el freno de 2023 está encendido en Reparto, pero con los supuestos de partida no salta;
  - el tope de la comisión depende de dónde se invierte el fondo;
  - el experimento de 1985 empieza en 1985 y no sigue la senda de edad.

**Pruebas:** `tests/settings-act-measured.test.mjs` comprueba, en 15 casos, que el motor y la consola coinciden. Hay uno por cada tipo de arreglo.

**Sin cambios en el motor:** la metodología sigue en la 1.79.0.

## 1.89.0 · Informe del escenario, para imprimir o guardar en PDF (27/11/2026)

**Origen.** El autor echaba de menos los informes del primer laboratorio, como `informe-cuatro-sistemas-2027-revisado.pdf`: 11 páginas que comparaban los sistemas. Al pasar a esta consola no se trajeron, porque `AGENTS.md` pide no traer herramientas del sitio anterior. Esta es una herramienta nueva, por decisión del autor.

**Solo el escenario abierto.** El autor: «que permita exportar solo el escenario que estás trabajando». Si los ajustes están afinados para un sistema, los demás sistemas con esos mismos ajustes no están optimizados: solo meterían ruido y resultarían tramposos. Por eso el informe no calcula ni muestra otros sistemas, y una prueba lo comprueba.

**Cómo es.** Un enlace «Informe» en la barra de la consola abre `informe.html` en otra pestaña. La página sigue al escenario: si cambia en la consola, se dibuja de nuevo. El botón «Imprimir o guardar en PDF» abre el diálogo del navegador. No hay biblioteca de PDF: las cifras, los gráficos (`src/views/chart-svg.js`, los de «Gráficos») y los textos son los de la consola.

**Contenido** (`src/domain/scenario-report.js`, sin DOM):
1. **Cabecera:** el nombre con que está guardado, o el del sistema; el año consultado; versión, metodología, datos y fecha.
2. **Veredicto y cinco cifras clave.**
3. **Cifras por años:** cada diez años, más el año consultado y el de ruptura. Son las columnas de la tabla de la consola.
4. **Gráficos de 2026 a 2070:** deuda, pensión frente al salario, pensión media y pagable, lo que falta, gasto en pensiones y, si hay fondo, el fondo.
5. **Qué cambia frente a las reglas de hoy:** los ajustes movidos, con su valor de partida (el del sistema elegido en su forma estándar), las medidas con fecha, tus límites y el enlace para reabrirlo.
6. **El sistema y los supuestos comunes.**
7. **Cómo citarlo y el aviso.**

**Impresión.** A4, sin la barra, con los gráficos a una columna para que se lean. El escenario de partida ocupa tres páginas, comprobado con Chrome sin ventana.

**Pruebas:** `tests/scenario-report.test.mjs`.

**Sin cambios en el motor.**

## 1.90.0 · El informe, rehecho tras su auditoría (27/11/2026)

La auditoría de la 1.89 (`docs/AUDITORIA-INFORME-1.89-2026-11-27.md`) la hicieron tres revisores: cifras, impresión y contenido. Encontró 9 errores y propuso contenidos y mejoras. El autor pidió aplicarlo todo: «Sí, todo eso». Un cuarto revisor comprobó el resultado y encontró 8 problemas más, también arreglados.

**Errores arreglados.**
- **Cambios que faltaban:** la mezcla de «Límites y mezcla» ya sale entre los cambios.
- **«Nada cambiado» solo cuando es cierto:** el informe lo dice únicamente si no hay ajustes, mezcla, medidas con fecha ni límites propios.
- **La pensión pagable:** ya no dice «si el sistema se rompe», porque solo baja desde el rescate. El rescate y la quita salen con sus años, en el texto y en las tablas.
- **El enlace:** es «enlace del escenario», y su dirección no se imprime. Antes, un enlace de hasta 1.650 caracteres encogía todo el informe.
- **Valores como en la consola:**
  - los límites conservan sus decimales;
  - los recortes de gasto salen en palabras («Un plan propio»);
  - un valor sin opción sale como «Otro valor (1,5)»;
  - el calendario guarda dos decimales.
- **Ajustes sin efecto:** un ajuste cambiado que no hace nada en este escenario lo dice.
- **Supuestos de este escenario:**
  - salen con sus propios valores (cotización, inflación, rentabilidad, comisión, freno de 2023, edad, población) y no con los de partida;
  - no comparan con otros sistemas;
  - las reglas del veredicto usan los años de riesgo, el suelo de pensión, la congelación y el recorte de este escenario.
- **Corrección del revisor: la cotización que va al fondo no es parte de lo que falta.** Lo que falta es neto de impuestos, y la cotización al fondo es bruta. Por eso sale como columna aparte, fuera de la suma.
- **Corrección del revisor: dos hitos decían otra cosa.** El primer año con deuda nueva es cualquier déficit, no un préstamo «para pagar las pensiones». La bola de nieve es el interés medio por encima del crecimiento, no «los intereses».
- **Ruptura por la pensión:** cuando se rompe porque la pensión baja del suelo, el informe lo dice así, sin listar indicadores fiscales.

**Contenidos nuevos** (los datos ya estaban en el motor):
1. **Por qué se rompe, o qué vigilar:** los indicadores del índice de riesgo que pasan de su umbral, el que quedó más cerca, la regla aplicada y lo que el simulador supone después.
2. **Cuándo hace falta ayuda:** los hitos con fecha, ordenados:
   - la primera falta;
   - la primera deuda nueva;
   - el interés por encima del crecimiento;
   - la prima de riesgo;
   - el riesgo;
   - la ruptura;
   - el rescate, la quita o el impago;
   - el freno de 2023;
   - el suelo de la pensión;
   - la salida de los límites y cuál.
3. **Cómo se pagan las pensiones públicas:** el coste, las cotizaciones y mutuas, los impuestos asignados, lo que falta y la cotización que va al fondo. Y qué pensiones se pagan:
   - las ganadas hasta 2026;
   - el reparto ganado desde 2027;
   - las nocionales;
   - las otras pensiones públicas;
   - las rentas del fondo, que son privadas.
4. **Cuentas del Estado:** ingresos, gasto, saldo primario, intereses, saldo, necesidades de financiación, deuda y la parte que añade la prima de riesgo.
5. **Supuestos del veredicto, con su tipo:** observación, reconstrucción o supuesto.
6. **Cómo leerlo, fuentes principales, y reproducir y citar.**

**Orden y forma.**
- **Orden:**
  1. Veredicto.
  2. Lo que has cambiado.
  3. Por qué.
  4. Cuándo.
  5. Quién paga.
  6. Cifras.
  7. Evolución.
  8. Supuestos.
  9. Lectura.
  10. Fuentes.
  11. Cita.
- **Gráficos:**
  - llevan marcado el año de ruptura;
  - el segundo de pensión se cambia por «lo que falta y cotización que va al fondo»;
  - leyenda solo cuando hay dos líneas.
  - Las opciones nuevas de `src/views/chart-svg.js` no cambian la página Gráficos: sin ellas, el SVG sale idéntico.
- **Impresión:**
  - pie con versión, aviso y número de página en cada hoja;
  - † en los años rotos, para que se vea sin color;
  - calendarios en tabla;
  - tipos de letra en puntos;
  - si se imprime mientras calcula, sale un aviso en vez de cifras viejas.
- **Accesibilidad:** cada gráfico lleva `role="img"` con una descripción corta, hay un `tbody` por capítulo, se avisa con «Informe listo.» y los errores con `role="alert"`.

**Comprobado:** se imprimieron a PDF Reparto, el Mixto progresivo y un Mixto con ahorro propio con mezcla, medidas y límites, que ocupa 6 páginas A4. Las sumas cuadran: cotizaciones + impuestos + falta = coste, y ingresos − gasto = saldo. Pruebas: `tests/scenario-report.test.mjs`.

**Sin cambios en el motor.**

## 1.91.0 · El informe dibuja la ruptura donde ocurre (27/11/2026)

**Motivo:** el autor, al ver los gráficos del informe de Reparto: «Lo que es curioso es que se rompa todo en 2050». La raya roja salía en los cuatro gráficos, pero ninguna de esas curvas cambia en 2050. La ruptura la decide el índice de riesgo S0, que va a saltos: cuenta cuántos indicadores pasan de su umbral. En Reparto, el saldo primario y la deuda pasan de su umbral desde antes de 2040, y el índice sigue bajo (0,26). Las necesidades brutas de financiación, sin letras, se quedan entre 15,5 y 15,7 % del PIB de 2047 a 2049, y en 2050 llegan a 16,5, por encima del umbral de 15,95. Ese año el índice salta a 0,53 (riesgo alto) y sigue alto en 2051. No es casualidad del año consultado: cada sistema se rompe en un año distinto (nocionales 2060, Mixto progresivo 2043, capitalización de golpe 2027).

**Qué cambia:**
- **Un gráfico nuevo** con el indicador que decide la ruptura, con su umbral de la Comisión como línea discontinua. Va justo después de la deuda. Decide un indicador que pasa de su umbral el año de la ruptura y estaba en el lado seguro el año anterior, o sin valor (2026 no tiene deuda que vence). En los cuatro sistemas probados es siempre el de las necesidades de financiación. Las cifras son las del veredicto (`verdict.journey`), no una serie aparte.
- **La raya roja solo en la deuda y en ese gráfico.** Si se rompe por la pensión, la raya va solo en «Pensión media frente al salario medio», con su mínimo del 40 % como línea discontinua.
- **Una frase sobre los gráficos** dice qué marca la raya y por qué solo está ahí.

**Pendiente de decidir:** la consola dibuja la raya en todos sus gráficos. No se ha tocado (hecho en la 1.92.0).

**Sin cambios en el motor.** Prueba: `tests/scenario-report.test.mjs` (el indicador cruza su umbral el año de la ruptura; la raya no sale en los gráficos de pensiones; nada marcado si aguanta).

## 1.92.0 · La consola también dibuja la ruptura donde ocurre (27/11/2026)

**Motivo:** el autor pidió llevar a la consola lo de la 1.91.0.

**Qué cambia en la consola:**
- **Un quinto gráfico** cuando se rompe por la deuda: el indicador que decide el año, con su umbral como línea roja de puntos. Va después de la deuda y es corto, «Necesidades de financiación, % PIB»; el nombre completo y el umbral salen al pasar el ratón. La línea discontinua es el mismo indicador con las reglas de hoy, como en los demás gráficos.
- **La raya roja solo en la deuda y en ese gráfico.** Si se rompe por la pensión, la raya y el mínimo del 40 % van en «Pensión media, % salario medio».
- **La leyenda dice qué la causa:** «Raya roja: se rompe en 2050, cuando «Necesidades brutas de financiación» cruza su umbral (línea roja de puntos).»
- Los gráficos se reparten en tantas columnas como haya (`--cx-n`).

**Código:** `decidingIndicators` y `riskVariable` pasan a `src/views/risk-strip.js`, junto a los umbrales, y los usan el informe y la consola.

**Comprobado** en el navegador con Reparto a 1600 px: cinco gráficos del mismo ancho, umbral 15,95 y raya en 2050. **Sin cambios en el motor.**

## 1.93.0 · En «Gráficos», el título dice lo que muestra (27/11/2026)

**Motivo:** el autor enseñó un gráfico titulado «Deuda pública (copia)» que mostraba el PIB nominal. Al duplicar un gráfico y cambiarle la variable, el título se quedaba como estaba, en pantalla y en el SVG exportado.

**Qué cambia:**
- **El título sigue a las variables** mientras el lector no escriba uno: «PIB nominal», o «Deuda pública y PIB nominal» si hay dos.
- **Un título escrito por el lector se respeta** aunque cambie las variables. Si lo borra, vuelve a seguir a las variables.
- **Los gráficos guardados antes de la 1.93** no saben quién puso el título. Se toma como automático si está vacío o es el de un gráfico de inicio o el nombre de una variable, con o sin «(copia)». Si no corresponde a sus variables, se corrige al abrir la página.

**Código:** `src/domain/chart-title.js`. Prueba: `tests/chart-title.test.mjs`. Comprobado en el navegador con el caso del autor: al duplicar, quitar la variable y añadir el PIB nominal, el título pasa a «PIB nominal», y un gráfico guardado con el título viejo se corrige al abrir.

**Lo que no es un fallo:** en ese mismo gráfico, Reparto y «Si el mixto progresivo hubiera empezado en 1985» tienen casi el mismo PIB. El modelo no tiene función de producción con capital: el PIB es empleo por productividad, y ninguno de los dos depende del sistema de pensiones (`docs/modelo/01-estructura-poblacion-economia.md`). El contrafactual de 1985 se desvía un poco (en 2070, 8.023 frente a 8.066 miles de millones nominales) porque sigue otra senda de precios. Todos los demás sistemas tienen el mismo PIB.

**Sin cambios en el motor.**

## 1.94.0 · En «Gráficos», ni un título propio puede quedarse desfasado (27/11/2026)

**Motivo:** el autor, sobre la 1.93: «Gráficos» es una herramienta de uso ocasional. Alguien puede escribir un título, cambiar después las variables sin fijarse, hacer una captura y publicarla.

**Qué cambia:**
- **Al cambiar las variables, el título siempre pasa a ser el de las variables**, también si lo escribió el lector. El aviso de arriba dice qué título se ha quitado: «Has cambiado las variables. El título «…» pasa a ser «…»; si quieres otro, escríbelo.» Se puede volver a escribir.
- **El gráfico nombra sus variables cuando el título no las dice**, en la línea de debajo, antes de la unidad: «Deuda pública · % del PIB del mismo año». Sale en pantalla y en el SVG exportado, así que una captura siempre dice lo que muestra. Si el título ya es el de las variables, la línea no las repite.

**Código:** `changeVariables` y `variablesLine` en `src/domain/chart-title.js`. Prueba: `tests/chart-title.test.mjs`. Comprobado en el navegador: el título «La deuda se dispara» con la deuda lleva la línea «Deuda pública · % del PIB del mismo año»; al cambiar al PIB nominal, el título pasa a «PIB nominal» y sale el aviso.

**Sin cambios en el motor.**

## 1.95.0 · Donde se rompe: qué se rompe, por qué y cómo afecta (27/11/2026)

**Motivo:** el autor: «estaría bien que donde se rompe se diga qué es lo que se rompe y por qué está roto y cómo afecta». Hasta ahora la consola solo decía «Se rompe en 2050 (al filo)», y el porqué salía únicamente al pasar el ratón.

**Qué cambia:** un bloque con tres respuestas, el mismo en la consola (bajo el veredicto, se puede plegar) y en la cabecera del informe. Ejemplo de Reparto:
- **Qué se rompe:** «Las cuentas del Estado. Desde 2050 el riesgo de una crisis de deuda es alto y no vuelve a bajar. Es una señal de riesgo, no una previsión de crisis.»
- **Por qué:** el indicador que cruza su umbral ese año, en palabras y con su cifra («lo que el Estado tiene que pedir prestado en un año (su déficit más la deuda que le vence) llega al 16,5 % del PIB, por encima del 15,95 %…»). Después, los que ya estaban en zona de riesgo, lo que falta ese año a las pensiones y si está al filo.
- **Cómo afecta:** el rescate y la quita que supone el simulador, dichos como supuestos. Qué le pasa entonces a la pensión pagable y su cifra el año en que se aplica entera («En 2054, 1878 €/mes en vez de 2259 €/mes de 2026: un 17 % menos que la prometida»). Después, la deuda en 2070 y, si llega, el año en que la pensión baja del mínimo de suficiencia.
- **Si se rompe por la pensión,** dice que el sistema sigue pagando pero la pensión media no llega al mínimo de suficiencia, con su porcentaje y su cifra en 2070. La OIT solo se cita si ese mínimo es el 40 %.

**Reglas:** mientras se calcula otro escenario, el bloque se oculta (como las cifras desde la 1.87.1). Las cifras son las del motor, del veredicto y de la pensión pagable de la tabla. En el informe, «Está al filo» se dice una sola vez.

**Código:** `src/domain/break-story.js`. Prueba: `tests/break-story.test.mjs`. **Sin cambios en el motor.**

## 1.96.0 · El rescate, solo si lo pide el lector; la tabla, con lo prometido, el déficit y lo que se sale en rojo (27/11/2026)

**Motivo:** el autor, sobre «Cómo afecta» de la 1.95: «Si no se aplica ¿para qué se comenta?». Y después: «el rescate es una opción del usuario, entra en la dinámica del juego, pero a priori con las reglas de hoy no viene a cuento, pues según el gobierno todo va viento en popa. Por lo tanto el rescate aparece cuando lo pide el usuario, no antes, el déficit no es algo que puedas elegir independientemente de los otros parámetros, es una consecuencia». También: «estaría bien que las cifras que se salen se marquen en rojo, así de un vistazo se pueden ver las partes calientes».

**Qué cambia:**
- **Sin rescate de serie.** «Enseñar rescate, quita e impago» (`narrativeMilestones`) pasa a estar apagado. No cambia ninguna cifra del motor: solo deja de contarse un rescate, una quita y una pensión pagable que nadie ha pedido. El veredicto, «Se rompe en 2050», sigue igual: es la señal de riesgo de la Comisión. Quien quiera ver un rescate lo enciende (capítulo 4) o pone sus medidas en «Calendario», que sí cambian las cuentas.
- **Estado 37:** todos los escenarios guardados pasan al nuevo valor (`moveToNoAutomaticRescue`). Desde el 37, un 1 es una elección y se respeta.
- **«Cómo afecta» cuenta lo que está en las cuentas:** «Las cifras siguen pagando la pensión prometida. En 2050 el Estado tiene un déficit del 6,6 % del PIB, por encima del 3 % de las reglas europeas, y lo cubre con deuda. En 2070 la deuda es el 199 % del PIB y sus intereses, el 8,2 % del PIB. Nada en este escenario lo corrige: para probar un rescate, recortes o impuestos, ponlos en «Calendario».» Si el lector tiene medidas, dice que no bastan. Si recorta pensiones, dice que las cifras pagan con su recorte. Si pidió contar el rescate, lo añade diciendo que no está en las cuentas.
- **La tabla, con «Prometida» y «Déficit».** «Pensión» pasa a «Prometida»: la de las reglas del escenario, antes de los recortes del lector (`promisedPensionAnnual`). A su lado sale «Pagada» solo si el lector recorta pensiones en «Calendario» (el motor lo aplica), o «Pagable» si pidió contar el rescate. El déficit sale de todo lo demás: no es un ajuste.
- **En rojo, lo que se sale** (`src/domain/hot-cells.js`): la deuda, lo que falta y la pensión frente al salario, cuando pasan los límites del lector en «Límites y mezcla»; el déficit, cuando pasa del 3 % del PIB (valor de referencia del Tratado, Protocolo 12, mantenido en las reglas de 2024); y, en el informe, las necesidades de financiación por encima del 15,95 %. Cada cifra en rojo dice por qué al pasar el ratón. Se aplica en la tabla año a año, en las cifras del veredicto, en «Todos los sistemas» y en las tablas del informe.
- **El informe:** los supuestos del rescate y de la pensión pagable solo salen si se pidió contarlo.

**Lo que se descartó:** un límite de déficit elegible por el lector con un recorte automático de pensiones (propuesto el 27/11). El déficit es una consecuencia, y un recorte automático arreglaría solo cualquier sistema roto.

**Pruebas:** `tests/break-story.test.mjs` (cuentas primero, rescate solo si se pide, recorte del lector, rojo), `tests/scenario-report.test.mjs`, y la cadena de migraciones hasta el 37. `tests/engine-identity.test.mjs` fija `narrativeMilestones: 1`, el valor de cuando se tomaron sus huellas: las cifras del motor son idénticas, y solo cambia la configuración que el resultado lleva copiada. **Sin cambios en el motor ni en la metodología.**

## 1.96.1 · «% salario» pasa a «Pensión / salario %» (27/11/2026)

**Motivo:** el autor preguntó qué era «% salario». La columna no lo decía.

**Qué cambia:** en la tabla año a año, en «Todos los sistemas» y en el informe, la columna se llama «Pensión / salario %». Al pasar el ratón, la consola explica: «La pensión media de jubilación en porcentaje del salario medio del mismo año. No es la de cada persona frente a su último sueldo. En rojo si baja de tu pensión media mínima de «Límites y mezcla».» El informe lo dice en la nota de la tabla. Es la «benefit ratio» del Ageing Report. **Sin cambios en el motor.**

## 1.97.0 · Opción: productividad y salarios como en España desde 1995 (28/11/2026)

**Motivo:** el autor vio en la tabla que los sueldos suben más que las pensiones, «lo contrario que hasta ahora». Preguntó en qué se sustenta ese supuesto. Después: «sería bueno tener esa opción y explicarla, porque no tiene pinta de ser realista en España».

**De dónde sale la senda de partida (O, S).** El motor toma del Ageing Report 2024 el crecimiento del PIB potencial por ocupado y el salario real (anexo estadístico, hoja de España, y anclas de la ficha). Lo que produce cada ocupado crece un 0,65 % en 2026, un 1,85 % en 2042 y un 1,24 % en 2070. De media, un 1,37 % al año de 2026 a 2070. La senda no es una previsión para España, sino una regla común de la Comisión y los Estados miembros. A largo plazo, la productividad total de los factores crece un 0,8 % al año en todos los países. Con la parte del capital, eso da 0,8 / 0,65 ≈ 1,23 % por ocupado, la cifra de 2070. Los países con menos renta, como España, se acercan antes a los demás: de ahí la joroba de los años cuarenta.

**Lo observado (O).** Desde 1995, la productividad de España ha crecido un 0,4 % al año por ocupado y un 0,6 % por hora (R. Doménech, BBVA Research, a partir del INE; Funcas, 2/4/2025, diapositiva 5). La AIReF supone 1,1 puntos por hora de media en 2025–2050 y lo llama «exigente» (Opinión 2025, págs. 59–60; entrada del 24/11/2026).

**Qué cambia:**
- **Opción nueva, en «El mundo», en el nivel básico:** «Productividad y salarios como en España desde 1995» (`productivityHistoric`). Apagada por defecto.
- **Encendida,** desde 2028 ni la productividad por ocupado ni el salario real del motor crecen más del 0,4 % al año. Un año en que el Ageing Report da menos conserva su cifra. 2027 no cambia: su salario es el de AMECO. Lo que se mueva en «Productividad y salarios» se suma encima. El PIB de referencia del gasto sigue a la misma productividad.
- **No actúa en el experimento desde 1985,** que tiene su propio modelo.
- **Se explica** junto al interruptor, en «Metodología» (supuesto nuevo «Productividad y salarios», con sus fuentes), en el informe («El mundo») y en la sensibilidad.

**Medición, con las reglas de hoy:**

| | Salario real 2026–2070 | Pensión / salario 2050 | Pensión / salario 2070 | Gasto en pensiones 2050 | Deuda 2050 | Deuda 2070 | Se rompe |
|---|---|---|---|---|---|---|---|
| Ageing Report (defecto) | +1,36 %/año | 62,8 % | 54,5 % | 16,1 % PIB | 116 % | 199 % | 2050 |
| Como España desde 1995 | +0,34 %/año | 71,6 % | 62,8 % | 17,9 % PIB | 159 % | 377 % | 2042 |
| Ageing Report −0,5 puntos | +0,90 %/año | 66,2 % | 58,2 % | 16,8 % PIB | 133 % | 262 % | 2046 |

**Lectura.** Si los salarios crecen como hasta ahora, la pensión aguanta mejor frente al salario, pero entra menos cotización y el gasto pesa más en el PIB. El sistema se rompe ocho años antes. La senda oficial sale relativamente bien en parte porque supone una productividad que España no ha tenido en treinta años.

**Reglas:** apagada, la opción no entra en la clave de la caché ni en la configuración que lleva el resultado. Los resultados y huellas guardados no cambian, y no hace falta cambiar de estado. **Código:** `src/shared/productivity-history.js`, `src/current-cohorts-v10.js`. **Prueba:** `tests/productivity-history.test.mjs`.

## 1.98.0 · Por defecto, productividad y salarios como en España desde 1995 (28/11/2026)

**Motivo:** el autor, sobre la opción de la 1.97: «lo predecible, si no hay un milagro, es que sea esto. Si no cambia nada, siguiendo el rumbo actual es lo previsible. Ponlo por defecto e indica por qué se desvía esto del Ageing [Report]: básicamente porque no hay indicios creíbles de cambios que permitan que se cumpla, aparte de buenos deseos».

**Por qué se aparta del Ageing Report (S, con base O).** La senda del Ageing Report 2024 no es una previsión para España. Es una regla común de la Comisión y los Estados miembros: la productividad total de los factores converge al 0,8 % al año, y los países con menos renta se acercan antes a los demás. Para España, eso supone que lo que produce cada ocupado pasa de crecer un 0,65 % al año en 2026 a un 1,85 % en 2042. No hay indicios creíbles de ese cambio:
- desde 1995, la productividad de España ha crecido un 0,4 % al año por ocupado y un 0,6 % por hora (O);
- desde 2022, la de cada ocupado solo ha subido un 0,6 % en total, con un PIB que creció un 7,4 % (O; R. Doménech, BBVA Research a partir del INE, Funcas, 2/4/2025, diapositiva 5);
- la AIReF, que supone algo menos que el Ageing Report, llama a su propio supuesto «exigente» (Opinión 2025, págs. 59–60).

Que el rumbo actual siga es un supuesto del simulador (S), como lo es el del Ageing Report. Se elige el que tiene datos detrás.

**Qué cambia:**
- **`productivityHistoric` pasa a 1 por defecto.** Ni la productividad por ocupado ni el salario real crecen más del 0,4 % al año. Apagado, la senda del Ageing Report, exactamente como hasta la 1.97.
- **Desde 2031 con el empleo de la AIReF hasta 2030** (el defecto), desde 2028 sin él. Hasta 2030 la tabla de la AIReF ya trae su productividad y su PIB real, como para las desviaciones de la consola. En la 1.97 el techo empezaba siempre en 2028, y en 2028–2030 el PIB real crecía menos que el de la AIReF; lo vio `tests/short-run-employment.test.mjs`.
- **Estado 38** (`moveToSpainProductivity`): todos los escenarios guardados pasan al nuevo valor. La clave llegó con la 1.97 con 0 por defecto y sin estado nuevo, así que un 0 guardado antes del 38 no se distingue del defecto. Desde el 38, un 0 es una elección y se respeta.
- **Los perfiles «Supuestos de la AIReF» y «Supuestos del Ageing Report»** conservan la senda del Ageing Report (`productivityHistoric: 0`), con la que se calibraron.
- **Metodología 1.98.0.** La clave entra siempre en la clave de la caché y en la configuración que lleva el resultado: si faltara, se leería como el nuevo defecto. Con la senda del Ageing Report, el motor reproduce bit a bit las huellas de la 1.79.0 y las cifras de su referencia (comprobado antes de regenerarlas). Referencias nuevas: `tests/fixtures/engine-identity-hashes.json` y `tests/fixtures/engine-reference-1.98.0.json`.
- **Textos:** la ayuda del interruptor y el supuesto «Productividad y salarios» de «Metodología» dicen ahora por qué se aparta del Ageing Report. Cuatro supuestos que citaban cifras «con las reglas de hoy» se han medido otra vez (impuestos sin modelo propio, empleo de la AIReF hasta 2030, edad efectiva, RETA).

**Con las reglas de hoy:**

| | Ageing Report (hasta la 1.97) | España desde 1995 (desde la 1.98) |
|---|---|---|
| Salario real 2026–2070 | +1,36 %/año | +0,36 %/año |
| Se rompe | 2050, al filo | 2042 |
| Deuda 2050 / 2070 | 115,9 % / 199,1 % | 156,2 % / 369,4 % |
| Gasto en pensiones 2050 | 16,1 % PIB | 17,9 % PIB |
| Pensión / salario 2050 / 2070 | 62,8 % / 54,5 % | 71,4 % / 62,8 % |

Opciones medidas con el nuevo defecto: con la edad congelada se rompe en 2040 (deuda de 2050 del 172,3 %); sin la reforma del RETA, en 2042, al filo (164,7 %); con el empleo del Ageing Report hasta 2030, en 2042 (162,0 %; el techo empieza entonces en 2028); con los impuestos sin modelo propio fijos, en 2042, al filo (deuda de 2070 del 411,6 %).

## 1.98.1 · Arreglos de una revisión externa de la consola publicada (28/11/2026)

**Motivo:** el autor pidió a otro asistente (Gemini) que revisara la app publicada y trajo sus comentarios. Se comprobó cada uno en la consola antes de tocar nada.

**Qué cambia:**
- **Las pestañas «Año a año / Todos los sistemas» vuelven a verse y a poder pulsarse.** Comprobado: medían 1 px de alto y la cabecera de la tabla las tapaba. Causa: la columna de resultados era una rejilla con una lista fija de cinco filas, y la 1.95 añadió «Qué se rompe»; la fila elástica cayó en las pestañas. Ahora es una columna flexible en la que cada bloque conserva su altura y solo se estira la tabla (`.cx-road`, `src/consola.css`). Así un bloque nuevo no puede volver a tapar nada. Con ello desaparece también el hueco blanco al abrir «Todos los sistemas».
- **«Guardados» empieza en «Elegir…».** Antes mostraba elegido el primer perfil («Supuestos de la AIReF»), y parecía que la deuda en pantalla era la de la AIReF. «Abrir» queda desactivado hasta elegir algo.
- **Los valores de partida se leen con dos decimales** (11,46 en vez de 11,459172; 33,89 en vez de 33,893098): una cifra más que el paso del ajuste, y al menos dos. Si se vuelve a escribir ese valor, se restituye exacto el de hoy, como antes.
- **«Hoy» parte en dos líneas** una etiqueta larga en vez de cortarla («Reparto (hoy)», «Referencia oficial (EUROPOP)»).
- **Un mensaje largo de la barra** (los supuestos de un perfil al abrirlo) va en su propia línea y se lee entero.
- **«Gráficos» dibuja antes tu escenario.** Antes esperaba a los diez cálculos (tu escenario, siete sistemas y dos perfiles) y se quedaba en «Calculando…» más de diez segundos. Ahora pinta tu escenario en cuanto está y añade los demás al terminar («Calculando los demás sistemas…»). El cálculo ya iba en paralelo en varios procesos.

**Lo que no se cambió:** el desplegable de la IA en «El mundo» no se sale de su columna a 1366 ni a 1024 px de ancho; se le añadió `max-width:100%` por si acaso. Guardar los resultados de «Gráficos» entre visitas, como ya hacen «Sensibilidad» y «Riesgo», queda pendiente.

**Prueba:** `tests/review-gemini-1981.test.mjs`. **Sin cambios en el motor.**

## 1.98.2 · Las tablas dicen lo que enseñan (28/11/2026)

**Motivo:** segunda parte de la revisión externa (Gemini), sobre las tablas. Se comprobó cada punto con el motor; las cifras que daba cuadran.

**Qué cambia:**
- **Con el año en 2070, la segunda cifra de deuda es la de 2050.** Antes salían «Deuda 2070 | Deuda 2070» con el mismo número, en «Todos los sistemas» y en las cifras del veredicto.
- **El experimento desde 1985 dice por qué su 2026 no es el real**, en la leyenda de la tabla: llega a 2026 por su propio camino, con supuestos sintéticos (deuda del 40 % en 1984, 3,4 ocupados por jubilado, crecimientos constantes). En 2026 tiene 5,8 millones de jubilados frente a 7,3 en la España real, una pensión media del 58 % del salario frente al 75 %, y su deuda paga desde 1985 un tipo fijo del 4 %. Por eso sus intereses de 2026 son el 4,1 % del PIB frente al 2,4 % del Reparto.
- **«Falta» lo explica al pasar el ratón:** en negativo a las pensiones les sobra, pero el Estado puede tener déficit igualmente por el resto de su gasto y por la cotización que va a un fondo. En el experimento de 1985, por ejemplo, a las pensiones les sobra un 2 % del PIB y la deuda sube del 85 % en 2050 al 111 % en 2070.
- **Tabla 3 del informe:** en el experimento de 1985, «Ganadas hasta 1984» y «Reparto, ganado desde 1985». En los demás, «Ganadas hasta 2026 e incapacidad», con una nota: son las pensiones de hoy, lo ya ganado por quienes trabajan hoy y la incapacidad que pasa a jubilación a los 65; por eso siguen pesando en 2070 (6,0 % del PIB con las reglas de hoy).
- **Hitos del informe:** si 2026, el año de partida, ya tiene déficit, lo dice («El Estado ya tiene déficit en el año de partida y lo cubre con deuda nueva»). Antes decía «por primera vez» en 2027, porque el recorrido empieza a mirar en 2027.
- **Riesgo:** dice «Tu escenario en la consola: … Aquí se calcula el sistema que elijas», porque por defecto calcula un sistema con fondo. Y aclara que «Primera pensión» es la de quien se jubila en 2070, no la pensión media de la consola.

**Pendiente de decisión del autor:** el tipo fijo del 4 % del experimento de 1985 hasta 2026 no recoge los años de tipos casi nulos y le carga unos 1,7 puntos de PIB más de intereses en 2026. Cambiarlo es cambiar el motor del experimento (con una senda histórica del coste de la deuda), y cambiaría sus resultados.

**Prueba:** `tests/review-gemini-1982.test.mjs`. **Sin cambios en el motor.**

## 1.99.0 · El experimento desde 1985 sigue la historia y enseña su control (28/11/2026)

**Motivo:** la revisión externa (Gemini) vio que el tipo fijo del 4 % del experimento ignoraba los años de tipos casi nulos. Al cambiarlo, el autor eligió, entre varias variantes medidas, la historia completa y simétrica con el control a la vista. Sus remates: completar 2024 y 2025 con la edición de enero de 2026 de Damodaran, y que el recorte general de otros gastos actúe desde 1985 en el experimento.

**Qué cambia en el experimento (metodología 1.99.0, modelo `retrospective-1985-ledger-v2-history`):**
- **Hasta 2025, la historia de España** (`data/historical-rates-spain.js`, O): inflación (Banco Mundial), rendimiento del bono a 10 años como coste de la deuda nueva (OCDE; que la deuda nueva cueste el bono a 10 años es S) y crecimiento real del PIB (Banco Mundial). El producto por ocupado y el salario real crecen lo que el PIB sobre el 1,2 % sintético del empleo. Antes: 2 %, 4 % y 1 % fijos.
- **El fondo rinde la historia de una cartera 70/30** (`data/global-portfolio-1985-2025.js`): 70 % S&P 500 con dividendos y 30 % bono a 10 años de EE. UU. (Damodaran, 5/1/2026), real con el IPC de EE. UU. de diciembre a diciembre (BLS). Un 7,4 % real de media en 1985–2025. Desde 2026, la rentabilidad del escenario. Cautelas, dichas en la consola: la bolsa de EE. UU. lo hizo mejor que la mundial desde 2010, y las rentabilidades van en dólares, sin el tipo de cambio.
- **Su control:** el resultado lleva `control1985`, el reparto sin reforma corrido en el mismo mundo desde 1984 con los mismos ajustes. La consola lo enseña en dos columnas, «Sin reforma: deuda» y «Sin reforma: €/mes», y en la leyenda.
- **El recorte general de otros gastos** («3 Los ingresos») actúa desde 1985 en el experimento, sobre el 57,35 % recortable de 2026, sin su efecto sobre el PIB. Los recortes fechados de «Calendario» siguen actuando desde su año.

**Resultados con los ajustes de partida:**

| Mismo mundo desde 1984 | Fondo 2026 % PIB | Pensión 2026 €/mes | Deuda 2026 | Deuda 2050 / 2070 | Se rompe |
|---|---|---|---|---|---|
| Control: reparto sin reforma | — | 1.889 (72,6 % del salario) | 80,3 % | 81 / 207 % | 2055 |
| Experimento | 226 | 2.144 (82,4 %) | 148,1 % | 112 / 125 % | 2027 |
| Experimento con recorte general del 5 % desde 1985 | 226 | 2.144 | 99,9 % | 35 / 20 % | aguanta |
| Su control con ese recorte | — | 1.889 | 38,0 % | 18 / 114 % | 2068 |

Hasta la 1.98.2 el experimento daba 98,5 % de deuda en 2026 y aguantaba, pero su propio control, con aquellos supuestos, dejaba solo un 39 % de deuda en 2026, frente al 98 % real: partía de un mundo fiscal mucho más sano que el real. Ahora el control llega al 80 %. Le faltan unos 18 puntos frente a la realidad, como la crisis de 2008 y los rescates bancarios. La diferencia con su control, el coste de la transición pagada con deuda, se mide en el mismo mundo.

**Variantes medidas y descartadas** (en memoria, sin publicar): solo tipos e IPC históricos (166,5 % en 2026, sin la historia del crecimiento); 3B, el 4 % fijo hasta 2015 y el bono real después (84,7 %, cupón de 2026 del 2,62 % frente al 2,45 % real), que quitaba el salto de intereses pero dejaba el control irreal.

**Comprobado:** los demás sistemas dan exactamente las mismas cifras que en la 1.98.2. Referencias nuevas: `tests/fixtures/engine-identity-hashes.json` y `tests/fixtures/engine-reference-1.99.0.json`. Contraste externo regenerado. **Prueba:** `tests/retro-history-199.test.mjs`.

## 1.100.0 · Dos palancas de Demarquía: ahorro administrativo y vivienda pública; dos flecos de la revisión (28/11/2026)

**Motivo:** el autor trajo un plan trabajado con otro asistente (`D:/DATOS/Demarquia/dossiers/PLAN_CLAUDE_PENSIONES_LAB_DEMARQUIA_2026.md`). Las fases 1 y 2 ya estaban hechas (1.98.1–1.99.0). De la fase 3 se acordó empezar por 3.1 y 3.2 como palancas con sus números a la vista, apagadas por defecto, sin anunciar el resultado antes de medirlo y sin que un euro pague dos cosas.

**Flecos de la fase 1:**
- «Reglas de hoy» deja «Guardados» en «Elegir…».
- «Riesgo» da al instante un sistema sin fondo: la rentabilidad de los mercados no le afecta, y todas las trayectorias son la determinista. Solo calcula las 200 con fondo.

**3.1 · Ahorro administrativo** (`adminSavingsGDP`, `adminSavingsYears`): rampa desde 2027 hasta el porcentaje del PIB elegido. Pasa por el multiplicador de los recortes y no toca la inversión pública. Tope: la mitad de los sueldos públicos.

**3.2 · Vivienda pública de alquiler** (`housingUnitsM` y detalles): una empresa pública construye en fábrica de 2027 a 2032. Dentro del PDE por defecto; fuera, con deuda propia y el reparto del sobrante a la vista. Los criterios acordados con el autor:
1. Sin doble destino: el sobrante devuelve primero la deuda (por defecto) y solo después va al fondo, o en la parte que elija el lector.
2. Dentro del PDE por defecto, por el precedente de la SAREB (Eurostat, 2021).
3. Apagada por defecto, con escala (de 0 a 5 millones) y coste base o con tensión.
4. Beneficio fiscal reorientado: 1.771 M€/año, la mitad estatal de los 3.542,10 M€ del Presupuesto de Beneficios Fiscales 2023 (cuadro 20). Los 717 M€ que circulan en prensa son una lectura de la tabla con las filas desplazadas: esa cifra es la de «Aportaciones a sistemas de previsión social».

**Medido con las reglas de hoy** (se rompe en 2042; deuda del 156 % en 2050 y del 369 % en 2070):

| Palancas | Se rompe | Deuda 2050 / 2070 | Déficit 2030 | Notas |
|---|---|---|---|---|
| Ahorro administrativo 3,5 % en 10 años | 2069 | 77 / 127 % | 1,1 % | |
| Ahorro administrativo 4,2 % en 8 años | aguanta | 56 / 82 % | 0,4 % | |
| Vivienda 5 M, dentro del PDE | 2042 | 158 / 352 % | 6,0 % | obras del 3,6 % del PIB en 2030 |
| Vivienda 5 M, fuera del PDE | 2042 | 156 / 350 % | 2,5 % | deuda propia del 13,7 % del PIB en 2032, pagada en 2052; luego 0,74 % del PIB al fondo |
| Vivienda 5 M fuera, a 1.100 €/m² | 2042 | 156 / 358 % | 2,5 % | deuda propia aún del 2,2 % del PIB en 2055 |
| Ahorro 3,5 % + vivienda 5 M dentro | aguanta | 79 / 111 % | 4,6 % | |
| Ahorro 3,5 % + vivienda 5 M fuera | aguanta | 77 / 111 % | 1,1 % | |

**Lectura.** La vivienda apenas cambia las cuentas del Estado: es sobre todo renta de los hogares. Dentro del PDE, sus obras disparan el déficit de 2028–2032 por encima del 3 %. El ahorro administrativo es el que mueve el veredicto, y es un supuesto: cuánto puede ahorrar el Estado sin despedir a nadie lo decide el lector.

**Pendiente:** el indicador «renta libre tras la vivienda» (necesita una fuente del alquiler de mercado); 3.3 (cuenta semilla) y la fase 4.

**Comprobado:** apagadas, las cifras son idénticas; las huellas del motor solo cambian por las claves nuevas en la configuración que lleva el resultado (comprobado quitándolas). **Pruebas:** `tests/demarquia-levers.test.mjs`, `tests/phase1-loose-ends.test.mjs`.

## 1.101.0 · Tercera palanca de Demarquía: la cuenta semilla (28/11/2026)

**Motivo:** el autor dio paso a la 3.3 del plan (`PLAN_CLAUDE_PENSIONES_LAB_DEMARQUIA_2026.md`): una cuenta propia invertida para cada niño de 6 a 15 años, pagada con parte del gasto en enseñanza gracias a un modelo con tutor de IA.

**Qué cambia:** `seedAccountEuros` (euros al año por niño, 0 por defecto) y `seedFromEducation` (parte que sale de la enseñanza, 100 % por defecto). La consola dice cuánto es en euros y en parte del gasto en educación, de dónde sale, cuánto suman las cuentas y el capital a los 66 años de un niño de 6 en 2027.

**Números comprobados:**
- El plan hablaba del «50 % de 8.500 € por alumno». El Ministerio de Educación da 7.043 € de gasto público por alumno de la enseñanza pública no universitaria en 2021 (indicador F2; el autor descargó el PDF, que el servidor no deja leer a la herramienta). Los 4.250 € son el 60 %.
- Con 4.250 €: 5,2 millones de niños, unos 22.100 M€ en 2027, el 1,2 % del PIB (el plan decía un 0,8 %) y el 34 % de todo el gasto público en educación de 2024.
- Capital a los 66 años: 493.000 € de 2026 al 4,5 % real, como dice el plan; 168.000 € al 2,5 % real neto, lo que da el fondo del escenario con su comisión.

**Lo que no hace, dicho en la consola:** dentro del simulador no paga ninguna pensión, porque esos niños cumplen 66 después de 2070. Con todo sacado de la enseñanza, las cuentas del Estado no cambian (deuda de 2070, 369 %); como gasto nuevo, la deuda de 2070 sube al 472 %. Que la enseñanza cueste un 60 % menos con un tutor de IA es el supuesto central.

**Comprobado:** apagada, las cifras son idénticas (huellas comprobadas quitando las dos claves nuevas). **Prueba:** `tests/demarquia-levers.test.mjs`.

## 1.102.0 · Quinto sistema, propuesta «Fase 0» y dos ajustes de la cuenta semilla (28/11/2026)

**Motivo:** el autor fijó las reglas de simetría de la fase 4: no anunciar el veredicto antes de medirlo, la misma regla de financiación de la IA para todos, la misma respuesta (Laffer, fuga) para cualquier gravamen y ningún dinero gratis. El fondo común solo cobra dividendos de lo que ha comprado con ahorro real.

**Cuenta semilla (3.3):**
- **Euros de 2026:** el gasto por alumno de la pública no universitaria pasa a euros de 2026 con el IPC observado de 2022–2025 y un 2 % en 2026: unos 8.507 €. Los 4.250 € son la mitad. Las cifras de 2023 que trajo Gemini (7.943 € y 6.851 €) no se han podido comprobar y no se usan.
- **Fecundidad:** los niños nacidos desde 2027 siguen la palanca de fecundidad, como quienes entran a trabajar. La población de referencia llega a 2100, así que no hace falta congelar ninguna generación.

**Quinto sistema** (`demarquia`): el reparto de hoy como puente, más un fondo común hecho solo con dinero real (ahorro administrativo, vivienda fuera del PDE, aportación opcional). Reparte solo lo que rinde y paga con ello parte de las pensiones. Está en el selector, en «Todos los sistemas» y en «Gráficos». Las fórmulas están en `docs/modelo/02-ingresos-gasto.md`.

**Propuesta «Demarquía · Fase 0»** (en «Guardados» → «Propuestas»): Mixto con ahorro propio con ahorro administrativo del 3,5 % en 10 años, 2,5 millones de viviendas dentro del PDE y cuenta semilla de 4.250 € sacada de la enseñanza, sin subir impuestos. Los niveles son elección del autor y su texto no dice el resultado.

**Medido** (los cinco sistemas, con los mismos ajustes en cada fila):

| Situación | Reparto | Cuentas nocionales | Mixto progresivo | Mixto con ahorro propio | Demarquía |
|---|---|---|---|---|---|
| Reglas de hoy: se rompe / deuda 2070 | 2042 / 369 % | 2045 / 266 % | 2040 / 433 % | 2040 / 430 % | 2042 / 369 % (fondo vacío) |
| Palancas de la Fase 0 | aguanta / 116 % | aguanta / 39 % | 2057 / 154 % | 2057 / 152 % | 2046 / 251 % (fondo del 134 % del PIB, paga el 3,3 % del PIB de pensiones) |
| Fase 0 + IA 20 % de las horas + vida +0,3 años/año | 2052 / 262 % | 2062 / 149 % | 2050 / 278 % | 2047 / 305 % | 2042 / 426 % |
| Solo IA 20 % + vida +0,3 años/año | 2042 / 562 % | 2042 / 416 % | 2039 / 600 % | 2039 / 640 % | 2042 / 562 % |

Pensión frente al salario en 2070, con las palancas: Reparto y Demarquía 62,8 %, Cuentas nocionales 42,1 %, Mixto progresivo 51,7 %, Mixto con ahorro propio 53,1 %.

**Lectura.**
- Con el ahorro administrativo, el Reparto y las Cuentas nocionales aguantan. El quinto sistema guarda ese ahorro en el fondo en vez de usarlo para pedir menos prestado. Mientras el Estado tiene déficit, eso es endeudarse para invertir: la deuda cuesta más que el 2,5 % real neto que rinde el fondo, y la diferencia crece con la prima de riesgo. Por eso queda peor que el Reparto con las mismas palancas.
- Ante la IA y la vida más larga, el quinto sistema no tiene ventaja: no cobra nada a la IA que los demás no puedan cobrar. Para que el fondo común gane, haría falta que rindiera más de lo que cuesta la deuda, o que entrara en él dinero que hoy no existe. Esa es la pregunta que el laboratorio deja al lector.
- La «Fase 0» sobre Mixto con ahorro propio aguanta hasta 2057: mejor que su sistema solo (2040), peor que el Reparto con las mismas palancas.

**Comprobado:** sin dinero que entre, el quinto sistema da exactamente las cifras del Reparto; los demás sistemas nunca corren el fondo; huellas comprobadas quitando las dos claves nuevas. **Pruebas:** `tests/demarquia-system.test.mjs`, `tests/demarquia-levers.test.mjs`.

## 1.103.0 · Quinto sistema: prelación, freno a los derechos nuevos y la IA igual para todos los fondos (28/11/2026)

**Motivo:** tras la tabla de la 1.102, el autor pidió cerrar tres piezas simétricas: no endeudarse caro para ahorrar barato, frenar los derechos nuevos con la cotización a la par, y que el paso de renta del trabajo al capital por la IA llegue a todo el capital invertido.

**Qué cambia:**
1. **Prelación:** el ahorro administrativo cubre primero el déficit; al fondo común solo va lo que sobra, más la vivienda fuera del PDE y la aportación que fuerce el lector.
2. **Freno a los derechos nuevos:** desde 2027, cada año trabajado da menos pensión de reparto, hasta el 50 % de la de hoy en 20 años (palancas). La cotización de jubilación baja igual por defecto. Un interruptor deja cotizar como hoy.
3. **La IA y el capital:** ya existía, común a todos los sistemas. Las reglas de financiación de la IA distintas de la de hoy mantienen la producción de las horas automatizadas y suben la rentabilidad del capital (`aiCapitalReturnBoost`). Ahora esa subida llega también al fondo común y a las cuentas semilla.

**Dos hallazgos al medir:**
- Con los ajustes de partida, que la IA haga el 20 % de las horas no cambia nada: todo el mundo se recoloca con el mismo salario. En la tabla de la 1.102, el empeoramiento de la tercera fila venía de la vida más larga.
- Con la regla de financiación de hoy, las horas automatizadas que no se recolocan dejan de producir. Si se recoloca solo a la mitad, el PIB cae un 10 % y la deuda de 2070 se dispara. La identidad PIB = trabajo + capital está en las otras reglas, que el lector elige igual para todos los sistemas. Cambiar la regla de hoy sería un cambio de supuesto aparte.

**Medido** (se rompe en / deuda de 2070; los mismos ajustes para los cinco en cada fila; Demarquía con el freno por defecto):

| Situación | Reparto | Cuentas nocionales | Mixto progresivo | Mixto con ahorro propio | Demarquía |
|---|---|---|---|---|---|
| Reglas de hoy | 2042 / 369 % | 2045 / 266 % | 2040 / 433 % | 2040 / 430 % | 2039 / 528 % |
| Palancas de la Fase 0 | aguanta / 116 % | aguanta / 39 % | 2057 / 154 % | 2057 / 152 % | 2050 / 218 % |
| Fase 0 + IA 20 % + vida +0,3 años/año | 2052 / 262 % | 2062 / 149 % | 2050 / 278 % | 2047 / 305 % | 2046 / 386 % |
| Solo IA 20 % + vida +0,3 años/año | 2042 / 562 % | 2042 / 416 % | 2039 / 600 % | 2039 / 640 % | 2037 / 759 % |
| Fase 0, sin bajar la cotización | aguanta / 116 % | aguanta / 39 % | 2057 / 154 % | 2057 / 152 % | aguanta / 79 % |
| Fase 0 + IA 20 % recolocando la mitad, regla «capital» | 2050 / 222 % | 2060 / 141 % | 2046 / 264 % | 2046 / 263 % | 2042 / 335 % |

Pensión frente al salario en 2070 con las palancas: Reparto 62,8 %, Demarquía 49,8 %, Mixto con ahorro propio 53,1 %, Mixto progresivo 51,7 %, Cuentas nocionales 42,1 %.

**Lectura.**
- Con la prelación, el fondo común se queda casi vacío en todas las filas: el Estado tiene déficit todos los años, y el ahorro se va a cubrirlo. Sin superávit, no hay fondo.
- El freno a los derechos nuevos mejora las cuentas a largo plazo, como hacen las Cuentas nocionales. Pero si la cotización baja a la vez, las pensiones de hoy se pagan con menos cotizaciones, y ese hueco es deuda durante décadas: es el coste clásico de toda transición. Por eso, con el freno por defecto, el quinto sistema queda por detrás.
- Sin bajar la cotización, el quinto sistema aguanta, con una deuda del 79 % en 2070, a costa de una pensión del 49,8 % del salario, entre la del Reparto y la de las Cuentas nocionales.

**Comprobado:** con el suelo al 100 % y sin dinero que entre, el quinto sistema da las cifras del Reparto; los demás sistemas nunca corren el fondo ni el freno; huellas comprobadas quitando las tres claves nuevas. **Prueba:** `tests/demarquia-system.test.mjs`.

## 1.104.0 · Regla de la IA de hoy, cotización mantenida en el quinto sistema y dos propuestas (28/11/2026)

**Motivo:** tres remates del autor antes de publicar.

**Qué cambia:**
1. **Quinto sistema:** por defecto se sigue cotizando como hoy y solo bajan los derechos nuevos. Bajar la cotización a la par es una opción, para ver el coste en deuda de esa transición.
2. **Dos propuestas en «Guardados» → «Propuestas»:**
   - **«Demarquía · Fase 0»**, sobre el Reparto de hoy: solo gestión, sin reformar las pensiones.
   - **«Demarquía · Transición puente»**, sobre el quinto sistema, con la cotización mantenida.

   Las dos llevan las mismas tres palancas: ahorro administrativo del 3,5 % en 10 años, 2,5 millones de viviendas dentro del PDE y cuenta semilla de 4.250 € sacada de la enseñanza. Ninguna sube impuestos, y su texto no dice el resultado.
3. **Regla de la IA de hoy, para todo el simulador:**
   - **Producción:** nadie automatiza horas para producir nada. Las horas automatizadas no recolocadas siguen produciendo.
   - **Renta:** su renta salarial pasa a ser excedente del capital antes de impuestos, y sube por igual la rentabilidad de todos los fondos. Supuesto: una relación capital/PIB de 3.
   - **Impuestos:** las reglas de financiación de la IA solo deciden cómo se grava esa renta.
   - **Por qué cambia:** hasta la 1.103, con la regla de hoy, esas horas dejaban de producir. Con un 20 % de horas automatizadas y la mitad recolocada, el PIB caía un 10 % y la deuda de 2070 llegaba al 1.242 %. Ahora el PIB se mantiene, la parte de los salarios en el PIB baja del 39 % al 35 % y la deuda de 2070 queda en el 678 %.
   - **Lo que no cambia:** con los ajustes de partida (sin IA) las cifras son idénticas, y la metodología no cambia de número.

**Tabla final** (se rompe en / deuda de 2070; los mismos ajustes para los cinco en cada fila):

| Situación | Reparto | Cuentas nocionales | Mixto progresivo | Mixto con ahorro propio | Demarquía |
|---|---|---|---|---|---|
| Reglas de hoy | 2042 / 369 % | 2045 / 266 % | 2040 / 433 % | 2040 / 430 % | 2043 / 320 % |
| Palancas de la Fase 0 | aguanta / 116 % | aguanta / 39 % | 2057 / 154 % | 2057 / 152 % | aguanta / 79 % |
| Fase 0 + IA 20 % + vida +0,3 años/año | 2052 / 262 % | 2062 / 149 % | 2050 / 278 % | 2047 / 305 % | 2054 / 220 % |
| Solo IA 20 % + vida +0,3 años/año | 2042 / 562 % | 2042 / 416 % | 2039 / 600 % | 2039 / 640 % | 2042 / 509 % |
| Fase 0 + IA 20 % recolocando la mitad | 2042 / 311 % | 2047 / 220 % | 2040 / 361 % | 2040 / 360 % | 2044 / 269 % |
| Fase 0, bajando la cotización (opción del quinto) | aguanta / 116 % | aguanta / 39 % | 2057 / 154 % | 2057 / 152 % | 2050 / 218 % |

Pensión frente al salario en 2070 con las palancas: Reparto 62,8 %, Mixto con ahorro propio 53,1 %, Mixto progresivo 51,7 %, Demarquía 49,8 %, Cuentas nocionales 42,1 %. Los fondos de los sistemas con capital crecen con la IA (Mixto progresivo, del 140 % al 155 % del PIB en 2070; Mixto con ahorro propio, del 79 % al 87 %). El fondo común de Demarquía sigue vacío: el Estado no llega a tener superávit.

**Comprobado:** sin IA, las cifras son idénticas; huellas comprobadas con el valor anterior de `commonFundCutContribution` en el eco. **Pruebas:** `tests/ai-output-1104.test.mjs`, `tests/demarquia-system.test.mjs`.

## 1.104.1 · En «Demarquía», solo a la vista lo que actúa (28/11/2026)

**Motivo:** el autor probó la 1.104.0 publicada. Con el quinto sistema elegido quedaban a la vista unos 20 ajustes de otros sistemas que no hacían nada, porque `demarquia` no estaba entre los sistemas medidos.

**Qué cambia:**
- **`demarquia` pasa a ser un sistema medido.** Entra en las listas del reparto de hoy, porque su puente es ese reparto: derechos (`replacementRate`), puntos, años de más sin pensión extra y todo lo que no actúa en el experimento de 1985. Queda fuera de las listas de nocionales, de la mezcla y del cambio a un fondo. Con él elegido, en «1 El sistema» quedan a la vista 8 ajustes, 17 se pliegan en «Ajustes de otros sistemas» y 2 en «Sin efecto con tu escenario».
- **La comisión y la rentabilidad** ya no dependen del sistema, sino de que haya dinero invertido (necesidad `invested`): un sistema con fondo, una cuenta propia, cuentas semilla, o un fondo común con saldo. Si la consola tiene el resultado, mira el saldo del fondo común. Sin dinero invertido, se pliegan en «Sin efecto con tu escenario», también en el Reparto y en las Cuentas nocionales. «Dónde se invierte el fondo» sigue la regla anterior: solo actúa con una cuenta propia.
- **Los detalles del freno** (si la cotización baja y en cuántos años) esperan a que el suelo de derechos baje del 100 %.
- **La mezcla 34/33/33** se marca sin efecto también en el quinto sistema.
- **Los desplegables largos** se cortan con puntos suspensivos dentro de su columna.

**Lo que ya estaba:** «Riesgo» da al instante, desde la 1.100, cualquier escenario sin fondo de mercado, también al pulsar «Calcular». El fondo común y las cuentas semilla no reciben choques de mercado en el motor.

**Regla que se mantiene:** solo se pliega lo que no cambia nada en el motor. «Sistema de puntos» sigue a la vista en el quinto sistema porque actúa sobre los derechos del puente. «Cambio a un fondo: cómo se hace» también: elegir una forma de cambio saca del quinto sistema, igual que en el Reparto.

**Sin cambios en las cifras del motor.** **Prueba:** `tests/setting-systems.test.mjs`, que mide con el motor que lo plegado en «Demarquía» no cambia nada.

## 1.105.0 · «Cambiar de coche»: Demarquía con su paquete, dividendo por persona desde que nace y freno a todas las pensiones (28/11/2026)

**Motivo:** el autor, con Gemini: Demarquía no reforma la caja de las pensiones, cambia el sistema entero. Al elegirlo debe traer su paquete y presentarse aparte. El dividendo es de todos, desde que nacen, no solo de los jubilados. La transición alcanza a todas las pensiones. Además, había dos fallos del fondo común.

**Qué cambia:**
- **Paquete:** elegir «Demarquía» trae ahorro administrativo del 4,2 % del PIB en 10 años, 5 millones de viviendas dentro del PDE, cuenta semilla de 4.250 € sacada de la enseñanza y cotización mantenida. Salir de él devuelve esas claves a los valores de hoy.
- **Lo que no entra en el paquete:** la nota pedía también apagar la productividad de España desde 1995 y subir la rentabilidad al 4,5 % solo en Demarquía. No se ha hecho: son supuestos del mundo, no del sistema, y la regla de simetría acordada (1.102) pide el mismo mundo para todos. Se miden aparte como «mundo optimista para todos»; la decisión queda para el autor.
- **Selector:** los sistemas van en dos grupos, «Cambiar las pensiones (mismo país)» y «Cambiar todo el sistema».
- **«Todos los sistemas»:** una fila de cabecera separa «Cambio de sistema completo y contrafactuales». Debajo van Demarquía (con su paquete, o con tus ajustes si estás en él), «↳ Solo el puente de pensiones de Demarquía, con los ajustes de arriba» y el experimento de 1985. Si estás en Demarquía, los demás sistemas corren sin su paquete, en el país de hoy.
- **Dividendo por persona desde que nace:** se reinvierte el 25 % de lo que rinde el fondo y el resto se reparte a partes iguales entre toda la población. En los jubilados sustituye el primer tramo de la pensión; el Estado se ahorra eso, nunca más que las pensiones del año. Cada euro va a un solo sitio.
- **Las demás pensiones nuevas** (viudedad, orfandad, incapacidad, no contributivas) bajan hasta el 25 % en 30 años; las de 2026 se pagan enteras hasta que terminan.
- **Lo que cobra el jubilado** es lo mayor entre su pensión y el dividendo; con eso se miden la pensión frente al salario y su mínimo. A la vista: «Dividendo por persona» en las cifras del veredicto y en «Gráficos».
- **Fallos corregidos:** «Fondo % PIB» muestra el fondo común (antes salía «—»), y su comisión tiene el tope del 0,15 % de un fondo colectivo.
- **Propuestas:** «Fase 0» sobre el Reparto, y «Puente en supuestos actuales» (antes «Transición puente») sobre el quinto sistema, con el 3,5 % de ahorro, 2,5 millones de viviendas y la productividad de España.

**Medido** (se rompe en / deuda de 2070 / pensión frente al salario en 2070):

| Situación | Reparto | Cuentas nocionales | Mixto progresivo | Mixto con ahorro propio | Demarquía | ↳ Solo el puente |
|---|---|---|---|---|---|---|
| Reglas de hoy (Demarquía con su paquete) | 2042 / 369 % / 62,8 % | 2045 / 266 % / 42,1 % | 2040 / 433 % / 51,7 % | 2040 / 430 % / 53,1 % | aguanta / 42 % / 49,8 % | 2046 / 250 % / 49,8 % |
| Palancas de la Fase 0 para todos | aguanta / 116 % / 62,8 % | aguanta / 39 % / 42,1 % | 2057 / 154 % / 51,7 % | 2057 / 152 % / 53,1 % | aguanta / 44 % / 49,8 % | — |
| IA 20 % + vida +0,3 años/año | 2042 / 562 % | 2042 / 416 % | 2039 / 600 % | 2039 / 640 % | 2067 / 129 % | 2042 / 442 % |
| IA 20 % recolocando la mitad | 2035 / 678 % | 2037 / 551 % | 2035 / 764 % | 2033 / 762 % | 2054 / 150 % | 2037 / 523 % |
| Mundo optimista para todos (productividad del Ageing Report, 4,5 %) | 2050 / 199 % | 2060 / 135 % | 2043 / 241 % | 2043 / 236 % | aguanta / 23 % | aguanta / 115 % |

Fondo común y dividendo por persona en 2070: con el paquete, 54 % del PIB y 36 €/mes; con las palancas de la Fase 0, 17 % y 11 €/mes; en el mundo optimista, 101 % y 163 €/mes.

**Lectura.** Con su paquete, Demarquía aguanta y es el sistema con menos deuda. Pero la diferencia está en las palancas: con las mismas palancas para todos, Demarquía (44 %) y las Cuentas nocionales (39 %) quedan casi igual. Solo el puente, sin palancas, se rompe en 2046. El dividendo es pequeño con los supuestos de hoy, porque al fondo solo llega lo que sobra después de cubrir el déficit.

**Comprobado:** sin dinero que entre y sin frenos, el puente da las cifras del Reparto; los demás sistemas nunca corren el fondo; huellas comprobadas quitando las tres claves nuevas. **Prueba:** `tests/demarquia-system.test.mjs`.

## 1.106.0 · Demarquía trae su propio mundo, y se avisa (28/11/2026)

**Motivo:** decisión del autor. Al quitar la burocracia y la cascada de impuestos, desaparece el freno de la productividad de España desde 1995. Y el fondo invierte en la economía productiva mundial al 4,5 % real. Esto cambia lo que la 1.105 dejó fuera del paquete.

**Qué cambia:**
- **El paquete de «Demarquía»** trae además la productividad del Ageing Report (`productivityHistoric` 0) y un 4,5 % real (`realReturn`). Salir del sistema las devuelve a las de hoy: 1 y 3 %.
- **Aviso expreso:** la nota del sistema y la leyenda de la consola dicen que es otro mundo, no el de los demás sistemas, y dónde está la versión con los supuestos de hoy. La ayuda lo cuenta como segunda excepción, junto al experimento de 1985.
- **Propuesta nueva:** «Demarquía con los supuestos de hoy» en «Guardados → Propuestas»: el paquete entero con la productividad de España y el 3 %.
- **«Todos los sistemas»:** si estás en Demarquía, los demás sistemas corren en el país y el mundo de hoy, sin su paquete ni su mundo.
- **Regla de simetría (1.102):** queda con dos excepciones declaradas, el experimento de 1985 y el mundo de Demarquía.

**Medido** (se rompe en / deuda de 2050 / deuda de 2070):

| Escenario | Resultado | Fondo común y dividendo en 2070 |
|---|---|---|
| Demarquía por defecto (paquete y su mundo) | aguanta / 51 % / 23 % | 101 % del PIB, 163 €/mes |
| Demarquía con los supuestos de hoy (propuesta) | aguanta / 63 % / 42 % | 54 % del PIB, 36 €/mes |
| Puente en supuestos actuales (propuesta) | aguanta / 62 % / 44 % | 17 % del PIB, 11 €/mes |
| Reparto con las reglas de hoy | 2042 / 156 % / 369 % | — |

Con IA al 20 % y vida +0,3 años por año, Demarquía por defecto aguanta con un 36 % (antes 2067 / 129 %); con IA recolocando la mitad, aguanta con un 53 % (antes 2054 / 150 %). Los demás sistemas no cambian.

**Lectura.** Con su mundo, Demarquía tiene la mitad de deuda y cuatro veces más dividendo que con los supuestos de hoy. Gran parte de la diferencia viene de esos dos supuestos, no del sistema. Con los supuestos de hoy, también aguanta.

**Comprobado:** elegir el sistema trae las dos claves; salir las devuelve; los demás sistemas de la comparación nunca llevan ese mundo; la propuesta lleva el paquete entero en el mundo de hoy; las huellas del motor no cambian (la configuración de hoy no cambia). **Prueba:** `tests/demarquia-system.test.mjs`.

## 1.107.0 · El dividendo a la vista, la Asociación Universal (AU50) y la vivienda amortizada (28/11/2026)

**Motivo:** el autor, con Gemini, al probar la 1.106. El dividendo no se veía en las tablas: la columna de pensión enseña lo mayor entre pensión y dividendo, y la pensión puente es mayor. Además, al fondo común solo llegaba lo que sobraba del ahorro administrativo. En Demarquía el grueso del dividendo viene de la Asociación Universal al 50 % (AU50). La vivienda pública, ya pagada, debe seguir llenando el fondo.

**Qué cambia en la vista:**
- **«Año a año»:** columna «Dividendo €/mes» cuando el escenario tiene fondo común.
- **«Todos los sistemas»:** columna «Dividendo €/mes» para todos; los que no tienen fondo común dan «—». En las filas de cambio de sistema completo, el guion final ya no dice «Se rompe enseguida».
- **Tira de gráficos:** con fondo común, un gráfico más, «Dividendo por persona, €/mes».
- **«Gráficos»:** las series «Fondo común» y «Dividendo por persona» ya estaban en el selector, en «Cuentas y fondos» (74 series en total). El dividendo sale en gris si el gráfico ya tiene variables en % del PIB, porque cada gráfico lleva una sola unidad. Por eso hay un gráfico de partida, «Dividendo por persona (Demarquía)», para quien llega por primera vez. Hay dos series nuevas: «AU50: beneficio de empresas que va al fondo común» y «AU50: lo que deja de cobrar el Estado».

**Qué cambia en las cuentas:**
- **AU50:** las empresas se adhieren desde el 0 % de 2027 hasta el 60 % del beneficio en 30 años (`au50Share`, `au50Years`; en el paquete, apagable). Las adheridas no pagan Impuesto de Sociedades, y el 50 % de su beneficio (`au50FundShare`) va al fondo común. De eso se reinvierte la misma parte que de lo que rinde el fondo (25 %), y el resto se reparte a todos desde que nacen.
- **El beneficio:** la base imponible consolidada de 2025, 222.118 M€ (13,1 % del PIB; AEAT, cuadro 3.1, provisional), que sigue al Impuesto de Sociedades del motor. No cuenta dos veces los dividendos dentro de los grupos.
- **Lo que pierde el Estado:** todo el Sociedades de las adheridas y, por prudencia, un IRPF del 19 % sobre los dividendos que dejan de cobrar sus accionistas.
- **Simetría:** lo que entra al fondo es lo que pierden el Estado y los accionistas. No hay dinero gratis.
- **Vivienda amortizada:** dentro del PDE, cuando los alquileres netos y la deducción redirigida han devuelto las obras y su interés, lo que sobra cada año va al fondo común, no a la caja del Estado. Con el paquete, desde 2052. Solo en Demarquía.
- **No incluido:** que las empresas inviertan, contraten o paguen distinto por adherirse; la coinversión del fondo en ellas.

**Medido** (deuda / fondo común / dividendo, % del PIB y €/mes de 2026):

| Escenario | 2040 | 2050 | 2070 | Se rompe |
|---|---|---|---|---|
| Demarquía por defecto (con AU50) | 73 % / 11 % / 55 € | 51 % / 26 % / 121 € | 28 % / 87 % / 294 € | aguanta |
| Demarquía sin AU50 | 73 % / 13 % / 12 € | 51 % / 32 % / 38 € | 26 % / 104 % / 167 € | aguanta |
| Demarquía con los supuestos de hoy (propuesta, con AU50) | 80 % / 7 % / 45 € | 68 % / 14 % / 81 € | 62 % / 51 % / 135 € | aguanta |
| Puente en supuestos actuales (propuesta, sin AU50) | 74 % / 2 % / 1 € | 63 % / 3 % / 2 € | 48 % / 21 % / 13 € | aguanta |
| Reparto con las reglas de hoy | 107 % | 156 % | 369 % | 2042 |

Con el paquete, AU50 lleva al fondo el 1,7 % del PIB en 2040, el 3,0 % en 2050 y el 4,0 % en 2070. El Estado pierde el 1,0 %, el 1,7 % y el 2,3 %. La vivienda amortizada manda el 0,5 % del PIB en 2070. Lo que el dividendo ahorra en pensiones sube del 0,8 % al 1,5 % del PIB en 2070.

**Lectura.** AU50 multiplica el dividendo: 294 €/mes por persona en 2070, frente a 167 sin AU50. El fondo acaba más pequeño, porque la pérdida de Sociedades se come parte del ahorro administrativo que antes iba al fondo, y porque se reparte el 75 % de lo que llega. Con estos supuestos, el dividendo no llega a sustituir la pensión media: en 2070 es unos 3.500 € al año por persona. La deuda queda casi igual (28 % frente a 26 %). La vivienda amortizada sube la deuda de la 1.106 en 2070, de 23 % a 26 %, porque su sobrante deja la caja del Estado.

**Comprobado:** la rampa empieza en 0 en 2027; el Estado pierde justo el Sociedades de las adheridas más el IRPF prudente; el fondo recibe justo su parte; cada euro de alquiler va a un solo sitio; fuera de Demarquía, AU50 no cambia nada. **Prueba:** `tests/au50-1107.test.mjs`.

## 1.108.0 · Revisión en vivo de la 1.107: deuda heredada, columnas, comisión de la cuenta semilla y notas legibles (28/11/2026)

**Motivo:** el autor, con Gemini, revisó la 1.107 en vivo con el año 2030 elegido y encontró siete cosas raras.

**Qué cambia:**
1. **Deuda heredada que baja:** el experimento de 1985 decía «Se rompe en 2027 · la deuda se dispara», con la deuda bajando del 148 % al 112 % y un fondo del 244 % del PIB. Ahora un año de riesgo alto no cuenta para «se rompe» si la deuda baja y el saldo primario basta para estabilizarla: es un aviso de deuda heredada. En 90 casos medidos (diez mundos por nueve sistemas), solo cambia ese experimento. Con las reglas de hoy se rompe en 2069, cuando su deuda vuelve a subir. Su nota dice que la transición entró en riesgo alto sostenido en 1996, con techo de deuda del 195 % en 2020. Con `crisisFundBackingWeight`, el fondo común también resta de la deuda.
2. **Fondo con decimal:** en las cifras de arriba, un fondo por debajo del 10 % del PIB lleva un decimal (0,2 % PIB, no 0 %).
3. **«Todos los sistemas»:** todas las cifras del año elegido van juntas y con su año; la deuda del otro año va al final.
4. **Fila del puente:** sin la flecha «↳», que en Windows salía cortada; va sangrada. Un dividendo de 0 sale «—», como en los sistemas sin fondo.
5. **Pensión frente al salario:** las notas de la tabla dicen que, si los salarios crecen más, la misma pensión en euros es un porcentaje menor. La nota del escenario da la pensión media y el salario medio del año. La pensión del puente en 2030 (1.990 € frente a 1.991 € del Reparto) es la regla del autor de la 1.103: los derechos nuevos bajan desde 2027. No se ha cambiado; queda la pregunta abierta.
6. **Cuenta semilla:** paga como mucho la comisión de un fondo colectivo, 0,15 %, como el fondo común. Con el paquete, el 4,35 % real neto da unos 455.000 € a los 66 años, frente a 377.000 € antes.
7. **Notas del escenario:** el párrafo bajo los gráficos pasa a una lista plegable de puntos cortos, «Notas del escenario en AAAA», con las cifras del año elegido.

**Comprobado:** los sistemas clásicos conservan sus años de ruptura; el experimento de 1985 ya no se rompe mientras su deuda baja; una comisión por encima del tope no llega a la cuenta semilla; las huellas del motor no cambian. **Prueba:** `tests/review-1108.test.mjs`.

## 1.109.0 · Derechos nuevos enteros en Demarquía y su página propia (29/11/2026)

**Motivo:** el autor, a la pregunta de la 1.108: atar el freno de los derechos nuevos a lo que cubre el dividendo, sin recorte ciego por calendario. Había un doble descuento: los derechos nuevos bajaban al 50 % por calendario, y además el dividendo sustituía el primer tramo de la pensión. Y sin una página propia, quien llega a la consola no entiende qué es Demarquía.

**Qué cambia:**
- **Derechos nuevos enteros:** `commonFundAccrualFloor` pasa de 0,5 a 1 por defecto, también en la propuesta «Puente en supuestos actuales». En el mismo mundo, ningún jubilado cobra menos que en el Reparto: 1.991 € en 2030 y 1.917 € en 2070 con los supuestos de hoy. El freno más duro sigue como ajuste. Estado guardado 39: un 50 % guardado pasa a 100 %; otro valor se conserva.
- **La fila del puente** pasa a llamarse «Demarquía sin su paquete: reparto de hoy, con las otras pensiones nuevas a la baja». Es lo que aísla ahora: el Reparto de hoy con la rampa de las otras pensiones nuevas, sin palancas.
- **Página `demarquia.html`:** qué es, qué intenta resolver, sus seis piezas (por qué, cómo se cuenta y qué ajuste la mueve), las cifras, qué queda fuera y cuatro pruebas para intentar romperlo. Se lee en el móvil. Está en `vite.config.js` y en el paquete de Hostinger, y se enlaza desde la consola (barra y notas del escenario), la portada y la ayuda. Cada cifra lleva `data-fig` y una prueba la recalcula con el motor.

**Medido** (se rompe / deuda 2050 / deuda 2070 / fondo común 2070 / dividendo 2070 / pensión media 2070):

| Escenario | Resultado |
|---|---|
| Demarquía por defecto | aguanta / 51 % / 29 % / 57 % / 247 € / 2.567 € (antes 28 % de deuda, 87 % de fondo, 294 €, 2.009 €) |
| Demarquía con los supuestos de hoy | aguanta / 71 % / 98 % / 50 % / 134 € / 1.917 € (antes 62 % de deuda y 1.518 € de pensión) |
| Puente en supuestos actuales | aguanta / 67 % / 77 % / 12 % / 8 € / 1.917 € |
| Demarquía sin su paquete | se rompe en 2045 / 143 % / 297 % |
| Demarquía con IA al 20 % recolocando la mitad | se rompe en 2062 (antes aguantaba, con un 53 % de deuda en 2070) |
| Demarquía con IA al 20 % y vida +0,3 años por año | aguanta, con avisos / 63 % / 113 % (antes 36 %) |
| Reparto con las reglas de hoy | se rompe en 2042 / 156 % / 369 % / — / — / 1.917 € |

**Lectura.** Pagar los derechos nuevos enteros cuesta: el fondo común acaba más pequeño y la deuda de 2070 casi igual con su mundo, pero con los supuestos de hoy la deuda vuelve a subir desde 2050, del 71 % al 98 %. Con IA que deja a la mitad sin recolocar, Demarquía ya no aguanta. Ningún jubilado cobra menos que en el Reparto; las otras pensiones nuevas sí bajan, y el dividendo no las iguala dentro de 2070.

**Comprobado:** las cifras de la página son las del motor; ninguna pensión de jubilación queda por debajo del Reparto en el mismo mundo; la migración del estado; las huellas del motor, iguales devolviendo el suelo a 0,5 en el eco de la configuración. **Prueba:** `tests/demarquia-page-1109.test.mjs`.

## 1.110.0 · La consola explica poco; demarquia.html lo explica todo (29/11/2026)

**Motivo:** el autor. Diez notas largas bajo los gráficos se comían la tabla y abrumaban. La explicación a fondo va a la página propia.

**Qué cambia en la consola:**
- **Un aviso compacto:** con Demarquía abierta, en lugar de la lista de notas, un aviso de una o dos líneas: «Demarquía no es un cambio del sistema de pensiones; es un cambio de sistema completo…», con el enlace «Qué cambia, por qué y cómo se calcula →». Con su mundo propio, recuerda dónde probarla con los supuestos de hoy. Con sus palancas sobre otro sistema (la «Fase 0»), un aviso igual de corto con su enlace.
- **Notas del experimento de 1985:** solo ellas siguen en el pliegue, cerrado y con altura máxima.
- **Comisión de gestión:** en Demarquía, sin cuenta propia y con una comisión de 0,15 % o más, pasa a «Sin efecto con tu escenario»: el fondo común y la cuenta semilla ya cobran como mucho un 0,15 %. Por debajo del tope, o con una cuenta propia, sigue a la vista. Medido: con un 2 % no cambia nada.
- **«Cambio a un fondo: cómo se hace»:** en Demarquía va a «Ajustes de otros sistemas». Para que sea verdad, Demarquía conserva la ley de hoy (el freno de 2023) con cualquier modo. Con las reglas de hoy el resultado no cambia.
- **Nota del sistema:** ya no dice que cada año trabajado da menos pensión; dice que se pagan todas las pensiones de jubilación como hoy y que bajan las demás pensiones nuevas.

**Qué cambia en `demarquia.html`:** apertura de por qué no es una reforma de pensiones (el muro común de los sistemas clásicos); el circuito del dinero en un esquema SVG legible en el móvil; las seis piezas con qué resuelven, cómo se diseñan, qué prudencia aplica el simulador y su ajuste exacto; una tabla década a década (2030–2070: deuda, fondo común, entrada de AU50, dividendo y pensión media) y otra frente a Reparto, Cuentas nocionales y Mixto progresivo en 2050 y 2070; qué queda fuera; las cuatro pruebas guiadas, y un enlace a demarquia.org. Todas las cifras llevan `data-fig` y una prueba las recalcula con el motor.

**Comprobado:** el aviso y el pliegue de 1985; la comisión y el modo, plegados solo cuando de verdad no cambian nada; las cifras de la página. **Pruebas:** `tests/console-1110.test.mjs` y `tests/demarquia-page-1109.test.mjs`.

## 1.110.1 · Flecos de la 1.110: cuenta semilla a la vista, el fondo común es un fondo y la caída de 2035 le alcanza (29/11/2026)

**Motivo:** el autor, al probar la 1.110 en vivo.

**Qué cambia:**
- **Cuenta semilla a la vista:** sacada de la enseñanza no cambia las cuentas del Estado, así que moverla no cambiaba ninguna cifra. Ahora las cifras de arriba dicen «Cuenta semilla 31 % PIB · 455 k€ a los 66»: su saldo en el año elegido y lo que tiene a los 66 años un niño de 2027.
- **El fondo común es un fondo:** «Caída del mercado en 2035», «Parte del fondo que se resta de la deuda» y la rentabilidad extra del capital por la IA ya no se pliegan en Demarquía. La caída espera a cualquier dinero invertido, también la cuenta semilla.
- **Caída de 2035 simétrica:** el fondo común y la cuenta semilla sufren la misma caída de ese año que los fondos de los demás sistemas. Medido con −30 %: la cuenta semilla pierde justo el 30 % de su saldo y el fondo común unos 11.000 M€ en 2035. El dividendo de 2050 baja de 117 € a 116 €; la deuda no cambia, porque el fondo no es del Estado.
- **Aviso entero:** sin tope de altura ni barra de desplazamiento.
- **`demarquia.html`:** el primer recuadro aclara que sus cifras son las de los valores de partida de Demarquía; las de cada uno salen en la consola, en «Gráficos» y en «Informe».

**Prueba:** `tests/review-11101.test.mjs`.

## 1.111.0 · Circuito puro AU50, enseñanza híbrida sin cuenta semilla, puente de 20 años y poder adquisitivo (29/11/2026)

**Motivo:** decisiones del autor (29/11/2026) para cerrar el primer escalón de Demarquía: (1) al cobrar cada ciudadano el 100 % del dividendo desde los 0 años, la antigua cuenta semilla infantil bloqueada a 2087 deja de activarse en el paquete y pasa a modelarse como eficiencia estructural limpia de enseñanza híbrida con tutores de IA (`hybridSchoolEuros = 4.250 €`, atención 1 a 1 sin necesidad de duplicar aulas ni maestros y sin despidos, en rampa de 6 años junto al 4,2 % administrativo); (2) la ventaja competitiva de información comercial en tiempo real acelera la adhesión a AU50 a 15 años (`au50Years = 15`), el fondo común no retiene nada (`commonFundReinvest = 0`) y reparte el 100 % del rendimiento cada año; (3) las pensiones contributivas altas mantienen el 100 % íntegro durante los primeros 20 años contractuales de retiro (`pensionMaxYears = 20`) y después converge en 5 años solo el exceso sobre un suelo protegido de 1.100 €/mes actualizado con salarios; y (4) sin tocar el IPC ni la deuda del Estado, se muestra al lado la equivalencia en poder adquisitivo de 2026 (`costLivingIndex`, columna «Poder adq. €/mes» en la consola y en `demarquia.html`).

**Qué cambia:**
- **Motor y paquete (`src/shared/demarquia-levers.js`, `src/model-current-v10.js`, `src/current-simulation-core-v10.js`):** nuevas claves `hybridSchoolEuros` (0 por defecto, 4.250 en Demarquía; pasa por el multiplicador contractivo de recortes y tapa primero todo el déficit público antes de capitalizar el fondo común), `pensionMaxYears` (0 por defecto, 20 en Demarquía), `pensionFadeYears` (5), `pensionFloorMonthly` (1.100) y `au50PriceDrop` (0,25). `seedAccountEuros` queda apagada (0) en `DEMARQUIA_PACKAGE`, conservando su código y pruebas aisladas. Estado guardado 40 (`src/shared/storage-ids.js`, `src/risk-state-migration.js`).
- **Consola (`consola.html`, `src/pages/consola.js`):** columna «Poder adq. €/mes» junto a «Prometida €/mes» en «Año a año» y junto a «Pensión €/mes» en «Todos los sistemas» (idéntica a los €/mes de IPC en los sistemas sin AEVS ni AU50; `×1,43` de media nacional prudente en Demarquía desde 2042).
- **`demarquia.html`:** renovación completa con las 123 cifras dinámicas (`data-fig`) verificadas contra el motor, comparativa en euros IPC y en poder adquisitivo de hoy, doble prueba extrema ante IA y longevidad hasta 132 años, y preguntas del escéptico.

**Medido:** Demarquía por defecto aguanta hasta 2070 (deuda 47 % en 2050 y 25 % en 2070; fondo común 63 % PIB; dividendo 142 € en 2040, 207 € en 2050 y 344 € IPC / 492 € poder adq. hoy en 2070; pensión media 2.502 € IPC / 3.575 € poder adq. hoy). Con los supuestos de hoy (productividad ≤ 0,4 % y 3 % real) aguanta y baja deuda de forma continua (58 % en 2050, 42 % en 2070; dividendo 169 €; pensión 1.779 € IPC / 2.541 € poder adq. hoy). Con IA al 20 % y 50 % recolocado aguanta tanto sobre nóminas en su mundo (90 % deuda) como con ciudadanos dueños del capital en ambos mundos (46 % y 111 %); con vida hasta 132 años (`longevityGain = 0,4`) aguanta en el 93 % frente al 628 % de rotura del Reparto.

**Pruebas:** `tests/demarquia-page-1109.test.mjs`, `tests/review-11101.test.mjs`, `tests/demarquia-system.test.mjs` y `tests/engine-identity.test.mjs` (huellas regeneradas comprobando identidad exacta de las series sin las claves nuevas en el eco).

## 1.112.0 · Columna de poder adquisitivo del dividendo y ajuste de pensiones al coste de vida real (29/11/2026)

**Motivo:** observación del autor al probar la 1.111 en vivo: (1) en la tabla de la consola faltaba la columna de poder adquisitivo equivalente para el dividendo ciudadano (solo estaba en la pensión); y (2) conforme entran los 5 millones de viviendas AEVS y el 60 % de empresas AU50 sin intereses ni gestoría (reduciendo un ~30 % el coste de vida medio nacional), seguir pagando los mismos euros de IPC equivalía a un sobrepago del +43 % en poder adquisitivo a costa del fondo común. Ajustar las pensiones públicas a ese índice relativo de coste de vida mantiene el **100 % exacto del poder adquisitivo prometido** y aligera el gasto público en pensiones del 13,5 % al 9,3 % del PIB, dejando un interruptor en la consola para quien quiera apagarlo y comprobar que incluso sin él el sistema aguanta al 25 % de deuda.

**Qué cambia:**
- **Consola (`src/pages/consola.js`):** nueva columna **«Div. poder adq. €/mes»** inmediatamente al lado de «Dividendo €/mes» tanto en «Año a año» como en «Todos los sistemas» (`Div. poder adq. AAAA €/mes`), además de mostrar la equivalencia de poder adquisitivo en las fichas superiores de pensión y dividendo cuando el índice es inferior a 1.
- **Motor y paquete (`src/shared/demarquia-levers.js`, `src/model-current-v10.js`, `src/current-simulation-core-v10.js`, `src/shared/settings-catalog.js`):** nueva clave `pensionAdjustPA` (0 por defecto general, **1 encendida por defecto en `DEMARQUIA_PACKAGE`**, estado guardado 41). Con `commonFund = 1` y `pensionAdjustPA = 1`, las prestaciones públicas se escalan por `costLivingIndexAt(year, config)` para mantener el 100 % del poder adquisitivo prometido en euros de 2026 (`pension / costLivingIndex = 100 %`), y `replacementRate` compara pensión y salario medio en esa misma unidad de poder adquisitivo de 2026.
- **`demarquia.html`:** actualización íntegra a la 1.112.0 con todas las cifras `data-fig` verificadas contra el motor y un paso explícito en «Intenta romperlo» mostrando el efecto de apagar `pensionAdjustPA`.

**Medido:**
- **Demarquía por defecto (`pensionAdjustPA = 1`):** aguanta hasta 2070; la deuda cae al **42 % en 2050** y al **7 % en 2070**; el capital común AU50 sube al **80,3 % PIB en 2050** y al **159,3 % PIB en 2070**; la pensión media conserva el 100 % de su poder adquisitivo prometido (**2.132 € en 2050** y **2.502 € en 2070**, abonando 1.492 € y 1.752 € de IPC); y el dividendo ciudadano sube a **169 € IPC / 235 € poder adq. en 2040**, **288 € IPC / 411 € poder adq. en 2050** y **558 € IPC / 797 € poder adq. por persona en 2070** (**2.232 € IPC / 3.188 € poder adq. al mes** en un hogar de 4).
- **Demarquía con los supuestos de hoy (productividad ≤ 0,4 %, rentabilidad 3 %):** aguanta hasta 2070 (deuda **56 % en 2050**, **37 % en 2070**; dividendo **298 € IPC / 425 € poder adq.**), y aguanta también ante un choque del 20 % de IA con 50 % recolocado (**41 % deuda**) y ante un salto de longevidad hasta 132 años (**37 % deuda**).
- **Demarquía apagando `pensionAdjustPA` (`0`):** sigue aguantando hasta 2070 con deuda del **25 %** y dividendo de **344 € IPC / 492 € poder adq.**

**Pruebas:** `tests/demarquia-page-1109.test.mjs`, `tests/review-1108.test.mjs`, `tests/console-1110.test.mjs`, `tests/adversarial-review-batch2.test.mjs`, `tests/adversarial-review-batch4.test.mjs` y `tests/engine-identity.test.mjs`.

## 1.113.0 · Caja Única sin hucha estatal, limpieza de columnas y simetría macroeconómica sobre precios, PIB y deuda (29/11/2026)

**Motivo:** tres correcciones de fondo señaladas por el autor al revisar la 1.112 en vivo:
1. **Ya no hay que guardar hucha estatal para pensiones futuras:** el superávit anual del Estado seguía acumulándose en un `Fondo % PIB` hasta el 159 % y repartiendo solo intereses. En Demarquía el dividendo se nutre directamente del **sobrante neto anual de la Caja Única**, una vez liquidadas al 100 % todas las pensiones mensuales ya debidas, la sanidad, la escuela, las obras de vivienda y los intereses de la deuda heredada.
2. **Columnas confusas en la consola:** `Falta % PIB` (dobles negativos de una subcaja aislada inexistente en Caja Única), `Intereses % PIB` (ya incluidos en `Déficit % PIB`) y un `Fondo % PIB` incoherente con un modelo sin hucha oscurecían la lectura.
3. **Simetría macroeconómica al bajar precios:** en la 1.112, deflactar solo las pensiones (`pensionAdjustPA`) sin deflactar el PIB nominal ni los impuestos era asimétrico e ignoraba el efecto Fisher sobre la deuda heredada de 2026.

**Qué cambia:**
- **Motor de Caja Única (`src/model-current-v10.js`, `src/shared/demarquia-levers.js`, `src/current-simulation-core-v10.js`):** todos los flujos públicos, ahorros y el 50 % societario AU50 entran en la Caja Única; se liquidan primero el 100 % de las pensiones debidas, servicios e intereses (`first.stateBalance`); y con `commonFundReinvest = 0` (por defecto) no se guarda hucha (`stock = 0`), repartiéndose el 100 % de `boxSurplus = max(0, first.stateBalance)` ese mismo año como Dividendo Ciudadano desde los 0 años cerrando el déficit en `0,0 %`. Así Demarquía deja además de depender de cualquier supuesto de rentabilidad bursátil.
- **Vía A por defecto + interruptor Vía B (`demarquiaPriceDeflation`, estado 42):** se retira `pensionAdjustPA` (limpiándolo en la migración `v42`). Con `demarquiaPriceDeflation = 0` (**Vía A**, por defecto), el ahorro en alquiler/costes se consume o invierte dentro del país (MIR), manteniendo el deflactor general del 2 % y pagando el 100 % de las pensiones en euros. Con `demarquiaPriceDeflation = 1` (**Vía B**), la caída de `costLivingIndexAt` entra simétricamente en `priceIndex` y `annualConfig`, reduciendo el PIB nominal e incrementando por efecto Fisher el peso real de la deuda heredada de 2026.
- **Consola (`src/pages/consola.js`):** se retiran `Falta % PIB` e `Intereses % PIB` de ambas tablas, entra **`Sobrante caja % PIB`** junto a `Div. poder adq. €/mes`, y `Fondo % PIB` solo aparece en «Año a año» cuando el sistema acumula un fondo (`> 0`).

**Medido:**
- **Demarquía Vía A (por defecto):** aguanta hasta 2070; en **2033 (año 7)** la Caja Única ya genera **+4,3 % PIB de sobrante limpio** y reparte **163 €/mes IPC (206 € poder adq. = 824 €/mes reales en familia de 4)**; sube a **195 € (271 € poder adq.) en 2040**, **235 € (336 € poder adq.) en 2050** y **367 € (524 € poder adq. = 2.096 € reales en familia de 4) en 2070**, con deuda en **46 % (2050) → 26 % (2070)** y pensión íntegra (**2.132 € → 2.502 € IPC / 3.575 € poder adq.**).
- **Demarquía Vía B (`demarquiaPriceDeflation = 1`):** aguanta hasta 2070 con avisos durante el ajuste de precios; la deuda heredada pesa más por efecto Fisher (**69 % en 2050 → 37 % en 2070**) y reparte **59 € (2033) → 155 € (2050) → 310 €/mes (2070)** ya en euros abaratados.
- **Con supuestos de hoy (`0,4 %` prod.) + choques extremos:** aguanta hasta 2070 tanto en base (**38 % deuda**, **151 € en 2033 → 205 € / 293 € poder adq. en 2070**) como ante IA al 20 % sin recolocar a la mitad (**42 % deuda**) y vida hasta 132 años (**68 % deuda**), gracias al colchón automático de la Caja Única.

## 2.0.0 · Reglas canónicas v1.5 de Demarquía, deuda de apertura común y Escalón 1 guardado (2/12/2026)

**Motivo:** cierre de la Mesa 004 (Pep, 2/12/2026): que ningún simulador del ecosistema contradiga a otro. Pensiones Lab usaba el «Escalón 1 parcial» de la 1.113 y Transición 2026–2070 las reglas canónicas de la Mesa 003.

**Qué cambia:**
- **Módulo de reglas (`src/shared/demarquia-canon.js`).** Es puro y lleva las reglas de Transición v1.5:
  - una sola partición al 50 % sobre la renta neta por encima de 10.000 € por perceptor y sobre todo el excedente neto, con la amortización exenta (18 % → 24 % del PIB);
  - AU50 hasta el 94 % y el IUT en el resto (Modo Isla del 6 % en madurez);
  - piloto 2027–2029 con los impuestos de hoy en la parte fuera de AU50;
  - RUAC/Ox desde 2030, y los costes de la reforma (FSR e inversión de transición);
  - deuda primero (todo el sobrante hasta 2029; desde 2030, 14 % de los primeros 180 mm€ y 42 % del resto);
  - regla 20 + 5.
- **Paridad (`tests/transicion-parity.test.mjs`).** Con el mundo de Transición (fichero `tests/fixtures/transicion-v1.5-caja.json`, de `scripts/paridad-transicion.mjs`), el módulo devuelve su caja de los 45 años: ingresos, déficit, deuda pagada, dividendo, complementos y deuda, a 1e-9.
- **Demarquía en el motor (`demarquiaRules: 1` en el paquete).** Las reglas operan sobre las cohortes, el empleo y el PIB de Pensiones Lab.
  - Desde 2030 no hay cotizaciones ni derechos nuevos: los años cotizados hasta 2029 se respetan a prorrata.
  - Cada pensión anterior a 2030 se paga como complemento sobre el Dividendo del año anterior (`R`, sin circularidad): factor × máx(0, pensión − Dividendo).
  - El reloj empieza en máx(2030, año de acceso). `pensionClock: 1` usa el calendario fijo de Transición.
  - Las otras pensiones: ninguna alta desde 2030 y el mismo complemento con la media de 2026 por pensión (`R`).
  - La Caja Única reserva las pensiones enteras por su factor, paga deuda y reparte el resto a todos desde que nacen. Unas pasadas más dejan el saldo en la deuda pagada (el interés del año depende de cómo se financia).
  - Sin hucha: la retención (`commonFundReinvest`) solo existe en el Escalón 1.
- **Deuda de apertura (`data/current-spain-v9.js`, calibración `es-current-2026-12-02-v9`).** Los cinco sistemas abren el 1/1/2026 con el cierre de 2025 de Eurostat, 1.698.355 M€ (`O`), más el déficit de 2026 de la apertura, contado una vez: 42.876 M€ (`R`). La fila de 2026 lleva 1.741.231 M€.
  - Contraste: 1.743.967 M€ del Banco de España a 31/7/2026 (la apertura hasta la 1.113) y 1.767.000 M€ en septiembre de 2026.
  - Los escenarios, enlaces y ficheros de la base v8 siguen abriendo (`READABLE_CALIBRATIONS`). Las claves del navegador conservan su nombre (`STORAGE_CALIBRATION`), así que no se pierde nada guardado.
- **AEVS fuera de la deuda pública por defecto (`housingInPDE: 0`).** Dentro es el escenario prudente, a un clic.
- **Cesta de poder adquisitivo (`priceBasket`).** 1: Raíces · Solo España 2022, vía 2 (−38,6 %, por defecto). 2: Transición (−53 % institucional + tecnología). 0: los escalones de la 1.111. No cambia las cuentas salvo con la Vía B.
- **Perfiles en «Guardados → Propuestas».** «Demarquía · Escalón 1 parcial (sin reforma fiscal)» es el paquete de la 1.113. «Demarquía · Mundo Transición (aproximado)» son las reglas con el crecimiento de Transición (+1,84 % de productividad, PIB ×3,88), su calendario y su cesta.
- **Estado guardado 43.** Un Demarquía guardado antes sigue siendo el Escalón 1 (`demarquiaRules 0`, cesta 0), y su AEVS sigue dentro de la deuda salvo que eligiera otra cosa.
- **`demarquia.html` reescrita.** Explica las reglas, qué viene de las reglas y qué del mundo, el año a año, la regla 20 + 5, la comparación y cómo romperlo. Sus cifras se miden con `tests/helpers/demarquia-figures.mjs` y se escriben con `scripts/demarquia-page-figures.mjs`.
- **Referencias del motor.** La metodología pasa a `common-fund-2.0.0`, por la apertura. La referencia es `engine-reference-2.0.0.json` y se regenera con `scripts/engine-reference.mjs`.
- **Pruebas que fallaban desde antes de la 2.0.0, arregladas.** Dos de AU50 (rampa de 15 años desde la 1.111 y 2030 sin dividendo) y la de «Falta», columna retirada en la 1.113.

**Medido (valores de partida, euros de 2026):**
- **Reglas canónicas en el mundo de Pensiones Lab** (PIB ×1,874):
  - recaudan el 39,0 % del PIB en 2036 (Transición, el 39,6 %);
  - déficit hasta 2049 y primer Dividendo en 2050: 19 €/mes, y 434 € en 2070 (708 € con la cesta de Raíces);
  - la deuda baja al 16 % del PIB en 2070.
- **El semáforo dice «Se rompe en 2054», por la pensión, no por la deuda.** Ese año la pensión media (complemento + Dividendo) cae por debajo del 40 % del salario medio (OIT): la regla 20 + 5 apaga los complementos antes de que el Dividendo los sustituya. Una pensión de 1.951 € cobrada antes de 2030 da 1.951 € en 2049, 1.016 € en 2052 y 206 € (solo el Dividendo) en 2056.
- **Reglas frente a mundo, Dividendo de 2070:**

  | | €/mes | |
  |---|---:|---|
  | Escalón 1 | 367 | |
  | Reglas canónicas | 434 | ×1,2 por las reglas |
  | Con el crecimiento de Transición | 1.635 | ×3,8 por el crecimiento |
  | Transición | 3.981 | ×2,4 por el resto de su mundo |

  Lo principal del resto: Transición deja los servicios públicos fijos en euros (del 28,9 % al 6,1 % del PIB). Pensiones Lab los hace crecer con el PIB y el envejecimiento (26,6 % en 2070).
  - El cierre de la Mesa esperaba unos ×4,1 de las reglas y ×2,6 del mundo. Medido, las reglas dan ×1,2: lo esencial lo da el mundo.
- **Mundo Transición (aproximado):** deuda 0 € en 2057, pero «Se rompe en 2051» por la pensión (calendario fijo).
- **Variantes:**

  | Variante | Semáforo | Otra cifra |
  |---|---|---|
  | Con los supuestos de hoy | Se rompe en 2056 | Deuda del 76 % en 2070 |
  | AEVS dentro de la deuda | Se rompe en 2054 | Deuda del 20 % en 2070 |
  | Calendario fijo | Se rompe en 2051 | Dividendo de 740 € en 2070 |
  | Vía B | Se rompe en 2030 | Deuda del 203 % en 2050 |

- **El Escalón 1 aguanta hasta 2070** en este mundo (deuda del 26 %). Conserva los impuestos de hoy (en torno al 45 % del PIB) y las pensiones enteras sobre un suelo de 1.100 €.

**Pruebas:** `tests/transicion-parity.test.mjs`, `tests/demarquia-page-1109.test.mjs`, `tests/au50-1107.test.mjs`, `tests/demarquia-system.test.mjs`, `tests/demarquia-levers.test.mjs`, `tests/console-1110.test.mjs`, `tests/review-11101.test.mjs`, `tests/engine-reference.test.mjs` y `tests/engine-identity.test.mjs`.

## 2.1.0 · Demarquía: la transición con palancas y la pensión contada aparte (3/12/2026)

Decisiones de Pep del 3 de diciembre de 2026, tras revisar la consola.

- **La pensión deja de compararse con el salario desde la reforma** (`src/sustainability.js`, `pensionToWage`).
  - Con las reglas canónicas, desde el año de la reforma no hay cotizaciones ni derechos nuevos. Las pensiones ganadas antes se pagan mientras dura su reloj.
  - Quien agota el reloj deja de ser pensionista. Vive del Dividendo y de lo que gane, como cualquier otra persona.
  - Además, la medida anterior comparaba lo que cobra limpio el pensionista con el salario bruto, antes de que el trabajador ponga su mitad. Daba «Se rompe en 2054».
  - El semáforo de Demarquía ya no puede romperse por la pensión. Con los valores de partida dice «Aguanta hasta 2070».
- **La tabla cuenta dos grupos** (`canonPensioners` en cada año; columnas «Con pensión», «Su pensión» y «Solo dividendo» en la consola).
  - En 2060: 12,28 millones con pensión (1.114 €/mes de media, además del Dividendo) y 1,46 millones solo con Dividendo (281 €/mes; 458 € en poder de compra).
  - En 2070: 11,87 millones con 620 €/mes y 1,89 millones solo con Dividendo (435 €/mes; 708 €).
- **Diecisiete palancas nuevas** (`CANON_K` en `src/shared/demarquia-canon.js`; `canonK` en `src/shared/demarquia-levers.js`), todas con el valor de la v1.5 por defecto:
  - calendario: año del piloto y año de la reforma;
  - adopción: año central, rapidez y parte que se queda fuera;
  - reloj de pensiones: años a pensión entera y años de bajada;
  - reparto: mínimo exento y las dos partes del sobrante que pagan deuda;
  - precios (solo con la cesta de Transición): ritmo de las máquinas, bajada por tecnología y energía;
  - costes: desgaste de equipos exento, fondo de siniestros, inversión de arranque y renta de bienes comunes.
- **La paridad con Transición no cambia:** sin parámetros, las reglas dan lo mismo que antes (`tests/transicion-parity.test.mjs`).
- **Palancas que pasan a «sin efecto» con las reglas canónicas:** aportación pública al fondo, años de las otras pensiones, «Vía B» y la caída de precios anterior a la cesta. Siguen actuando en el «Escalón 1 parcial».
- **Lo que no se ha hecho:**
  - No hay palanca para «la parte del producto que es beneficio»: con una sola partición al 50 %, lo que entra en el fondo no depende de cómo se reparta el producto entre sueldos y beneficios.
  - El salario medio no sube en el año de la reforma, aunque desaparezcan las cotizaciones. Raíces y Transición cuentan que el trabajador cobra el coste entero del puesto. Queda por decidir.
  - El gráfico pequeño «Pensión media, % salario medio» sigue enseñando la medida antigua.
- **Pruebas:** `tests/demarquia-canon-levers-210.test.mjs` (4) y la batería completa.

## 2.1.0 · El panel de Demarquía, en bloques y con nombres llanos (3/12/2026)

**Por qué.** Pep: «tal como está no se entiende». Eran diecinueve filas seguidas en «El sistema», todas con el prefijo «Demarquía:», con nombres de jerga («mínimo exento de la mitad», «parte del primer sobrante», «desgaste de equipos exento») y sin decir qué hace el sistema.

**Qué cambia. Solo la presentación: el motor y las claves no se tocan.**

- **Bloques con titular** (`SETTING_GROUPS` en `settings-catalog.js`, campo `group` de cada ajuste). Una línea dice primero qué es Demarquía. Después, seis bloques en el orden del cambio: cuándo cambia, cómo entran las empresas, las pensiones ya ganadas, qué entra en el fondo, lo que sobra y lo que cuesta el cambio. Cada titular lleva una frase.
- **Nombres sin prefijo y sin jerga.** «Años con la pensión entera», «Sueldo de cada persona que no se parte», «De los primeros 180.000 M€, a deuda». Las unidades dicen qué son: «año», «× lo previsto», «mil M€ al año».
- **La rapidez de entrada** sigue siendo el mismo número, pero el nombre y la ayuda lo traducen a años (0,28 ≈ 16 años entre las primeras empresas y las últimas).
- **Las tres palancas de precios pasan a «Sin efecto»** mientras la cesta no sea la de Transición (necesidad nueva `canonBasket`). Antes estaban a la vista y no movían nada.
- **Las ayudas** dejan de empezar todas por «Solo con las reglas canónicas» y dicen «lo normal» en vez de «por defecto».
- **El buscador** encuentra estas filas por «demarquía» a través del titular de su bloque.

**Sin tocar.** Las palancas del Escalón 1 parcial, que están plegadas, conservan el prefijo. La versión sigue siendo 2.1.0 porque aún no se ha publicado.

## 2.1.0 · El mismo cabecero significa lo mismo en todos los sistemas (3/12/2026)

**Por qué.** Pep: quien compara escenarios a primera vista no puede, porque datos con el mismo cabecero no son equiparables. Era cierto en tres sitios. El resumen decía «Pensión 2050 1.712 €» (media con dividendo) y la tabla «Su pensión 1.693 €» (solo el complemento). «Todos los sistemas» promediaba en Demarquía a todos los jubilados, también a los que ya no cobran pensión. Y el gráfico pequeño seguía midiendo la pensión contra el salario.

**Regla.** «Pensión» es, en todos los sistemas, lo que cobra de media al mes quien tiene pensión de jubilación, en euros de 2026. En Demarquía entera es el complemento de quien sigue dentro de sus años más el dividendo, que cobra como cualquiera. Quien ha agotado sus años no es pensionista: va en «Sin pensión». (`pensionerMonthly`, `pensionersOf`, `withoutPensionOf` en `consola.js`.)

**Qué cambia. Solo la presentación.**

- **Tabla año a año.** Primero las columnas comunes, con el mismo nombre en cualquier sistema: Deuda, Déficit, Pensionistas, Pensión, En poder de compra, Gasto en pensiones. Después, sombreadas, las propias: «Pensión / salario» y «Fondo» en los sistemas de pensiones; «Sin pensión», «Dividendo de cada persona», su poder de compra y «Sobrante caja» en Demarquía.
- **Resumen del año.** Mismo orden y la misma cifra de pensión que la tabla.
- **«Todos los sistemas».** Mismas medidas y mismo orden; las dos deudas van juntas. «Pensión / salario» sale «—» en Demarquía entera.
- **Gráficos.** Con Demarquía entera, «Pensión media, % salario medio» pasa a «Pensión media, €/mes», con la línea discontinua de las reglas de hoy en la misma unidad.
- **Leyenda.** Dice qué son las columnas en blanco y las sombreadas.

## 2.1.0 · La bajada de precios y el PIB: palanca devuelta a la vista (3/12/2026)

**Por qué.** Pep: «una bajada de precios supone una bajada de PIB». Al comprobarlo salió un fallo de la 2.1.0: la palanca que lleva la bajada de precios al PIB y a la deuda (`demarquiaPriceDeflation`, «Vía B») estaba plegada como «sin efecto» con Demarquía entera. **Sí actúa.** Medido: la deuda de 2050 pasa del 67 % al 203 % del PIB y el veredicto de «Aguanta hasta 2070» a «Se rompe en 2030».

**Qué cambia.** La palanca vuelve a la vista, en el bloque «Demarquía · 7. Precios», con nombre llano («La bajada de precios baja también el PIB y pesa en la deuda») y ayuda reescrita. Las otras tres plegadas en la 2.1.0 se han vuelto a medir y no mueven nada.

**Sin decidir (de Pep).** El valor de partida sigue apagado: el escenario cuenta la ganancia de los precios más bajos en el poder de compra, pero no su coste en el PIB y en la deuda. Encenderlo por defecto cambia el veredicto, las cifras de `demarquia.html` y los textos del portal, que dicen «Aguanta».

## 2.1.0 · Varas sin PIB, datos en millones y cuadro de columnas (3/12/2026)

**Por qué.** Pep: el PIB ya no sirve para comparar. Se creó para economías con los mismos mecanismos; aquí cambia de tamaño con los precios y «% del PIB» no significa lo mismo con impuestos que con la mitad común. Pidió además los datos limpios en millones y poder añadir o quitar columnas.

**Qué cambia. Solo la presentación de la consola; el motor no se toca.**

- **Varas contra lo que entra en la caja común** (`debtYears`, `interestPer100`, `spendingPer100` en `consola.js`): deuda en años de ingresos, intereses y gasto por cada 100 € que entran.
- **Datos limpios en millones de euros de 2026:** deuda, ingresos, déficit; y, a elegir, gasto, intereses, pensiones y PIB.
- **Cuadro «Columnas»** junto a las pestañas de la tabla: una casilla por columna, con las comunes primero y las propias del sistema después. Se recuerda en el navegador (`pensiones-lab3-console-columns`) y tiene un botón «Las de partida».
- **De partida, sin PIB.** «Deuda % PIB», «Déficit % PIB», «Gasto en pensiones % PIB» y «PIB, M€» siguen en el cuadro, apagadas. A elegir también: salario medio en poder de compra y trabajadores por pensionista.
- **Resumen del año y «Todos los sistemas»** usan las mismas varas; el sobrante de caja va en millones.

**Sin decidir (de Pep).** El veredicto «Aguanta / Se rompe» sigue con la regla anterior, que usa umbrales sobre el PIB; los límites en rojo también. La bajada de precios sigue sin pesar en la deuda de partida. Las exportaciones (CSV, Excel, informe) no han cambiado.

## 2.1.1 · Mesa 006, tarea 6.1a: cierre limpio sin cambiar resultados (3/12/2026)

**De dónde viene.** Acta de cierre de la Mesa 006 (Obsidian, `Mesa/006_…/99_Cierre.md`). Deuda/PIB queda retirada como vara principal. Esta versión consolida lo hecho el 3/12 y deja coherente lo que se enseña. **El motor no cambia: mismas referencias y misma metodología (`common-fund-2.1.0`).**

- **Sin rojo prestado.** Las celdas de «años de ingresos» (resumen del año y «Todos los sistemas») ya no se pintan con el límite de Deuda/PIB. Hallazgo de GPT en la Ronda 1. Van sin color hasta el límite nuevo de la 2.2.
- **La palanca de precios, apagada y rotulada.** Pasa a llamarse «Prueba pesimista: bajan todos los precios y la deuda antigua pesa más». La ayuda dice qué es real (la deuda emitida está en euros fijos) y los cuatro efectos que exageran el golpe.
- **Aviso en el poder de compra.** En las ayudas de las columnas y en el aviso de Demarquía: vale para la cesta de Raíces o de Transición; aún no sale de las cuentas internas del escenario.
- **Gráficos pequeños con las varas de la tabla:** deuda en años de ingresos, gasto por 100 € que entran e intereses por 100 € que entran.
- **Exportaciones.** Cuatro series nuevas en el CSV y su diccionario: `deuda_anios_ingresos`, `intereses_por_100_ingresos`, `gasto_por_100_ingresos` y `necesidad_bruta_por_100_ingresos`. El informe añade dos columnas (deuda en años de ingresos e intereses por 100 €). El Excel ya traía intereses sobre ingresos.

**Queda para la 2.2.0 (tarea 6.1b).** El semáforo y las celdas calientes sin PIB, y los cuatro ajustes del motor en Demarquía.

## 2.2.0 · Mesa 006, tarea 6.1b: veredicto común sin PIB y cuatro ajustes del motor en Demarquía (4/12/2026)

**De dónde viene.** Acta de cierre de la Mesa 006 (`Mesa/006_…/99_Cierre.md`), decisiones de Pep. Un único recálculo. Metodología `common-fund-2.2.0`.

### El veredicto

- **Regla (`src/shared/cash-stress.js`).** Un sistema **se rompe** el primero de **3 años seguidos** con los intereses por encima de **9 € por cada 100 € que entran** en la caja común y la deuda, medida en años de ingresos, subiendo cada año. Las dos varas son euros del mismo año: no dependen del PIB ni del nivel de precios.
- **Anclaje (O).** IGAE S.13, 1995–2025: dentro del euro España solo pasó de 9 € en 2013 (9,22) y 2014 (9,06).
- **Avisos.** «Aguanta, con avisos» cuando algún año los intereses pasan de 9 con la deuda bajando, o cuando la necesidad bruta de financiación pasa de 40 € por cada 100 € que entran. Ese 40 es un supuesto mío, no del acta: solo avisa, no rompe.
- **Segunda vara a la vista.** «Por financiar, por 100 € que entran»: déficit más deuda que vence. En la tabla, el resumen y «Todos los sistemas».
- **La regla europea queda debajo.** El índice S0 se sigue calculando y se enseña como «Regla europea (con PIB)»; ya no decide. Sus ajustes de «La vara de medir» llevan ese nombre.
- **Celdas rojas.** Intereses por encima de 9 € por cada 100. Los límites propios del lector y el 3 % de déficit siguen como estaban.
- **Dónde se inyecta.** En `summarizeCollapseMilestones`: el camino de riesgo conserva de S0 el índice, los indicadores y sus valores, y toma del nuevo criterio el nivel y las rachas. Rescate, quita e impago siguen la regla nueva.

**Años de rotura, medidos:**

| Sistema, de partida | S0 (antes) | Regla nueva |
| --- | ---: | ---: |
| Reparto | 2042 | 2043 |
| Cuentas nocionales | 2045 | 2044 |
| Mixto progresivo | 2040 | 2040 |
| Mixto con ahorro propio | 2040 | 2040 |
| Demarquía | aguanta | aguanta |

**Fuera de esos cinco el cambio es mayor, y hay que saberlo:**

| Escenario | S0 (antes) | Regla nueva |
| --- | ---: | ---: |
| Demarquía con los supuestos de hoy | aguanta | **2043** |
| La misma, con choque de IA | 2042 | 2036 |
| La misma, con más longevidad | 2042 | 2038 |
| Reparto con más longevidad | 2040 | 2042 |
| Experimento desde 1985 | 2069 | **2051** |

«Demarquía con los supuestos de hoy» pasa de 9 € en 2043, llega a 10,7 en 2050 con la deuda subiendo, y después baja a 7,3 en 2070. La regla dice «se rompe» aunque luego se recupere. El experimento de 1985 lleva los intereses por encima de 9 desde el principio; mientras su deuda baja solo avisa, y rompe cuando vuelve a subir. `demarquia.html` lo dice así.

### Los cuatro ajustes del motor, solo con las reglas canónicas de Demarquía

1. **(i) Tipo de la deuda nueva** (`model-current-v10.js`, `annualConfig`). Cuando la inflación del escenario no es la de partida, se conserva el tipo real y el nominal sigue a esa inflación, nunca por debajo de cero. Antes conservaba el nominal de un mundo al 2 % y daba tipos reales del 10–13 %.
2. **(ii) Prima de riesgo** (`current-fiscal-v13.js`). Lee los intereses por cada 100 € de ingresos del año anterior, puestos en la escala del umbral de la prima: 9 € equivale a su umbral. Por debajo de 9 no hay prima.
3. **(iii) Ahorro administrativo y enseñanza híbrida** (`current-simulation-core-v10.js`). Salen del multiplicador de recortes: liberar recursos no es retirar demanda.
4. **(iv) Pensiones ganadas antes de la reforma** (`current-policy-v2.js`). Regla canónica de Pep: conservan el 100 % de su poder de compra, suban o bajen los precios dentro de las cuentas. Solo actúa con la prueba pesimista encendida. Casilla nueva, apagada: «Congelar euros nominales aunque bajen los precios (suelo legal antiguo)» (`canonPensionNominalFloor`).

**Qué mueven.**

- **Reparto, nocionales y mixtos: ni una cifra** (`tests/fixtures/engine-reference-2.2.0.json` tiene los mismos números que la 2.1.0).
- **Demarquía de partida:** poco. La deuda de 2070 pasa del 15,7 % al 15,3 % del PIB.
- **Prueba pesimista de precios:** de «Se rompe en 2030» y 203 % de deuda en 2050 a «Aguanta, con avisos» y 94 %. En años de ingresos: 2,35 en 2050 frente a 1,66 sin la prueba.
- **El suelo nominal antiguo**, con la prueba encendida, cuesta 1.242 mm€ acumulados hasta 2070 y baja el dividendo de 2070 de 396 a 353 €/mes.

### Lo que no hace esta versión

- **El escalón de un año de la cesta** (−9 % en 2030) sigue ahí; no era uno de los cuatro ajustes.
- **El poder de compra** sigue sin salir de las cuentas del escenario. Es del motor 3.0.
- **La prima de crisis opcional** (`stressPremium`) y el multiplicador «con riesgo alto» siguen leyendo S0: son del motor de los otros sistemas y no se han tocado para no mover sus cifras.
- **Las recetas de la guía** (`GUIDE_MIN_RECIPES`) no se han vuelto a calibrar con la regla nueva.

## 2.2.1 · Mesa 007: las cinco palancas mudas y la primera capa de I10 (4/12/2026)

**De dónde viene.** Acta de cierre de la Mesa 007 (`Mesa/007_…/99_Cierre.md`), paso `2.2.1`. Es un error mío de la 2.1.0: el panel enseñaba diecisiete palancas de la transición canónica y el motor solo leía doce.

**El fallo.** `K_KEYS` (`src/shared/demarquia-levers.js`) lleva de la configuración a los parámetros canónicos. Le faltaban cinco claves: `canonFsrMm` (fondo para siniestros), `canonCcfEnd` (reposición de máquinas que no se parte) y las tres de la cesta de precios de Transición (`canonAiSpeed`, `canonTechDrop`, `canonEnergy`). Movidas a su extremo, la deuda de 2070 no cambiaba: 510,140 mm€.

**El arreglo.** Las cinco entran en `K_KEYS`. En sus valores de partida son los de `CANON_K`, así que **el escenario de partida no cambia ni una cifra** y la metodología sigue siendo `common-fund-2.2.0`. La caché de resultados se renueva sola con la versión de la aplicación.

**Qué hacen ahora, movidas.**

- **Fondo para siniestros:** cuesta lo que dice. Con 60 mm€ al año en vez de 24, la deuda de 2070 sube más de 100 mm€.
- **Reposición de máquinas que no se parte:** con el 30 % en vez del 24 %, en 2060 entran más de 30 mm€ menos en la caja.
- **Las tres de precios:** mueven la cesta de Transición, y solo esa. Con la cesta de partida siguen en «Sin efecto con tu escenario», como ya decía su ayuda.

**La prueba (`tests/i10-levers-221.test.mjs`). I10, primera capa: ninguna palanca a la vista puede ser muda.**

- Toda palanca de los bloques propios de Demarquía en el catálogo, movida con su decisión tomada, cambia lo que dan las reglas canónicas: los parámetros y cada regla pura que se alimenta de ellos. Corre sin cohortes.
- Toda palanca canónica del catálogo está en `K_KEYS`, y toda clave de `K_KEYS` es una palanca a la vista.
- Los dos interruptores que el motor lee por sí mismo (`demarquiaPriceDeflation`, `canonPensionNominalFloor`) van en una lista con la prueba que los mueve.
- Con cohortes, solo las dos palancas de las cinco que mueven dinero.

**Lo que esta capa no cubre.** Las palancas de Demarquía que viven fuera de sus bloques (ahorro de la Administración, enseñanza, vivienda) tienen sus pruebas de siempre. Las capas con el mundo grabado y con el motor llegan con el paso `3.0-c`.

## 3.0-a · Mesa 007: contrato de la fila, dividendo fuera del gasto, mismo mundo de partida y las cuatro varas (4/12/2026)

**De dónde viene.** Acta de cierre de la Mesa 007 (`Mesa/007_…/99_Cierre.md`), paso `3.0-a`. Decisión 1A de Pep y acuerdos 4 y 6. Versión `3.0.0-a`, metodología `common-fund-3.0-a`, estado guardado 44. Es el primer paso del motor 3.0: todavía no cambia las reglas de Demarquía.

### 1. El mismo mundo de partida para los cinco sistemas (decisión 1A de Pep)

- **Qué cambia.** `productivityHistoric` pasa a 0 de partida: los cinco sistemas corren con la productividad del Ageing Report. Demarquía deja de traer un mundo propio: su paquete ya no lleva `productivityHistoric` ni `realReturn` (`DEMARQUIA_WORLD` y `hasDemarquiaWorld` desaparecen). Termina la excepción de la 1.106.
- **La palanca, a la vista.** «Estancamiento español: productividad y salarios como desde 1995 (+0,4 % al año)», en «El mundo», nivel básico. La consola dice siempre en qué mundo está, en la franja del veredicto y en «Todos los sistemas».
- **El 4,5 % de rentabilidad** no movía nada en las reglas canónicas, que no tienen fondo invertido: la deuda de Demarquía en 2070 es la misma, 510,14 mm€. El Escalón 1 lo conserva como suyo, porque su fondo sí lo ganaba.
- **Qué mueve, medido con el motor:**

| Sistema, de partida | Estancamiento español (antes) | Mundo común (ahora) |
| --- | ---: | ---: |
| Reparto | se rompe en 2043 | se rompe en 2049 |
| Cuentas nocionales | 2044 | 2054 |
| Mixto progresivo | 2040 | 2043 |
| Mixto con ahorro propio | 2040 | 2043 |
| Demarquía | 2043 (era «con los supuestos de hoy») | aguanta |

- **Escenarios guardados (estado 44).** Como en la 1.98, todo escenario guardado antes pasa al valor de partida nuevo: un 1 guardado antes del 44 no se distingue del valor de partida de entonces. Desde el 44, un 1 es una elección y se conserva. **Es criterio mío, siguiendo el precedente del autor; la alternativa es que los guardados conserven el estancamiento.** La migración en copia que pide el acta llega con el paso `3.0-e`.
- **La propuesta guardada** «Demarquía con los supuestos de hoy» pasa a llamarse «Demarquía con la productividad de España»: es el paquete con la palanca encendida.

### 2. El dividendo sale del gasto público

- **Clave propia.** `citizenDividend` (lo que reparte la caja en el año) y `dividendPerPerson` (lo que recibe cada persona), en todos los sistemas; 0 donde no hay.
- **Cómo.** El paso fiscal recibe el dividendo como parte señalada del desembolso (`citizenDividend` en sus opciones). El saldo y la deuda lo cuentan como antes; `otherPrimarySpending` y `totalPublicSpending` ya no lo llevan.
- **Identidad nueva:** `stateBalance = totalPublicRevenue − totalPublicSpending − citizenDividend`. La comprueban los lectores (`fiscal-display-v8/v9`, `money-flow`), `tests/helpers/ledger.mjs` y el contrato de la fila.
- **Qué se ve.** En Demarquía, el gasto por cada 100 € que entran en 2070 pasa de 93,7 a 73,3. La deuda no cambia ni un euro.
- **La regla europea (S0)** sigue leyendo todo lo que la caja paga, dividendo incluido, para no mover su lectura.
- **En el Escalón 1** el dividendo de la caja es lo que la caja reparte; lo que guarda en su fondo sigue siendo gasto.

### 3. El contrato de la fila anual (`src/shared/year-row.js`)

- **Una lista de 49 claves comunes** con su unidad, las mismas en los cinco sistemas. Las claves de hoy se quedan planas y con su valor contable. Lo propio de un sistema (`canon`, `commonFund`, `housing`…) viaja aparte.
- **`yearRowFailures(fila)`** dice lo que falta o no cuadra. `tests/yardsticks-30a.test.mjs` la pasa a cada año de los cinco sistemas (I12).
- **Tres claves nuevas del trabajo**, por ocupado y año, en euros de 2026: `employeeContribution`, `labourIncomeTax` y `netLabourIncome`.
  - Con las reglas de hoy: salario menos la cotización del trabajador y la parte del IRPF que recae en sueldos (`R`: el 64,49 % del IRPF, AEAT 2025).
  - Con las reglas canónicas de Demarquía, desde la reforma: lo que queda tras partir la mitad por encima del mínimo. En los años de prueba se mezclan según la parte reformada.
- **Lo que el contrato aún no lleva:** población, cesta que responde a los impuestos, horas por ocupado como serie y perfiles por persona. Llegan con la caja nueva (`3.0-d`).

### 4. Las cuatro varas sin PIB, en los cinco sistemas (`src/shared/yardsticks.js`)

Son funciones de la fila; no se guardan en ella. Están en la tabla por años, en «Columnas», en «Todos los sistemas» y en las series que se exportan.

- **Vara 1 · Tensión de caja:** la de la 2.2.0, con el gasto ya sin dividendo.
- **Vara 2 · Cestas en dinero al mes.** Una cesta son 936,10 € de 2026: lo que gasta en dinero una persona al mes (`R` sobre `O`: EPF 2025, tabla 73778, 10.853,30 € al año; a 2026 con el 3,5 % provisional).
  - Sueldo medio: lo que queda del sueldo más el dividendo.
  - Pensionista: la pensión media tras su IRPF (`R`: 10,40 %, AEAT 2025). Con las reglas canónicas, quien sigue en sus años de pensión, con el dividendo.
  - Sin sueldo ni pensión: el dividendo; donde no lo hay, la pensión no contributiva de hoy (750,62 € al mes, `R`), marcada con `*` porque tiene condiciones. (Desde la 3.0-a1: también donde el dividendo es menor que esa pensión y siguen las reglas de hoy, como en el Escalón 1.)
- **Vara 3 · Horas por cesta.** De un sueldo medio (con 1.632,6 horas al año, `R` sobre `O`, Contabilidad Nacional 2025, tabla 67202) y del país (lo producido por hora, sin el 15,34 % de reposición).
- **Vara 4 · De cada 100 € de precio**, cinco partes que suman 100. Parte del reparto de 2022 de Raíces (40,97 · 28,88 · 27,40 · 2,75; `scripts/yardstick-price-split.mjs` lo reproduce) y mueve la parte de la caja con lo que la caja toma cada año de lo producido (`S`: lo que toma la caja va al precio). Lo que vuelve como dividendo va aparte.

**Lo que dicen, en el mundo común (motor, 2070):**

| | Sin sueldo ni pensión | Pensionista | Sueldo medio | Horas de un sueldo medio por cesta | De cada 100 € de precio |
| --- | ---: | ---: | ---: | ---: | --- |
| Reparto | 0,80 * | 2,46 | 3,63 | 37 | 41 · 29 · 28 · 0 · 3 |
| Demarquía | 0,46 | 1,13 | 3,88 | 40 | 42 · 29 · 21 · 5 · 3 |

Sin el dividendo, el sueldo medio de Demarquía compra menos cestas que el de Reparto: la mitad que se parte es más que la cuña de hoy. Las horas del país por cesta son las mismas en los dos, 12,5: el mundo es el mismo.

### Datos provisionales

`data/yardsticks-2026.js` reúne lo que las varas necesitan y el motor no llevaba. Es provisional: lo sustituyen los paquetes oficiales del paso `3.0-b`. La prueba comprueba contra los datos del propio repositorio las cifras que salen de ellos (IRPF de sueldos y pensiones, pensión no contributiva).

### Lo que no hace este paso

- **La cesta es fija** (936,10 € de 2026). Subir el IVA en Reparto todavía no la encarece. Llega con las capas del motor 3.0.
- **La vara 4 no separa la reposición del importado**, porque Raíces la disuelve en la cadena. Llega con el paquete de contenidos de `3.0-b`.
- **El mínimo sigue en 10.000 €, el ahorro de la Administración en el 4,2 % y lo que no se parte en el 18 → 24 %.** Las decisiones 2 y 3 de Pep y el 19,31 % entran con la caja nueva.
- **Antes del arranque sigue sin correr Reparto exacto** (paso `3.0-d0`).
- **La prima de crisis opcional** (`stressPremium`) sigue leyendo la regla europea y el veredicto la regla de caja. En el mundo común se separan un año: la prima dura un año más que el rescate que cuenta el veredicto. Con el estancamiento español coincidían. Queda anotado; no se ha tocado el motor.
- **Las recetas de la guía** (`GUIDE_MIN_RECIPES`) se calibraron con el estancamiento español. No se han movido: son elección del autor.
- **Los trenes y el flujo de dinero** del laboratorio sencillo cuadran con el dividendo, pero aún no lo dibujan como partida propia.

## 3.0-a1 · Mesa 007: flecos de la 2.2.1 y la 3.0-a, paquetes oficiales y producción por habitante (4/12/2026)

**De dónde viene.** Respuesta de Pep a la 3.0-a, las auditorías de Gemini (`3_0_a_Auditoria_Gemini.md`) y de GPT (`3_0_c0_Contrato_y_Invariantes_GPT.md`, §4), los paquetes `3.0-b` y la adenda de Pep al acta (`99_Cierre.md` §1.5). Versión `3.0.0-a1`, metodología `common-fund-3.0-a1`. El estado guardado sigue en 44.

### 1. Los escenarios guardados conservan su mundo (decisión de Pep)

- **Qué cambia.** Un escenario, enlace o archivo guardado antes del estado 44 conserva el mundo con que se guardó. Ni sus cifras ni su año de ruptura se mueven a espaldas de quien lo guardó. Sustituye a mi criterio de la 3.0-a, que los pasaba todos al mundo europeo.
- **Cómo.** `keepSavedWorld` en `src/risk-state-migration.js`: si el guardado traía la palanca, se queda con su valor. Si no la traía, tenía el valor de partida de su día, el estancamiento español.
- **Los enlaces** solo llevan lo que difería del punto de partida de su día. Un enlace anterior al 44 sin la palanca se abre con el estancamiento (`linkSettingsForStateVersion`, `src/shared/share-link.js`). Vale también para los enlaces más antiguos, que no dicen su versión.
- **Un archivo de series** exportado antes de la 3.0 con el escenario de partida no nombra ningún ajuste. Se importa con el estancamiento y lo dice.
- **De paso, la vivienda pública de los enlaces anteriores al estado 43** vuelve a abrirse dentro de las cuentas del Estado, como se creó. Se perdía desde la 2.0.0.
- **El navegador que vuelve.** El escenario abierto de un navegador anterior al 44 conserva su mundo si el lector cambió algo. Si es un sistema de partida sin tocar, no es algo guardado: arranca en el mundo común, como una sesión nueva (`untouchedStartToCommonWorld`). **Es lectura mía de la frase de Pep; si prefiere que tampoco se mueva, es una línea.**
- **Lo nuevo** arranca en el mundo común europeo: sesiones nuevas, «Reglas de hoy» y los cinco sistemas de partida.
- **La migración en copia** del acta (§2.7) sigue pendiente para el paso `3.0-e`.

### 2. El ritmo al que bajan los precios ya no mueve la adopción de AU50 (auditoría de GPT)

- **El fallo de la 2.2.1.** Al cablear `canonAiSpeed` lo llevé al parámetro `aiSpeed`, que también lee la curva de adopción de AU50. Con la cesta 1, mover el ritmo de 1 a 1,35 no cambiaba ningún precio, pero la cuota AU50 de 2040 pasaba del 62,0 % al 72,9 %. AU50 recaudaba 84 mm€ más e IUT 84 mm€ menos.
- **El arreglo.** La palanca alimenta un parámetro propio, `priceAiSpeed`, que solo lee la cesta de Transición (`dropTechAt`). La adopción conserva su ritmo.
- **La prueba** (`tests/i10-levers-221.test.mjs`): con las cestas 1 y 2, mover el ritmo deja iguales la cuota AU50, lo que recaudan AU50 e IUT, los ingresos y la deuda. Con la cesta 2, el índice de 2050 pasa de 0,284394705 a 0,256698913, el oráculo de la auditoría.

### 3. Los dos ajustes de la auditoría de Gemini

- **A · La cotización del trabajador se apaga con la reforma.** `employeeContribution` daba 855 € al año en 2040 con las reglas canónicas. Ahora es 0, como el IRPF. En los años de prueba cuenta la parte que sigue con las reglas de hoy (`src/shared/year-row.js`).
- **B · Sin sueldo ni pensión.** La pensión no contributiva sigue mientras siguen las reglas de hoy: en los años de prueba y en «Demarquía sin su paquete». Se muestra con `*` hasta que el dividendo la supere. Antes salía 0,00 sin `*`. Desde la reforma nadie entra en ella: se muestra el dividendo, aunque todavía sea 0 (`src/shared/yardsticks.js`).

### 4. Los paquetes oficiales del paso 3.0-b sustituyen a los datos provisionales

- **Dónde están.** `data/paquetes-3-0/`: los cinco módulos de Gemini, copiados byte a byte, con su `LEEME.md`. `.gitattributes` impide que git les cambie los finales de línea.
- **Comprobado antes de copiar:** las cinco huellas SHA-256 coinciden con las del acta y sus 11 pruebas pasan.
- **`data/yardsticks-2026.js`** deja de ser provisional. Lleva una docena de cifras de los paquetes, para que el navegador no cargue los cinco módulos. `tests/packages-30b.test.mjs` las compara una a una con los paquetes y comprueba las cinco huellas.
- **Qué se mueve en las varas:**
  - Horas de un año de trabajo: 1.632,59 (antes 1.632,6).
  - De cada 100 € de precio hoy: 34,91 de trabajo y beneficio netos · 35,83 de costes materiales e importados (10,87 de amortización y 24,97 de importado) · 25,09 de caja · 0 de dividendo · 4,17 de intermediarios. Antes: 40,97 · 28,88 · 27,40 · 0 · 2,75. La diferencia es la inversa abierta, que separa la amortización.
- **Dos cifras no vienen de los paquetes** y siguen saliendo de datos del repositorio: la parte del IRPF que recae en sueldos (64,49 %) y la pensión no contributiva (750,62 € al mes).

### 5. Vara 3: cestas producidas por habitante al mes (adenda de Pep)

- **Qué mide.** Lo que produce el país en el año, menos la amortización que resta cualquier empresa (15,34 %, `O`), entre todos sus habitantes, de cualquier edad. No se hincha cuando trabaja menos gente.
- **Cuánto.** 2,70 cestas en 2026 y 4,81 en 2070, en el mundo común. Es igual en los cinco sistemas, porque el mundo es el mismo.
- **Las horas cambian de nombre.** «Esfuerzo humano: horas de un sueldo medio por cesta» y «Esfuerzo humano: horas trabajadas en el país por cesta». No son la productividad del país.
- **La amortización** se presenta como contabilidad ordinaria, común a los cinco sistemas. La franja 2 de la vara 4 se llama «costes materiales e importados».
- **Clave nueva en la fila:** `population`, los habitantes del año (`O`: total de Eurostat, media de los dos 1 de enero). La palanca de fecundidad la mueve. Por eso cambia la metodología; ninguna otra cifra se mueve (lo comprueba la referencia del motor, regenerada con las mismas cifras).

### Lo que he encontrado y no he tocado

- **El dividendo se reparte entre más gente de la que hay.** Desde la 1.105 el motor cuenta los habitantes a su manera: lee a los menores de 20 como su generación a los 20 años, con la migración que aún no ha llegado. Le salen 51,14 millones en 2026; Eurostat da 49,77. Son entre un 1,8 % y un 2,7 % más según el año, así que el dividendo por persona sale otro tanto más bajo. La vara 3 usa ya el total de Eurostat. Corregir el reparto mueve las cifras de Demarquía: propongo hacerlo con la caja nueva (`3.0-d`), en el mismo recálculo.
- **La automatización que no encoge lo producido** (adenda §1.5, tercer punto) no está hecha. Con la recolocación de partida (100 %) el motor no pierde producción. La pierde cuando la recolocación baja. Hay dos lecturas de la adenda y dan cifras distintas: queda como pregunta a Pep.

## 3.0-d0 · Mesa 007: antes del arranque corre Reparto exacto, gancho de pensiones en el año y módulo de Administración (4/12/2026)

**De dónde viene.** Acta de cierre de la Mesa 007, paso `3.0-d0 + adm` (acuerdo técnico 1 y decisión 3 de Pep), y el contrato de GPT (`3_0_c0_Contrato_y_Invariantes_GPT.md`, §2.4 y oráculos I4, I8 e I13). Versión `3.0.0-d0`. La metodología no cambia (`common-fund-3.0-a1`): con los ajustes de partida no se mueve ni una cifra. Lo comprueba la huella del motor, que desde ahora cubre también Demarquía.

### 1. Antes del arranque, Reparto dígito a dígito (I4)

- **El fallo.** Con las reglas canónicas y un arranque posterior a 2027 (`canonFirstYear`), los años anteriores no eran los de Reparto. Corría la rama de caja de la 1.113, el paquete empezaba en 2027 aunque las reglas empezaran en 2040, y la deuda nueva, la prima de riesgo y el multiplicador de recortes miraban si el escenario era Demarquía, no el año.
- **El arreglo, en un solo sitio.** El bucle común (`src/current-simulation-core-v10.js`) corre cada año anterior al arranque con la configuración de las reglas que se sustituyen: el mismo escenario sin fondo común y sin el paquete. Es la misma configuración con que «Todos los sistemas» enseña Reparto a quien está dentro de Demarquía. El modelo la entrega con `legacyBefore`.
- **Qué arrastra eso.** Las ocho piezas de mi Ronda 1 (§1.2) quedan fechadas a la vez: tipo de la deuda nueva, prima de riesgo, multiplicador de recortes, rama de caja 1.113, extinción de otras pensiones, cotizaciones, senda de inflación y el freno de 2023.
- **El freno de 2023.** En los años anteriores al arranque se evalúa sobre la proyección de Reparto, como en Reparto. Su recargo deja de cobrarse el año en que empiezan las reglas nuevas.
- **El paquete arranca con las reglas.** Ahorro de la Administración, enseñanza y vivienda empiezan el año del arranque (`packageStart`), no en un 2027 fijo. Con el arranque de partida, 2027, nada cambia.
- **La prueba** (`tests/i4-start-30d0.test.mjs`): con arranque en 2040, las filas de 2026 a 2039 son iguales a las de Reparto clave por clave. Lo mismo con arranque en 2034 y seis complicaciones a la vez: estancamiento español, freno en lectura estricta (que ahí legisla un recargo desde 2029), un recorte del lector, la prima de crisis, precios a la baja y sin los años de la AIReF. Y con arranque en 2028.
- **Lo que cuesta esperar, medido con el motor en el mundo común:**

| Arranque | Veredicto | Deuda en 2070 | Primer dividendo |
| --- | --- | ---: | ---: |
| 2027 (de partida) | aguanta | 510 mm€ | 2050 |
| 2032 | aguanta | 1.478 mm€ | 2056 |
| 2040 | se rompe en 2044 | 3.409 mm€ | 2066 |

Con arranque en 2032, antes de este paso salían 894 mm€: los años anteriores no eran los de Reparto y el paquete llevaba cinco años en marcha.

### 2. El gancho de pensiones en el año

- **Qué había.** El bucle paga cada pensión ganada antes de la reforma antes de llamar a la caja. Lo hace con el dividendo del año anterior. El primer año con dividendo las pensiones se pagan enteras aunque ya haya dividendo.
- **Qué hay ahora.** El bucle puede entregar a la caja la lista de esas pensiones: personas, factor del reloj e importe entero. La caja aparta la reserva, paga deuda con su regla y resuelve el dividendo `d` de ese año: población × `d` más lo que cobran las pensiones por encima de `d` es lo que queda. Devuelve al bucle lo que pagó (`canonSettlement`).
- **Apagado de partida.** Es una opción de ejecución (`runtime.pensionsInYear`), no una palanca ni un ajuste guardado. La enciende la caja nueva del paso `3.0-d`, para que haya un solo recálculo.
- **Funciones puras nuevas** en `src/shared/demarquia-canon.js`: `rightsComplements` y `dividendInYear`. Cumplen el oráculo I8 del contrato: bolsa 100, dos personas y una pensión protegida de 80 dan dividendo 20 y complemento 60; con medio reloj, 40 y 20; sin reloj, 50.
- **Un año con recorte fechado de las pensiones** sigue por el camino antiguo.
- **Qué mueve, medido** (encendido a mano, con los ajustes de partida): la deuda de 2070 pasa de 510,1 a 513,9 mm€ y el dividendo de 2070 de 435 a 439 € al mes. El primer dividendo sigue llegando en 2050, y ese año las pensiones ya se pagan sobre él: 275,1 mm€ en vez de 279,3.
- **Cierre del año:** el saldo de la caja es exactamente la deuda que paga. La prueba lo comprueba año a año, con las cuentas y el contrato de la fila.

### 3. Módulo puro de la Administración (`src/shared/administration.js`, decisión 3 de Pep, I13)

- **Qué es.** Lo que cuesta el servicio público de un año, grupo a grupo de la clasificación funcional: 69 grupos, 66 con gasto en 2025. No importa nada y no lee ficheros.
- **Una sola regla para todas las funciones.** La misma eficiencia sobre nómina (D.1) y compras (P.2) en todos los grupos. Ninguno queda blindado. La enseñanza va dentro de la división 09: no hay un segundo ahorro escolar.
- **Valor de partida provisional:** 30 % en nómina y en compras, en seis años. Sin trámites extinguidos ni coste de implantación, porque no tienen fuente todavía.
- **Preparado para el motor externo.** Una política de fuera (`adminPolicy`) sustituye a la provisional. Nunca se suma a ella.
- **Intereses y pensiones se delegan:** salen como base y no son servicio. El desempleo (24.568 M€ de 2025) se queda en el servicio, como parte señalada del resto.
- **Cuadra con la fuente** (`tests/administration-30d0.test.mjs`): gasto total 766.296 M€, nómina 181.502, compras 96.321, intereses 40.432. A rampa completa y con todo lo demás quieto, el ahorro es 83.346,9 M€ de 2025: el 4,93 % del PIB de ese año.
- **Cuadra con la apertura del motor.** Las celdas, llevadas a euros de 2026 con el puente del propio motor (× 1,055), dan su gasto de apertura: 808,44 mm€, de los que 232,36 son pensiones, 42,66 intereses y 533,43 servicios.
- **Qué pensiones se delegan** (`R`). El paquete no separa pensiones del resto de prestaciones de un grupo. Las del motor salen enteras de «edad avanzada» y «supérstites», y el resto de «enfermedad e incapacidad». Quedan como servicio el desempleo y otros 41.100 M€ de prestaciones en dinero: incapacidad temporal, familia e inclusión.

### Lo que no hace este paso

- **El módulo de Administración no está conectado al motor.** Demarquía sigue ahorrando el 4,2 % del PIB y los 4.250 € por alumno de la 1.111. El 30 % entra con la caja nueva (`3.0-d`), con su rampa en la Agenda.
- **La demanda por grupo** (`demandByGroupFrom`) admite las tres poblaciones del paquete, pero nadie le pasa todavía la senda de cada una.
- **«No arranca»** no existe aún como opción: el arranque más tardío es 2040. Llega con la Agenda (`3.0-e`).
- **Desde el arranque, el freno de 2023 no legisla más.** Antes de este paso Demarquía lo evaluaba sobre su propia proyección; con arranque en 2027 sigue igual.
- **Un escenario de Demarquía guardado con arranque posterior a 2027 cambia de cifras:** sus años anteriores al arranque pasan a ser los de Reparto. Es la corrección acordada en el acta. Con el arranque de partida no cambia nada.

### Lo que encontró la revisión adversarial del paso, y se corrigió

- **El registro del freno** (`closingClause`) anunciaba recargos que, con arranque tardío, nunca se cobran. Ahora guarda solo lo legislado antes del arranque.
- **Con el gancho encendido:** las pensiones nocionales, donde el escenario las tiene, quedaban fuera de las cuentas de la caja. Ahora se pagan enteras, aparte. La liquidación valora el año con la prima de crisis, como las cuentas finales. Y la nota de un recorte del lector lleva las pensiones realmente pagadas.
- **El índice de precios de la cesta del Escalón 1** daba un escalón el año del arranque: su rampa de AU50 seguía contando desde 2027.
- **Fallo anterior a este paso:** Demarquía no corría con la población EUROPOP2023 ni con horizontes más allá de 2080. El recuento de habitantes leía fuera de la población de referencia. Ahora la generación que cumple 20 años después del final se lee como la última disponible (`R`).
- **Módulo de Administración:** solo lee claves propias, todos sus rechazos dicen el año, y las prestaciones delegadas no pueden salir dos veces del mismo grupo ni del desempleo.
- **Dos pruebas que no podían fallar** ahora comprueban valores calculados.

## 3.0-c · Mesa 007: la regla física de la automatización y los cuatro módulos puros de la caja nueva (4/12/2026)

Versión `3.0.0-c`, metodología `common-fund-3.0-c`, estado guardado 45. Gemini verificó en verde la 3.0-a1 y la 3.0-d0 (43 de 43 pruebas focales). Pep respondió a las dos preguntas abiertas de la 3.0-a1 y pidió entrar en el paso 3.0-c + d. Este apunte es su primera mitad: no mueve ninguna cifra de los escenarios de partida.

### 1. Automatización: la máquina produce por sí misma y quien se recoloca suma (decisión de Pep)

Respuesta de Pep (4/12/2026, 18:01, grabada en el cierre §1.5): lo normal es que un robot cubra el trabajo de varias personas y produzca más por puesto sustituido. Eso abarata el producto, se vende más y se fabrica más. Si además parte de los relevados se recoloca, su producción se suma encima.

Por cada hora de trabajo de antes de automatizar, con `a` la parte automatizada, `g` lo que la máquina produce de más por puesto, `r` la parte que se recoloca y `w` lo que pierde de sueldo quien se recoloca:

```
personas no sustituidas    1 − a
máquinas                   a · (1 + g)
personas recolocadas       a · r · (1 − w)
lo producido               1 + a·g + a·r·(1 − w)
```

- Con `a = 0`, el valor de partida, vale 1: **no cambia ninguna cifra de los cinco sistemas** (S: la regla; O: nada).
- Nunca baja de `1 + a·g`: sustituir personas por máquinas no encoge lo producido.
- `g` llega ahora al 300 %: una máquina que produce cuatro veces lo que producía el puesto. Antes paraba en el 50 %.
- El sueldo sigue a la ganancia de toda la economía, `a·g`, por la parte que el lector decide que llega al salario (antes seguía a `g`).
- La pérdida de sueldo de quien se recoloca se lee también como su pérdida de producción. Es la `w` de la fórmula de Pep.

**Qué cambia respecto a la regla anterior.** Hasta la 3.0-d0, `g` subía la producción de todas las horas, automatizadas o no, y quien se recolocaba no sumaba: la máquina solo cubría las horas de quien se quedaba sin trabajo (regla de la 1.104). Las dos reglas dan lo mismo sin automatización.

**Los regímenes de financiación** («gravar la producción automatizada», «automatizar primero el Estado»…) conservan el factor que ya ponían sobre lo que producen las máquinas: 0,75 cuando se grava, 1,08 y 1,15 con la disponibilidad que suponían, y la abundancia de AU50 sobre todo. Ahora se aplica a todas las horas automatizadas y a su ganancia. La palanca «cuánto de la promesa del régimen es verdad» mueve solo lo que el régimen añade o quita, no la fórmula física.

**Los escenarios guardados conservan su regla** (regla de Pep del 4/12: nada guardado cambia de cifras a espaldas de quien lo guardó). Un escenario, enlace o fichero anterior al estado 45 que tenía automatización se abre con `automationOutputRule` 0, la regla con que se hizo. Uno sin automatización no tiene nada que conservar y toma la regla nueva. Con la regla anterior la ganancia sigue parando en el 50 %.

**Elección mía, reversible:** los escenarios del laboratorio de automatización («La ola de IA…») se escribieron con una ganancia del 30 % sobre todas las horas. Los dejo con la regla anterior para que sus cifras no cambien. Pasarlos a la regla nueva pide volver a elegir su `g`: es decisión del autor.

Prueba de que no se mueve nada: las 45 filas de los seis sistemas de partida, clave por clave, son idénticas antes y después (solo se añaden a la ficha de automatización de cada fila los cuatro datos de la regla nueva). Un escenario con automatización y la regla anterior da también las mismas filas que antes. `tests/automation-30c.test.mjs` lleva la fórmula hecha a mano, la del cierre.

En el motor, lo producido con un 20 % automatizado y todos recolocados sube un 20 % (con un margen del 3,6 %, porque quien trabaja reacciona algo a su sueldo). Con máquinas que producen el triple y nadie recolocado, un 40 %.

### 2. Los cuatro módulos puros de la caja nueva (contrato 3.0-c0 de GPT)

En `src/demarquia/`, sin dependencias del motor y con la firma del contrato:

- `calendar.js`: la Agenda. Siete hitos (arranque, reforma, Administración, vivienda, oxidación, fin de los intereses y fondo de siniestros), con fecha fija o contada desde el arranque, su rampa y sus precondiciones. Los tres financieros nacen apagados.
- `layers.js`: adónde va cada carga que se quita (al precio o a una renta), por destino: hogares, Estado, inversión y exportación. Incluye el puente de los impuestos verdes de 2022 a 2025 y la partición al 50 % con un mínimo por perceptor. Con los paquetes oficiales, el ticket del hogar baja el 14,28 % de la regla fija.
- `basket.js`: la cesta (936,10 € al mes de 2026), el mínimo en cestas o en euros, y la masa exenta con los deciles de salarios.
- `box.js`: la liquidación del año. Orden de pago, reloj 20 + 5, dividendo resuelto en el año, regla de la deuda, escalera de bonos con medio cupón, cobro por bienes comunes con su compensación, oxidación, fin de los intereses y fondo de siniestros.

Cada módulo lleva sus oráculos del contrato con las cifras exactas (I1, I2, I3, I5, I6, I7, I8, I9 a mano, I11 e I14 en lo que alcanza al módulo). I4, I10, I12 e I13 ya tenían sus pruebas (3.0-d0, 2.2.1, 3.0-a y 3.0-d0).

**No están conectados al motor todavía.** Los conecta el paso 3.0-d, que es el que cambia las cifras de Demarquía.

Cada módulo lo escribió un agente y lo revisó a la contra otro, contra el contrato. Lo confirmado se corrigió con su prueba.

### 3. Flecos de este paso

- La página `demarquia.html` conserva su fila de automatización con la regla anterior. El paso 3.0-d rehace la página entera con la caja nueva y la regla de hoy.
- Las cuatro pruebas de la regla de la 1.104 dicen ahora qué regla prueban.

### 4. Lo que encontró la revisión a la contra de los módulos, y se corrigió

38 hallazgos en los cuatro módulos (10 en la Agenda, 7 en las capas, 9 en la cesta y 12 en la caja). Los que eran fallos:

- **Capas:** los importes por destino no sumaban el total del paquete: la inversión de reposición se contaba dos veces (345.149 M€ frente a 309.217). Ahora el adaptador concilia con la tabla de quién paga y se niega si no cuadra. Los índices de precios no cambian.
- **Capas:** la subida de los impuestos verdes de 2022 a 2025 se ponía sobre la demanda de 2022. El adaptador ya no crea esa capa: entrega los datos y el puente lo hace quien llama, con su demanda. El ticket del hogar baja el 14,2773 % de la regla fija.
- **Cesta:** la masa exenta no cuadraba con la partición de las capas por 38 € (los deciles del paquete suman 0,999999998). Ahora las dos leen las mismas celdas.
- **Caja:** un préstamo con fecha mal escrita pasaba sin error con el fin de los intereses apagado. Una cuenta de vivienda con flujos que contradecían su libro se daba por conciliada. Dos derechos con el mismo identificador perdían uno.
- **Agenda:** un plan retocado a mano saltaba las compuertas. Una reforma anterior a la Bóveda lista ahora avisa.
- **Pruebas que no podían fallar:** se endurecieron. Cada módulo pasó después una prueba de mutantes: sobreviven 1 de 148, y es una comprobación defensiva que ninguna entrada alcanza.

**Lecturas de los módulos que GPT debe confirmar** (van escritas en la cabecera de cada módulo): los impuestos finales sobre la inversión de reposición y las ISFLSH quedan fuera de las capas, con su importe; la reforma antes de la Bóveda lista es un aviso y no un error; `priceLayers` devuelve una clave más que el contrato (`reasons`).

Suite completa: 501 pruebas en verde.

## 3.0-d · Mesa 007: la caja nueva de Demarquía dentro del motor (4/12/2026)

Versión `3.0.0-d`, metodología `common-fund-3.0-d`, estado guardado 46. Es la segunda mitad del paso 3.0-c + d del cierre de la Mesa 007. **Cambia las cifras de «Demarquía».** No cambia ninguna de los otros cuatro sistemas, ni de las reglas de Transición v1.5, ni del Escalón 1: sus filas son idénticas clave por clave, salvo las seis claves nuevas de precios que ahora lleva toda fila (comprobado fila a fila contra la 3.0-d0).

### 1. Qué es

«Demarquía» abre con `demarquiaRules` 2: la caja nueva. Es el mismo canon (una sola partición al 50 %, AU50 e IUT, deuda primero, reloj 20 + 5), con lo que cerró la Mesa 007. El adaptador es `src/demarquia/world.js`: da a los módulos puros de la 3.0-c los paquetes oficiales y los ajustes del lector, y devuelve al motor de cohortes los precios, los ingresos, el coste de los servicios y la pensión neta.

`demarquiaRules` 1 sigue siendo Transición v1.5 y 0 el Escalón 1. Nada guardado cambia de reglas.

### 2. Lo que cambia respecto a la v1.5, pieza a pieza

| Pieza | v1.5 (2.0 a 3.0-d0) | Caja nueva (3.0-d) | Origen |
|---|---|---|---|
| Mínimo que no se parte | 10.000 € fijos por perceptor | 0,90 cestas: 10.109,88 € de 2026. Sigue a la cesta. Masa exenta con los deciles de salarios | Decisión 2 de Pep; `O` EPF 73778 y EPA 82457 |
| Lo que no se parte | Del 18 % al 24 % de lo producido | 19,31 % fijo: 15,34 % de amortización (`O`) y 3,97 % de alquiler imputado (`R`) | Cierre §2.3 |
| Precios | Fuera de las cuentas: una cesta aparte para mirar el poder de compra | Dentro. Los euros del motor son de poder de compra. El ticket del hogar baja un 14,28 % en 3 años desde la reforma | Cierre §2.2; `R` Raíces 2022 |
| Sueldo y capital | Excedente neto fijo en el 30 % | El trabajo es la parte de hoy (48,36 %, `O`), en euros que compran más. El capital es el resto de la base | `O` cuentas de sectores 2025 |
| Administración | Ahorro del 4,2 % del PIB y enseñanza híbrida aparte | 30 % de nómina y compras, igual en las 69 funciones, en 6 años desde el arranque. Enseñanza dentro de la función 09 | Decisión 3 de Pep, provisional |
| Sueldos públicos y compras | Sin cambio | El sueldo público sigue al de todos: mismos euros con la tienda más barata. Las compras bajan con su propio índice (4,4 %) | Cierre; R1 de Claude §1.6 |
| Pensión protegida | La bruta, sobre el dividendo del año anterior | La neta de su IRPF, fija en cestas y liquidada en el año | Cierre §2.4; `R` sobre AEAT |
| Lo ganado por quien aún trabaja | Sigue subiendo con los salarios hasta jubilarse | Se fija en cestas el año de la reforma | Cierre §2.4 |
| Otras pensiones (viudedad, incapacidad…) | Su masa sigue a lo producido mientras se apaga | Fija en cestas desde la reforma: solo se apaga | Cierre §2.4 |
| Ingresos que no son impuestos | Desaparecen con la reforma | Siguen: ventas y tasas por servicio, intereses y dividendos cobrados, fondos europeos | Paquete de cuentas: `T_sigue`, 91.009 M€ en 2025 |
| Cotizaciones a las mutuas | Siguen entrando | Acaban con la reforma, como toda cotización. Lo que pagan las mutuas lo paga la caja | Paquete de cuentas: D.611 abolida entera |
| Fondo de siniestros | 24 mm€ al año desde la reforma | Apagado. Con fecha: paga los siniestros de los hogares y la cesta baja el 3,40 % | Decisión 4 de Pep |
| Bienes comunes y dinero parado | Del 2,4 % al 4,2 % del PIB, juntos y sin pagador | Separados y a cero de partida. La oxidación, apagada | Decisión 4 de Pep |
| Censo del dividendo | Recuento propio: 51,14 M en 2026 | Los habitantes de la fila: 49,77 M (`O`, Eurostat) | Decisión de Pep, 18:01 |
| Palancas de la ley de hoy tras la reforma | Recargos, rescates, recorte y subida de pensiones seguían actuando | Dejan de actuar el año de la reforma (I14). En los años de prueba actúan | Contrato, I8 e I14 |

### 3. Lo que da

Valores de partida, mundo común (productividad del *Ageing Report*):

| | v1.5 | Caja nueva |
|---|---:|---:|
| Veredicto | Aguanta | Aguanta |
| Intereses por cada 100 € ingresados, máximo | 7,8 (2036) | 8,6 (2035) |
| Deuda en años de ingresos, máximo | 2,43 | 2,76 |
| Último año con déficit | 2049 | 2043 |
| Primer dividendo | 2050 | 2044 |
| Dividendo en 2070, € al mes | 435 | 530 |
| Deuda en 2070 | 510 mm€ | 16 mm€ |
| Cestas del sueldo medio en 2070, con dividendo | 3,88 | 4,65 |
| Cestas del pensionista en su reloj, 2050 | 1,83 | 1,48 |

**Aguanta, con poco margen.** El límite son 9 € de intereses por cada 100 € ingresados, tres años seguidos con la deuda subiendo. La caja nueva llega a 8,6.

Un cambio cada vez, sobre los valores de partida:

| Cambio | Veredicto | Intereses máx. | 1.er dividendo | Dividendo 2070 |
|---|---|---:|---:|---:|
| Nada al precio | Aguanta | 6,9 | 2034 | 847 |
| También la nómina al precio | Aguanta | 8,9 | 2032 | 934 |
| Los precios bajan en 1 año | Aguanta, con avisos | 8,7 | 2045 | 529 |
| Administración 0 % | **Se rompe en 2032** | 23,4 | nunca | 0 |
| Administración 25,5 % (el 4,2 % de antes) | Aguanta, con avisos | 9,1 | 2049 | 478 |
| Administración 40 % | Aguanta | 7,8 | 2035 | 858 |
| Mínimo 0,50 cestas | Aguanta | 7,1 | 2032 | 835 |
| Mínimo 1,00 cesta | Aguanta, con avisos | 9,2 | 2047 | 501 |
| Mínimo 1,50 cestas | **Se rompe en 2031** | 16,1 | 2056 | 349 |
| No se parte el 22,16 % | Aguanta, con avisos | 10,0 | 2050 | 445 |
| No se parte el 15,34 % | Aguanta | 7,4 | 2034 | 860 |
| Fondo de siniestros desde 2030 | Aguanta | 8,7 | 2046 | 495 |
| Oxidación desde 2030 | Aguanta | 7,3 | 2033 | 883 |
| Estancamiento español | **Se rompe en 2039** | 10,7 | 2054 | 247 |
| Arranque en 2032 | Aguanta, con avisos | 9,2 | 2051 | 486 |
| Arranque en 2040 | **Se rompe en 2044** | 10,5 | 2060 | 390 |

Lectura:

- **El adelgazamiento de la Administración sostiene el resultado.** Sin él se rompe en 2032. Con el 25,5 % (lo que equivalía al 4,2 % del PIB de antes) aguanta con avisos. Es el supuesto que más pesa y es provisional.
- **Los ingresos que no son impuestos también lo sostienen.** Son unos 82 mm€ en 2032. Sin ellos se rompe en 2032 (medido en una copia del motor: no hay palanca).
- **Bajar la tienda no es gratis para la caja.** La deuda de 2029 pesa un 17 % más en poder de compra y la nómina pública cuesta un 17 % más. Con nada al precio, el primer dividendo llegaría en 2034. A cambio, el sueldo medio compra menos cestas (4,47 frente a 4,65 en 2070).
- **Con el estancamiento español se rompe en 2039.** Con las reglas v1.5 se rompía en 2043.
- **Esperar cuesta.** Con arranque en 2032 aguanta con avisos. Con arranque en 2040 se rompe en 2044.
- **El pensionista.** Conserva las cestas de su pensión neta mientras dura su reloj. Con la v1.5 conservaba la bruta: un 11,6 % más.
- **Entre 2030 y 2043 no hay dividendo.** La vara «sin sueldo ni pensión» da 0 cestas esos años: nadie entra ya en la pensión no contributiva. El motor sí mantiene el desempleo dentro de los servicios, pero la vara no lo cuenta. Es un hueco de diseño, no de cálculo.

### 4. Lecturas mías, reversibles

1. **Lo que no es impuesto sigue.** Sigo el paquete de cuentas, que lo clasifica al euro. La v1.5 lo quitaba.
2. **El cobro por bienes comunes vale 0 de partida.** El paquete no trae su base: solo los 626 M€ de concesiones de hoy, que ya están en lo que sigue. La palanca existe, en % del PIB (`S`).
3. **La oxidación, encendida, recauda el 2,4 % del PIB** (`S`: el arranque de la senda de Transición v1.5). No hay datos de saldos parados.
4. **El fondo de siniestros cubre solo a los hogares.** Paga sus siniestros (el 0,86 % del PIB) y la cesta pierde sus primas. Los siniestros de las empresas (otro 0,56 %) esperan: sus primas son una carga del precio que aún no tiene capa en los paquetes. Pagarlos sin bajar ningún precio contaría el coste y no el ahorro.
5. **El fin de los intereses no tiene ajuste todavía.** Está en la Agenda y en la caja puras. Le faltan su capa de precios en el motor y los préstamos. Va con el panel (3.0-e).
6. **La subida de los impuestos verdes de 2022 a 2025 no está en el índice de precios.** El ticket baja el 14,28 % de las tablas de 2022. Con el puente bajaría unos 0,4 puntos más.
7. **Antes de la reforma los precios no se mueven.** El 2 % al 6 % de la economía ya reformado en los años de prueba no entra en el índice.
8. **La demanda de servicios es la senda del propio motor**, igual para todas las funciones. La demanda por función (salud por edades, educación de 3 a 24 años) queda para cuando el módulo tenga sus datos. La ayuda en dinero a quien pierde el trabajo por la automatización no es un servicio y va aparte.
9. **La escala del IRPF de las pensiones.** El motor lleva medias (una generación, las otras pensiones). Cada grupo se reparte en los cinco tramos del paquete alrededor de su media, y cada tramo paga por su importe, en euros de 2026.
10. **Un recorte de pensiones del lector deja de aplicarse el año de la reforma.** Desde entonces manda la garantía en cestas. Lo mismo la subida anual de las pensiones, los recargos y los rescates de los impuestos de hoy. La consola lo avisa cuando el escenario lleva alguno.
11. **Quien pasa de incapacidad a jubilación después de la reforma** ya tenía su pensión en la reforma. Esas entradas se apagan con las otras pensiones y conservan su reloj.
12. **Un inicio de Demarquía sin tocar, en un navegador que vuelve**, abre con la caja nueva. Todo lo cambiado o guardado con nombre conserva sus reglas.
13. **Una fecha de oxidación o de fondo de siniestros puesta desde otro sistema**, y que la caja nueva no puede cumplir, se apaga al entrar en «Demarquía».

### 5. Lo que no hace este paso

- **Pensiones concurrentes.** El contrato pide consolidar las pensiones de un mismo titular antes de restarle el dividendo. El motor lleva las otras pensiones como una masa aparte y le resta el dividendo por separado. A quien tiene dos pensiones se le resta dos veces cuando hay dividendo. Faltan los datos por titular (`R`, declarado).
- **La deuda de la vivienda a coste** sigue en su propio modelo, sin pasar a euros de emisión.
- **El panel con la Agenda programable** (3.0-e). Los ajustes nuevos están en el catálogo, con nombre y ayuda, en los bloques de Demarquía. El ajuste «Reglas de Demarquía» cambia solo las reglas: el paquete entero de la v1.5 está en «Guardados → Propuestas».
- **`demarquia.html`** explica todavía la v1.5 y lo dice arriba. Sus cifras se miden con el paquete v1.5.
- **La vara 4 de la caja nueva** usa una regla sencilla (`R`): del ticket de hoy, lo que no son materiales ni intermediarios es renta, y la caja toma de ella lo que la partición toma de todas las rentas.
- Ningún `git push`.

### 6. Lo que encontró la revisión a la contra del paso, y se corrigió

Tres revisores, cada uno con su lente, y un escéptico por lente que reprodujo o refutó cada hallazgo. 37 reportados, 35 confirmados. Los que movían dinero:

- **Las cotizaciones a las mutuas seguían entrando tras la reforma** (22 mm€ en 2030, 38 en 2070), cuando esa cuña ya iba al sueldo que se parte: se cobraba dos veces. Era el hallazgo de más peso: el dividendo de 2070 pasa de 794 a 530 € al mes y el margen frente al límite baja de 1,1 a 0,4.
- **Un recorte de pensiones fechado apagaba para siempre la liquidación en el año**, y la caja devolvía el recorte como otro gasto.
- **Las otras pensiones no quedaban fijas en cestas:** su masa seguía a lo producido (un 17 % más en 2040).
- **La ayuda a quien pierde el trabajo por la automatización pasaba por el módulo de Administración** y se anotaba al 89 % o al 108 %.
- **El último pago de la deuda** usaba la deuda del año anterior en euros del año anterior: sobraba dinero en tesorería que no se repartía.
- **El fondo de siniestros** pagaba los siniestros de hogares y empresas, y solo volvía la prima del hogar.
- **Seguían entrando pensiones por incapacidad hasta 2070**, con un reloj nuevo cada una.
- **La subida anual de las pensiones y el sistema de puntos** seguían moviendo las pensiones ya ganadas tras la reforma.
- **Un rescate del IRPF y el IVA de hoy, fechado tras la reforma, seguía moviendo lo producido** (I14). Lo encontró la propia batería nueva.

Y lo que veía el lector: ocho palancas del Escalón 1 salían como activas sin mover nada; la ficha del sistema, tres ayudas y dos avisos de la consola seguían contando la v1.5; una fecha imposible bloqueaba la entrada a «Demarquía»; el mensaje de la Agenda repetía frases y hablaba de una «Bóveda» que el lector no tiene. Todo corregido, con su prueba donde cabe.

## 3.0-d1 · Mesa 007: respuesta de Pep sobre los ingresos que siguen, y una nota de Gemini (4/12/2026)

Versión `3.0.0-d1`, metodología `common-fund-3.0-d1`. El estado guardado sigue en 46.

### 1. Los ingresos que no son impuestos siguen (decisión de Pep)

Pep lo confirma como base. El gasto COFOG es bruto: lleva dentro la contrapartida de la I+D propia (P.12), el coste de las ventas públicas de mercado (P.11) y los fondos europeos emparejados. Además están los dividendos de las empresas públicas (D.42) y las concesiones de dominio público (D.43 a D.45). Quitar esos ingresos dejando el gasto bruto sería contar el gasto dos veces. La lectura 1 de la 3.0-d deja de ser mía: es la regla.

### 2. Dos matices para la 3.0-e (declarados, sin hacer)

1. **Intereses que cobra el Estado** (D.41 de recursos, 9.064 M€ en 2025). Siguen mientras haya intereses. Cuando la Agenda active el fin de los intereses, deben apagarse con la misma rampa. Hoy el fin de los intereses no tiene ajuste en el motor, así que esos 9.064 M€ siguen enteros.
2. **Tasas por trámites y recargos o multas fiscales** (parte de P.131). En Demarquía desaparecen con la reforma, a la vez que el trámite se extingue en la Administración (`obsoleteByGroup`). El paquete de cuentas trae juntos P.11, P.12 y P.131 (38.615 M€ en 2025) y no separa la tasa burocrática. **Hoy siguen enteros: los ingresos están algo sobrestimados** (`R`, declarado). Se corrige cuando entre el desglose fino de la Administración, restando el ingreso y el gasto del mismo trámite a la vez.

### 3. Los fondos europeos entraban dos veces en los años de prueba (nota de Gemini)

Comprobado. La línea de ingresos no tributarios del motor ya lleva dentro los fondos europeos emparejados (`src/fiscal-composition-v3.js:56`), y la caja nueva los sumaba otra vez aparte. El efecto era pequeño, porque solo pesaba por la parte de la economía ya en AU50: 109 M€ de más en 2027, 148 en 2028 y 113 en 2029. Desde 2030 no hay fondos y no cambiaba nada. Corregido: los ingresos que siguen se cuentan sin esos fondos. Ninguna cifra de cabecera se mueve (8,6 de intereses, primer dividendo en 2044, 530 € al mes en 2070). Las reglas v1.5 no tenían el fallo.

## 3.0-e · Mesa 007: cierre de la caja nueva: Agenda, fin de los intereses, paquetes 3.0-b1 y lo que pidieron las auditorías (4/12/2026)

Versión `3.0.0-e`, metodología `common-fund-3.0-e`. El estado guardado sigue en 46. Gemini verificó la 3.0-c, la 3.0-d y la 3.0-d1 y entregó los paquetes 3.0-b1 y los textos del panel. Solo cambia «Demarquía» con la caja nueva. Los otros cuatro sistemas, la v1.5 y el Escalón 1 conservan cada cifra.

### 1. Paquetes 3.0-b1 (Gemini, con las cinco correcciones de GPT)

Copiados byte a byte en `data/paquetes-3-0` y comprobados por su huella. Lo que mueven:

- **IRPF de la pensión protegida.** El artículo 20.1 se aplica sobre el íntegro. Los cinco tramos pasan a 0 %, 6,41 %, 10,79 %, 13,41 % y 16,58 % (`R` sobre el 10,40 % de la AEAT, `O`).
- **Fondo de siniestros, perímetro estricto.** Solo daños materiales y responsabilidad civil: hogar y transporte. La cesta pierde el 2,76 % (antes 3,40 %). Los siniestros de los hogares en ese perímetro son 9.958,5 M€ (`R`).
- **Destinos homogéneos en Raíces**, con banca, seguros y gestoría separados por destino y canal.
- **Deciles de salarios** normalizados con toda la precisión.

### 2. Lo que pidieron las auditorías

- **La regla de la deuda mira el cupón final** (GPT y Gemini). La amortización del 14 % y el 42 % se calculaba una vez, con un sobrante provisional, y el dividendo absorbía la diferencia. Ahora cada pasada toma el sobrante con el cupón con que de verdad cierra el año, aplica la regla y resuelve el dividendo. El año cierra en la deuda que pide la regla, al céntimo. La desviación llegaba a 1.541 M€ en 2060.
- **I4, palancas fuera del paquete** (GPT). Una cuenta semilla puesta dentro de Demarquía gastaba desde 2027 con arranque en 2040, y viajaba al Reparto con que se compara. Ahora, en la caja nueva, las palancas de Demarquía que actúan en cualquier sistema (ahorro administrativo, vivienda, cuenta semilla, enseñanza híbrida) vuelven a su valor de hoy antes del arranque y en el Reparto con que se compara. Al salir del sistema se conservan, como hasta ahora. Las reglas v1.5 conservan su reinicio: un escenario guardado con ellas no se mueve.
- **I4, historial del freno** (GPT). Se conserva la evaluación de la víspera del arranque, marcada como rampa cancelada. No la rampa que habría abierto.
- **Vara 2, sin sueldo ni pensión** (Gemini). La caja nueva sigue pagando, dentro de los servicios, la prestación no contributiva de hoy. La vara la muestra, con su condición, mientras el dividendo sea menor. Antes daba 0 cestas entre 2030 y 2043. Con los valores de partida el dividendo no la supera hasta 2070: quien no tiene sueldo ni pensión vive de ella todo el recorrido.

### 3. La Agenda

Bloque propio del panel: «Calendario de implantación (Agenda)», con los textos de Gemini. En orden: «No arranca», arranque, reforma, Administración, oxidación, fin de los intereses y fondo de siniestros. Los tres últimos nacen apagados (0).

- **«No arranca»** (`demarquiaNoStart`). Nada de Demarquía se activa y cada año es el de Reparto, dígito a dígito.
- **Fin de los intereses (MIR 0 %)**, `mirYear`. Necesita la oxidación desde el año anterior. Encendido:
  - Los intereses que pagan las empresas salen del precio: el 0,80 % del ticket del hogar y el 0,54 % de lo que compra el Estado (`R`, Raíces 2022), a medida que se renuevan los préstamos.
  - **Los intereses que cobra el propio Estado se apagan con la misma rampa** (decisión de Pep): 9.064 M€ en 2025, el 0,54 % del PIB.
  - La deuda pública y sus cupones no cambian.
  - Los préstamos tardan 8 años en renovarse todos (`S`, `mirRampYears`). No hay datos de vencimientos por contrato.
- **Fondo de siniestros entero.** Paga los siniestros materiales y de responsabilidad civil de hogares y empresas: el 0,97 % del PIB por la parte que cubre (87,5 %, unos 14.400 M€ de hoy). La cesta pierde las primas del hogar y cada ticket las de las empresas. La regla del 87,5 % daba los 24.000 M€ del canon sobre todos los siniestros; con este perímetro da menos.
- **Puente verde.** La subida de los impuestos verdes y energéticos de 2022 a 2025 está ya en el índice de precios. Importes y tickets van en el mismo año, como pide el contrato (§2.2): los tickets de 2022 se llevan a 2025 con lo producido. El ticket del hogar baja un 14,43 % (antes 14,28 %). Sobre los tickets de 2022 sin llevar a 2025, que es la estimación de Gemini, serían 0,39 puntos más; con el mismo año son 0,15.
- **Amortización ordinaria.** El ajuste del 19,31 % está en «El mundo», con el rótulo de Gemini: es contabilidad común, no una exención de Demarquía.
- **El mínimo** está en la primera fila de Demarquía.

### 4. Lo que da

Valores de partida:

| | 3.0-d1 | 3.0-e |
|---|---:|---:|
| Veredicto | Aguanta | Aguanta |
| Intereses por cada 100 € ingresados, máximo | 8,6 | 8,6 |
| Primer dividendo (1 € al mes o más) | 2044 | 2044 |
| Dividendo en 2070, € al mes | 530 | 529 |
| Deuda en 2070 | 16 mm€ | 46 mm€ |

Con la Agenda:

| Cambio | Veredicto | Intereses máx. | 1.er dividendo | Dividendo 2070 |
|---|---|---:|---:|---:|
| Fondo de siniestros desde 2030 | Aguanta | 8,9 | 2047 | 487 |
| Oxidación desde 2030 | Aguanta | 7,3 | 2033 | 882 |
| Oxidación en 2030 y fin de los intereses en 2031 | Aguanta | 7,4 | 2033 | 846 |
| Los tres encendidos | Aguanta | 7,5 | 2038 | 799 |
| No arranca | Se rompe en 2049 | 18,6 | nunca | 0 |

El resto de la tabla de la 3.0-d se mueve poco: sin Administración se rompe en 2032, con el estancamiento español en 2039 y con arranque en 2040, en 2044.

### 5. Lecturas mías, reversibles

1. **El seguro de las empresas.** El paquete no separa por clase ni sus seguros ni sus siniestros. A los dos les aplico la parte de daños materiales y responsabilidad civil de los hogares, el 59,95 % (`R`): la misma cuota en lo que paga la caja y en lo que sale del precio. La cuota de seguros en el ticket del hogar puede llevar parte de la cadena del seguro que el hogar compra directamente: es una cota superior, pendiente de un dato de Gemini.
2. **El fin de los intereses supone que quien trabajaba en la banca hace otro trabajo igual de productivo.** Lo producido no cambia. Lo mismo el fondo de siniestros.
3. **El ahorro de intereses de los hogares con préstamo** no está en el motor: es un perfil de la vara 2 que aún no existe.
4. **Los importes por destino de las capas no son importes nacionales.** La tabla de «quién paga» del paquete sigue con la inversión neta de reposición. El adaptador mide ese solape (41.049 M€ de 2022) y lo declara. Los índices de precios no dependen de él.
5. **Las tasas por trámites** siguen enteras entre los ingresos que continúan (matiz 2 de la 3.0-d1): falta el desglose fino de la Administración.
6. **Vara 2.** Quien no tiene sueldo ni pensión cuenta con la prestación no contributiva o con el dividendo, lo que sea más. El pensionista que ha agotado su reloj cuenta solo con el dividendo, aunque podría pedir esa misma prestación: la vara no se la suma. En 2070 queda por eso por debajo (0,73 cestas frente a 0,80). Es una lectura por decidir.
7. **La vara 4 de los cinco sistemas se mueve hasta 0,2 puntos.** El reparto del precio de 2022 es ahora el de los hogares sin las instituciones sin fines de lucro (paquete 3.0-b1). Ninguna cifra del motor de esos sistemas cambia.
8. **El gancho de pensiones en el año con las reglas v1.5**, que solo se enciende al ejecutar a mano, usa la misma liquidación y también aplica ya la regla de la deuda al cupón final.

### 6. `demarquia.html`

Rehecha con la caja nueva: el mismo mundo para los cinco sistemas, las reglas pieza a pieza, por qué las tres piezas financieras nacen apagadas, por qué cuatro varas y no el PIB, la tabla por décadas, las pensiones ya ganadas, la comparación, dos pruebas extremas y nueve pasos para romperlo en la consola. Cada cifra la mide el motor y cada veredicto es el del semáforo (`tests/demarquia-page-1109.test.mjs`).

### 7. Lo que encontró la revisión a la contra, y se corrigió

Dos lentes y un escéptico por lente: 26 hallazgos, 19 confirmados. Los de más peso:

- El fondo de siniestros pagaba todos los siniestros de las empresas y solo quitaba del precio el 59,95 % de su seguro. Ahora, la misma cuota en los dos lados.
- El reinicio ampliado de I4 cambiaba los años previos de un escenario v1.5 guardado con arranque tardío y cuenta semilla, y borraba la cuenta semilla al salir de Demarquía. Ahora solo actúa en la caja nueva, antes del arranque y en la comparación.
- «No arranca» no mandaba sobre la Agenda: una fecha imposible rechazaba un escenario que nunca arranca, y el panel daba por activos 27 ajustes que no movían nada. Corregido, con aviso en la consola.
- En la vara 4, los intermediarios no bajaban con el fin de los intereses ni con el fondo.
- El puente verde ponía importes de 2025 sobre tickets de 2022.
- La liquidación terminaba en silencio si no convergía: ahora da error con su residuo.
- Textos que contaban la v1.5 o cifras del paquete anterior en ayudas, ficha del sistema, diccionario de series y capítulo del modelo.

## 3.0-f · Mesa 007: lo que pidió la auditoría final de GPT, y el alcance declarado de la 3.0 (5/12/2026)

Versión `3.0.0-f`, metodología `common-fund-3.0-f`. El estado guardado pasa a 47 (§4). GPT auditó la 3.0-e (`3_0_e_Auditoria_Final_GPT.md`). Gemini la había verificado y había fijado los finales de línea de los paquetes (`datos-oficiales/paquetes-3-0@dc54330`), sin cambiar ninguna huella. Se resuelven los puntos de sus §3 y §5. Los límites de datos de su §4 quedan declarados como alcance de la 3.0. Solo cambia «Demarquía» con la caja nueva. Los otros cuatro sistemas, la v1.5 y el Escalón 1 conservan cada cifra.

### 1. Pensiones: el IRPF en su unidad y el complemento por tramo (I8)

- **Las anclas del IRPF ya estaban en euros de 2026.** Son múltiplos de una pensión de 23.416 € al año. La 3.0-d las llevaba a 2026 otra vez (× 1,035). Así cada pensión pagaba menos impuesto que su tramo: el 10,40 % del conjunto bajaba al 9,96 %. Ahora se leen tal como vienen, y el conjunto paga el 10,40 % de la AEAT (`O`).
- **Cada pensión frente al Dividendo.** El motor lleva medias: una cohorte, las demás pensiones. Antes restaba el Dividendo a la media neta. Ahora reparte cada grupo en los cinco tramos del paquete alrededor de su media (`R`), y cada tramo cobra lo que su pensión neta supera al Dividendo, pensión a pensión. Quien queda por debajo no le presta el Dividendo a quien queda por encima. Con el caso de GPT (media bruta de 10.000 € y Dividendo de 6.348,44 €): 3.738,99 € por tramo frente a 3.486,33 € sobre la media. Con las anclas dobles salían sus 3.759,87 € y 3.507,21 €.
- **Las reglas de la v1.5 conservan su camino:** la media frente al Dividendo.
- **Quien cobra dos pensiones (declarado).** El motor cuenta pensiones, no personas. Una jubilación y una viudedad, por ejemplo, son dos derechos, y a cada uno se le resta el Dividendo. Faltan los datos por persona: los paquetes no dicen quién cobra las dos.
  - **La población.** En la Seguridad Social, 4,26 millones de pensiones de viudedad, incapacidad, orfandad, a favor de familiares y no contributivas en 2026 (`O`), más las de viudedad y orfandad de Clases Pasivas, que están en la masa de las demás pensiones. Y quien cobra dos jubilaciones, de la Seguridad Social y de Clases Pasivas (572.439 de estas en 2026, `O`).
  - **La aproximación.** Cada pensión resta el Dividendo por su lado.
  - **La sensibilidad.** El motor mide en cada año (`canonSettlement.concurrentCeiling`) lo más que esas demás pensiones podrían cobrar de menos: como si todas fueran de alguien cuya pensión propia ya cubre el Dividendo. Con los valores de partida, como mucho 1.335 M€ en 2050 (el 0,05 % del PIB), y solo entre el primer Dividendo y el fin del reloj de esas pensiones. Saldría del Dividendo de todos: la deuda y el semáforo no cambian. Para las dos jubilaciones no hay cota sin los datos.

### 2. La deuda tras una quita, y un saldo pequeño (I1/I6)

- **El tope es lo que queda tras la quita.** Con el cobro por bienes comunes al 1 % y una quita del 99 % en 2066, la caja reservaba para amortizar lo que pedía la regla sobre toda la deuda de antes. El Tesoro pagaba lo que quedaba y el resto entraba en tesorería, fuera del Dividendo. Ahora la caja nunca paga más que la deuda que queda tras la quita del año, dentro del mismo punto fijo de intereses, amortización y Dividendo. En el caso de GPT paga 1.579,53 M€, no entra nada en tesorería, y el Dividendo sube a 731 € al mes ese año.
- **Un saldo pequeño se paga.** La regla de Transición dejaba sin pagar una deuda de menos de 10 M€. Con 20 M€ de sobrante y 5 M€ de deuda, ahora se pagan 2,8 M€ (el 14 %). Las reglas de la v1.5 conservan su umbral, por su paridad con Transición.
- **También con las reglas de la v1.5** (revisión a la contra). Con una quita, su caja pagaba sobre la deuda de antes y la diferencia entraba en tesorería (63.249 M€ en 2066 con una quita del 99 %). Ahora paga lo que queda, en euros del año. Sin quita, sus filas no cambian: Transición no tiene quitas, y su paridad no se mueve.

### 3. La cuña salarial en el piloto: adheridos, heredados y una sola operación por destino (I2/I3)

- **Lo que pasó.** En 2029, mover el traslado de la cuña salarial al precio de 0 a 100 % no movía el índice de la tienda. Pero la masa salarial atribuida pasaba de 912.216 a 554.506 M€: el coeficiente entero caía sobre la masa de todo el país, aunque solo el 6 % estaba en el piloto.
- **La regla del contrato** (3.0-c0, §2.2). Lo que el lector deja fuera del precio (`1 − θ`) es renta de quien lo soportaba: el trabajo en la nómina, quien vende en los demás impuestos. Lo que debe ir al precio y aún no ha llegado es renta transitoria de quien vende, nunca un impuesto que se sigue cobrando. Una primera lectura de este paso dejaba al trabajo lo aún no trasladado de la nómina. La revisión a la contra la paró: el contrato dice otra cosa.
- **Adheridos y heredados.** En el piloto solo la parte adherida a la AU50 (2 % en 2027, 6 % en 2029) ha dejado de pagar los impuestos de hoy. La partición se calcula sobre su trabajo y su capital (`canon.laborReformed`). La atribución del año suma esa parte con su trabajo y la heredada con el de hoy, que sigue pagando. En 2029, con todo al precio, el trabajo atribuido es de 890.753 M€.
- **La recaudación del piloto no cambia.** Sube 244,85 M€, como antes, porque ya era la de la parte adherida. Sus empresas pagan a su gente el neto de siempre y se quedan la cuña hasta que bajan sus precios. La partición toma la mitad de ese margen, sin mínimo exento. Desde la reforma todos han dejado de pagar, y el cálculo es el de la 3.0-e.
- **La misma operación, por destino.** `canon.prices.incidence` guarda, por cada euro del ticket de hogares, Estado, inversión y exportación: lo retirado, la rebaja del precio, la renta de cada beneficiario (trabajo, quien vende) y lo retenido, que se sigue cobrando. Lo retirado es siempre el precio más las rentas, y el índice de la tienda es esa rebaja. En la rampa, con todo al precio, la nómina no gana nada y quien vende guarda lo que aún no ha bajado.
- Con `θ_L = 0`, el valor de partida, nada cambia.

### 4. La Agenda: con intensidad 0, apagado (I7/I10)

- **Oxidación con recaudación 0.** Está apagada aunque tenga año. Por eso no abre el fin de los intereses: ese escenario se rechaza con su frase.
- **Fondo de siniestros con `κ = 0`.** Está apagado aunque tenga año: no paga, y la cesta y los tickets conservan sus primas. Antes pagaba 0 y aun así quitaba las primas (`q = 0,972354`).
- **Qué es `κ`.** Encendido, el fondo cubre todos los siniestros de su perímetro. `κ` es lo que le cuesta por cada euro que se paga hoy por ellos (de partida 87,5 %, sin duplicidades). El texto del ajuste lo dice así.
- **En el panel.** Con `κ = 0`, «Fondo de siniestros: años hasta cubrirlo todo» pasa a «Sin efecto con tu escenario». El coste sigue a mano para volver a encenderlo.
- **Estado guardado 47.** Un escenario guardado con el fin de los intereses fechado sobre una oxidación a 0 ya no puede correr: el fin de los intereses se apaga, como hace la regla de entrada en la caja nueva (`agendaReset`). Lo mismo en los enlaces. El original queda aparte (§6).
- **La Agenda del panel es una parte de la del módulo.** La vivienda arranca con el arranque y la reforma llega entera en su año (rampa 1). El compilador admite más calendarios.

### 5. Las cuatro varas en la comparación y en las descargas (I12)

- **Vara 4, el reparto del ticket** (contrato 3.0-c0, §2.6 y §2.7, punto 4). Una función pura, `ticketStrips`, da las cinco franjas. De la parte común del ticket `C` vuelve como Dividendo `D = (C − E) · dividendo / ingresos repartibles`, con `E` la parte finalista del ticket. Las cinco suman 100 con un margen de 1e-9, antes de redondear. Si un año no permite el reparto, las franjas quedan vacías con su motivo: el cierre nunca se fuerza. El caso de GPT da 20 € a servicios y 10 € al Dividendo. Antes daba 22,50 y 7,50.
- **Ingresos repartibles.** Son todos los ingresos menos los que ya tienen destino: cotizaciones imputadas, las de las mutuas mientras se cobran y los fondos europeos finalistas. Cada fila los lleva (`earmarkedRevenue`), con la misma resta que hace el motor fiscal. En el ticket la parte finalista es 0: lo que la caja toma en un precio es la partición, toda repartible. Con los valores de partida, en 2050 el Dividendo es el 6,96 % de lo repartible. Antes se medía sobre todos los ingresos: 6,89 %.
- **Titulares de la franja 1.** Con la caja nueva, el trabajo y el capital salen cada uno de su renta (`privateNetLabour`, `privateNetCapital`), no uno por diferencia. Se comprueba que suman la franja; si no, quedan vacíos con su motivo.
- **Vara 2, sin sueldo ni pensión.** Cuenta el Dividendo si supera la pensión no contributiva de hoy. Si no, esa pensión, con condiciones. Va con «*» cuando el motor la paga ese año y se puede entrar en ella: los sistemas de hoy, y el piloto. Va con «†» cuando es solo una referencia de fuera: con la caja nueva, desde la reforma nadie nuevo entra en ella. Solo la conserva quien ya la cobraba, y se apaga con las demás pensiones. Con los valores de partida, «†» de 2030 a 2070. Falta conciliar quién la cobraría, qué partida la paga y su complemento sobre el Dividendo.
- **«Todos los sistemas»** lleva la columna «De cada 100 € de precio», la misma celda que «Año a año». En pantalla las cinco partes se redondean al euro por los restos mayores: suman 100, como dice la cabecera.
- **El ticket de los sistemas de hoy** mueve su parte común con lo que la caja toma sin los ingresos con destino propio, el mismo denominador que el Dividendo. Antes los fondos europeos de 2026 (22.290 M€), que no van en ningún precio, movían la franja de la caja.
- **Descargas en bruto.** El CSV y la hoja de series del Excel escriben el valor del motor sin redondear: el texto más corto que vuelve al mismo número (3,681592438022583, no 3,681592). Se redondea solo en pantalla. El CSV pasa de 88 a 94 variables: las cinco franjas y la clave de la Vara 2 (0 el Dividendo, 1 la pensión que paga el motor, 2 la referencia de fuera). La hoja de series añade las 16 series de las cuatro varas. Un libro de la 3.0-e, con seis decimales, se importa igual.
- **Lo que sigue redondeado.** Las columnas derivadas de las hojas de series (por cotizante, en euros enteros) y la hoja de medidas, salvo las dos que llevan el nombre de una serie del diccionario o de la vara 1: van en bruto. Las demás son de lectura y no se importan.

### 6. La copia recuperable al migrar (§2.7 del cierre; §5 de la auditoría)

- **El escenario del navegador.** Al abrir un estado de una versión anterior, su texto se guarda tal cual en `<clave>:original-v<versión>`, antes de escribir nada encima. Una copia nunca se sobrescribe: otro texto de la misma versión va a `-2`…`-5`. Si la copia no se puede escribir, no se escribe nada encima del original, y los cambios duran mientras la página esté abierta. El estado migrado dice de dónde viene (`migration.from`, `migration.original`). El caso de la auditoría (estado 43, reglas v1.5, mundo histórico, arranque 2034, año 2041) conserva su original.
- **«Mis escenarios».** Antes de reescribir una lista con entradas de versiones anteriores, su texto se guarda igual, con la versión más antigua de la lista. Si no se puede, la lista no se escribe.
- **En la consola.** Un aviso bajo la barra dice que el escenario venía de una versión anterior y que su original está aparte. Cada original guardado en el navegador tiene además su botón en la barra de archivos, también tras cerrar el aviso o recargar. «Importar» los vuelve a abrir: el escenario como cualquier JSON; la lista, añadiéndola a «Guardados» («No caben o no se pueden leer» cuenta lo que no entra).
- **Un arranque sin tocar** guardado antes se abre en el mundo de partida de hoy, como pide la regla de Pep (4/12). Su original descargado conserva el mundo con que se guardó, como cualquier archivo.

### 7. Alcance declarado de la 3.0

Cuatro piezas van con datos agregados. Quedan dentro de la 3.0 tal como están, declaradas:

1. **La vivienda pública (AEVS) en su propio modelo.** Su deuda es un saldo real, sin una cartera nominal por emisiones con sus cupones y vencimientos. Un cambio de tipo mueve todo el saldo heredado el mismo año.
2. **La Administración al 30 %**, con una sola senda de demanda para todas las funciones, hasta conectar su motor externo. Faltan la salud por edades, la educación de 3 a 24 años y la política externa desde la simulación.
3. **El cobro por bienes comunes (RUAC) y la oxidación, agregados.** Son porcentajes supuestos del PIB. La fila no lleva el cargo por usuario ni la parte pagada en efectivo. No se ha visto doble cobro en el saldo agregado.
4. **Concurrencia sin microdatos por persona** (§1).

Y las demás notas del §4:

- **I5/I11.** La prueba de cambio de unidad ×100 pasa en los módulos puros. El motor completo no tiene una entrada para reescalar todos sus saldos y constantes: la prueba completa sigue siendo de módulo.
- **I9.** La caja nueva no se ha corrido sobre las 45 filas de Transición v1.5 con su mundo. Esas filas las reproduce su motor histórico.
- **El seguro de las empresas** usa la parte de daños materiales y responsabilidad civil de los hogares (59,95 %, `R`). Lo que eso ahorra en el ticket del hogar es una cota superior.

### 8. Lo que da

Valores de partida:

| | 3.0-e | 3.0-f |
|---|---:|---:|
| Veredicto | Aguanta | Aguanta |
| Intereses por cada 100 € ingresados, máximo (2035) | 8,59 | 8,57 |
| Último año con déficit | 2043 | 2043 |
| Primer dividendo (1 € al mes o más) | 2044 | 2044 |
| Dividendo en 2050, € al mes | 113 | 115 |
| Dividendo en 2060, € al mes | 374 | 375 |
| Dividendo en 2070, € al mes | 529 | 526 |
| Deuda en 2070 | 46 mm€ | 31 mm€ |

Las pensiones protegidas pagan ahora el IRPF de su tramo: hasta el primer dividendo cuestan algo menos, y la deuda baja antes. Desde el primer dividendo, el complemento por tramo cuesta algo más que el de la media.

Con la Agenda:

| Cambio | Veredicto | Intereses máx. | 1.er dividendo | Dividendo 2070 |
|---|---|---:|---:|---:|
| Fondo de siniestros desde 2030 | Aguanta | 8,9 | 2047 | 484 |
| Oxidación desde 2030 | Aguanta | 7,3 | 2033 | 874 |
| Oxidación en 2030 y fin de los intereses en 2031 | Aguanta | 7,4 | 2033 | 839 |
| Los tres encendidos | Aguanta | 7,5 | 2038 | 791 |
| No arranca | Se rompe en 2049 | 18,6 | nunca | 0 |

La cuña salarial del piloto no mueve ningún resultado: la recaudación ya era la de la parte adherida, y lo que cambia es la atribución del año (§3). Con todo al precio, la nómina incluida, aguanta, con un máximo de 8,9 en 2032, como en la 3.0-e. El resto de la tabla de la 3.0-d se mueve poco: sin Administración se rompe en 2032; con el estancamiento español, en 2040 (antes 2039); con arranque en 2040, en 2044.

### 9. Lo que encontró la revisión a la contra, y se corrigió

Cuatro lentes y un escéptico por lente: 19 hallazgos, 15 confirmados, 1 dudoso y 3 refutados. Los de más peso:

- **El piloto contra el contrato** (el dudoso). La primera lectura daba al trabajo lo aún no trasladado al precio. Se rehízo con §2.2 del contrato (§3).
- **La quita con las reglas de la v1.5** pagaba sobre la deuda de antes (§2).
- **Un escenario guardado con el fin de los intereses sobre una oxidación a 0** no se podía abrir: estado 47 (§4).
- **La vara 2** marcaba «*» entre la reforma y 2054, cuando ya nadie nuevo puede entrar en la pensión no contributiva (§5).
- **Los originales** solo se podían descargar desde el primer aviso; tras cerrarlo o recargar, no (§6).
- **Los textos de quien cobra dos pensiones**: la cota solo cubre las demás pensiones, deja fuera las dos jubilaciones y sale del Dividendo, no de la deuda (§1). Y la página decía «pensionista a pensionista» donde el motor calcula pensión a pensión.
- **El ajuste de la rampa del fondo de siniestros** seguía como activo con `κ = 0` (§4).
- **Velocidad.** Leer cada pensión por tramos dentro del bucle que resuelve el Dividendo hacía que una simulación de Demarquía tardara 129 s. Ahora los derechos del año se ordenan una vez por importe, con sumas acumuladas (`rightsSchedule`): 14 s, como antes, y las mismas cifras al céntimo.
- Menores: el ticket de los sistemas de hoy movido por fondos que no van en ningún precio; dos columnas del Excel redondeadas; las cinco partes que en pantalla sumaban 99 o 101; el aviso que no se actualizaba; «No se pueden leer» para entradas que solo no cabían.

## 4.0.0 · PL-4.0 (Mesa 008): Pensiones Lab sin Demarquía, con el cuadro del actuario (5/12/2026)

**Por qué.** Cierre de la Mesa 008 (acta `99_Cierre.md`, paso `PL-4.0`): dos aplicaciones independientes. Pensiones Lab es solo el simulador actuarial y económico del mundo de hoy; Demarquía vive en Demarquía Lab, con su propio motor. Se corta desde `ade29ee` (3.0-f).

**Qué se quitó.** El quinto sistema y su caja (`src/demarquia/`, `src/shared/demarquia-levers.js`, `src/shared/demarquia-canon.js`, `src/shared/administration.js`), la página `demarquia.html` y su script, las varas de las cestas (`src/shared/yardsticks.js`, `data/yardsticks-2026.js`), los paquetes oficiales que solo leía la caja (`data/paquetes-3-0/`), los dos regímenes de automatización `demarquia-*` y sus dos recetas, las propuestas de Demarquía de «Guardados», sus 67 ajustes, sus guiones (`demarquia-page-figures`, `paridad-transicion`, `yardstick-price-split`) y sus 22 pruebas. En la fila salen siete claves que en los sistemas convencionales no llevaban nada: `citizenDividend`, `dividendPerPerson`, `commonCharge` y `oxidation` (siempre 0), `shopPriceLevel` e `insuranceFactor` (siempre 1) y `basketMonthly` (936,1 € todos los años). En el escenario de automatización salen `iutAdminSavings` y `demarquiaPensionBonusAnnual` (0), y `robotOrIutRevenueBoost` pasa a llamarse `robotRevenueBoost`. Se quitan también los créditos cruzados («Demarquía Planetaria · Cabeza Propia») de los pies, la cita, la licencia y el README. El dominio de publicación (`demarquia.org/pensioneslab/`) no cambia: es la dirección.

**Qué se conservó.** Todas las mejoras neutras: `current-spain-v9.js` con la deuda de apertura de Eurostat, la regla física de la automatización, el contrafactual de 1985 y la migración segura con el original aparte. El veredicto sigue siendo el de la 2.2.0 (intereses por cada 100 € que entran, con la deuda en años de ingresos subiendo, o una pensión media por debajo del 40 % del salario). El índice S0 sigue dentro del motor como señal interna de tensión (multiplicador de recortes y prima de crisis), pero ya no se presenta como «regla europea».

**La prueba de filas idénticas.** `tests/pl40-identical-rows.test.mjs` corre los seis sistemas y el Mixto con ahorro propio en tres escenarios (reglas de hoy, una ola de automatización con impuesto a los robots y un choque demográfico) y compara con la huella de `ade29ee` cada clave de cada fila, cada campo del resultado (también las filas históricas y el control del contrafactual de 1985) y cada ajuste, dígito a dígito. La huella se tomó con el mismo guion sobre una copia limpia de `ade29ee` (`scripts/pl40-fingerprints.mjs`), quitando solo las claves de arriba y comprobando que no llevaban nada. La única diferencia admitida es la etiqueta de la metodología, que pasa de `common-fund-3.0-f` a `actuarial-4.0` para que ninguna caché sirva filas de antes. Las huellas antiguas del motor (`engine-identity-hashes.json`, `engine-reference-3.0.0-f.json`) se rehacen porque llevaban esas claves y esa etiqueta.

**El cuadro del actuario** (`src/domain/actuarial-board.js`). Bajo el veredicto y como columnas de partida de la tabla y de «Todos los sistemas»: gasto en pensiones y cotizaciones en % del PIB; brecha contributiva antes de transferencias (pensiones menos cotizaciones) y después (la clave `pensionGap`); deuda y déficit frente al 60 % y el 3 %, la salvaguarda de deuda del Reglamento (UE) 2024/1263 (bajar 1 punto al año de media si pasa del 90 %, medio punto entre 60 % y 90 %, en ventana de cuatro años) y el crecimiento del gasto primario neto (aproximación R: gasto sin intereses en euros corrientes); la cláusula de cierre de 2023 y el MEI en % del PIB; la tasa de sustitución frente al 40 % de la OIT; cotizantes por pensionista; y el crecimiento de la productividad del escenario frente al +0,4 % de España desde 1995. Las medidas de caja (años de ingresos, por cada 100 €) siguen disponibles en «Columnas». La portada (`index.html`) dice lo que mide en esos términos.

**Escenarios guardados de Demarquía.** El estado guardado pasa a la versión 48. Una configuración anterior pierde los ajustes de Demarquía (`withoutDemarquia`): el quinto sistema queda en Reparto y un régimen `demarquia-*` vuelve al de hoy. Si lo guardado usaba Demarquía, el original se guarda aparte, intacto (el mecanismo de la 3.0-f), y el aviso dice que se abra en Demarquía Lab. Un enlace o un fichero de Demarquía no se abre como otra cosa: se rechaza con ese mismo aviso, y el enlace o el fichero siguen sirviendo.
