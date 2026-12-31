## 4 · Deuda, intereses y veredicto

Esta sección describe cómo pasa el motor del saldo público del año a la deuda, a los intereses y al veredicto «aguanta / se rompe». Los ingresos y las pensiones solo aparecen como entradas (el saldo primario y la tasa de sustitución). Todas las referencias `ruta:línea` son relativas a la raíz del código. Clave: O = observación, R = reconstrucción, S = supuesto del simulador.

Convenciones del motor. Los stocks y flujos se guardan en euros reales de 2026. Cada año se pasan a nominales con el índice de precios `P_t` para hacer las cuentas de deuda y se devuelven a reales al cerrar (`src/current-fiscal-v13.js:185-188`, `:255-259`). Los ratios sobre el PIB salen de cocientes reales (`src/current-simulation-core-v10.js:97-99`), que dan el mismo valor que los nominales.

### 4.1 Saldo, necesidad de financiación y caja

Qué calcula: la necesidad de financiación del año y su reparto entre la caja, la deuda nueva, las amortizaciones y la recompra.

```
SP_t = −G_t + B^o_t                                    (saldo primario)
S_t  = SP_t − I_t                                      (saldo público)
N_t  = −S_t + SFA_t = −SP_t + I_t + SFA_t              (necesidad de financiación)
```

- `G_t`: lo que falta para pensiones (`pensionGap` = prestaciones públicas − cotizaciones públicas sin MEI − transferencia de impuestos − transferencia de mutuas).
- `B^o_t`: saldo del resto del presupuesto (`otherBudgetBalance`).
- `I_t`: intereses del año (4.3).
- `SFA_t`: ajuste stock-flujo. Hoy se fija en 0 (`src/model-current-v10.js:192`) y el año base lo prohíbe (`src/current-fiscal-v13.js:141`).

`N_t` depende de los intereses, y los intereses dependen de lo que se emite. El motor resuelve esa ecuación lineal por tramos de forma cerrada (`financingSolution`, `src/current-fiscal-v13.js:97-110`). Con `b = −SP_t + SFA_t + I^{old}_t`, `k = r^{new}_t / 2`, `c = r^{surv}_t / 2`, `M_t` = vencimientos, `C_{t−1}` = caja inicial y `D^o_t` = deuda inicial:

```
N ≥ C            : N = (b + k·(M − C)) / (1 − k)    usa toda la caja, emite M + N − C
0 ≤ N ≤ C        : N = b + k·M                      usa caja, refinancia M
−M ≤ N ≤ 0       : N = (b + k·M) / (1 − k)          amortiza −N al vencimiento, refinancia M + N
−D^o ≤ N ≤ −M    : N = (b + c·M) / (1 − c)          amortiza M y recompra −N − M a la par
N ≤ −D^o         : N = b − c·(D^o − M)              cancela la deuda y acumula caja
```

El orden es: primero la caja y después la deuda nueva; con superávit, primero las amortizaciones y después la recompra (`:232-239`). La caja no rinde intereses: solo la deuda genera intereses (`:240-242`) (S). Una comprobación detiene el cálculo si `N_t ≠ −SP_t + I_t + SFA_t` (`:243-244`).

Momento: dentro de `publicAccounts`, después de calcular las cohortes, las cotizaciones, las prestaciones y el presupuesto del año (`src/current-simulation-core-v10.js:536`). Con el multiplicador de recortes o con la respuesta de Laffer, el mismo año se vuelve a calcular con otro PIB (`:586-627`). La deuda inicial es la misma en todos los pases.

Desde la 4.2.15 la cronología separa el primer déficit público, el primer endeudamiento adicional (`debtAdded`) y la primera refinanciación de vencimientos (`debtRefinanced`). La apertura de 2026 del escenario ordinario tiene saldo público, pero el motor deja sin dato la emisión y el uso de caja de ese ejercicio. El informe conserva esa incertidumbre. Desde 2027 puede haber refinanciación incluso en un año con superávit.

En la retrospectiva de 1985, el ejercicio 2026 ya tiene cuentas calculadas. Desde la 4.2.16 los hitos de emisión adicional, refinanciación y recargo de riesgo del periodo visible incluyen ese ejercicio. El informe indica «desde 2026» porque puede haber operaciones anteriores en la reconstrucción. La primera emisión adicional del periodo (`firstFundingYear`) y la primera decisión de pedir financiación (`firstFundingDecisionYear`) pueden tener fechas distintas. El usuario empieza a decidir en 2027. Una prima teórica solo cuenta como aplicada si se emitió deuda con ese recargo.

### 4.2 Deuda inicial y perfil de vencimientos

```
D_{2026} = d_0 · Y_{2026}
L_{2026} = { (v, w_v · D_{2026}, ρ_0) : v = 2027…2071 }
ρ_0 = I_{2026} / D_{2026}
```

- `d_0`: `initialDebtGDP` = 0,9766 (97,7 % del PIB), «Deuda pública de partida». Es un valor fijo: la validación rechaza cualquier otro (`src/model-current-v10.js`). Desde la 2.0.0 (Mesa 004), los cinco sistemas abren el 1/1/2026 con el cierre de 2025 de Eurostat, 1.698.355 M€ (O), más el déficit de 2026 de estas mismas cuentas, contado una vez: 42.876 M€ (R). La fila base, que es la foto de 2026, lleva así 1.741.231 M€ (`data/current-spain-v9.js`). Hasta la 1.113 era el dato del Banco de España a 31/07/2026, 1.743.967 M€, que queda como contraste junto a los 1.767.000 M€ de septiembre de 2026. El PIB es 1.782.963 M€.
- `I_{2026}` = 42.656 M€. Son los intereses de 2025 escalados por el crecimiento de 2026 (R) (`data/current-spain.js:29`). Por eso `ρ_0` = 2,446 %. Todas las emisiones iniciales llevan ese mismo cupón (S) (`src/current-fiscal-v13.js:146-150`).
- `w_v`: pesos de vencimiento del Estado en septiembre de 2026 (Tesoro, cuadro 14) (O). Las bandas del gráfico son del TOTAL, letras incluidas. Desde la 1.76, se quitan de la banda de 2027 las letras que vencen ese año: unos 58.000 M€ de unos 201.500 M€, el 3,70 % del total, leído en la escala del gráfico (R). Así las necesidades brutas se quedan sin letras, como dicen 4.4 y 4.7. Hasta la 1.75, las de 2027 sumaban 3,6 puntos de PIB de letras (punto 8). Se quita la banda de 2026 y el resto se normaliza. Las bandas de varios años se reparten a partes iguales (R) (`data/debt-policy-2026.js:15-30`). Aplicar a la deuda AAPP el perfil del Estado es un puente declarado (S) (`data/debt-policy-2026.js:1-3`, `:57`).
- El año base es una foto: sus flujos no se cargan a la deuda (`src/current-fiscal-v13.js:151`).

Cada emisión es una fila de la cartera `debtVintageLedger` (año de emisión, vencimiento, principal nominal, cupón fijo, origen). Todas son bonos a la par, a cupón fijo, con amortización única al vencimiento (S) (`data/debt-policy-2026.js:61`).

### 4.3 Intereses y calendario dentro del año

Todos los movimientos del año ocurren a mitad de año: vencimientos, emisión nueva y recompras (S) (`data/debt-policy-2026.js:60`).

```
I^{old}_t = Σ_{v>t} P_v·ρ_v + ½ · Σ_{v=t} P_v·ρ_v − ½ · R^{buy}_t · r^{surv}_t
I^{new}_t = ½ · E_t · r^{new}_t,        E_t = Ref_t + ΔD^+_t
I_t       = I^{old}_t + I^{new}_t
```

- `P_v`, `ρ_v`: principal y cupón de cada emisión viva.
- `R^{buy}_t`: recompras.
- `r^{surv}_t`: cupón medio de la deuda que sigue viva.
- `E_t`: emisión bruta (`grossDebtIssuance`) = refinanciación `Ref_t` (`debtRefinanced`) + deuda neta nueva `ΔD^+_t` (`debtAdded`).
- `r^{new}_t`: tipo de la emisión nueva (4.5).

Referencias: `src/current-fiscal-v13.js:215-232`. Los intereses de la emisión nueva incluyen los de la deuda que se pide para pagar esos mismos intereses. La cartera nueva conserva la deuda superviviente, reducida en proporción a las recompras, y añade un tramo por cada plazo de la escalera (`:245-251`). Una comprobación detiene el cálculo si `D_t ≠ D^o_t + ΔD^+_t − ΔD^−_t` (`:253-254`). Salidas: tipo efectivo de cierre `effectiveNominalRate = Σ P·ρ / D_t` (`:328`) y tipo implícito `nominalInterestRate = I_t / exposición media` (`:260`, `:322`).

### 4.4 Emisión nueva: escalera del Tesoro y plazo

Qué calcula: cómo se reparte entre plazos cada euro emitido o refinanciado.

```
w_n = Q_n / Σ Q             (escalera observada, n = 3…45 años)
T̄  = Σ n·w_n = 9,88 años
```

- `Q_n`: importes nominales adjudicados de bonos y obligaciones del Tesoro entre enero de 2025 y septiembre de 2026, por el plazo de su etiqueta (O) (`data/debt-issuance-ladder-2026.js:24-42`). Usar esa mezcla en el futuro es un supuesto (S) (`:50`).
- Las letras (189.393 M€) quedan fuera: el simulador no emite deuda a corto plazo (S, decisión del autor) (`data/debt-issuance-ladder-2026.js:44-47`).
- Las obligaciones a más de 30 años se toman a 45 años (`:49`).
- Pesos por defecto: 3 años 14,1 %; 5 años 14,1 %; 7 años 12,8 %; 10 años 33,6 %; 15 años 6,9 %; 30 años 4,7 %; el resto en otros plazos (calculado con `node`).

Ajuste: `newDebtTermYears`, «Plazo de la deuda nueva», 9,88 por defecto, de 2 a 30 años en el catálogo y de 1 a 50 en el motor (`src/shared/settings-catalog.js:219`). Con el valor por defecto se usa la escalera tal cual (`src/debt-issuance.js:48`). Con otro plazo, cada peldaño se multiplica por un factor común `s` y se limita a 1–50 años:

```
n'(s) = min(50, max(1, n·s));   Σ w_n · n'(s) = T   (s por bisección)
```

Cada `n'` no entero se reparte entre los dos años enteros contiguos, lo que conserva exactamente la media (`src/debt-issuance.js:22-58`). El motor recibe esta función por `maturityWeightsForTerm` (`src/model-current-v10.js:120`). El módulo antiguo `src/debt-term.js` (bonos de 7 y 8 años, 15 % / 85 %, media de 7,85) solo sirve hoy de mezcla de referencia para el anclaje de precios (`src/treasury-term-pricing.js:66`). También es la mezcla por defecto de motores sin escalera (`src/current-fiscal-v13.js:129-131`, `data/debt-policy-2026.js:43`).

### 4.5 Tipo de interés de la emisión nueva

Qué calcula: el cupón que fija cada tramo emitido en el año `t`. El cupón no cambia hasta el vencimiento.

```
r^{base}_t = (1 + r^{real}) · (1 + π_t) − 1                              (Fisher)
y(n)       = interpolación lineal de la curva del Tesoro; plana fuera de 1–30 años
y^{ref}    = 0,15·y(7) + 0,85·y(8) = 3,795 %
r_{t,n}    = r^{base}_t + [y(n) − y^{ref}] + p_t
r^{new}_t  = Σ_n w_n · r_{t,n}
```

Referencias: `src/sovereign-risk-premium.js:44`, `src/treasury-term-pricing.js:25-37`, `:60-103`.

- `r^{real}`: `realInterestRate`, «Interés real de la deuda». Por defecto `1,03432/1,02 − 1` = 1,404 % (`src/model-current-v10.js:113`). El ancla nominal de 3,432 % es el rendimiento efectivo de la emisión de septiembre de 2026, con la inflación estimada de los bonos indexados (O) (`data/debt-policy-2026.js:32`, `:50`). Mantenerla constante es S.
- `π_t`: `inflationRate`, «Inflación», 2 % (`src/shared/settings-catalog.js:254`).
- `y(n)`: rendimientos secundarios del 16/10/2026 a 1, 3, 5, 10, 15 y 30 años, de 3,05 % a 4,55 % (Banco de España) (O) (`data/treasury-term-curve-2026.js:23-30`). La interpolación y el tramo plano a partir de 30 años son S (`:32-33`).
- Solo se suma el diferencial por plazo respecto al plazo de referencia, nunca el nivel español otra vez (`src/treasury-term-pricing.js:54-59`). Con la escalera por defecto el diferencial medio es +7,2 pb y `r^{new}` = 3,504 % sin prima de riesgo. El tramo más caro (30–45 años) es el `maxNominalRate` = 4,187 % (`:89`).
- `p_t`: prima de riesgo total = prima por deuda + prima por crisis (4.6, 4.7).

Con una senda macro externa, la inflación y el tipo nominal del año salen de esa senda (`src/model-current-v10.js:136-137`).

La inflación afecta a la deuda de tres maneras: (i) el principal nominal y los cupones fijos de la cartera se erosionan en términos reales, `inflationDebtAdjustment = −(D_{t−1} − C_{t−1}) · π_t/(1+π_t)` (`src/current-fiscal-v13.js:305`); (ii) por Fisher, sube el tipo de la emisión nueva; (iii) cambia el crecimiento nominal `g_t` en los indicadores 4.8–4.9. La deuda indexada no se modela por separado (`data/debt-policy-2026.js:61`).

### 4.6 Prima de riesgo por deuda

```
x_t  = max(0, D^o_t / Y^{nom}_t − θ)
p^D_t = min(cap, a · x_t / 0,10)                  (european-linear)
p^D_t = min(cap, (√a · x_t / 0,10)²)              (legacy-quadratic)
```

Referencia: `src/sovereign-risk-premium.js:31-76`. `D^o_t` es la deuda nominal inicial del año, después de una quita si la hay, y `Y^{nom}_t` el PIB nominal del año (`src/current-fiscal-v13.js:212`). La prima solo encarece la emisión nueva: los cupones vivos no cambian.

| Clave | Por defecto | Nombre visible |
|---|---|---|
| `riskModel` | `european-linear` | «Cómo sube el interés con la deuda» |
| `riskDebtThreshold` (θ) | 1,014 | «Deuda desde la que sube el interés» |
| `riskPremiumAt10pp` (a) | 0,000906 (9,06 pb) | «Cuánto sube el interés por cada 10 puntos de deuda» |
| `riskPremiumCap` | 0,12 | «Techo de esa subida del interés» |

Calibración (R): regresión MCO transversal del diferencial a 10 años frente a Alemania (BCE, septiembre de 2026) sobre la deuda/PIB (Eurostat, 2026-T2) en nueve países del euro. Pendiente: 0,906 pb por punto de deuda; R² = 0,80; θ = la deuda de referencia de la muestra; rango observado 43,7–140,8 % (`data/risk-calibration-europe-2026.js:5-23`). Fuera de ese rango se marca `beyondCalibrationRange` (`src/sovereign-risk-premium.js:73-74`). No es una elasticidad causal (S). El techo de 12 puntos acota el experimento y no garantiza el acceso al mercado (`:1-3`). El diferencial de referencia de 45,4 pb solo sirve para descomponer: no se suma (`:65-71`). El modelo cuadrático (θ = 1, a = 25 pb) se conserva para estados guardados antiguos (`:8-13`).

Camino paralelo sin prima. En el mismo año el motor lleva una segunda cartera, con el mismo saldo primario y las mismas quitas, cuyas emisiones pagan `r^{new} − p_t`. La diferencia `riskPremiumDebtSnowball = D_t − D^{base}_t` aísla la bola de nieve debida a la prima (`src/current-fiscal-v13.js:249-292`; `src/current-simulation-core-v10.js:98-98`).

### 4.7 Prima de riesgo por crisis

```
p^S_t = s · 1[nivel(S0_{t−1}) = alto] · 1[sin rescate concedido por la senda S0 hasta t−1]
p_t   = p^D_t + p^S_t                       (p^S se suma después del techo)
```

Referencias: `src/shared/stress-premium.js:44-51`, `src/sovereign-risk-premium.js:57-59`.

- `stressPremium`: interruptor, 0 por defecto, «Prima de riesgo por crisis, tras un año de riesgo alto».
- `stressPremiumRate` (`s`): 0,03, «Tamaño de la prima de riesgo por crisis» (`src/shared/stress-premium.js:20-25`). Calibración: diferencial España–Alemania de 283, 435 y 299 pb en 2011–2013 (BCE) (O), redondeado a 3 puntos (S) (`:14-18`).
- El índice del año `t−1` se calcula con las variables de `t−1` y `t−2` (4.8). Se aplica a la emisión de `t` (`src/current-simulation-core-v10.js:536`; `src/model-current-v10.js:191-192`).
- El recargo opcional usa la señal de riesgo S0 de años cerrados. Una concesión en `t` lo retira de las nuevas emisiones y refinanciaciones desde `t+1` (`rescueYearSoFar`, `src/shared/stress-premium.js`). Si se deniega, sigue sujeto a la señal anual. La prima soberana ordinaria mantiene su propia fórmula. El relato de la consola usa la tensión de caja. Los dos cálculos aplican la misma regla de concesión (4.10) y pueden solicitar el rescate en años distintos.
- Esta prima opcional encarece la financiación de nuevas emisiones cuando se activa la señal histórica interna. Su coste se incorpora a los intereses simulados.

Desde la 4.2.15 el informe distingue el primer tipo teórico con recargo de la primera emisión que lo soporta. El hito de coste exige emisión bruta e intereses atribuibles al recargo positivos. En la prima por crisis se comprueban su tipo específico y la emisión bruta, que incluye la deuda refinanciada. Una quita o un cambio de plazo pueden dejar el año sin vencimientos. Si tampoco hay endeudamiento adicional, el recargo calculado ese año no genera intereses de emisión.

Desde la 4.2.14, la cronología de la consola y del informe distingue la concesión según la regla europea (prima de las nuevas emisiones) de la hipótesis de tensión de caja (pensión pagable). La primera aplicación del recargo se lee en `riskPremium.stressPremiumRate`. Para fechar su exclusión por rescate se exige una concesión europea y que exista la fila del año siguiente. Una solicitud denegada deja el recargo sujeto al riesgo anual. Esta exclusión afecta a emisiones y refinanciaciones posteriores. Los cupones ya pactados y la prima ordinaria por deuda conservan sus propias reglas.

En la simulación de Reparto con los valores de partida y las dos opciones activadas (`stressPremium` y `narrativeMilestones`), la hipótesis de caja concede el rescate en 2050. La regla europea lo sitúa en 2051, cuando se aplican tres puntos de prima por crisis a la deuda nueva. Desde 2052 se excluye ese recargo. Es un ejemplo de los supuestos del laboratorio, sin predicción de fechas reales.

### 4.8 Carga de intereses y capacidad de financiación

El presupuesto consolidado permite comparar lo que cuesta atender la deuda con los ingresos disponibles. En cada ejercicio posterior al de apertura se calculan dos razones en euros del mismo año.

```
carga_t = 100 × intereses_t / ingresos_públicos_t
años_de_ingresos_t = deuda_t / ingresos_públicos_t
tensión_alta_t ⇔ carga_t > 9 y años_de_ingresos_t > años_de_ingresos_(t−1)
```

Desde 4.2.13, `grossFinancingNeed` en `src/shared/cash-stress.js` usa una magnitud común en la regla por ingresos y en el indicador sobre el PIB. Con los símbolos de 4.1 se obtiene

```
necesidad_bruta_t = M_t + max(0, N_t)
por_100_ingresos_t = 100 × necesidad_bruta_t / ingresos_públicos_t
porcentaje_PIB_t = 100 × necesidad_bruta_t / PIB_t
```

Se utiliza la necesidad liquidada (`financingNeed`) o, en su ausencia, el ajuste stock-flujo menos el saldo público. El ajuste se cuenta una sola vez. Si se desconocen los vencimientos, como en la apertura, el indicador queda sin dato. Las amortizaciones y el uso de caja pueden hacer que la emisión bruta efectiva definida en 4.3 difiera de esta necesidad. Un superávit, por sí mismo, no genera una necesidad bruta negativa.

La calibración toma como referencia empírica el episodio español de 2012–2014. En las cuentas de la IGAE para el conjunto de las Administraciones públicas, la carga alcanzó 9,22 euros por cada cien de ingresos en 2013 y 9,06 en 2014. Se observa cuánto paga el sector público por la deuda viva. El rendimiento de una nueva emisión del Tesoro es una magnitud distinta. Adoptar 9 euros y exigir tres ejercicios consecutivos son supuestos del laboratorio. El año de ruptura es el primero de esa serie completa. Un año aislado con intereses superiores al umbral, o necesidades brutas de financiación por encima de 40 euros por cada cien de ingresos, da un aviso.

El déficit público se mide como saldo presupuestario con signo invertido, dividido por el PIB del año. Un déficit sostenido superior al 3 % del PIB indica necesidad persistente de financiación por encima de la referencia europea. Para apreciar una espiral de deuda se observa cómo evoluciona la deuda en porcentaje del PIB y se contrasta el saldo primario con el coste de los intereses y el crecimiento nominal. La deuda puede estabilizarse si crece el denominador o mejora el saldo primario. La fecha del semáforo se calcula con las dos razones sobre ingresos del párrafo anterior. [Protocolo n.º 12 del TFUE, artículo 1](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:12016E/PRO/12).

El índice fiscal histórico de la Comisión dejó de utilizarse en el DSM 2025. Se conserva internamente para reproducir la prima opcional de emisiones de la sección 4.7 y la presión fiscal de los planes de ajuste que la utilizan. La función `describeCashStress` de `src/shared/cash-stress.js` determina los avisos y la racha del veredicto.

### 4.9 Presión de financiación (lectura, sin efecto en el motor)

`src/funding-pressure.js:36-98` lee las cuentas calculadas y no limita ningún flujo. Contribución de la bola de nieve, en puntos de PIB (BCE, Boletín Económico 2/2019, ec. 1):

```
BN_t = 100 · (I_t − g_t · D^{ini}_t) / Y^{nom}_t
```

`D^{ini}_t` es la deuda inicial del año antes de una quita (`openingDebtReal`, `src/funding-pressure.js:66`; `src/current-fiscal-v13.js:246`), no la `D^o_t` de 4.6.

Cuenta los años seguidos con `BN_t > 0` y déficit primario (`:54-75`). Se calculan tres cargas: la de la Seguridad Social (prestaciones / recursos propios), la del Estado (salidas / entradas) y la de la deuda (deuda/PIB frente al límite del usuario). `src/financing-gate.js:21-71` marca los años con deuda neta nueva mayor de 1 € (`needsFundingDecision`). También da el contrafactual sin el préstamo nuevo: quita medio año de intereses sobre `ΔD^+` y mantiene la refinanciación. Es una capa de decisión sobre la proyección: no aprueba préstamos ni declara impagos (`:1-3`).

### 4.10 Rescate, quita e impago narrativos

El relato está desactivado de partida. Cuando se activa, `describeNarrative` en `src/shared/crisis-narrative.js` aplica las siguientes hipótesis del proyecto sobre los años puntuados.

```
solicitud_t   ⇔ primer t con highRun_t ≥ B  y  unstableRun_t ≥ riskStabilisationYears
rescate_t     ⇔ solicitud_t y (narrativeNoRescue = 0 o intervención efectiva en t)
quita_t       ⇔ primer t > rescate con K años seguidos de (alto y unstableRun > 0)
impago_{t+1}  ⇔ solicitud_t y denegación en t, si t+1 está dentro del horizonte
```

| Clave | Por defecto | Nombre visible |
|---|---|---|
| `narrativeMilestones` | 0 | «Enseñar rescate, quita e impago» |
| `narrativeBailoutYears` (B) | 2 | «Rescate tras estos años seguidos de riesgo alto» |
| `narrativeRestructuringYears` (K) | 3 | «Quita tras estos años más de riesgo alto» |
| `narrativeNoRescue` | 0 | «Camino sin rescate» |

Desde la 4.2.14, «Supuestos del veredicto» muestra los plazos del escenario para solicitar el rescate y para suponer una quita posterior, junto con los años de crecimiento de la deuda exigidos por la regla de caja. La explicación de una ruptura financiera identifica los años del trienio con recaudación fiscal neta del calendario, ahorro efectivo en pagos o reestructuración de principal vivo. Si el primer efecto llega más tarde se indica su fecha. Una fila sin efecto no prueba que una medida haya actuado. La cronología tampoco permite atribuir causalidad a una medida sin comparar con otra simulación.

Desde la 4.2.3, el simulador comprueba las cuentas del año de solicitud (`effectivePolicyYear` en `src/shared/crisis-narrative.js`). Cuenta una política posterior a 2026 aún vigente que genera recaudación adicional neta positiva o ahorro efectivo en pagos. También cuenta una reestructuración de principal vivo en ese año, incluso si solo cambia las condiciones. La fecha de una medida futura, anulada o sin efecto no permite conceder el rescate. La solicitud y la concesión se registran por separado. El impago y la quita del relato son hipótesis. Las reestructuraciones que sí se aplican al balance están en el calendario (4.11). La «pensión pagable» (`payablePensionFreezeYears` = 4 años congelada en euros desde el rescate o el impago, `payablePensionCut` = 10 % desde la quita hipotética o el impago, con referencias de Portugal y Grecia) se muestra junto a la pensión prometida y no cambia la senda (`src/shared/payable-pension.js:1-43`).

### 4.11 Quitas pactadas por el usuario y pérdidas de acreedores

`debtRestructurings` («Quitas de deuda»; pestaña «Acuerdos de deuda» de la Consola) es una lista vacía por defecto. Cada fila tiene año, `haircut`, `termYears`, `nominalRate`, `fundedSovereignShare` (0,15) y `creditorDiscountRate` (0,03) (`src/config-current-v9.js:11-18`, `:56-93`; `src/domain/consola-measures.js:105-108`). En el año `t` (`src/current-fiscal-v13.js:193-210`):

```
W_t   = h · D^{nom}_{t−1}                (quita del principal)
D^o_t = (1 − h) · D^{nom}_{t−1}  →  una sola emisión: vence en t + T, cupón r^q
```

Toda la cartera inicial se sustituye por esa emisión. El camino sin prima aplica la misma quita (`:266-273`). La deuda nueva posterior se sigue tarificando con 4.5–4.6 sobre la deuda tras la quita.

Pérdida del fondo de capitalización (activos invertidos, nunca derechos nocionales ni pensiones públicas) (`src/creditor-fund-loss.js:9-67`, `src/creditor-valuation.js:6-68`). Se aplica al principio del año, antes de entradas, aportaciones, rendimientos y conversiones en renta (`src/current-simulation-core-v10.js:231-234`):

```
VP^{old} = Σ_s Σ_v flujos de la cartera vieja / (1+δ)^{s−t+τ}
VP^{new} = flujos de (1−h)·D al cupón r^q hasta t+T, descontados igual
X        = min(σ · F_{t−1} · P_{t−1}, VP^{old});   ω = X / VP^{old}
ℓ        = ω · (VP^{old} − VP^{new}) / (F_{t−1} · P_{t−1})
F_c ← F_c · (1 − ℓ);   renta de jubilados del fondo ← · (1 − ℓ)
```

- τ = 1 para los cupones de fin de año; τ = ½ para el cupón final y el principal.
- `σ`: `fundedSovereignShare`.
- `δ`: `creditorDiscountRate`.

Desde 4.2.19 el desglose usa una única base. Sea `P` el índice del cierre previo. La cartera de mercado pierde por quita `h·X/P` y por condiciones `ω·[(1−h)·VP^{old} − VP^{new}]/P`. La suma coincide con la pérdida total. Si se cancela todo el principal, la parte por condiciones es cero. Un valor negativo de esa parte indica una ganancia por las nuevas condiciones. El principal nominal cancelado `ω·h·D^{nom}` se presenta aparte, convertido a euros de 2026 en el informe. Sirve para conciliar el nominal con los demás acreedores y queda fuera de la suma.

La cartera cautiva valora la exposición por su principal, con el límite de deuda disponible. Solo la quita genera pérdida inmediata. El cambio de cupón se liquida después con los intereses de la cartera. En los gráficos en euros corrientes el saldo inicial toma el índice del cierre anterior, incluido el de 2025 si hay retrospectiva.

La pérdida se separa en quita (`fundedHaircutLoss`) y condiciones (`fundedTermsLoss`). No es gasto público. El resto de la quita lo absorben otros acreedores, en una cuenta de memoria. Las rentas colectivas privadas no tienen garantía: absorben la misma variación proporcional (`src/creditor-fund-loss.js:3-8`). Todo esto es S: el `model-current-v10.js:347` lo declara como un experimento sin restricciones de acceso, sin garantías y sin efectos macro.

### 4.12 Suficiencia de la pensión

```
q_t = pensión media anual abonada_t / salario anual efectivo por persona_t
insuficiente_t ⇔ q_t < f,   f = pensionAdequacyFloor = 0,40
```

La «Pensión mínima de jubilación para el veredicto» usa `pensionToWage` de `src/sustainability.js`. Desde la 4.2.6 esta función lee exclusivamente `replacementRate` del motor, también con automatización y en copias anteriores. La pensión media incluye la parte pública y la del fondo, con los recortes reales de calendario. El dividendo ciudadano pertenece a Demarquía Lab y queda fuera de Pensiones Lab. La referencia orientativa del 40 % procede del Convenio 102 de la OIT. Comparar dos medias es un supuesto del simulador. Se excluye el año de apertura 2026.

El salario efectivo por persona se obtiene con `earningsPerPersonOf`. Si la respuesta fiscal modifica las horas se usa `averageEarningsAnnual`. En el resto de los casos se usa `wage`. El umbral del veredicto y la alarma personal se comparan por separado y antes de redondear para la pantalla.

### 4.13 Veredicto y regla «se rompe»

```
año de ruptura = min(firstSustainedHighYear, pensionInsufficientYear)
fallo          = 'debt' si firstSustainedHighYear ≤ pensionInsufficientYear; si no, 'pension'
```

Referencia: `src/domain/verdict.js:34-77`; un solo veredicto para toda la aplicación, guardado en caché por resultado y límites (`:77-91`). Se lee sobre los años simulados, 2027–2070 (`END_YEAR` = 2070). La extensión demográfica hasta 2100 de `src/reference-horizon.js:12-14` no entra en el veredicto.

El resultado común a consola, informe y gráficos toma la primera de dos fechas. La financiera es el primer ejercicio de tres consecutivos con intereses por encima de 9 euros por cada cien euros de ingresos y deuda creciente en años de ingresos en cada uno de ellos. El informe muestra las tres filas que permiten comprobarlo. La actuarial es el primer ejercicio en que la prestación relativa cae estrictamente por debajo del suelo del escenario. Con los parámetros iniciales, ese suelo es el 40 % del salario medio. El Convenio 102 de la OIT utiliza un beneficiario tipo y condiciones de carrera específicas. La comparación de medias agregadas de España es una aproximación del simulador. Si la persona cambia el suelo, el veredicto usa el valor elegido. [Convenio 102, parte XI y cuadro anexo](https://www.ilo.org/public/libdoc/ILO_Chronology/C102eng.pdf#page=23).

Si se cumple alguna condición, el semáforo muestra «Se rompe» desde el año correspondiente. Si solo aparecen avisos de financiación, muestra «Aguanta, con avisos». En los demás escenarios muestra «Aguanta». Los rescates, quitas y recortes tienen hipótesis y fechas propias. El cambio de color identifica una tensión del escenario simulado.

Desde 4.2.13 el resumen separa las quitas de calendario con reducción efectiva de principal de la solicitud, concesión, quita e impago de la hipótesis de crisis. Una solicitud puede preceder al tercer año de tensión. Si una quita interrumpe la serie, puede haber un impago hipotético sin llegar al criterio de ruptura. El indicador auxiliar `isSolventThrough2070` exige ausencia de tensión sostenida, de rescate y de impago. El color del semáforo sigue los criterios anteriores. El efecto de la prima opcional se describe en 4.7.

### 4.14 Límites del usuario («Fuera de los límites»)

Son alarmas elegidas por el usuario, no límites legales ni un modelo de solvencia. No entran en el veredicto (`src/sustainability.js:1`).

| Clave | Por defecto | Nombre visible |
|---|---|---|
| `maxDebtGDP` | 150 | «Deuda pública máxima» (% PIB) |
| `maxPensionGapGDP` | 5 | «Lo que puede faltar para pensiones» (% PIB) |
| `minReplacementRate` | 40 | «Pensión mínima de jubilación» (% salario) |

Referencias: `src/sustainability.js:2-5`, `src/domain/consola-measures.js:139-143`.

```
fuera_t ⇔ d_t > maxDebtGDP  ∨  G_t/Y_t > maxPensionGapGDP  ∨  100·q_t < minReplacementRate
firstOutsideYear = primer t > 2026 con fuera_t
```

La consola, la comparación, el informe, `firstOutsideYear` y `describeSustainability` emplean la tasa de sustitución de la pensión abonada. La «Pagable» del relato solo ilustra la hipótesis de rescate o quita. El color de la tasa responde a `minReplacementRate` desde 2027. La igualdad con el límite queda dentro. El umbral del veredicto se ajusta por separado en `pensionAdequacyFloor`.

Estado de cada año: base, «Dentro de tus límites», «Presión de financiación» (falta dinero para pensiones o hay déficit) o «Fuera de tus límites» (`:85-86`). Los activos de capitalización y los derechos nocionales nunca compensan la deuda, lo que falta para pensiones ni los umbrales (`:46-47`).

### Límites y simplificaciones

- La deuda es la de las AAPP consolidadas, pero el perfil de vencimientos y el coste de emisión son del Estado (puente S). No hay deuda interna de la Seguridad Social ni letras: las necesidades de financiación y el S0 excluyen el corto plazo.
- Todas las emisiones iniciales tienen el mismo cupón (2,446 %). No hay deuda indexada, primas o descuentos de emisión, revalorizaciones ni divisa. Todos los movimientos ocurren a mitad de año.
- La caja no rinde intereses. Los superávits amortizan primero y recompran a la par después.
- La curva por plazo está congelada al 16/10/2026: solo se usa su diferencial y no se mueve con la deuda ni con el tiempo. El nivel del tipo es el ancla del usuario más Fisher.
- La prima por deuda es una pendiente transversal descriptiva, no causal. La prima por crisis es un escalón fijo activado por el S0 del año anterior. No hay pérdida de acceso al mercado, racionamiento ni impago endógeno.
- El índice S0 usa 8 de las 12 variables fiscales y ninguna macrofinanciera. Los supuestos de rescate, quita e impago se presentan junto al veredicto y conservan sus propios criterios.
- Los hitos narrativos no cambian las cuentas (salvo la prima por crisis) ni las pensiones. La pensión pagable es solo de lectura.
- Las quitas del usuario solo afectan a la deuda viva y a los activos invertidos del fondo, valorados a un rendimiento exigido único. No recortan derechos nocionales, pensiones públicas ni pensiones anteriores a la reforma. No hay efectos sobre el PIB ni sobre el tipo posterior más allá de la menor deuda/PIB.
- Los límites del usuario solo avisan: no cambian el veredicto ni frenan ningún flujo.
- Los intereses de 2026 son los de 2025 por `growth2026` = 1,055 (`data/current-spain.js:29`). Ese factor es la previsión del PIB nominal de 2026 del Banco de España del 9 de octubre, redondeada (`data/current-spain.js:10`). Es el mismo factor que lleva a 2026 el PIB, los ingresos y los gastos de 2025 (`data/current-spain.js:26-29`). Es una reconstrucción, no una observación de 2026.
