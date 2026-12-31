import { automationLevelsAt } from './automation-schedule.js';

/** Common hypothetical automation sensitivity for all pension systems.
 * Shares refer to eligible work hours/FTE, not to people dismissed or percentage
 * points of unemployment. AI and robot shares must describe disjoint work;
 * never add a robot estimate to a source's total that already includes robots.
 * With no explicit schedule, preserve the linear adoption of the original scenario.
 * The fractions, dates, productivity and wage incidence are visible assumptions,
 * not forecasts identified by an exposure study or a general-equilibrium model.
 */
export const AUTOMATION_DEFAULTS = Object.freeze({
  aiAutomationShare: 0,
  robotAutomationShare: 0,
  automationTargetYear: 2030,
  automationRedeployment: 1,
  automationProductivityGain: 0,
  automationWagePassThrough: 1,
  reemploymentWageLoss: 0,
  displacementSupportRate: .4,
  // 3.0-c: 1 = the physical rule (a machine makes 1 + g per post it takes and whoever is redeployed adds on top);
  // 0 = the rule up to 3.0-d0, kept for the scenarios saved with it.
  automationOutputRule: 1
});

const SHARE_FIELDS = Object.freeze([
  'aiAutomationShare', 'robotAutomationShare', 'automationRedeployment',
  'automationWagePassThrough', 'reemploymentWageLoss', 'displacementSupportRate'
]);

/** Factors apply to the year's eligible reference work and wage once.
 * Lost hours = automated hours minus redeployed hours. Existing retirement and
 * fertility changes belong upstream; they must not be displaced a second time.
 * The paid wage averages unaffected and redeployed hours, with the wage loss
 * applying only to the latter. Multiplying paidWorkShare by wageFactor yields
 * the payroll factor; do not deduct the wage loss again from that payroll.
 *
 * Caller accounting: paid FTE = eligible FTE * paidWorkShare; production uses
 * paid FTE * baseline output/FTE * productivityFactor. Thus this does not add
 * autonomous robot output independently of human work. It neither creates an
 * investment return nor assumes gains accrue to pension funds. Support uses
 * unredeployedShare, the chosen rate and its documented reference wage; it does
 * not compensate the separate wage reduction of workers who found new work.
 *
 * 3.0-c · The physical rule (automationOutputRule 1; Pep, 4/12/2026, Mesa 007 §1.5). The paragraph above is the rule
 * up to 3.0-d0 (automationOutputRule 0): there the gain g raised the output of every paid hour, automated or not, and
 * a redeployed worker only kept what the machine would otherwise have covered. Now, per hour of work before automation:
 *   humans not replaced    1 − a
 *   machines               a × (1 + g)      g: extra units a machine makes per post it takes (up to 3: four times)
 *   redeployed humans      a × r × (1 − w)  r: share redeployed; w: their loss of pay, read as their loss of output
 *   OutputFactor = 1 + a·g + a·r·(1 − w)    1 with a = 0; never below 1 + a·g
 * productivityFactor is then what a paid hour of human work makes (humanOutput / paidWorkShare), and the machines'
 * part travels in machineOutput for the caller to add (src/progressive-transition.js, by regime). The pay of an hour
 * follows the economy-wide gain a·g by the pass-through, as before it followed g.
 */
export function automationAt(year, config = {}, baseYear = 2026) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new TypeError('Automation configuration must be an object');
  }
  const values = { ...AUTOMATION_DEFAULTS, ...config };
  if (!Number.isInteger(year) || year < 1 || !Number.isInteger(baseYear) || baseYear < 1 ||
      !Number.isInteger(values.automationTargetYear) || values.automationTargetYear <= baseYear) {
    throw new RangeError('Automation requires integer years and a target after the opening');
  }
  for (const key of SHARE_FIELDS) {
    if (!Number.isFinite(values[key]) || values[key] < 0 || values[key] > 1) {
      throw new RangeError(`Invalid automation share: ${key}`);
    }
  }
  if (values.aiAutomationShare + values.robotAutomationShare > 1) {
    throw new RangeError('AI and robot shares cannot exceed all eligible work');
  }
  if (!Number.isFinite(values.automationProductivityGain) || values.automationProductivityGain < 0) {
    throw new RangeError('Automation productivity gain must be finite and nonnegative');
  }
  if (values.automationOutputRule !== 0 && values.automationOutputRule !== 1) {
    throw new RangeError('Invalid automation output rule: expected 0 or 1');
  }
  const physical = values.automationOutputRule === 1;

  const { progress, ai: aiShare, robots: robotShare, admin } = automationLevelsAt(year, values, baseYear);
  const automatedShare = aiShare + robotShare;
  const redeployedShare = automatedShare * values.automationRedeployment;
  const unredeployedShare = automatedShare - redeployedShare;
  const paidWorkShare = 1 - automatedShare + redeployedShare;
  const humanOutput = 1 - automatedShare + redeployedShare * (1 - values.reemploymentWageLoss);
  const machineOutput = physical ? automatedShare * (1 + values.automationProductivityGain) : 0;
  const productivityFactor = !physical ? 1 + values.automationProductivityGain * progress :
    paidWorkShare === 0 ? 0 : humanOutput / paidWorkShare;
  const wageBeforeReemploymentFactor = 1 +
    values.automationProductivityGain * values.automationWagePassThrough * (physical ? automatedShare : progress);
  const wageFactor = paidWorkShare === 0 ? 0 : wageBeforeReemploymentFactor *
    (1 - automatedShare + redeployedShare * (1 - values.reemploymentWageLoss)) / paidWorkShare;

  // Zero paid hours have no paid average wage. The facade's tighter scenario
  // bounds currently exclude this case; the pure helper still avoids NaN.
  return {
    progress, aiShare, robotShare, automatedShare, redeployedShare, unredeployedShare,
    ...(values.automationSchedule ? { adminShare: admin } : {}),
    paidWorkShare, productivityFactor, wageFactor, wageBeforeReemploymentFactor,
    unemploymentSupportRate: values.displacementSupportRate,
    // Only with the physical rule (the rows of a scenario saved with the old one keep their shape).
    ...(physical ? { outputRule: 1, humanOutput, machineOutput, outputFactor: humanOutput + machineOutput } : {})
  };
}
