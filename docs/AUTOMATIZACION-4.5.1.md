# Pensiones Lab 4.5.1 · Automatización y empleo temporal

## Cómo probarlo

Abre **Vista rápida → Probar medidas → Automatización y empleo**. Se mantiene la partida sin automatización. En el teléfono se comparan reparto y la alternativa elegida con las mismas palancas. Para cambiar el sector público, los plazos, los impuestos o las compras usa en la consola **Automatización y deuda**.

**Recolocación sostenida.** Introduce horas del total, fecha objetivo y porcentaje recolocado. La rampa lineal empieza en 2027. Con el 20 % en 2040 y la mitad recolocada quedan 10 de cada 100 horas de referencia sin recolocar. La tarea automatizada mantiene la producción de referencia y el nuevo empleo aporta su propio trabajo. El puesto recuperado conserva su salario. El ejemplo utiliza ayuda del 40 %, fiscalidad ordinaria y los supuestos iniciales del motor.

**Recolocación temporal.** Elige «Temporal · oficina y robots» en el teléfono o «Oficina, IA autónoma y robots» en el ensayo. La propuesta de más del 70 % de sustitución antes de 2035 y la posible robotización en 2040–2045 son hipótesis. No hay un censo de ocupaciones en el modelo. Se ensayan fracciones de horas privadas. Ni una exposición a IA ni una hora automatizada identifican un despido.

| Palanca del ejemplo móvil | Valor inicial al elegir etapas | Qué se puede contrastar |
|---|---:|---|
| Oficina en las horas privadas | 40 % | Cambiar el peso de oficina sin cambiar el ritmo |
| Sustitución de oficina | 75 % en 2034 | Menos sustitución o una fecha posterior |
| Recolocación inicial | 50 % | Desde ninguna hasta toda la fracción desplazada |
| Salario y producción del nuevo puesto asistido | 125 % y 150 % | Una prima salarial distinta de la mejora de productividad |
| Autonomía de IA | 2035 | Elegir «Después de 2070» y mantener el resto idéntico |
| Acceso al trabajo manual y salario | 60 % y 80 % | Variar el acceso o la remuneración por separado |
| Sustitución de horas manuales | 100 % entre 2040 y 2045 | Cero, parcial, otra velocidad u otro final |

Son cifras de ensayo, sin ajuste a una fecha de tensión. La consola hereda la recolocación y ayuda del escenario al abrir un ensayo propio. Un enlace temporal lleva las medidas de la vista rápida para revisar la alternativa en el diálogo, sin importarla ni aplicarla. El cierre descarta el ensayo. El enlace ordinario pasa por la revisión de importación. Los enlaces v1 conservan su interpretación, los v2 enumeran solo los controles aplicables. No se cambia el formato de los escenarios ni se lee la biblioteca desde el móvil.

### Lectura de las etapas

1. Oficina y manual son grupos disjuntos del trabajo privado de referencia. La IA sustituye 0,40 × 0,75 = 0,30 de las horas privadas en el ejemplo al alcanzar el objetivo. Ponderar por la fracción privada del año da su peso sobre todas las horas. El calendario por etapas deja intacto el trabajo público. Cada rampa incluye el año inicial y el final.
2. El trabajo que hacía una persona antes del desplazamiento pasa a la máquina. Un empleo **nuevo** complementario requiere a la persona para producir. Su salario y su producción se calculan por separado. Termina al llegar la autonomía. El calendario no asigna automáticamente a otra máquina la producción adicional del puesto complementario.
3. Los desplazados de oficina todavía dentro del plazo pueden pasar a tareas manuales. La fracción que encuentra esa salida se limita por el acceso supuesto y por el tamaño del sector manual. Disminuye con la proporción de horas manuales ya robotizadas. Se modelan oportunidades adicionales de trabajo, sin estimar empíricamente las vacantes. Los desplazados manuales originales no pasan a una tercera ocupación en esta hipótesis.
4. Si el puesto desaparece, su salario y su aportación laboral pasan a cero. La ayuda se calcula aparte. La espera y la duración son comunes a las dos etapas. La fecha de autonomía corta el empleo asistido aunque quedara plazo. Con equipos por instalación solo se sustituyen tareas cubiertas por capacidad en servicio, asignada primero a la oficina. Se supone capacidad intercambiable. El escenario rápido carece de inversión, averías y costes de maquinaria. No se extrapola a una sociedad sin base salarial.

Para aislar el efecto de la duración, comparar **el mismo perfil por etapas** cambiando solo la fecha de autonomía. Para aislar la robotización, repetir cambiando solo la fracción manual sustituida. El perfil sostenido aplica una cuota al total y el temporal usa grupos privados. Compararlos directamente mezcla efectos.

## Leer el mapa de calor

La altura representa pensión, fondo o deuda. El color de cada línea y de su banda representa la caja pública en cada año. El círculo y el trazo continuo identifican reparto. El rombo y los trazos discontinuos identifican la alternativa. La fecha seleccionada tiene lectura en texto, incluida la causa en «¿Qué indican los colores?».

| Señal | Regla sin redondear |
|---|---|
| Gris | Apertura o comparación imposible |
| Verde | Sin aviso fiscal |
| Ámbar | Financiación bruta superior a 40 por 100 ingresados o intereses superiores a 9 sin aumento de la deuda en años de ingresos |
| Naranja | Intereses superiores a 9 por 100 ingresados y deuda en años de ingresos al alza durante uno o dos ejercicios consecutivos |
| Rojo | Tercer ejercicio consecutivo y siguientes mientras siga la condición |

Se distingue el inicio de la primera racha confirmada del año en que se pudo confirmar. Un hueco interrumpe los contadores. Un año posterior puede recuperar otro color. La racha incompleta al final permanece pendiente. El indicador no declara impago. En Pensión se señala aparte si la pensión media cae bajo el 40 % del salario efectivo por persona. La deuda/PIB por sí sola no determina ningún color.

## Riesgos, equipos y caja

- El contraste de mercado aplica −30 puntos de retorno en **2035**. El de obsolescencia retira el 50 % del equipo anterior todavía vivo en **2039**. Se conserva el calendario del motor y se rectifica la guía de la 4.5.0. El panel distingue un supuesto idéntico, la falta de cartera o de equipos afectados y los casos fuera de alcance. La fecha programada por sí sola no acredita una pérdida.
- La política de partida pide la reposición al vencer. La alternativa anticipa el pedido por el plazo de entrega, según el objetivo vigente. Descuenta la capacidad ya encargada que seguirá viva al instalar. No prevé averías futuras. Se paga al pedir. Al cambiar únicamente la reposición y recalcular en el mismo diálogo, se conservan ambos resúmenes para comparar compras, servicio, años completos sin servicio con objetivo positivo y pedidos en tránsito al cierre. Un año equivalente suma el servicio de un año al 100 % del sector o dos al 50 %.
- Un presupuesto autorizado puede superar la caja. La opción de exigir caja utiliza un saldo inicial privado y una aportación de capital externa limitada por año, en millones de euros de 2026. Se desembolsa lo necesario dentro del límite, sin imputar préstamos, intereses o nuevas rentabilidades al fondo. La inversión pública permanece en el Estado. La suscripción de ese capital y su rentabilidad futura quedan como supuestos externos.
- El saldo inicial más la aportación disponible limita los pedidos. El resultado corriente se conoce después de pagar al proveedor. **Cierre = apertura + capital externo − pago + operación después de impuestos − reparto**. El flujo neto ya descuenta la compra. La amortización y las bajas afectan al resultado sin repetir el pago. El déficit de operación pendiente se muestra y reduce el saldo del ejercicio siguiente. No se convierte en crédito disponible.
- El motor recalcula los pedidos hasta conciliarlos con las cohortes y con el recargo neto elegido. Si no concilia, avisa. Los contrastes de otros tipos o bases mantienen fijos esos pedidos y solo recalculan el Tesoro. No demuestran que la misma inversión pudiera financiarse cambiando el impuesto. Para comprobar otro tipo sobre el neto, cambia la palanca y vuelve a calcular.

## Hogares y límites

Se distinguen los recorridos sin exposición, sin trabajo, en espera, con recolocación y con restitución del empleo de referencia al dejar de operar la máquina. Los ejemplos condicionales se presentan sin ponderar y se eliminan recorridos repetidos. En el ejemplo manual de origen se observa la primera sustitución. El ejemplo de continuidad manual conserva su vacante hasta agotarse las oportunidades o el plazo.

La primera recuperación compara dos ejercicios contiguos. La mantenida exige al menos dos años consecutivos sin carencia hasta el final observado, sin huecos. Se cuentan recaídas, meses descubiertos y pérdidas frente al mismo hogar de control, separadas del cambio de margen que incluye mejoras. Se reinicia el colchón cada enero. La pensión es la media pagada a la generación y no una pensión individual deducida del último salario.

La metodología ordinaria y sus referencias de 2026–2070 se conservan. Se versiona el ensayo y el contrato de enlaces. Los cambios de País X se trasladan como distinciones contables entre presupuesto, financiación, pedido, instalación, uso y reposición. No se han importado parámetros de Demarquía Lab ni asignado una clasificación a los sistemas.

## Comprobación local · 31 de diciembre de 2026

**17 pruebas específicas superadas** con Node. Se ejecutaron `tests/quick-view.test.mjs`, `tests/cash-stress-220.test.mjs`, `tests/automation-450.test.mjs` y `tests/automation-451.test.mjs`. Se comprobaron las trayectorias anuales ordinarias de partida frente a la referencia, enlaces, huecos, umbrales, servicio, pagos, salarios, ayudas, exposición, recaídas y hogares de control. Una expectativa de la prueba de caja confundía reparto con cierre. Con 7 iniciales, 5 de capital y un flujo neto de 10 que ya descontaba la compra, tras 2 de recargo y 4 distribuidos el saldo es 16. Quedaron comprobados ambos importes y la identidad de caja.

### Prueba en Chrome

**Compilación local y Chrome 159.0.8154.113** con perfil temporal, datos ficticios y tráfico limitado a la propia prueba. Se comprobó la vista rápida a 320 y 360 píxeles de ancho y la consola de escritorio. Los tres indicadores, las bandas fiscales, la lectura del año, la revisión de la propuesta ordinaria, su cancelación y la apertura y cálculo del ensayo temporal funcionaron. El almacenamiento del perfil de prueba fue idéntico antes y después, incluido un escenario ficticio guardado. No se consultaron preferencias personales.

- Sin cambios, el inicio de la primera racha fiscal fue 2049 en reparto y 2043 en progresivo. Se confirmó en 2051 y 2045.
- Con el 20 % del trabajo automatizado en 2040 y recolocación sostenida del 50 %, en 2045 se observó reparto sin aviso y progresivo en el cuarto año de tensión. La pensión media representaba el 65,8 % y el 60,7 % del salario respectivamente. La señal roja fiscal coexistió con una pensión por encima del umbral.
- En la trayectoria temporal se elevó el salario asistido al 150 % para comprobar el traslado del ajuste. Con el 40 % privado de oficina, sustitución del 75 %, recolocación del 50 %, acceso manual del 60 % y robotización manual completa en 2045, el trabajo recolocado representó el 11,8 % de las horas totales en 2034, el 7,1 % en 2035 y el 0 % en 2045. La prueba muestra el efecto de los supuestos, no la probabilidad de esas fechas.
- Se contrastaron en Chrome dos políticas de compra con idénticos supuestos de vida de dos años, entrega de un año, techo privado del 20 %, presupuesto del 100 %, caja inicial de 900.000 M€, aportación externa cero y corte de financiación tras 2032. El panel conservó las dos filas sectoriales de cada cálculo. En esta prueba deliberadamente extrema, la anticipación elevó el servicio privado acumulado de 0,8 a 1,2 años equivalentes y también elevó los pagos.

#### Cómo reproducir el recorrido comprobado

1. Abrir la compilación local con un perfil limpio de Chrome, guardar en la consola un escenario de prueba llamado `Ficticio451` y tomar como referencia el contenido de `localStorage` de ese perfil.
2. En la vista rápida a 320 × 820, comprobar el enlace inicial v1. Elegir reparto y mixto progresivo, pensión, automatización sostenida del 20 % en 2040, recolocación del 50 % y año de lectura 2045. Cambiar a deuda y a fondo. El enlace v2 conserva los parámetros.
3. A 360 × 800, seleccionar las etapas de oficina y robots con el salario asistido al 150 %. Mover la lectura entre 2034, 2035 y 2045. Comprobar la reducción de horas recolocadas y que el ancho de la página cabe en la ventana.
4. Volver al escritorio a 1440 × 940. Abrir el enlace de automatización sostenida y cancelar la revisión de importación. Abrir el enlace por etapas y verificar que el diálogo muestra calendario temporal, salario del 150 % y recolocación del 50 %. Calcular hasta 2070 y cerrar.
5. Comparar las claves y los valores del almacenamiento después de la vista rápida, la cancelación y el cierre. Los tres controles coincidieron con la referencia, incluido el escenario ficticio.

![Chrome a 320 píxeles, pensión y mapa de calor en 2045](Chrome-4.5.1-movil.png)

*Captura de la prueba del paso 2. La línea continua muestra 2108 € al mes en reparto. La discontinua muestra 1944 € en mixto progresivo. Los colores corresponden a la situación fiscal de ese año.*

**Alcance.** Se usaron ventanas estrechas de Chrome de escritorio. Quedan fuera un teléfono físico, la validación empírica de las ocupaciones, la batería completa y la publicación. El MCP mantiene una referencia separada al commit limpio del motor y comprueba su identidad al iniciar cada sesión.
