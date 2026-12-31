# Automatización y deuda · 4.4.1

[Comparación de la Mesa 029 en cuatro años y cuatro sendas de precios](MESA-029-4.4.1.md) · [CSV de los 128 casos](MESA-029-4.4.1.csv) · [Mecánica del trabajo, producción y excedente de la 4.4.0](AUTOMATIZACION-4.4.0.md)

Son supuestos experimentales pendientes de validación. La Mesa 029 continúa abierta. La comparación no presupone que los acreedores acepten una conversión. Pensiones Lab emplea el índice general de precios. La cesta de vida, la copropiedad y el Dividendo pertenecen a Demarquía Lab.

## Uso en la consola

En **Automatización y deuda**, abre el sexto bloque. El suelo nominal comienza activo al 0 % y se puede desactivar. La conversión de deuda anterior comienza en el 0 %. Con ambos ajustes apagados se reproduce la comparación de la 4.4.0. Al activar la conversión aparecen seis filas adicionales junto a las siete originales. Se comparan los mismos tres recargos y dos emisiones nuevas con y sin conversión sobre una única economía automatizada. La referencia sin automatizar conserva la deuda heredada nominal. El suelo, cuando se elige, también se aplica a sus nuevas emisiones.

Al consultar otro año se muestran las horas públicas y privadas automatizadas como porcentaje de todas las horas. En la rampa propia aparece además la equivalencia de los dos techos junto al calendario. El peso sectorial procede de la remuneración de referencia del año. Por eso puede variar después de alcanzar el techo sectorial. La prueba es temporal y se descarta al cerrar. Se mantienen las exclusiones de 1985, carteras cautivas, reestructuraciones ordinarias y ausencia de trabajo remunerado.

## 1. Deuda heredada y cobros de los tenedores

La conversión experimental se hace a la par al abrir el ejercicio elegido, antes de la variación de precios de ese ejercicio. El índice de entrada es el del cierre anterior. Cada lote vivo emitido antes del comienzo se divide una sola vez. La parte nominal mantiene vencimiento y cupón. La convertida conserva el vencimiento, tiene cupón real cero y actualiza su principal por el índice general completo, independientemente de la indexación contratada para emisiones futuras. El registro de bonos no identifica la residencia del titular. Una fracción común evita inventar el reparto.

Un lote convertido de nominal inicial B vale B × índice actual / índice de entrada antes de amortizar. Una caída de 1 a 0,20 lleva 300 a 60 si el lote sigue vivo. Si ya se devolvieron 150 con índice 1, se pagan otros 30 y el total es 180. Una subida aumenta el principal. El Tesoro mantiene vencimientos, refinanciación, caja y recompras proporcionales. Las comprobaciones reconcilian el nominal de cierre con la apertura, los dos ajustes de principal, las emisiones, los vencimientos y las recompras.

**Qué pierde o gana el titular.** Se guarda el cupón y el nominal de referencia de cada lote convertido. Se comparan las mismas fechas y proporciones de amortización. Los lotes vencidos o recomprados devengan medio cupón en el año, según la regla del Tesoro. El menor cobro es el cupón original omitido más el principal original amortizado menos el principal convertido amortizado. Un resultado negativo indica mayor cobro. La diferencia se divide por el índice del año. El acumulado suma estos importes reales sin descontar. La actualización del saldo vivo se informa por separado. Sumársela a la pérdida de caja duplicaría importes al vencimiento.

El efecto en deuda pública incluye el cambio de cupones, la indexación del principal pendiente y los cambios de emisión, intereses y primas posteriores. La diferencia de deuda entre dos sendas puede superar la diferencia acumulada de cobros. No se valoran carteras a mercado ni se predice la aceptación del canje.

## 2. Suelo de emisión y medidas de tensión

La nueva emisión y la refinanciación contratadas desde el arranque admiten un suelo experimental del 0 al 10 % anual. El límite se aplica a cada plazo tras su diferencial y prima. La deuda anterior sin convertir conserva el contrato original. En la emisión nueva indexada se entiende por nominal el rendimiento total esperado al emitir, que incluye la variación esperada del principal. Esta convención permite comparar el mismo mínimo nominal en las dos emisiones. La inflación futura efectiva puede diferir de la esperada.

Para cada plazo, si L es la fracción de indexación multiplicada por la inflación del año, el cupón aplicado es el mayor entre el cupón de la 4.4.0 y (1 + suelo) / (1 + L) − 1. Desactivado el suelo se conserva el cupón de la 4.4.0. El rendimiento nominal esperado es (1 + cupón) × (1 + L) − 1 y el real resulta de dividir el factor nominal por 1 + inflación y restar 1. A −4 %, el suelo nominal cero equivale como mínimo a un 4,1667 % real en la emisión nueva. La indexada puede pagar un cupón mayor mientras disminuye su principal. El suelo no afecta al lote antiguo convertido a cupón real cero.

El ensayo calcula el cupón medio ponderado para financiar el semestre de emisión con el Tesoro ordinario. Anota después el cupón individual de cada vencimiento para los ejercicios siguientes. La prima se calcula con el saldo de apertura ya actualizado. No se introduce una garantía de rentabilidad ex post.

La consola enfrenta intereses por 100 € ingresados y deuda en años de ingresos. Avisa si sus variaciones frente al año anterior tienen signo contrario. Se mantiene la señal de la Mesa 006, que exige tres ejercicios consecutivos con más de 9 € de intereses por cada 100 € ingresados y deuda en años de ingresos creciente. Se fecha el primero. El ajuste del principal no se añade a los intereses para decidir esa señal. La columna de interés más ajuste muestra por qué la fecha aislada puede inducir a error.

## 3. Rendimiento bruto y neto de equilibrio

Tras calcular, elige el año y pulsa **Buscar los cuatro rendimientos mínimos**. Puede tardar varios minutos. Es posible cancelar. Se usa el recargo elegido sobre el excedente neto positivo, deuda nominal sin conversión y el suelo elegido. Así se comparan los cuatro objetivos con el mismo contrato de referencia. Los tres primeros se refieren al año consultado.

1. El primario tras el recargo alcanza el del control sin automatizar.
2. El primario tras el recargo alcanza cero.
3. El primario tras el recargo cubre los intereses del caso sin recargo en ese año, como en la tabla de necesidades.
4. La trayectoria de deuda recalculada con el recargo no registra tensión sostenida hasta 2070. Este criterio no exige deuda cero, equilibrio anual ni suficiencia de la pensión.

Se sondean los rendimientos brutos 1, 1,25, 1,5, 2, 3 y 4 veces el puesto. Se acota el primer intervalo que cumple cada objetivo por bisección hasta un punto porcentual bruto. El resultado es el extremo que cumple, sin redondear las cuentas antes de comparar. La producción neta por puesto es la bruta multiplicada por 1 menos las fracciones de operación e inversión. No se confunde con el excedente fiscal después de remuneraciones e impuestos. Se calcula una sola vez el control sin automatizar. Cada prueba vuelve a simular las cohortes con la productividad elegida y comparte resultados entre objetivos y años.

La búsqueda supone respuesta monótona. Muestra los retrocesos observados y avisa si no detecta solución en el rango. Una isla estrecha puede quedar entre los sondeos. Si no se automatiza ninguna hora en todo el recorrido se indica que falta una base. Cuando el escenario rebasa el dominio de las cohortes se informa del error, sin convertirlo en un resultado económico.

## 4. Series sin navegador

Desde la raíz del proyecto, el archivo de ejemplo usa precios al −4 %, emisión nueva indexada al 100 % en las filas correspondientes, conversión al 50 % y suelo nominal cero. Para una primera comprobación basta el primer comando.

~~~sh
npm run sim -- --ensayo docs/ejemplo-ensayo-4.4.1.json --salida series-ensayo.csv
npm run sim -- --ensayo ajustes.json --umbrales 2046 --salida resultados.csv escenario.json
~~~

Sin archivo de escenario se aplican las reglas de hoy. Se pueden pasar varios escenarios compatibles. El JSON de ensayo solo contiene ajustes de la prueba. Se combina con los valores iniciales de cada escenario. Se rechazan las claves desconocidas. El modo de ensayo excluye los modos de diccionario y sistemas de las series ordinarias. El CSV es de análisis y no se importa como escenario.

Para repetir los umbrales de 2046, usa como `ajustes.json` el siguiente objeto. Cambia `operation` e `investment` a 10 para el coste total del 20 %.

~~~json
{"schedule":"custom","start":2027,"pace":2,"privateCap":45,"publicCap":0,"redeploy":0,"machine":100,"pass":100,"support":40,"prices":"active","operation":0,"investment":0,"tax":50,"indexing":100,"floorEnabled":true,"floor":0,"conversion":0}
~~~

Para las tablas de deuda, usa el ejemplo y alterna `inflation` entre 2, 0, −2 y −4. Usa `conversion` de 0, 50 y 100. Apaga `floorEnabled` para la referencia sin suelo ni conversión. Deja `prices` en `cost` y `tax` en cero. Las filas `none` son las de automatización sin recargo.

**Columnas.** Separador de punto y coma, coma decimal, comentarios iniciales con versión y supuestos. Una fila por escenario, alternativa y año, de 2026 a 2070. La búsqueda opcional añade un comentario con el año y los cuatro objetivos. `machine` son puntos de producción bruta y `net` en ese comentario es el múltiplo neto. `null` indica ausencia de solución detectada o de automatización para el conjunto.

- `baseFiscal` distingue `control`, `none`, `gross` y `net`. `conversionPct` se refiere a la deuda heredada. `indexada` identifica el contrato nuevo. `tension` data el inicio de la primera señal.
- `burden` son euros por 100 y `years` son años de ingresos. `opposite` señala qué variable sube si la otra baja. `realRate`, `coupon` y `expectedNominal` son porcentajes anuales. `floorBinding` indica si actuó el suelo.
- `adjustment` suma `inheritedAdjustment` y `newAdjustment`. `holderLoss` suma `couponLost` y `principalLost`. `holderCumulative` acumula esos menores cobros. `convertedPaid` es el principal convertido pagado.
- `allHours`, `privateHours` y `publicHours` son porcentajes de las horas totales. `publicWeight` es una fracción. `pension` está en euros mensuales de 2026. Las magnitudes monetarias anuales y saldos están en euros de 2026 salvo `nominal`, en euros corrientes. En las series, `net` designa el excedente en euros.
