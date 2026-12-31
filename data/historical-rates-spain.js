// Spain, 1984–2025, annual, in percent (O). Used by the experiment since 1985 (src/retrospective-model-1985.js, 1.99.0)
// in place of its fixed 4 % nominal rate, 2 % inflation and 2.2 % real growth up to 2026 (the author, 28/11/2026, after an
// outside review: the fixed rate left out the years of near-zero rates, and fixed growth left out the fast growth of
// 1986–2007 that eroded the debt).
// - bond10y: 10-year government bond yield. OECD, Main Economic Indicators, «Long-Term Government Bond Yields: 10-Year:
//   Main (Including Benchmark) for Spain», series IRLTLT01ESA156N in FRED (Federal Reserve Bank of St. Louis). Read 28/11/2026.
// - cpi: consumer price inflation. World Bank, World Development Indicators, «Inflation, consumer prices for Spain»,
//   series FPCPITOTLZGESP in FRED (IMF International Financial Statistics). Read 28/11/2026.
// - gdpReal: real GDP growth. World Bank, World Development Indicators, NY.GDP.MKTP.KD.ZG for Spain, API updated
//   11/11/2026. Read 28/11/2026.
// That the State's new debt each year costs the 10-year yield is an assumption of the simulator (S): Spain also issued
// shorter debt, cheaper in most years. Values as published, not rounded.
export const HISTORICAL_RATES_SPAIN = Object.freeze({
  id: 'oecd-10y-worldbank-cpi-gdp-1984-2025',
  sources: Object.freeze([
    Object.freeze({ id: 'IRLTLT01ESA156N', url: 'https://fred.stlouisfed.org/series/IRLTLT01ESA156N', table: 'OCDE, bono a 10 años de España (FRED)' }),
    Object.freeze({ id: 'FPCPITOTLZGESP', url: 'https://fred.stlouisfed.org/series/FPCPITOTLZGESP', table: 'Banco Mundial, inflación de España (FRED)' }),
    Object.freeze({ id: 'NY.GDP.MKTP.KD.ZG', url: 'https://api.worldbank.org/v2/country/ESP/indicator/NY.GDP.MKTP.KD.ZG', table: 'Banco Mundial, crecimiento real del PIB de España' })
  ]),
  firstYear: 1984,
  lastYear: 2025,
  years: Object.freeze({
    1984: Object.freeze({ bond10y: 16.5225, cpi: 11.280267632944, gdpReal: 1.78468751370853 }),
    1985: Object.freeze({ bond10y: 13.3675, cpi: 8.8144577225462, gdpReal: 2.3214357659951 }),
    1986: Object.freeze({ bond10y: 11.3541666666667, cpi: 8.79493686437603, gdpReal: 3.25332169179885 }),
    1987: Object.freeze({ bond10y: 12.8133333333333, cpi: 5.24802308346994, gdpReal: 5.54712273579352 }),
    1988: Object.freeze({ bond10y: 11.7441666666667, cpi: 4.83726428639404, gdpReal: 5.09432412898086 }),
    1989: Object.freeze({ bond10y: 13.6005833333333, cpi: 6.79143538043898, gdpReal: 4.82703031299745 }),
    1990: Object.freeze({ bond10y: 14.6775, cpi: 6.72182395925027, gdpReal: 3.7813935513235 }),
    1991: Object.freeze({ bond10y: 12.3605509803922, cpi: 5.93420907304465, gdpReal: 2.54600049647455 }),
    1992: Object.freeze({ bond10y: 11.69519017324, cpi: 5.92454136915176, gdpReal: 0.929215482921151 }),
    1993: Object.freeze({ bond10y: 10.2107947102605, cpi: 4.56906679311271, gdpReal: -1.03149183695307 }),
    1994: Object.freeze({ bond10y: 9.99779112459178, cpi: 4.71841258754553, gdpReal: 2.38319537908909 }),
    1995: Object.freeze({ bond10y: 11.2709351370851, cpi: 4.67380418540336, gdpReal: 2.75749400293542 }),
    1996: Object.freeze({ bond10y: 8.73646118515987, cpi: 3.5588447271572, gdpReal: 2.60741117110229 }),
    1997: Object.freeze({ bond10y: 6.40153466489016, cpi: 1.97107179798484, gdpReal: 3.58729972356299 }),
    1998: Object.freeze({ bond10y: 4.83292649826972, cpi: 1.83433794717394, gdpReal: 4.30197745333581 }),
    1999: Object.freeze({ bond10y: 4.72731143834554, cpi: 2.31034336802886, gdpReal: 4.40886545305924 }),
    2000: Object.freeze({ bond10y: 5.52586605994015, cpi: 3.43351657103988, gdpReal: 5.20064125553942 }),
    2001: Object.freeze({ bond10y: 5.11528379680536, cpi: 3.58983367750045, gdpReal: 3.91908880808811 }),
    2002: Object.freeze({ bond10y: 4.95764101207399, cpi: 3.06545608883828, gdpReal: 2.75545611564098 }),
    2003: Object.freeze({ bond10y: 4.12304358475239, cpi: 3.03913607750866, gdpReal: 2.9392895953076 }),
    2004: Object.freeze({ bond10y: 4.10414294497773, cpi: 3.03948378753384, gdpReal: 3.1145314799161 }),
    2005: Object.freeze({ bond10y: 3.38634953494573, cpi: 3.36831426094891, gdpReal: 3.5512255846125 }),
    2006: Object.freeze({ bond10y: 3.7843100653203, cpi: 3.51581026918125, gdpReal: 4.04343515605099 }),
    2007: Object.freeze({ bond10y: 4.30662664055221, cpi: 2.78659181017893, gdpReal: 3.53350013165972 }),
    2008: Object.freeze({ bond10y: 4.36373224600047, cpi: 4.0756625165525, gdpReal: 0.767165748290694 }),
    2009: Object.freeze({ bond10y: 3.97429824416938, cpi: -0.287933627929478, gdpReal: -3.76813306940053 }),
    2010: Object.freeze({ bond10y: 4.25000089878022, cpi: 1.79982772602942, gdpReal: 0.0941223116369514 }),
    2011: Object.freeze({ bond10y: 5.43689422551768, cpi: 3.19609425018081, gdpReal: -0.639920636520344 }),
    2012: Object.freeze({ bond10y: 5.84653721741222, cpi: 2.44595735030202, gdpReal: -2.86511368637748 }),
    2013: Object.freeze({ bond10y: 4.56196203886693, cpi: 1.40871603132886, gdpReal: -1.42732224757626 }),
    2014: Object.freeze({ bond10y: 2.72183108211074, cpi: -0.150921217655048, gdpReal: 1.52048593647231 }),
    2015: Object.freeze({ bond10y: 1.73508728008262, cpi: -0.500327420149904, gdpReal: 4.06086672473866 }),
    2016: Object.freeze({ bond10y: 1.3933022201832, cpi: -0.202721903367454, gdpReal: 2.91515598595787 }),
    2017: Object.freeze({ bond10y: 1.55786583085954, cpi: 1.95575728963107, gdpReal: 2.89604207865007 }),
    2018: Object.freeze({ bond10y: 1.41935226843459, cpi: 1.67539821465287, gdpReal: 2.39541124478878 }),
    2019: Object.freeze({ bond10y: 0.661018326902566, cpi: 0.699267137814226, gdpReal: 1.96117850841711 }),
    2020: Object.freeze({ bond10y: 0.379477636614593, cpi: -0.322564616861942, gdpReal: -10.9400706350371 }),
    2021: Object.freeze({ bond10y: 0.348750237624694, cpi: 3.09304989531805, gdpReal: 6.68314420473001 }),
    2022: Object.freeze({ bond10y: 2.1985585456147, cpi: 8.39041940748896, gdpReal: 6.37031712129601 }),
    2023: Object.freeze({ bond10y: 3.48650700012548, cpi: 3.53247287667898, gdpReal: 2.46085796805582 }),
    2024: Object.freeze({ bond10y: 3.15379553140097, cpi: 2.77406987275873, gdpReal: 3.45525405630191 }),
    2025: Object.freeze({ bond10y: 3.21964077498588, cpi: 2.67326741144651, gdpReal: 2.82495400578509 })
  })
});
