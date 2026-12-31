import { equipmentColumns } from '../src/domain/automation-export.js';
import { SIMULATION_METHODOLOGY } from '../src/simulation-methodology.js';
import { debtSteps } from '../src/domain/automation-bridge.js';
import { prepareTrial, compareTrial } from '../src/domain/automation-lab.js';
import { trialDefaults, checkTrial } from '../src/domain/automation-work.js';
import { thresholdSearch, rateSearch } from '../src/domain/automation-thresholds.js';

export function trialOptions(config, patch) {
  if (!patch || Array.isArray(patch) || typeof patch !== 'object') throw new RangeError('Se espera un objeto JSON de ajustes del ensayo.');
  const defaults = trialDefaults(config);
  for (const key of Object.keys(patch))
    if (!Object.hasOwn(defaults, key)) throw new RangeError('Ajuste de ensayo desconocido · ' + key);
  const settings = { ...defaults, ...patch };
  checkTrial(settings);
  return settings;
}

// The JSON report groups unemployment in one object. Keep CSV cells scalar
// and distinguish an unrequested breakdown (flat) from an observed zero.
export function physicalColumns({ unemployment: u, ...values }) {
  return { ...values, ...(u ? {
    contributory_persons: u.contributory, subsidy_persons: u.subsidy, uncovered_persons: u.uncovered,
    benefits_EUR2026: u.benefits, subsidies_EUR2026: u.subsidies,
    ...(u.edition ? {
      unemploymentCalibration:u.edition, short_persons:u.short, exhausted_persons:u.exhausted, senior_persons:u.senior,
      short_EUR2026:u.shortAid, exhausted_EUR2026:u.exhaustedAid, senior_EUR2026:u.seniorAid,
      opened_events:u.opened, resumed_events:u.resumed, continued_events:u.continued,
      seeking_persons:u.seeking, inactive_persons:u.inactive, firstEntry_persons:u.firstEntry, partTime_persons:u.partTime,
      cae_EUR2026:u.cae,cae_persons:u.caeWorkers,caeBase_EUR2026:u.caeBase,partLoss_FTE:u.partLoss,
      firstJob_events:u.firstJob, restored_persons:u.restored,relost_events:u.relost,firstEntry_years:u.entryYears,
      inactiveFirst_persons:u.inactiveFirst,retirementSample_persons:u.retirementSample, shortCareer_persons:u.shortCareer,
      seniorLate_persons:u.seniorLate, outOfBenefit_events:u.outOfBenefit,outOfSubsidy_events:u.outOfSubsidy,
      enteringSubsidy_events:u.enteringSubsidy,
      agency_EUR2026:u.agency, employee_EUR2026:u.employee, sepe_EUR2026:u.sepe, consolidated_EUR2026:u.consolidated,
      insuredBase_EUR2026:u.insuredBase, seniorBase_EUR2026:u.seniorBase, rights_EUR2026:u.annualRights,
      netProxy_EUR2026:u.netProxy, lostPay_EUR2026:u.lostPay, replaced_fraction:u.replaced
    } : {})
  } : {}) };
}

// One row per system, financing path and year. Do not mix the ordinary CSV
// schema (accepted by Importar) and this research-only output.
export function automationCSV(scenarios, patch, year, onProgress) {
  if (year != null && (!Number.isInteger(year) || year < 2027 || year > 2070))
    throw new RangeError('El año de búsqueda debe estar entre 2027 y 2070.');
  const lines = [], notes = [];
  const cell = value => typeof value === 'number' ? String(value).replace('.', ',') :
    value == null ? '' : '"' + String(value).replaceAll('"', '""') + '"';
  for (const { key, config } of scenarios) {
    const settings = trialOptions(config, patch);
    const runs = prepareTrial(config, settings, onProgress);
    const result = compareTrial(runs, settings);
    notes.push(`# Ensayo ${result.version} · ${key} · índice general · hipótesis experimentales`,
      '# Método ' + SIMULATION_METHODOLOGY + ' · importes en EUR de 2026 salvo nominal (corrientes), pension y neutralPension al mes, horas en %, equipos en fracciones y EUR de 2026',
      '# Alcance ' + JSON.stringify(result.scope),
      '# Pedidos ' + (settings.financing === 'cash' ? 'Caja privada con recargo neto elegido. Otros tipos y bases mantienen los pedidos fijos.' : 'Presupuesto sin comprobación de liquidez.'),
      '# Servicio acumulado por sector en años equivalentes, compras en EUR de 2026 ' + JSON.stringify(result.fleetTotals),
      '# Ajustes ' + JSON.stringify(settings));
    if (settings.coverage === 'spain')
      notes.push('# PRD 2025 y EFPA 2025 (cuatro trimestres) · medias mensuales equivalentes. sepe incluye cuota del organismo. consolidated descuenta ambas cuotas antes de IRPF. rights solo reparto.');
    if (settings.coverage !== 'flat')
      notes.push('# Desempleo por automatización · _persons indica personas equivalentes. benefits_EUR2026 y subsidies_EUR2026 ya están incluidos en aid, que también suma el complemento cae_EUR2026 si se activa.');
    if (year != null) notes.push('# Captación sostenida ' + JSON.stringify(rateSearch(runs, result)(year)),
      `# Umbrales ${year} · ` +
      JSON.stringify(thresholdSearch(runs, settings, onProgress)(year)));
    for (const { riskSlope, path } of result.sensitivity) {
      notes.push('# Pendiente europea · ' + key + ' ' + JSON.stringify({ riskSlope,
        firstOutside: path.firstOutside, firstCapped: path.firstCapped, stress: path.stress,
        pending: path.pending, stable: path.stable, endYears: path.years.at(-1).years }));
    }
    const paths = [...result.paths, ...result.controls.slice(1)];
    for (const path of paths) {
      const control = result.controls.includes(path);
      const physical = control ? result.reference : result.physical;
      const [contracts, automation, levy] = debtSteps(result, path);
      // The console shows one selected contract. In the CSV each path needs
      // its own no-levy interest bill with the same old and new debt terms.
      const baseline = !control ? result.paths.slice(1).find(p => p.base === 'none' &&
        p.indexed === path.indexed && p.contract === path.contract) : path;
      for (const [i, r] of path.years.entries()) {
        const row = { sistema: key, baseFiscal: control ? 'control' : path.base, indexada: Number(path.indexed),
          conversionPct: path.conversion, contratoAnterior: path.contract, tension: path.stress,
          pendienteDesde: path.pending, deudaEstableFinal: path.stable,
          primeraExtrapolacion: path.firstOutside, primerTope: path.firstCapped,
          deudaControlMismoContrato: contracts[i].debt, cambioContrato: contracts[i].delta,
          cambioAutomatizacion: automation[i].delta, cambioRecargo: levy[i].delta,
          interesesContrato: contracts[i].interest, interesesAutomatizacion: automation[i].interest,
          interesesRecargo: levy[i].interest,
          primerDeficitPrivado: path.firstPrivateGap, ...physicalColumns(physical[i]), ...r,
          ...equipmentColumns(control ? null : result.installations[i]),
          full: physical[i].net > 0 ? Math.max(0, -baseline.years[i].state) / physical[i].net * 100 : null };
        if (!lines.length) lines.push(Object.keys(row).join(';'));
        lines.push(Object.values(row).map(cell).join(';'));
      }
    }
  }
  return [...notes, ...lines].join('\n');
}
