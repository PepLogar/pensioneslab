# Automatización y deuda · Pensiones Lab 4.4.3

**Dónde probarlo.** Abre **Automatización y deuda** en la consola. El ensayo lee una copia de tu escenario al abrir. Al editar una palanca se retira la tabla anterior hasta que vuelvas a calcular. Al cerrar se descartan las hipótesis del diálogo. El motor y el formato de los escenarios ordinarios se mantienen.

## Qué enseña el ejemplo de 2046

El [fichero de ejemplo](ejemplo-ensayo-4.4.3.json) se aplica a las reglas de hoy. Usa una rampa desde 2027 de dos puntos del trabajo privado cada año con techo del 45 % privado y cero público. La máquina produce lo mismo que la tarea sustituida, no hay recolocación y la ayuda cubre un 40 %. Se omiten los costes de maquinaria. Se conservan los precios de la consola y la deuda heredada, con emisión nominal y suelo cero. Se compara un tipo del 50 % sobre la producción privada automática y sobre el excedente neto positivo.

| Objetivo de captación sobre el neto | Tipo inferior que falla | Primer tipo observado que cumple |
| --- | ---: | ---: |
| Evitar completar tres años de tensión hasta 2070 | 70,72 % | 70,73 % con racha pendiente desde 2069 |
| Evitar que suba la deuda en años de ingresos en los tres cambios finales | 76,72 % | 76,73 % |
| Equilibrar el saldo de 2046, recalculando los intereses | 92,11 % | 92,12 % |

Al 70,73 % quedan dos ejercicios de tensión al final del horizonte. Falta observar un tercero. Al 76,73 % la deuda pasa por 1,77035, 1,77031, 1,76934 y 1,76810 años de ingresos entre 2067 y 2070. Al 76,72 % todavía sube ligeramente en el primer paso. Las comparaciones utilizan valores sin redondear. Por eso la trayectoria presentada con dos decimales puede parecer idéntica.

Los intervalos describen este ejemplo y la precisión del sondeo. No indican una probabilidad de éxito. La búsqueda comparte las muestras y refina el primer cruce observado, con posibilidad de omitir intervalos estrechos. La foto fija del ejercicio sigue siendo una pregunta distinta. En ella los intereses se mantienen como si nunca se hubiese cobrado el recargo.

## 1. Qué rendimiento reciben los partícipes

La nueva prueba empieza con **Sin extra de IA**. El fondo conserva las rentabilidades y comisiones ordinarias de la cartera elegida. La simulación habitual de la consola conserva sus propios ajustes.

**Hipótesis de la 4.4.2** permite reproducir el supuesto anterior. La bonificación bruta teórica equivale al 39,3 % de la fracción de horas desplazadas sin recolocar, dividido entre tres, con un tope del 3,2 % antes de aplicar la escala de la consola. La exposición de cada cartera determina la rentabilidad que recibe. Esta regla suma empleo público y privado y no identifica una empresa que pague ese extra. Se presenta como supuesto externo.

Si existe fondo expuesto se repite el cálculo sin extra, conservando el trabajo y las demás hipótesis. Se compara el rendimiento anual, el saldo acumulado y la pensión. La diferencia de rendimiento incluye la capitalización de años anteriores. El importe que requeriría otra fuente se estima como el exceso positivo de esa diferencia sobre el flujo privado adicional positivo tras operación, inversión, Sociedades atribuible y recargo. Es un contraste de magnitudes. No se asigna a los partícipes el ahorro de la Administración ni se genera una segunda transferencia. Una diferencia cubierta tampoco demuestra propiedad sobre el excedente.

**Prueba de aislamiento.** En el progresivo con fondo común y solo automatización pública, el excedente adicional privado es cero. Con la opción anterior puede aparecer rendimiento adicional. El contraste lo identifica como importe sin explicar con ese flujo. Con la regla inicial del ensayo la pérdida de empleo por sí sola no aumenta la rentabilidad.

## 2. Qué permite afirmar el horizonte de 2070

- **Tensión sostenida** conserva la regla de la Mesa 006. El primer año de una serie de tres con intereses superiores a 9 € por 100 € ingresados y deuda en años de ingresos creciente fecha la señal.
- **Pendiente** indica que al cierre se observan uno o dos años seguidos de tensión sin haber confirmado una serie de tres. Si hubo una serie completa se conserva su primera fecha. Si no hay serie completa ni racha abierta, así se indica.
- **Estable o descendente** exige que la deuda dividida entre los ingresos públicos no suba en ninguno de los cambios 2067–2068, 2068–2069 y 2069–2070. Este criterio propuesto para el ensayo se evalúa aparte. Puede cumplirse con un nivel de deuda elevado o después de una señal anterior.

La captación sostenida aplica el mismo tipo desde el arranque sobre cada excedente neto positivo y vuelve a liquidar el Tesoro. La búsqueda de producción por tarea conserva cinco objetivos y avisa de las rachas pendientes al mostrar el cruce de tensión. Los importes de empleo, pensiones y producción permanecen comunes a los distintos contratos financieros.

## 3. Qué cuesta la emisión

La **pendiente europea** del 100 % conserva la elegida en la consola. El ensayo permite elegir del 25 al 200 % de esa pendiente y compara el 50, 100 y 150 % junto con la selección. Sólo varía la pendiente del recargo por deuda a partir del año de arranque. No se altera el ancla ni se vuelve a sumar el diferencial de referencia. Los escenarios con fórmula anterior conservan esa fórmula.

Para las emisiones efectivas se separan el ancla nominal, el cambio de cupón por indexación, el diferencial de plazo, la prima por deuda, la prima extraordinaria y el efecto medio del suelo por plazos. Su suma reproduce el cupón nuevo. El ajuste del saldo vivo se muestra por separado. Sin emisión se presenta una raya.

La [calibración europea del proyecto](../data/risk-calibration-europe-2026.js) cubre del 43,7 % al 140,8 % de deuda sobre PIB. Se compara la deuda nominal de apertura tras ajustes con el PIB nominal del ejercicio al fijar el precio. Se indican la primera emisión fuera del intervalo y la primera que alcanza el límite de prima por deuda, hasta 2070. El límite no garantiza financiación. El PIB interviene en la cotización, mientras la señal de caja utiliza los ingresos públicos.

## 4. De dónde procede cada cambio de deuda

Cada combinación de deuda heredada y nueva emisión dispone de un control sin automatización con idénticos contratos, precios, demanda, suelo y reglas de prima. El desglose sigue este orden.

1. Partir del control sin automatización con deuda nominal.
2. Cambiar solo el contrato en ese control.
3. Añadir automatización sin recargo, conservando el contrato.
4. Incorporar el recargo sobre el neto.

Cada paso explica la variación de deuda mediante el cambio acumulado del déficit primario, el de los intereses, los ajustes de principal y el cambio en caja. Los flujos de cada año se acumulan en nominal y se dividen por el índice del año consultado. El cambio de caja se toma al cierre. El efecto de intereses ya forma parte del cambio de deuda. Las interacciones dependen del orden elegido.

Con el ejemplo, precios de costes al −4 % anual, recargo cero, conversión del 100 % a principal indexado y cupón cero, la deuda de 2046 en miles de millones de euros de 2026 pasa de 7.453,52 a 5.738,54 al cambiar el contrato sin automatizar. Sube a 8.402,93 al añadir la automatización con el mismo contrato. El efecto del contrato es −1.714,98 y el de automatizar es +2.664,39.

## 5. Cuándo se conoce el cambio

**Anunciado** conserva el supuesto anterior. Las proyecciones de la cláusula de cierre del Mecanismo de Equidad Intergeneracional (MEI) pueden anticipar el empleo y los precios futuros. **Sobrevenido** reconstruye las evaluaciones previas al arranque sin las perturbaciones del ensayo. Mantiene los puntos de cotización ya decididos, incluidas las subidas pendientes. Las evaluaciones desde el arranque incorporan la nueva proyección y descuentan lo ya programado. La prueba no activa la cláusula en sistemas donde estaba apagada.

En el contraste de 2040 con precios al −4 % se comprueba la igualdad de las cuentas anteriores al cambio sobrevenido y que las cotizaciones posteriores pueden divergir. La tabla muestra los puntos adicionales de tipo y la recaudación que corresponden al recargo del MEI.

## 6. Qué base pagan las máquinas

La capacidad prevista se calcula sobre la producción del control antes del efecto de los recortes de gasto, ponderada por sector y producción de máquinas. Mantiene el supuesto de demanda del ensayo. La realizada utiliza la producción efectiva después de los efectos del ejercicio. El coste efectivo divide operación e inversión por producción realizada.

| Base | Operación | Inversión |
| --- | --- | --- |
| Producción realizada, inicial | Producción efectiva de cada sector | Producción efectiva de cada sector |
| Inversión comprometida | Producción efectiva de cada sector | Capacidad prevista de cada sector |
| Bases de la 4.4.2 | Capacidad pública y producción privada realizada | Capacidad pública y producción privada realizada |

El coste público se incluye una vez en el gasto. El privado se descuenta una vez del excedente. En el ensayo con recorte del 20 % del resto del gasto en 2046, operación del 10 % e inversión del 20 %, el modo inicial aplica el 30 % sobre la producción de ambos sectores. La regla anterior calculaba el 31,57 % efectivo en el público.

## Reproducción y CSV

```sh
npm run sim -- --ensayo docs/ejemplo-ensayo-4.4.3.json
```

Añade `--umbrales 2046` para incluir los tipos de captación y las búsquedas de producción. Las búsquedas de producción recalculan cohortes y pueden tardar varios minutos. Los ajustes del ensayo no forman parte del almacenamiento de escenarios.

| Campo del JSON | Valor inicial | Alternativas |
| --- | --- | --- |
| `capitalBoost` | `none` | `legacy` para la bonificación anterior |
| `timing` | `announced` | `surprise` para el cambio sobrevenido |
| `costMode` | `realized` | `committed` o `legacy` |
| `riskSlope` | 100 | Del 25 al 200 % sobre la pendiente europea |

Los archivos de ensayo antiguos se aceptan y los campos omitidos toman los nuevos valores iniciales. Para reproducir las hipótesis de la 4.4.2, usa `capitalBoost=legacy`, `costMode=legacy`, `timing=announced` y `riskSlope=100`.

El CSV identifica los controles mediante `baseFiscal=control` y los empareja por contrato anterior y tipo de emisión. Hay 8 trayectorias sin conversión o 32 con conversión, de 45 ejercicios por sistema. Las notas recogen el contraste de pendientes. Las columnas incluyen rachas pendientes, estabilidad al cierre, fechas de extrapolación y tope, componentes del cupón, efectos sobre la deuda, rendimiento adicional y costes por sector. El CSV es una salida de análisis independiente del formato de la biblioteca.
