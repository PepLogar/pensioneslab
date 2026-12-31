import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_RETRO_1985 } from '../src/shared/scenario-labels.js';
import { payablePensionAnnual } from '../src/shared/payable-pension.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { SERIES_VARIABLES, seriesContext } from '../src/domain/series-dictionary.js';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} ≠ ${expected}`);
const row = (result, year) => result.years.find(r => r.year === year);
const projected = (r, v, result) => payablePensionAnnual(r, v, result.config, result.years);

test('Una revalorización nominal ya nula no pierde por segunda vez el IPC del rescate', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, contributionRate: .16, pensionRevaluationMode: 'cpi-points',
    pensionRevaluationRate: -.02, narrativeMilestones: 1, payablePensionCut: 0 });
  const result = simulate(config);
  const verdict = computeVerdict(result);
  assert.equal(verdict.bailoutYear, 2046);
  for (const r of result.years) {
    if (r.year >= 2046 && r.year <= 2049) assert.equal(r.pensionNominalRevaluation, 0);
    assert.equal(projected(r, verdict, result), r.averagePensionAnnual);
  }
  const exportAmount = SERIES_VARIABLES.find(v => v.id === 'pension_pagable_mensual').get;
  const r = row(result, 2049);
  assert.equal(exportAmount(r, seriesContext(result)), r.averagePensionAnnual / 12);
  const other = simulate({ ...config, payablePensionFreezeYears: 0 });
  for (const [i, { pensionFreezeBasis, ...before }] of result.years.entries()) {
    assert.deepEqual(before, other.years[i], String(before.year));
  }
});

test('Altas nuevas, recorte del calendario, quita y rentas privadas permanecen separados', () => {
  const step = (year, indexedNominal, indexed) => ({ year, retirees: 1, publicRetirementBenefits: 2000,
    averagePensionAnnual: 2500, fundedBenefits: 550, fundedBenefitsNoClaim: 50,
    paymentAdjustment: { policy: { publicPensionCut: .2 } },
    pensionFreezeBasis: { opening: 2026, indexed, indexedNominal } });
  // Each year, scheduled public payments are 2500 including any new awards.
  const years = [step(2027, 1.10, [1000]), step(2028, .97, [1000, 1000]), step(2029, 1.05, [1000, 1000, 500])];
  const v = { bailoutYear: 2027, restructuringYear: 2028 };
  const amount = i => payablePensionAnnual(years[i], v, { payablePensionFreezeYears: 3, payablePensionCut: .1 }, years);
  close(amount(0), 500 + .8 * (1000 / 1.10 + 1500));
  close(amount(1), 500 + .8 * .9 * (1000 / 1.10 + 1500));
  close(amount(2), 500 + .8 * .9 * (1000 / 1.10 + 1500) / 1.05);
});

test('Puntos y nocionales siguen sus propios índices, también al terminar la congelación', () => {
  const r = { year: 2027, publicRetirementBenefits: 345, averagePensionAnnual: 345, retirees: 1,
    pensionFreezeBasis: { opening: 2026, indexed: [100], indexedNominal: 1, points: [110], pointsNominal: 1.1,
      ndc: [[60], [75]], ndcFirstNominal: 1.2, ndcHalf: 1.25 } };
  const next = { ...r, year: 2028 };
  const v = { defaultYear: 2027 }, cfg = { payablePensionFreezeYears: 1, payablePensionCut: 0 };
  close(payablePensionAnnual(r, v, cfg, [r]), 100 + 100 + 50 + 50);
  close(payablePensionAnnual(next, v, cfg, [r, next]), 100 + 100 + (60 + 75) / 1.5);
});

test('El experimento de 1985 conserva los derechos anteriores a 2026 y el capital privado', () => {
  const result = simulate(validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_RETRO_1985, narrativeMilestones: 1 }));
  assert.ok(result.retro1985);
  const r = row(result, 2027);
  const basis = r.pensionFreezeBasis;
  assert.equal(basis.opening, 2026);
  assert.ok(basis.indexed[0] > 0 && r.fundedBenefits > 0);
  const paid = projected(r, { bailoutYear: 2027 }, result);
  const privateIncome = (r.fundedBenefits - (r.fundedBenefitsNoClaim ?? 0)) / r.retirees;
  assert.ok(paid < r.averagePensionAnnual && paid > privateIncome);
});
