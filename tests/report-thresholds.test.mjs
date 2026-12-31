// PL-4.2.9 · One real scenario, including the report's rendered tables.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { simulate } from '../src/simulation.js';
import { BASE_YEAR, DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { validateLimits } from '../src/sustainability.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { ROWS, shown } from '../src/shared/console-rows.js';
import { importLimits } from '../src/shared/import-review.js';
import { SERIES_VARIABLES } from '../src/domain/series-dictionary.js';
import * as format from '../src/shared/number-format.js';
import * as alarms from '../src/domain/hot-cells.js';

const config = validateConfig(DEFAULT_CONFIG);
const limits = validateLimits({ maxDebtGDP: 150.4, maxPensionGapGDP: 4.54, minReplacementRate: 39.97 });
const rules = alarms.hotRules(limits);
const result = simulate(config);
const report = buildScenarioReport({ config, limits, selectedYear: 2049 }, result);
const source = readFileSync(new URL('../src/pages/informe.js', import.meta.url), 'utf8');
const renderTables = report => runInNewContext(
  source.slice(source.indexOf('const esc ='), source.indexOf('const SHORT =')) +
  source.slice(source.indexOf('function whyHtml'), source.indexOf('function assumptionsHtml')) +
  '({ why: whyHtml(report), accounts: moneyHtml(report), years: yearsHtml(report) })',
  { ...format, ...alarms, report, BASE_YEAR });
const tables = renderTables(report);

test('los límites conservan su precisión desde la revisión de la copia hasta el informe y el aviso', () => {
  const values = ['150,4', '4,54', '39,97'];
  for (const [i, key] of ['debtGDP', 'gapGDP', 'replacementPct'].entries()) {
    assert.ok(importLimits(limits)[i].includes(values[i] + ' %'));
    assert.ok(report.limits[i].value.startsWith(values[i] + ' %'));
    assert.ok(rules[key].why.includes(values[i] + ' %'));
    assert.notEqual(report.limits[i].value, report.limits[i].start);
    assert.equal(alarms.hotAttrs(rules, key, rules[key].threshold), '');
  }
  assert.match(tables.years, /Tu mínimo es el 39,97 %/);
  assert.match(report.facts.at(-1)[1], /tu mínimo es 39,97 %/);
  assert.match(rules.replacementPct.why, /salario efectivo por persona/);
  assert.equal(alarms.hotNumber(rules, 'gapGDP', 4.541), '4,541');
  assert.equal(alarms.hotNumber(rules, 'debtGDP', 150.401, 0), '150,401');
  assert.equal(format.numUnderFloor(39.97, 1, [39.97, 40]), '39,97');
  assert.equal(format.numUnderFloor(39.96999, 1, [39.97, 40]), '39,96999');
});

test('la tabla del informe y el relato muestran el cruce estricto de intereses', () => {
  const row = report.rows.find(r => r.year === report.verdict.breakYear);
  assert.ok(row.interestPer100 > 9 && row.interestPer100 < 9.05);
  const text = alarms.hotNumber(rules, 'interestPer100', row.interestPer100);
  assert.ok(report.story.why.includes(text + ' €'));
  assert.ok(tables.years.includes('<td' + alarms.hotAttrs(rules, 'interestPer100', row.interestPer100) + '>' + text + '</td>'));
  assert.ok(tables.why.includes(text + ' €'));
  assert.equal(alarms.hotNumber(rules, 'interestPer100', 9.00001), '9,00001');
  assert.equal(alarms.hotAttrs(rules, 'interestPer100', 9), '');
  assert.equal(alarms.hotNumber(rules, 'deficitGDP', 3.001), '3,001');
  assert.equal(alarms.hotNumber(rules, 'financingNeedsGDP', null), '—');
});

test('la cabecera vincula la tasa a la cobrada aunque convivan Calendario y rescate', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, narrativeMilestones: 1,
    paymentAdjustments: [{ year: 2050, publicPensionCut: .2, otherSpendingCut: 0 }] });
  const result = simulate(config);
  const report = buildScenarioReport({ config, selectedYear: 2070 }, result);
  const p = report.rows.at(-1), actual = result.years.at(-1);
  assert.equal(p.paidPensionMonthly, actual.averagePensionAnnual / 12);
  assert.ok(p.pensionMonthly > p.paidPensionMonthly && p.paidPensionMonthly > p.payableMonthly);
  for (const [label, value] of [['cobrada en', p.paidPensionMonthly], ['Prometida', p.pensionMonthly], ['Pagable', p.payableMonthly]]) {
    assert.ok(report.facts.some(([k, v]) => k.includes(label) && v.startsWith(format.num(value, 2))), label);
  }
  assert.ok(report.facts.some(([k, v]) => k.includes('Superávit') && !v.startsWith('−')));
  assert.match(report.story.effect, /2049 se paga.*2050 se aplica tu recorte del 20 %/);
  const html = renderTables(report).years;
  assert.match(html, /Prometida.*Pagada.*Pagable/);
  assert.match(html, /compara la pensión media abonada/);
});

test('la explicación respeta el suelo 67,13 y las tablas distinguen una renta pequeña de cero y de un dato ausente', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, pensionAdequacyFloor: .6713 });
  const report = buildScenarioReport({ config, selectedYear: 2044 }, simulate(config));
  const rate = report.rows.find(r => r.year === 2044).replacementPct;
  assert.ok(rate > 67.1 && rate < 67.13);
  assert.equal(report.verdict.breakYear, 2044);
  for (const text of [report.verdict.why, report.why.rule, report.story.why]) assert.match(text, /67,13\s%/);
  const small = { ...report.funding[0], funded: .00151, transition: .00003 };
  const rendered = renderTables({ ...report, funding: [small, { ...small, funded: 0 }, { ...small, funded: null }] });
  assert.match(rendered.accounts, /0,002<\/td>.*0,0<\/td>.*—<\/td>/s);
  assert.ok(rendered.accounts.includes('0,00003'));
  assert.equal(alarms.hotNumber(rules, 'gapGDP', -.001), '−0,001');
});

test('la quita del calendario y el impago hipotético quedan fechados aunque no haya ruptura sostenida', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, narrativeMilestones: 1, narrativeNoRescue: 1, payablePensionCut: .0049,
    debtRestructurings: [{ year: 2051, haircut: .50, termYears: 30, nominalRate: .02, fundedSovereignShare: .15, creditorDiscountRate: .03 }] });
  const run = simulate(config);
  const v = computeVerdict(run);
  assert.equal(v.state, 'weakens');
  assert.equal(v.sustainedHighRiskYear, null);
  assert.deepEqual([v.rescueRequestYear, v.bailoutYear, v.defaultYear, v.restructuringYear], [2050, null, 2051, null]);
  assert.equal(v.journey.collapseMilestones.isSolventThrough2070, false);
  assert.ok(run.years.find(row => row.year === 2051).debtWrittenOff > 0);
  assert.deepEqual(v.appliedHaircuts, [{ year: 2051, rate: .5 }]);
  const report = buildScenarioReport({ config, selectedYear: 2051 }, run);
  for (const text of [v.sentence, report.verdict.why]) {
    assert.match(text, /quita de deuda del 50 % en 2051/);
    assert.match(text, /solicitud de rescate en 2050/);
    assert.match(text, /impago sin rescate en 2051/);
  }
  const paid = report.rows.find(row => row.year === 2051);
  assert.ok(paid.payableMonthly < paid.paidPensionMonthly);
  assert.equal(paid.paidPensionMonthly, run.years.find(r => r.year === 2051).averagePensionAnnual / 12);
  assert.ok(report.milestones.some(m => m.year === 2050 && /Solicitud/.test(m.label)));
  assert.ok(report.milestones.some(m => m.year === 2051 && /Quita aplicada/.test(m.label)));
  assert.ok(report.milestones.some(m => m.year === 2051 && /Impago/.test(m.label)));
  assert.match(renderTables(report).why, /0,49 %/);
  assert.ok(report.verdictAssumptions.some(a => /0,49 % menos/.test(a.value)));
  assert.equal(shown(ROWS.find(r => r.entry.key === 'payablePensionCut'), config), '0,49');
});

test('el tipo base conserva el diferencial de referencia y el primer recargo pequeño sigue visible', () => {
  const base = SERIES_VARIABLES.find(v => v.id === 'deuda_a_tipo_base_pct_pib');
  const added = SERIES_VARIABLES.find(v => v.id === 'bola_de_nieve_de_la_prima_pct_pib');
  const row = result.years.find(r => r.year === 2050);
  assert.equal(base.name, 'Deuda a tipo base');
  assert.match(base.definition, /diferencial de referencia/);
  assert.ok(Math.abs(base.get(row) + added.get(row) - row.debtGDP) < 1e-8);
  assert.ok(added.get(row) > 0 && added.get(row) < .05);
  assert.ok(tables.accounts.includes('>' + format.numAtThreshold(added.get(row), 1, 0) + '</td>'));
  const first = result.years.find(r => r.riskPremium?.premiumRate > 0);
  assert.ok(report.milestones.some(m => m.year === first.year && /recargo adicional/.test(m.label)));
  assert.ok(!report.milestones.some(m => /pesa más cada año/.test(m.label)));
});
