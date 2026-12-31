// 3.0-c (Mesa 007 §1.5; Pep, 4/12/2026) · The physical rule of automation: per hour of work before automation,
// OutputFactor = (1 − a) + a·(1 + g) + a·r·(1 − w) = 1 + a·g + a·r·(1 − w). The figures below are worked by hand from
// that formula, not read back from the engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { automationAt, AUTOMATION_DEFAULTS } from '../src/automation-scenario.js';
import { describeAutomationParadigmEffect, AI_WAVE_WORLD } from '../src/progressive-transition.js';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig, STATE_VERSION } from '../src/shared/default-config.js';
import { configForStateVersion, linkSettingsForStateVersion } from '../src/risk-state-migration.js';

const near = (actual, expected, tolerance = 1e-12) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no es ${expected}`);
const at2040 = patch => automationAt(2040, { automationTargetYear: 2040, ...patch });

test('the formula of the closure, by hand: 1 + a·g + a·r·(1 − w)', () => {
  assert.equal(AUTOMATION_DEFAULTS.automationOutputRule, 1);
  // 30 % of the hours, machines that make three times the post (g = 2), everybody redeployed: 1 + 0,6 + 0,3.
  near(at2040({ aiAutomationShare: .3, automationProductivityGain: 2, automationRedeployment: 1 }).outputFactor, 1.9);
  // Nobody redeployed: 1 + a·g. Never below it.
  near(at2040({ aiAutomationShare: .3, automationProductivityGain: 2, automationRedeployment: 0 }).outputFactor, 1.6);
  // Half redeployed, with a 20 % loss: 1 + 0,6 + 0,3 × 0,5 × 0,8.
  near(at2040({ aiAutomationShare: .3, automationProductivityGain: 2, automationRedeployment: .5, reemploymentWageLoss: .2 }).outputFactor, 1.72);
  // No gain and nobody redeployed: the machines make what the posts made. The country makes the same.
  near(at2040({ robotAutomationShare: .4, automationRedeployment: 0 }).outputFactor, 1);
  // IA and robots add their hours: a = 0,25; g = 1; r = 1 ⇒ 1 + 0,25 + 0,25.
  near(at2040({ aiAutomationShare: .15, robotAutomationShare: .1, automationProductivityGain: 1 }).outputFactor, 1.5);
  // Half way to the target year, half the hours: a = 0,15 ⇒ 1 + 0,3 + 0,15.
  near(automationAt(2033, { aiAutomationShare: .3, automationProductivityGain: 2, automationTargetYear: 2040 }).outputFactor, 1.45);
});

test('without automated hours the gain does nothing, and the opening is never touched', () => {
  const idle = at2040({ automationProductivityGain: 3 });
  near(idle.outputFactor, 1); near(idle.productivityFactor, 1); near(idle.wageFactor, 1);
  const opening = automationAt(2026, { aiAutomationShare: .5, automationProductivityGain: 3, automationTargetYear: 2040 });
  near(opening.outputFactor, 1); assert.equal(opening.automatedShare, 0);
});

test('paid hours, pay and what a paid hour makes', () => {
  const point = at2040({ aiAutomationShare: .3, automationProductivityGain: 2, automationRedeployment: .5, reemploymentWageLoss: .2, automationWagePassThrough: .5 });
  near(point.paidWorkShare, .85);
  near(point.humanOutput, .7 + .15 * .8);
  near(point.machineOutput, .9);
  near(point.productivityFactor, .82 / .85);
  // The pay of an hour follows the gain of the whole economy (a·g = 0,6) by the pass-through.
  near(point.wageBeforeReemploymentFactor, 1.3);
  near(point.wageFactor, 1.3 * .82 / .85);
});

test('each regime keeps its factor on the machines, and the scale moves only what the regime adds', () => {
  const tech = at2040({ aiAutomationShare: .3, automationProductivityGain: 2, automationRedeployment: 0 });
  const of = (regime, extra = {}) => describeAutomationParadigmEffect(2040, { automationRegime: regime, automationTargetYear: 2040, ...extra }, tech).autonomousGdpMultiplier * tech.productivityFactor * tech.paidWorkShare;
  near(of('status-quo-payroll'), 1.6);
  near(of('robot-tax-payg'), .7 + .9 * .75);
  near(of('capital-boom-dividend'), .7 + .9 * 1.08);
  near(of('robot-tax-payg', { paradigmOutputScale: 0 }), 1.6);
  near(of('capital-boom-dividend', { paradigmOutputScale: .5 }), 1.6 + .5 * (.7 + .9 * 1.08 - 1.6));
});

test('in the engine the country makes what the formula says, and never less than without automation', () => {
  const run = patch => simulate(validateConfig({ ...DEFAULT_CONFIG, ...patch })).years;
  const base = run({});
  const gdp = (rows, year) => rows.find(row => row.year === year).gdp;
  // Everybody redeployed and no gain: the machines add the 20 % of the hours they do.
  const redeployed = run({ aiAutomationShare: .2, automationTargetYear: 2035 });
  // Nobody redeployed, machines that make three times the post: 1 + 0,2 × 2.
  const alone = run({ aiAutomationShare: .2, automationTargetYear: 2035, automationRedeployment: 0, automationProductivityGain: 2, automationWagePassThrough: 0 });
  for (const year of [2035, 2050, 2070]) {
    // The people at work react a little to their pay and taxes (delays, the Laffer response): within 3 %.
    near(gdp(redeployed, year) / gdp(base, year), 1.2, .036);
    near(gdp(alone, year) / gdp(base, year), 1.4, .042);
  }
  // No gain, nobody redeployed: what was made is still made (the engine's rule since 1.104, kept).
  const same = run({ aiAutomationShare: .2, automationTargetYear: 2035, automationRedeployment: 0 });
  for (const year of [2035, 2050, 2070]) assert.ok(gdp(same, year) >= gdp(base, year) * .97, `${year}: la tarta encoge`);
});

test('the gain reaches 300 % with the rule of today and stops at 50 % with the one before', () => {
  assert.equal(validateConfig({ ...DEFAULT_CONFIG, aiAutomationShare: .2, automationProductivityGain: 3 }).automationProductivityGain, 3);
  assert.throws(() => validateConfig({ ...DEFAULT_CONFIG, automationProductivityGain: 3.01 }), RangeError);
  assert.throws(() => validateConfig({ ...DEFAULT_CONFIG, automationOutputRule: 0, automationProductivityGain: .6 }), /cada hora de trabajo remunerada/);
  assert.equal(validateConfig({ ...DEFAULT_CONFIG, automationOutputRule: 0, automationProductivityGain: .5 }).automationOutputRule, 0);
  assert.throws(() => validateConfig({ ...DEFAULT_CONFIG, automationOutputRule: 2 }), RangeError);
});

test('a scenario saved with automation before state 45 keeps the rule it was saved with', () => {
  assert.ok(STATE_VERSION >= 45);
  const saved = { ...DEFAULT_CONFIG, aiAutomationShare: .3, automationRedeployment: .5, automationProductivityGain: .2 };
  delete saved.automationOutputRule;
  assert.equal(configForStateVersion(saved, 44).automationOutputRule, 0);
  assert.equal(configForStateVersion({ ...saved, aiAutomationShare: 0, automationProductivityGain: .2 }, 44).automationOutputRule, 0, 'a gain alone moved the old rule');
  // Without automation there is nothing to keep: today's default fills in.
  const plain = { ...DEFAULT_CONFIG }; delete plain.automationOutputRule;
  assert.equal(Object.hasOwn(configForStateVersion(plain, 44), 'automationOutputRule'), false);
  // From 45 the key is the reader's choice.
  assert.equal(configForStateVersion({ ...saved, automationOutputRule: 1 }, 45).automationOutputRule, 1);
  // Links carry only what differed from the defaults of their day.
  assert.equal(linkSettingsForStateVersion({ aiAutomationShare: .3 }, 44).automationOutputRule, 0);
  assert.equal(linkSettingsForStateVersion({ robotAutomationShare: .1 }).automationOutputRule, 0, 'a link without version is older than every state');
  assert.equal(Object.hasOwn(linkSettingsForStateVersion({ retirementAge: 67 }, 44), 'automationOutputRule'), false);
  assert.equal(Object.hasOwn(linkSettingsForStateVersion({ aiAutomationShare: .3 }, 45), 'automationOutputRule'), false);
  // The scenarios of the automation laboratory were written with the rule of their day.
  assert.equal(AI_WAVE_WORLD.automationOutputRule, 0);
});
