# Pensiones Lab

Simulador de las pensiones de España y de las cuentas del Estado, de 2026 a 2070. Compara el reparto, las cuentas nocionales, la capitalización y sus mezclas, y dice si cada sistema se sostiene en el tiempo.

- **Web:** <https://demarquia.org/pensioneslab/>
- **Proyecto:** Pensiones Lab · Demarquía Planetaria · Cabeza Propia.
- **Desarrollo:** Pep Logar AI Solutions · <https://aisolutions.peplogar.com/>
- **Fallos y mejoras:** info@aisolutions.peplogar.com

Es una simulación con supuestos y una calibración agregada. No es una previsión oficial, ni un derecho legal, ni un ranking validado.

## Dos formas de explorar

En el teléfono, abre [Vista rápida](rapida.html) para comparar el reparto con otro sistema, mover el año y probar jubilación, cotización, productividad y automatización con los mismos supuestos. El enlace de «Compartir» recupera esa comparación sin leer tus ajustes ni tu biblioteca. En un ordenador, elige «Continuar en el ordenador» y «Revisar en la consola» para ver qué cambiaría antes de aceptarlo.

La [consola](consola.html) conserva los ajustes avanzados, los escenarios guardados y las herramientas de análisis.

La [4.5.5](docs/AUTOMATIZACION-4.5.5.md) permite seguir el ahorro del mismo hogar con y sin automatización y abrir cada mes del mapa de calor. En **Automatización y deuda → 7 · Hogares de ejemplo** puedes cambiar la cesta de gastos, el rendimiento o la pérdida de los ahorros y el modo de estimar la pensión. El ensayo conserva también las cotizaciones entre 2027 y el primer desplazamiento. Los cambios se limitan a la prueba.

En la [4.5.4](docs/AUTOMATIZACION-4.5.4.md), la consola incorpora la gráfica **¿Hasta cuándo alcanza el ahorro?** con mapa mensual, continuidad de carreras, jornada parcial y complemento de apoyo al empleo. Para usar la protección española, abre **Automatización y deuda → Encontrar otro trabajo → Cobertura por desempleo → España · prestaciones y subsidios**. En móvil elige **Temporal · oficina y robots**. El ensayo combina estadísticas españolas con supuestos de carrera editables. Sigue los derechos por meses, la actividad y la protección de la jubilación en reparto. Conserva los modos y enlaces anteriores.

La [4.5.2](docs/AUTOMATIZACION-4.5.2.md) permite distinguir la prestación contributiva, el subsidio y el desempleo sin cobertura. En **Automatización y deuda → Encontrar otro trabajo** elige **Por periodos**. En móvil está en **Temporal · oficina y robots**. Los escenarios existentes conservan la ayuda uniforme.

En la barra de la consola, **Automatización y deuda** abre una prueba temporal de recolocación y salarios, costes, impuestos, precios y financiación. Se comparan las mismas cohortes bajo varios contratos del Tesoro. Se distingue la captación sostenida de la foto de un año y se muestra el resultado privado después del recargo. La [4.5.1](docs/AUTOMATIZACION-4.5.1.md) añade el mapa de calor fiscal, la trayectoria de oficina y robots, la reposición anticipada y una restricción de caja opcional. En móvil la trayectoria por etapas se traslada como ensayo temporal de la alternativa. La 4.5.0 permite seguir los equipos desde el pedido hasta su baja, separar caja de beneficio y comparar hogares y riesgos. [Guía, método y límites de la 4.5.0](docs/AUTOMATIZACION-4.5.0.md) · [Resultados de la Mesa 029 con la 4.4.1](docs/MESA-029-4.4.1.md).

## Arranque

```
npm install
npm run dev      # http://127.0.0.1:5180/
npm test         # unos 5 minutos
```

Necesita Node 20 o posterior. Las páginas no funcionan abiertas desde el disco: necesitan el servidor.

Lo demás, en [docs/README.md](docs/README.md). Las decisiones y sus motivos, en [docs/DECISIONES.md](docs/DECISIONES.md). El modelo, en [docs/modelo](docs/modelo).

## Fuentes

Los datos de partida vienen de organismos públicos y estudios. Cada módulo de `data/` cita su fuente, y la página Metodología las lista todas.

Las copias de esos documentos no están en el repositorio, porque son de sus autores. [data/sources/README.md](data/sources/README.md) dice de dónde descargar cada una y da su huella SHA-256 para comprobarla. El simulador y las pruebas funcionan sin ellas. Solo `scripts/contrast-external.mjs`, que regenera el contraste con otras instituciones, necesita algunas de ellas.

## Licencias

- **Código:** GNU AGPL-3.0 o posterior.
- **Textos, gráficos y resultados:** CC BY 4.0.

Los detalles, incluido el crédito que debe conservar toda versión, están en [LICENSE.md](LICENSE.md).
