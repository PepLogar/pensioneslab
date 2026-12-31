// A diversified pension portfolio, 1985–2025, annual, in percent (O): what the fund of the experiment since 1985 earns
// in those years (src/retrospective-model-1985.js, 1.99.0), so that the fund and the debt are both measured with history
// (the author, 28/11/2026, after an outside review).
// - stocks: S&P 500 with dividends; bonds: US Treasury bond, 10-year. Aswath Damodaran, NYU Stern, «Historical Returns on
//   Stocks, Bonds and Bills», histretSP.html, updated 5/1/2026. Read 28/11/2026.
// - usInflation: US CPI-U, all items, not seasonally adjusted, December over December (BLS, series CPIAUCNS in FRED),
//   as the calendar-year returns. Read 28/11/2026.
// The portfolio is 70 % stocks and 30 % bonds, rebalanced each year, real with US inflation (S). It stands in for a
// global portfolio: US stocks did better than world stocks after 2010, and the returns are in dollars, without the
// exchange rate. Values as published.
export const GLOBAL_PORTFOLIO = Object.freeze({
  id: 'damodaran-70-30-us-cpi-1985-2025',
  sources: Object.freeze([
    Object.freeze({ id: 'histretSP', url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html', table: 'Damodaran, rentabilidades anuales de bolsa y bonos de EE. UU.' }),
    Object.freeze({ id: 'CPIAUCNS', url: 'https://fred.stlouisfed.org/series/CPIAUCNS', table: 'BLS, IPC de EE. UU. (FRED)' })
  ]),
  stockWeight: 0.7,
  firstYear: 1985,
  lastYear: 2025,
  years: Object.freeze({
    1985: Object.freeze({ stocks: 31.24, bonds: 25.71, usInflation: 3.7987 }),
    1986: Object.freeze({ stocks: 18.49, bonds: 24.28, usInflation: 1.0979 }),
    1987: Object.freeze({ stocks: 5.81, bonds: -4.96, usInflation: 4.4344 }),
    1988: Object.freeze({ stocks: 16.54, bonds: 8.22, usInflation: 4.4194 }),
    1989: Object.freeze({ stocks: 31.48, bonds: 17.69, usInflation: 4.6473 }),
    1990: Object.freeze({ stocks: -3.06, bonds: 6.24, usInflation: 6.1063 }),
    1991: Object.freeze({ stocks: 30.23, bonds: 15, usInflation: 3.0643 }),
    1992: Object.freeze({ stocks: 7.49, bonds: 9.36, usInflation: 2.9007 }),
    1993: Object.freeze({ stocks: 9.97, bonds: 14.21, usInflation: 2.7484 }),
    1994: Object.freeze({ stocks: 1.33, bonds: -8.04, usInflation: 2.6749 }),
    1995: Object.freeze({ stocks: 37.2, bonds: 23.48, usInflation: 2.5384 }),
    1996: Object.freeze({ stocks: 22.68, bonds: 1.43, usInflation: 3.3225 }),
    1997: Object.freeze({ stocks: 33.1, bonds: 9.94, usInflation: 1.7024 }),
    1998: Object.freeze({ stocks: 28.34, bonds: 14.92, usInflation: 1.6119 }),
    1999: Object.freeze({ stocks: 20.89, bonds: -8.25, usInflation: 2.6846 }),
    2000: Object.freeze({ stocks: -9.03, bonds: 16.66, usInflation: 3.3868 }),
    2001: Object.freeze({ stocks: -11.85, bonds: 5.57, usInflation: 1.5517 }),
    2002: Object.freeze({ stocks: -21.97, bonds: 15.12, usInflation: 2.3769 }),
    2003: Object.freeze({ stocks: 28.36, bonds: 0.38, usInflation: 1.8795 }),
    2004: Object.freeze({ stocks: 10.74, bonds: 4.49, usInflation: 3.2556 }),
    2005: Object.freeze({ stocks: 4.83, bonds: 2.87, usInflation: 3.4157 }),
    2006: Object.freeze({ stocks: 15.61, bonds: 1.96, usInflation: 2.5407 }),
    2007: Object.freeze({ stocks: 5.48, bonds: 10.21, usInflation: 4.0813 }),
    2008: Object.freeze({ stocks: -36.55, bonds: 20.1, usInflation: 0.0914 }),
    2009: Object.freeze({ stocks: 25.94, bonds: -11.12, usInflation: 2.7213 }),
    2010: Object.freeze({ stocks: 14.82, bonds: 8.46, usInflation: 1.4957 }),
    2011: Object.freeze({ stocks: 2.1, bonds: 16.04, usInflation: 2.9624 }),
    2012: Object.freeze({ stocks: 15.89, bonds: 2.97, usInflation: 1.741 }),
    2013: Object.freeze({ stocks: 32.15, bonds: -9.1, usInflation: 1.5017 }),
    2014: Object.freeze({ stocks: 13.52, bonds: 10.75, usInflation: 0.7565 }),
    2015: Object.freeze({ stocks: 1.38, bonds: 1.28, usInflation: 0.7295 }),
    2016: Object.freeze({ stocks: 11.77, bonds: 0.69, usInflation: 2.0746 }),
    2017: Object.freeze({ stocks: 21.61, bonds: 2.8, usInflation: 2.1091 }),
    2018: Object.freeze({ stocks: -4.23, bonds: -0.02, usInflation: 1.9102 }),
    2019: Object.freeze({ stocks: 31.21, bonds: 9.64, usInflation: 2.2851 }),
    2020: Object.freeze({ stocks: 18.02, bonds: 11.33, usInflation: 1.362 }),
    2021: Object.freeze({ stocks: 28.47, bonds: -4.42, usInflation: 7.0364 }),
    2022: Object.freeze({ stocks: -18.04, bonds: -17.83, usInflation: 6.4544 }),
    2023: Object.freeze({ stocks: 26.06, bonds: 3.88, usInflation: 3.3521 }),
    2024: Object.freeze({ stocks: 24.88, bonds: -1.64, usInflation: 2.8881 }),
    2025: Object.freeze({ stocks: 17.78, bonds: 7.8, usInflation: 2.6771 })
  })
});

/** The portfolio's real return in a year, as a share (0.05 = 5 %). */
export function portfolioRealReturn(year) {
  const y = GLOBAL_PORTFOLIO.years[year];
  if (!y) return null;
  const nominal = GLOBAL_PORTFOLIO.stockWeight * y.stocks + (1 - GLOBAL_PORTFOLIO.stockWeight) * y.bonds;
  return (1 + nominal / 100) / (1 + y.usInflation / 100) - 1;
}
