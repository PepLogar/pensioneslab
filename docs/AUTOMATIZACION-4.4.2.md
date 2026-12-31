# Automatización y deuda · Pensiones Lab 4.4.2

En la consola, abre **Automatización y deuda**. El ensayo usa una copia temporal del escenario. Las palancas de la prueba se descartan al cerrar. Las fórmulas experimentales cambian a `automatizacion-4.4.2`. La vista rápida y las simulaciones ordinarias conservan `actuarial-4.2.60`.

## Un ejemplo para separar las preguntas

El [ejemplo reproducible](ejemplo-ensayo-4.4.2.json) parte de las reglas de hoy del programa. Desde 2027 automatiza dos puntos del trabajo privado al año hasta el 45 % de ese sector. El techo público es cero. Supone igual producción por tarea, ninguna recolocación, ayuda del 40 %, costes de operación e inversión omitidos, precios de la consola y emisión nominal con suelo cero. Conserva la deuda anterior. Compara un recargo del 50 % sobre dos bases.

En 2046 el excedente privado adicional neto es de **348,41 mil millones de euros de 2026**. Las preguntas siguientes dan resultados distintos aunque se usen las mismas cohortes.

| Pregunta | Resultado del ejemplo |
| --- | ---: |
| ¿Qué porcentaje del neto igualaría el saldo primario sin automatización? | 61,54 % |
| ¿Qué porcentaje equilibraría el saldo antes de intereses? | 76,87 % |
| ¿Cuánto exigiría cubrir además los intereses calculados sin recargo? | 131,50 % |
| ¿Qué tipo mantenido desde 2027 cubriría el saldo final de 2046, recalculando deuda e intereses? | 92,11 % falla y 92,12 % cumple |
| ¿Qué tipo mantenido evita la señal de tensión sostenida hasta 2070? | 70,72 % falla y 70,73 % cumple |

Con el 50 % sobre el neto, el saldo final de 2046 es −200,68 mil millones y la primera señal corresponde a 2046. Al 100 %, el saldo de ese año es +37,36 mil millones. El 131,50 % de la foto fija no tiene en cuenta las menores necesidades de financiación de los años anteriores. Ausencia de señal, presupuesto equilibrado y deuda amortizada son tres criterios diferentes.

Son resultados condicionales de una prueba de sensibilidad. Los intervalos son numéricos y no miden incertidumbre empírica. El ejemplo no describe el escenario personal del lector.

## 1. De dónde sale la base privada

En cada ejercicio se calcula un control sin automatización con los mismos precios y demanda. Se conserva el supuesto de remuneración media de referencia por hora. La fracción pública del control separa las horas. La producción privada se obtiene de la producción realizada según el peso de la producción humana y automática privada en el total.

- La variación bruta privada es la variación de producción privada a coste de factores menos la variación de remuneración privada con cargas.
- La base que mueve Sociedades y las aproximaciones de rentas del capital parte del excedente agregado del control de ese año y suma exclusivamente esa variación privada. Se mantiene la comprobación de que la remuneración agregada cabe en la renta generada. El mismo cálculo alimenta el desglose de la prueba.
- El excedente adicional neto descuenta la parte atribuible del incremento de Sociedades, acotada al aumento bruto positivo, la operación y la inversión anual equivalente. El ahorro salarial ya está incluido. La nómina y los costes de las máquinas públicas afectan a las cuentas de la Administración.

**Control de aislamiento.** Al intercambiar los techos del ejemplo y automatizar solo la Administración, su remuneración baja en 103.972 millones en 2046. Con producción y nómina privadas iguales a la referencia, la variación de Sociedades queda en cero al céntimo. La 4.4.1 añadía unos 7.701 millones. El IRPF salarial, las prestaciones y el consumo pueden seguir respondiendo a la variación de empleo. Un cambio efectivo en salarios privados o producción también puede alterar el excedente.

## 2. Captación sostenida

La foto fija divide cada necesidad positiva del ejercicio por el neto adicional positivo. Si falta base, se muestra una raya. En la última fila se toman los intereses sin recargo bajo los mismos contratos de deuda.

Para cada tipo candidato se recauda cada año ese porcentaje del neto positivo. El Tesoro vuelve a calcular primas, cupones, caja, vencimientos, recompras y emisiones desde el arranque. Se reutilizan las cohortes y se buscan por separado un saldo final mayor o igual a cero en el año elegido y la ausencia de señal sostenida hasta 2070. Se conserva el resultado al 0 % si ya cumple. Se distingue la falta de base positiva de la ausencia de cruce observado. Los sondeos avanzan diez puntos y refinan el primer intervalo observado a 0,01 puntos porcentuales.

## 3. Cuatro contratos para la deuda anterior

La conversión inicial sigue al 0 %. Al elegir una fracción positiva se compara el contrato original con tres cambios sobre esa misma fracción. El resto conserva sus condiciones. La nueva emisión se elige aparte. El índice es el de precios generales. La parte heredada indexada sigue el índice completo desde el arranque. En las emisiones nuevas la fracción de indexación se aplica desde el ejercicio siguiente.

| Principal heredado | Cupón | Código |
| --- | --- | --- |
| Nominal | Original | `nominal-original`, referencia sin conversión |
| Nominal | Cero | `nominal-zero` |
| Indexado | Tipo original sobre el principal actualizado | `indexed-original` |
| Indexado | Cero | `indexed-zero`, opción previa del ensayo |

Se respetan los vencimientos y se comparan las mismas fracciones recompradas. La pérdida del tenedor suma la diferencia entre cupones de referencia y efectivos y la diferencia de principal realmente amortizado. Las amortizaciones devengan medio cupón según la convención del Tesoro. El ajuste pendiente se informa aparte. Una pérdida negativa significa que el tenedor cobra más. El canje es una hipótesis de la Mesa 029. No se presupone su aceptación.

**Ejemplo de separación.** Con el mismo calendario, precios de costes al −4 % anual, recargo cero, emisión nominal, suelo cero y conversión del 100 % donde proceda, se obtienen estas cifras.

| Deuda anterior | Deuda en años de ingresos en 2046 | Inicio de tensión hasta 2070 |
| --- | ---: | ---: |
| Contrato original | 9,90 | 2051 |
| Solo retirar el cupón | 9,19 | 2052 |
| Solo indexar el principal | 8,76 | 2053 |
| Indexar y retirar el cupón | 8,21 | 2054 |

## 4. Caja, coste y refinanciación

Por 100 € de ingresos se muestran intereses de caja, intereses más ajuste de principal y necesidad bruta. Esta última suma vencimientos y la parte positiva de la necesidad de financiación antes de usar caja. La emisión efectiva y el capital refinanciado aparecen en el detalle. El ajuste del saldo vivo puede ser negativo. Sumárselo también al pago de intereses duplicaría su efecto en la deuda.

En el caso de precios al −4 % sin convertir deuda anterior, cambiar de emisión nominal a indexada al 100 % eleva en 2046 los intereses de caja de 1,53 a 40,48 por cada 100 € ingresados. Al incorporar el ajuste de principal, el coste pasa de 1,53 a 3,18. La deuda pasa de 9,90 a 10,18 años de ingresos. Es una razón para leer conjuntamente los indicadores.

La señal de la Mesa 006 sigue fechando el primero de tres años seguidos con intereses superiores a 9 € por cada 100 € ingresados y deuda en años de ingresos creciente. Se muestra también el cambio anual de esta última. El coste ajustado y la necesidad bruta no añaden umbrales de veredicto.

## 5. Qué queda en el sector privado

Se resta del neto firmado el recargo efectivo. Se muestran el déficit de ese flujo, la parte que añade el recargo y el primer año negativo. Con costes de operación e inversión del 30 % cada uno, el ejemplo de 2046 deja −117,37 mil millones antes del recargo. Sobre el neto positivo se recauda cero. Sobre la producción privada automática, el 50 % recauda 388,14 mil millones y deja −505,51 mil millones. El ensayo mantiene la inversión y el cobro. No supone que el proyecto pueda financiar la diferencia ni permite deducir la solvencia de una empresa concreta.

## 6. Producción necesaria y reproducción

**Buscar la producción necesaria por tarea** mantiene el recargo sobre el neto y los contratos elegidos. Recalcula las cohortes entre 1 y 4 veces la producción sustituida. Comparte las muestras de los cinco objetivos, vuelve a acotar si otro objetivo descubre un éxito anterior e informa del punto inferior que falla y de los retrocesos observados. La precisión de la producción bruta es 0,01 veces. El rendimiento neto descuenta operación e inversión. Los sondeos pueden omitir una franja estrecha. Si el escenario excede los límites del motor se interrumpe el cálculo. La búsqueda puede tardar varios minutos y se puede cancelar.

```sh
npm run sim -- --ensayo docs/ejemplo-ensayo-4.4.2.json --umbrales 2046
```

Sin `--umbrales` se exportan solo las series. `legacy` selecciona la parte convertida y `issuance` admite `nominal` o `indexed`. Los ficheros anteriores reciben los valores predeterminados. La consola detalla los contratos elegidos frente a la referencia. El CSV conserva las siete sendas básicas y, si hay conversión, las seis combinaciones fiscales y de emisión de cada una de las tres variantes adicionales. Son 315 o 1.125 filas por sistema. Cada `full` usa los intereses sin recargo del contrato de su fila. `adjustedPer100`, `needPer100`, `privateAfterTax` y `privateGap` permiten reconstruir las nuevas lecturas.

Este CSV de investigación no sustituye al archivo de escenarios de la consola. La [serie de la 4.4.1](MESA-029-4.4.1.md) queda como resultado histórico con su metodología original.
