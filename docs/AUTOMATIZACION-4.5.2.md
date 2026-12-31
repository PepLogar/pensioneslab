# Pensiones Lab 4.5.2 · ¿Qué pasa cuando se acaba el paro?

Una persona puede quedar sin salario y seguir cobrando una prestación. Más adelante puede pasar a un subsidio o quedarse sin las dos ayudas. El ensayo distingue estas situaciones cada año y muestra su efecto sobre los hogares y la caja pública.

## Cómo probarlo

1. En la consola abre **Automatización y deuda → 2 · Encontrar otro trabajo → Cobertura por desempleo**. La opción de partida es **Ayuda uniforme del escenario**. Conserva el porcentaje de tu configuración y el cálculo de la 4.5.1.
2. Elige **Por periodos**. Se puede usar con el calendario de la consola, una rampa propia o las etapas de oficina y robots. Ajusta la cobertura, duración e importe de cada ayuda.
3. Pulsa **Calcular y comparar**. En **Desempleo por automatización** se desglosan el colectivo y el gasto del año consultado. En **Hogares** se ve si el ingreso permite cubrir los gastos esenciales. Cambia el año para seguir el agotamiento de las ayudas.
4. Si quieres aislar el efecto de la cobertura, guarda el informe JSON de la primera prueba y repite cambiando solo esta opción. La referencia sin automatizar sirve para otra pregunta, porque cambia también el empleo.
5. En el móvil elige **Probar medidas → Automatización y empleo → Temporal · oficina y robots → Si pierdes el empleo**. Puedes elegir la ayuda uniforme o el ejemplo temporal de esta versión. Los seis valores del ejemplo se indican en la pantalla. Para modificarlos abre el enlace en la consola. La opción móvil de recolocación sostenida conserva el cálculo ordinario.

Todo ocurre en una copia de trabajo. Al cerrar el diálogo se descarta la prueba. El enlace v3 identifica el ejemplo temporal por periodos. Las comparaciones ordinarias y las anteriores con ayuda uniforme conservan sus enlaces v1 y v2. La biblioteca y las preferencias mantienen su formato. La vista rápida sigue partiendo de los supuestos iniciales y no lee la biblioteca personal.

## Seis hipótesis que se pueden cambiar

| Control | Ejemplo por periodos | Qué significa |
|---|---:|---|
| Acceso a prestación | 80 % | Parte de cada grupo que inicia un periodo de desempleo con cobertura contributiva |
| Cuantía contributiva | 60 % | Parte del salario de referencia del ejercicio, antes de aplicar el salario de recolocación |
| Duración contributiva | 1 año | El primero es el año en que se pierde el empleo |
| Acceso a subsidio | 50 % | Parte de quienes no acceden a prestación o acaban de agotarla |
| Cuantía del subsidio | 500 €/mes | Doce mensualidades a precios de 2026, independientes del salario |
| Duración del subsidio | 2 años | Se cuentan desde la entrada en el subsidio |

Los valores ilustran las transiciones y no representan una calibración observada ni una norma del SEPE. Los porcentajes admiten de 0 a 100, las duraciones de 0 a 44 años enteros y el subsidio de 0 a 20.000 €/mes. Un importe o una duración cero desactiva esa etapa. El subsidio puede empezar directamente si no hay prestación. Los porcentajes de acceso sustituyen de forma explícita los historiales de cotización y las comprobaciones de renta que el motor no conoce.

**Ejemplo de 100 personas equivalentes sin recolocación.** En el primer año cobran prestación 80. De las 20 restantes, 10 cobran subsidio y 10 quedan sin cobertura. En el segundo año pasan al subsidio 40 de las 80 y continúan las 10 anteriores. En el tercero solo quedan las 40 que entraron más tarde. En el cuarto se han agotado ambas ayudas para todo el grupo.

## Qué cuenta el motor

- [Calendario de trabajo](../src/domain/automation-work.js) y [cobertura](../src/domain/unemployment.js). Se sigue el año de entrada en cada grupo de horas sustituidas, por sector. Se usa el trabajo que la capacidad instalada ha sustituido efectivamente. Cuando se recuperan horas se retiran primero las últimas sustituidas. Los puestos manuales originales y las salidas manuales de antiguos empleados de oficina se contabilizan por separado.
- La espera cuenta como desempleo. Al recuperar trabajo se interrumpe el periodo. Si el puesto vuelve a desaparecer tras un ejercicio trabajando, los afectados inician otro periodo con las mismas condiciones de acceso. Los demás conservan su antigüedad. Al reducirse las vacantes manuales se reparte el acceso proporcionalmente entre los grupos que aún pueden recolocarse. Quien ha seguido trabajando de forma continua no cobra ayudas al cambiar de puesto.
- Se ponderan los sectores según su peso salarial en el control de cada año. Las fracciones se convierten en personas equivalentes usando el empleo de referencia del ejercicio. Es una reconstrucción por horas. No se sigue un padrón de personas ni se representa la rotación completa de nuevas generaciones en cada puesto.
- [Cuenta de gasto](../src/current-simulation-core-v10.js) y [base fiscal](../src/model-current-v10.js). La suma de los tres grupos equivale al desempleo adicional por automatización. El gasto anual es la prestación por beneficiario multiplicada por sus perceptores más doce subsidios mensuales por perceptor de subsidio. Entra una sola vez en el gasto primario. Solo los perceptores de transferencias entran como tales en la aproximación fiscal de las rentas. Las ayudas no generan nuevas cotizaciones en el ensayo. La recaudación, el saldo, los intereses y la deuda se recalculan sin fijar una trayectoria objetivo.
- La prestación y el subsidio no se solapan para una misma persona. El desempleo previo sigue dentro del presupuesto de protección social. El apoyo por retrasar la jubilación se contabiliza aparte. «Sin cobertura» se refiere a estas dos transferencias por automatización. No permite deducir que un hogar carezca de otros ingresos, ahorros o prestaciones.
- [Hogares](../src/domain/automation-households.js). Se muestran recorridos de acceso posibles, con la misma condición de acceso al volver a perder el empleo. Los casos se separan si sus situaciones difieren. Son ejemplos sin ponderar. Los importes no se vuelven a sumar a las cuentas del Estado.
- [Informe JSON](../src/domain/automation-export.js). En `physical[].unemployment`, `contributory`, `subsidy` y `uncovered` son personas equivalentes. `benefits` y `subsidies` son euros anuales de 2026 ya incluidos en `aid`. Con ayuda uniforme el desglose vale `null`. Las hipótesis están en `settings` y las situaciones por hogar en `households[].actual.rows[].phase`.
- **CSV del ensayo.** La opción por periodos exporta `contributory_persons`, `subsidy_persons`, `uncovered_persons`, `benefits_EUR2026` y `subsidies_EUR2026` como cinco columnas numéricas. Las tres primeras corresponden a personas equivalentes. Los importes anuales están incluidos en `aid`. La ayuda uniforme conserva las columnas anteriores.

## Contraste local con los mismos puestos de trabajo

Se comparó el mixto progresivo de partida, con recolocación inicial del 50 %, en dos ensayos. El primero mantuvo la ayuda uniforme del 40 % y el segundo usó los seis supuestos de la tabla. La oficina supone el 40 % de las horas privadas y la IA sustituye el 75 % de ellas hasta 2034. El salario asistido es el 125 %, la autonomía llega en 2035 y el acceso al trabajo manual es del 60 %. El supuesto de robotización manual alcanza el 100 % entre 2040 y 2045. No se ha estimado la probabilidad de esa trayectoria.

| Año | Gasto uniforme (M€) | Prestación (M€) | Subsidio (M€) | Gasto por periodos (M€) | Sin las dos ayudas (millones de personas equivalentes) |
|---|---:|---:|---:|---:|---:|
| 2034 | 37.705,38 | 5.655,81 | 2.160,07 | 7.815,88 | 2,23 |
| 2035 | 53.705,28 | 18.413,24 | 2.649,44 | 21.062,68 | 2,69 |
| 2045 | 268.163,91 | 41.118,47 | 13.366,46 | 54.484,93 | 13,42 |
| 2050 | 289.668,28 | 0 | 0 | 0 | 17,21 |

Importes anuales brutos en millones de euros de 2026. Redondeo por columna. En 2035 la deuda acumulada del ensayo por periodos queda 111.029 M€ por debajo de la deuda con ayuda uniforme, incluidos los efectos sobre los ingresos y los intereses. La diferencia de deuda no equivale al ahorro del ejercicio.

**En 2050 se han agotado las ayudas aunque persiste el desempleo.** El ejemplo deja de añadir desplazamientos tras 2045, no introduce nuevas contrataciones posteriores y las dos ayudas duran en conjunto un máximo de tres años. El resultado depende del calendario, de esa duración y de medir la antigüedad por horas sustituidas. Una menor transferencia no prueba que el hogar haya recuperado ingresos. El modelo no elige una política.

## Comprobaciones y alcance

- [Cinco pruebas nuevas](../tests/automation-452.test.mjs) cubren opciones, enlaces, acceso directo, agotamiento, cese de la recolocación, retirada de equipos, gasto e ingresos, hogares y exportación. Se contrastaron los ejercicios de la trayectoria con la ayuda uniforme. En cada uno se verificó que el cambio de gasto primario coincidía con el cambio de las ayudas manteniendo el empleo.
- Otras 21 pruebas pasaron en `tests/automation-450.test.mjs`, `tests/automation-451.test.mjs`, `tests/engine-reference.test.mjs` y `tests/quick-view.test.mjs`. Se mantienen los valores ordinarios de referencia de 2026 a 2070, las mezclas, la revisión de importación y los enlaces anteriores.
- Al cerrar la versión se amplió la prueba de conciliación anual para verificar las columnas numéricas del CSV. Pasó de nuevo con los mismos valores de empleo y gasto. No se repitió la batería completa.

### Recorrido reproducible en Chrome

Se utilizó la compilación local de Vite en una carpeta temporal con Chrome 159.0.8154.113 en modo sin interfaz y un perfil aislado. Se consultó el año 2035 con las hipótesis del contraste anterior.

1. Abrir la consola a 1440 × 940, guardar el escenario de prueba `Ficticio452` y registrar las claves y los valores de `localStorage` del perfil de prueba.
2. En la vista rápida a 320 × 820, elegir **Probar medidas → Automatización y empleo → Temporal · oficina y robots → Prestación y subsidio temporales**. Pulsar **Comparar** y consultar 2035. Comprobar que el enlace usa `rapida=3`, que no hay desbordamiento horizontal y que el almacenamiento sigue intacto.
3. Abrir el enlace de escritorio a 1440 × 940. Verificar que se abre el ensayo por periodos en 2035, con el campo de ayuda uniforme desactivado. Pulsar **Calcular y comparar** y cotejar las filas con la vista rápida.

| Situación en 2035 | Vista rápida · personas equivalentes | Consola · personas equivalentes | Consola · M€ de 2026 |
|---|---:|---:|---:|
| Prestación contributiva | 926.580 | 926.580 | 18.413,24 |
| Subsidio | 441.573 | 441.573 | 2.649,44 |
| Sin cobertura | 2.685.633 | 2.685.633 | 0 |

El total de la consola fue de 4.053.786 personas equivalentes y 21.062,68 M€. El móvil mostró el mismo gasto redondeado a 21.063 M€.

Al volver a **Ayuda uniforme del escenario**, se habilitó el porcentaje uniforme, se desactivó la cuantía del subsidio y se retiró la tabla anterior hasta recalcular. Al cerrar el diálogo, el contenido de `localStorage` seguía idéntico al inicial, incluido `Ficticio452`. No hubo errores de ejecución.

**Alcance.** Se probó un ancho móvil en Chrome de escritorio. Quedan fuera un teléfono físico, la batería completa y la validación con historiales administrativos. La referencia y la prueba del MCP se mantienen por separado en el repositorio `pensioneslab-mcp`. Sin publicación.
