// Where a system breaks, what breaks, why and how it affects (1.95; the author, 27/11/2026). Since 1.96 «Cómo
// afecta» says first what is in the accounts, and a rescue only when the reader asked for it, saying it is not in
// the accounts. The figures are the engine's and the verdict's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { sustainabilityLight } from '../src/domain/sustainability-light.js';
import { riskPathOf } from '../src/views/risk-strip.js';
import { payablePensionAnnual, promisedPensionAnnual } from '../src/shared/payable-pension.js';
import { breakStory, breakGloss } from '../src/domain/break-story.js';
import { hotRules, hotAttrs } from '../src/domain/hot-cells.js';

const storyOf = config => {
  const result = simulate(config);
  const verdict = computeVerdict(result, { config });
  const light = sustainabilityLight(verdict, riskPathOf(verdict));
  return { result, verdict, light, story: breakStory({ verdict, light, result, config }) };
};
const flat = text => text.replace(/\s/g, ' ');
const base = validateConfig(DEFAULT_CONFIG);

test('a debt break with today\'s rules: what the accounts show, and no rescue nobody asked for', () => {
  const { result, light, story } = storyOf(base);
  assert.match(story.what, /cuentas del Estado/);
  // 2.2.0 (Mesa 006): the break is told with the interest per 100 of revenue and the debt in years of revenue.
  assert.match(flat(story.why), new RegExp(`^En ${light.breakYear} los intereses se llevan [\\d,]+ € de cada 100 € que entran, por encima de 9, y la deuda equivale a [\\d,]+ años de ingresos y sigue subiendo`));
  const row = result.years.find(r => r.year === light.breakYear), last = result.years.at(-1);
  assert.match(flat(story.effect), /^Las cifras siguen pagando la pensión prometida\./);
  assert.ok(flat(story.effect).includes(`déficit del ${(-row.stateBalanceGDP).toFixed(1).replace('.', ',')} % del PIB, por encima del 3 %`));
  assert.ok(flat(story.effect).includes(`la deuda es el ${Math.round(last.debtGDP)} % del PIB`));
  assert.match(story.effect, /«Calendario»/);
  assert.doesNotMatch(story.effect, /rescate en \d{4}/);
});

test('a rescue only when the reader asks for it, and it says it is not in the accounts', () => {
  const config = validateConfig({ ...base, narrativeMilestones: 1 });
  const { result, verdict, story } = storyOf(config);
  assert.match(story.effect, new RegExp(`Como pediste contar el rescate, el simulador supone un rescate en ${verdict.bailoutYear}`));
  assert.match(story.effect, /no están en las cuentas/);
  const year = Number(story.effect.match(/En (\d{4}), \d/)[1]), row = result.years.find(r => r.year === year);
  assert.ok(flat(story.effect).includes(`${Math.round(payablePensionAnnual(row, verdict, config, result.years) / 12)} €/mes en vez de ${Math.round(row.averagePensionAnnual / 12)} €/mes`));
});

test('the reader\'s own cut is paid in the accounts; the promised pension is the one before it', () => {
  const config = validateConfig({ ...base, paymentAdjustments: [{ year: 2040, publicPensionCut: 0.1, otherSpendingCut: 0 }] });
  const { result, story } = storyOf(config);
  const row = result.years.find(r => r.year === 2045);
  assert.ok(Math.abs(promisedPensionAnnual(row) * 0.9 - row.averagePensionAnnual) / row.averagePensionAnnual < 0.01, 'paid ≈ 90 % of promised');
  if (story) assert.match(story.effect, /tu recorte del 10 %/);
});

test('la interrupción total del pago público y la reanudación se fechan sin cambiar el veredicto', () => {
  const config = validateConfig({ ...base, paymentAdjustments: [
    {year: 2030, publicPensionCut: 1, otherSpendingCut: 0},
    {year: 2031, publicPensionCut: 0, otherSpendingCut: 0}
  ] });
  const { story, light, result } = storyOf(config);
  assert.equal(light.breakYear, 2030);
  assert.match(story.what, /2030.*cobrada es cero/);
  assert.match(story.effect, /2030 se suspende.*2031 se paga/);
  assert.match(breakGloss({ light, config, result }), /2030.*cero/);
});

test('a pension break names the floor; the ILO only for its 40 %; nothing when it holds', () => {
  // On the Ageing Report path, where the pension falls under 70 % of the wage before the debt breaks; with Spain's
  // productivity, the default since 1.98, the debt breaks first (2042).
  const { story } = storyOf(validateConfig({ ...DEFAULT_CONFIG, pensionAdequacyFloor: 0.7, productivityHistoric: 0 }));
  assert.match(story.what, /suficiencia de las pensiones/);
  assert.match(story.why, /de este escenario es el 70 %/);
  assert.doesNotMatch(story.why, /OIT/);
  assert.equal(breakStory({ light: { state: 'holds' } }), null);
});

test('figures outside a limit are red, with the reason: the reader\'s limits and the 3 % deficit', () => {
  const rules = hotRules({ maxDebtGDP: 100, maxPensionGapGDP: 2, minReplacementRate: 50 });
  assert.match(hotAttrs(rules, 'debtGDP', 116), /is-hot.*100 % del PIB/);
  assert.equal(hotAttrs(rules, 'debtGDP', 90), '');
  assert.match(hotAttrs(rules, 'deficitGDP', 3.4), /reglas fiscales europeas/);
  assert.equal(hotAttrs(rules, 'deficitGDP', 2.9), '');
  assert.match(hotAttrs(rules, 'replacementPct', 45), /is-hot/);
  assert.match(hotAttrs(rules, 'financingNeedsGDP', 16.5), /15,95/);
});
