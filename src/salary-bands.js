import { CONTRIBUTION_BASES_V5 as distribution } from '../data/contribution-bases-v5.js';
import { WAGE_BRIDGE_V5 as bridge } from '../data/wage-bridge-v5.js';
import { MUTUA_BASE_WEIGHTS_V7 as weights } from '../data/mutuas-v7.js';
import { PENSION_POLICY_2026 as policy } from '../data/pension-policy-2026.js';

export const eligibleBase = (salary, maximum, floor) => Math.max(0, Math.min(salary, maximum) - floor);

// Return a share of the already adjusted retirement contribution, never a second rate.
export function salaryBands(config, price, drivers, hours = 1, detail = false) {
  const { nominalWageIndex, maximumAnnualNominal, cappedToWage, ordinaryAdjustment } = drivers;
  const time = config.salaryHours ? hours : 1;
  const floor = config.protectedSalary * (config.salaryHours === 2 ? time : 1) * (config.salaryIndexed ? nominalWageIndex : price);
  let above=0, uncapped=0, overCap=0, lastEligible=0;
  let original = 0, base = 0, eligible = 0, covered = 0, people = 0;
  const deciles = Array.from({length:10},()=>({people:0,pay:0,base:0,excess:0}));
  const points=[];
  let i=0;
  for (const [count, salary] of distribution.centiles) {
    const pay = salary * bridge.nominal2024To2026 * nominalWageIndex * time;
    if(detail)points.push({count,pay:pay/price});
    original += count * Math.min(pay / time, maximumAnnualNominal);
    const excess = eligibleBase(pay, maximumAnnualNominal, floor);
    if(pay>floor) above+=count;
    uncapped+=count*Math.max(0,pay-floor);
    overCap+=count*Math.max(0,pay-maximumAnnualNominal);
    if(pay<maximumAnnualNominal) lastEligible=i+1;
    const group=deciles[Math.floor(i++/10)];
    group.people+=count;
    group.pay+=count*pay/price;
    group.base+=count*Math.min(pay,maximumAnnualNominal)/price;
    group.excess+=count*excess/price;
    base += count * Math.min(pay, maximumAnnualNominal);
    eligible += count * excess;
    people += count;
    if (excess > 0) covered += count;
  }
  // Reweight only the routing of the existing pool. The payroll already reflects hours.
  const oldRG = weights.tgssOrdinaryRG * cappedToWage;
  const newRG = oldRG * (base / original / time);
  const rg = time === 1 ? oldRG / ordinaryAdjustment : newRG / (ordinaryAdjustment - oldRG + newRG);
  if (!(rg >= 0 && rg <= 1 && base > 0 && floor >= 0)) throw new RangeError('Bases salariales incompletas');
  for (const d of deciles) {
    d.weight=eligible ? d.excess*price/eligible : 0;
    for (const k of ['pay','base','excess']) d[k]/=d.people;
    d.people/=people;
  }
  return { ...(detail?{points,fullTime:config.salaryHours===0,scaleFloor:config.salaryHours===2}:{}), wageAbove:above/people, excludedReal:Math.max(0,uncapped-eligible)/people/price,
    overCapReal:overCap/people/price, ceiling:maximumAnnualNominal/price, lastEligible, deciles, floorReal: floor / price, rg, workersAbove: covered / people, eligibleRG: eligible / base, share: eligible / base * rg };
}

// Fixed centile means, indexed like wages. This is a proxy for a percentile boundary.
export function centileWage(rank) {
  if (!Number.isInteger(rank) || rank < 1 || rank > 100) throw new RangeError('Elige un grupo de 1 a 100.');
  return distribution.centiles[rank-1][1]*bridge.nominal2024To2026;
}
export function percentileFloor(rank) {
  // Minimum monetary floor that fully covers this group, also reproducible in legacy files.
  return Math.ceil(centileWage(rank)*100)/100;
}

// Counterfactual before 2026 or experimental paths without policy drivers.
export function proxyBases(nominalWageIndex) {
  return { nominalWageIndex, maximumAnnualNominal: 12 * policy.maximumContributionBase.monthlyEUR2026 * nominalWageIndex,
    cappedToWage: 1, ordinaryAdjustment: 1 };
}
