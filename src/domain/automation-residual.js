import { REVENUE_BASES_V4 as D } from '../../data/revenue-bases-v4.js';

const factorShare = 1 - D.ine.netProductionImportTaxes / D.ine.gdp;

// Real euros throughout. Keep the unautomated year's calibrated level for
// capital income, then move it only by the change in the private residual.
export function privateResidual(sectors, gdp, privatePay) {
  const { share, business, reference, outputFactor } = sectors;
  const unit = gdp * (1 - share) / outputFactor;
  const production = unit * (business.machine + business.human);
  const change = (production - reference.gdp * (1 - share)) * factorShare -
    (privatePay - reference.privatePay);
  const equipment = business.equipment;
  const deduction = equipment ? machineCosts(sectors, gdp, 'business').operating +
    equipment.depreciation + equipment.writeOff : 0;
  return { machine: unit * business.machine, change,
    taxable: reference.gdp * factorShare - reference.compensation + change - deduction };
}

// The same denominator on both sides. A committed investment follows
// installed capacity even if the demand multiplier reduces actual output.
export function machineCosts(sectors, gdp, key, settings = sectors) {
  if (!sectors) return { output: 0, capacity: 0, operating: 0, investment: 0, total: 0 };
  const weight = key === 'state' ? sectors.share : 1 - sectors.share;
  const output = gdp * weight / sectors.outputFactor * sectors[key].machine;
  const capacity = sectors.capacity[key];
  const fleet = sectors[key].equipment;
  if (fleet) {
    const operating = fleet.maintenance + output * settings.operation / 100;
    return { output, capacity, operating, investment: fleet.purchase, total: operating + fleet.purchase };
  }
  const oldPublic = settings.costMode === 'legacy' && key === 'state';
  const operating = (oldPublic ? capacity : output) * settings.operation / 100;
  const investment = (oldPublic || settings.costMode === 'committed' ? capacity : output) * settings.investment / 100;
  return { output, capacity, operating, investment, total: operating + investment };
}
