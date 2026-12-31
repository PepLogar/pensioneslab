// The console and texts batch of the adversarial review (docs/REVISION-ADVERSARIAL-2026-11-25.md, 9-22; 1.82).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { comparisonConfigs } from '../src/shared/scenario-labels.js';
import { settingActsOn } from '../src/shared/setting-systems.js';
import { payablePensionAnnual, payablePensionFactor } from '../src/shared/payable-pension.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { sustainabilityLight } from '../src/domain/sustainability-light.js';
import { squeezePatch } from '../src/domain/consola-measures.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sig = r => JSON.stringify(r.years.map(y => [y.debtGDP, y.averagePensionAnnual, y.fundedAssetsGDP]));
const run = c => simulate(validateConfig({ ...DEFAULT_CONFIG, ...c }));

test('with an extra own-account contribution, where it invests and its fee act in pay-as-you-go and notional accounts', () => {
  for (const system of ['payg', 'ndc']) {
    const base = { system, fundedExtraContribution: 0.03 };
    assert.equal(settingActsOn('capitalizationStyle', validateConfig({ ...DEFAULT_CONFIG, ...base })), true, system);
    assert.equal(settingActsOn('feeRate', validateConfig({ ...DEFAULT_CONFIG, ...base })), true, system);
    assert.equal(settingActsOn('capitalizationStyle', validateConfig({ ...DEFAULT_CONFIG, system })), false, `${system} without it`);
  }
  const b = sig(run({ system: 'payg', fundedExtraContribution: 0.03 }));
  assert.notEqual(sig(run({ system: 'payg', fundedExtraContribution: 0.03, capitalizationStyle: 'lifecycle-ap7' })), b);
  assert.notEqual(sig(run({ system: 'payg', fundedExtraContribution: 0.03, feeRate: 0.015 })), b);
});

test('the mode acts in pay-as-you-go while the 2023 brake can apply, and the common fund\'s fee acts', () => {
  const at = c => validateConfig({ ...DEFAULT_CONFIG, ...c });
  assert.equal(settingActsOn('transitionMode', at({ system: 'payg' })), true);
  assert.equal(settingActsOn('transitionMode', at({ system: 'payg', closingClause: 'off' })), false);
  assert.equal(settingActsOn('transitionMode', at({ system: 'ndc' })), false);
  const progressive = comparisonConfigs(DEFAULT_CONFIG).find(e => e.key === 'progressive').config;
  assert.equal(settingActsOn('feeRate', validateConfig(progressive)), true);
});

test('the payable pension freezes and cuts only the public part', () => {
  const funded = comparisonConfigs(DEFAULT_CONFIG).find(e => e.key === 'funded').config;
  // The rescue is told only when the reader asks for it (1.96).
  const result = simulate(validateConfig({ ...funded, narrativeMilestones: 1 }));
  const verdict = computeVerdict(result, { config: result.config });
  assert.ok(Number.isInteger(verdict.bailoutYear), 'the funded system breaks, and the rescue is told');
  const r = result.years.find(y => y.year === 2070);
  // Since 1.86 the average leaves out the fund income of those with no public pension (audit 1.85, 1).
  const counted = r.publicRetirementBenefits + r.fundedBenefits - (r.fundedBenefitsNoClaim ?? 0);
  assert.ok(Math.abs(r.averagePensionAnnual * r.retirees - counted) / counted < 1e-9);
  const factor = payablePensionFactor(2070, verdict, result.config, result.years);
  assert.ok(factor < 1);
  // Only public pensions in payment during the freeze lose the scheduled increases.
  const { indexed, opening } = r.pensionFreezeBasis;
  const paidPublic = indexed.reduce((sum, amount, i) => {
    const start = Math.max(verdict.bailoutYear, opening + i + 1);
    const end = verdict.bailoutYear + result.config.payablePensionFreezeYears - 1;
    const growth = result.years.filter(y => y.year >= start && y.year <= end)
      .reduce((a, y) => a * (1 + Math.max(0, y.pensionNominalRevaluation)), 1);
    return sum + amount / growth;
  }, r.publicRetirementBenefits - indexed.reduce((a, b) => a + b, 0));
  const expected = (paidPublic * (1 - result.config.payablePensionCut) + r.fundedBenefits - (r.fundedBenefitsNoClaim ?? 0)) / r.retirees;
  const actual = payablePensionAnnual(r, verdict, result.config, result.years);
  assert.ok(Math.abs(actual - expected) < 1e-6);
  assert.ok(actual > r.averagePensionAnnual * factor, 'the private annuity is kept');
  for (const file of ['src/pages/consola.js', 'src/domain/series-dictionary.js']) assert.match(read(file), /payablePensionAnnual\(/, file);
});

test('the financial verdict reports the three consecutive years required by the cash rule', () => {
  const result = run({ riskSustainYears: 3 });
  const verdict = computeVerdict(result, { config: result.config });
  const light = sustainabilityLight(verdict, null);
  // The internal premium assumptions do not set the financial verdict.
  assert.equal(verdict.sustainYears, 3);
  assert.equal(light.failure, 'debt');
  assert.match(light.technical, /9 € por cada 100 € de ingresos públicos tres años seguidos, con deuda creciente en años de ingresos/);
});

test('verdict and Excel texts: no «0,00 puntos», a hypothetical rescue cannot establish that the system holds, simulated history named so', () => {
  const v = read('src/domain/verdict.js');
  assert.match(v, /edge\.gap < 0\.005 \? 'menos de 0,01'/);
  assert.doesNotMatch(v, /y con él llega a 2070/);
  assert.doesNotMatch(read('src/shared/excel-models-io.js'), /'Histórico 1985-2025'/);
});

test('console boxes: another value is named, limits are the console\'s, a Calendario plan is shown in words, reset compares values', () => {
  const page = read('src/pages/consola.js');
  assert.match(page, /Otro valor \(/);
  // PL-4.0: one list again (the second group was the fifth system); a value not in it is named by optionsHtml.
  assert.match(page, /\$\('\[data-cx-system\]'\)\.innerHTML = optionsHtml\(systemOptions\(system\.options\), system\.read\(config\), String, scenarioSystemName\(config\)\)/);
  assert.match(page, /value < Number\(input\.min\) \|\| value > Number\(input\.max\)/);
  assert.match(page, /c\.format && Number\.isFinite\(c\.min\) && value < c\.min/);
  assert.match(page, /\$\('\[data-cx-reset\]'\)\.disabled = sameConfig\(config, TODAY_CONFIG\)/);
});

test('raising only a wealth or corporate tax keeps today\'s contribution rate exactly', () => {
  const patched = squeezePatch(validateConfig(DEFAULT_CONFIG), { wealthTaxMultiplier: 1, corporateSurcharge: 0.2 });
  assert.equal(patched.contributionRate, DEFAULT_CONFIG.contributionRate);
});
