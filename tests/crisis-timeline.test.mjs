// PL-4.2.14 · Cash stress determines the verdict, and the European reading
// controls the optional premium. No persistence or personal scenarios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { simulate } from '../src/simulation.js';
import { FLAGSHIP_RETRO_1985 } from '../src/shared/scenario-labels.js';
import { rescueYearSoFar } from '../src/shared/stress-premium.js';
import { computeVerdict, verdictFromMilestones } from '../src/domain/verdict.js';
import { breakStory } from '../src/domain/break-story.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';

const crisis = patch => validateConfig({ ...DEFAULT_CONFIG, narrativeMilestones: 1, ...patch });
const reportAt = (run, selectedYear) => buildScenarioReport({ config: run.config, selectedYear }, run);

test('el trienio distingue medidas vigentes, filas sin efecto y actuaciones posteriores', () => {
  const effect = entries => {
    const years = [2048, 2049, 2050, 2051, 2052].map(year => ({ year, ...entries[year] }));
    return breakStory({ verdict: {}, light: { state: 'breaks', failure: 'debt', breakYear: 2049 },
      result: { years }, config: DEFAULT_CONFIG }).effect;
  };
  const neutral = effect({ 2049: { paymentAdjustment: { otherSpendingReduction: 0 } },
    2050: { debtRestructuring: { originalPrincipalNominal: 0 } }, 2051: { fiscalRescue: { netRevenue: 0 } } });
  assert.match(neutral, /2049 a 2051 no hay medidas/);
  assert.doesNotMatch(neutral, /no bastan|prueba impuestos/);
  const measured = effect({ 2049: { fiscalRescue: { netRevenue: 100, policy: { year: 2048 } } },
    2050: { debtRestructuring: { originalPrincipalNominal: 100 } },
    2051: { paymentAdjustment: { otherSpendingReduction: 5 } } });
  assert.match(measured, /«Calendario» en 2049, 2050, 2051/);
});

test('la única medida llega después del trienio y los plazos del informe son los elegidos', () => {
  const run = simulate(crisis({ narrativeBailoutYears: 4, narrativeRestructuringYears: 1,
    paymentAdjustments: [{ year: 2055, publicPensionCut: 0, otherSpendingCut: .10 }] }));
  const r = reportAt(run, 2030), a = r.why.aftermath;
  assert.equal(r.verdict.breakYear, 2049);
  assert.match(r.story.effect, /2049 a 2051 no hay medidas.*primera medida con efecto se aplica en 2055/);
  assert.doesNotMatch(r.story.effect, /no bastan|prueba impuestos/);
  assert.deepEqual([a.rescueRequestYear, a.bailoutYear, a.restructuringYear], [2052, 2052, 2053]);
  const terms = r.verdictAssumptions.find(x => x.name === 'Rescate, quita e impago').value;
  assert.match(terms, /4 años.*5 años.*1 año/);
  assert.equal(a.premiumSummary, '');
});

test('el rescate por caja y el de la regla europea tienen fechas distintas y la prima termina en el ejercicio siguiente', () => {
  const run = simulate(crisis({ stressPremium: 1 }));
  const v = computeVerdict(run), r = reportAt(run, 2026);
  assert.equal(v.bailoutYear, 2050);
  assert.equal(v.premiumTimeline.grantYear, rescueYearSoFar(run.years, run.config));
  assert.deepEqual([v.premiumTimeline.firstChargeYear, v.premiumTimeline.grantYear, v.premiumTimeline.exclusionYear],
    [2051, 2051, 2052]);
  assert.deepEqual(run.years.filter(p => p.year >= 2050 && p.year <= 2052).map(p => p.riskPremium.stressPremiumRate), [0, .03, 0]);
  assert.match(v.eventSummary, /caja.*2050.*regla europea.*2051.*2052/);
  assert.ok(r.milestones.some(m => m.year === 2050 && /tensión de caja/.test(m.label)));
  assert.ok(r.milestones.some(m => m.year === 2051 && /regla europea/.test(m.label)));
  assert.ok(r.milestones.some(m => m.year === 2052 && /prima por crisis/.test(m.label)));
  assert.ok(r.accounts.some(a => a.year === 2052));
  assert.equal(r.why.aftermath.premiumSummary, v.premiumSummary);
});

test('el déficit de apertura no prueba una emisión y el tipo teórico no demuestra un recargo pagado', () => {
  const run = simulate(validateConfig({ ...DEFAULT_CONFIG, riskDebtThreshold: .6,
    paymentAdjustments: [{ year: 2027, otherSpendingCut: .20, publicPensionCut: 0 }],
    debtRestructurings: [{ year: 2027, haircut: .10, termYears: 30, nominalRate: .02, fundedSovereignShare: .15, creditorDiscountRate: .03 }] }));
  const [opening, first] = run.years;
  const { milestones } = reportAt(run, 2026);
  assert.ok(opening.stateBalanceGDP < 0 && opening.debtAdded === null && opening.cashUsed === null);
  assert.ok(milestones.some(m => m.year === 2026 && m.label.includes('La apertura no desglosa cómo se financia')));
  assert.ok(first.riskPremium.premiumRate > 0 && first.grossDebtIssuance === 0);
  assert.ok(run.years.every(p => p.riskPremiumInterestOnIssuance === 0));
  const { journey } = computeVerdict(run);
  assert.equal(journey.firstRiskPremiumQuoteYear, 2027);
  assert.equal(journey.firstRiskPremiumYear, null);
  assert.ok(milestones.some(m => m.year === 2027 && /tipo teórico/.test(m.label)));
  assert.ok(!milestones.some(m => /Primera emisión o refinanciación con recargo/.test(m.label)));
  assert.equal(journey.firstFundingYear, 2049);
  assert.equal(journey.firstFundingDecisionYear, 2049);
  assert.ok(milestones.some(m => m.year === 2049 && /deuda adicional/.test(m.label)));
  const refinance = run.years.find(p => p.debtRefinanced > 0);
  assert.equal(journey.firstRefinancingYear, refinance.year);
  assert.ok(milestones.some(m => m.year === refinance.year && /Primera refinanciación/.test(m.label)));
});

test('la retrospectiva ya liquida deuda en 2026 antes de la primera decisión de financiación', () => {
  const run = simulate(validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_RETRO_1985 }));
  const [opening] = run.years;
  assert.ok(opening.retro1985 && opening.debtAdded > 0 && opening.debtRefinanced > 0);
  assert.ok(opening.riskPremium.premiumRate > 0 && opening.riskPremiumInterestOnIssuance > 0);
  const { journey } = computeVerdict(run);
  for (const field of ['firstFundingYear', 'firstRefinancingYear', 'firstRiskPremiumQuoteYear', 'firstRiskPremiumYear']) {
    assert.equal(journey[field], opening.year, field);
  }
  assert.equal(journey.stations[0].fundingDecision, false);
  assert.equal(journey.firstFundingDecisionYear, run.years.find(p => p.year > opening.year && p.debtAdded > 1)?.year ?? null);
  const { milestones } = reportAt(run, 2070);
  for (const label of [/Primera emisión de deuda adicional/, /Primera refinanciación/, /Primera emisión o refinanciación con recargo/]) {
    const events = milestones.filter(m => label.test(m.label));
    assert.deepEqual(events.map(m => m.year), [2026]);
    assert.match(events[0].label, /desde 2026/);
  }
});

test('la prima por crisis requiere deuda emitida, incluida la refinanciada', () => {
  const run = simulate(crisis({ stressPremium: 1,
    paymentAdjustments: [{ year: 2051, otherSpendingCut: .50, publicPensionCut: 0 }],
    debtRestructurings: [{ year: 2051, haircut: .50, termYears: 30, nominalRate: .02, fundedSovereignShare: .15, creditorDiscountRate: .03 }] }));
  const p = run.years.find(r => r.year === 2051);
  assert.ok(p.riskPremium.stressPremiumRate > 0);
  assert.equal(p.grossDebtIssuance, 0);
  const { premiumTimeline: timeline } = computeVerdict(run);
  assert.equal(timeline.firstQuoteYear, 2051);
  const charged = run.years.find(r => r.riskPremium?.stressPremiumRate > 0 && r.debtAdded + r.debtRefinanced > 0);
  assert.equal(timeline.firstChargeYear, charged?.year ?? null);
  const { milestones } = reportAt(run, 2051);
  assert.ok(milestones.some(m => m.year === 2051 && /prima por crisis figura en el tipo teórico/.test(m.label)));
  assert.ok(!milestones.some(m => m.year === 2051 && /Primera aplicación de la prima/.test(m.label)));
});

test('una denegación europea o una concesión final no inventan una retirada dentro del horizonte', () => {
  const premiumTimeline = { requestYear: 2050, grantYear: null, exclusionYear: null };
  const denied = verdictFromMilestones({ premiumTimeline });
  assert.match(denied.premiumSummary, /2050 sin concesión/);
  assert.doesNotMatch(denied.premiumSummary, /se excluye/);
  const last = verdictFromMilestones({ premiumTimeline: { requestYear: 2070, grantYear: 2070, exclusionYear: null } });
  assert.match(last.premiumSummary, /2070.*fuera del periodo/);
  assert.doesNotMatch(last.premiumSummary, /2071/);
});
