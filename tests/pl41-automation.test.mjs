import test from 'node:test';
import assert from 'node:assert/strict';
import { automationAt } from '../src/automation-scenario.js';
import { automationLevelsAt, automationMaxima, editableAutomationSchedule } from '../src/automation-schedule.js';
import { describeAutomationParadigmEffect, cohortCapitalizationReturns } from '../src/progressive-transition.js';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig, STATE_VERSION, CALIBRATION_ID } from '../src/shared/default-config.js';
import { encodeScenarioHash, decodeScenarioHash, linkTooLong } from '../src/shared/share-link.js';
import { scenarioFile, seriesFileText } from '../src/shared/export-files.js';
import { exportStamp } from '../src/shared/citation.js';
import { buildModelsXlsxBytes, parseImportedModelFile } from '../src/shared/excel-models-io.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, a + ' ≠ ' + b);
const plan = () => editableAutomationSchedule(DEFAULT_CONFIG);
const asConfig = schedule => validateConfig({ automationSchedule: schedule });
const bytes = s => new TextEncoder().encode(s);

test('IA, robots y Administración avanzan por separado y aplican la aceleración al paso anterior', () => {
  const schedule = plan();
  schedule.continuous.ai = { start: 2030, step: .04, acceleration: .25, cap: .2 };
  schedule.continuous.robots = { start: 2032, step: .03, acceleration: 0, cap: .07 };
  schedule.continuous.admin = { start: 2028, step: .1, acceleration: .5, cap: .4 };
  const c = asConfig(schedule);
  for (const [year, ai, robots, admin] of [
    [2026, 0, 0, 0], [2028, 0, 0, .1], [2029, 0, 0, .25], [2030, .04, 0, .4],
    [2031, .09, 0, .4], [2032, .1525, .03, .4], [2033, .2, .06, .4], [2070, .2, .07, .4]
  ]) {
    const tech = automationAt(year, c);
    near(tech.aiShare, ai); near(tech.robotShare, robots); near(tech.automatedShare, ai + robots);
    const effect = describeAutomationParadigmEffect(year, c, tech);
    near(effect.effectiveAdminShare, admin);
    assert.equal(effect.publicAdminAutomatedPosts, Math.round(admin * 3043024));
    assert.equal(effect.fiscalSpendingDelta + effect.cap1NetSavings + effect.cap2InvisibleSavings, 0);
  }
  assert.equal(automationAt(2030, c).progress, .04);
});

test('los hitos reemplazan la senda continua: una base común de interpolación conserva el total de horas', () => {
  const schedule = plan();
  schedule.mode = 'milestones';
  schedule.continuous.ai = { start: 2027, step: .99, acceleration: 12, cap: 1 };
  schedule.points = [{ year: 2031, ai: .8, robots: .2, admin: .05 }, { year: 2035, ai: .1, robots: .9, admin: .75 }];
  const smooth = asConfig(schedule);
  assert.equal(automationAt(2030, smooth).automatedShare, 0);
  for (let year = 2031; year <= 2070; year++) {
    const levels = automationLevelsAt(year, smooth);
    assert.ok(levels.ai + levels.robots <= 1);
    near(levels.ai + levels.robots, 1);
  }
  const atQuarter = automationLevelsAt(2032, smooth);
  near(atQuarter.ai, .8 + .15625 * (.1 - .8));
  near(atQuarter.admin, .05 + .15625 * (.75 - .05));
  schedule.interpolation = 'step';
  const step = asConfig(schedule);
  assert.equal(automationAt(2034, step).aiShare, .8);
  assert.equal(automationAt(2035, step).aiShare, .1);
  assert.equal(automationAt(2070, step).robotShare, .9);
  assert.deepEqual(automationMaxima(step), { ai: .8, robots: .9, admin: .75, combined: 1 });
  assert.equal(automationAt(2032, smooth).aiShare, atQuarter.ai);
});

test('los controles heredados y la regla de productividad conservan su rampa; se puede importar ese escenario', async () => {
  const existing = { ...DEFAULT_CONFIG, aiAutomationShare: .24, robotAutomationShare: .12, publicAdminAutomationShare: .32, automationTargetYear: 2034, automationOutputRule: 0 };
  delete existing.automationSchedule;
  const file = { version: 48, calibration: CALIBRATION_ID, config: existing };
  const { config } = await parseImportedModelFile(bytes(JSON.stringify(file)), 'v48.json');
  assert.equal(config.automationSchedule, null);
  const draft = editableAutomationSchedule(config);
  for (let year = 2026; year <= 2070; year++) {
    const old = automationAt(year, config);
    const progress = Math.max(0, Math.min(1, (year - 2026) / 8));
    assert.equal(old.aiShare, .24 * progress); assert.equal(old.robotShare, .12 * progress);
    assert.equal(describeAutomationParadigmEffect(year, config, old).effectiveAdminShare, .32 * progress);
    const firstEdit = automationLevelsAt(year, { automationSchedule: draft });
    near(firstEdit.ai, old.aiShare); near(firstEdit.robots, old.robotShare); near(firstEdit.admin, .32 * progress);
  }
});

test('validación común de la agenda en la consola y en las importaciones', () => {
  for (const mutate of [
    p => { p.continuous.ai.cap = .8; p.continuous.robots.cap = .21; },
    p => { p.points[0].robots = .6; p.points[0].ai = .5; },
    p => { p.points.push({ ...p.points[0] }); }, p => { p.points[0].year = 2026; },
    p => { p.points[0].admin = 1.01; }, p => { p.points[0].ai = NaN; },
    p => { p.interpolation = 'lineal'; }, p => { p.mode = 'ambos'; },
    p => { p.continuous.admin.acceleration = -.1; }, p => { p.continuous.admin.step = Infinity; },
    p => { p.points = []; }, p => { p.points = Array(3); },
    p => { Object.defineProperty(p.points[0], 'admin', { get() { assert.fail('se ejecutó un accesor'); } }); }
  ]) {
    const schedule = plan(); mutate(schedule);
    assert.throws(() => asConfig(schedule), e => e instanceof RangeError || e instanceof TypeError);
  }
  const schedule = plan();
  schedule.continuous.ai = { start: 2027, step: 1, acceleration: 0, cap: 1 };
  assert.throws(() => validateConfig({ automationSchedule: schedule, automationRedeployment: 0 }), /hora de trabajo pagada/);
  schedule.mode = 'milestones';
  assert.doesNotThrow(() => validateConfig({ automationSchedule: schedule, automationRedeployment: 0 }));
});

test('sin horas privadas no hay ingreso, prima ni dividendo y se conserva el ahorro público', () => {
  const idle = { publicAdminAutomationShare: .4, automationProductivityGain: .2 };
  for (const automationOutputRule of [0, 1]) for (const automationRegime of ['robot-tax-payg', 'capital-boom-dividend']) {
    for (const automationSchedule of [null, editableAutomationSchedule(idle)]) {
      const config = validateConfig({ ...idle, automationOutputRule, automationRegime, automationSchedule });
      const tech = automationAt(2030, config);
      const effect = describeAutomationParadigmEffect(2030, config, tech);
      assert.equal(effect.progress, automationSchedule ? 0 : 1);
      assert.equal(effect.effectiveAdminShare, .4);
      assert.ok(effect.cap1NetSavings > 0);
      assert.equal(effect.citizenDividendMonthly, 0);
      assert.equal(effect.citizenDividendEffectiveMonthly, 0);
      assert.equal(effect.fiscalRevenueDelta, 0);
      assert.equal(effect.aiCapitalReturnBoost, 0);
      assert.equal(cohortCapitalizationReturns({ year: 2030, config }).aiCapitalReturnBoost, 0);
      if (automationOutputRule === 1) assert.equal(tech.outputFactor, 1);
      else if (!automationSchedule) assert.equal(tech.productivityFactor, 1.2);
    }
  }
});

test('la misma actividad anual tiene las mismas rentas con distintos techos, hitos y rampa inicial', () => {
  const patch = { aiAutomationShare: .2, automationTargetYear: 2030, automationProductivityGain: .2 };
  const draft = editableAutomationSchedule(patch);
  const raised = structuredClone(draft);
  raised.continuous.ai.cap = .8;
  const steps = { ...draft, mode: 'milestones', interpolation: 'step' };
  const later = { ...steps, points: [...steps.points, { year: 2060, ai: .8, robots: 0, admin: 0 }] };
  for (const automationSchedule of [null, draft, raised, steps, later]) {
    const config = validateConfig({ ...patch, automationSchedule, automationRegime: 'capital-boom-dividend' });
    const tech = automationAt(2030, config);
    const effect = describeAutomationParadigmEffect(2030, config, tech);
    near(tech.automatedShare, .2);
    near(effect.robotRevenueBoost / 1e9, .2 * (18 + 24 * .2));
    near(effect.aiCapitalReturnBoost, .2 * (.022 + .2 * .45 * .032));
    assert.equal(effect.citizenDividendMonthly, 0);
    assert.equal(cohortCapitalizationReturns({ year: 2030, config }).aiCapitalReturnBoost, effect.aiCapitalReturnBoost);
    const taxed = describeAutomationParadigmEffect(2030, { ...config, automationRegime: 'robot-tax-payg' }, tech);
    near(taxed.fiscalRevenueDelta / 1e9, .2 * .2 * 22);
  }
  for (const automationOutputRule of [0, 1]) {
    const at = (automationSchedule, year) => automationAt(year, { ...patch, automationSchedule, automationOutputRule });
    for (let year = 2026; year < 2060; year++) assert.deepEqual(at(steps, year), at(later, year));
    for (let year = 2026; year <= 2030; year++) assert.deepEqual(at(draft, year), at(raised, year));
  }
  const full = validateConfig({ ...patch, aiAutomationShare: .6, robotAutomationShare: .4, automationRegime: 'capital-boom-dividend' });
  const result = describeAutomationParadigmEffect(2030, full);
  assert.equal(result.citizenDividendMonthly, 0);
  near(result.fiscalRevenueDelta / 1e9, 18 + .2 * 24);
  near(result.aiCapitalReturnBoost, .022 + .2 * .45 * .032);
});

test('un hito por escalón en 2060 deja intactas todas las filas anteriores, incluida la cartera', () => {
  const steps = { ...plan(), mode: 'milestones', interpolation: 'step', points: [{ year: 2030, ai: .2, robots: 0, admin: 0 }] };
  const run = automationSchedule => simulate(validateConfig({ system: 'mixed', automationSchedule,
    automationRegime: 'capital-boom-dividend', automationProductivityGain: .2 })).years;
  const before = run(steps);
  const after = run({ ...steps, points: [...steps.points, { year: 2060, ai: .8, robots: 0, admin: 0 }] });
  for (const [i, row] of before.entries()) {
    if (row.year < 2060) assert.deepEqual(after[i], row, String(row.year));
    if (row.year === 2060) {
      assert.equal(row.futureScenario.automatedShare, .2);
      assert.equal(after[i].futureScenario.automatedShare, .8);
      assert.notEqual(after[i].gdp, row.gdp);
    }
  }
});

test('el ahorro del sector público se contabiliza sin automatización privada; las rentas de los fondos usan la senda real', () => {
  const schedule = plan();
  schedule.mode = 'milestones';
  schedule.points = [{ year: 2030, ai: 0, robots: 0, admin: .4 }];
  const config = asConfig(schedule);
  const row = simulate(config).years.find(r => r.year === 2030);
  const a = row.futureScenario;
  assert.equal(a.automatedShare, 0); assert.equal(a.progress, 0);
  assert.equal(a.publicAdminAutomatedPosts, Math.round(.4 * 3043024));
  assert.equal(a.fiscalSpendingDelta, -a.publicAdminAutomatedPosts * 22800 - .4 * 8.5e9);
  schedule.points.push({ year: 2040, ai: .8, robots: 0, admin: 0 });
  const owners = validateConfig({ automationSchedule: schedule, automationRegime: 'capital-boom-dividend', automationProductivityGain: .2 });
  for (const year of [2027, 2030, 2035, 2040]) {
    const tech = automationAt(year, owners);
    const fiscal = describeAutomationParadigmEffect(year, owners, tech);
    assert.equal(fiscal.citizenDividendMonthly, 0);
    assert.equal(fiscal.citizenDividendEffectiveMonthly, 0);
    assert.deepEqual(describeAutomationParadigmEffect(year, owners), fiscal);
    const returns = cohortCapitalizationReturns({ year, config: owners });
    assert.equal(returns.aiCapitalReturnBoost, fiscal.aiCapitalReturnBoost);
    if (year <= 2030) assert.equal(fiscal.aiCapitalReturnBoost, 0);
    if (year > 2030) assert.ok(fiscal.aiCapitalReturnBoost > 0);
  }
});

test('los dos borradores y el modo activo viajan por enlace, JSON, CSV y Excel sin pérdida de precisión', async () => {
  assert.equal(STATE_VERSION, 55);
  const schedule = plan();
  schedule.continuous.ai.step = .0378912345678;
  schedule.mode = 'milestones';
  schedule.points = [{ year: 2035, ai: .12345678901234, robots: .432156789, admin: .745 }];
  const config = asConfig(schedule);
  const state = { config, selectedYear: 2045 };
  const stamp = exportStamp(config, { origin: 'https://demarquia.org/pensioneslab' });
  assert.deepEqual(decodeScenarioHash(stamp.link, DEFAULT_CONFIG, validateConfig).config.automationSchedule, schedule);
  const sources = [
    ['escenario.json', bytes(JSON.stringify(scenarioFile(state, stamp)))],
    ['series.csv', bytes(seriesFileText([], config, stamp))],
    ['escenario.xlsx', buildModelsXlsxBytes({ state })]
  ];
  for (const [name, payload] of sources) {
    const restored = await parseImportedModelFile(payload, name, DEFAULT_CONFIG);
    assert.deepEqual(restored.config.automationSchedule, schedule, name);
  }
  schedule.points = Array.from({ length: 44 }, (_, i) => ({ year: 2027 + i, ai: .123456789012345, robots: .56432198754321, admin: .8765432198765 }));
  const large = validateConfig({ automationSchedule: schedule, paymentAdjustments: schedule.points.map(p => ({ year: p.year, publicPensionCut: .0123, otherSpendingCut: .0234 })) });
  const hash = encodeScenarioHash(large, DEFAULT_CONFIG);
  assert.ok(linkTooLong(hash));
  const csv = seriesFileText([], large, exportStamp(large, { origin: 'https://demarquia.org/pensioneslab' }));
  assert.deepEqual((await parseImportedModelFile(bytes(csv), 'series.csv')).config.automationSchedule, schedule);
});
