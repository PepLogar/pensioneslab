import { editableAutomationSchedule } from '../automation-schedule.js';
import { num } from '../shared/number-format.js';

export const AUTOMATION_CHANNELS = Object.freeze({ ai: 'IA', robots: 'Robots', admin: 'Administración pública' });

/** The assumptions of the active schedule, in the same units as the console. */
export function automationAssumptions(config) {
  const plan = editableAutomationSchedule(config);
  const pct = value => num(value * 100, 4);
  if (plan.mode === 'milestones') {
    const interpolation = plan.interpolation === 'smooth' ? 'interpolación suave' : 'escalón';
    const rows = plan.points.map(p => `${p.year}: ${pct(p.ai)} % / ${pct(p.robots)} % / ${pct(p.admin)} %`);
    return [{ title: 'Automatización por hitos', text: `Calendario con ${interpolation}. IA / robots / Administración: ${rows.join(' · ')}. Antes del primer hito los niveles son cero y tras el último se mantienen.` }];
  }
  return Object.entries(AUTOMATION_CHANNELS).map(([key, name]) => {
    const { start, step, acceleration, cap } = plan.continuous[key];
    return { title: `Senda continua · ${name}`, text: `Desde ${start}, incremento inicial de ${pct(step)} puntos, aceleración anual del incremento del ${pct(acceleration)} % y techo del ${pct(cap)} %.` };
  });
}
