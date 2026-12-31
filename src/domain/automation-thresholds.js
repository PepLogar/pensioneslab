import { ranges } from './automation-work.js';
import { financePath, surplus } from './automation-finance.js';
import { matchesTerms } from './automation-contracts.js';

// Every probe belongs to every target. Refine the earliest observed crossing
// again if a point sampled for another goal changes it. Never claim global
// monotonicity or the absence of narrow passing intervals.
function crossings(evaluate, probes, goals) {
  const samples = new Map();
  const at = x => {
    if (!samples.has(x)) samples.set(x, evaluate(x));
    return samples.get(x);
  };
  probes.forEach(at);
  let before;
  const hits = {};
  do {
    before = samples.size;
    for (const goal of goals) {
      const grid = [...samples.keys()].sort((a, b) => a - b);
      const i = grid.findIndex(x => at(x)[goal] === true);
      if (i < 0) { hits[goal] = null; continue; }
      const upper = grid[i], lower = grid[i - 1] ?? null;
      if (lower != null && upper - lower > 1) at(Math.floor((lower + upper) / 2));
      hits[goal] = { upper, lower, pending: at(upper).pending ?? null,
        effectiveNet: at(upper).effectiveNet, reversal: grid.slice(i + 1).some(x => at(x)[goal] === false) };
    }
  } while (samples.size > before);
  return hits;
}

export function bisectTargets(evaluate, settings) {
  const [lo, hi] = ranges.machine;
  const probes = [lo, 125, 150, 200, 300, hi];
  if (Number.isInteger(settings.machine)) probes.push(settings.machine);
  const hits = crossings(evaluate, probes,
    ['restore', 'balance', 'full', 'dynamic', 'stress']);
  for (const [goal, hit] of Object.entries(hits)) {
    if (!hit) continue;
    hits[goal] = { machine: hit.upper, below: hit.lower, reversal: hit.reversal,
      pending: goal === 'stress' ? hit.pending : null,
      net: hit.effectiveNet === undefined && settings.equipment !== 'stock' ?
        hit.upper / 100 * (1 - (settings.operation + settings.investment) / 100) : hit.effectiveNet ?? null };
  }
  return hits;
}

const treasury = (run, physical, s, base) => financePath(run.rows, physical, run.config, s, base,
  s.issuance === 'indexed', s.conversion, s.legacy);

export function thresholdSeries(run, settings) {
  const physical = run.rows.map((r, i) => surplus(r, run.control[i], settings));
  const baseline = treasury(run, physical, settings, 'none');
  const taxed = treasury(run, physical, settings, 'net');
  return physical.map((p, i) => {
    const extra = taxed.years[i].tax;
    const gross = p.machine + p.publicMachine;
    const cost = p.operating + p.investment + p.publicCost;
    const effectiveNet = gross > 0 ? settings.machine / 100 * (1 - cost / gross) : null;
    return { effectiveNet, restore: extra >= p.gap, balance: extra >= -p.basePrimary,
      full: extra >= -baseline.years[i].state, dynamic: taxed.years[i].state >= 0,
      stress: taxed.stress == null, pending: taxed.pending };
  });
}

// Vary only the percentage of positive surplus. The same rate applies from
// the start. Reprice the Treasury, including risk and its full history, without
// touching cohorts. Cache just annual balances and the first cash warning.
export function rateSearch(prepared, result) {
  const { settings, paths, physical } = result;
  const cache = new Map();
  function save(rate, path) {
    const point = { state: path.years.map(r => r.state), stress: path.stress,
      pending: path.pending, stable: path.stable, endYears: path.years.at(-1).years };
    cache.set(rate, point);
    return point;
  }
  for (const path of paths.slice(1).filter(p => matchesTerms(p, settings))) {
    if (path.base === 'none') save(0, path);
    if (path.base === 'net') save(settings.tax, path);
  }
  const at = rate => cache.get(rate) ?? save(rate,
    treasury(prepared, physical, { ...settings, tax: rate }, 'net'));
  return year => {
    const i = physical.findIndex(p => p.year === year);
    if (i <= 0) throw new RangeError('Elige un año entre 2027 y 2070.');
    const first = physical.findIndex(p => p.net > 0);
    const annualBase = first >= 0 && first <= i;
    const probes = first < 0 ? [0] : Array.from({ length: 11 }, (_, i) => i * 1000);
    if (first >= 0 && Number.isInteger(settings.tax * 100)) probes.push(settings.tax * 100);
    // Integer hundredths of a percentage point, including both endpoints.
    const found = crossings(x => {
      const r = at(x / 100);
      return { close: r.state[i] >= 0, stress: r.stress == null, stable: r.stable, pending: r.pending };
    }, probes, ['close', 'stress', 'stable']);
    const describe = (hit, hasBase) => hit
      ? { rate: hit.upper / 100, below: hit.lower == null ? null : hit.lower / 100, reversal: hit.reversal }
      : { rate: null, reason: hasBase ? 'unobserved' : 'no-base' };
    const full = first < 0 ? at(0) : at(100);
    const stress = describe(found.stress, first >= 0);
    stress.pending = found.stress?.pending ?? null;
    const stable = describe(found.stable, first >= 0);
    return { year, close: describe(found.close, annualBase), stress, stable,
      stateAt100: full.state[i], stressAt100: full.stress, pendingAt100: full.pending, stableAt100: full.stable,
      endYearsAt100: full.endYears };
  };
}

// A production change, unlike a tax change, requires new cohorts. Keep only
// the tests per year for each simulation, including probes from earlier years.
export function thresholdSearch(prepared, settings, progress = () => {}) {
  const cache = new Map();
  return year => {
    const i = prepared.rows.findIndex(r => r.year === year);
    if (i <= 0) throw new RangeError('Elige un año entre 2027 y 2070.');
    if (!prepared.rows.slice(0, i + 1).some(r => r.futureScenario.automatedShare > 0)) return null;
    return bisectTargets(machine => {
      if (!cache.has(machine)) {
        progress(`Probando producción por tarea del ${machine} %…`);
        const run = machine === settings.machine ? prepared : prepared.atMachine(machine);
        cache.set(machine, thresholdSeries(run, { ...settings, machine }));
      }
      return cache.get(machine)[i];
    }, settings);
  };
}
