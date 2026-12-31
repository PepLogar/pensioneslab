// The one-year market fall of the scenario (config.marketShock): a deviation of the funds' real return in 2035.
// Before PL-4.0 (Mesa 008) these two lines lived in the levers of the fifth system; they act in every system.
export const MARKET_SHOCK_YEAR = 2035;
// Floor on the combined annual return factor in risk runs, distinct from the ±50 p.p. draw limit.
export const MIN_MARKET_FACTOR = 0.05;
export const marketShockFor = (year, config) => year === MARKET_SHOCK_YEAR ? Number(config?.marketShock) || 0 : 0;
