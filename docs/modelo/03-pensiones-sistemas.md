## 3 · Pensiones y sistemas

Todos los importes están en euros reales de 2026. El año t corre de 2027 a 2070 (`END_YEAR`); 2026 es la foto inicial. Cada año tiene dos semestres h ∈ {0, 1}. Cada célula (cohorte) está definida por su año de nacimiento c y su sexo s, y tiene tamaño N y un estado con seis variables por persona (`src/cohort-core.js:2-6`):

```
L    legacyAnnual    derecho o pensión anual con las reglas anteriores a la reforma (devengado hasta 2026)
P    paygAnnual      derecho o pensión anual de reparto devengado desde 2027
B    ndcBalance      saldo nocional (derecho público, no activo invertido)
Y    ndcAnnual       pensión nocional en curso
F    fundedAssets    activo invertido por persona
A    fundedAnnual    renta vitalicia de capitalización en curso
```

El motor lleva estas variables por separado de principio a fin. L, P, B e Y son obligaciones públicas. F y A son activos y rentas privadas. La financiación pública (impuestos, deuda) no entra en ninguna célula: llega a `publicAccounts` como saldo agregado (`src/current-simulation-core-v10.js:536`).

### 3.1 Orden dentro del año

El bucle anual está en `src/current-simulation-core-v10.js:227-581`. El orden es este:

1. Se eliminan las células vacías y se mide qué parte de los pensionistas de 2026 sigue viva, solo con el modo `pension-runoff` (`:243-244`).
2. Entran los nuevos trabajadores (`:249`), se calculan el salario w_t, las horas, el empleo y la masa salarial (`:254-293`).
3. Se calculan los tipos de cotización, con el recargo del freno de 2023 si se aplica (`:297-302`), y las rentabilidades y el índice nocional del año (`:305-315`).
4. Solo en 2027 y como experimento: se convierten en saldo nocional los derechos anteriores a 2027 (`:337-357`).
5. Se revalorizan L y P (`:362-375`).
6. Dos semestres. En cada uno, para cada célula: jubilación si corresponde, después cotización y devengo (activos) o pago (jubilados), y por último la mortalidad (`:376-533`).
7. Se calculan las otras pensiones públicas, los recortes de pago y los agregados, y se pasa a las cuentas públicas (`:535-585`).

### 3.2 Stock de pensiones de 2026 y su baja por mortalidad

La foto de 2026 reparte el stock observado de pensiones de jubilación por edad y sexo. El primer año (`initialYear`) no se simula: es un ritmo anual.

```
N_{a,s}   = R · (n_{g,s} / n) · Pop_{2026,a,s} / Σ_{a∈g} Pop_{2026,a,s}
L_{a,s}   = (Gasto_ret / R) · m_{g,s} / m̄
Gasto_0   = R · w_0 · ρ_0,      ρ_0 = Gasto_ret / (R · w_0)
```

- R = `base.retirees` = 6 760 137 (Seguridad Social) + 572 439 (Clases Pasivas) = 7 332 576 pensiones de septiembre de 2026, no personas distintas (O; `data/current-spain.js:51`).
- Gasto_ret = `base.retirementAnnualBenefits` = nómina de septiembre × 14 = 171 700 M€ (R: el ritmo de 14 pagas es un supuesto, `data/current-spain.js:18-19`).
- w_0 = `base.wage` = 31 215 € (R: salario EAES 2024 × (EACL 2025/2024) × 1,025 de la nómina AEAT de enero a agosto de 2026, `data/current-spain-v5.js:8`, `data/wage-bridge-v5.js:9`).
- ρ_0 = `legacyReplacementRate` = 0,750 (`src/current-cohorts-v10.js:53`).
- g es el tramo de edad del stock INSS (`es-inss-retirement-stock-age-sex-20260901-v1`, O). n_{g,s} y m_{g,s} son el número de pensiones y su importe medio mensual. n y m̄ son el total y la media. Pop es la población EUROPOP2025 (R). Las edades de dentro del tramo siguen la población (`src/current-cohorts-v10.js:370-393`). Los importes solo dan la forma; el total lo fija Gasto_ret.

Mortalidad: cada semestre la célula se multiplica por la supervivencia semestral.

```
q_{t,a,s} = m_{t,a*,s} / (1 + m_{t,a*,s}/2),   a* = a + 0,5 − λ·(t − 2026)
S_{t,a,s} = sqrt(1 − q_{t,a,s})
N ← N · S                                     (en cada semestre)
```

- m: tasa central EUROPOP2025, interpolada linealmente en la edad; a partir del último año de la tabla se usa ese año (`src/mortality-core.js:61-70, 79-92`) (R).
- λ = `longevityGain`, 0 por defecto, «Vidas más largas (nuevos tratamientos)» (S).
- El + 0,5 es `COHORT_AGE_SHIFT` (`src/current-cohorts-v10.js`, desde la 1.76; ver el apartado 1.8): una célula muere con la mortalidad de su edad + 0,5, y sus rentas se calculan con la misma. Las medidas de una sola edad, como la esperanza de vida a los 65, siguen en la edad exacta (R).

Los jubilados de 2026 se pagan y mueren con las mismas tablas que el resto de la población. Lo que dejan de cobrar los fallecidos desaparece del gasto: no hay pensiones de viudedad derivadas dentro de las células (`src/current-simulation-core-v10.js:461-498`). Las pensiones que no son de jubilación (viudedad, incapacidad, no contributivas, clases pasivas no de jubilación) van fuera de las células:

```
Otras_t = Y^gasto_t · (Otras_0 / PIB_0) · (G^pub_t − G^ret_t) / (G^pub_2026 − G^ret_2026)
```

- Otras_0 = `base.otherPensionBenefits` = 60 656 M€ (R). G^pub y G^ret son el gasto público en pensiones y el gasto contributivo de jubilación en % del PIB del Ageing Report 2024 (R) (`src/model-current-v10.js:169-175`). Y^gasto es el PIB de referencia para el gasto (`src/current-simulation-core-v10.js:503`). Estas pensiones son públicas en todos los sistemas.

**Incapacidad que pasa a jubilación a los 65 (desde la 1.77).** En España, una pensión de incapacidad permanente se registra como de jubilación cuando su titular cumple 65 años. En el modelo del Ageing Report no hay altas de incapacidad después de los 64 (ficha de España del Ageing Report 2024, págs. 11 y 60; en el PDF, 10 y 59). Por eso G^pub − G^ret ya las saca a esa edad. Para que no se pierdan, cada año entran en la jubilación pública a los 65:

```
N_{s,t} = (I^{60–64}_{s,2026} / 5) · P_{s,65}(t) / P_{s,65}(2026) · τ_t / τ_2026
L = m_s · 14 · w_t / w_2026
```

- I^{60–64}: pensiones de incapacidad de 60–64 años a 1/9/2026 (Seguridad Social): 205.543 hombres y 125.071 mujeres (O).
- P_{s,65}: población de 65 años a mitad de año (O).
- τ_t: tasa de incapacidad de 60–64 del cuadro A2 de la ficha (O).
- m_s: pensión media de incapacidad de 60–64, 1.424 € al mes para los hombres y 1.212 € para las mujeres (O).
- La pensión sigue a los salarios hasta la entrada y después a los precios, como toda pensión en pago (S).
- Entran jubiladas, solo con pensión protegida: sin fondo, sin cuenta nocional y sin reparto nuevo. Se cuentan en `reclassifiedRetirementEntries`, no en las altas (`data/disability-retirement-2026.js`; `disabilityEntries`, `src/model-current-v10.js`).
- Su mortalidad es la de las cohortes. La ficha suma a los pensionistas de incapacidad una mortalidad extra antes de los 65 (S).
- Con las reglas de hoy son unas 66.000 al año: 1,3 millones de jubilados más en 2050, y alrededor de 1 punto de PIB de gasto.

Los trabajadores de 2026 reciben un derecho anterior a la reforma con una carrera plana (R/S): `L = w_0 · 0,77 · min(43, a − 22 + 1) / 43` (`src/current-cohorts-v10.js:365-366`). No es una historia laboral observada.

### 3.3 Jubilación y altas nuevas: cuantía (tasa de sustitución)

Un trabajador se jubila en el semestre 1 del año en que su edad alcanza su edad objetivo (`src/current-cohorts-v10.js:278-285`). La edad objetivo es la edad de referencia de la célula, tomada del perfil observado de edades de jubilación de 54 a 71 años (O, `RETIREMENT_AGE_WEIGHTS`), más `retirementAge − 65` y el desfase por esperanza de vida si está activo. La edad se trata en otra sección.

Reparto: el derecho se devenga cada semestre trabajado. Al jubilarse no se recalcula nada: la pensión es L + P.

```
P ← P + 0,5 · w_t · TS(T_c) · (TS_cfg / 0,77) / 43 · ω^payg_{c,t} · e · hrs
```

- TS(T) = `newAwardRate(T)`: tasa bruta de sustitución de las altas de jubilación contributiva (pensión de alta / salario anterior) del Ageing Report 2024, hoja ESb fila 24 (R). Va de 0,766 en 2026 a 0,646 en 2050 y 0,640 en 2070. Se lee para el año esperado de jubilación T_c (`src/current-cohorts-v10.js:161-165`, `src/current-simulation-core-v10.js:433-437`).
- TS_cfg = `replacementRate`, 0,77, «Primera pensión frente al último sueldo». Con el valor por defecto el factor vale 1. El 0,77 es la tasa de sustitución bruta de las altas de jubilación de España en el Ageing Report 2024 («Gross replacement rate at retirement, earnings-related public pensions»; ficha de España, tabla 17), redondeada (O). Es el punto neutro de la escala: no es la promesa legal de una carrera de 43 años.
- 43 = `CAREER_YEARS`. Es el divisor de un año corriente. Hay dos casos en que el motor usa otro, `paygAccrualYears` (`src/current-cohorts-v10.js:312-333`):
  - con la senda de salida, el premio por demora, o ningún devengo en los años que añade la senda si `exitPathNoExtraPension` = 1;
  - sin ella, 43 + R_c.

  El contrafactual de 1985 no usa `paygAccrualYears`: divide siempre entre 43.

  Los dos se explican en `docs/modelo/01`.
- ω^payg: peso de reparto de la célula (3.6–3.8). e: parte trabajada del semestre (`employmentShare`). hrs: horas relativas con la respuesta Laffer completa.
- Implementación: `src/current-simulation-core-v10.js:438-440`. El escalado solo afecta al devengo nuevo; L devengado no se recorta (`:466-467`).

Desde 4.2.18, en todos los sistemas el capital medio al jubilarse y la ilustración de solo rendimientos se calculan sobre las mismas altas contributivas del ejercicio que las rentas pública y financiada. Para cada alta de tamaño `nᵢ`, saldo `Kᵢ` y rendimiento semestral neto aplicado `rᵢ`, las dos medias son `Σ(nᵢ Kᵢ) / Σnᵢ` y `Σ(nᵢ Kᵢ max(0, (1+rᵢ)²−1)) / Σnᵢ`. Cuentan también los saldos cero. La segunda cifra es una ilustración anual. No constituye un pago ni se abona al fondo.

La hoja de Excel `9_Altas_y_mochilas` conserva aparte el subgrupo de referencia de carrera (`careerRetirementAwards`). El motor lo identifica por entrada joven positiva o sin indicador y edad de alta al menos igual a la edad de referencia de su generación menos dos años. Las dos medias del subgrupo usan su propio recuento. Si falta población, la media se deja en blanco. La hoja distingue ese caso de un capital medio igual a cero.

Mientras se trabaja, L y P siguen al salario real: `L ← L · w_t/w_{t−1}` (`:371-374`). Las salidas `newAwardPublicAnnual`, `newAwardAnnuityAnnual` y `newAwardFundedCapitalPerRetiree` miden la cuantía media de las altas del año (`:423-438, 567-574`). La tasa de sustitución que se publica es la del stock: `replacementRate = (L+P+Y pagados + A pagada) / R_t / w_t` (`:52, 108`). Desde la 1.86, A pagada deja fuera la renta del fondo de quien no llega a pensión contributiva (carrera incompleta, `noClaim`): esas personas no cuentan en R_t. Esa renta se sigue pagando y está en `fundedBenefits` y en el fondo; aparte, en `fundedBenefitsNoClaim` (auditoría de la 1.85, 1). Con la respuesta Laffer completa el denominador es w_t·hrs (`:84`).

### 3.4 Revalorización de las pensiones en curso

Al empezar el año, antes de los semestres (`src/current-simulation-core-v10.js:338-343`):

```
jubilados:   L ← L · I_t ;   P ← P · I_t          (P ← P · w_t/w_{t−1} · FS_t con puntos)
I_t = (1 + r^nom_t) / (1 + π_t)
r^nom_t = max(0, π_{t−1})       modo 'cpi'
r^nom_t = max(0, π_{t−1}) + d    modo 'cpi-points' (d: puntos frente al IPC; lo que escribe la consola)
r^nom_t = r_manual              modo 'manual' (tasa nominal fija; escenarios anteriores al 24/11/2026)
```

- π_t = `inflationRate`, 0,02 (S). π_{t−1} para 2027 = 0,039: es la previsión del IPCA medio de 2026 del Banco de España, no el dato legal de diciembre a noviembre (R). Con la opción por defecto de la AIReF para el corto plazo (`airefShortRunEmployment` = 1), π_t es 2,6 % en 2027, 2,3 % en 2028, 2,1 % en 2029 y 2,0 % en 2030 (`src/shared/short-run-employment.js`). El contrafactual de 1985 apaga esa opción (`src/retrospective-model-1985.js:279-284`). Por eso:
  - I_2027 = 1,039/1,026;
  - I_t es 1,0029 en 2028, 1,0020 en 2029 y 1,0010 en 2030;
  - desde 2031, π_{t−1} = π_t, así que I_t = 1 (`src/current-policy-v2.js:116-132`). La regla legal (media de 12 tasas interanuales del IPC, con suelo cero, art. 58 LGSS) está implementada (`:49-54`) pero el motor por defecto usa su aproximación anual (S).
- `pensionRevaluationMode` = 'cpi' y `pensionRevaluationRate` = 0. El ajuste es «Subida anual de las pensiones». El rango va de −10 % a +10 %: nominal en 'manual', puntos sobre el IPC en 'cpi-points' (`src/config-current-v2.js:5-19`). La consola escribe 'cpi-points' desde el 24/11/2026, para que «puntos frente a los precios» sea cierto con cualquier inflación. Antes escribía 'manual' con un 2 % fijo.
- Afecta solo a L y P en curso. La pensión nocional Y sigue el índice nocional (3.6). La renta privada A es real y fija salvo por el ajuste de rentabilidad (3.8).

### 3.5 Sistemas y mezcla de la cuota

`system` ∈ {`payg`, `ndc`, `funded`, `mixed`}, por defecto 'payg', «Sistema de pensiones» (`src/config-core.js:10`, `src/shared/default-config.js:38`). Los pesos base de la cuota de jubilación son:

```
payg:   (1, 0, 0)    ndc: (0, 1, 0)    funded: (0, 0, 1)
mixed:  (μ_payg, μ_ndc, μ_funded) = mix,   Σμ = 1 (tolerancia 1e−9)
```

`mix` = {payg 0,34, ndc 0,33, funded 0,33}, «Reparto de la cuota entre reparto, nocionales y fondo» (`src/config-core.js:45-62`, `src/shared/default-config.js:39`). Los pesos se aplican solo a la cotización de jubilación. La cotización total se divide así:

```
τ^ret_t  = τ_cfg · σ_ret · ajuste_ord_t                         (parte repartible)
τ^prot_t = τ_cfg · (1 − σ_ret) · ajuste_ord_t + τ^MEI_t + τ^sol_t (+ recargo del freno)
```

- τ_cfg = `contributionRate`, 0,2215 (= pool ordinario de pensiones / masa salarial, R), «Cotización para pensiones». σ_ret = `retirementContributionShare` = 0,7349 (nómina de jubilación SS / nómina de todas las pensiones SS, R). ajuste_ord es la respuesta de las bases topadas y del RETA (`src/current-policy-v7.js:28-34`, `src/current-policy-v5.js:41-63`).
- τ^MEI_t sigue el calendario legal: 0,9 % en 2026, 1,0 % en 2027, 1,1 % en 2028 y 1,2 % de 2029 a 2050; después, 0 (O) (`src/current-policy-v2.js:27-30, 138`). τ^sol es la cuota de solidaridad (`src/current-policy-v5.js:61, 67`, a través de `src/current-policy-v7.js:30`). La capa v3 solo se usa con `contributionMechanism` distinto de 'capped-bases' (`src/model-current-v10.js:124`). Ambas son siempre públicas: no generan derechos individuales ni van al fondo.

Variantes "de golpe" (`transitionMode` = 'none'): los pesos se aplican a todas las células activas desde 2027. `funded` y `mixed` sin transición se presentan como «Capitalización de golpe» y «Mixto de golpe» (`src/shared/scenario-labels.js:9`).

### 3.6 Cuentas nocionales

Índice nocional semestral, igual para activos y jubilados (`src/current-simulation-core-v10.js:276, 314-315`):

```
J_t = sqrt( (W_t / W_{t−1}) · Fr_t )            W = trabajadores ETC × w (masa salarial real)
Fr_t = min(1, C^nd_{t−1} / Y^nd_{t−1})^{1/3}    con ndcBalancing = 1; si no, 1
```

Activo, en cada semestre: `B ← B·J_t + 0,5·w_t·τ^ret_t·e·hrs·ω^ndc` (`:446-465`). La revalorización va antes que la aportación del semestre. Muerte de un activo: con `ndcInheritanceGains` = 0, el saldo se extingue (`notionalRightsExtinguished`); con 1, se reparte entre los supervivientes de la célula: B ← B/S (`:489-495`).

Jubilación en el semestre h, con edad a:

```
Y = B / ä(t, a, s, h; λ, ν_h)
ä = Σ_k 0,5 · Π_{j<k} S_j / (1+ν_h)^k ,    ν_h = sqrt(1 + ν) − 1
```

- ν = `ndcAnnuityNorm`, 0, «Cuentas nocionales: interés de la renta» (rango 0–3 %). Con ν = 0, ä es la esperanza de vida de pagos semestrales sin descuento (`src/current-cohorts-v10.js:67-99`, `src/mortality-core.js:102-133`).

Jubilado, en cada semestre (`src/current-simulation-core-v10.js:465, 510, 520-523, 529-532`):

```
pago = min(B, 0,5·Y);   B ← (B − pago)·J_t;   Y ← Y · J_t/(1+ν_h);   B ← B/S
```

El saldo de los jubilados que fallecen queda en la célula: es una reserva colectiva y un crédito de mortalidad de memoria (`notionalMortalityCredits`), no un ingreso del Tesoro. Las aportaciones nocionales C^nd (`notionalCredits`) se quedan en caja pública y pagan las pensiones de hoy. B no es un activo invertido (`fundingAssumptions.notionalBalances`, `:676`).

Opciones de `src/shared/ndc-options.js`, todas apagadas por defecto (S, diseño de Devesa et al. 2025a y de Suecia):

```
Entrada por generaciones (ndcPhaseIn = 1):
  φ_c = clamp((c − c_0 + 1) / G, 0, 1)
  ω' = (ω^payg + ω^ndc·(1−φ_c), ω^ndc·φ_c, ω^funded)
```

- c_0 = `ndcPhaseInFirstCohort` 1971 y G = `ndcPhaseInYears` 20 (`src/shared/ndc-options.js:40-53`). El freno: `ndcBalancing` usa C^nd y Y^nd del año anterior (`:56-62`). Desde la 1.72, Y^nd es lo debido, antes de un recorte de pagos: la reserva se sigue cargando entera (`paymentAdjustment.scheduledNdcBenefits`). Es una regla de caja, no el balance actuarial sueco: no hay fondo colchón ni activo de cotizaciones.
- `fundedExtraContribution` (0; 0–10 puntos), «Ahorro adicional al fondo». Se paga encima de la cotización de hoy y va solo a F (`src/current-simulation-core-v10.js:417, 465`). Nunca entra en las cotizaciones públicas. Entra en las bases fiscales (`:584`).
- En la conciliación anual, `totalContributions = publicContributions + fundedContributions`. Al fondo entran la cuota ordinaria destinada a capitalización y, una sola vez por separado, `fundedExtraContributions`. Al saldo de apertura se añaden esas entradas, las aportaciones externas y transferencias de reserva que procedan y el rendimiento con su signo. Se restan las prestaciones, las herencias pagadas y las pérdidas por reestructuración. Desde 4.2.17 el comprobador `tests/helpers/ledger.mjs` incluye el ahorro adicional. El informe conserva la precisión necesaria para distinguir una cuota positiva pequeña de un cero y su complemento del 100 %.

Derechos pasados en cuenta nocional (`src/shared/ndc-past-rights.js`, experimento 1.52). Actúa con `ndcPastRights` = 1 y solo si `system` = 'ndc' (`:36`). En 2027, para cada célula activa con L > 0 (`src/current-simulation-core-v10.js:322-338`):

```
share = min( π(a_2027), φ_c )
π(a) = 1 si a ≤ A_full;  0 si a ≥ A_none;  (A_none − a)/(A_none − A_full) si no
K = L·τ_2026·43/0,77 + v·( L·ä(T_c, a_T, s, 1; λ, ν_h) − L·τ_2026·43/0,77 )
B ← B + share·K ;   L ← L·(1 − share)
```

- τ_2026 es el tipo de jubilación de la ley de 2026, no el del escenario. v = `ndcPastRightsValue`: 0 es lo cotizado, sin interés (Suecia, Letonia); 1 es el capital que compra la pensión ya ganada (≈ Polonia). A_full = 45 y A_none = 65 (`src/shared/ndc-past-rights.js:49-55, 66-71`). La conversión ocurre antes de la revalorización de L de 2027. No es una aportación y no financia nada.

### 3.7 Sistema de puntos (estilo alemán)

Con `pointsSystem` = 1, «Sistema de puntos (como Alemania)», los derechos de reparto P devengados desde 2027 siguen el valor del punto, tanto los de activos como los de jubilados. L sigue con las reglas de hoy (`src/current-simulation-core-v10.js:338-342`).

```
P ← P · (w_t/w_{t−1}) · FS_t
FS_t = 1 + α·(1 − PQ_{t−1}/PQ_{t−2}),   PQ = jubilados contributivos / trabajadores ETC
```

- α = `pointsSustainabilityFactor`, 0,25 (O: SGB VI § 68). Ajuste: «Sistema de puntos: factor de sostenibilidad» (`src/shared/points-system.js:23-30`).
- El devengo semestral es el mismo de 3.3: un año al salario medio da el mismo derecho que en reparto. Lo que cambia es la indexación (S).

### 3.8 Capitalización individual

Activo, en cada semestre (`src/current-simulation-core-v10.js:420-452`):

```
F ← F·(1 + r^a_h) + 0,5·w_t·(τ^ret_t·ω^funded + τ^extra)·e·hrs
```

Desde 4.2.22, `fundedOwnership` permite fijar herencia individual (1) o redistribución entre supervivientes (2). El valor 0 reproduce la titularidad de la cartera anterior. Para `fundedExtraOwnership`, 0 sigue la regla efectiva del principal, 1 y 2 la sustituyen solo para el ahorro adicional. Por defecto los dos orígenes comparten rentabilidad y costes. Desde 4.2.23, extraPortfolio permite elegir equilibrada, global, ciclo de vida, deuda cautiva o personalizada. La última prescinde de las primas automáticas de cartera. La rentabilidad de partida y la comisión del ahorro adicional se configuran aparte. En cautiva rigen los cupones. La tasa técnica independiente, cuando se activa, sigue siendo común.

El saldo adicional forma parte de F. Su cierre es apertura más aportaciones y retorno neto, menos rentas, herencias y pérdida por reestructuración. La redistribución es interna. El saldo ordinario se obtiene restando al total la parte adicional. Con cartera común las quitas se reparten según saldos de apertura. Con carteras distintas se valora la exposición cautiva y se limita la parte de mercado a la deuda restante. Si ambas son cautivas, comparten la asignación efectiva de títulos. En deuda cautiva se conserva la composición de la reserva que devenga el cupón antes de ingresar las cuotas del semestre. Si se sigue al principal, al jubilarse se fija la proporción adicional del saldo convertido y se aplica a pagos y reservas posteriores. Con cartera propia se mantienen dos saldos y se convierte cada parte a renta por separado. Véase `src/fund-sources.js`.

La cobertura de altas divide las jubilaciones contributivas con capital positivo entre todas las nuevas jubilaciones contributivas. Los importes condicionados usan solo el primer grupo. La cobertura de cobro usa la media semestral de jubilados con pago positivo sobre la misma medida de jubilados contributivos. Si no hay denominador, la media o proporción queda vacía. Con tramos salariales se omite el recuento individual cuando hay conversiones o pagos ordinarios positivos de composición desconocida. Si son nulos se identifica el cero y se puede medir la cobertura del extra por separado. La suma de recuentos puede duplicar personas.

La rentabilidad se aplica antes de la aportación. Muerte de un activo: F·N·(1−S) sale como herencia privada (`fundedBequests`). Con fondo común se queda en la célula: F ← F/S (`fundedPooledBalances`).

Jubilación: `A = F / ä(t, a, s, h; λ, r^ann_h)` (`:419-421`). Jubilado, en cada semestre (`:501, 508-516, 525-528`):

```
pago = min(F, 0,5·A);  F ← (F − pago)·(1 + r^j_h);  A ← A·(1+r^j_h)/(1+r^ann_h,alta);  F ← F/S
```

- Desde la 4.2.21, con `independentAnnuity = 1` se usa `r^ann_h,alta = √(1 + annuityRate) − 1` para el divisor y las revisiones posteriores. El rendimiento efectivo de las reservas conserva la regla de la cartera, incluidos los cupones cautivos. El modo inicial vinculado aplica las fórmulas por cartera indicadas a continuación. La tasa media de altas se pondera por capital y se omite si ninguna alta convierte capital. La revisión agregada suma los cambios de renta anual por rendimiento de cada semestre ponderados por supervivientes. No se suma como pago.
- `r^ann_h,alta` es el tipo de la renta del año de jubilación: el del contrato, guardado en cada cohorte (`annuityHalfRate`, desde la 1.76). Con una cartera cuyo tipo de renta se mueve, como el fondo cautivo, la renta ya no acumula reservas que nadie cobra, ni las agota.
- Lo que se deja de pagar porque la reserva se acaba sale en `fundedAnnuityShortfall`; no existe mientras no pase (punto 5).

Las rentabilidades semestrales son `r_h = sqrt(1 + r) − 1`. En la cartera base ('balanced-standard'):

```
r^a = r^j = max(−0,95, ρ − f + choque_t + δ_t)
r^ann = ρ − f
```

- ρ = `realReturn`, 0,03, «Rentabilidad real de los fondos» (S). f = `feeRate`, 0,005, «Comisión de gestión del fondo» (S). choque = `marketShock`, 0, «Caída del mercado en 2035». El año del choque es 2035 por el contexto v10 (`src/model-current-v10.js:195`); el núcleo usaría 2039 en su lugar. δ_t son choques de ejecución (`runtime.returnShocks`) que no se guardan en la configuración (`:191-197`).
- Desde 4.2.11 la cartera base comparte con los demás estilos de mercado el suelo técnico de 0,05 sobre el factor anual combinado. Se aplica antes de obtener el factor semestral por raíz cuadrada. Por ejemplo, con rentabilidad del 0 %, comisión del 0,5 %, caída del 50 % en 2035 y un sorteo de −50 puntos, el −100,5 % resultante se limita a −95 %. Es una hipótesis del simulador y puede suavizar las pérdidas extremas.
- Riesgo limita por separado los sorteos a ±50 puntos porcentuales. La página, el CSV y el SVG distinguen esos sorteos de los años en que intervino el suelo de pérdida combinada sobre saldo invertido. Cada trayectoria afectada cuenta una vez y cada año de esa trayectoria también, aunque alcance a varias cohortes o a ambos semestres. Se conservan las trayectorias y los sorteos originales.
- Por la regla de ajuste de A, un choque en el año de pago rebaja para siempre las rentas en curso.
- Las herencias y el crédito de mortalidad de los jubilados (`fundedMortalityCredits`) son transferencias dentro de la célula, no ingresos públicos.
- Variante de memoria «conservar capital»: se cobra solo la rentabilidad positiva de F, y F queda como herencia (`preservedFundedBenefits` y `averagePensionPreserveCapitalAnnual`, `:502-506, 78-85`). No entra en las cuentas públicas.

Estilos de cartera (`capitalizationStyle`, «Dónde se invierte el fondo»; `src/progressive-transition.js:498-606`). Se activan si el estilo no es el base, si hay régimen de automatización o si hay automatización de la administración (`src/current-simulation-core-v10.js:359-371`). Todas las primas son supuestos (S); "1+r" tiene un suelo de 0,05.

```
lifecycle-ap7:   r^a = ρ + 0,021·e(a) − min(f,0,0012) + choque·(0,85 | 0,25 desde 55)
                 e(a) = 1 hasta 54; lineal hasta 0,35 a los 65 ; r^ann = ρ + 0,006 − f' ; r^j = r^ann + 0,20·choque
collective-cdc:  r^a = ρ + 0,016 − min(f,0,0015) + choque ; r^ann = ρ + 0,013 − f' ; r^j = r^ann + choque
dividend-endowment / common-fund:
                 r^a = ρ + 0,0125 − min(f,0,0015) + 0,5·choque ; r^ann = ρ + 0,010 − f' ; r^j = r^ann + 0,25·choque
sovereign-captive (tarifa de apertura para convertir el ahorro en renta):
                 r^ann = (1 + b₁·(i₁ − rep))/(1 + π_t) − 1 − max(f,0,006)
                 rep = min(0,007, (D/PIB_{t−1} − 135)·0,00006) si D/PIB > 135 %
```

En la cartera cautiva, desde la 4.2.5, el fondo inicial F y la deuda inicial D se miden en euros nominales. Con quita h, el valor de los bonos es B = min(F, D)·(1 − h) y el efectivo es E = max(F − D, 0). La fracción invertida b = B/(B + E) vale cero si no hay saldo. La pérdida de principal es h·min(F, D). La comisión recae sobre la cartera completa. Se supone que el efectivo no percibe interés nominal. Su valor real sigue sujeto a la inflación.

Desde la 4.2.6 se liquidan dos cupones simples. El primer libro es el de apertura tras el canje. El segundo es el que queda tras los vencimientos, las recompras, las renovaciones y las emisiones del año. Por convenio, estos cambios de deuda se sitúan a mitad de ejercicio y el fondo se reequilibra a la par. El tipo i de cada semestre es el cupón medio ponderado de su libro, cero si está vacío. El efectivo de los partícipes sigue separado de la caja del Tesoro.

```
B₁ = min(F, D)·(1 − h)
F₂ = saldo real de las cohortes tras el primer semestre × P₁
B₂ = min(F₂, deuda nominal del libro de cierre)
P₁ = P_apertura·√(1 + π_t)       P₂ = P_apertura·(1 + π_t)
Cₛ = Bₛ·(iₛ − rep)/2             ahorro nominal del Tesoro = rep·(B₁ + B₂)/2
```

El ahorro de intereses afecta a la emisión necesaria y con ella a B₂. `financeHalves` en `src/current-fiscal-v13.js` resuelve ese importe por iteración, también en el cálculo de deuda a tipo base. Con represión nula resuelve directamente. Si se agota toda la deuda y no se vuelve a emitir, B₂ y C₂ valen cero aunque el fondo tenga saldo.

`captiveSettlement` en `src/captive-portfolio.js` distribuye Cₛ/Pₛ entre las reservas reales que siguen invertidas tras la paga, antes de la cuota nueva y de las bajas por mortalidad. La base para distribuir el cupón puede diferir del nominal que lo devengó. La fila da ambos cupones en euros nominales en `captiveFirstCouponNominal` y `captiveSecondCouponNominal`. El rendimiento real de cada reserva en el semestre se calcula así, con bₛ igual al peso de los bonos y Rₛ igual a la suma de las reservas que participan en el reparto.

```
rₛ = √max(0,05, 1/(1 + π_t) − max(f,0,006) + bₛ·(e·choque + desvío)) − 1 + Cₛ/(Pₛ·Rₛ)
e = 0,40 en actividad o 0,30 en jubilación
```

El término del cupón vale cero si no hay reserva ni cupón. El desvío corresponde a la senda de mercado de Riesgo. La renta se cotiza con la información de apertura y se reajusta para la siguiente paga en función del rendimiento realizado. Así, la prestación ya comprometida no anticipa intereses que dependen de la financiación de ese ejercicio.

- En 4.2.18, el informe distingue el porcentaje solicitado del efectivamente expuesto sobre el fondo de apertura, y separa el efecto del principal y el de las condiciones. Cada acuerdo se liquida una vez. En una cartera de mercado, la exposición se limita al valor de mercado de la deuda disponible. En la cautiva se utiliza el principal que puede mantener. Sin fondo, el porcentaje efectivo queda sin base.
- En una quita, el fondo cautivo pierde solo el nominal de sus bonos. La quita se aplica al nominal expuesto con independencia del tipo de descuento. Desde ese año los bonos restantes cobran el cupón de la deuda canjeada (`faceValueOnly`, `src/creditor-fund-loss.js`). Con un valor presente, los cupones más bajos se contarían dos veces. Desde la 1.75.
- `π_t` es la subida de precios del propio modelo: en el contrafactual de 1985, la histórica antes de 2026 (`inflationAt`). Desde la 1.75.
- La guía, sin el tipo del Estado, sigue mostrando la aproximación antigua.

La prima de IA (`aiCapitalReturnBoost`) es cero sin régimen de automatización. 'common-fund' invierte como 'dividend-endowment'. Con la regla de titularidad anterior, en 'common-fund' el saldo de quien muere antes de jubilarse se queda en el fondo (`isCommonFund`, `src/shared/scenario-labels.js:24`). Es el estilo del Mixto progresivo de referencia.

### 3.9 Transiciones (mixto progresivo)

Con `transitionMode` ≠ 'none' y t > 2026, los pesos de cada célula activa se sustituyen por `cohortTransitionWeights` y después pasan por la entrada por generaciones de 3.6 (`src/current-simulation-core-v10.js:411`; `src/progressive-transition.js:132-243`). Las células ya jubiladas no cambian. La meta de capitalización es:

```
M = 1 si system = funded ;  M = transitionTargetFunded si system = mixed ;  M = ω^funded_base (= 0) si payg/ndc
```

Con M = 0, un mixto en transición conserva el reparto interno de la parte pública y no envía cuota ordinaria al fondo. En el mixto de golpe se aplican los tres pesos de `mix`. En el mixto con transición la meta `transitionTargetFunded` sustituye a `mix.funded`. En capitalización con transición la meta efectiva es el 100 % y el objetivo mixto queda guardado.

Desde 4.2.18, al elegir «La del sistema» en la transición mixta se muestra y se edita la proporción pública `p = mix.payg / (mix.payg + mix.ndc)`. Para un peso público guardado `s = mix.payg + mix.ndc`, elegir `p` guarda `s·p` en reparto y `s − s·p` en nocionales. Se conservan el tercer peso y el objetivo. Si `s ≤ 10⁻⁹` el motor aplica reparto al tramo público, se explica el motivo y se mantienen los valores importados.

Desde 4.2.21, `new-entrants` marca las cohortes nuevas con su primer año de incorporación. Una persona de la población inicial sigue en el pilar público para sus cuotas ordinarias, aunque vuelva a trabajar. Las nuevas cohortes entran a cualquier edad con el objetivo elegido. El modelo carece de historia anterior para altas migratorias. Los derechos previos y las aportaciones extra siguen sus reglas respectivas. El corte y el calendario se conservan inactivos.

Desde 4.2.19 los rótulos explicitan que `entrants-only` aplica el factor de edad también a quienes ya trabajaban y que `salary-cap-shield` acelera la transición sin usar umbral salarial. La consola indica los años de referencia y el año de ritmo completo, si lo hay. En 1985 se sustituye 2026 por 1984 al calcular la edad y el tiempo. En `pension-runoff` la velocidad depende de las bajas de pensionistas iniciales y en `entrants-only` se prescinde del plazo.

#### Tramos salariales

Desde 4.2.22, `salary-bands` aplica el objetivo M únicamente al exceso cotizable. La rampa acelerada por edad conserva su identificador `salary-cap-shield` y su fórmula anterior.

Para cada ejercicio se toman los efectivos nᵢ y las medias salariales de los 100 centiles AEAT de `data/contribution-bases-v5.js`. Cada media se actualiza con el puente 2024–2026 y el índice salarial nominal del modelo. El tope B procede de `baseResponse`. H es el salario protegido en euros de 2026 multiplicado por el índice de precios o, si se elige, el de salarios nominales.

```
bᵢ = min(salarioᵢ, B)
exceso_RG = Σ nᵢ · max(0, bᵢ − H) / Σ nᵢ · bᵢ
peso_RG = tgssOrdinaryRG · cappedToWage / ordinaryAdjustment
progreso = exceso_RG · peso_RG · entrada · calendario
peso_fondo = M · progreso
```

La entrada vale 1 para todas las cohortes incluidas y 0 para las demás. Con solo nuevas altas se exige entrada posterior a la apertura. El calendario vale 1 o min(1, años transcurridos / años de referencia). La base de cotización ya está ajustada en el tipo de jubilación. Se aplica esta fracción una vez sobre la cuota. El complemento financia los pilares públicos según el puente elegido. Se conservan derechos anteriores, MEI, solidaridad y cuotas protegidas. La misma ponderación alimenta las nuevas acreditaciones y el cálculo de bases con cuota cero.

Con suelo cero todo el Régimen General es elegible. A partir del tope, nada. Los autónomos y demás regímenes quedan fuera del desvío. Los 30.000 € iniciales son editables y la modalidad hereda el objetivo que ya tenga el mixto. En capitalización con transición el objetivo sigue siendo el 100 % del tramo. Los límites del control son 0 y 500.000 € anuales de 2026. Antes de 2026 la retrospectiva usa la distribución de referencia, el peso de 2026 y un tope proporcional al salario. Es una hipótesis adicional.

El cálculo reparte masas salariales dentro de cada cohorte. Los centiles sirven de pesos y no aportan historiales de salarios, mortalidad diferencial ni recuentos nacionales. La fracción de grupos por encima del umbral no mide jubilados con saldo. Véanse `src/salary-bands.js` y `src/progressive-transition.js`.

#### Derechos y jornada desde 4.2.23

En la regla original se usa la distribución a jornada completa. Con ingresos efectivos, se multiplica el salario de cada grupo por el factor de horas h antes de aplicar el tope B. Con suelo proporcional, también se multiplica H por h. El índice de empleo o sustitución por robots no se interpreta como una reducción de jornada. Para incorporar el efecto del tope, sea T(h) la suma ponderada de bases topadas y R = tgssOrdinaryRG · cappedToWage. Se sustituye R por R′ = R · T(h)/(h · T(1)) y el peso del régimen por R′/(ordinaryAdjustment − R + R′). Esta operación reparte la cuota ya calculada, sin multiplicarla otra vez por h.

La porción protegida de las cohortes incluidas es P = peso_RG · (1 − exceso_RG), limitada a la cuota pública. Por defecto sigue el puente del sistema. Con regla propia, si N es la fracción nocional del resto público y q la elegida para el suelo, el peso nocional previo a la implantación gradual es P · q + (1 − peso_fondo − P) · N. Reparto recibe el remanente público. La rampa de inversión actúa sobre el exceso. Los derechos ya devengados se conservan.

#### Experimentos en Sensibilidad

A y C usan reparto en el puente y el suelo. B y D usan las reglas públicas del ensayo. A y B anulan el objetivo de capitalización ordinaria, C y D lo mantienen. Se conserva el ahorro adicional. A representa un control dentro del mixto, por lo que puede diferir del sistema Reparto de Comparar. Para partir de reparto o cuentas nocionales se propone un mixto por tramos con el puente y objetivo de referencia del progresivo. Desde capitalización se toma un objetivo inicial del 100 %. Se muestra la configuración antes de calcular.

El efecto del cambio público sin fondo ordinario es B − A. El del fondo con reparto es C − A. La interacción es D − B − C + A. No se restan fechas de incumplimiento. Cada celda cambia el suelo y el objetivo de D y conserva el resto. Se consultan 2026–2070, con importes reales. El desvío acumulado incluye la historia si existe, sin duplicar 2026. Las fechas estructurales y las personales se calculan por separado para el horizonte completo. La renta privada media excluye pagos a personas sin jubilación contributiva. Los pagos totales del fondo sí los incluyen.

#### Cobertura y evaluación desde 4.2.24

En cada alta contributiva se observa si hay ahorro adicional positivo. Si existe capital ordinario positivo con tramos, los centiles transversales no identifican a sus titulares. La cota inferior de personas con algún capital es entonces el recuento adicional. La superior suma las cohortes con alguna de las dos fuentes, contando una sola vez cada cohorte y excluyendo las que carecen de ambas. Cuando toda la población tiene saldo adicional, la unión cubre el 100 % y el recuento ordinario sigue siendo desconocido. Para las rentas se usa el mismo procedimiento sobre los pagos semestrales ponderados. No se deduce cobertura a partir del saldo al cierre.

Para un capital o renta inicial agregados X y recuento entre L y U, la media condicional está entre X/U y X/L. Se omite cada extremo cuyo divisor sea cero. Los intervalos son cotas del modelo agregado, sin interpretación de probabilidad.

En Sensibilidad se distinguen la primera tensión financiera persistente y la primera insuficiencia de la pensión. La más temprana determina el problema estructural. En otra serie se comprueban los límites del usuario sobre deuda, brecha y sustitución. Se excluye la apertura de 2026, se cuentan todos los años que exceden algún límite y se registra el primer retorno al cumplimiento aunque haya recaídas. La igualdad con el límite es admisible. Cambiar estos límites no modifica el veredicto estructural ni los flujos.

La renta adicional mensual divide los pagos adicionales a jubilados contributivos entre doce y el número medio de jubilados. Los pagos a personas sin derecho contributivo se descuentan en su origen. La renta ordinaria completa la renta privada. El resto de la pensión se concilia con derechos anteriores, reparto, nocionales y ajustes. Restar la renta adicional mantiene la historia observada. El contraste opcional realiza otras cuatro simulaciones de reparto y progresivo desde 2026 con ahorro cero y con el porcentaje elegido, conservando el resto de supuestos aplicables. No se mezcla ese contraste con la interacción A–D.

#### Distribución transversal del Régimen General

Los diez deciles agrupan los 100 centiles en bloques consecutivos de diez, ponderados por sus efectivos. Se calcula la media de salario, base topada, base protegida y exceso de cada bloque. Si hay desvío, se distribuye el flujo ordinario anual proporcionalmente a la masa de exceso cotizable del bloque. Sin desvío se omite la concentración. El reparto por deciles supone la misma distribución en las cohortes incluidas y no atribuye a un decil los activos acumulados ni la pensión de toda una carrera.

El ensayo por centil toma la media salarial del grupo elegido, trasladada a euros de 2026 y redondeada hacia arriba al primer céntimo que cubre esa media. Los importes manuales y ya guardados se respetan. Es una aproximación al umbral, no una frontera observada entre grupos. Con la distribución fija del modelo, actualizar esa media con el índice salarial reproduce la trayectoria de ese grupo. Si se usan ingresos efectivos, también se aplica el factor de jornada al suelo. El tope sigue actuando sobre las bases. La variante se guarda como importe indexado con las opciones de jornada existentes. El rango de centil figura en los ejes exportados del ensayo.

#### Coste y recuperación desde 4.2.27

En los ensayos por tramos, A conserva el contexto del mixto con puente de reparto y desvío cero. B cambia la regla pública, C incorpora el fondo con puente y D combina las reformas. A no equivale necesariamente al escenario independiente de reparto. Cada contraste aplica los mismos coeficientes a todas las partidas. D − B − C + A mide interacción. En años de ingresos se restan los cocientes de cada trayectoria.

Se parte de los saldos de cierre de 2026 y se contabilizan flujos de 2027 a 2070. En la retrospectiva se puede elegir además 1985–2026 o 1985–2070, con apertura en 1984. El año 2026 entra una vez. La apertura participa en el máximo y en el primer descenso, sin imputar sus saldos como pagos. Recuperación significa volver a una diferencia de deuda no positiva después de un exceso, o a una diferencia primaria acumulada no negativa después de un déficit relativo. La recuperación mantenida exige conservar esa condición hasta el final del intervalo. Se distingue ausencia de deterioro de falta de recuperación.

En M€ de 2026, variación de deuda = − saldo primario + intereses + variación de caja + reexpresión neta − quita + ajuste flujo-fondo. Se contrasta el residuo anual con 1 €. «Otros ajustes» agrupa las tres últimas partidas. No se vuelve a sumar el desvío de cuotas, ya reflejado en el saldo primario. La comparación con el tipo base es descriptiva. El fondo privado no amortiza deuda pública. Excel separa series, recuperación, conciliación y generaciones.

#### Generaciones y carreras individuales

En el motor por tramos se agrupan los flujos semestrales por año de nacimiento. Las aportaciones se ponderan por la población al inicio del semestre. Los pagos siguen la misma exposición que las cuentas originales, con ajuste de pago público separado de los derechos programados. Capital y rentas iniciales se ponderan por altas con carrera. Un guion indica falta de altas. La columna extra forma parte del capital total y los créditos nocionales son derechos, no ahorro invertido. Desde y hasta acotan la observación de la generación, que puede incluir solo parte de su vida. El reparto independiente R mantiene los supuestos y el ahorro adicional, sin transición, desde la apertura de 2026. Si se estudia 1985 se usa A y se identifica el control en la gráfica.

Las exposiciones a cotización suman semestres ponderados por empleo y población inicial. Las exposiciones a jubilación suman semestres con carrera reconocida. La media mensual observada utiliza los pagos de ese colectivo y doce meses por año de exposición. La columna agregada privada también registra cobros sin derecho público. El saldo observado resta cuotas y ahorro adicional de los pagos públicos y privados. No incluye una segunda deducción por desvío, ni se capitaliza o descuenta. La referencia de 16 años indica si la ventana puede truncar la carrera. La última observación no prueba el fallecimiento de toda la generación.

La recuperación de prestaciones usa la diferencia acumulada de pagos, y la de pensión media usa la diferencia mensual de cada año. Ambas exigen deterioro previo. La cascada parte de la diferencia de deuda en la apertura del año elegido. La tabla web presenta el residuo en euros y Excel en M€.

#### Carreras y cobro desde 4.2.28

Los cambios de rentabilidad y contratos solo se aplican al comparador individual. Se conservan las medias salariales por centil, la jornada, los topes, el suelo y el desvío de la cuenta anterior. La tasa constante laboral es la rentabilidad real bruta menos la comisión anual. Las series de sustitución son tasas anuales reales netas. Cada año se aplica la raíz del factor en cada semestre y se ingresa después media aportación. Las tasas personalizadas se separan con punto y coma. Invertir cambia el orden del bloque indicado dentro de cada etapa, sin cambiar el resto de la trayectoria.

El índice de mercado no incluye aportaciones. Se mide su rentabilidad geométrica, su caída desde máximos y el periodo más largo por debajo de un máximo. El rendimiento anual del partícipe iguala el valor final de las aportaciones semestrales al saldo de cierre. Queda sin estimación si no hay aportaciones o no hay una solución interior. Las pérdidas anteriores a la jubilación cambian el capital inicial del contrato. Las posteriores afectan a la cuenta invertida. Las rentas contratadas conservan su importe técnico.

La cuenta con retiradas aplica el factor anual en doce pasos y paga al final de cada mes como máximo el saldo disponible. Si se elige cero, se divide el capital por la suma de los descuentos mensuales acumulados durante el plazo. Es una retirada calculada con conocimiento de la trayectoria, sin garantía futura. Si el capital se agota, deja de pagar. Al terminar el plazo el remanente continúa invertido. La caída del saldo incluye las retiradas. La cuenta de rendimientos retira la ganancia positiva del año y carga las pérdidas al capital.

Se mantienen separadas la edad que se muestra, el plazo de la temporal y la valoración actuarial. La tabla llega hasta el cierre de los 140 años, cubriendo incluso el plazo máximo permitido. Las cuentas muestran el valor esperado de los saldos vivos al final, separado de pagos y herencias. Para la vitalicia pura se usa el factor completo del motor, con la cola de mortalidad. La columna de valor restante resta al valor completo los pagos esperados hasta cada edad. El descuento se refiere a la jubilación. La temporal paga mensualmente a vencimiento, con supervivencia al inicio del semestre y devolución del remanente al final del semestre de fallecimiento. La cuenta de rendimientos paga al cierre anual y transmite el saldo de cierre si el titular fallece ese año.

La prima C de cada alternativa se usa una sola vez. Para cada semestre anticipado a tiempo t, S es la probabilidad de seguir vivo y v el descuento al tipo técnico. El factor puro A suma 0,5 × S × v. La renta anual pura es C/A. En la garantía se suma al factor 0,5 × (1 − S) × v durante los años garantizados. Ese suplemento financia los pagos pendientes a beneficiarios. Para devolución parcial se busca por bisección la renta anual R que cumple C = R × A + valor esperado de las devoluciones. Al morir tras el semestre se devuelve la fracción elegida de max(0, C − R × (t + 0,5)). Las devoluciones se valoran hasta los 140 años, límite explícito de esta ilustración. La parte de renta vitalicia posterior sigue incluida en A. La valoración a descuento del usuario se hace después de fijar la renta. El residuo técnico contrasta la prima con el coste de sus compromisos. En el reparto del capital se contrata la vitalicia pura con la fracción elegida y el resto se invierte en la cuenta de rendimientos.

#### Saldos generacionales y alternativas eficientes

Por nacimiento se presentan años y edades observados, población al cierre, activos individuales, reservas colectivas, saldo nocional, derechos públicos anuales y herencias acumuladas. Las reservas de rentas ya mutualizadas son colectivas. Los derechos anuales reflejan las reglas vigentes en la cohorte, con eventual componente nocional en pago. No se suman al saldo nocional ni al patrimonio. El valor a 2026 de los flujos suma (pagos públicos y privados − cotizaciones − ahorro extra) dividido por (1 + descuento real) elevado a año menos 2026. A cero reproduce el saldo observado. El descuento es independiente de los tipos financieros. Las herencias y los saldos se informan aparte para evitar doble cómputo. Una ventana truncada no determina el balance vital.

La frontera usa solo las posiciones de matriz con datos finitos para todas las dimensiones seleccionadas en el mismo año. A domina a B si es al menos igual en todos los sentidos elegidos y estrictamente mejor en alguno. Las posiciones con valores idénticos se identifican y conservan. Se compara antes de redondear. El gráfico proyecta los dos primeros criterios y la hoja Frontera incluye los criterios activos y todas las posiciones. Con resultados parciales la frontera es provisional.

#### Recuperación de ensayos

Desde el formato 2 el progreso conserva también PIB real, remuneración efectiva anual, cuotas de jubilación y acumuladores de altas y pagos. Se cotejan cocientes fiscales, pensión sin ahorro extra, capital y pensión por generación, herencias, patrimonio final y valor de flujos agregado. Las comprobaciones internas no certifican el origen ni reconstruyen todas las decisiones del motor. El formato anterior de carreras se completa con los valores iniciales de la trayectoria constante. Para progresos 4.2.25 a 4.2.31 se ofrece rescatar los ejes y recalcular con los supuestos actuales. El descuento generacional se inicia en cero cuando no existía. No se modifica la biblioteca de escenarios.

#### Ensayos desde 4.2.29

1. **Devolución.** Para prima C y renta anual x, el coste es el factor vitalicio por x más el valor esperado descontado de la fracción garantizada de max(0, C − x·t) al fallecer en t. Es convexo y lineal a tramos. Se evalúan extremos y quiebros C/t, se busca la mayor renta compatible y se exige residuo inferior a medio céntimo. Una garantía inviable deja la renta sin dato. Se muestra el déficit mínimo para ese capital y el porcentaje máximo compatible.
2. **Cuenta.** Con reserva final cero, la reserva por euro mensual es (1 + reserva siguiente) dividida por el factor mensual. La retirada automática divide el capital por la reserva inicial. Una pérdida total durante el plazo impide garantizar una retirada positiva. Se distinguen mes de agotamiento, importe faltante y mensualidades impagadas por al menos medio céntimo.
3. **Trayectorias.** Se multiplica cada factor anual elegido por exp(σZ − σ²/2), con Z normal estándar independiente entre años, común por año natural y simulación entre carreras. La semilla fija el generador y el objetivo se fija antes de sortear. Los percentiles usan el rango superior entero de p·N. Se condiciona a sobrevivir hasta la edad elegida inclusive, sin recalcular la vitalicia. No se estiman probabilidades de mercado. El Excel conserva el último resultado completo con sus parámetros.
4. **Generaciones.** Progreso 3 conserva bases de altas, saldos de cierre y flujos netos por nacimiento y año para comprobar importes y descuentos. La vista separa población, aportaciones, prestaciones y patrimonio. Solo se reutilizan resultados del mismo formato, método, escenario y límites. Las incoherencias se aíslan por configuración. El JSON de progreso admite hasta 128 MiB.
5. **Frontera por periodo.** Se aplican límites opcionales antes de evaluar dominancia. Se usan medias anuales simples para pensión y cobertura, mínimo para pensión mínima, máximos para deuda y carga, sumas para cuotas y prestaciones y cierre para fondos. Tras un exceso de deuda real frente a A se distingue el primer retorno del que dura hasta el final del intervalo. Sin exceso no se asigna fecha. El orden elige ejes sin ponderar. Se guardan criterios y posición.
6. **Informe.** La ficha usa la posición elegida o D en su defecto. Compara con el control A del ensayo, diferencia el año consultado del cierre e identifica las generaciones con diferencias extremas observables. Incluye los parámetros simulados. La copia de texto, HTML, impresión y hoja Informe proceden de las mismas filas.

#### Ensayos desde 4.2.30

1. **Capital inicial.** Cada alternativa asigna C entre prima y cuenta. En capital dividido son C·f y C − C·f. Las retiradas programadas se evalúan sobre C completo en una modalidad independiente. La tabla de asignación identifica la base incluso si la devolución solicitada es inviable.
2. **Riesgo.** Si la meta mensual es positiva, la cuenta debe aportar max(0, meta − renta externa). La renta externa se supone constante y se introduce a mano. Con meta cero se toma la retirada de la carrera o, si es cero, la capacidad determinista. Sin objetivo positivo el porcentaje de impagos queda sin dato. Se informa de agotamiento anterior al mes 12·plazo, impago de al menos medio céntimo y pérdida neta si capital inicial − cobros − saldo ≥ 0,005 €. Las frecuencias se calculan sobre todas las trayectorias observadas hasta la edad elegida inclusive, condicionadas a sobrevivir. La capacidad base es una referencia determinista.
3. **Progreso.** El formato 4 añade jubilados por año y referencia de informe. Las carreras en formato 3 incluyen los controles visibles y el identificador calendario-lognormal-v1. El progreso de matriz los incluye si se marcan las carreras. Al recuperar se repite el sorteo solo a petición. Las preferencias de frontera incompatibles vuelven a los valores iniciales con aviso. El motor y el estado personal permanecen separados.
4. **Periodos.** La media ponderada es Σ(pensión anual media mensual × jubilados del año) / Σ(jubilados del año). Si falta exposición o el denominador es cero queda sin dato. El primer retorno exige un exceso previo de deuda frente a A en la ventana o su apertura. Se distinguen inicio de una racha de N años dentro del intervalo, retorno mantenido hasta el cierre elegido, retorno del intervalo sostenido hasta 2070 y primera recaída posterior. Los límites excluyen antes de evaluar dominancia. No se asignan pesos a los objetivos.
5. **Informe.** A identifica el control del ensayo. R identifica el reparto independiente cuando se ha calculado. El informe resta la referencia elegida de la posición consultada. El desvío acumulado suma las cuotas desviadas desde el primer año de transición hasta la consulta. Este importe bruto excluye el ahorro extra y es distinto del cambio de deuda. La frontera siempre usa A.
6. **Salidas.** Resumen, informe, tabla tabulada y HTML comparten las cifras de la consulta. El anexo de parámetros es opcional. Excel separa capitales, contratos, riesgo y trayectorias en el libro de carreras. El libro del ensayo incluye comparación, hipótesis legibles y supuestos técnicos.

#### Riesgo durante la jubilación desde 4.2.31

**Alcance.** Este ensayo individual no modifica las cuentas nacionales. La referencia retira una cantidad real fija durante el plazo y sigue invirtiendo el remanente. Se conservan por defecto el horizonte contractual, la supervivencia fija y los choques independientes. El JSON de carreras 4 y el progreso con carreras conservan los controles de riesgo-vital-v2. Al recuperar calendario-lognormal-v1 se completan los nuevos campos con los valores iniciales. Se recalculan los ejes de la 4.2.30 al cambiar la metodología.

**Necesidad y contrato.** Una meta positiva define la necesidad privada mensual T = max(0, meta − ingreso externo). Si la meta es cero se usa como referencia la retirada fija de la carrera o la capacidad de partida. En cada mes observado se mide max(0, T − cobro de la estrategia), durante el plazo o hasta el cierre elegido inclusive. La edad de jubilación identifica el primer año completo. La primera insuficiencia y el primer agotamiento se promedian entre quienes los experimentan. Las faltas inferiores a medio céntimo se ignoran. El descuento real de la brecha se aplica desde la jubilación por meses. Tras vencer el contrato no se exige otro pago contractual. La meta económica puede seguir vigente. No se cuenta una cuenta inicialmente vacía como agotada.

**Vida y fallecimiento.** Se condiciona a estar vivo al jubilarse. Se usa la supervivencia semestral de la carrera según año, edad y sexo, con la misma convención de la vitalicia individual. En edad fija se observa hasta el final. En ponderación, cada cierre semestral aporta masa S anterior menos S final, y el último saldo vivo aporta S final. En simulación conjunta, un uniforme común por trayectoria y separado del mercado determina el primer cierre con supervivencia inferior al sorteo. Se liquidan seis mensualidades antes de ese cierre. La supervivencia residual queda como saldo vivo, nunca como herencia. El legado distingue saldo al fallecer y pagos garantizados pendientes sin descuento. Se trunca la observación a la edad elegida, sin extrapolar fallecimientos posteriores.

**Estrategias.** Se compara una alternativa con la misma referencia fija, sin clasificación automática. La retirada automática se calcula al jubilarse con el capital observado y el calendario de partida. El porcentaje usa el saldo al inicio de cada año dividido en doce mensualidades. La adaptable limita esa propuesta respecto a la retirada anterior, comenzando con T, y aplica después suelo y techo. La reserva solo permite retirar el exceso disponible. No compensa pérdidas de mercado. La vitalicia pura y la garantizada usan los factores del módulo de contratos, expresados como ingreso mensual equivalente. La dividida combina la fracción vitalicia con rendimientos positivos del resto. Los rendimientos positivos se cobran al cierre del año y no compensan retroactivamente meses sin ingresos. Las comparaciones emparejadas utilizan cobros del titular y saldo al salir de la observación, sin sumar las garantías de beneficiarios al ingreso del titular.

**Mercado.** La trayectoria sin choques respeta las series manuales. En persistencia, Z inicial es normal estándar y Z siguiente = ρ Z anterior + √(1 − ρ²) ε, con innovaciones normales independientes. Se multiplica cada factor de partida por exp(σ Z − σ²/2). A ρ cero se conserva el sorteo independiente. Los rendimientos sucesivos pueden quedar correlacionados. En crisis se aplican factores adicionales (1 − caída)^(1/duración) y (1 + rebote)^(1/años de rebote) por año natural en la etapa elegida. No se impone recuperación ni se ajustan estos supuestos con datos históricos.

**Estadística y gráficos.** Se ejecutan de 100 a 10.000 trayectorias en un trabajador web cancelable. Se informa del número de casos, el cambio frente a la primera mitad de la muestra y el intervalo de Wilson al 95 % para eventos binarios simulados. No se aplica Wilson a masas actuariales ni escenarios deterministas. La comparación de semillas usa la ejecución completa anterior con las mismas carreras y controles salvo semilla. Los saldos P5 a P95 y los ingresos por edad se condicionan a supervivencia al cierre anual. Las tasas acumuladas de agotamiento usan el total inicial. Las tasas entre vivos usan los supervivientes de ese año. La hoja Trayectorias conserva el cálculo contractual fijo condicionado a vivir hasta el horizonte para facilitar comparaciones anteriores. Las demás hojas incluyen las dos estrategias y la mortalidad seleccionada. No se guardan las trayectorias individuales.

#### Generaciones y salarios desde 4.2.32

**Alcance.** Cálculo complementario bajo demanda. La opción de ejecución distribution recoge los flujos por nacimiento de los sistemas actuales. Las reglas nacionales, la biblioteca y la apertura de 2026 no dependen de la matriz. Se excluye la retrospectiva de 1985 por su apertura distinta. La selección de un guardado utiliza su configuración, sin planes de consola. La referencia y la alternativa se calculan independientemente. Igualar el tipo de ahorro adicional no garantiza igualdad de cotizaciones cuando las bases difieren.

**Fuentes.** El motor da importes por generación. Los 100 centiles de contribution-bases-v5 proporcionan recuentos y salarios de referencia, con el puente salarial de 2024 a 2026 y las actualizaciones de salary-bands. Los topes y el suelo se aplican antes de agrupar el exceso en deciles. La fracción del Régimen General determina el desvío nacional por tramos. La matriz no dispone de un fichero que vincule salarios, regímenes, sexo, edad e historias laborales. Los deciles son una aproximación experimental también al ordenar las demás cuotas. No se asigna un desvío adicional a otros regímenes. El salario y la base mostrados son valores representativos, no la masa salarial observada de cada generación.

**Hipótesis.** Cada generación se divide inicialmente en diez perfiles de igual peso. Se reparte la exposición de trabajadores según la actividad relativa, y los pensionistas equivalentes y la población de cierre por décimas. Los perfiles sin actividad observada desde 2027 aparecen sin tramo. Los intercambios de rango y los cambios de actividad afectan al reparto dentro de la cohorte, manteniendo sus totales. No predicen el efecto nacional de cambiar el empleo. El perfil conserva sus acumuladores al pasar a otro rango. La posición media redondea la media de rangos de años activos. El último salario condiciona los cortes monetarios. La composición de una columna puede cambiar cada año.

**Cuotas.** El fondo ordinario de una cohorte se reparte según el exceso elegible en el ensayo por tramos y por bases en los demás. El ahorro adicional se distribuye por bases de forma separada. El resto de cotización se asigna según la base ponderada de cada grupo menos el desvío ya atribuido, truncando pesos negativos y normalizando. Cada celda cumple cuotas = reparto corriente + créditos nocionales + desvío. Los créditos reconocen derechos del sistema público. La simulación se detiene si no hay exposición elegible para un desvío positivo.

**Prestaciones y stocks.** Las prestaciones heredadas se reparten por décimas. Las nuevas prestaciones públicas y nocionales se imputan con las cuotas acumuladas de sus respectivas vías. Las privadas ordinarias y adicionales se distribuyen según aportaciones acumuladas por vía. Las participaciones sin historial usan pesos iguales. Las altas y los derechos públicos utilizan una aproximación por cuotas. Se distribuye el stock ordinario y adicional y se aplica la proporción individual y colectiva de la cohorte. La parte adicional está incluida en el stock. El rendimiento nacional neto se imputa según saldo inicial más media aportación y la pérdida por reestructuración según apertura. El ajuste de cada perfil mide cambios de pesos, transferencias y otras diferencias de imputación. Su suma se contrasta con cero. No se identifica como rendimiento personal. No se reconstruyen comisiones brutas, fiscalidad, mínimos, máximos o rentabilidad contractual por persona.

**Lectura.** Los flujos netos son prestaciones recibidas menos cuotas y ahorro adicional. Incluyen pagos fuera del denominador de jubilados, que se excluyen de la pensión media. Las herencias y saldos se muestran aparte. El valor actual descuenta los flujos desde 2027 a 2026. La exposición cuenta años con desvío en el perfil y se pondera por población de cierre. Las diferencias usan alternativa menos referencia y la variación relativa divide por el valor absoluto de la referencia. Sin base válida se muestra un guion. Los importes de cierre no se suman entre años.

**Desigualdad y meta.** Mediana, percentiles, Gini y concentración superior se calculan sobre medias de perfiles ordenadas, ponderadas por pensionistas equivalentes o individuos al cierre. El porcentaje de medias nulas no identifica el número exacto de individuos sin capital. La brecha anual suma max(0, 12 × meta mensual × pensionistas equivalentes − prestaciones computables) antes de agrupar. Es un complemento hipotético sin financiación ni efecto presupuestario. No se atribuye deuda nacional a generaciones. La auditoría anual contrasta los importes con el motor, con tolerancia de 0,005 unidades o 10⁻¹⁰ del total para sumas grandes.

**Calendario individual.** Las estrategias de rendimientos permiten pago al cierre, doce mensualidades a partir del mes siguiente o caja para la meta desde el cierre. La caja no genera rentabilidad real. El remanente forma parte del saldo vivo o de la herencia. No se anticipan beneficios ni se eliminan déficits de meses anteriores.

#### Calibración y saldos por origen desde 4.2.33

En Sensibilidad → Experimentar con los tramos salariales → ¿A quién afecta la reforma?, el método EPA se propone en consultas nuevas. La reproducción 4.2.32 conserva las reglas precedentes, incluido su cálculo antiguo de jornada. Uniforme actualizado aplica las correcciones sin inclinar la distribución por edad. Los cinco índices propios solo se usan en modo personalizado.

**Datos y contraste.** El [INE, EPA 2025, distribución salarial por edad](https://www.ine.es/dyngs/Prensa/es/dsEPA2025.htm) da las medias mensuales brutas del empleo principal de asalariados. Para 16–24, 25–34, 35–44, 45–54 y 55 o más años, la serie de 2024 es 1.372,8 / 2.131,6 / 2.399,8 / 2.591,6 / 2.680,7 € con media 2.385,6 €. En 2025, 1.438,6 / 2.171 / 2.549,7 / 2.757,9 / 2.768,1 € con media 2.497,2 €. Se aplica el índice relativo de 2024 a la media nacional conocida de 2025 y se compara con cada media de edad de 2025. El error va de −1,63 % a +2,78 %. Es un contraste temporal condicionado a la media nacional. No prueba la matriz conjunta ni anticipa el crecimiento salarial.

**Reconstrucción.** Cada año se normaliza el perfil de 2025 por la composición de cotizantes equivalentes. Se ajustan los pesos de cien centiles por banda de edad mediante inclinación exponencial y compensación iterativa de los márgenes nacionales. La tabla PerfilEdad presenta los índices objetivo y obtenido (100 = media), sus diferencias en puntos y los pesos de los diez deciles nacionales antes de perturbaciones. Una meta incompatible puede dejar error. El cálculo falla si no recupera los márgenes nacionales. Los índices relativos de asalariados sirven de aproximación para el conjunto modelado, sin separar autónomos ni atribuirles bases observadas.

Dentro de cada edad se fracciona la masa ordenada en diez partes iguales. Así D3 de la matriz representa el tercer decil local y puede tener salarios distintos entre generaciones. Los cortes en euros permiten comparar niveles absolutos. Ni los deciles del país ni los locales son historiales observados. El ajuste opera sobre salarios representativos y mantiene las cuotas agregadas del motor. El desvío de cada nacimiento sigue normalizado al importe nacional que recibió esa cohorte, incluso cuando hay pocos perfiles elegibles.

**Jornada.** Para salario s, fracción h, tope T y suelo U se usa la base min(sh,T) por centil. El exceso sobre el suelo fijo es max(0,min(sh,T)−U). En modo proporcional se sustituye U por hU. La opción de jornada completa calcula el exceso original y pondera su exposición por h. Estas operaciones preceden a la agrupación.

**Historia previa y movilidad.** Se suman bases representativas entre los 22 años y la menor de dos edades, 65 y la edad en 2026. Se emplea la estructura real de apertura del cálculo distributivo (2027) como aproximación constante, con las lagunas y jornadas elegidas. Sin historia se usan décimas. Los pesos distribuyen los derechos heredados, sus pagos y la parte correspondiente de las altas, separada del nuevo reparto y del nocional. No hay expedientes legales ni topes históricos reconstruidos año por año.

La movilidad estadística alterna parejas de rangos vecinos por edad. Sortea intercambios, interrupciones de duración fija y jornadas parciales con semilla común por generación, edad y perfil. Las tasas son hipótesis, con una trayectoria por origen. Se conserva la identidad y se redistribuye la actividad del nacimiento. Si todos dejan de trabajar simultáneamente se pide revisar la hipótesis. No hay validación longitudinal con la MCVL.

**Capital.** Para la vía ordinaria y la adicional se guarda el saldo de cierre de cada origen. Antes de asignar las salidas se pondera por apertura × (1 + r − pérdida relativa) + aportación × (1 + r/2), con mínimo cero. r es el rendimiento neto nacional sobre apertura más media aportación. Se prorratean los saldos de cierre de la cohorte, separando reserva colectiva e individual de cada vía. Los ajustes por redistribución, pagos y exposición no son una rentabilidad personal. El método por aportaciones acumuladas permanece disponible.

**Sensibilidad.** Cuatro combinaciones deterministas de desviación salarial real (±0,5 puntos) y rentabilidad real base (±1 punto), limitadas al intervalo del −2 % al 4 % y del −5 % al 8 % respectivamente. Se vuelve a ejecutar cada sistema con la misma semilla. Se informa de las tasas efectivas, pensión, suficiencia de los tres primeros deciles de origen con empleo en la ventana, fondo y deuda. Este ensayo factorial local no estima probabilidades ni índices globales de Sobol. La consulta JSON 2 conserva las hipótesis y Excel incorpora el contraste, la composición anual y el ensayo si se solicitó.

#### Seguimiento por origen desde 4.2.34

En Sensibilidad → Experimentar con los tramos salariales → Generaciones y salarios, «Carreras 4.2.34» activa la nueva imputación. «Referencia anterior» conserva los pesos de 4.2.33. La apertura de JSON 1 (4.2.32) y 2 (4.2.33) desactiva el seguimiento. El JSON 3 contiene las hipótesis y recuentos externos para recalcular, sin escribir en la biblioteca.

**Unidad y ventana.** Cada origen representa una décima del nacimiento. Las edades de primer empleo posible, primera base positiva y último empleo posible son inclusivas y se aplican al origen elegido en cada generación. No cambian la edad de jubilación del motor. El seguimiento comienza en la edad de entrada y llega al cierre disponible. Empleo cuenta años con jornada positiva dentro de esa ventana, jornada equivalente suma fracciones y densidad divide años con base positiva entre años de ventana. Una base reconstruida es un indicador de exposición y no acredita años legales. Una laguna es un año de ventana sin base. El desvío solo se mide desde 2027. Los jubilados y trabajadores pueden coexistir en una cohorte.

**Jornada.** Si h es la fracción de actividad y E la exposición equivalente asignada, el peso estimado de personas es E/h para h positivo. Con salario y base ya reducidos por jornada se ponderan ambos por personas. Se evita multiplicar dos veces por h. El salario medio excluye las bases autónomas sin salario conocido. La normalización de exposición mantiene las cifras de empleo nacionales. Si una cohorte con empleo o cuotas carece de exposición se detiene el cálculo con nacimiento y edad, sin fabricar aportaciones. La ausencia histórica puede dejar años sin base. Cuando no hay ningún peso para derechos previos pagados se exige revisar el supuesto.

**Historia previa y perfiles.** [INE, Encuesta Anual de Estructura Salarial, operación 140, tabla 28201, Sexo y edad](https://www.ine.es/jaxiT3/Tabla.htm?t=28201). Total nacional, ambos sexos, mujeres y hombres, total de edades y cinco bandas, salario medio bruto anual en euros de 2008 a 2024. Se divide la media de edad por la nacional del mismo año. El cociente se aplica al nivel de apertura del modelo conservando los rangos internos de edad. No se suman euros nominales de diferentes años. Fuera de la serie se mantiene la curva de apertura. El perfil opcional por sexo usa la razón respecto a ambos sexos de la misma edad, con el extremo temporal más cercano fuera de cobertura. Es una sensibilidad salarial, sin separar causas como jornada u ocupación. No hay series anuales completas de topes, tipos, lagunas reconocidas ni expedientes individuales. El agregado de derechos previos sigue fijado por el motor. El modo autónomo usa una base anual hipotética por jornada, limitada por el tope de referencia. No estima ingresos del negocio ni aplica al autónomo el desvío por umbral del Régimen General.

**Contraste.** [INE, Flujos de la Población Activa, operación 205, tabla 66257](https://www.ine.es/jaxiT3/Tabla.htm?t=66257). España, 16 años o más, ambos sexos, hombres y mujeres, ocupados el trimestre anterior, total y ocupados el actual, miles de personas del 4T 2025 al 3T 2026. La continuidad se calcula respecto a los ocupados previos. Los filtros y datos de ambas tablas quedan congelados en data/labour-ine-434.js. El seguimiento oficial trimestral se presenta separado de las transiciones anuales. No se eleva una tasa trimestral a la cuarta potencia para inferir permanencia de personas concretas.

Para el contraste anual se admiten recuentos agregados con fuente y periodo, sin identificadores. «sigue» condiciona al empleo previo, «retorna» a la ausencia previa de empleo, «quintil» a tener empleo en ambos años. Se comparan pares consecutivos dentro de la ventana con el mismo origen, sin mezclar réplicas en los límites. El error en puntos es simulado menos externo. Solo deben usarse muestras comparables por edad, fecha, definición y colectivo reservadas para validación. Si faltan recuentos o denominador, no hay error calculable. No se han integrado microdatos longitudinales de la ECV ni de la MCVL.

**Réplicas.** Cada réplica simula diez perfiles que intercambian posiciones. Se sigue el origen solicitado para una generación. Semilla inicial más 104729 por réplica sucesiva, idéntica en ambas alternativas. La matriz y el contraste macro conservan la primera réplica. La tabla de estabilidad usa percentiles empíricos de las primeras 1, 5, 20 o 100 realizaciones, con el número de resultados disponibles. La réplica elegida muestra la carrera anual. El salario y la base son representativos, el fondo y los movimientos son millones de euros del grupo y la pensión se divide entre pensionistas equivalentes y doce. Una celda vacía antes de 2027 indica falta de contabilidad histórica. Ajustes reúne la diferencia de conciliación después de ingresos, pagos, rendimiento, pérdida y herencias. No permite identificar por sí sola el importe de solidaridad. No se suman réplicas a los totales nacionales.

#### Consulta, jubilación e ingreso disponible desde 4.2.35

**Separación de controles.** Antes de calcular, «Solo consultar» conserva la actividad de referencia, sin modificar un origen por edad, sexo o régimen. Admite carrera estable y movilidad estadística. «Modificar un origen» aplica los cambios al origen afectado de cada generación. «Aplicar a todos» extiende las condiciones laborales a los diez orígenes, salvo intercambios deterministas que necesitan dos posiciones distintas. Si la intervención elimina toda la base necesaria para distribuir cuotas se señala la incompatibilidad, sin crear empleos. Los recuentos externos siempre corresponden al origen indicado en el formulario de cálculo.

Una vez calculado el nacimiento se mantienen las diez trayectorias por réplica. «Decil consultado» y «Réplica consultada» solo vuelven a presentar resultados. La matriz nacional por grupos sigue usando la primera realización. La tabla de réplicas muestra el nacimiento elegido con número de pensiones disponibles, media, mediana, P10 y P90. No hay percentiles extremos con un único dato. Convergencia compara las primeras 1, 5, 20 y 100 realizaciones según disponibilidad. Informa de los cambios en media y P10 y de la desviación típica muestral. No predice probabilidades ni demuestra validación longitudinal externa.

**Ingresos sin determinar.** La referencia autónoma usa su base como indicador de cotización. Carece de salario observado. Los cortes monetarios separan el ingreso desconocido del cero y de la ausencia de tramo. Sin último salario no se calcula la sustitución salarial. Los coeficientes por sexo son descriptivos y pueden contener diferencias de jornada. Aplicar además una reducción de jornada es un ensayo adicional.

**Filtro público.** La opción inicial mantiene las prestaciones de la cohorte. Se puede retrasar la parte pública hasta una edad mínima elegida o aplicar el filtro ordinario experimental desde 2027, basado en el [artículo 205 de la Ley General de la Seguridad Social](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#a205). Considera años completos anteriores al inicio, con base positiva, dentro de la ventana laboral. Exige 15 años y 2 entre los últimos 15 al acceder, con 67 años o 65 con 39 años completos como aproximación conservadora a 38 años y 6 meses. Busca el primer año compatible sin exigir de nuevo la carencia cada año. Los años posteriores al último trabajo cuentan como espera antes del inicio. La falta de cobertura impide afirmar un derecho. No resuelve meses, regímenes especiales, periodos asimilados, anticipación ni bonificaciones por demora. Un año positivo podría ser parcial. Es una sensibilidad sobre el pago público imputado, no una liquidación individual de base reguladora. No anticipa ni inventa prestaciones y conserva los pagos privados. El posible complemento a la meta queda sin financiar.

**Renta disponible.** Todo se muestra en doce mensualidades de euros de 2026. El último salario es el del último ejercicio previo al cierre con empleo dentro de la ventana. Se descuenta una cuota personal explícita, impuesto y ahorro adicional mensual. Se excluye la aportación empresarial. El ingreso de jubilación suma pública tras filtro y privada. El hogar añade otros ingresos netos y, en modalidades de dos perceptores, el segundo ingreso neto. Margen = ingreso del hogar menos gastos esenciales. Las tasas de sustitución dividen importes comparables entre salarios positivos. El hogar se evalúa en jubilación, no hay declaración conjunta. El ajuste no alimenta la recaudación, el gasto ni la deuda.

Fiscalidad desactivada deja netos sin estimar. Tipos efectivos aplica porcentajes separados sobre salario, pensión pública y fracción sujeta de la prestación privada. La fracción es una hipótesis del instrumento y no una identificación de principal exento. Véase [AEAT, prestaciones de previsión social](https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025/c03-rendimientos-trabajo/concepto/rendimientos-trabajo-expresa-disposicion-legal/a-prestaciones-derivadas-sistemas-prevision-social.html). El ejemplo progresivo aplica dos veces la escala estatal del [artículo 63](https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764#a63), restando el gravamen del mínimo por edad del [artículo 57](https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764#a57), con suelo cero. La segunda escala es hipotética. Usa salario menos cuota personal o la suma de pensiones sujetas, por separado, distribuyendo el impuesto de pensiones proporcionalmente. Sin reglas territoriales, otras reducciones, deducciones ni proyección de reformas fiscales.

**Patrimonio.** La hoja anual muestra apertura, aportaciones, rendimiento, pérdidas, pagos, herencias, ajuste, individual y reserva común en M€ del grupo. El flujo nacional mutualizado por fallecimiento antes de jubilarse se incluye separadamente como memorando sin sumarse. No se conoce su reparto neto por perfil. El residuo tras el ajuste es aritmético y no valida la atribución económica del ajuste. El JSON 4 recupera formatos 1–3 con intervención sobre el origen anterior. Los ingresos desconocidos se presentan corregidos también al recuperar consultas antiguas.

#### Generaciones y salarios en 4.2.60

**Dos trayectorias.** El selector del resumen de economía doméstica y de la matriz permite mostrar la regla elegida, la financiada o ambas. En las consultas anteriores se proponen ambas para hacer visible la diferencia sin alterar la regla de aportación. En financiación programada se repite la vida del hogar limitando la aportación al excedente y la liquidez disponibles. Si ya se limitaba el ahorro se conserva esa limitación. El saldo inicial se supone financiado. Las cuentas excluidas siguen fuera del patrimonio. Los dos recorridos comparten el perfil laboral, las pensiones y los impuestos aplicables. No se promedian entre sí.

ResumenTrayectorias presenta la pensión pública y privada bruta, la pensión neta aislada y la renta del hogar al cierre. Las retiradas, el gasto esencial pendiente y la necesidad total pendiente se acumulan desde el primer año seguido. Los años iniciales cubiertos terminan antes de la primera carencia confirmada. Si la cobertura impide confirmar el inicio, se dejan sin cifra. El capital al salir es la apertura del ejercicio posterior a la última edad laboral configurada cuando se observa esa fila. DetalleTrayectorias conserva el movimiento anual. Los cuadros originales de autonomía y de crisis mantienen la financiación elegida para permitir contrastar la consulta anterior.

**Continuidad.** Desde la primera observación a partir de 2027 hasta el cierre, una fila ausente se identifica como desconocida. La liquidez queda indeterminada hasta una reapertura explícita y los acumulados que requieran el año ausente permanecen incompletos. El saldo de la cuenta puede seguir generando rendimientos si sus movimientos son independientes del dato ausente. Por ejemplo, sin nuevas aportaciones ni retiradas, 1.000 € al 10 % alcanzan 1.331 € en tres años. Una interrupción conocida con empleo cero sí admite calcular ingresos y gastos.

**Episodio.** Cuando existen rendimientos del episodio, se aplica a cada trayectoria el mismo calendario y la exposición elegida. Cada una calcula sus propios rendimientos y limita las retiradas a su saldo. Se muestran las pérdidas en los años del episodio también en la central para poder contrastarlas. Una retirada transfiere dinero al hogar y no es una pérdida de mercado.

**Comparación.** Las edades de primera carencia observada, primera confirmada y agotamiento se resumen por la mediana. En el resto se usa la media. En los indicadores emparejados de agotamiento, cada historial se recorta al menor de los dos cierres antes de decidir el estado. Se distinguen adelanto en cada sentido, mismo ejercicio, ambas con saldo, falta de capital y seguimiento insuficiente. La diferencia de edades exige dos agotamientos observados. El denominador de las frecuencias excluye los dos últimos estados sin comparación. Las diferencias de pensión neta se separan por signo fuera de la tolerancia en euros. Las medianas de cada sentido conservan el signo. Una muestra de 1 a 9 pares se señala por magnitud. Son frecuencias sintéticas sin ponderar.

#### Generaciones y salarios en 4.2.59

**Comparabilidad temporal.** Para el gasto esencial conocido, cada caso conserva la suma de sus años observados. La diferencia se calcula dentro de cada pareja (nacimiento, decil de origen y réplica) como la suma de A menos R solo en los años naturales con gasto pendiente conocido en ambos casos. Se muestra el número de esos años sobre el intervalo entre el primer inicio y el último corte. Los años excluidos quedan en ParesHogares. Sin solapamiento, la diferencia queda vacía. La cobertura completa abarca todo el intervalo. Una comparación parcial puede incluir años no consecutivos. Los totales completos requieren las mismas fechas y todos sus datos. Los saldos y rentas puntuales mantienen el corte de cada perfil.

**Patrimonio.** La cuenta teórica respeta el modo elegido. Para calcular la financiada, si hay aportación programada, se repite la trayectoria admitiendo como máximo el menor entre la solicitud y el excedente más la liquidez utilizable, con suelo cero. Se aplican de nuevo los rendimientos, las pérdidas, los límites de retirada y las aperturas declaradas. El saldo inicial se considera financiado. Con las modalidades ya limitadas se conserva la trayectoria original. El ahorro excluido sigue fuera de la cuenta. Ambas lecturas suman su liquidez y su propia cuenta personal. No se añaden los fondos colectivos ni se presume financiación externa.

**Flujos y fechas.** La necesidad anual es la parte negativa del margen después del ahorro, en valor absoluto. La liquidez utilizada cubre hasta esa necesidad. El resto se reparte entre gasto esencial pendiente y ahorro sin financiar, priorizando el gasto esencial y con tolerancia de medio céntimo. FinanciacionHogar exige datos completos para cada acumulado. Puente conserva la suma de necesidades conocidas antes de usar reservas. HitosHogar distingue último empleo confirmado, primera pública, primera privada, primera pensión sin empleo, agotamiento, consumo de liquidez y carencia. Una pensión nula descarta el hito de pensión sin empleo aunque se ignore el empleo. Si hay trabajo confirmado tampoco se cumple ese hito. Una fecha identificada sigue siendo válida aunque falte el patrimonio.

**Frecuencias.** ImpactoHogares usa el denominador de cada magnitud. La pensión neta se clasifica con la tolerancia monetaria elegida. El patrimonio financiado muestra la mediana de las diferencias. Las tasas de carencia comparan periodos completos iguales. Para determinar qué cuenta se agota antes se exige capital y estado conocidos. Con cierres distintos se admite el par si el primer agotamiento ocurre a más tardar en el cierre común. Los empates incluyen dos cuentas que conservan saldo al mismo cierre. Son frecuencias de réplicas sintéticas sin ponderar. No son probabilidades poblacionales ni un veredicto sobre los sistemas.

#### Generaciones y salarios en 4.2.58

La matriz aplica la ventana laboral de cada decil de origen. Cuando solo cambia D3, los demás mantienen su propia edad de entrada. Una celda incluye los perfiles con dato para esa magnitud y el número total ensayado. Los años extremos de corte corresponden a los valores incluidos. Las causas de exclusión cuentan una vez por perfil o pareja.

**Necesidades del hogar.** Cada ejercicio aplica primero la liquidez inicial (o la apertura declarada). La falta total es el máximo entre cero y el opuesto del margen anual tras el ahorro menos esa liquidez. Se ignoran residuos inferiores a medio céntimo. Hasta el importe aportado se atribuye al ahorro sin financiación y el resto al gasto esencial. Una solicitud que no se aporta se registra aparte. El modo programado mantiene la aportación simulada, sin inventar un préstamo. Por ello conviene leer el saldo junto al ahorro sin financiar. El agotamiento de la cuenta sigue considerando su historia completa.

La primera carencia observada solo se confirma como primera del periodo si se conocen todos los años hasta ella. Reabrir la liquidez permite observar de nuevo sin rellenar el pasado. Una suma parcial se acompaña de cobertura. El total y el número de ejercicios con carencia requieren el periodo completo. El periodo elegido incluye los dos extremos, desde el seguimiento, desde 2027 o desde el hito. Solo afecta a flujos acumulados y carencias. Los saldos conservan la historia previa.

**Fechas.** Se puede fijar año, edad o años transcurridos desde un hito de cada caso. El primer cobro positivo puede ser privado. El público exige la parte pública positiva tras el filtro. El primer cobro sin empleo exige pensión positiva y ausencia de actividad ese año, sin garantizar que sea definitiva. La fecha queda indeterminada si ya se cumple en la primera fila o hay lagunas relevantes antes de identificarla. El fin laboral es el ejercicio posterior al último empleo observado, una vez cerrada la ventana laboral y conocidos los años intermedios. El episodio usa el calendario original del ensayo.

**Comparación.** En cada generación, decil de origen y réplica se resta la referencia a la alternativa. Los hitos pueden dar años naturales distintos. Solo entran parejas con ambos valores. El resultado central es la mediana para las dos edades de carencia y la media para las demás variables. Los cambios porcentuales se expresan en puntos. P10 y P90 interpolan entre posiciones ordenadas con al menos diez observaciones. El margen monetario solo clasifica diferencias, sin modificar los importes. La pensión neta aislada y la renta del hogar aplican sus respectivos supuestos fiscales. Son perfiles sintéticos, sin equivalencia con frecuencias poblacionales ni con derechos reconocidos.

#### Generaciones y salarios en 4.2.57

**Cobertura salarial.** Si falta la información de empleo dentro de la carrera, el salario y la cuota quedan sin determinar. Un año de inactividad conocida sí cuenta como cero. Hogar separa los subtotales con dato del total completo. La cobertura divide los ejercicios con salario conocido, incluidos los ceros comprobados, entre los ejercicios seguidos. El empleo hipotético se identifica en VidaHogar y no completa por sí solo las bases contributivas ausentes.

**Calendario y reapertura.** Se muestran los ejercicios entre la apertura explícita de la cuenta y la primera fila del hogar. En ese tramo se calcula solo la cuenta, sin imputar gastos, sueldos ni liquidez. CrisisPersonal incorpora los rendimientos de esos años. CosteCrisis presenta la liquidez previa, el ajuste declarado menos el saldo previo y el cierre menos dicho ajuste, tanto en el central como en el episodio. Este último cálculo es aritmético. No identifica el ajuste como ingreso ni simula qué habría ocurrido con otras decisiones de ahorro. Los movimientos posteriores a la fecha declarada se siguen calculando desde el nuevo saldo.

**Autonomía.** Se distinguen el primer agotamiento de la cuenta, el primer cierre por debajo de medio céntimo tras consumir liquidez y la primera necesidad sin financiar observada. Un saldo inicial nulo no es un agotamiento. El importe y la duración acumulados exigen información completa hasta el cierre. Una laguna impide acreditar que todos los gastos se cubrieron. El déficit también puede proceder de aportaciones programadas sin financiación. Los gráficos anuales comparan el saldo de cuenta más liquidez y los ingresos del hogar después de impuestos y ahorro, incluidas las retiradas personales, frente al gasto esencial. Las series se interrumpen en los años desconocidos.

**Matriz de hogares.** Es un cálculo opcional en segundo plano. Reutiliza las hipótesis, los dos sistemas, el calendario común del episodio y la semilla. Cada caso se simula una vez y la distribución se reconstruye para los nacimientos 1965, 1975, 1985, 1995, 2005, 2010 y el seleccionado, sin duplicados. Solo se calculan las trayectorias de la generación consultada en cada paso. No se modifican los totales nacionales.

Cada celda agrupa dos deciles de origen contiguos. Cada trayectoria válida pesa lo mismo. Se muestran el número con dato y el total, sin inferir probabilidades poblacionales. La tabla de detalle informa de los años de corte. El corte puede ser un año natural, el nacimiento más una edad o el primer cobro positivo del perfil más un intervalo. Ese cobro puede ser privado y coincidir con empleo. Si ya hay cobro al entrar no se conoce su inicio. Un corte anterior al seguimiento o posterior al cierre no se extrapola.

Los acumulados abarcan desde el comienzo del seguimiento hasta el corte. La edad mediana requiere haber observado el primer déficit y el porcentaje de agotamiento requiere haber tenido capital. El patrimonio al primer cobro utiliza el saldo al cierre de ese ejercicio. Los cambios por episodio son importes expuestos menos centrales en cada trayectoria válida. La comparación a una misma edad no iguala la longitud de los historiales. La matriz se recalcula a petición y se incluye en Excel mientras la vista siga vigente. No se guarda dentro del escenario ni de sus copias.

#### Generaciones y salarios en 4.2.56

**Conciliación.** El cierre reconstruido suma liquidez inicial, ajuste neto de reapertura, capital personal inicial, rendimiento previo y posterior al comienzo del seguimiento, depósitos y excedente retenido. Se restan las retiradas de cuenta y el consumo de liquidez. Las retiradas ya entran en el margen del hogar. El residuo es el saldo final de cuenta más liquidez menos el cierre reconstruido. Si falta un movimiento necesario queda sin calcular. Un residuo cero no demuestra que las aportaciones estuvieran financiadas. Ese diagnóstico sigue en Hogar.

La reapertura sustituye el efectivo disponible al principio del año indicado. Si precede al primer ejercicio seguido, se conserva la cifra declarada sin inventar gastos ni rentabilidad de la liquidez en el intervalo. El ajuste es el importe declarado menos la liquidez previa. Si esta era desconocida, se puede seguir desde la nueva apertura pero no conciliar el periodo completo. Una cuenta de 1.000 € abierta en 2027 al 10 % con seguimiento desde 2028 muestra por separado 100 € previos y 110 € posteriores. El saldo de 1.210 € solo incorpora cada rendimiento una vez.

**Salarios.** Antes de 2027 se resta exclusivamente el ahorro histórico mensual indicado para los años trabajados. Es una hipótesis sobre el salario disponible. No crea depósitos ni incrementa el saldo inicial. Desde 2027 se descuenta lo realmente aportado o excluido del perímetro y se respeta la apertura de la cuenta.

**Crisis.** El rendimiento se aplica antes de ingresar las aportaciones de fin de año. Una rentabilidad neta ausente no impide conservar un saldo inicial cero ni abrir la cuenta más adelante. Si falta el rendimiento con capital invertido, la cuenta expuesta queda indeterminada. Se comparan episodio y central con empleo y pensiones constantes. Los resultados incluyen retiradas de todo el seguimiento y su equivalencia en meses de gastos esenciales, indeterminada si el gasto es cero. El primer agotamiento es el primer cierre por debajo de medio céntimo después de tener capital, también por retirada voluntaria. No significa insolvencia del hogar. Se separan las réplicas sin capital de las que tienen datos insuficientes.

#### Generaciones y salarios en 4.2.55

**Capacidad de ahorro.** Cada año seguido se calcula el margen antes de la aportación voluntaria. Se incluyen salario tras cuota, prestaciones efectivas, ayudas y otros ingresos del hogar, retiradas de la cuenta y, cuando proceda, la renta de la pareja. Se restan impuestos y gastos esenciales. Las retiradas empiezan tras la última edad laboral configurada. El destino externo excluye los depósitos del patrimonio estudiado.

Sea D la aportación solicitada anual, M el margen anual antes de aportarla y L la liquidez al abrir el ejercicio, incluida una reapertura declarada. La aportación programada es D. Con solo excedente es min(D, max(0, M)). Con liquidez es min(D, max(0, M + L)). Si faltan recursos identificables se deja el resultado indeterminado salvo que el excedente conocido baste. El ahorro efectivo se resta una vez. Del excedente restante se guarda el porcentaje elegido. Una falta de recursos consume como máximo la liquidez disponible. La parte de la aportación sin financiación identificada está incluida en el déficit sin cubrir. No se suma de nuevo ni se imputa un préstamo. El saldo inicial de cuenta y la liquidez son independientes.

**Apertura y lagunas.** Cero conserva el inicio en el primer ejercicio seguido desde 2027. Una fecha anterior al seguimiento capitaliza el saldo inicial sin inventar gastos, salarios o depósitos en años ausentes. Una fecha posterior empieza la cuenta ese año. El supuesto opcional de cobro cero solo se aplica a las filas hipotéticas sin colectivo y deja intactas las bases desconocidas. Puente reinicia el margen acumulado tras una laguna o reapertura. Intervalos añade la cuenta a los extremos de liquidez cuando ambos importes son conocidos. Las hipótesis de renta total ya son posteriores al ahorro. No se utilizan para reconstruir depósitos ausentes.

**Cuenta del hogar.** Hogar agrega los ejercicios seguidos de la réplica elegida. Separa las prestaciones brutas, la cuota del trabajador y los impuestos conjuntos. Los ingresos externos excluyen las retiradas. El excedente no retenido queda fuera del saldo. Un importe desconocido impide totalizar esa partida. Los saldos de cierre no se suman a los flujos. No se atribuyen derechos públicos ni reservas colectivas al patrimonio disponible.

**Comparación por parejas.** ParesPerfil usa el mismo índice de réplica en la generación y decil consultados. Calcula alternativa menos referencia y separa los casos sin par válido. Las frecuencias se dividen por los pares válidos. La tolerancia se expresa en euros de cada indicador y en años se exige igualdad. Mayor déficit o edad significa una cifra más alta. La recuperación exige que ambos la alcancen de forma sostenida. Los años por debajo de gastos se cuentan antes de consumir liquidez. Convergencia sigue también las magnitudes personales.

**Episodio.** CrisisPersonal mantiene el empleo y las prestaciones centrales. Solo varía el rendimiento de apertura en los años aplicados. La exposición histórica usa (1 − peso) × tipo personal + peso × retorno histórico real antes de comisiones. La opción de cartera utiliza el resultado neto sobre exposición del sistema de ese caso. Si falta una de esas observaciones, no se estima el saldo expuesto. El efecto se informa aparte del saldo central. La aplicación no asigna probabilidades ni elige una cartera ganadora.

#### Generaciones y salarios en 4.2.54

**Cobertura.** En «Solo perfiles», desde 2027, si falta el colectivo en un año de empleo previsto se identifica el salario hipotético por edad. Si falta la referencia para calcular las cuotas, estas quedan sin dato. No se crean personas ni recaudación en el agregado nacional. En el control D8 de 2010 con entrada y primera cuota a los 16 se conservan los 45 ejercicios de 2026 a 2070. Los cinco de 2027 a 2031 sin bases conocidas impiden calcular la densidad completa y asegurar el retorno.

**Calendario.** Se usa una fecha común para los dos casos, tomada de la referencia, el decil de intervención y la primera réplica. El primer año del episodio es el ancla más el desplazamiento. Los demás mantienen su separación original. El empleo individual respeta la ventana del perfil. El colectivo puede seguir trabajando después. El hito público usa su propia edad mínima, inicialmente 67, y el de exposición exige al menos un 50 % de jubilados entre jubilados y trabajadores equivalentes. Son criterios para fechar el episodio, independientes del filtro de acceso del ensayo.

**Ahorro.** Desde el primer ejercicio seguido a partir de 2027, el rendimiento real se calcula sobre el saldo de apertura, inicialmente al 0 %. Al final del año se ingresan doce aportaciones mensuales si hay empleo dentro de la carrera. Desde el año siguiente a la salida se retira como máximo el disponible. El cierre es la apertura más el rendimiento firmado y los depósitos, menos las retiradas. La retirada entra una vez en la caja del hogar y queda fuera de pensión, impuesto y recuperación de cuotas. El patrimonio mostrado suma liquidez y cuenta voluntaria. No incorpora reservas colectivas. Se suponen los depósitos programados y se mantiene visible cualquier déficit de caja sin financiación. Al recuperar consultas anteriores al formato 23 se mantiene el ahorro fuera del patrimonio salvo elección expresa.

**Lectura de las réplicas.** La pensión bruta del ensayo suma la pública tras el filtro y la privada. La neta aislada descuenta los impuestos estimados de ambas. La renta personal incorpora también el trabajo y la ayuda aplicables. Una prestación colectiva fija puede coexistir con salarios finales y tasas de sustitución variables. RiesgoPerfil indica cuántas réplicas tienen dato sobre el total y calcula media, mediana y percentiles 10 y 90 sobre las válidas. Con una sola observación se omiten los percentiles extremos. Las edades de recuperación se refieren a quienes alcanzan recuperación sostenida. Estos resultados describen los ensayos elegidos y no asignan probabilidades a la población.

#### Generaciones y salarios en 4.2.53

**Carrera previa y TIR.** El nacimiento consultado selecciona el seguimiento. En «Modificar un origen», la primera cuota configurada afecta al decil intervenido en todos los nacimientos. Para la generación completa sigue rigiendo el mínimo prudente de 16 años salvo intervención sobre todos los orígenes. «Solo perfiles» mantiene ese criterio para los agregados. Se conservan los requisitos de cobertura y de signos de los flujos. El formato 22 distingue este método del 21, que se valida según su regla de origen antes de recalcular.

**Denominadores salariales.** El numerador bruto es la suma mensual al cierre de pensión pública tras filtro y privada. Se divide por el salario anterior al primer cobro de cualquier pensión, el último empleo observado, la media de hasta cinco últimos ejercicios trabajados, el último salario previo al primer cobro público y la media de la carrera seguida hasta el cierre. Cada ejercicio trabajado pesa una vez, con su jornada y en euros de 2026. Se incluyen años reconstruidos y se identifican en Relevo. Se calcula también el cociente entre pensión neta aislada y salario tras cuota, impuesto y ahorro voluntario. Faltan tasas si el denominador no es positivo, falta el salario o se requiere una estimación fiscal desactivada. No se elige una tasa ganadora.

**Solo perfiles.** Se mantiene la asignación colectiva estable por decil, incluidos sus pagos, reservas y derechos previos. Para el nacimiento seguido se superpone la ventana de empleo y primera cuota, con jornada, interrupciones, régimen, sexo o movilidad estadística. Cada cuota y ahorro adicional del perfil se estiman multiplicando el importe de referencia por trabajador por la razón entre la base hipotética y la de referencia. Con base hipotética cero se imputa cero. Con base hipotética positiva sin base comparable se deja sin estimar y se suspende la recuperación que necesite ese importe. Es una sensibilidad de renta y aportaciones con prestaciones del grupo constantes. No recalcula derechos individuales ni altera la financiación colectiva. Los intercambios deterministas de rango requieren un origen concreto.

**Intervención colectiva.** Con el seguimiento activo se comprueban las generaciones con empleo nacional fuera del intervalo o durante una interrupción común, y las cuotas sin base antes de la primera cotización. El diagnóstico acumula cuotas y ahorro afectados por año y nacimiento en euros reales, sin descontar. Se mantiene la comprobación durante el reparto para situaciones adicionales como interrupciones aleatorias simultáneas. Ninguna cuota se asigna a una persona inactiva para forzar el cierre.

**Cronología.** Se registra el primer año observado con al menos cada umbral de jubilación equivalente sobre empleo y jubilación equivalentes. Puede haber varios hitos en un mismo ejercicio, retrocesos posteriores o hitos sin observar. La exposición no representa personas distintas. La pensión mensual por integrante es el pago anual total de pensiones del decil dividido por doce y por la población al cierre de ese ejercicio. La media por jubilado usa años equivalentes de jubilación. Ambas preceden al filtro personal. Los hitos no activan pagos. Las exposiciones pequeñas conservan cifras adicionales.

**Buscador y conservación.** Una frontera separa niveles con y sin indicador comparable. Un cruce pendiente requiere valores comparables consecutivos de signo opuesto y fuera de tolerancia. Se informa también de filtros, sondeos y presupuesto. El resumen de copias se basa en los guardados confirmados y recuperaciones de la sesión. Separa consulta, progreso en archivo y copia local, identificando otras vistas o planes. El recuento pendiente de exportar compara evaluaciones del mismo plan. Solo una copia del plan y vista actuales con todas las evaluaciones permite afirmar que están guardados juntos. No se comprueba la existencia posterior del fichero en disco.

#### Generaciones y salarios en 4.2.52

**Ventana laboral.** Desde la edad de entrada hasta el último año laboral inclusive. Consultar sin intervenir usa 22–65. Fuera de la ventana se excluyen del perfil salario, aportaciones y ahorro ligado al empleo. Las columnas colectivas en M€ mantienen los flujos reales del ensayo. Los años con base se cuentan hasta el ejercicio anterior al cierre. Los cobros se siguen desde 2027.

**Acceso y sustitución.** Se conserva la fecha de compatibilidad pública. La privada sigue su propio calendario. La primera suma positiva de ambas tras aplicar el filtro público fija el año de referencia salarial. Se comparan uno, hasta cinco o todos los empleos previos. Sin cobro se puede informar de un salario previo al acceso o al cierre, sin estimar sustitución inicial. El solapamiento exige empleo y percepción positiva en el mismo ejercicio. Las medias condicionales por trabajador y pensionista pueden proceder de personas distintas. La exposición a jubilación es 100 × años equivalentes de jubilación / (años equivalentes de jubilación + empleo equivalente). Sin denominador queda vacía. No estima el porcentaje de individuos que cobran ni demuestra compatibilidad legal.

**Carrera previa.** Años posibles = máximo entre cero y 2027 menos nacimiento menos edad de primera cuota. Se aplica la edad configurada solo a los orígenes intervenidos del nacimiento elegido. Para la generación completa se requiere intervención sobre todos. En los demás casos se conserva el mínimo prudente de 16. Para la TIR estricta siguen vigentes el límite del 1 % de población restante, la presencia de jubilación y las condiciones de los flujos.

**Capital.** El patrimonio agregado es la suma del saldo individual agregado y la reserva común. Solo el primero se divide por la población del decil al cierre. La reserva común no se trata como dinero disponible ni se añade de nuevo a las prestaciones. La prestación privada incluye pagos mutualizados. La atribución agregada no permite inferir un importe rescatable o heredable por persona.

**VAN.** El formato 21 conserva también por separado las sumas positiva y negativa de otros cobros privados. Para descuento d en tanto por uno, los extremos m y M son el menor y mayor de los factores (1+d) elevados a −1 y a 2026 menos el año final. Cada valor descontado con suma positiva P y negativa N debe quedar entre mP + MN y MP + mN, con tolerancia numérica relativa. Con descuento cero debe coincidir con P + N. Estos límites detectan importes imposibles sin reconstruir el calendario exacto. Se mantienen los controles del neto y de los diez deciles.

**Guardado.** Guardar una consulta conserva parámetros y vista. Solo el progreso incluye las evaluaciones. El navegador debe confirmar el cierre del fichero para reconocer una copia externa. El guardado local sigue su propio recuento y la copia manual se protege frente a sucesivas actualizaciones automáticas. Los archivos anteriores sirven para recalcular tras confirmación.

#### Generaciones y salarios en 4.2.51

**Valor actual neto.** El buscador guarda por grupo tres sumas descontadas en millones de euros de 2026. Para cada ejercicio t se divide el flujo entre (1 + descuento/100) elevado a (t − 2026). El VAN debe coincidir con las pensiones más los demás cobros privados menos las cuotas y el ahorro adicional, todos descontados. Con diez deciles disponibles se comprueban también sus sumas frente al total de la generación, sin sumar medias ni máximos de años diferentes. Se admite un residuo relativo de 10⁻⁹ con escala mínima de 1 M€ y se conservan los VAN negativos. El control verifica las identidades de la simulación. No acredita que las carreras simuladas se hayan observado en la población real.

**Recuperación.** En el decil se registra por separado el primer ejercicio con jubilados, con pensión positiva y con otros cobros privados. La recuperación sigue teniendo en cuenta todos los cobros del grupo. El tiempo desde la primera pensión positiva vale cero si se recupera en el mismo ejercicio. Queda vacío si falta alguna fecha o si se recupera antes por otros cobros. El patrimonio común permanece separado.

**Carreras.** La ficha compara el decil de origen con la generación completa y presenta aparte un perfil simulado. Los años con base son ejercicios completos anteriores al cierre. El año de acceso pertenece al tramo posterior y depende del filtro elegido. Los empleos del perfil y los años de solapamiento con pensión positiva del motor incluyen el cierre. Los salarios anterior al primer cobro y último hasta el cierre pueden ser diferentes. El colectivo puede tener empleo y jubilación simultáneos de personas distintas. Los años hasta 2026 se reconstruyen y los posteriores se simulan.

**Precisión.** Un grupo secundario comparte los niveles evaluados. Los cambios de signo entre observaciones consecutivas comparables cuyos extremos quedan fuera de tolerancia siguen pendientes. Se informa del menor intervalo con cruce y de la distancia absoluta mínima al objetivo. Ninguna de las dos cantidades demuestra igualdad en el interior. «Refinar también» añade un grupo disponible a los que guían las dos rondas siguientes. Todos comparten presupuesto. La ficha impresa resume los grupos activos y los que aún tienen cruces. La tabla completa se conserva en pantalla y en el libro.

**Progreso.** El formato 20 añade los tres componentes descontados. Los archivos anteriores sirven para recalcular parámetros con confirmación. La selección adicional se guarda al ejecutar el refinamiento. El plan, las evaluaciones nuevas, la vista y las ediciones pendientes se vigilan por separado. La procedencia identifica la última recuperación local, la copia anterior o la importación desde archivo. Las preferencias de impresión siguen siendo de sesión.

#### Generaciones y salarios en 4.2.50

**Cuotas y tolerancias.** Entre 2027 y el cierre elegido se suman las cuotas ordinarias nacionales de cada caso (totalContributions, con MEI). Ese total ya incluye las cuotas destinadas al fondo. El ahorro adicional se contrasta aparte. En 4.2.49 la suma de las diferencias pública sin MEI y desviada podía excluir una igualdad por un residuo de 0,00233 € en 2070. La hoja Margenes indica la unidad y el exceso de la alternativa frente a la referencia o al límite. Para la pensión mínima el exceso mide el déficit. Se admite un error numérico de 8 × Number.EPSILON × máx(1, |A|, |B|) en cada unidad. La tolerancia elegida para buscar coincidencias permanece independiente. Un importe ausente impide verificar su filtro.

**Reproducción.** Una consulta inicial registra malla, profundidad, sondeo y presupuesto. Refinar guarda en refineBase todos los niveles del paso anterior y ejecuta hasta dos rondas sobre ellos con el presupuesto ampliado. Abrir la consulta recalcula ese plan. El progreso reutiliza evaluaciones compatibles y reconstruye las pendientes, incluso si solo llegó a guardarse un miembro de una pareja. Malla cuenta niveles del plan y Ejecución cuenta simulaciones. Calcular de nuevo empieza desde la cuadrícula indicada. Una coincidencia entre puntos sigue sin estar demostrada.

**Diagnóstico.** Se conserva la distancia al objetivo aunque un filtro falle. Si la cobertura exigida es insuficiente y falta el denominador del coste, el nivel queda excluido y se explican ambas causas. Los recuentos pueden solaparse. Una cobertura parcial por sí sola solo excluye cuando se exige una trayectoria casi completa.

**Grupos.** El formato 19 añade años-persona de jubilación y trabajo, población máxima y final, pagos públicos, privados y aportaciones. Los importes se expresan en M€. La media por 12 y por años-persona jubilados reproduce lo pagado en euros. Sin exposición se deja la media vacía. Con exposición y pagos nulos se admite cero. Se contrasta la supervivencia con la población final sobre la máxima y se suman magnitudes aditivas cuando están los diez deciles. Los máximos de años distintos no se suman. El VAN observado puede ser negativo. Estas identidades comprueban coherencia interna y dejan abierta la validación longitudinal con datos observados.

**Lectura del veredicto.** «No aguanta» identifica el primer incumplimiento según los umbrales y supuestos elegidos. La explicación distingue tensión fiscal sostenida de insuficiencia de la pensión. El cálculo sigue después de ese año. Se conserva la clave interna breaks y las reglas de rescate, quita e impago.

#### Generaciones y salarios en 4.2.49

**Refinamiento.** La malla de partida es la unión de los niveles iniciales y los niveles del mismo ensayo disponibles en el progreso válido. Se normalizan los niveles en porcentaje a 14 cifras significativas para evitar duplicados al convertir desde tanto por uno. Se reutilizan resultados por clave completa. Una pareja incompleta se completa calculando el caso que falta. Si la unión supera el presupuesto se avisa sin descartar niveles en silencio. Refinar puede unir puntos en una zona o separar una zona al descubrir un incumplimiento. Cada afirmación se limita a valores observados. Una consulta JSON sencilla solo conserva parámetros. Para continuar desde las evaluaciones se usa el progreso de formato 18. Las versiones anteriores recuperan parámetros y recalculan.

**Cobertura.** Con el sondeo activo, si solo un extremo tiene una diferencia generacional calculable, se propone el centro para ese grupo. La valoración requiere una simulación. El límite de profundidad y el presupuesto siguen vigentes. Dos extremos sin información no permiten descartar una región comparable interior. La cobertura de una trayectoria y la cobertura del intervalo de búsqueda son medidas distintas.

**Contabilidad desde 2027.** Las prestaciones públicas suman jubilación pública y otras prestaciones públicas. Las totales incorporan además la prestación privada. Las cuotas ordinarias suman cuotas públicas y desvío al fondo, con el ahorro adicional separado. Las cuotas públicas incluyen el MEI. La brecha de pensiones más cuotas públicas afectas, transferencia fiscal y transferencia de mutuas debe igualar las prestaciones públicas. La brecha estructural se obtiene restando el desvío ordinario a la brecha de pensiones. Se admite un error máximo de 0,05 € o una milmillonésima del mayor importe absoluto de la identidad si es superior. No se corrigen saldos para forzar su cumplimiento.

**Cohortes.** La media mensual y las prestaciones acumuladas durante la percepción deben estar disponibles juntas y ser no negativas. La población final respecto al máximo observado se expresa entre 0 y 100 o queda sin dato si falta denominador. Se comprueba si el año de nacimiento más 16 es anterior a 2027. El VAN observado puede ser negativo aun cuando no haya cobros.

**Impresión.** El intervalo solo filtra las tablas anuales de composición, brechas y gasto por origen. Las cifras de cierre y los acumulados de la consulta conservan su horizonte. La estimación mide las tablas en el ancho imprimible, reserva espacio para encabezados y cuenta los anexos por separado. El diálogo de impresión determina la paginación definitiva.

#### Generaciones y salarios en 4.2.48

**Enlace anual.** Desde 2027 se contrasta cada apertura con el cierre del ejercicio inmediatamente anterior. El motor expone la apertura de la subcuenta adicional, que recibe el saldo previo por construcción. El ordinario se deriva restando el adicional al total. El enlace verifica que se transporta correctamente el saldo, sin validar de forma independiente la atribución original. CajaOrigen conserva los movimientos en millones de euros reales y añade el cierre previo en M€, el salto en euros, el salto relativo al cierre previo en porcentaje (vacío si era cero) y la tolerancia en euros. Esta es el mayor de 0,05 € y una milmillonésima del mayor saldo absoluto comparado. Las quitas y pérdidas deben figurar como movimientos del año. Si el salto supera la tolerancia se detiene el cálculo sin ajustar la pensión ni crear una partida compensatoria.

**Resolución del buscador.** Al activar el sondeo se consideran puntos medios de intervalos con variación en los márgenes o en la distancia a la igualdad, incluida una segunda subdivisión en ambos extremos. Se buscan cambios de tendencia en las dos direcciones. En cada pasada se reserva hasta la cuarta parte de las plazas restantes, redondeada hacia abajo, para sondeos adicionales. Los cruces y las fronteras se reparten el resto, reutilizando niveles entre grupos. Una región estrecha puede quedar oculta, especialmente si las muestras son iguales o se agota el presupuesto. Los pasos de Malla miden separación entre puntos y no constituyen una cota del error económico.

**Lectura por grupo.** La cobertura insuficiente incluye datos ausentes, percepción no comparable y trayectorias parciales. Se cuenta aunque la diferencia supere la tolerancia. Una trayectoria parcial con indicador comparable solo queda excluida por parcialidad si se exige cobertura casi completa. Los límites nacionales son comunes. Los refinamientos por cruce y cobertura se atribuyen al grupo que los solicita. La lista global figura en Malla. Los motivos pueden coincidir.

**Recuperación.** El formato 17 añade aperturas, saldos y movimientos para comprobar las tres cajas antes de reutilizar evaluaciones. Los rendimientos y saldos presupuestarios pueden ser negativos. Se comprueban signos de cuotas, pagos y pérdidas según su convención. El recálculo de una importación conserva temporalmente la consulta anterior y los resultados recibidos hasta poder sustituirlos. Durante esta comprobación se necesita memoria para ambas consultas. El progreso anterior se recalcula con los parámetros compatibles.

#### Generaciones y salarios en 4.2.47

**Búsqueda.** Se guarda la distancia de cada condición a su límite en sus propias unidades. Una distancia positiva indica incumplimiento. Deuda e intereses restan el límite al valor observado, la condición de pensión resta la alternativa a la referencia y el esfuerzo mide el exceso sobre la referencia por separado para cuotas y ahorro adicional. Si falta un dato la distancia permanece desconocida. Además de refinar cambios de cumplimiento, «Explorar extremos locales» examina los flancos de mínimos de incumplimiento, incluidas mesetas con un vecino más alto. Se propone el punto medio y se evalúa en el motor. Se conserva el presupuesto compartido y la prioridad de cruces. No se presupone que una curva sea continua ni se certifica ausencia de soluciones en intervalos no muestreados.

**Diagnóstico.** Se separan tolerancia del indicador, verificación de filtros económicos y cobertura generacional. Una coincidencia con un incumplimiento conocido se excluye. Si falta verificar algún límite y no hay incumplimiento económico conocido, queda sin verificar. La cobertura puede impedir el equilibrio aun cuando se conozca el VAN observado. Diagnostico cuenta niveles por grupo. Un nivel puede fallar varios filtros y tener a la vez un dato ausente. Los motivos no son sumables. Zonas muestra puntos consecutivos de la muestra admisible y Malla registra los candidatos pendientes.

**CajaOrigen.** Cada año se muestran flujos en M€ reales para el total, el ahorro adicional y el ordinario derivado por diferencia, antes de redondear. La cuota total del fondo incluye el desvío ordinario y la aportación adicional una sola vez. Se comprueba que apertura + cuotas + rendimientos − pagos − herencias − pérdidas = cierre. Los rendimientos pueden ser negativos. Se rechazan importes ausentes o no finitos y signos incompatibles, con tolerancia numérica de máx(0,05 €, 10⁻⁹ × mayor saldo absoluto de apertura o cierre). El desglose ordinario depende de las otras dos series. No aporta evidencia independiente de la atribución original.

**Consultas.** El formato 16 conserva el formulario y distingue campos numéricos vacíos de ceros explícitos. Los cortes de salario solo intervienen en tramos monetarios. En ese caso se exigen entre uno y doce cortes positivos crecientes. La recuperación contrasta los campos y las relaciones entre límites, año de apertura, fiscalidad y réplicas antes de sustituir la vista. Una consulta central sin evaluaciones adicionales se identifica como guardada. El formato 15 recupera parámetros y recalcula sus series. El almacenamiento de escenarios personales permanece intacto.

**Salida.** La copia para Excel mantiene una tabla rectangular sin filas de avisos. Si hay cambios pendientes se pide confirmación. La copia documentada incluye avisos, supuestos y diferencias. Los anexos anuales muestran una estimación orientativa de páginas a partir del número de filas y de una densidad supuesta de 12 a 22 filas por página, dependiente del navegador y del papel.

#### Generaciones y salarios en 4.2.46

**Fronteras y coincidencias.** Cada par de niveles adyacentes se compara por restricción. Si cambia el cumplimiento o la disponibilidad de datos de una sola condición se propone el punto medio, incluso cuando los extremos incumplen por motivos distintos. Se mantienen los límites de profundidad y presupuesto y la prioridad de los cruces. Zonas agrupa los niveles consecutivos evaluados con diferencia dentro de tolerancia y filtros satisfechos. Los vecinos acotan la exploración, sin certificar continuidad, fronteras exactas ni ausencia de otras zonas. Un cambio interior que no deje rastro en las muestras puede pasar inadvertido.

**VAN observado.** Al buscar el VAN se presentan en VanObservado las entradas menos cuotas y ahorro adicional, descontadas desde 2026 para los flujos desde 2027. Se incluyen los otros pagos privados del grupo y se excluyen patrimonio y derechos futuros. La tabla muestra ambas cifras y su diferencia aunque aún no haya percepción. El equilibrio requiere percepción en ambos casos. El filtro opcional de cobertura exige además una trayectoria casi completa. Las diferencias de VAN previas al cobro no se califican como equilibrios.

**OrigenFondo y CajaExtra.** En cada año, el adicional individual activo se suma desde las cohortes. El adicional colectivo activo es el adicional activo menos el individual. La reserva de jubilados usa su propio saldo adicional. El ordinario de cada fila es su total menos el adicional. El extra está contenido en cada reserva y se contrasta con las sumas por cohorte y fase. Su cierre es apertura más cuotas y rentabilidad, menos pagos, herencias y pérdidas de reestructuración. La redistribución y la conversión internas no generan ingresos. Se muestra el residuo en M€ y se comprueba antes de redondear. Una incoherencia interrumpe el informe sin rectificar los importes.

**Presupuesto global.** Además del original se comparan tres ensayos por generación y ejercicio. A prestación fija cambia el gasto al cambiar la composición. A presupuesto por componente se mantiene el gasto anual de cada una de las cinco fuentes. A presupuesto global, cada pago a prestación fija se multiplica por el gasto original anual de la generación dividido por el gasto anual a prestación fija. Si ambos son cero se usa factor uno. Así se mantiene el total y puede cambiar la composición. GastoOrigen muestra por partida la diferencia respecto al original. Una diferencia positiva exigiría financiación y una negativa liberaría recursos. Son necesidades hipotéticas sin transferencias efectivas entre cuentas públicas y privadas. El supuesto no modifica deuda, derechos, reservas ni búsqueda de equilibrios.

**Vista y salidas.** El formato 15 distingue evaluaciones pendientes, parámetros sin aplicar y cambios del formulario de consulta respecto a la vista guardada. Guardar progreso actualiza la vista sin repetir el cálculo. La restauración del formato 14 conserva parámetros y recalcula las series. Los avisos de vigencia acompañan las exportaciones. En la tabla para Excel se añade una fila de aviso solo si procede. La impresión permite seleccionar por separado ficha, reservas, recuperación, composición, evolución, origen del gasto, equilibrios y supuestos. Solo se ofrecen las secciones disponibles.

#### Generaciones y salarios en 4.2.45

**Reservas y altas.** Se exige que el patrimonio, las reservas individuales y colectivas y el capital convertido sean finitos y no negativos, con tolerancia de redondeo de máx(0,05 €, 10⁻⁹ × patrimonio nacional). Se comprueba que el ahorro adicional incluido no supere el total. Cuando hay recuento de altas se contrasta la suma de capital convertido por cohorte con altas × capital medio por alta. Es una comprobación cruzada de los mismos movimientos. Una discrepancia detiene el informe e identifica el sistema, el año y la partida. No se corrigen saldos por truncamiento. Los pagos, pérdidas y herencias siguen conciliándose en FondoComun.

**¿Cuándo recupero lo aportado?** CompararRetorno separa por sistema el decil de origen (primera réplica, importes por población máxima observada) y el perfil seleccionado (cuotas y ahorro por trabajador, prestación anualizada por perceptor). La recuperación del grupo se calcula sobre flujos colectivos. Los otros pagos privados del grupo se identifican aparte y no se atribuyen al perfil. Se muestran las fechas de recuperación simple y descontada y su mantenimiento hasta el horizonte. No se combinan ambas escalas. El acceso público respeta el filtro elegido. Sin jubilados se anotan pagos nulos. Una prestación necesaria sin identificar deja el retorno del perfil sin calcular. Un año con cotización y cobro puede reflejar personas distintas. No se imputan derechos anteriores a 2027, fracciones de año desconocidas ni rentas futuras.

**Supervivencia.** Cuando se activa el ensayo, Composicion reúne el periodo y ComposicionAnual permite leer cada ejercicio, incluido el año de cierre. GastoOrigen separa prestaciones anteriores, reparto, nocionales, privada ordinaria y adicional. Con prestación fija se mantiene la media por decil y año. El cambio de gasto queda sin financiar en esta sensibilidad. Con presupuesto fijo se conserva cada una de las cinco partidas anuales por separado. BrechaDeciles muestra el número de deciles con percepción, D10 menos D1 tanto en media mensual como en pagos totales, cuotas de aportaciones ordinarias y ahorro extra de D1–2 y D9–10 y cambio del Gini frente al original del mismo periodo. El Gini pondera medias por años-persona jubilados y requiere diez deciles con exposición. El calendario de supervivencia es hipotético y no altera los pagos del motor.

**Progresos.** El formato 14 reconstruye los pasos de sensibilidad acumulados en ambos sentidos y la pendiente europea con el mismo generador que el cálculo. Se revisan los flujos anuales necesarios y los saldos. Para umbrales y episodios la coincidencia exacta con las claves solicitadas durante la ejecución determina la reutilización efectiva. Se cuentan claves anteriores distintas, sin repetir aciertos de caché, y las disponibles sin usar. Las consultas y progresos del formato 13 conservan los parámetros y recalculan sus series. Los escenarios personales usan su almacenamiento habitual.

**Continuidad y salida.** Si cambia el escenario general durante un ensayo, con evaluaciones pendientes o parámetros modificados, se conserva la consulta anterior y se avisa. Al eliminar la copia correspondiente dejan de contarse sus evaluaciones como guardadas. Se solicita aviso al cerrar con cambios pendientes, sujeto al navegador. El botón de Excel distingue la tabla de la comparación antes de copiar. Si hay selector, se solicita destino antes de construir el libro y se comprueba la vigencia del cálculo. La ficha con anexos usa A4 horizontal, encabezado con método, generación, decil y cierre, y paginación cuando el navegador la admite.

#### Generaciones y salarios en 4.2.44

**Equilibrios.** La búsqueda mantiene dos listas en cada ronda. Evalúa cruces y mínimos compartidos y, con el presupuesto restante de esa ronda, examina fronteras donde cambia el cumplimiento conjunto. Una misma coordenada se evalúa una vez. Malla distingue los candidatos pendientes de ambos tipos. Con presupuesto escaso siguen teniendo prioridad los cruces. Ni la malla ni su refinamiento garantizan localizar todos los puntos factibles.

**Reservas.** Los saldos de cierre se separan en individual activo, colectivo activo y jubilados. El motor mutualiza la renta de jubilación. Por ello, colectivo activo = activo total − individual. Se verifica la suma de las tres partes frente al patrimonio total y se coteja la suma de ambas reservas con el colectivo de cohortes. La columna de ahorro extra ya forma parte de esos saldos. El capital de nuevas altas se suma desde las cohortes y representa conversión interna, sin entrada adicional al fondo. La auditoría agregada mantiene los movimientos externos. No se reparten por residuo rendimientos, herencias ni pagos entre subcuentas. Se omite la media por perceptor si el número no está identificado. La reserva de jubilados dividida entre pagos privados anuales mide años equivalentes estáticos, sin pronóstico de solvencia.

**Recuperación.** El primer cierre no negativo con actividad incluye cobros previos. Recuperar requiere primero un saldo negativo inferior a −0,005 € y después un cierre igual o superior a −0,005 €. La misma prueba se aplica por separado a los importes descontados. Se señalan cobros anteriores a la primera cuota y ejercicios con ambos movimientos. La ficha de grupo mantiene todos los flujos observados. RetornoPerfil es una ilustración de la réplica elegida desde 2027, con cuotas ordinarias y ahorro extra por trabajador imputado y doce mensualidades de pensión media por perceptor. Se aplica el filtro de acceso público y se omiten casos con información insuficiente. No prorratea años parciales, no reconstruye historiales individuales ni incluye derechos futuros. Las TIR vacías muestran el motivo o el límite del procedimiento convencional.

**Composición.** Al activar la sensibilidad se calculan a la vez el original, la prestación anual fija por decil y el presupuesto fijo. Efecto composición = gasto a prestación fija − original. Ajuste = gasto a presupuesto fijo − gasto a prestación fija. Las dos diferencias se añaden al original para conciliar el gasto final. Se muestran D10/D1 de las medias, cuotas de pagos de D1–2 y D9–10 y Gini de las diez medias ponderado por años-persona jubilados. Se requieren diez grupos con exposición. Es una redistribución anual hipotética, no una curva longitudinal de mortalidad ni un índice empírico nacional. Las cuentas centrales permanecen intactas.

**Progresos e informes.** El formato 13 distingue umbrales, sensibilidad y episodios en la clave. Tras comprobar la integridad del archivo se revisan sistema y configuración, horizonte, factor, intervalo, grupos solicitados y saldos. Se ofrece conservar las evaluaciones compatibles y recalcular las necesarias. La reutilización exige coincidencia de la clave completa. El formato 12 conserva sus parámetros y recalcula sus series. Al sustituir una consulta con cambios o trabajo pendiente se advierte al usuario. Los anexos de impresión incluyen las reservas al cierre, el perfil, las dos sensibilidades y los candidatos de la malla cuando estén disponibles. El libro declara el estilo Normal para lectores externos.


#### Generaciones y salarios en 4.2.43

**Sensibilidad.** Se mantiene el contraste de composición desactivado con cero. Al activarlo se puede mantener el presupuesto anual (modo anterior) o la prestación por pensionista de cada decil y año. En el segundo caso el pago se multiplica por los años-persona de jubilación del ensayo divididos por los originales. Sin perceptores se conserva el importe original. Se muestran el cambio de gasto en M€ y la modalidad. Aunque no cambie la prestación anual de un perfil, la media de varios años puede variar al cambiar los pesos. No se recalculan deuda, supervivencia individual, herencias ni saldos. No se presupone cómo se financiaría la diferencia.

Ejemplo sintético con 100 perceptores por decil, edad 90, mensualidades de 1.000 a 10.000 € y contraste +20 %. El presupuesto constante mantiene 66 M€ y la mensualidad de D1 pasa a 937,50 €. Mantener cada mensualidad conserva los 1.000 € de D1 y eleva el gasto a 70,4 M€. El contraste no es una estimación de mortalidad española.

**Malla.** En búsqueda conjunta los deciles del nacimiento comparten los niveles. Las rondas se hacen por intervalos, con prioridad para cambios de signo y, al activar la exploración, mínimos del valor absoluto incluidos empates contiguos. Cuando no quedan estos candidatos se exploran cambios de admisibilidad. Si no alcanza el presupuesto se muestrean intervalos distribuidos por la lista. Malla muestra los siguientes puntos pendientes. Una malla finita puede omitir soluciones.

**Ficha.** La fase distingue acumulación, recuperación en curso, recaída y recuperación mantenida. Se compara cada cierre anual desde 2027, tras observar alguna aportación y algún cobro, con tolerancia de medio céntimo sobre el grupo. El saldo acumulado y el descontado se calculan por separado. La primera recuperación puede preceder a una recaída. La mantenida solo llega hasta el cierre observado. No se reconstruye el coste histórico de los derechos previos. La ficha separa aportaciones y cobros descontados del capital individual residual y advierte de los derechos públicos pendientes sin valorar.

**FondoComun.** Apertura + cuotas desviadas + ahorro extra + rendimiento − pagos − herencias efectivas − pérdidas = cierre individual + colectivo. Los dos últimos saldos se suman directamente por cohortes. La reserva colectiva incluye las rentas mutualizadas de jubilación. fundedPooledBalances es la redistribución anual de capital por fallecimiento en activo. fundedMortalityCredits recoge créditos de mortalidad en jubilación. Son movimientos internos. No se añaden a la caja ni se consideran saldo. Se excluyen las herencias hipotéticas de la modalidad de conservación de capital. El desglose disponible no acredita quién financia a cada decil, ni separa todos los flujos propios de la reserva. No se imputan transferencias netas por diferencia.

**Edición y recuperación.** El resultado sigue asociado a los parámetros calculados. Editar permite guardar el anterior, volver a sus parámetros o recalcular. Los progresos muestran versión, fecha, escenarios, número de evaluaciones y disponibilidad de copia. Los anteriores se recalculan. Si falla la validación se puede intentar revisar solo los parámetros de un archivo de confianza. La ficha imprimible permite añadir sensibilidad y equilibrios cuando existan.
#### Generaciones y salarios en 4.2.42

**Umbrales.** La diferencia bruta y la tolerancia se calculan antes de aplicar condiciones. CrucesVitales recalcula la cobertura de cada grupo y aplica los límites nacionales comunes en cada nivel. Conserva el mejor nivel sin restricciones y añade el mejor admisible, los puntos que satisfacen todas las condiciones y sus exclusiones. Una comparación parcial puede ser admisible si el usuario no exige cobertura estricta. El punto más próximo puede quedar lejos de la tolerancia. Las conclusiones se limitan a los puntos evaluados. Los intervalos entre extremos no garantizan igualdad ni cumplimiento continuo.

**Ficha.** En Generaciones y salarios elegir nacimiento y decil consultado. El decil del buscador es independiente. Se usa la primera réplica para la trayectoria agregada. Si hay seguimiento personal se añade el perfil disponible del año de cierre con la réplica elegida. El contexto nacional se presenta aparte, sin imputar deuda ni impuestos públicos al grupo. Las cantidades por persona se dividen por el máximo vivo observado en cada caso. Se indican los ejercicios con cuotas positivas y los años anteriores posibles desde los 16 años, o desde la primera cotización configurada para el perfil intervenido. La regla estricta original permanece conservadora.

**Recuperación.** Para el grupo, A = cuotas ordinarias incluido el desvío más ahorro adicional. C = prestaciones computadas más otros cobros privados. Se compara 100 × suma(C) / suma(A) y su equivalente descontando cada flujo a 2026. Sin aportación el cociente se deja vacío. La TIR observada usa C − A con percepción y aportaciones. La variante residual añade el saldo individual al último flujo una sola vez. Ambas requieren un cambio de signo convencional y raíz dentro del intervalo de cálculo. La TIR estricta conserva además el criterio de cobertura. Ninguna reconstruye los derechos anteriores a 2027, las pensiones futuras ni el valor de una garantía pública. La reserva colectiva no se atribuye como riqueza personal. Comparar TIR parciales entre sistemas con distintos derechos pendientes puede inducir a error.

**Supervivencia.** Experimento de composición, desactivado con 0. Para la edad e y el decil de origen d el peso es 1 + (contraste / 100) × limitar((e − 60) / 30, 0, 1) × (d − 5,5) / 4,5. El contraste admite ambos signos entre −50 y 50. Cada año se normaliza por separado la población, los años-persona jubilados y cada uno de los cinco componentes pagados para conservar su suma generacional. Se muestran acumulados y medias en una hoja separada. No estima tasas de mortalidad españolas, no simula fallecimientos individuales y no redistribuye herencias ni fondos. Los saldos, cuentas nacionales, ficha y malla siguen siendo los originales.

**Progresos.** Las consultas del formato 10 se recalculan con contraste 0. Antes de rotar el respaldo se comprueban integridad y estructura del progreso previo. Se conserva el control de revisión dentro de la transacción. Al terminar el primer guardado se comprueba si aparecieron nuevas evaluaciones y, con actualización activa, se programa su escritura. El aviso al abandonar depende del navegador. Solo se puede contar con estados confirmados.

#### Generaciones y salarios en 4.2.41

**Antes de la primera jubilación.** Las cuentas conservan los ceros. Para buscar equilibrios de media, pagos o VAN exigimos percepción en ambos casos. Una ausencia bilateral se identifica como «Sin jubilación observada». Si solo uno tiene pensionistas se indica «Inicio de percepción diferente». La caja y el VAN siguen disponibles desde 2027, incluso cuando aún solo hay aportaciones.

**Por persona.** Dividimos los flujos colectivos de cada grupo por su población máxima observada en esa simulación. Se muestra el denominador. Es una normalización del grupo abierto, no el historial de un afiliado. Los años-persona equivalentes son totales. El primer y último empleo y cobro se refieren a los años observados. Una carrera puede haber empezado antes de 2027 si se alcanzaron los 16 años antes de ese año. Se considera casi completa cuando no se da esa circunstancia, hay percepción y queda como máximo un 1 % del máximo vivo. El criterio es aproximado y puede dejar toda la comparación parcial.

Se muestran caja, caja más saldo individual y VAN más saldo individual descontado desde el último año observado. Las cuotas ya contienen el desvío. La reserva colectiva es informativa. Ni la reserva ni los derechos nocionales ni las herencias se suman al saldo individual. Los agregados por grupo y los saldos de cierre se conservan en Trayectoria.

**Transición.** Reglas muestra el modo de cada caso. El centro de Corte puede seguir la alternativa, la referencia o una edad manual. Sin corte aplicable se usa la manual. En Componentes, cada uno de los cinco pagos de cada caso se divide por sus propios meses-persona jubilados. La suma de las cinco diferencias se contrasta con la diferencia mensual total antes de redondear. No se añade de nuevo la mutualización incluida en los pagos privados. D0 reúne la generación. Los años de desvío cuentan ejercicios con flujo positivo del grupo. La comparación usa la primera réplica y no identifica por sí sola el efecto causal de la reforma.

**Malla.** El grupo elegido se refina primero. Opcionalmente se comparten puntos medios adicionales de D1 a D10 del mismo nacimiento, dentro del presupuesto común. Las ausencias interrumpen la detección de cruces. Coincidir en dos extremos no garantiza igualdad en su interior. En CrucesVitales se enumeran niveles próximos y cambios de signo. La columna de filtros de Umbrales corresponde al grupo elegido y no cambia la diferencia calculada. El filtro de esfuerzo exige por separado que las cuotas públicas más las desviadas y el ahorro extra nacionales acumulados no excedan los respectivos importes de referencia. Los límites de intereses y deuda siguen siendo opcionales.

**Progreso.** El primer guardado es manual. Con actualización activada se agrupan las escrituras pendientes cuando ya existe un estado más reciente. Una transacción de IndexedDB guarda la revisión previa y la nueva juntas. La revisión de origen se comprueba antes de sustituir o borrar. Ante conflicto, conservar el trabajo con otro nombre. Recuperar la copia anterior no sustituye el guardado vigente. Borrar elimina ambas revisiones. Solo se puede recuperar lo confirmado. El formato 10 recalcula parámetros del formato 9 sin mezclar evaluaciones de metodologías distintas.

#### Generaciones y salarios en 4.2.40

1. **Perímetro.** Para cada caso y año, el total nacional debe igualar la jubilación pública atribuida más otras prestaciones públicas sin repartir entre jubilados, más pagos privados ordinarios, adicionales y fuera de la media. Se comprueba antes de redondear. El acumulado suma flujos en millones de euros reales de 2026.
2. **Transición.** MapaVital compara alternativa menos referencia por nacimiento y decil de origen. Corte muestra ±5 generaciones alrededor de una edad en 2026 y el cambio en la diferencia al pasar al nacimiento siguiente. Cambiar la ventana conserva la política de cada caso. Un salto puede reflejar otros cambios entre generaciones.
3. **Horizonte.** El cierre inicial de esta consulta sigue en 2050. Puede elegirse un año hasta 2100 o calcularlo desde el nacimiento y la edad. Desde 2071 se mantienen las tasas de referencia de AR2024 de 2070 con población EUROPOP2025. Los resultados son proyecciones condicionadas. La serie ordinaria sigue hasta 2070.
4. **Trayectoria.** Desde 2027, primera réplica. Media mensual = suma de jubilación previa, reparto nuevo, nocional pagado, privada ordinaria y extra dividida entre 12 veces los años-persona jubilados. El saldo suma también otros pagos privados y resta cuotas y ahorro extra una vez. El desvío ya forma parte de las cuotas. Herencias, créditos y saldos finales individuales y comunes figuran aparte. El VAN descuenta ese flujo a 2026. La TIR exige entrada posible desde 2027 a los 16 años, percepción, como máximo un 1 % de población respecto al máximo observado y un único cambio de signo de negativo a positivo con raíz entre −90 y 1.000 %. Puede quedar vacía en todo el horizonte. No se imputan salarios previos ni se interpreta el agregado como rentabilidad personal.
5. **Equilibrio.** Elegir media, cobros o VAN y decil (0 para toda la generación). Cada nivel común alimenta las generaciones y el decil elegido. Solo el grupo elegido dirige el refinamiento. CrucesVitales separa proximidad, tolerancia y cambios de signo. Los filtros fiscales y de pensión nacional siguen siendo agregados.
6. **Progreso.** Usar un nombre y guardar manualmente en el navegador. La actualización por evaluación es opcional. Al recuperar se reconstruye la matriz central. Solo se reutilizan evaluaciones adicionales compatibles ya guardadas. Se puede descargar el progreso y borrar una entrada concreta. Las consultas anteriores se recalculan, incluido el progreso 4.2.39. El almacenamiento local queda separado del escenario y su biblioteca.

**Contraste reproducible.** DEFAULT_CONFIG en reparto frente a FLAGSHIP_PROGRESSIVE con rentabilidad real del 6,3125 %, calibración EPA, trayectoria estable, una réplica, semilla 433 y descuento del 2 %. Dos cortes de las mismas simulaciones hasta 2100. Medias mensuales en euros de 2026 desde 2027 hasta el año indicado.

| Nacimiento | Reparto 2070 | Progresivo 2070 | Reparto 2100 | Progresivo 2100 | Vivos en 2100 respecto al máximo |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1978 | 2319,50 | 2032,12 | 2320,55 | 2038,95 | 0,04 % |
| 1990 | 2509,27 | 2364,27 | 2519,55 | 2404,75 | 1,01 % |
| 2000 | 2736,94 | 2951,70 | 2805,74 | 3169,67 | 12,80 % |

El resultado cambia con la generación y el periodo observado. Las medias excluyen meses futuros y no equivalen a la pensión nacional del último ejercicio. En los 74 años de cada caso las otras prestaciones públicas suman 6.966.116,64 M€. El residuo acumulado absoluto es inferior a 0,03 € por caso.

#### Equilibrio, recuperación y progreso en 4.2.39

1. **Búsqueda.** De 5 a 17 niveles comunes entre los extremos elegidos. El sondeo opcional añade vecinos de extremos locales de la malla. Cada cambio estricto de signo con ambos extremos fuera de tolerancia admite hasta diez bisecciones. El presupuesto cuenta niveles distintos, con dos casos por nivel. La tabla distingue tolerancia alcanzada y cambio de signo sin igualdad verificada. Una malla discreta puede omitir cruces y tangencias. Refinar suma hasta dos pasos y diez puntos de presupuesto conservando la caché. Los valores se presentan con hasta diez decimales. No se presupone que una misma rentabilidad deje invariantes las cuentas de reparto.
2. **Lectura conjunta.** Cada evaluación devuelve alternativa, referencia y diferencia. Pensión media bruta en €/mes, deuda en porcentaje del PIB, intereses por 100 € de ingresos públicos y saldos reales del último año. Intereses, cuotas públicas, desvíos, extra, brecha estructural y prestaciones son flujos sumados desde 2027, sin descuento, en M€ de 2026. La transición no se suma de nuevo a las aportaciones desviadas. Los filtros de pensión frente a la referencia, deuda e intereses se aplican conjuntamente a los niveles probados. Son optativos y no cambian la política ni ordenan los sistemas. La igualdad de pensión media no implica igualdad de ingresos netos por perfil.
3. **Recuperación.** Primera recuperación y última recuperación sin recaída hasta el horizonte, última recaída, número de recaídas, años bajo referencia, racha máxima y diferencia final. La referencia puede ser el saldo previo, la trayectoria central, su fondo por trabajador equivalente o un índice que parte de 100. Este último encadena uno más el rendimiento neto de inversión dividido por el fondo inicial más la mitad de las aportaciones. No se incorporan aportaciones al índice. Es una aproximación agregada, sin reconstrucción de compras individuales ni de quitas fuera del rendimiento. Sin exposición suficiente se deja en blanco.
4. **Liquidez.** Una apertura declarada reinicia la cuenta del tramo sin borrar el primer déficit histórico. La autonomía estática divide el saldo final por el déficit mensual actual. El primer déficit futuro usa los flujos anuales siguientes hasta el cierre, una laguna o una nueva apertura. No se deduce un mes exacto de una trayectoria anual.
5. **Progreso.** El JSON de consulta 8 admite las versiones 1–7 y recalcula. Guardar progreso local sustituye la única copia en IndexedDB de esta herramienta para ese navegador y origen. Descargar progreso permite trasladarla. Incluye nombres, configuraciones y resultados, por lo que debe tratarse como información personal. El control de integridad detecta corrupción accidental y no autentica el origen. Solo se deben abrir archivos de confianza. Se validan método, fuente y estructura anual. Se reconstruye la matriz central. Las series adicionales se buscan por configuración completa y opciones de ejecución. La nueva sesión distingue evaluaciones, simulaciones previas, nuevas y aciertos de caché. Los tiempos de sesión incluyen la construcción central y los cronómetros del trabajador solo los ensayos. Eliminar progreso local no borra escenarios ni archivos descargados.
6. **Informes.** Copiar e imprimir consulta el estado de ejecución en el momento de la acción. La copia tabular utiliza hasta 14 cifras significativas y coma decimal. Los informes A4 solicitan numeración al motor de impresión. La consulta simple y el archivo de progreso tienen usos distintos.

##### Ejemplo reproducible de búsqueda

Motor predeterminado, progresivo frente a reparto, 2070, rentabilidad real del 6 al 6,5 %, cinco niveles, cinco refinamientos máximos y tolerancia de 1 €/mes. Diferencias a 6,25 % y 6,375 % de −12,75 y +14,73 €/mes. El primer punto medio 6,3125 % deja +0,8820 €/mes. Son 12 simulaciones. La condición de parada se refiere solo a pensión bruta. No es una estimación de la rentabilidad futura ni un objetivo recomendado.

| Indicador | Progresivo | Reparto |
| --- | ---: | ---: |
| Pensión media mensual | 2.567,59 € | 2.566,71 € |
| Deuda sobre PIB | 236,34 % | 198,95 % |
| Intereses por 100 € ingresados | 25,46 € | 18,57 € |
| Fondo al cierre, M€ | 6.337.716 | 0 |
| Cuotas públicas acumuladas, M€ | 7.828.216 | 10.335.358 |
| Transición acumulada, M€ | 2.507.142 | 0 |
| Ahorro adicional acumulado, M€ | 0 | 0 |
| Intereses acumulados, M€ | 6.521.625 | 5.358.138 |

La suma de cuotas públicas y desvíos coincide en esta prueba. Los activos privados no cancelan la deuda pública. Ambos cierres superan el intervalo observado de la muestra europea de referencia.

#### Hogar y experimentos en 4.2.38

1. **Renta común.** El cierre y el puente anual usan el mismo flujo. Del salario se restan cuota y ahorro voluntario laboral, se suman pública y privada, ayuda neta si procede, rentas netas adicionales y pareja según el tipo de hogar. La escala ilustrativa grava una vez la base salarial tras cuota más la pública y la fracción privada sujeta. Los tipos efectivos aplican a sus bases separadas. La pensión aislada conserva su propio cálculo fiscal para medir suficiencia sin empleo. Una cohorte sin perceptores aporta cero al flujo. Un importe desconocido mantiene el margen indeterminado. Las medias simultáneas no prueban compatibilidad individual.
2. **Cruces.** Los pasos desiguales o nulos quedan fuera de los cruces comparables. Los recortes simétricos con igual paso efectivo se conservan. El buscador opcional sustituye un único parámetro en ambas configuraciones por cinco niveles comunes, sin arrastrar pasos de otros ensayos. La diferencia es alternativa menos referencia. Por cada intervalo con inversión estricta y extremos fuera de tolerancia se prueban hasta seis puntos medios sucesivos. La tolerancia se aplica al indicador, en euros mensuales, puntos de deuda sobre PIB o millones de fondo. Una discontinuidad puede dejar un intervalo sin igualdad. Una malla finita puede omitir cruces interiores. Nunca se aplica un nivel al escenario activo.
3. **Intervalos.** Las cotas introducidas son de renta mensual total disponible tras impuestos, cuota y ahorro laboral, antes de gastos. Se usan exclusivamente en años sin margen conocido. Sustituyen el total y no se suman al ingreso parcial. Para cada extremo y margen m, el movimiento anual es 12 × m si es negativo y 12 × m × proporción ahorrada en otro caso. Cada saldo tiene suelo cero. Se informa de liquidez, apertura inicial necesaria y primer déficit del tramo bajo cada supuesto. La apertura declarada reinicia ambos recorridos. El extremo sin cota queda vacío. Un déficit en el extremo bajo indica riesgo y uno en el alto es inevitable dentro de las hipótesis. No se asignan probabilidades.
4. **Ejecución.** Consulta 7. Los formatos 1–6 se importan con las nuevas opciones apagadas. El estado acompaña al JSON, Excel e informe. Las evaluaciones y el máximo se refieren a los ensayos adicionales de episodio, sensibilidad por pasos y equilibrio. El máximo puede superar las evaluaciones realizadas. Una consulta JSON se recalcula. Al cancelar tras la fase central, la pestaña conserva las series compactas ya calculadas. Reanudar vuelve a recorrer el plan y reutiliza resultados coincidentes. Cambiar parámetros del formulario, cerrar o recargar descarta esa memoria. Los ensayos pendientes no se representan como resultados completos.
5. **Crisis.** La separación opcional añade al escenario combinado el choque de cartera, la reducción de jornada del 5 % y los 100 pb de financiación por separado. Los dos últimos conservan el retorno ordinario con desviación adicional cero. Para cada sistema se resta la trayectoria central año a año. La interacción es la diferencia conjunta menos las tres diferencias aisladas. Los saldos de cierre no se suman entre años. La recuperación mide el primer retorno al saldo previo tras caer por debajo y, aparte, el primer alcance del central tras quedar rezagado. Los flujos acumulados en euros reales no se descuentan. El fondo por cotizante usa empleo equivalente. Las aportaciones y el rendimiento de inversión se desglosan. La recuperación del saldo no demuestra recuperación de la inversión inicial.
6. **Intercambio.** Copiar tabla para Excel usa tabuladores, coma decimal y celdas vacías para desconocidos. La copia del informe incluye los supuestos. El selector distingue cancelación, permiso denegado, archivo bloqueado y errores de escritura. Solo se delega en la descarga del navegador si el selector no está disponible o no está soportado.

#### Crisis, cobertura y saldos en 4.2.37

1. **Respuesta laboral.** Si F es la fracción de horas tras la respuesta fiscal y C la de crisis (0,95 en el episodio combinado, 1 fuera), la base efectiva usa F × C. El contrafactual fiscal divide por F y mantiene C. Cuando F es 1, la sonda marginal conserva la crisis. La tabla del episodio muestra las variaciones de jornada fiscal, de crisis y conjunta. La interacción es (F − 1) × (C − 1). Ingresos, cuotas e intereses son niveles anuales del ensayo. La tabla no estima causalmente el coste individual de cada choque.
2. **Cobertura.** Se separan edad solicitada, año compatible, primera pensión positiva simulada y último empleo. Una prestación que ya aparece en la primera fila disponible no permite fechar el alta del motor. El cambio real desde el alta queda vacío en ese caso o si el filtro sitúa el inicio antes del seguimiento. Las reconstrucciones previas a 2027 y las medias de cohortes no acreditan una historia individual.
3. **Liquidez.** Para margen mensual m y proporción de ahorro p, el ahorro anual es 12 × máximo(m, 0) × p. El déficit es 12 × máximo(−m, 0). La liquidez mínima inicial del tramo es la mayor caída acumulada desde su apertura calculada sin restringir el saldo a cero. La cuenta disponible sí se limita a cero y recoge el déficit no cubierto. Los importes sin cubrir inferiores a medio céntimo no disparan el aviso. Una laguna deja indeterminado el saldo. Se conserva el último valor conocido y el acumulado de déficits observables. Una nueva apertura declarada reemplaza la liquidez al comienzo de ese año y reinicia el mínimo del tramo. No afecta al patrimonio previsional.
4. **Ensayos.** La primera fase devuelve ambos casos centrales. Al cancelar después de esa fase permanecen consultables. El tiempo estimado depende de los pasos ya ejecutados. Se omiten pasos nulos y se reutilizan simulaciones idénticas dentro del cálculo. Los efectos medios y por punto excluyen cambios nulos o desiguales entre sistemas. La prima se expresa en puntos porcentuales por diez puntos de deuda. Las igualdades son exactas y cada cruce estricto identifica un intervalo entre dos evaluaciones. No se supone que el cambio sea lineal o único. El Excel central generado mientras se calcula no contiene ensayos todavía pendientes. El JSON guarda los parámetros para recalcular.
5. **Deuda y episodios.** En millones reales, la apertura del primer ejercicio más brecha estructural, cuotas desviadas, resto del déficit primario, intereses base, diferencia de intereses, cambios de caja, quitas con signo negativo y revaloración entre años debe reproducir el cierre. La diferencia se muestra como residuo. El cierre base conserva el riesgo de referencia. Los intereses fuera de muestra incluyen todos los intereses de esos años. El coste de la crisis ya está repartido entre las partidas. Los años del episodio son comunes para ambos casos. Empleo y pensión se anclan en la primera réplica de la referencia para el origen del formulario. También se puede elegir un año natural, el cierre o el primer año tras la edad laboral configurada. El retorno neto sobre exposición usa el resultado de inversión dividido por fondo inicial más la mitad de las aportaciones anuales. No equivale necesariamente al retorno objetivo de la cartera.
6. **Intercambio.** Consulta 6, compatible con formatos 1–5. Las consultas antiguas conservan el ancla laboral, sin ahorro de excedentes ni apertura adicional. La impresión separa supuestos y diferencias. El guardado intenta abortar la escritura fallida. No se cambia el estado personal. La referencia de motor conserva las cifras de 4.2.36 porque la corrección fiscal solo interviene al combinar crisis y respuesta de jornada.

#### Salarios, liquidez y pruebas emparejadas en 4.2.36

En Sensibilidad → Experimentar con los tramos salariales → Generaciones y salarios, cada consulta conserva dos configuraciones. Las tablas de perfiles y las cuentas nacionales tienen ámbitos distintos.

1. **Relevo.** Sin filtro se observa la primera prestación positiva disponible para la cohorte. Puede estar truncada al comienzo del seguimiento. Solo edad usa la edad indicada incluso con una carrera corta. El filtro español aproximado exige además los periodos del modelo. El denominador usa el último salario previo, hasta cinco años trabajados previos o toda la carrera observada, con igual peso por año. Si falta un salario del conjunto, se omite la tasa. El empleo posterior figura aparte. El solapamiento de medias de cohorte no acredita compatibilidad individual. La pensión privada sigue su propio calendario.
2. **Puente.** Desde la primera fila disponible a partir de 2027, suma salario y prestaciones imputadas, descuenta cuota, impuesto y ahorro voluntario laboral, añade otros ingresos netos y resta gastos. La doble escala ilustrativa grava conjuntamente las bases del año. La ayuda introducida se aplica solo sin empleo y sin perceptores o con ambas prestaciones a cero. Otros menos gastos es un subtotal. Si el neto es desconocido, se interrumpe el saldo. Déficit anual = 12 × máximo entre cero y el margen mensual cambiado de signo. Retiro = mínimo entre déficit y liquidez inicial restante. No se reinvierten superávits ni se rescata patrimonio previsional.
3. **Financiación.** Ejecutar desde la raíz `node docs/evidence/research-eu-risk/compute-risk-sample.mjs` reproduce la muestra congelada desde los originales BCE y Eurostat, con enlaces y huellas en el JSON. Alemania da el diferencial cero. Ajuste lineal descriptivo con constante sobre nueve países, pendiente 0,90577 pb por punto de deuda. Las pendientes extremas al excluir un país se prueban solo en el modelo europeo. La muestra no permite inferir causalidad. El rango se verifica cada año sobre la deuda de apertura. La prima de referencia ya está incorporada en el tipo base. Vencimientos, refinanciación, emisión e intereses en millones de euros reales.
4. **Episodio.** Retornos anuales reales de la cartera estadounidense 70/30 de data/global-portfolio-1985-2025.js, deflactada en EE. UU., sin conversión de divisas. En orden original o inverso desde nacimiento + última edad laboral del formulario + 1 + desplazamiento, dentro de 2027–cierre. Se descuenta del retorno objetivo el supuesto ordinario y el choque programado de 2035 si coincide. Desviación limitada a ±60 puntos. Siguen vigentes comisiones y reglas de cartera. La opción combinada multiplica la jornada por 0,95 y añade 100 pb de tensión durante esos años, también en la prueba de cláusula. Son dos hipótesis de estrés comunes, sin estimación histórica de empleo o tipos.
5. **Sensibilidad.** Dos recorridos deterministas desde el centro. Al subir se modifican sucesivamente crecimiento salarial, retorno, interés real y prima por diez puntos. Al bajar se invierte el orden. Cada paso respeta los límites de cada configuración. Se mide el cambio absoluto medio de la diferencia alternativa menos referencia por paso solicitado, incluidos pasos recortados, y los cambios estrictos de signo. No estima probabilidades ni localiza umbrales exactos. Pares compara las pensiones brutas de réplicas con el mismo índice y origen, excluyendo pares incompletos.
6. **Ajustes.** Antes de compensar grupos se informa de sumas positivas y negativas, magnitud bruta, neto y mayor valor absoluto. La magnitud bruta puede contar dos veces una reasignación. Incluye residuos de imputación. La copia e impresión recogen diferencias de configuración, intervención e hipótesis personales. Excel añade tablas y supuestos. El JSON de consulta 5 admite formatos 1–4 con ensayos nuevos desactivados y liquidez y ayudas iniciales cero. La biblioteca personal mantiene su formato.

#### Participación por edad

En los modos por edades, `seniorMode` permite conservar la regla anterior (0), anular la participación desde el corte (1), fijar el perfil reducido (2) o aplicar la fracción `seniorShare` del ritmo pleno (3). El corte puro mantiene su participación nula desde la edad límite. Los modos sin edad prescinden de estos parámetros.

Factor generacional. a_0 = 2026 − c (es negativo para los nacidos después), k = `transitionCutoffAge` 48 (rango 25–65), a_y = max(22, k − 8):

```
semilla = 0 en el corte puro, con modo 1 o con modo 0 y deuda cautiva
semilla = seniorShare en modo 3 salvo corte puro
semilla en los demás casos = clamp(0,48·(1 − (a_0 − k)/max(8, 68 − k)), 0,28, 0,48)
g_c = 1 si a_0 ≤ a_y ;  semilla si a_0 ≥ k ;  semilla + (1−semilla)·(k − a_0)/(k − a_y) entre ambos
```

Progreso p, con e = t − 2026 y T = `transitionYears` 20 (rango 1–44):

```
cohort-ramp:        g_c · clamp(0,45 + 0,55·e/T, 0,45, 1)
two-stage-relay:    g_c · { clamp(0,30 + 0,28·e/E1, 0,30, 0,58) si e ≤ E1 ; clamp(0,58 + 0,42·(e−E1)/E2, 0,58, 1) }
                    'announced': E1 = clamp(round(2T/3), 1, min(16, T−1)), E2 = T − E1 ; 'legacy-extended': E1 = 16, E2 = max(1, T−8)
pension-runoff:     g_c · (1 − vivos_t / vivos_2026)       (pensionistas de 2026 que siguen vivos)
salary-bands:       exceso_RG · peso_RG · entrada · calendario
salary-cap-shield:  g_c · clamp(0,60 + 0,40·e/max(1, 0,75T), 0,60, 1)
baby-boom-shield:   g_c · { clamp(0,18 + 0,37·e/16, ·) si e ≤ 16 ; clamp(0,55 + 0,45·(e−16)/max(1, T−8), 0,55, 1) }
entrants-only:      g_c
new-entrants:       1 si apertura < año de entrada ≤ t, 0 para las cohortes iniciales
linear-ramp:        clamp(e/T, 0,12, 1)                    (sin factor generacional)
```

El resultado es ω^funded = clamp(M·p, 0, 1) y la parte pública es 1 − ω^funded. Esa parte se divide según `transitionPublicPillar` (por defecto 'ndc-bridge'). Se cambia en la consola con «Cambio a un fondo: parte pública durante la transición»; 'ndc-bridge' y 'custom-split' hacen la misma cuenta:

```
ndc-bridge, custom-split:  ω^ndc = (1−ω^funded)·s,   s = transitionNdcShare (0,85); en two-stage-relay s = max(s, 0,85)
payg-bridge:               ω^ndc = 0
system-default:            proporción payg/ndc de los pesos base (todo reparto si son cero)
```

- `transitionRelaySchedule` = 'announced' («calendario del doble relevo») (`src/progressive-transition.js:93-100`). `pension-runoff` marca a los jubilados de 2026 con `markBasePensioners` y cuenta los que siguen vivos cada año (`:105-120`; `src/current-simulation-core-v10.js:223-230`). Con ese modo, T y el calendario no se usan.
- El Mixto progresivo de referencia (S, decisión del autor): `system` 'mixed', `pension-runoff`, k = 48, M = 0,50, 'custom-split', s = 0,85, 'common-fund' (`src/shared/scenario-labels.js:29-39`).
- Durante la transición no hay aportación institucional, fondo puente ni reserva propia (`describeProgressiveTransitionFiscalShield`, `src/progressive-transition.js:315-323`). Lo que falta lo pagan los impuestos y la deuda.

#### Lectura del informe desde 4.2.13

La ficha usa la configuración y las cuotas de la simulación consultada. El objetivo de capitalización se refiere a la cuota ordinaria de jubilación. El porcentaje nocional elegido en el Progresivo se aplica sobre la parte pública. Las proporciones efectivas del año se expresan sobre la cuota completa y dependen de la transición y de la composición de las generaciones. La cotización adicional se indica por separado.

Desde la 4.2.15 el informe lee la proporción entre reparto y nocionales en la generación situada en la edad de corte. Esa generación conserva la mayor parte pública. Una generación cuya cuota va íntegra al fondo no permite calcular esa proporción. En el modo de entrada por generaciones, con objetivo del 100 %, corte a los 48 años en 2026 y puente nocional del 85 %, la cuota ordinaria de jubilación de 2027 de quien nació en 2004 se dirige por completo al fondo. Para quien nació en 1966, el 85 % genera derechos nocionales y el 15 % corresponde a reparto, si no se ha activado la introducción gradual de los derechos nocionales. El objetivo del fondo deja a cargo del sistema público las pensiones en curso y los derechos anteriores a la reforma.

En la cartera de mercado se separan el supuesto bruto de partida, la comisión aplicada y los tipos netos anuales supuestos durante la vida laboral y la jubilación. Estos tipos se obtienen de los factores semestrales de la cartera. En la cartera cautiva importan los títulos de deuda, sus cupones y la parte que permanece en efectivo. El informe utiliza los saldos y el rendimiento contabilizado en el año consultado cuando están disponibles. Véase `src/domain/report-assumptions.js`.

### 3.10 Separación de cuentas y regla de no doble uso

```
C^fund_t = Σ_cel 0,5·w·τ^ret·e·hrs·ω^funded·N        (fundedContributions)
C^nd_t   = Σ_cel 0,5·w·τ^ret·e·hrs·ω^ndc·N           (notionalCredits)
C^pub_t  = τ^prot·W_t + (τ^ret·W_t − C^fund_t)          (publicContributions)
G^pub_t  = L + P + Y pagados + Otras_t                  (publicBenefits)
G^priv_t = A pagada                                     (fundedBenefits)
```

`src/current-simulation-core-v10.js:522-531`. Lo que va al fondo se resta de la caja pública, así que un euro de cotización no paga a la vez reparto y capitalización. A las cuentas públicas solo llegan C^pub y G^pub (`:585`). Los saldos nocionales no se cuentan como activo. F solo crece con aportaciones desviadas, la aportación adicional y la rentabilidad de lo ya invertido: `fundedExternalContributions` = 0 y `fundedReserveTransfers` = 0 (`:112-115`).

Identidades que se comprueban en la salida (`:116-118`):

```
C^tot − C^pub − C^fund = 0
F_t − F_{t−1} − C^fund − C^extra − Rend + G^priv + Herencias + Pérdida_reestructuración = 0
```

La brecha de la transición se separa de la estructural: `structuralPensionGap = pensionGap − C^fund` (`:86`). Los recortes de pago (`paymentAdjustments`) reducen L, P, Y y Otras pagados, pero no reescriben derechos ni saldos nocionales, y no tocan la capitalización (`:537-552`). La sección de deuda trata estos recortes.

### 3.11 Freno de 2023 (cláusula de cierre) y MEI

Base legal (O): disposición adicional 2.ª del RDL 2/2023, RD 100/2025 y RD 561/2025 (`src/shared/closing-clause.js:1-23`). Las lecturas activas de `closingClause` son 'airef' y 'strict'. 'off' y 'off-strict' recuerdan cada lectura con el freno apagado. Con lectura activa se aplica en la ley actual, `system` = 'payg' y `transitionMode` = 'none'. En otros sistemas, la lectura activa se aplica si `closingClauseAnySystem` = 1 (`:53-59`). Por defecto 'airef', «Freno de 2023 (sube el MEI)».

Desde 4.2.19 se usa una proyección sin recargo hasta 2050. En cada revisión simulada `e` solo se computan las subidas decididas antes de esa revisión. La media cubre los 29 años de 2022 a 2050. Para los años anteriores al arranque del modelo actual se usa `SPENDING_BEFORE_BASE`. En 1985 la retrospectiva dispone de sus propias filas.

```
b_t = nómina_t / PIB_t en la proyección sin recargo
f(t,j) = min(1, max(0, 0,2·(t−j))) hasta 2050, cero después
objetivo_e = media_t Σ_{j<e} f(t,j)·exceso_j
tipo previo_{t,e} = Σ_{j<e} f(t,j)·puntos_j
proyección_e = media_t (tipo previo_{t,e} · b_t)
Ḡ = media_t (gasto público en pensiones_t / PIB_t)
Ī_e = media_t (0,016 + Δτ_t·b_t) + proyección_e − ajuste
ajuste = 0,003 en lectura estricta y 0 en la otra
exceso_e = max(0, Ḡ − Ī_e − 0,133)
puntos_e = exceso_e / b_{e+1}
```

El objetivo conserva la lectura teórica en porcentaje del PIB. La proyección valora cada tipo sobre la nómina de cada año. Ambas coinciden con peso salarial constante. Se muestran juntas para la última revisión con subidas previas. En la ejecución completa se cobra una vez el tipo acumulado sobre la nómina que resulte. La última decisión y la respuesta de las horas al coste laboral pueden separar esos cobros de lo proyectado. Véanse `src/shared/closing-clause.js` y `tests/closing-clause-engine.test.js`.

- Evaluaciones: 2025 y 2026 se toman como publicadas (O: neto 13,2 % y 13,0 %) y nunca abren rampa. Después hay una cada tres años: 2028, 2031, …, 2049 (`src/shared/closing-clause.js:81-92, 158-163, 181-209`).
- Desde 4.2.21, si la cuota ordinaria de jubilación es cero, f_t = Σ(base × peso capitalizado) / Σ(base), con base semestral = 0,5 × salario × fracción trabajada × factor de horas × población inicial del semestre. Sin base se toma cero. Esto permite valorar la cuota pública de referencia sin generar aportaciones ficticias. En las cuotas positivas se mantiene el cociente observado.
- Desde 4.2.20, Δτ_t = Δτ_protegida,t + (1 − f_t) × Δτ_jubilación,t. Cada diferencia se toma frente al tipo ordinario de referencia en ese año. La fracción f_t es la parte efectiva de la cuota de jubilación que va al fondo en la proyección sin recargo, con todas las cohortes. La aportación voluntaria queda fuera. La variación es cero en la apertura del motor y antes de ella. 0,016 es el impacto medio de las medidas de ingreso según AIReF 2026 (O). Supuestos (S): no llega ninguna ley correctora; la subida fija puntos de tipo a partir del exceso y del peso salarial del primer año. El tipo adicional no baja hasta el fin del MEI en 2050 (`src/shared/closing-clause.js:12-19, 232-247`).
- El MEI y su recargo son públicos, finalistas y no generan derechos. Entran en la memoria del Fondo de Reserva (`src/current-policy-v2.js:69-95`). La respuesta Laffer lee el recargo (`src/current-simulation-core-v10.js:252, 584`).

### 3.12 Pensión pagable tras rescate o quita

Es un supuesto de presentación (S). La **prometida** se calcula antes del recorte de «Calendario». La **cobrada** incorpora el recorte real del escenario y sirve para la tasa sobre el salario efectivo por persona. La **pagable** añade a la cobrada la hipótesis de rescate o impago. Solo esta última lectura utiliza los siguientes factores.

Desde 4.2.10 se distingue cada año de alta `a` y cada componente público `j`. Sea `B_{a,j,t}` el pago de jubilación del año `t` tras aplicar el calendario una vez. Para las pensiones ordinarias y el reparto por puntos se calcula

```
W(a,t) = años u de la congelación con a < u ≤ t
Φ_{a,j,t} = producto para u en W(a,t) de 1 / max(1, I_{j,u})
Q_t = 1 − κ · [t ≥ t_q]
Pagable_mensual_t = (Q_t · Σ_{a,j} B_{a,j,t} · Φ_{a,j,t} + rentas_privadas_t) / (12 · jubilados_t)
```

- La congelación empieza en el rescate o, a falta de este, en el impago y dura `payablePensionFreezeYears` años (4 de partida). Si no hay rescate ni impago, o si no se ha omitido ninguna subida, el factor de congelación es 1. El año de alta queda fuera. Las subidas nominales omitidas no se recuperan más adelante.
- `I` es un índice nominal bruto. Para los derechos anteriores y el reparto ordinario se usa la revalorización aplicada por el motor. Para el reparto por puntos se usa el valor del punto según los salarios y la sostenibilidad. Si la subida ya era cero, la congelación no descuenta de nuevo la inflación. Las bajadas nominales se mantienen.
- Las cuentas nocionales pagan dos veces por ejercicio. Se compara cada cuota con la última cuota del año anterior a precios nominales, con el índice nocional observado para cada semestre. El factor de la segunda cuota pasa al año siguiente. Es una lectura de los pagos, sin reconstruir el saldo nocional.
- `t_q` es el año de la quita hipotética o del impago supuesto, si existe. Una quita de deuda programada en el calendario no activa por sí sola este recorte. El recorte hipotético `κ` (`payablePensionCut`, 10 % de partida) se aplica desde entonces a la parte pública. Las rentas privadas de los jubilados conservan los pagos del motor, incluidas las pérdidas que correspondan a su cartera.
- Con el relato activado y una congelación de duración positiva, `src/current-simulation-core-v10.js` conserva la base auxiliar por año de alta en `pensionFreezeBasis`. `src/shared/payable-pension.js` calcula la lectura que comparten Consola, Informe y la serie `pension_pagable_mensual`. La hipótesis de pago no altera caja, deuda, pensión cobrada ni veredicto.

### Límites y simplificaciones

- Las pensiones son importes agregados por edad y sexo. No hay carreras individuales, mínimos, máximos, complementos ni bases reguladoras. El derecho de los activos de 2026 es una carrera plana.
- El reparto no calcula la pensión de alta con una fórmula legal. Escala el devengo con la tasa de sustitución de altas del Ageing Report y una carrera fija de 43 años.
- La revalorización usa la inflación anual supuesta, no la media legal de 12 tasas interanuales. Desde la 1.72 lleva el desfase de la ley: la del año anterior de la senda (la de la AIReF en 2027–2030 con esa opción; `src/current-policy-v2.js`). Con una inflación constante da lo mismo que antes. 2027 usa una previsión.
- Los pensionistas tienen la misma mortalidad que la población (EUROPOP2025). No hay mortalidad diferencial por renta ni pensiones derivadas dentro de las células. Las otras pensiones siguen una proporción del PIB.
- El freno nocional es una regla de caja, no un balance actuarial. El sistema de puntos solo cambia la indexación de P.
- Las rentabilidades y primas de las carteras son supuestos deterministas en la consola. La página Riesgo añade desviaciones aleatorias por año a la configuración elegida, incluida la caída de 2035.
- En `payg` o `ndc` con `transitionMode` ≠ 'none', la transición no cambia los pesos (M = 0), pero el freno de 2023 deja de aplicarse por defecto.
- El freno de 2023 evalúa sobre una sola proyección, la del propio escenario, y fija los puntos con la masa salarial del sondeo. No modela la ley correctora alternativa.
- La pensión pagable es solo de presentación y no se retroalimenta en el gasto ni en la deuda.
