// «Gráficos» (graficos.html): the lines of a chart, read from the same series as the CSV export
// (src/domain/series-dictionary.js), so a chart and the file show the same figures. A chart holds
// variables of one unit; amounts can be shown in euros of 2026, in euros of each year or in % of GDP.
// Pure: no DOM.
import { SERIES_VARIABLES, SERIES_UNITS, seriesContext } from './series-dictionary.js';

export const VARIABLES = new Map(SERIES_VARIABLES.map(v => [v.id, v]));

export const VIEWS = Object.freeze({
  native: 'tal cual',
  nominal: 'en euros de cada año',
  gdp: 'en % del PIB'
});

/** The views a unit allows: amounts in real euros can also be nominal; aggregates also a share of GDP. */
export function viewsFor(unit) {
  if (unit === 'meur2026') return ['native', 'nominal', 'gdp'];
  if (unit === 'eur2026') return ['native', 'nominal'];
  return ['native'];
}

/** Keep a common unit and time basis on each axis. Old saved selections can
 * still contain several bases and are rendered as separate panels below. */
export function sameAxis(a, b) {
  return a.unit === b.unit && a.period === b.period;
}

export function axisUnit(unit, view, period = '') {
  let label = SERIES_UNITS[unit]?.text ?? unit;
  if (view === 'gdp') label = '% del PIB del mismo año';
  if (view === 'nominal') label = unit === 'meur2026' ? 'millones de euros de cada año' : 'euros de cada año';
  return period ? label + ' · ' + period : label;
}

function valueIn(view, variable, point, context) {
  let value;
  try { value = variable.get(point, context); } catch { return null; }
  if (!Number.isFinite(value)) return null;
  if (view === 'nominal') {
    if (variable.id === 'intereses_acumulados') return context.nominalInterest.get(point.year) ?? null;
    // At opening the fund still has the previous close's prices, before this year's flows.
    const index = variable.id === 'fondos_inicio' ? context.openingPrices.get(point.year) : point.priceIndex;
    return index > 0 ? value * index : null;
  }
  // Millions of euros of 2026 over GDP in euros of 2026 (the engine's real amounts).
  if (view === 'gdp') return point.gdp > 0 ? value * 1e6 / point.gdp * 100 : null;
  return value;
}

/**
 * @param {{ key: string, label: string, result: object }[]} runs  the scenario and the systems
 * @param {{ variables: string[], systems: string[], from: number, to: number, view: string }} spec
 * @returns {{ from: number, to: number, unit: string|null, lines: { system: string, systemLabel: string, variable: string, variableName: string, points: [number, number|null][] }[] }}
 */
export function chartLines(runs, spec) {
  const variables = spec.variables.map(id => VARIABLES.get(id)).filter(Boolean);
  const unit = variables[0]?.unit ?? null;
  const same = variables.filter(v => v.unit === unit);
  const view = viewsFor(unit).includes(spec.view) ? spec.view : 'native';
  const lines = [];
  const periods = [...new Set(same.map(v => v.period))];
  for (const run of runs.filter(r => spec.systems.includes(r.key))) {
    const context = seriesContext(run.result);
    if (view === 'nominal' && same.some(v => v.id === 'fondos_inicio')) {
      // Include the year just outside the chart, even 2025 in the 1985 counterfactual.
      const all = [...(run.result?.historicalYears ?? []), ...context.years];
      context.openingPrices = new Map(all.map(p => [p.year + 1, p.priceIndex]));
    }
    const years = context.years.filter(p => p.year >= spec.from && p.year <= spec.to);
    // Unknown award counts are different from a known interval without retirements.
    const noAwards = years.length > 0 && years.length === spec.to - spec.from + 1
      && years.every((p, i) => p.year === spec.from + i && p.newRetirementAwards === 0);
    for (const variable of same) {
      const awardSeries = variable.id === 'pension_publica_de_las_altas' || variable.id === 'pension_publica_cobrada_de_las_altas';
      lines.push({ system: run.key, systemLabel: run.label, variable: variable.id, variableName: variable.name,
        noAwards: awardSeries && noAwards,
        points: years.map(p => [p.year, valueIn(view, variable, p, context)]) });
    }
  }
  // A missing value at either end must not shorten the requested period.
  const data = { from: spec.from, to: spec.to, unit, view, lines };
  if (periods.length < 2) return { ...data, axis: unit ? axisUnit(unit, view, periods[0]) : '' };
  // No conversions or dropped series, even for a saved nominal chart.
  const panels = periods.map(period => {
    const variables = same.filter(v => v.period === period);
    const names = variables.map(v => v.name).join(' · ');
    return { axis: names + ' · ' + axisUnit(unit, view, period),
      lines: lines.filter(line => VARIABLES.get(line.variable).period === period) };
  });
  return { ...data, panels, axis: 'Escalas separadas según la periodicidad de cada serie.' };
}
