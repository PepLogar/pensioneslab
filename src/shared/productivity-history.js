// Productivity and wages as in Spain since 1995: an option in 1.97, the default since 1.98 (the author, 28/11/2026:
// «si no hay un milagro», on today's course this is what to expect; there is no credible sign of the change the
// Ageing Report needs, beyond good wishes). The Ageing Report 2024 assumes that output per worker, and with it the real wage,
// speeds up from 0.65 % a year in 2026 to 1.85 % in 2042, because total factor productivity converges to a common
// 0.8 % a year and Spain catches up with richer countries (S, a convention of the Commission and the member states).
// Spain has not done that: output per employed person grew 0.4 % a year since 1995, and per hour 0.6 % (O: R. Doménech,
// BBVA Research from INE, Funcas, 2/4/2025, slide 5). With this option on, from 2028 neither the engine's output per
// worker nor its real wage grows faster than 0.4 % a year; a year the Ageing Report puts lower keeps its own figure.
// 2027 stays as it is (its wage growth is the AMECO one, src/wage-path-v6.js). With «Empleo e inflación hasta 2030 como
// prevé la AIReF» on (the default), the ceiling starts in 2031: until 2030 the AIReF's table already holds its own
// productivity, and real GDP grows as hers (src/shared/short-run-employment.js), as the console's deviations do. The deviation of «Productividad y
// salarios» still adds on top. Since 1.98 the key is always in the cache key and in the config the result echoes.
// 3.0-a (Mesa 007 closure, decision 1A of Pep, 4/12/2026): the five systems start in the same world, the Ageing Report's
// productivity, so the comparison is clean: the key is off by default. Spain's stagnation stays one click away, in sight
// in «El mundo», to try it on any system.
// Pure functions.

export const PRODUCTIVITY_HISTORY_DEFAULTS = Object.freeze({ productivityHistoric: 0, spendingAdaptation: 1 });
export const PRODUCTIVITY_HISTORY_RANGES = Object.freeze({ productivityHistoric: [0, 1, true], spendingAdaptation: [0, 1] });

/** Output per employed person in Spain, average real growth a year since 1995 (O, see above). */
export const HISTORIC_GROWTH = 0.004;
/** First year the ceiling acts: 2028, or 2031 with the AIReF's short run (its table holds 2027–2030). */
export const HISTORIC_FROM = 2028;
export const HISTORIC_FROM_AFTER_SHORT_RUN = 2031;
export const historicFrom = config => config?.airefShortRunEmployment ? HISTORIC_FROM_AFTER_SHORT_RUN : HISTORIC_FROM;

export const productivityHistoryActive = config => Number(config?.productivityHistoric) === 1;

/** The same index with the yearly growth limited to HISTORIC_GROWTH from `from`. `index` is a Map year → level. */
export function cappedIndex(index, from = HISTORIC_FROM) {
  const years = [...index.keys()].sort((a, b) => a - b), capped = new Map();
  for (const year of years) {
    if (year < from || !index.has(year - 1)) { capped.set(year, index.get(year)); continue; }
    const growth = index.get(year) / index.get(year - 1) - 1;
    capped.set(year, capped.get(year - 1) * (1 + Math.min(growth, HISTORIC_GROWTH)));
  }
  return capped;
}

