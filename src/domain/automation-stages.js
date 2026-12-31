// Illustrative shares of private reference hours, not headcounts or forecasts.
// Office and manual hours are disjoint. The stock, when constrained, serves
// the earlier office target first. No displacement before commissioning.
export const stageDefaults = Object.freeze({
  officeShare: 40, officeLoss: 75, officeYear: 2034, autonomy: 2035,
  assistedWage: 125, assistedOutput: 150, manualAccess: 60, manualWage: 80, manualOutput: 100,
  robotStart: 2040, robotEnd: 2045, robotLoss: 100
});
export const stageRanges = {
  officeShare: [0,100], officeLoss: [0,100], officeYear: [2027,2070,1], autonomy: [2027,2071,1],
  assistedWage: [0,300], assistedOutput: [0,400], manualAccess: [0,100],
  manualWage: [0,200], manualOutput: [0,300], robotStart: [2027,2070,1],
  robotEnd: [2027,2070,1], robotLoss: [0,100]
};
const ramp = (year, first, last) => Math.min(1, Math.max(0, (year - first + 1) / (last - first + 1)));
export function stageTargets(year, s) {
  const office = s.officeShare / 100;
  const ai = office * (s.officeLoss / 100) * ramp(year, s.start, s.officeYear);
  const robots = (1 - office) * (s.robotLoss / 100) * ramp(year, s.robotStart, s.robotEnd);
  return { ai, robots, total: ai + robots };
}

// A bridge is extra human work, not a second copy of the initial task.
// Jobs available in the manual bridge contract with actual robot deployment.
export function stagedSector(sector, year, s) {
  const goal = stageTargets(year, s);
  const ai = Math.min(goal.ai, sector.level), robots = sector.level - ai;
  const manualPool = 1 - s.officeShare / 100;
  const robotFraction = manualPool - robots <= 1e-12 ? 1 : robots / manualPool;
  const bridge = Math.max(0, sector.hired);
  const assisted = year < s.autonomy ? bridge : 0;
  const manual = year >= s.autonomy ? Math.min(manualPool, bridge * s.manualAccess / 100) * (1 - robotFraction) : 0;
  const retained = Math.max(0, 1 - sector.level), hired = assisted + manual;
  return { ...sector, ai, robots, robotFraction, assisted, manual, hired,
    expired: sector.expired + bridge - hired, employed: retained + hired,
    payroll: retained + (assisted * s.assistedWage + manual * s.manualWage) / 100,
    human: retained + (assisted * s.assistedOutput + manual * s.manualOutput) / 100 };
}
