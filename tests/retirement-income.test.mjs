import test from 'node:test';
import { measures } from '../src/domain/sensitivity.js';
import { longSeriesCSV } from '../src/domain/series-dictionary.js';
import { chartLines } from '../src/domain/chart-data.js';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { simulate } from '../src/simulation.js';
import { pensionToWage } from '../src/sustainability.js';
import { retirementIncome, incomeBreakdown } from '../src/domain/retirement-income.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { firstOutsideYear } from '../src/domain/consola-measures.js';
import { hotRules, hotAttrs } from '../src/domain/hot-cells.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';
import { describePensionAdequacy } from '../src/shared/crisis-narrative.js';

const limits = { maxDebtGDP: 500, maxPensionGapGDP: 30, minReplacementRate: 40 };
const flat = text => text.replace(/\s/g, ' ');

test('los importes heredados de Demarquía no se añaden a la pensión ni a su tasa', () => {
  const futureScenario = { citizenDividendMonthly: 500, citizenDividendEffectiveMonthly: 250 };
  const row = { year: 2070, averagePensionAnnual: 9000, wage: 30000, replacementRate: .3, futureScenario };
  assert.deepEqual(retirementIncome(row), { pensionMonthly: 750, pensionPct: 30 });
  assert.equal(flat(incomeBreakdown(row)), 'Pensión 750 €/mes');
  assert.match(hotAttrs(hotRules(limits), 'replacementPct', 30), /is-hot.*pensión media/i);
  assert.equal(firstOutsideYear({ years: [row] }, limits), 2070);
  assert.equal(retirementIncome(null).pensionPct, null);
  assert.equal(incomeBreakdown(null), '—');
});

test('la consola y el informe usan la pensión efectivamente abonada también en el régimen heredado de IA', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, system: 'ndc',
    automationRegime: 'capital-boom-dividend', aiAutomationShare: .2 });
  const result = simulate(config);
  const last = result.years.at(-1);
  const income = retirementIncome(last);
  assert.equal(income.pensionMonthly, last.averagePensionAnnual / 12);
  assert.equal(income.pensionPct, last.replacementRate * 100);
  assert.equal(last.futureScenario.citizenDividendEffectiveMonthly, 0);
  const report = buildScenarioReport({ config, limits, selectedYear: last.year }, result);
  const selected = report.rows.find(row => row.consulted);
  assert.equal(selected.replacementPct, income.pensionPct);
  assert.equal(selected.paidPensionMonthly, income.pensionMonthly);
  assert.equal('dividendMonthly' in selected, false);
  assert.doesNotMatch(JSON.stringify(report.facts), /dividendo|ingreso de jubilación/i);
  const chart = report.charts.find(c => c.id === 'ratio');
  assert.equal('incomePoints' in chart, false);
  assert.deepEqual(chart.variables, ['pension_sobre_salario']);
  const stricter = { ...limits, minReplacementRate: Math.ceil(income.pensionPct + 1) };
  const changed = buildScenarioReport({ config, limits: stricter, selectedYear: last.year }, result);
  assert.equal(changed.verdict.breakYear, report.verdict.breakYear);
  assert.equal(changed.verdict.state, report.verdict.state);
  assert.ok(changed.milestones.some(m => m.year === firstOutsideYear(result, stricter) && /pensión mínima de jubilación/i.test(m.label)));
});

test('con menos horas, la pensión se compara con lo que cobra una persona', () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, system: 'ndc',
    automationRegime: 'capital-boom-dividend', aiAutomationShare: .2,
    contributionRate: Number((DEFAULT_CONFIG.contributionRate + .05).toFixed(6)),
    lafferFullResponse: 1, lafferSelfFinancing: .6, pensionAdequacyFloor: .55 });
  const result = simulate(config);
  const row = result.years.find(r => r.year === 2050);
  const columns = measures(result);
  assert.ok(row.averageEarningsAnnual < row.wage);
  const records = new Map(longSeriesCSV([{ key: 'ndc', result }]).split('\n')
    .filter(line => line.startsWith('2050;')).map(line => {
      const [, , id, value] = line.split(';');
      return [id, Number(value)];
    }));
  assert.equal(records.get('salario_medio'), row.wage);
  assert.equal(records.get('salario_efectivo_anual'), row.averageEarningsAnnual);
  assert.equal(records.get('pension_media_mensual'), row.averagePensionAnnual / 12);
  assert.equal(records.has('dividendo_ciudadano_mensual'), false);
  assert.equal(records.has('ingreso_jubilacion_mensual'), false);
  assert.equal(records.get('pension_sobre_salario'), columns.pension2050);
  assert.equal(columns.pension2050, row.replacementRate * 100);
  const ownLimits = { ...limits, minReplacementRate: 55 };
  let first = null;
  for (const row of result.years) {
    const earnings = row.averageEarningsAnnual ?? row.wage;
    const expected = row.averagePensionAnnual / earnings;
    assert.ok(Math.abs(pensionToWage(row) - expected) < 1e-12, String(row.year));
    if (row.year === result.years[0].year) continue;
    if (expected < config.pensionAdequacyFloor) first ??= row.year;
  }
  assert.equal(computeVerdict(result).pensionInsufficientYear, first);
  assert.equal(firstOutsideYear(result, ownLimits), first);
});

test('las series distinguen la promesa y el pago sin sumar importes antiguos', () => {
  const point = { year: 2050, retirees: 3, wage: 40000, averageEarningsAnnual: 30000,
    averagePensionAnnual: 12000, replacementRate: .4, futureScenario: { citizenDividendEffectiveMonthly: 200 },
    paymentAdjustment: { policy: { publicPensionCut: .2 }, scheduledLegacyBenefits: 45000 } };
  const monthly = ['pension_prometida_mensual', 'pension_media_mensual'];
  const ratios = ['pension_sobre_salario'];
  const values = variables => chartLines([{ key: 'a', result: { years: [point] } }],
    { variables, systems: ['a'], from: 2050, to: 2050, view: 'native' }).lines.map(l => l.points[0][1]);
  assert.deepEqual(values(monthly), [1250, 1000]);
  assert.deepEqual(values(ratios), [40]);
});

test('el aviso de insuficiencia evita redondear un 39,97 % al mínimo del 40 %', () => {
  const result = describePensionAdequacy([{ year: 2026 }, { year: 2027, replacementRate: .3997 }]);
  assert.match(result.reason, /39,97.*40 %.*Convenio 102/);
});
