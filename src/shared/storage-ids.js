// The names of the saved state: which starting data it belongs to, its version and its storage key.
// Apart from default-config.js so the header (expert-mode.js) does not bring the engine's starting
// data to the pages that do not simulate (docs/PROPUESTA-PESO-PAGINAS-2026-11-09.md). default-config.js
// checks on load that CALIBRATION_ID is still the id of data/current-spain-v9.js, and a test does too.
// Bump STATE_VERSION here when the saved state changes.
export const CALIBRATION_ID = 'es-current-2026-12-02-v9';
// 2.0.0: the bases whose scenarios, links and files still open (their meaning moves on with configForStateVersion; only
// the opening data change). The browser keys keep the name of the base they were born with, so nothing saved is lost.
export const READABLE_CALIBRATIONS = Object.freeze([CALIBRATION_ID, 'es-current-2026-10-18-v8']);
export const STORAGE_CALIBRATION = 'es-current-2026-10-18-v8';
// 24 (1.51): the default average term of new debt moves from 7.85 to the Treasury ladder (9.88).
// 25 (1.53): the Laffer response no longer lowers GDP by default (lafferOutputResponse 1 → 0).
// 26 (1.54): the full Laffer response is on by default (lafferFullResponse → 1).
// 27 (1.56): the VAT surcharge enters the Laffer wedge by default (lafferVatResponse → 1).
// 28 (1.59): retirementDelayEmployment, who keeps working when the retirement age rises.
// 29 (1.60): publicCapitalElasticity, what a spending cut costs through public investment.
// 30 (1.62): the reference Mixto progresivo aims at 50 % to the fund, not 60 %.
// 31 (1.63): its pace follows today's pensions as they end, not a calendar.
// 32 (1.64): the reference Mixto progresivo invests through a common fund.
// 33 (1.67): the taxes without a model of their own follow nominal GDP by default (unmodeledTaxesFollowGDP → 1).
// 34 (1.68): the effective retirement age follows the Ageing Report path by default (retirementAgeExitPath → 1).
// 35 (1.69): employment and inflation until 2030 as the AIReF expects, by default (airefShortRunEmployment → 1).
// 36 (1.71): the pending RETA reform is on by default (retaReform2032 → 1).
// 37 (1.96): no rescue, haircut or default is told unless the reader asks (narrativeMilestones → 0).
// 38 (1.98): productivity and wages as in Spain since 1995, by default (productivityHistoric → 1).
// 39 (1.109): the fifth system keeps new pay-as-you-go rights whole by default (commonFundAccrualFloor 0.5 → 1).
// 40 (1.111): pure AU50 Demarquía package (0 % reinvested, 6y State + hybrid AI school ramp without child seed account, 15y AU50, 20y high-pension cap).
// 42 (1.113): Unified Box without retirement piggy-bank in Demarquía (dividend fed by net annual box surplus) + Vía A by default with symmetric GDP deflation switch (demarquiaPriceDeflation).
// 43 (2.0.0): canonical rules v1.5 in Demarquía (demarquiaRules), 20 + 5 clock, price baskets, AEVS outside the PDE by
// default and the common opening debt of 1 January 2026 (Eurostat). Saved scenarios keep their meaning: an older
// Demarquía stays the Escalón 1 parcial, and an older AEVS stays inside the PDE.
// 44 (3.0-a, Mesa 007, decision 1A of Pep): new work starts with the Ageing Report's productivity for the five systems
// (productivityHistoric → 0). A saved scenario, link or file keeps the world it was saved with (Pep, 4/12/2026): its
// figures and its break year do not move behind who saved it.
// 45 (3.0-c, Mesa 007 §1.5, Pep 4/12/2026): the physical rule of automation by default (automationOutputRule → 1): a
// machine makes 1 + g per post it takes and whoever is redeployed adds on top. A scenario, link or file saved before
// with automation at work keeps the rule it was saved with (0); one without automation has nothing to keep.
// 46 (3.0-d, Mesa 007): «Demarquía» starts with the new common box (demarquiaRules 2). A scenario, link or file saved
// with the rules of Transición v1.5 carries its demarquiaRules 1 and its package, and keeps them: nothing to migrate.
// Only the open scenario of a browser that comes back with an untouched Demarquía start takes the new box.
// 47 (3.0-f, GPT's final audit): in the new box an oxidation or a claims fund of intensity 0 is off, whatever its year,
// and the end of interest needs the oxidation on the year before. A scenario saved with the end of interest dated and an
// oxidation that collects nothing goes back to no end of interest (agendaReset's rule); its original is kept aside.
// 48 (PL-4.0, Mesa 008): Pensiones Lab without Demarquía. Its settings leave every saved configuration
// (src/risk-state-migration.js, withoutDemarquia); a scenario that ran it keeps its original aside, with a notice.
// 49 (PL-4.1): separate automation schedules. An absent schedule keeps the original linear trajectory.
// 50 (PL-4.2.2): the historical opening is explicit. Only older states inferred it from two sliders.
// 51 (PL-4.2.16): separate historical spending from the 2027–2070 payment calendar.
// 52 (PL-4.2.20): productivity pass-through to spending and paused strict reading.
// 53 (PL-4.2.21): optional real rate at annuity issue, linked in older scenarios.
// 54 (PL-4.2.22): optional salary band and ownership rules.
// 55 · Protected rights, working hours and optional extra portfolio.
export const STATE_VERSION = 55;
export const STORAGE_SUFFIX = ':scenarios-v10';
