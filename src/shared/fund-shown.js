// The invested fund shown as «Fondo % PIB»: the funded accounts of the cohorts, over GDP (0 where there is none).
export const shownFundGDP = row => row?.fundedAssetsGDP > 0 ? row.fundedAssetsGDP : 0;
