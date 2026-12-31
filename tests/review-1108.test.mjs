// 1.108 (the author's live review of 1.107): a high inherited debt that falls is a warning, not a break; the seed
// accounts pay a collective fund's fee; the console's columns, glyphs and notes read at a glance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { comparisonConfigs, selectSystemPatch, FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';
import { describeRiskPath, riskVariablesFromEngine } from '../src/shared/sovereign-risk.js';
import { describeCashStress } from '../src/shared/cash-stress.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { sustainabilityLight } from '../src/domain/sustainability-light.js';
import { riskPathOf } from '../src/views/risk-strip.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = validateConfig(DEFAULT_CONFIG);

test('the 1985 experiment: its falling inherited debt does not break it in 2027; it is told as inherited', () => {
  const entry = comparisonConfigs(base, { includeRetro1985: true }).find(e => e.key === 'retro1985');
  const result = simulate(validateConfig(entry.config));
  const verdict = computeVerdict(result, { config: result.config });
  const light = sustainabilityLight(verdict, riskPathOf(verdict));
  assert.ok(light.breakYear == null || light.breakYear > 2050, `no break while the debt falls (${light.breakYear})`);
  // 2.2.0: the interest is above 9 per 100 from the start, but the debt in years of revenue falls until 2050.
  assert.equal(verdict.inheritedFallingYear, 2028);
  assert.doesNotMatch(light.why, /se dispara/);
  assert.match(light.why + verdict.sentence, /pero la deuda, en años de ingresos, baja/);
  // A high year with a falling debt and a stabilising primary balance does not count towards the run.
  const path = describeRiskPath(result.years).path;
  for (const p of path.filter(x => x.inheritedFalling)) {
    assert.ok(p.level === 'high' && p.vars.debtChange <= 0 && p.vars.primaryBalance >= p.vars.stabilisingPrimaryBalance);
    assert.equal(p.highRun, 0, `${p.year}`);
  }
  // Its transition entered tension before 2026, and the console says when.
  assert.equal(describeCashStress(result.historicalYears).firstSustainedHighYear, 1985);
});

test('the classic systems break within a year of the S0 verdict the cash rule replaced (2.2.0, Mesa 006)', () => {
  // S0 gave payg 2042, ndc 2045, progressive 2040 and mixedGradual 2040 (the calibration of 2.2.0, with Spain's
  // stagnation, the default then). PL-4.0: S0 is no longer shown; the years it gave are kept here as the reference.
  const expected = { payg: 2043, ndc: 2044, progressive: 2040, mixedGradual: 2040 };
  const european = { payg: 2042, ndc: 2045, progressive: 2040, mixedGradual: 2040 };
  const entries = comparisonConfigs(validateConfig({ ...base, productivityHistoric: 1 }), { includeMixedGradual: true });
  for (const [key, year] of Object.entries(expected)) {
    const config = validateConfig(entries.find(e => e.key === key).config);
    const verdict = computeVerdict(simulate(config), { config });
    assert.equal(sustainabilityLight(verdict, riskPathOf(verdict)).breakYear, year, key);
    assert.equal(verdict.europeanRuleYear, undefined, `${key}: S0 is not presented as a rule any more`);
    assert.ok(Math.abs(year - european[key]) <= 1, `${key}: within a year`);
  }
});

test('in the common world of the 3.0-a the classic systems break later', () => {
  const expected = { payg: 2049, ndc: 2054, progressive: 2043, mixedGradual: 2043 };
  const entries = comparisonConfigs(base, { includeMixedGradual: true });
  for (const [key, cash] of Object.entries(expected)) {
    const config = validateConfig(entries.find(e => e.key === key).config);
    const verdict = computeVerdict(simulate(config), { config });
    assert.equal(sustainabilityLight(verdict, riskPathOf(verdict)).breakYear, cash, key);
  }
});

test('PL-4.0: the console opens with the actuary\'s measures: % of GDP, the contributory gap, the European framework and the ILO', () => {
  const page = read('src/pages/consola.js');
  assert.match(page, /pct\(shownFundGDP\(row\), shownFundGDP\(row\) < 10 \? 1 : 0\)/);
  for (const id of ['pensionGDP', 'contribGDP', 'gapBefore', 'gapAfter', 'debtGDP', 'deficitGDP', 'ratio', 'workersPer', 'pension', 'interest100'])
    assert.match(page, new RegExp(`id: '${id}'[^\\n]*on: true`), id);
  assert.match(page, /Brecha contributiva \$\{year\}/);
  assert.match(page, /Salvaguarda de deuda UE/);
  assert.match(page, /Cláusula de 2023 y MEI/);
  assert.match(page, /OIT \$\{num\(ILO_REPLACEMENT_FLOOR \* 100\)\} %/);
  assert.doesNotMatch(page.replace('De Demarquía Lab: ${result.otherLab}', ''), /\bdividend|Demarqu|\bcestas?\b|Regla europea \(con PIB\)/i);
  assert.match(read('consola.html'), /<details class="cx-cols" data-cx-cols>/);
  assert.match(page, /notesBox\.querySelector\('ul'\)\.innerHTML = notes\.map/);
  assert.match(read('consola.html'), /<details class="cx-notes" data-cx-notes hidden><summary>/);
});
