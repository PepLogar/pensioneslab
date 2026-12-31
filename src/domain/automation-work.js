import { esRanges, esDefaults } from './spanish-benefits.js';
import { spanishTracker } from './spanish-tracker.js';
import { coverageDefaults, coverageRanges, coverageTracker, resizeVintages } from './unemployment.js';
import { stageDefaults, stageRanges, stagedSector, stageTargets } from './automation-stages.js';
import { fleet } from './automation-equipment.js';
import { automationLevelsAt } from '../automation-schedule.js';
import { automationAt } from '../automation-scenario.js';

// Trial inputs are deliberately absent from the saved scenario schema. All rates here are in percent.
export const TRIAL_VERSION = 'automatizacion-4.5.5';
export const OBSOLESCENCE_YEAR = 2039;
export const ranges = {
  ...esRanges, ...coverageRanges, ...stageRanges, openingCash: [0, 10000000], externalCap: [0, 10000000],
  life: [1, 44, 1], lead: [0, 15, 1], purchase: [1, 1000], maintenance: [0, 100],
  businessBudget: [0, 100], stateBudget: [0, 100], financeUntil: [2026, 2070, 1],
  obsolete: [0, 100], lossYear: [2027, 2070, 1], distribution: [0, 100], ownership: [0, 100],
  claimAge: [50, 100, 1], essentials: [0, 20000], householdTax: [0, 100], buffer: [0, 1000000], essentialsChange: [-25,25], saveShare:[0,100],
  secondWait:[0,44,1],reserveMonths:[0,60,1],depositRate:[-50,100],savingsLoss:[0,100],savingsLossYear:[2027,2070,1],
  pensionTarget:[0,10000],priorMonths:[-1,660,1],
  housingCost:[0,20000],foodCost:[0,20000],energyCost:[0,20000],travelCost:[0,20000],otherCost:[0,20000],
  housingChange:[-25,25],foodChange:[-25,25],energyChange:[-25,25],travelChange:[-25,25],otherChange:[-25,25],
  riskSlope: [25, 200], conversion: [0, 100], floor: [0, 10],
  start: [2027, 2070, 1], pace: [0, 100], privateCap: [0, 100], publicCap: [0, 100],
  redeploy: [0, 100], wait: [0, 44, 1], duration: [1, 44, 1], wage: [0, 200],
  output: [0, 300], support: [0, 100], machine: [100, 400], pass: [0, 100],
  operation: [0, 100], investment: [0, 100], tax: [0, 100], inflation: [-10, 10],
  demand: [0, 50], indexing: [0, 100]
};
export const trialDefaults = c => ({
  ...esDefaults, ...coverageDefaults, ...stageDefaults, renewal: 'reactive', financing: 'budget', openingCash: 0, externalCap: 0,
  equipment: 'annual', life: 8, lead: 1, purchase: 100, maintenance: 2,
  businessBudget: 5, stateBudget: 5, financeUntil: 2070, obsolete: 0, lossYear: OBSOLESCENCE_YEAR,
  distribution: 0, ownership: 0, claimAge: c.retirementAge ?? 65, essentials: 1200, householdTax: 15, buffer: 0, essentialsChange: 0, saveShare:100,
  secondWait:0,savingsMode:'real',depositRate:0,savingsLoss:0,savingsLossYear:2035,reserveMonths:3,
  pensionBasis:'cohort',pensionTarget:0,priorMonths:-1,expenseMode:'total',
  housingCost:500,foodCost:300,energyCost:100,travelCost:100,otherCost:200,
  housingChange:0,foodChange:0,energyChange:0,travelChange:0,otherChange:0,
  capitalBoost: 'none', costMode: 'realized', timing: 'announced', riskSlope: 100,
  legacy: 'indexed-zero', issuance: 'nominal',
  conversion: 0, floorEnabled: true, floor: 0, schedule: 'active', start: 2027, pace: 2, privateCap: 45, publicCap: 0,
  redeploy: c.automationRedeployment * 100, wait: 0, duration: 44,
  wage: (1 - c.reemploymentWageLoss) * 100, output: 100, support: c.displacementSupportRate * 100,
  machine: (1 + c.automationProductivityGain) * 100, pass: c.automationWagePassThrough * 100,
  operation: 0, investment: 0, tax: 0, prices: 'active', inflation: c.inflationRate * 100,
  demand: 0, indexing: 100
});
export function checkTrial(s) {
  if(!['real','cash','deposit','invested'].includes(s.savingsMode) ||
      !['total','basket'].includes(s.expenseMode) || !['cohort','career','screen'].includes(s.pensionBasis))
    throw new RangeError('Revisa el tratamiento del ahorro, los gastos o la pensión del hogar.');
  if (!['flat', 'periods', 'spain'].includes(s.coverage)) throw new RangeError('Elige cómo cubrir el desempleo.');
  if (!['annual', 'stock'].includes(s.equipment)) throw new RangeError('Modelo de equipos desconocido.');
  if (!['none', 'legacy'].includes(s.capitalBoost) || !['realized', 'committed', 'legacy'].includes(s.costMode) ||
      !['announced', 'surprise'].includes(s.timing)) throw new RangeError('Hipótesis de fondos, costes o anuncio desconocida.');
  if (!['indexed-zero', 'nominal-zero', 'indexed-original'].includes(s.legacy) ||
      !['nominal', 'indexed'].includes(s.issuance)) throw new RangeError('Contrato de deuda desconocido.');
  if (typeof s.floorEnabled !== 'boolean') throw new RangeError('Indica si se aplica el suelo de emisión.');
  if (!['active', 'custom', 'stages'].includes(s.schedule) || !['active', 'cost', 'demand'].includes(s.prices))
    throw new RangeError('Elige un calendario y un supuesto de precios válidos.');
  for (const [k, [lower, upper, whole]] of Object.entries(ranges)) {
    if (!Number.isFinite(s[k]) || s[k] < lower || s[k] > upper || (whole && !Number.isInteger(s[k])))
      throw new RangeError(`Ajuste fuera de intervalo (${k}).`);
  }
  if (!['reactive', 'planned'].includes(s.renewal) || !['budget', 'cash'].includes(s.financing))
    throw new RangeError('Elige cómo renovar y financiar los equipos.');
  if (s.equipment !== 'stock' && (s.financing === 'cash' || s.renewal === 'planned'))
    throw new RangeError('La renovación y la caja de compras requieren equipos por instalación.');
  if (s.schedule === 'stages' && (s.officeYear < s.start || s.autonomy < s.start ||
      s.robotStart < s.start || s.robotEnd < s.robotStart))
    throw new RangeError('Revisa el inicio de la prueba, la fecha de oficina y el intervalo de los robots.');
  if (s.prices === 'demand' && s.demand === 0) throw new RangeError('Indica la caída de volumen en la crisis de demanda.');
  if (s.schedule === 'active' && s.start !== 2027)
    throw new RangeError('El calendario activo conserva sus fechas. Para retrasar el inicio elige la rampa propia.');
}

// Each rise displaces another fraction of the sector. A falling schedule restores
// the most recently displaced hours first. One spell per vintage, no repeated hiring.
export function sectorAt(vintages, year, level, s) {
  resizeVintages(vintages, year, level);
  let waiting = 0, hired = 0, expired = 0;
  for (const v of vintages) {
    const age = year - v.year, eligible = v.size * s.redeploy / 100;
    if (age < s.wait) waiting += eligible;
    else if (age < s.wait + s.duration) hired += eligible;
    else expired += eligible;
  }
  const retained = 1 - level;
  return { level, waiting, hired, expired, employed: retained + hired,
    payroll: retained + hired * s.wage / 100, human: retained + hired * s.output / 100,
    machine: level * s.machine / 100 };
}

// Hires count people. Payroll and production reflect paid hours.
function paidJobs(part, wage, s) {
  const partLoss = s.coverage==='spain' ? s.esPart/100 * (1-s.esPartHours/100) : 0;
  if (!part.hired || (wage>0 && !partLoss)) return part;
  const retained = 1-part.level;
  const share = wage>0 ? 1-partLoss : 0;
  return { ...part, hired:wage>0?part.hired:0, employed:retained+(wage>0?part.hired:0),
    expired:part.expired+(wage>0?0:part.hired), unpaid:wage>0?0:part.hired,
    payroll:retained+(part.payroll-retained)*share, human:retained+(part.human-retained)*share,
    ...(part.assisted==null?{}:{assisted:part.assisted*share,manual:part.manual*share}) };
}

export function workPath(control, config, s, settle) {
  const track = s.coverage === 'spain' ? spanishTracker({...s, retirementAge:config.retirementAge}, control[0].wage, control.find(r=>r.year===s.start-1)?.wage) : s.coverage === 'periods' ? coverageTracker(s) : null;
  const factories = [fleet(), fleet()];
  let opening = s.openingCash * 1e6;
  const queues = [[], []], path = new Map();
  for (const row of control) {
    const { year } = row;
    if (year < s.start) continue;
    const active = automationLevelsAt(year, config);
    const ramp = (year - s.start + 1) * s.pace;
    const stages = s.schedule === 'stages';
    const levels = stages ? [stageTargets(year, s).total, 0] : s.schedule === 'active' ? [active.ai + active.robots, active.admin]
      : [s.privateCap, s.publicCap].map(cap => Math.min(ramp, cap) / 100);
    // Equal reference compensation per hour. This split is calibrated every year
    // to the unautomated wage bill, not to an arbitrary floor on employment.
    const compensation = row.revenueDrivers.compensationNominal / row.priceIndex;
    const share = row.fiscalComposition.publicEmployeeCompensation / compensation;
    const reference = { gdp: row.gdp, compensation,
      privatePay: compensation - row.fiscalComposition.publicEmployeeCompensation };
    if (!(share >= 0 && share <= 1)) throw new RangeError(`Nómina pública de referencia incompatible en ${year}.`);
    const baseOutput = row.gdpBeforeCuts ?? row.gdp;
    const volume = s.prices === 'demand' ? 1 - s.demand / 100 : 1;
    const [business, state] = levels.map((level, i) => {
      const equipment = s.equipment === 'stock' ? factories[i](year, level,
        baseOutput * (i ? share : 1 - share) / volume, volume, i ? s.stateBudget : s.businessBudget, s,
        i || s.financing !== 'cash' ? null : opening) : null;
      const used = equipment?.used ?? level;
      if (stages && !i) {
        const office = Math.min(used, stageTargets(year, s).ai);
        const first = sectorAt(queues[i], year, office, s);
        const part = stagedSector({ ...first, level: used, machine: used * s.machine / 100 }, year, s);
        return { ...paidJobs(part,year<s.autonomy?s.assistedWage:s.manualWage,s),target:level,equipment };
      }
      return { ...paidJobs(sectorAt(queues[i], year, used, s),s.wage,s), target: level, equipment };
    });
    if (s.financing === 'cash') {
      // The first pass has no estimate of operating receipts.
      const e = business.equipment;
      opening = settle ? settle(year, e) : opening + e.external - e.purchase;
    }
    const mix = key => (1 - share) * business[key] + share * state[key];
    const automatedShare = mix('level'), redeployedShare = mix('hired');
    const paidWorkShare = mix('employed'), payroll = mix('payroll');
    if (paidWorkShare <= 1e-12 || payroll <= 1e-12)
      throw new RangeError(`En ${year} no queda empleo remunerado. Sin base salarial el motor de cohortes no puede calcular derechos.`);
    const wageBeforeReemploymentFactor = 1 + automatedShare * (s.machine / 100 - 1) * s.pass / 100;
    const humanOutput = mix('human'), machineOutput = mix('machine');
    const capacity = { business: business.equipment?.capacity ?? baseOutput * (1 - share) * business.machine,
      state: state.equipment?.capacity ?? baseOutput * share * state.machine };
    const publicPayrollShare = share * state.payroll / payroll;
    const installedRatio = levels[0] ? business.level / levels[0] : 0;
    path.set(year, {
      ...automationAt(year), adminShare: 0, progress: automatedShare,
      ...(track ? { coverage: track(year, queues, business, state, share, row, wageBeforeReemploymentFactor), unemploymentSupportRate: null } :
        { unemploymentSupportRate: s.support / 100 }),
      automatedShare, aiShare: stages ? business.ai * (1 - share) : s.schedule === 'active' ? active.ai * (1 - share) * installedRatio : 0,
      robotShare: stages ? business.robots * (1 - share) : s.schedule === 'active' ? active.robots * (1 - share) * installedRatio : 0,
      redeployedShare, unredeployedShare: Math.max(0, automatedShare - redeployedShare),
      paidWorkShare, productivityFactor: humanOutput / paidWorkShare, humanOutput, machineOutput,
      outputRule: 1, outputFactor: humanOutput + machineOutput,
      wageBeforeReemploymentFactor, wageFactor: wageBeforeReemploymentFactor * payroll / paidWorkShare,
      sectors: { business, state, share, publicPayrollShare, reference, outputFactor: humanOutput + machineOutput,
        capacity, costMode: s.costMode, operation: s.operation, investment: s.investment }
    });
  }
  return path;
}
