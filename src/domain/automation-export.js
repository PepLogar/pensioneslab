import { benchmark } from './spanish-benefits.js';
import { MARKET_SHOCK_YEAR } from '../shared/market-shock.js';
import { OBSOLESCENCE_YEAR } from './automation-work.js';
import { APP_VERSION } from '../shared/app-version.js';
import { SIMULATION_METHODOLOGY } from '../simulation-methodology.js';
import { CALIBRATION_ID } from '../shared/storage-ids.js';

const fields = ['target','installed','used','idle','demandIdle','expired','obsolete','order',
  'renewal','expansion','commissioned','pipeline','unfunded','delayed','gap','wanted','authorized','budgetShort','cashShort','advance','capacity','purchase',
  'budget','maintenance','writeOff','depreciation','price','opening','external','operatingCash','paidOut','closing','uncovered'];
const money = new Set(fields.slice(fields.indexOf('capacity')));

export function equipmentColumns(installation) {
  const values = {};
  for (const k of ['business','state']) for (const id of fields) {
    values[k + '_' + id + (money.has(id) ? '_EUR2026' : '_fraction')] = installation?.[k]?.[id] ?? null;
  }
  return values;
}

export function evidence(result, config) {
  const { version, scope, settings, physical, reference, paths, controls, installations, households, stressPanel } = result;
  return { kind: 'informe-ensayo-automatizacion', app: APP_VERSION, methodology: SIMULATION_METHODOLOGY,
    ...(settings.coverage==='spain' ? { unemploymentCalibration: benchmark() } : {}),
    calibration: CALIBRATION_ID, version, scope, settings, config, fleetTotals: result.fleetTotals, previousFleet: result.previousFleet ?? null,
    probeYears: { market: MARKET_SHOCK_YEAR, obsolescence: OBSOLESCENCE_YEAR },
    ordersBasedOn: settings.financing === 'cash' ? 'net' : 'budget',
    units: { flows: 'EUR 2026 anuales salvo indicación', nominal: 'EUR corrientes', pension: 'EUR 2026 al mes',
      hours: '% del total salvo privateSectorPct y publicSectorPct, que usan su sector',
      equipment: 'Fracciones de horas sectoriales y EUR de 2026 para capacidad y costes',
      finance: 'openingCash y externalCap en M€ de 2026. Saldos del proyecto en euros de 2026. Saldo negativo = falta sin cubrir.',
      service: 'Suma de fracciones de horas por año y sector. interrupted cuenta años sin servicio con objetivo positivo.',
      unemployment: 'Solo desplazamiento por automatización. contributory, subsidy y uncovered en personas equivalentes. benefits y subsidies en EUR de 2026 al año, incluidos en aid. null con ayuda uniforme. subsidyMonthly en EUR de 2026 al mes.',
      ...(settings.coverage==='spain' ? { spain:'Personas equivalentes mensuales. short, exhausted, senior desglosan subsidy. opened, resumed, continued son entradas anuales. employee y agency son cuotas. sepe incluye agency. consolidated descuenta ambas cuotas antes de IRPF. netProxy usa householdTax. annualRights es nuevo derecho anual de reparto. Importes EUR 2026. replaced en tanto por uno o null sin pérdida, excluye el complemento. cae está en aid y sepe. caeWorkers ya trabaja. partLoss en jornadas equivalentes. firstJob, relost, enteringSubsidy, outOfBenefit y outOfSubsidy son eventos anuales. entryYears suma años sin primer empleo. shortCareer se refiere a retirementSample.' } : {}),
      household: 'EUR de 2026 anuales, pensión incluida. netPay y netAid son medias mensuales. early, late y deferred son cobro previo, vencimiento estricto y pago aplazable. heat = G cubierto, B anticipo o desfase, A retirada, O reserva baja, R falta, X sin saldo. Sin total de caja si hay laguna. Valores de estimate en euros anuales salvo capital y meses de carrera. Los escenarios no se ponderan.',
      stress: 'Años de inicio de tensión. pending indica racha sin confirmar. Sin probabilidades.' },
    reference, physical, controls, paths, installations, households, stressPanel: stressPanel ?? null,
    rates: result.rates ?? null, thresholds: Object.fromEntries(result.hits ?? []),
    sensitivity: result.sensitivity };
}
