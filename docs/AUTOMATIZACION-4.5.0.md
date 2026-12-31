# Pensiones Lab 4.5.0 · De la inversión al hogar

La pregunta es qué cambia para el empleo, la jubilación y las cuentas públicas cuando una máquina tarda en llegar, deja de servir o necesita financiación. Se comparan hipótesis españolas. El ensayo carece de datos longitudinales que identifiquen la trayectoria real de cada hogar.

## Cómo probarlo

1. En **Consola → Automatización y deuda**, calcula primero con coste anual equivalente. Si el escenario carece de calendario de automatización, elige «Rampa propia». Las dos opciones arrancan en una copia temporal.
2. Cambia a **Equipos por instalación**. Prueba un año de entrega, vida útil de cinco años y después corta la financiación. Comprueba en qué ejercicio se paga, se trabaja y se pierde la capacidad. Cambia una palanca cada vez.
3. En **Equipos y destino del excedente**, compara una participación del fondo del 0 % con otra positiva en un sistema que tenga activos. Se identifica qué parte del rendimiento ya registrado podría explicarse así.
4. Abre **Hogares** y compara el margen de un mismo perfil en ambas trayectorias. La fecha del primer déficit y su recuperación pueden contar una historia distinta de la media. En **Riesgos aislados y combinados** se ven los supuestos antes de calcular. La prueba larga se ejecuta en un trabajador local y se puede cancelar.
5. **Guardar informe del ensayo** descarga JSON con configuración, hipótesis, unidades, series, hogares y los contrastes que se hayan ejecutado. Es un informe de investigación que incluye tus ajustes económicos. Guarda tus escenarios con las funciones habituales de la consola.

## 1 · Qué se conserva

La aplicación pasa de 4.4.3 a 4.5.0 y el ensayo se identifica como `automatizacion-4.5.0`. Continúan la metodología nacional `actuarial-4.2.60`, la calibración `es-current-2026-12-02-v9`, el estado 55, las claves de almacenamiento y el contrato de enlaces. Ninguna palanca de este ensayo se escribe en la biblioteca, en el reloj o en la configuración activa. Las carreras exportadas incorporan su propia longevidad en formato 5 y admiten los formatos 1–4, con cero adicional en su ausencia.

Se conserva la referencia económica de cuatro sistemas 2026–2070. Se mantienen los archivos históricos de ade29ee y 4.2.13. El nuevo control por filas `rows-bb3d0d4.json` y el de resultados completos `identity-bb3d0d4.json` se tomaron del código de partida bb3d0d4, antes de editar el motor. Se aplicaron los mismos selectores y algoritmos de las pruebas, sin fijar pensiones, deuda ni fechas objetivo en los cálculos. Las huellas detectan cambios de implementación y no validan por sí solas las hipótesis.

Se regeneró `data/external-contrast.json` desde los datos locales con `node scripts/contrast-external.mjs`. Frente al archivo rotulado 4.2.6 solo cambian la versión de aplicación, la metodología declarada y el instante de generación. Las cifras de comparación permanecen iguales. Se incluyó la muestra europea de riesgo en el inventario de Sites y se revisaron las referencias al catálogo.

## 2 · Calendario y comparación

La consola utiliza IA y robots sobre el total, con una regla administrativa aparte. El ensayo aplica IA y robots al trabajo privado y el calendario administrativo al público. Estima el peso público con la remuneración de referencia de cada año, suponiendo igual remuneración por hora. Con el 40 % privado, el 0 % público y un peso público del 20 %, se sustituye el 32 % del total. Se muestran simultáneamente objetivo, ejecución y calendario ordinario.

Se distinguen inicio del contrato y de precios, primer objetivo, compra y horas efectivas. En el cambio sobrevenido las evaluaciones previas del MEI conservan lo que se conocía entonces, incluidos precios ya cambiados. Con la opción anunciada, el MEI puede anticipar el cambio. Cada control sin automatizar conserva idénticos precios, volumen y contrato del Tesoro. El ensayo sustituye la regla fiscal de consola por las variantes sin recargo, sobre producción y sobre excedente. El extra de rentabilidad de IA es opcional, con comparación sin ese extra. La vista rápida sigue usando sus tres medidas sobre los supuestos iniciales.

## 3 · Equipos por sector

Una unidad cubre el 100 % de las horas de referencia del sector, que varían con la economía. Es capacidad relativa. Cada año se retiran los lotes agotados, se aplica la baja anticipada a los instalados en años anteriores y se pide la parte del objetivo pendiente tras contar el inventario y los pedidos en tránsito. Se clasifica como reposición hasta cubrir las bajas acumuladas. El resto amplía capacidad. Una caída del objetivo puede dejar equipos ociosos.

- El límite de compra es una fracción de la producción sectorial de referencia antes del descenso de demanda. El precio por unidad es esa producción por el rendimiento de la máquina y por el porcentaje de compra. Se paga al pedir. El pedido entra en servicio tras el plazo elegido y sirve durante la vida indicada.
- Los pedidos sin financiación y los pendientes de entrega se separan. El volumen perdido por demanda se muestra aparte, sin volver a reducir el PIB. El mantenimiento sigue la capacidad y la operación variable sigue la producción.
- El presupuesto privado representa financiación disponible supuesta. No hay un banco que conceda automáticamente el déficit, ni un cálculo de su solvencia. El Estado carga su compra y operación al gasto. Los lotes en tránsito al cierre permanecen pagados. En la modalidad anual se conserva la aproximación anterior sin inventario.

## 4 · Caja, impuestos y propiedad

El cambio del excedente se calcula sobre la producción privada a coste de factores menos la remuneración, contra el control. La nómina liberada ya entra en esa diferencia. El ahorro público se registra aparte.

En la opción por equipos se deducen operación, amortización lineal desde la instalación y valor pendiente de las bajas de la base de rentas de capital. Se registra con signo la diferencia de Sociedades. La modalidad anual mantiene la atribución fiscal anterior. Se conserva el recargo sobre caja neta positiva o sobre producción bruta, según la comparación.

```text
caja = cambio bruto − operación − compra − Sociedades atribuido − recargo
resultado contable = caja + compra − amortización − baja
distribución = porcentaje × máximo(0, mínimo(caja, resultado contable))
caja = retenida o déficit + reparto al fondo + reparto a otros
rendimiento ya registrado = reparto al fondo + pérdida atribuida + resto
```

En la aproximación anual el coste equivalente ya se deduce y la segunda igualdad se sustituye por resultado igual a caja. La participación se aplica solo con activos de apertura. La pérdida se calcula con el resultado contable negativo y se limita a ese saldo. Una compra puede generar déficit de caja sin pérdida contable. El resto del rendimiento puede incluir otras empresas, valoraciones o inversión exterior. Su origen geográfico queda sin identificar. Esta conciliación no abona dinero adicional al fondo. Cambiar solo el propietario conserva empleo, deuda y pensiones. El impuesto entra en el Tesoro.

## 5 · Hogares

Se cruzan tres nacimientos (1970, 1990 y 2000) con tres deciles (2, 5 y 9) y las vías de recolocación admisibles. Se usa la curva de edad y salario del control emparejado, el cálculo doméstico de `disposable.js` y los pagos a cada generación. Cada perfil supone desplazamiento al comenzar la automatización efectiva y vuelta al trabajo de referencia si termina. Las ramas son condicionales. No se pueden sumar para representar la población.

La edad de cobro arranca con la de la consola y puede variarse. A partir de ella se usa la media efectivamente pagada por año de jubilación a la generación. Cuando falta el denominador se deja sin dato. Se aplica un descuento efectivo ilustrativo a salario, ayuda y pensión. El margen anual descuenta los esenciales. Se muestran el primer déficit, la suma de faltas, los años cubiertos, el primer año que vuelve a cubrir gastos y la situación final. La diferencia acumulada usa solo años comparables.

En el año elegido se prueban doce ingresos iguales el día 1 o el 28 contra gastos el día 15. El saldo inicial se declara para esa prueba de un año. Una necesidad sin cubrir se registra y se arrastra solo el saldo positivo. El informe conserva meses afectados y cuantía. Esta prueba mide el orden de los cobros, sin suponer acceso a crédito.

## 6 · Supervivencia y riesgos

En la carrera individual se puede copiar una vez la longevidad adicional del escenario o introducirla aparte. La vitalicia y las probabilidades semestrales usan la misma mejora. El corte visible a 140 años deja explícitos supervivencia y valor vitalicio posterior. Con longevidad adicional también se extiende el cálculo del reembolso pendiente. El retiro elegido, los años de vida saludable y la financiación de cuidados son conceptos separados.

El botón de riesgos compara hasta 2070 el caso elegido, siete cambios y su combinación. Cada uno tiene un control sin automatizar. Las pruebas sustituyen los valores correspondientes por una baja del 50 % de equipos previos en 2039, recolocación del 25 % con dos años de espera, variación por costes del −2 % anual, choque de mercado de −30 puntos en 2035 (fecha corregida en la 4.5.1), pendiente europea al 150 %, longevidad adicional de 0,3 años por año y 25 % de la ganancia con salud con cuidados activados. Se conserva la regla de retiro. Una variante inaplicable se marca fuera de alcance. Se distinguen tensión sostenida, racha pendiente, primera extrapolación y tope de prima. La frecuencia entre estos casos carece de interpretación probabilística.

## Comprobaciones y entrega

- Pasaron las 19 comprobaciones identificadas en la revisión. Para la migración se usaron JSON y XLSX ficticios generados con ad2bbda (4.2.15), reloj 2048 y recorte histórico del 5 %. Excel se contrasta por identificador y unidad. La comprobación de contraste externo se repitió tras terminar la regeneración porque una lectura durante el proceso aún veía el archivo anterior.
- Se contrastaron las 21 combinaciones de la referencia por filas y las tres huellas de resultados completos con la 4.4.3. También pasaron la referencia económica de cuatro sistemas, las transiciones, la vista rápida, los contratos personales y los controles dirigidos del ensayo.
- En Chrome 159.0.8154.113, con perfil efímero y acceso solo local, la vista rápida ocupó 360 de 360 píxeles. En la consola se probaron equipos, espera, 2046, informe JSON en memoria y nueve parejas hasta 2070. Con un año de entrega el primer pedido fue en 2027 y las primeras horas en 2028. El almacenamiento del perfil de prueba fue idéntico antes y después del diálogo. Se probó la generación del archivo en memoria con un selector simulado. No se usó el perfil personal.
- Comprobaciones focalizadas. Quedan fuera la ejecución completa de la batería, los datos privados del usuario, la validación empírica y la publicación. El ZIP de Hostinger se genera desde un commit limpio con `npm run hostinger`. Verificar su inventario y huella antes del despliegue. El empaquetador del portal conserva la referencia publicada hasta decidir el cambio coordinado.

## Navegación del paquete

La primera compilación identificó tres destinos de navegación fuera de la carpeta de Pensiones Lab. El empaquetador de Hostinger registra por separado los enlaces al portal, Herramientas y Demarquía Lab, y exige también el trabajador de automatización. La excepción solo vale para enlaces de navegación HTML declarados. En el empaquetador de Sites se convierten en direcciones completas antes de calcular las huellas. El ZIP de Hostinger conserva la navegación relativa. La existencia de los destinos en producción se comprueba al desplegar.
