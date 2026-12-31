// A scenario can keep the nine controls behind its effective taxes. Different
// settings can produce the same receipts. Never infer them from another scenario.
import { buildSqueezeConfigPatch, DEFAULT_SQUEEZE_PARAMS, detectSqueezeFromConfig } from './wealth-corporate-squeeze.js';

// Shown as the person reads them: points, % and euros. `scale` turns the shown value into the tool's own.
export const SQUEEZE_FIELDS = Object.freeze([
  { key: 'irpfThreshold', label: 'Renta desde la que se es «rico» en el IRPF', type: 'choice', unit: '€ al año',
    options: [[600000, '600.000'], [150000, '150.000'], [60000, '60.000'], [30000, '30.000']],
    hint: 'La subida del IRPF de la fila de abajo grava solo la parte de la renta que pasa de esta cifra.' },
  { key: 'irpfExtraPoints', label: 'Subida del IRPF a ese grupo', min: 0, max: 25, step: 1, scale: 100, unit: 'ptos',
    hint: 'Puntos más de tipo marginal para las rentas altas. En el modo realista se pierde un 29 % por la fuga de base (Agrawal y Foremny).' },
  { key: 'wealthTaxMultiplier', label: 'Impuesto a grandes fortunas y patrimonio', min: 0, max: 200, step: 25, scale: 100, unit: '% más',
    hint: 'Cuánto sube lo que recaudan hoy, unos 2.250 M€. En el modo realista se pierde un 20 % por la fuga.' },
  { key: 'corporateSurcharge', label: 'Recargo en el Impuesto sobre Sociedades', min: 0, max: 60, step: 5, scale: 100, unit: '% más',
    hint: 'Recargo sobre lo que recauda hoy, unos 52.120 M€. En el modo realista, recauda menos cuanto más se acerca el tipo al de la fila de abajo.' },
  { key: 'corporatePeakRate', label: 'Tipo de Sociedades que más recauda', min: 25, max: 90, step: 1, scale: 100, unit: '%',
    hint: 'Supuesto del modo realista: por encima de este tipo, subir Sociedades recauda menos. 61 % por defecto (CRS; Kawano y Slemrod).' },
  { key: 'employerSSExtraPoints', label: 'Sobrecargo a la cotización de la empresa', min: 0, max: 6, step: 0.5, scale: 100, unit: 'ptos',
    hint: 'Puntos más de cotización que paga la empresa.' },
  { key: 'godModeTaxEnforcement', label: 'Fraude fiscal que aflora', min: 0, max: 100, step: 5, scale: 100, unit: '%',
    hint: 'Parte del fraude de IVA, IRPF y Sociedades que se recauda. Las cifras del fraude son fijas (Comisión Europea, Fedea): aquí se elige qué parte aflora.' },
  { key: 'godModeUndergroundLabor', label: 'Empleo sumergido que pasa a cotizar', min: 0, max: 100, step: 5, scale: 100, unit: '%',
    hint: 'Parte del empleo y las horas en negro que pasan a cotizar.' },
  { key: 'mode', label: 'Cómo responde la economía', type: 'choice', unit: '',
    options: [['realistic', 'Realismo (fugas y Laffer)'], ['static', 'El papel lo aguanta todo']],
    hint: '«Realismo» descuenta lo que se pierde porque se declara y se trabaja menos. «El papel lo aguanta todo» supone que nada cambia.' }
]);
export const SQUEEZE_DEFAULTS = DEFAULT_SQUEEZE_PARAMS;

const fiscalKeys = ['irpfSurcharge', 'vatSurcharge', 'otherTaxSurcharge', 'contributionRate',
  'lafferSelfFinancing', 'lafferExemptContribution'];
const taxRow = config => config.fiscalRescues?.find(row => row.year === 2027);
const incomeTax = config => {
  const row = taxRow(config);
  return row?.irpfExtraPoints > 0 ? row : null;
};
const canPause = config => !incomeTax(config) && !taxRow(config)?.irpfPensionShare;
const validThreshold = n => Number.isFinite(n) && n >= 0 && n <= 1e6;
// Old destination-only copies have no recoverable bracket. Use the same
// starting value as a new calendar row on either path, including Excel.
export const CALENDAR_IRPF_THRESHOLD = 30000;
export const pendingIrpfThreshold = plan => plan?.irpfThreshold
  ?? (plan?.pausedIrpfPensionShare ? CALENDAR_IRPF_THRESHOLD : null);

// VAT and the destination belong to Calendario. The bracket only matters
// when the marginal surcharge actually exists.
function sameTaxes(config, expected) {
  const a = incomeTax(config), b = incomeTax(expected);
  return fiscalKeys.every(k => config[k] === expected[k])
    && a?.irpfExtraPoints === b?.irpfExtraPoints && a?.irpfThreshold === b?.irpfThreshold;
}

export function squeezeMatches(config, params) {
  return sameTaxes(config, buildSqueezeConfigPatch(params));
}

// Read old small amounts without applying them on load. The old calculation
// must match every effective tax. Any new edit uses the current rules.
export function legacySqueeze(config, params) {
  return Boolean(params?.mode && !squeezeMatches(config, params)
    && sameTaxes(config, buildSqueezeConfigPatch(params, { legacyThresholds: true })));
}

export function squeezeBadge(config, plan) {
  return Boolean(squeezeAfterEdit(config, plan)?.mode && detectSqueezeFromConfig(config));
}

// For each nonzero input test whether removing just that input changes
// any of the rates passed to the engine, keeping caps and precision intact.
export function ineffectiveSqueezeFields(params) {
  const applied = buildSqueezeConfigPatch(params);
  return SQUEEZE_FIELDS.filter(f => f.min === 0 && params[f.key] > 0
    && sameTaxes(applied, buildSqueezeConfigPatch({ ...params, [f.key]: 0 })));
}

export function checkedSqueezePlan(config, value) {
  if (value == null) return null;
  const invalid = () => { throw new Error('El desglose de «Ricos y empresas» no coincide con los ajustes del escenario o contiene valores no válidos.'); };
  if (typeof value !== 'object' || Array.isArray(value)) invalid();
  const paused = Object.hasOwn(value, 'pausedIrpfPensionShare');
  const { pausedIrpfPensionShare: share, ...fields } = value;
  if (paused && (!Number.isFinite(share) || share <= 0 || share > 1 || !canPause(config))) invalid();
  // A paused bracket and its destination are independent of the breakdown.
  // Never accept a partial set of the other tax controls.
  if (paused && !Object.keys(fields).length) return { pausedIrpfPensionShare: share };
  if (Object.keys(fields).length === 1 && Object.hasOwn(fields, 'irpfThreshold')) {
    if (!validThreshold(fields.irpfThreshold) || incomeTax(config)) invalid();
    return { irpfThreshold: fields.irpfThreshold, ...(paused ? { pausedIrpfPensionShare: share } : {}) };
  }
  const valid = Object.keys(fields).length === SQUEEZE_FIELDS.length
    && SQUEEZE_FIELDS.every(f => Object.hasOwn(fields, f.key) && (f.type === 'choice'
      ? (f.key === 'irpfThreshold' ? validThreshold(fields.irpfThreshold)
        : f.options.some(([option]) => fields[f.key] === option))
      : Number.isFinite(fields[f.key]) && fields[f.key] >= f.min / f.scale && fields[f.key] <= f.max / f.scale));
  if (!valid || !(squeezeMatches(config, fields) || legacySqueeze(config, fields))) invalid();
  const plan = Object.fromEntries(SQUEEZE_FIELDS.map(({ key }) => [key, fields[key]]));
  if (paused) plan.pausedIrpfPensionShare = share;
  return plan;
}

// Pausing in «Ricos y empresas» creates no calendar policy. An independent
// VAT row can remain. The calendar can also reactivate the surcharge on it.
export function editSqueeze(before, config, controls) {
  const prior = incomeTax(before.config);
  const target = incomeTax(config);
  // A paused row can carry VAT or an explicit destination. Update only its
  // bracket on an edit in «Ricos y empresas», never create a tax to store it.
  const row = taxRow(config);
  if (row && !target && controls.irpfThreshold !== row.irpfThreshold) {
    config = { ...config, fiscalRescues: config.fiscalRescues.map(r =>
      r === row ? { ...r, irpfThreshold: controls.irpfThreshold } : r) };
  }
  const share = prior?.irpfPensionShare ?? before.squeezePlan?.pausedIrpfPensionShare;
  if (share && !target && canPause(config)) controls = { ...controls, pausedIrpfPensionShare: share };
  if (share && target && !prior) {
    // A caller may have reused the previous plan to build the controls.
    controls = { ...controls };
    delete controls.pausedIrpfPensionShare;
    config = { ...config, fiscalRescues: config.fiscalRescues.map(row =>
      row === target ? { ...row, irpfPensionShare: share } : row) };
  }
  return { config, plan: checkedSqueezePlan(config, controls) };
}

export function squeezeAfterEdit(config, plan, previousConfig = config) {
  if (!plan) return null;
  const { pausedIrpfPensionShare, ...fields } = plan;
  const paused = pausedIrpfPensionShare && canPause(config);
  const row = taxRow(config), priorRow = taxRow(previousConfig);
  const changedThreshold = row?.irpfThreshold !== priorRow?.irpfThreshold;
  const compatible = fields.mode && (squeezeMatches(config, fields)
    || (legacySqueeze(previousConfig, fields) && sameTaxes(config, previousConfig)));
  if (compatible) {
    const retained = paused ? plan : fields;
    if (changedThreshold && !row?.irpfExtraPoints && !priorRow?.irpfExtraPoints) {
      return { ...retained, irpfThreshold: row?.irpfThreshold ?? priorRow.irpfThreshold };
    }
    return retained;
  }
  // Do not reconstruct the other eight controls, or turn a deleted active
  // measure into a pause. The visible calendar bracket takes priority.
  if (!row?.irpfExtraPoints && !priorRow?.irpfExtraPoints && (fields.irpfThreshold != null || (paused && changedThreshold))) {
    const irpfThreshold = row?.irpfThreshold ?? priorRow?.irpfThreshold ?? fields.irpfThreshold;
    // 150,000 in this panel differs from the calendar's 30,000.
    return { irpfThreshold, ...(paused ? { pausedIrpfPensionShare } : {}) };
  }
  return paused ? { pausedIrpfPensionShare } : null;
}

export function squeezeShownFor(config, stored) {
  const plan = squeezeAfterEdit(config, stored);
  const shown = plan?.mode ? Object.fromEntries(SQUEEZE_FIELDS.map(({ key }) => [key, plan[key]]))
    : { ...SQUEEZE_DEFAULTS };
  // Older copies can have two different pending brackets. Use the calendar's
  // visible amount on either path, without rewriting the copy when opened.
  const row = taxRow(config);
  if (row && !row.irpfExtraPoints) shown.irpfThreshold = row.irpfThreshold;
  else if (!row) shown.irpfThreshold = pendingIrpfThreshold(plan) ?? shown.irpfThreshold;
  return shown;
}
