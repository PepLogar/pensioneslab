// Vista rápida starts from the console defaults. No store, preset library or browser state.
import { BASE_YEAR, END_YEAR, DEFAULT_CONFIG, validateConfig } from '../shared/default-config.js';
import { settingsPatch } from '../shared/settings-panel.js';
import { comparisonConfigs } from '../shared/scenario-labels.js';
import { SIMULATION_METHODOLOGY } from '../simulation-methodology.js';
import { shownFundGDP } from '../shared/fund-shown.js';
import { coverageDefaults } from './unemployment.js';
import { stageDefaults } from './automation-stages.js';
import { describePensionAdequacy } from '../shared/crisis-narrative.js';
import { describeCashStress } from '../shared/cash-stress.js';
import { retirementIncome } from './retirement-income.js';
import { computeVerdict } from './verdict.js';

export const SYSTEMS = {
  progressive: 'Mixto progresivo', ndc: 'Cuentas nocionales', funded: 'Capitalización'
};
export const METRICS = {
  pension: 'Pensión media mensual · 12 pagas · € de 2026',
  fondo: 'Fondo invertido · % del PIB',
  deuda: 'Deuda pública · % del PIB'
};
export const CHOICES = {
  retirementAge: [0, 1, 2, 3],
  contributionRate: [0, 0.5, 1, 2, 3],
  productivityGrowth: [-1, -0.5, 0, 0.5, 1]
};
export const AUTOMATION_OPTIONS = {
  hours: [0, 5, 10, 20, 30, 40, 50], target: [2030, 2034, 2035, 2040, 2045, 2050, 2070],
  recovery: [0, 25, 50, 75, 100],
  officeShare: [20, 30, 40, 50, 60, 70, 80], officeLoss: [0, 25, 50, 70, 75, 80, 90, 100],
  officeYear: [2030, 2034, 2035, 2040], autonomy: [2030, 2035, 2040, 2045, 2050, 2071],
  assistedWage: [100, 110, 125, 150], assistedOutput: [100, 125, 150, 200],
  manualAccess: [0, 25, 50, 60, 75, 100], manualWage: [50, 65, 80, 100],
  robotStart: [2035, 2040, 2045, 2050], robotEnd: [2040, 2045, 2050, 2060, 2070],
  robotLoss: [0, 25, 50, 75, 90, 100]
};
const quickStages = Object.fromEntries(Object.entries(stageDefaults).filter(([k]) => k in AUTOMATION_OPTIONS));
export const INITIAL = Object.freeze({
  system: 'progressive', metric: 'pension', year: 2050,
  profile: 'steady', coverage: 'flat', hours: 0, target: 2040, recovery: 50, ...quickStages,
  retirementAge: 0, contributionRate: 0, productivityGrowth: 0
});

// Only the controls actually offered here can travel. A new interpretation requires a new link version.
function keysFor(view) {
  if (view.profile === 'stages') return ['recovery', ...Object.keys(quickStages)];
  return view.hours ? ['hours', 'target', 'recovery'] : [];
}

function validAutomation(view) {
  return ['steady','stages'].includes(view.profile) &&
    (view.coverage === 'flat' || (view.profile === 'stages' && ['periods','spain'].includes(view.coverage))) &&
    keysFor(view).every(k => AUTOMATION_OPTIONS[k].includes(view[k])) &&
    (view.profile !== 'stages' || view.robotEnd >= view.robotStart);
}

export function quickHash(view) {
  const keys = keysFor(view);
  const periods = view.profile === 'stages' && ['periods','spain'].includes(view.coverage);
  const params = new URLSearchParams({ rapida: periods && view.coverage === 'spain' ? '4' : periods ? '3' : keys.length ? '2' : '1', metodo: SIMULATION_METHODOLOGY,
    sistema: view.system, dato: view.metric, anio: view.year, retraso: view.retirementAge,
    cuota: view.contributionRate, productividad: view.productivityGrowth });
  if (keys.length) params.set('perfil', view.profile);
  if (periods) params.set('cobertura', view.coverage === 'spain' ? 'espana' : 'periodos');
  for (const k of keys) params.set(k, view[k]);
  return '#' + params;
}

export function readQuickHash(hash) {
  if (!hash) return { ...INITIAL };
  const params = new URLSearchParams(hash.slice(1));
  const view = { ...INITIAL, system: params.get('sistema'), metric: params.get('dato'), year: Number(params.get('anio')),
    retirementAge: Number(params.get('retraso')), contributionRate: Number(params.get('cuota')),
    productivityGrowth: Number(params.get('productividad')) };
  if (['2','3','4'].includes(params.get('rapida'))) {
    if (params.get('rapida') === '4') view.coverage = 'spain';
    if (params.get('rapida') === '3') view.coverage = 'periods';
    view.profile = params.get('perfil');
    if (view.profile === 'steady') view.hours = Number(params.get('hours'));
    for (const k of keysFor(view)) view[k] = Number(params.get(k));
  }
  if (!Object.hasOwn(SYSTEMS, view.system) || !Object.hasOwn(METRICS, view.metric)
      || !Number.isInteger(view.year) || view.year < BASE_YEAR || view.year > END_YEAR
      || Object.entries(CHOICES).some(([k, options]) => !options.includes(view[k]))
      || !validAutomation(view) || hash !== quickHash(view)) return null;
  return view;
}

// In staged mode the pair supplies the bases of two temporary trials. Never
// import a trial as an ordinary scenario (its work calendar would be lost).
export function quickTrial(view) {
  if (view.profile !== 'stages') return null;
  if (!validAutomation(view)) throw new RangeError('Trayectoria temporal inválida');
  return { schedule: 'stages', redeploy: view.recovery,
    ...(view.coverage !== 'flat' ? { ...coverageDefaults, coverage: view.coverage } : {}),
    ...Object.fromEntries(Object.keys(quickStages).map(k => [k, view[k]])) };
}

export function quickPair(view) {
  let input = DEFAULT_CONFIG;
  for (const key of Object.keys(CHOICES)) {
    if (!CHOICES[key].includes(view[key])) throw new RangeError('Ajuste fuera de la vista rápida');
    if (view[key] !== 0) input = { ...input, ...settingsPatch(key, view[key], input) };
  }
  if (!Object.hasOwn(SYSTEMS, view.system)) throw new RangeError('Sistema desconocido');
  if (!validAutomation(view)) throw new RangeError('Automatización fuera de la vista rápida');
  if (view.profile === 'steady' && view.hours) input = { ...input, aiAutomationShare: view.hours / 100,
    automationTargetYear: view.target, automationRedeployment: view.recovery / 100 };
  const alternatives = comparisonConfigs(validateConfig(input));
  return ['payg', view.system].map(key => alternatives.find(entry => entry.key === key).config);
}

export function quickSeries(result) {
  const { label, firstProblemYear, sustainedHighRiskYear, pensionInsufficientYear, pensionFloor } = computeVerdict(result);
  const stress = describeCashStress(result.years);
  const pension = describePensionAdequacy(result.years, { floor: pensionFloor });
  return { label, firstProblemYear, sustainedHighRiskYear, pensionInsufficientYear, pensionFloor,
    confirmation: stress.path.find(p => p.highRun >= stress.options.sustainYears)?.year ?? null,
    rows: result.years.map((row, i) => {
      const { level, highRun, cash } = stress.path[i];
      const prev = stress.path[i-1]?.cash.debtYears;
      const tech = row.futureScenario, sector = tech?.sectors;
      return {
        year: row.year, pension: retirementIncome(row).pensionMonthly, fondo: shownFundGDP(row),
        deuda: row.debtGDP, interest: cash.interestPer100, years: cash.debtYears, need: cash.grossNeedPer100,
        direction: level ? Math.sign(cash.debtYears - prev) : null,
        heat: i === 0 ? 'opening' : highRun >= stress.options.sustainYears ? 'confirmed' : level ?? 'missing',
        highRun, adequate: pension.path[i].adequate, ratio: pension.path[i].rate,
        automated: tech?.automatedShare ?? 0, returned: tech?.redeployedShare ?? 0,
        unemployment: row.unemployment,
        displaced: tech?.unredeployedShare ?? 0, assisted: (sector?.business.assisted ?? 0) * (1 - (sector?.share ?? 0)),
        manual: (sector?.business.manual ?? 0) * (1 - (sector?.share ?? 0))
      };
    })
  };
}
