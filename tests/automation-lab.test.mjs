import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/model-current-v10.js';
import { trialDefaults, sectorAt, workPath, checkTrial } from '../src/domain/automation-work.js';
import { trialCalendar, prepareTrial, compareTrial } from '../src/domain/automation-lab.js';
import { surplus } from '../src/domain/automation-finance.js';
import { comparisonConfigs } from '../src/shared/scenario-labels.js';

const c = DEFAULT_CONFIG;
const settings = { ...trialDefaults(c), schedule: 'custom', prices: 'cost', inflation: -1,
  privateCap: 100, publicCap: 10, pace: 10, redeploy: 0, tax: 50, operation: 8, investment: 12 };
// Same round-off allowance as the Treasury when the stress case reaches 14–15 digits.
const near = (a, b, tol = .02) => assert.ok(Math.abs(a - b) <= Math.max(tol, 64 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b))), `${a} ≠ ${b}`);

test('Altas, espera, vencimiento y retirada del último tramo. Salario y producto independientes', () => {
  const s = { ...settings, redeploy: 50, wait: 1, duration: 2, wage: 70 };
  const q = [];
  assert.equal(sectorAt(q, 2027, .4, s).waiting, .2);
  const a = sectorAt(q, 2028, .4, s);
  near(a.hired, .2, 1e-10);
  near(a.payroll, .74, 1e-10);
  near(a.human, .8, 1e-10);
  assert.equal(sectorAt(q, 2029, .6, s).hired, .2);
  assert.equal(sectorAt(q, 2030, .4, s).expired, .2);
  assert.equal(sectorAt(q, 2031, 0, s).employed, 1);
  assert.equal(q.length, 0);
});

test('El volumen de demanda se especifica aparte y el IPC previo conserva el año de entrada', () => {
  const s = { ...settings, start: 2034, prices: 'demand', demand: 8 };
  const calendar = trialCalendar(c, s);
  assert.equal(calendar.priorYearInflationRates[2033], c.inflationRate);
  assert.equal(calendar.volume[2034], .92);
  assert.equal(calendar.volume[2035], .92);
  assert.equal(trialCalendar(c, settings).volume[2034], undefined);
  assert.throws(() => checkTrial({ ...s, demand: 0 }), /volumen/);
  assert.throws(() => checkTrial({ ...s, tax: NaN }), /intervalo/);
  assert.throws(() => validateConfig({ inflationRate: -.01 }));
  assert.throws(() => prepareTrial({ ...c, capitalizationStyle: 'sovereign-captive' }, s), /cautiva/);
});

test('Cohortes con deflación y 100 % privado, primario, indexación y caja hasta 2070', () => {
  const config = comparisonConfigs(c).find(x => x.key === 'progressive').config;
  const before = structuredClone(config);
  const runs = prepareTrial(config, settings);
  const result = compareTrial(runs, settings);
  assert.deepEqual(config, before);
  const { rows, control } = runs;
  const [ref, nominal, indexed, gross, , net] = result.paths;
  assert.equal(result.physical.length, 45);
  assert.equal(result.physical.at(-1).privateJobs, 0);
  assert.ok(result.physical.at(-1).publicJobs > 0);
  assert.ok(result.physical.at(-1).publicCost > 0);
  assert.ok(result.physical.at(-1).fund > 0);
  assert.equal(indexed.years[1].adjustment, 0);
  assert.ok(indexed.years[2].adjustment < 0);
  near(indexed.years[1].inherited, nominal.years[1].inherited);
  near(rows[2].pensionNominalRevaluation, 0, 1e-10);
  near(rows[2].priceIndex, .99 ** 2, 1e-10);
  near(rows[2].riskPremium.anchorNominalRate, (1 + c.realInterestRate) * .99 - 1, 1e-10);
  assert.throws(() => workPath(control, config, { ...settings, publicCap: 100 }), /sin base salarial/i);
  // The ordinary model has no floor. Test that exact counterfactual, independently of the trial defaults.
  const none = compareTrial(runs, { ...settings, tax: 0, indexing: 0, floorEnabled: false });
  for (const [i, p] of result.physical.entries()) {
    const row = rows[i], base = nominal.years[i];
    near(p.privateJobs + p.publicJobs, row.workingPersons);
    near(p.publicPay + p.privatePay, row.revenueDrivers.compensationNominal / row.priceIndex);
    near(p.net, p.change - p.alreadyTaxed - p.investment - p.operating);
    near(p.gap, ref.years[i].primary - base.primary);
    near(net.years[i].tax, Math.max(0, p.net) * .5);
    near(gross.years[i].tax, p.machine * .5);
    near(none.paths.at(-1).years[i].debt, row.debt, 1);
    if (p.net > 0) near(p.restore * p.net / 100, Math.max(0, p.gap));
    else assert.equal(p.restore, null);
    for (const [k, path] of result.paths.entries()) {
      const r = path.years[i];
      near(r.primary, (k === 0 ? ref.years[i] : base).primary + r.tax);
      near(r.state, r.primary - r.interest);
      if (!i) continue;
      const prev = path.years[i - 1];
      near(r.nominal, prev.nominal + p.price * (r.adjustment + r.issue - r.due - r.buyback), .2);
      near(r.debt - r.cash, (prev.debt - prev.cash) / .99 + r.adjustment - r.state, .2);
    }
  }
  const negative = surplus(rows[5], control[5], { ...settings, operation: 100, investment: 100 });
  assert.ok(negative.net < 0);
  assert.equal(negative.full, null);
});
