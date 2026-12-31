// Version the calculated results independently from the saved input schema.
// A methodology change must never reuse results computed by an older engine.
// 1.46: the 2023 closing clause is on by default in today's PAYG law (src/shared/closing-clause.js).
// 1.51: new debt follows the observed Treasury issuance ladder, not 7/8-year bullets (src/debt-issuance.js).
// 1.53: the closing clause's MEI surcharge pays the Laffer response like any contribution
// point, and that response no longer lowers GDP by default (docs/PLAN-1.53-LAFFER.md).
// 1.54: the full Laffer response is on by default: the lost hours lower payroll, contributions,
// new rights and GDP, without counting the revenue loss twice (docs/PLAN-1.54-LAFFER-COMPLETO.md).
// 1.55: the demography is EUROPOP2025 (population, migration, mortality, fertility); the AR2024
// employment and pensioners by age group apply to it (docs/PLAN-1.55-EUROPOP2025.md).
// 1.56: the VAT surcharge enters the Laffer wedge by default (option 3b), and «per contributor»
// figures count persons who work, not full-time equivalents (docs/PLAN-1.56-LOTE.md).
// 1.58: the wedge also takes the other product taxes of «other taxes» and the VAT of a fiscal
// rescue (docs/PLAN-1.58-LOTE.md).
// 1.59: not everyone keeps working when the retirement age rises (docs/PLAN-1.59-PERMANENCIA.md).
// 1.60: a cut of other spending lowers public capital, wages and GDP (docs/PLAN-1.60-INVERSION-PUBLICA.md).
// 1.62: the reference Mixto progresivo aims at 50 % to the fund, not 60 % (docs/REVISION-PORTADA-2026-11-06.md).
// 1.63: the fund of the reference Mixto progresivo grows as today's pensions end (docs/PROPUESTA-RITMO-MIXTO-PROGRESIVO-2026-11-07.md).
// 1.64: the fund of the reference Mixto progresivo is common: nobody inherits it, and it invests like Norway's (docs/PROPUESTA-FONDO-SOBERANO-2026-11-07.md).
// 1.65 (Pensiones Lab 3): the reference GDP of public spending follows productivity, not wages; with the starting
// settings the results are bit for bit those of 1.64 (docs/DECISIONES.md, 22/11/2026).
// 1.66: with the frozen retirement ages (the default), retiring earlier than the Ageing Report expects takes older
// workers away; young entrants no longer refill the AR employment (docs/DECISIONES.md, 24/11/2026).
// 1.67: the taxes without a model of their own follow nominal GDP by default, as the AIReF assumes; up to 1.66 they
// stayed in real euros of 2026. With the frozen retirement ages, a year of work earns 1/(43 + the Ageing Report rise
// of that generation), so retiring earlier than the AR expects earns less (docs/DECISIONES.md, 24/11/2026).
// 1.68: the effective retirement age follows the Ageing Report path by default, as the Ageing Report and the AIReF
// assume; up to 1.67 the 2026 profile stayed frozen (docs/DECISIONES.md, 24/11/2026).
// 1.69: employment and inflation until 2030 as the AIReF expects, by default (docs/DECISIONES.md, 24/11/2026).
// 1.70: fixes from the adversarial review (docs/REVISION-ADVERSARIAL-2026-11-24.md): the maximum contribution base
// follows the AIReF inflation 2027–2030 with the short-run option; growth deviations start in 2031 with it.
// 1.71: the pending RETA reform is on by default, as the law and the AIReF; the verdict says when the break year
// is on the edge (docs/DECISIONES.md, 24/11/2026).
// 1.72: pensions in payment follow last year's inflation of the path (the law's lag); the notional brake compares
// with what is owed; a haircut reaches the preserved capital; the allocation residual measures (docs/DECISIONES.md, 25/11/2026).
// 1.73: the Recovery Plan (PRTR) follows its calendar (AIReF): 1.25 % of GDP in 2026, nothing from 2030, the same
// in revenue and spending (data/prtr-calendar-2026.js; docs/DECISIONES.md, 25/11/2026).
// 1.74: a captive fund earns the coupons the State pays on its bonds, less the repression, which the State saves
// (docs/DECISIONES.md, 25/11/2026). The result cache carries a fingerprint of src/ and data/.
// 1.75: a captive fund loses only the face value in a haircut and earns the new coupon from that year; the 1985 run
// deflates its return with its own prices (docs/DECISIONES.md, 25/11/2026).
// 1.76: fixes from the adversarial review of 25/11 (docs/REVISION-ADVERSARIAL-2026-11-25.md, 1-8): cohort mortality at
// age + 0,5 as EUROPOP2025, workers of 65+ continue those of 64 (no 2027 bulge), no 2027 bills in the opening ladder,
// captive fund without the unpaid half repression and with face-value haircuts, annuities keep their award rate,
// «sin rescate» with a measure ends the premium at the reported rescue, a 0 % target sends nothing to the fund.
// 1.77: disability pensioners who turn 65 become old-age pensioners, as in the Ageing Report and the Social Security
// statistics (data/disability-retirement-2026.js; docs/DECISIONES.md, 26/11/2026).
// 1.78: retirement coverage by generation (data/career-coverage-2026.js): the 2026 workers spread by age and sex with
// the EPA, those not employed with a career retire too, a share of the employed reaches no contributory pension;
// fitted to the Ageing Report's new pensions (docs/DECISIONES.md, 26/11/2026).
// 1.79: fixes of the audit of 1.85 (docs/AUDITORIA-1.85-2026-11-26.md): the per-retiree averages leave out the fund
// income of those with no public pension; pay above the income of GDP is refused; taxRevenueGDP from 5 %.
// 1.98: productivity and wages grow as in Spain since 1995 by default, at most 0.4 % a year from 2028
// (src/shared/productivity-history.js; docs/DECISIONES.md, 28/11/2026).
// 1.99: the experiment since 1985 follows history to 2025 (rates, inflation and growth of Spain; a 70/30 portfolio for
// its fund) and carries its control, pay-as-you-go without the reform in the same world (docs/DECISIONES.md, 28/11/2026).
// 2.0.0: the systems open with Eurostat's 2025 debt close plus the 2026 deficit (data/current-spain-v9.js).
// 2.2.0 (Mesa 006): the verdict is judged by cash stress (interest per 100 of revenue with the debt in years of revenue
// rising).
// 3.0-a (Mesa 007): the systems start in the same world (the Ageing Report's productivity; Spain's stagnation is a
// lever), and every row carries the common contract (src/shared/year-row.js) with what is left of the average wage.
// 3.0-a1: every row carries the inhabitants of the year (`population`, Eurostat's total). No other figure moves.
// 3.0-c: the physical rule of automation (src/automation-scenario.js): a machine makes 1 + g per post it takes and
// whoever is redeployed adds on top. Without automation, the default, no figure moves; a scenario saved with
// automation keeps the rule it was saved with (automationOutputRule 0).
// 3.0-f: every row carries the receipts with a use of their own (earmarkedRevenue).
// PL-4.0 (Mesa 008): Pensiones Lab is only the actuarial laboratory of today's world. The fifth system and its keys
// leave the rows; every other figure of every system is the one of 3.0-f, digit by digit
// (tests/pl40-identical-rows.test.mjs). The label changes so that no cache serves a row of before.
// PL-4.1: optional separate continuous trajectories or dated milestones for automation.
// PL-4.2.2: explicit historical opening and no technology dividend before automation.
// PL-4.2.3: dated interventions and technology flows based on actual annual activity.
// PL-4.2.5: limit captive coupons to outstanding debt and compare retirement income with earnings per person.
// PL-4.2.6: match both captive half-year coupons to the bonds actually serviced by the Treasury.
// Adequacy uses the paid pension only. Demarquía transfers are outside this model.
// PL-4.2.9: an opt-in annual transfer follows the actual cut without changing consolidated cash.
// PL-4.2.10: expose the basis for the hypothetical nominal freeze by award year.
// The narrative changes neither benefits paid nor consolidated accounts.
// PL-4.2.11: dated IRPF net routing, captive history and combined loss floor.
// PL-4.2.12: remove gross dated IRPF from the prior base for labour hours.
// PL-4.2.13: consistent gross financing needs and disclosure of crisis events.
// PL-4.2.16: historical spending is independent of the forward payment calendar.
// PL-4.2.17: the historical control shares the savings portfolio. Captive funds
// earn Treasury coupons without a second market shock. Both paths settle 2026.
// PL-4.2.18: the 1985 projection caps both reference paths from 2028 when
// requested. Capital per new retiree uses all awards in every pension system.
// PL-4.2.19: count earlier MEI rises on projected payrolls, isolate the 1985
// career reference age and split fund losses on a consistent valuation basis.
// PL-4.2.20: count only public contribution changes in MEI reviews.
// Separate the spending response from productivity.
// PL-4.2.21: use cohort payroll at zero contribution.
// Optional independent annuity rates and entry cohorts.
// PL-4.2.22: salary bands, separate ownership and annuity coverage.
// PL-4.2.23: protected rights, hours and independent portfolios.
// PL-4.2.24: coverage bounds and salary distribution.
// PL-4.2.25: centile thresholds and transition analysis.
// PL-4.2.26: generation and transition accounting.
// PL-4.2.27: trial reconciliation and survival comparisons.
// PL-4.2.28: auditable generation balances and payout options.
// PL-4.2.29: funding checks and reproducible trials.
// PL-4.2.30: risk, weighted comparisons and reports.
// PL-4.2.31: retirement risk and survival.
// PL-4.2.32: distribution by cohort and earnings.
// PL-4.2.33: age calibration and annual origin balances.
// PL-4.2.34: longitudinal career audit.
// PL-4.2.44: fiscal boundaries, pension reserves and observed deficit recovery.
// PL-4.2.45: validate reserves and trial paths, separate annual composition and profile coverage.
// PL-4.2.46: individual constraints, sources of savings and annual global budget.
// PL-4.2.47: constraint margins, missing evidence and annual savings flows.
// PL-4.2.48: inter-year balances, adaptive sampling and independent coverage.
// PL-4.2.49: cumulative search and validation of public flows and cohorts.
// PL-4.2.50: replayable searches, canonical effort and cohort denominators.
// PL-4.2.54: complete calendars, common episode dates and personal savings.
// PL-4.2.55: household resources, paired profiles and personal exposure.
// PL-4.2.56: traceable balances, historical wages and exposure by year.
// PL-4.2.57: missing earnings, pre-employment returns and household comparisons.
// PL-4.2.58: household funding, event timing and matched profiles.
// PL-4.2.59: common observation windows and funded household balances.
// PL-4.2.60: funded autonomy, common depletion horizon and annual continuity.
export const SIMULATION_METHODOLOGY = 'actuarial-4.2.60';
// 4 (1.44): the yearly series travel by columns (src/shared/precomputed-codec.js).
export const PRECOMPUTED_FORMAT_VERSION = 4;
