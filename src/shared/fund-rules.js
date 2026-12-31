export const rightsChoices = ['Según el puente público (anterior)', 'Reparto', 'Nocionales', 'Mezcla específica'];
export const hoursChoices = ['Jornada completa (anterior)', 'Ingresos efectivos', 'Suelo proporcional a la jornada'];
export const portfolioChoices = ['Igual que el principal', 'Equilibrada', 'Global', 'Ciclo de vida', 'Deuda pública cautiva', 'Personalizada'];
export const bandDefaults = Object.freeze({ salaryRights: 0, protectedNdc: .5, salaryHours: 0 });
export const newDefaults = Object.freeze({ ...bandDefaults, extraPortfolio: 0, extraReturn: .03, extraFee: .005 });
export function extraConfig(c) {
  if (!c.extraPortfolio || !c.fundedExtraContribution) return null;
  const capitalizationStyle = [null, 'balanced-standard','common-fund','lifecycle-ap7','sovereign-captive','balanced-standard'][c.extraPortfolio];
  return { ...c, capitalizationStyle, feeRate: c.extraFee, realReturn: c.extraReturn, extraPortfolio: 0, customSaving: c.extraPortfolio === 5 };
}
export const isCaptive = c => c?.capitalizationStyle === 'sovereign-captive';
export function captiveStock(row, config) {
  const active = isCaptive(config), separate = extraConfig(config);
  if (!separate || active === isCaptive(separate)) return active ? row.fundedAssets ?? 0 : 0;
  return active ? Math.max(0, row.fundedAssets - row.extraFundedAssets) : row.extraFundedAssets;
}
export function feeLimits(style) {
  return [style === 'sovereign-captive' ? .006 : 0, style === 'lifecycle-ap7' ? .0012 :
    ['common-fund', 'dividend-endowment', 'collective-cdc'].includes(style) ? .0015 : .02];
}
export function chargedFee(c) {
  const [min, max] = feeLimits(c.capitalizationStyle);
  return Math.min(max, Math.max(min, c.feeRate ?? .005));
}
// Numeric choices are portable across links, workbooks and saved scenarios.
// Zero preserves the 4.2.21 ownership and age rules for existing scenarios.
export const ownershipChoices = ['Según cartera (regla anterior)', 'Herencia individual', 'Redistribución en la generación'];
export const extraChoices = ['Igual que el fondo principal', ...ownershipChoices.slice(1)];
export const seniorChoices = ['Según cartera (regla anterior)', 'Sin participación', 'Reducida por edad', 'Porcentaje personalizado'];
export const transitionDefaults = Object.freeze({
  ...bandDefaults, fundedOwnership: 0, seniorMode: 0, seniorShare: .30,
  protectedSalary: 30000, salaryIndexed: 0, salaryNewOnly: 0, salaryGradual: 0
});
export const fundDefaults = Object.freeze({ ...newDefaults, ...transitionDefaults, fundedExtraOwnership: 0 });
export const fundRanges = Object.freeze({
  salaryRights: [0,3,true], protectedNdc: [0,1], salaryHours: [0,2,true], extraPortfolio: [0,5,true], extraReturn: [-.05,.08], extraFee: [0,.02],
  fundedOwnership: [0, 2, true], fundedExtraOwnership: [0, 2, true],
  seniorMode: [0, 3, true], seniorShare: [0, 1], protectedSalary: [0, 500000],
  salaryIndexed: [0, 1, true], salaryNewOnly: [0, 1, true], salaryGradual: [0, 1, true]
});
export const ageParticipation = c => ['cohort-ramp', 'two-stage-relay', 'pension-runoff', 'salary-cap-shield', 'baby-boom-shield'].includes(c.transitionMode);
export const seniorModeOf = c => c.transitionMode === 'entrants-only' ? 1 :
  c.seniorMode || (c.capitalizationStyle === 'sovereign-captive' ? 1 : 2);
export const pooledPrincipal = c => c?.fundedOwnership ? c.fundedOwnership === 2 : c?.capitalizationStyle === 'common-fund';
export const pooledExtra = c => c.fundedExtraOwnership ? c.fundedExtraOwnership === 2 : pooledPrincipal(c);
export const bandsActive = c => c.transitionMode === 'salary-bands' && ['mixed', 'funded'].includes(c.system);
export function bandDescription(c) {
  return `Solo se capitaliza sobre la base ordinaria del Régimen General que supera ${c.protectedSalary.toLocaleString('es-ES')} € anuales de 2026, ${c.salaryIndexed ? 'actualizados con el salario medio' : 'constantes en poder adquisitivo'}. ${c.salaryNewOnly ? 'Solo nuevas incorporaciones' : 'Todas las generaciones'}, ${c.salaryGradual ? 'rampa lineal de ' + c.transitionYears + ' años' : 'desde el primer año'}. Derechos protegidos según ${rightsChoices[c.salaryRights ?? 0]}${c.salaryRights === 3 ? ' (' + c.protectedNdc * 100 + ' % nocional)' : ''}. Jornada usada · ${hoursChoices[c.salaryHours ?? 0]}. Autónomos y demás regímenes conservan la cuota pública. Estimación agregada con 100 centiles fijos, sin carreras salariales individuales.${c.retro1985 ? ' Antes de 2026 se supone la misma distribución y el mismo peso del régimen, con tope proporcional al salario.' : ''}`;
}
