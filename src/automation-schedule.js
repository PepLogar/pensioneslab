// Calendar years refer to the current Spanish opening, including in the retrospective model.
const FIRST = 2027, LAST = 2070;
const channels = ['ai', 'robots', 'admin'];
const validated = new WeakSet();

function storedFields(value, keys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      ![null, Object.prototype].includes(Object.getPrototypeOf(value)) ||
      Reflect.ownKeys(value).length !== keys.length) {
    throw new TypeError('Campos no válidos en ' + label);
  }
  const copy = {};
  for (const key of keys) {
    const field = Object.getOwnPropertyDescriptor(value, key);
    if (!field || !Object.hasOwn(field, 'value')) throw new TypeError('Falta el valor ' + label + '.' + key);
    copy[key] = field.value;
  }
  return copy;
}

function calendarYear(year) {
  if (!Number.isInteger(year) || year < FIRST || year > LAST) throw new RangeError('El año debe estar entre 2027 y 2070.');
}
function fraction(value) {
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError('El porcentaje debe estar entre 0 y 100 %.');
}
function disjoint(ai, robots) {
  if (ai + robots > 1) throw new RangeError('La IA y los robots juntos superan el 100 % de las horas.');
}

/** Validate and copy both drafts. A null plan preserves the original linear adoption calendar. */
export function validateAutomationSchedule(value) {
  if (value === null || validated.has(value)) return value;
  const plan = storedFields(value, ['mode', 'continuous', 'interpolation', 'points'], 'la agenda de automatización');
  if (!['continuous', 'milestones'].includes(plan.mode)) throw new RangeError('Selecciona el modo continuo o por hitos.');
  if (!['smooth', 'step'].includes(plan.interpolation)) throw new RangeError('Selecciona interpolación suave o escalón.');
  plan.continuous = storedFields(plan.continuous, channels, 'la senda continua');
  for (const channel of channels) {
    const track = storedFields(plan.continuous[channel], ['start', 'step', 'acceleration', 'cap'], channel);
    calendarYear(track.start);
    fraction(track.step);
    fraction(track.cap);
    if (!Number.isFinite(track.acceleration) || track.acceleration < 0) throw new RangeError('La aceleración anual debe ser finita y no negativa.');
    plan.continuous[channel] = Object.freeze(track);
  }
  disjoint(plan.continuous.ai.cap, plan.continuous.robots.cap);
  const rows = plan.points;
  if (!Array.isArray(rows) || !rows.length || rows.length > LAST - FIRST + 1 || Reflect.ownKeys(rows).length !== rows.length + 1) {
    throw new RangeError('Indica entre uno y cuarenta y cuatro hitos de automatización.');
  }
  let previous = FIRST - 1;
  plan.points = Array.from({ length: rows.length }, (_, i) => {
    const field = Object.getOwnPropertyDescriptor(rows, String(i));
    if (!field || !Object.hasOwn(field, 'value')) throw new TypeError('Cada año necesita una fila de valores.');
    const point = storedFields(field.value, ['year', ...channels], 'un hito');
    calendarYear(point.year);
    if (point.year <= previous) throw new RangeError('Los años de los hitos deben ser únicos y crecientes.');
    previous = point.year;
    for (const channel of channels) fraction(point[channel]);
    disjoint(point.ai, point.robots);
    return Object.freeze(point);
  });
  Object.freeze(plan.continuous);
  Object.freeze(plan.points);
  validated.add(plan);
  return Object.freeze(plan);
}

function historicalTargets(c) {
  return { ai: c.aiAutomationShare ?? 0, robots: c.robotAutomationShare ?? 0, admin: c.publicAdminAutomationShare ?? 0 };
}

/** The two visible modes start from the scenario being edited, including its legacy target and date. */
export function editableAutomationSchedule(c = {}) {
  if (c.automationSchedule != null) return structuredClone(validateAutomationSchedule(c.automationSchedule));
  const target = c.automationTargetYear ?? 2030, levels = historicalTargets(c);
  const continuous = Object.fromEntries(channels.map(channel => [channel, {
    start: FIRST, step: levels[channel] / (target - FIRST + 1), acceleration: 0, cap: levels[channel]
  }]));
  return { mode: 'continuous', continuous, interpolation: 'smooth', points: [{ year: target, ...levels }] };
}

function continuousLevel(year, track) {
  const count = year - track.start + 1;
  if (count <= 0 || track.step === 0 || track.cap === 0) return 0;
  if (track.acceleration === 0) return Math.min(track.cap, count * track.step);
  let level = 0, increment = track.step;
  for (let i = 0; i < count && level < track.cap; i++) {
    level = Math.min(track.cap, level + increment);
    increment *= 1 + track.acceleration;
  }
  return level;
}

function milestonesAt(year, plan) {
  if (year < plan.points[0].year) return { ai: 0, robots: 0, admin: 0 };
  const next = plan.points.findIndex(point => point.year > year);
  const from = next < 0 ? plan.points.at(-1) : plan.points[next - 1];
  if (next < 0 || year === from.year || plan.interpolation === 'step') return { ai: from.ai, robots: from.robots, admin: from.admin };
  const to = plan.points[next], t = (year - from.year) / (to.year - from.year);
  const w = t * t * (3 - 2 * t);
  // All channels use the same convex interpolation; even when AI replaces robots the two remain disjoint.
  const blend = key => (1 - w) * from[key] + w * to[key];
  const ai = blend('ai');
  return { ai, robots: Math.min(1 - ai, blend('robots')), admin: blend('admin') };
}

export function automationMaxima(c = {}) {
  const plan = validateAutomationSchedule(c.automationSchedule ?? null);
  if (plan?.mode === 'milestones') {
    const peak = key => Math.max(...plan.points.map(p => p[key]));
    return { ai: peak('ai'), robots: peak('robots'), admin: peak('admin'), combined: Math.max(...plan.points.map(p => p.ai + p.robots)) };
  }
  const levels = plan ? Object.fromEntries(channels.map(key => [key, continuousLevel(LAST, plan.continuous[key])])) : historicalTargets(c);
  return { ...levels, combined: levels.ai + levels.robots };
}

export function automationLevelsAt(year, c = {}, baseYear = 2026) {
  const plan = validateAutomationSchedule(c.automationSchedule ?? null);
  if (!plan) {
    const progress = Math.max(0, Math.min(1, (year - baseYear) / ((c.automationTargetYear ?? 2030) - baseYear)));
    const targets = historicalTargets(c);
    return { ai: targets.ai * progress, robots: targets.robots * progress, admin: targets.admin * progress, progress };
  }
  if (year <= baseYear) return { ai: 0, robots: 0, admin: 0, progress: 0 };
  const byYear = plan.mode === 'milestones';
  const levels = byYear ? milestonesAt(year, plan) : Object.fromEntries(channels.map(key => [key, continuousLevel(year, plan.continuous[key])]));
  // A later milestone or a ceiling not yet reached cannot change today's progress.
  // Maxima are only for validation. The implicit calendar above still drives legacy pay and public savings.
  return { ...levels, progress: levels.ai + levels.robots };
}
