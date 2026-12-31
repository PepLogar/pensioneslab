import { limitNumber, scaledSetting, settingNumber } from './number-format.js';
import { parseImportedModelFile } from './excel-models-io.js';
import { scenarioSystemName, isFundedTransition, transitionGoalText, rememberSystem, systemChoice, alternativeLabel } from './scenario-labels.js';
import { STORAGE_ONLY_KEYS } from './settings-catalog.js';
import { editableAutomationSchedule } from '../automation-schedule.js';
import { ROWS } from './console-rows.js';
import { CALENDAR, DEPARTMENTS, LIMIT_FIELDS, SQUEEZE_FIELDS } from '../domain/consola-measures.js';

const pretty = value => typeof value === 'number' ? value.toLocaleString('es-ES', { maximumSignificantDigits: 12 }) : String(value);
const byYear = rows => new Map((rows ?? []).map(row => [row.year, row]));

// The controls' step is not the precision of the values stored in a file.
const limitValue = (key, value) => limitNumber(value)
  + (key === 'minReplacementRate' ? ' % del salario efectivo por persona' : ' % del PIB');

export function importLimits(limits) {
  return LIMIT_FIELDS.map(({ key, label }) => `${label} ${limitValue(key, limits[key])}`);
}

// Both drafts are saved. Name the inactive draft so editing it cannot be
// mistaken for an effect on automation in the imported scenario.
function agendaChanges(previous, next, add) {
  const from = editableAutomationSchedule(previous), to = editableAutomationSchedule(next);
  const mode = c => !c.automationSchedule ? 'Calendario inicial'
    : c.automationSchedule.mode === 'milestones' ? 'Por hitos' : 'Continua';
  if (mode(previous) !== mode(next)) add('Agenda de automatización', mode(previous), mode(next));
  const channels = { ai: 'IA', robots: 'Robots', admin: 'Administración' };
  const draft = kind => next.automationSchedule?.mode === kind ? '' : ' (inactivo)';
  const milestones = 'Calendario de hitos' + draft('milestones');
  const interpolation = plan => plan.interpolation === 'smooth' ? 'Curva suave' : 'Escalón';
  if (from.interpolation !== to.interpolation) add(milestones + ' · Entre hitos', interpolation(from), interpolation(to));
  const oldPoints = byYear(from.points), newPoints = byYear(to.points);
  for (const year of [...new Set([...oldPoints.keys(), ...newPoints.keys()])].sort((a, b) => a - b)) {
    const old = oldPoints.get(year), point = newPoints.get(year);
    const show = (row, key) => row ? pretty(row[key] * 100) + ' %' : 'Sin hito';
    for (const [key, name] of Object.entries(channels)) {
      if (old?.[key] !== point?.[key]) add(`${milestones} · ${year} · ${name}`, show(old, key), show(point, key));
    }
  }
  const fields = { start: 'Año de inicio', step: 'Primer incremento', acceleration: 'Aceleración anual', cap: 'Techo' };
  for (const [channel, name] of Object.entries(channels)) {
    for (const [key, label] of Object.entries(fields)) {
      const old = from.continuous[channel][key], value = to.continuous[channel][key];
      const show = n => key === 'start' ? String(n) : pretty(n * 100) + (key === 'step' ? ' puntos' : ' %');
      if (old !== value) add(`Continuo${draft('continuous')} · ${name} · ${label}`, show(old), show(value));
    }
  }
}

// Show only differences that survive validation, including a zero that ends an earlier cut.
function importChanges(before, imported, same) {
  const changes = [];
  const previous = before.config, next = imported.config;
  const add = (name, from, to) => changes.push([name, from, to]);
  if (scenarioSystemName(previous) !== scenarioSystemName(next)) add('Sistema', scenarioSystemName(previous), scenarioSystemName(next));
  // A switch of system can change the goal even without changing the saved
  // percentage. Conversely a funded run can save a new, inactive preference.
  if (isFundedTransition(previous) || isFundedTransition(next)) {
    const from = transitionGoalText(previous), to = transitionGoalText(next);
    if (from !== to) add('Objetivo de la transición al fondo', from, to);
  }
  if (imported.selectedYear && imported.selectedYear !== before.selectedYear) add('Año consultado', before.selectedYear, imported.selectedYear);
  for (const field of SQUEEZE_FIELDS) {
    const from = before.squeezePlan?.[field.key], to = imported.squeezePlan?.[field.key];
    if (from === to) continue;
    const show = value => value == null ? 'Sin desglose' : field.type === 'choice'
      ? (field.options.find(([option]) => value === option)?.[1] ?? (settingNumber(value) + ' €')) : pretty(value * field.scale) + ' ' + field.unit;
    add('Ricos y empresas · ' + field.label, show(from), show(to));
  }
  const paused = state => state.squeezePlan?.pausedIrpfPensionShare;
  if (paused(before) !== paused(imported)) {
    const display = state => paused(state) ? pretty(paused(state) * 100) + ' % al reactivar' : 'Sin destino en pausa';
    add('Ricos y empresas · IRPF reservado para pensiones al reactivar', display(before), display(imported));
  }
  if (!same(before.budgetPlan ?? null, imported.budgetPlan ?? null)) {
    const route = p => p == null ? 'Sin desglose guardado' : p.perYear ? 'Según cada tramo del calendario' : !p.route ? 'No'
      : p.annual ? 'Sí, ahorro de cada año' : 'Sí, porcentaje fijo anterior';
    const old = before.budgetPlan, plan = imported.budgetPlan;
    if (old && plan && old.legacyIrpfTax !== plan.legacyIrpfTax) {
      const fixed = p => p.legacyIrpfTax == null ? 'Sin desglose' : pretty(p.legacyIrpfTax * 100) + ' %';
      add('IRPF fijo incluido en la referencia de Partidas', fixed(old), fixed(plan));
    }
    if (old && plan && !old.route && !plan.route && Boolean(old.annual) !== Boolean(plan.annual)) {
      const rule = p => p.annual ? 'Ahorro de cada año' : 'Porcentaje fijo anterior';
      add('Regla guardada de Partidas', rule(old), rule(plan));
    }
    if (route(old) !== route(plan)) add('Pasar lo recortado a pensiones', route(old), route(plan));
    if (old?.unassignedCut !== plan?.unassignedCut) {
      const amount = p => p?.unassignedCut ? pretty(p.unassignedCut * 100) + ' % del gasto recortable' : 'Sin desglose del exceso';
      add('Recorte sin asignar a partidas', amount(old), amount(plan));
    }
    for (const { id, label } of DEPARTMENTS) {
      const show = p => p?.cuts ? pretty(p.cuts[id] * 100) + ' %' : 'Sin desglose';
      if (old?.cuts?.[id] !== plan?.cuts?.[id]) add('Recorte · ' + label, show(old), show(plan));
    }
    for (const [key, name] of [['base', 'Asignación de partida'], ['tax', 'Impuestos en la asignación de partida'], ['rate', 'Gasto recortable sobre ingresos asignables']]) {
      // In an annual plan rate=0 is an unused field, not a measured zero.
      if (key === 'rate' && (old?.annual || plan?.annual)) continue;
      if (old && plan && old[key] !== plan[key]) add(name, pretty(old[key] * 100) + ' %', pretty(plan[key] * 100) + ' %');
    }
  }
  for (const { key, label } of LIMIT_FIELDS) {
    if (imported.limits && before.limits[key] !== imported.limits[key]) add(label, limitValue(key, before.limits[key]), limitValue(key, imported.limits[key]));
  }
  for (const [key, spec] of Object.entries(CALENDAR)) {
    const oldRows = byYear(previous[key]), newRows = byYear(next[key]);
    const years = [...new Set([...oldRows.keys(), ...newRows.keys()])].sort((a, b) => a - b);
    for (const year of years) {
      const old = oldRows.get(year), row = newRows.get(year);
      if (old && row && same(old, row)) continue;
      const title = spec.title + ' · ' + year;
      if (!old || !row) add(title, old ? 'Medida vigente' : 'Sin medida', row ? 'Se añade' : 'Se elimina');
      if (key === 'paymentAdjustments' && Boolean(old?.routeSavings) !== Boolean(row?.routeSavings)) {
        const annual = item => !item?.otherSpendingCut ? '—' : item.routeSavings ? 'Sí' : 'No';
        add(title + ' · Transferir el ahorro efectivo de cada año', annual(old), annual(row));
      }
      for (const field of spec.fields) {
        if (old?.[field.key] === row?.[field.key]) continue;
        const show = item => !item ? '—' : field.key === 'irpfPensionShare' && item.year === 2027 && item.irpfExtraPoints && item[field.key] == null
          ? 'Regla fija anterior' : pretty((item[field.key] ?? 0) * field.scale) + ' ' + field.unit;
        add(title + ' · ' + field.label, show(old), show(row));
      }
    }
  }
  const aliases = {
    aiAutomationShare: 'Horas de IA', robotAutomationShare: 'Horas de robots', publicAdminAutomationShare: 'Automatización pública',
    automationTargetYear: 'Año objetivo de automatización', pensionRevaluationMode: 'Regla de revalorización',
    riskHighIndex: 'Riesgo alto', riskModerateIndex: 'Riesgo moderado', riskSustainYears: 'Años de riesgo alto',
    closingClauseAnySystem: 'Freno para todos los sistemas'
  };
  for (const key of Object.keys(next)) {
    if (STORAGE_ONLY_KEYS.includes(key) || ['system', 'retro1985'].includes(key) || Object.hasOwn(CALENDAR, key) || same(previous[key], next[key])) continue;
    if (key === 'transitionTargetFunded' && (isFundedTransition(previous) || isFundedTransition(next))) continue;
    if (key === 'automationSchedule') {
      agendaChanges(previous, next, add);
      continue;
    }
    const row = ROWS.find(r => r.entry.key === key || r.entry.also?.includes(key));
    const label = key === 'retirementAge' ? 'Edad de referencia para jubilarse' : aliases[key] ?? row?.entry.name ?? key;
    const format = config => {
      const value = config[key];
      if (key === 'closingClause') return { 'off-strict': 'Apagado · estricta', off: 'Apagado · AIReF', airef: 'AIReF', strict: 'Estricta' }[value];
      if (key === 'retirementAge') return pretty(value) + ' años';
      if (key === 'mix') return ['payg', 'ndc', 'funded'].map(k => pretty(value[k] * 100) + ' %').join(' / ');
      if (['aiAutomationShare', 'robotAutomationShare', 'publicAdminAutomationShare', 'contributionRate', 'pensionBudgetShare'].includes(key)) return pretty(100 * value) + ' %';
      if (key === 'pensionRevaluationMode') return { cpi: 'IPC', 'cpi-points': 'Puntos frente al IPC', manual: 'Tipo nominal fijo' }[value];
      if (key === 'pensionRevaluationRate' && config.pensionRevaluationMode === 'cpi' && value) {
        return `${settingNumber(scaledSetting(value))} % guardado (inactivo con el IPC)`;
      }
      if (row?.entry.flag) return value ? 'Sí' : 'No';
      const control = row?.control;
      if (row?.entry.key === key && control?.type === 'range' && control.read) {
        const shown = control.read(config, config === previous ? next : previous);
        if (control.measure || key === 'replacementRate' || key === 'pensionRevaluationRate') return control.format(shown, config);
        if (typeof shown === 'number') return [settingNumber(shown), row.unit].filter(Boolean).join(' ');
      }
      return row?.control?.options?.find(([v]) => v === value)?.[1] ?? pretty(value);
    };
    const from = format(previous), to = format(next);
    add(label, from, from === to ? to + ' (cambios internos)' : to);
  }
  if (imported.preferences && !same(before.preferences ?? {}, imported.preferences)) {
    const previousRules = before.preferences ?? {};
    for (const key of new Set([...Object.keys(previousRules), ...Object.keys(imported.preferences)])) {
      const a = previousRules[key], b = imported.preferences[key];
      if (same(a, b)) continue;
      const slot = key.startsWith('recover-') ? ' · recuperación ' + (key.match(/^recover-([23])-/)?.[1] ?? 1) : '';
      const label = rule => rule ? alternativeLabel(rule) : 'Sin alternativa';
      const from = label(a), to = label(b);
      if (from !== to) add('Alternativas de comparación' + slot, from, to);
      else {
        // Even a dormant rule (e.g. a saved duration without a ramp) can change.
        for (const row of ROWS) {
          const field = row.entry.key;
          if (same(a[field], b[field])) continue;
          const show = value => row.control?.options?.find(([k]) => k === value)?.[1]
            ?? (field === 'mix' ? Object.values(value ?? {}).map(pretty).join('/') : pretty(value));
          add('Alternativas de comparación' + slot + ' · ' + scenarioSystemName(a) + ' · ' + row.entry.name, show(a[field]), show(b[field]));
        }
      }
    }
  }
  return changes;
}

// Reading a key says nothing about whether it was accepted or changed anything.
// Only replaceWhole commits the scenario and adds one entry to the undo history.
export async function importModel(bytes, name, { readCurrentState, sameConfig, confirmImport, replaceWhole, requireReview = false }) {
  const before = readCurrentState();
  const imported = await parseImportedModelFile(bytes, name, before.config, before.limits, before.budgetPlan, before.squeezePlan);
  const { selectedYear, limits, modelName, notes = [], notice, budgetPlan, squeezePlan } = imported;
  // Only a full backup carries compatibility data across. Patches change visible settings.
  const config = imported.complete ? imported.config : { ...imported.config,
    ...Object.fromEntries(STORAGE_ONLY_KEYS.map(key => [key, before.config[key]])) };

  if (!imported.preferences && Object.keys(before.preferences ?? {}).length) {
    const patch = !imported.complete || imported.edits > 0;
    imported.preferences = patch || sameConfig(before.config, config)
      ? rememberSystem(before.preferences, before.config, systemChoice(config), null) : {};
    if (!Object.keys(imported.preferences).length) notes.push('Esta sustitución descarta las alternativas temporales. Los escenarios guardados se conservan.');
  }
  const kept = [limits ? '' : 'tus límites', selectedYear ? '' : 'el año consultado'].filter(Boolean).join(' y ');
  const retained = kept ? `Se conserva${limits ? '' : 'n'} ${kept}.` : '';
  if (requireReview || imported.preferences || notice || notes.length || imported.edits > 0 || !imported.complete) {
    const changes = importChanges(before, imported, sameConfig);
    const confirmed = await confirmImport({ name, modelName, notice, notes, retained, changes, complete: imported.complete });
    if (!changes.length) return `Sin cambios al leer ${name}. Se mantiene el escenario abierto.`;
    if (!confirmed) {
      return `Importación cancelada. No se han aplicado cambios de ${name}.`;
    }
  }
  // Another tab can change the scenario while the file is being read or reviewed.
  if (!sameConfig(before, readCurrentState())) return 'El escenario ha cambiado durante la importación. Vuelve a abrir el archivo para revisarlo con el escenario actual.';
  if ((!imported.preferences || sameConfig(before.preferences ?? {}, imported.preferences))
      && sameConfig(config, before.config) && sameConfig(squeezePlan ?? null, before.squeezePlan ?? null)
      && sameConfig(budgetPlan ?? null, before.budgetPlan ?? null) && (!limits || sameConfig(limits, before.limits)) && (!selectedYear || selectedYear === before.selectedYear)) {
    return `Sin cambios al leer ${name}. Se mantiene el escenario abierto.`;
  }
  replaceWhole(config, { selectedYear, limits, ...(imported.preferences ? { preferences: imported.preferences } : {}), ...(squeezePlan ? { squeezePlan } : {}), ...(budgetPlan ? { budgetPlan } : {}) });
  return [`Importado ${name} · «${modelName}».`, retained, 'Deshacer restaura los ajustes y los límites.'].filter(Boolean).join(' ');
}
