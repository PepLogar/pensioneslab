// PRD-E1 / E2: monthly closing stock (all, contributory, assistance),
// nominal expense incl. SS in M€, gross contributory amount per 30 days.
// Do not use the provisional 2025 figures embedded in the October release.
export const EDITION = 'ES-PRD-2025def-EFPA25-LGSS2026-v2';
export const sources = {
  prd25: 'https://www.mites.gob.es/estadisticas/PRD/prd25_republicaciones/prd_12_25_Datos_definitivos.xlsx',
  prd26: 'https://www.mites.gob.es/estadisticas/PRD/prd26_oct/prd_10_26.xlsx',
  efpa: 'https://www.ine.es/jaxiT3/Tabla.htm?t=66258',
  lgss: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#a269',
  rates: 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296'
};
export const prd25 = [
  [1949868,958466,925895,2215.267,1019.835],
  [1891317,908861,925575,2185.207,1014.526],
  [1833030,850518,933651,2085.038,1005.26],
  [1732618,792859,899042,1944.531,1002.867],
  [1686754,764050,889286,1872.859,1004.51],
  [1700238,795290,877826,1851.617,991.078],
  [1820401,928018,871437,2004.829,976.007],
  [1835090,963266,857283,2109.03,984.308],
  [1677021,808031,863393,2001.662,1015.097],
  [1727400,831998,892241,2006.451,1019.948],
  [1784520,869009,913211,2037.215,1029.113],
  [1786088,898213,886129,2107.347,1039.306]
];
// Holdout. Never read by the eligibility or payment functions.
export const prd26 = [
  [1871811,946414,924047,2268.385,1040.412],
  [1842216,918754,922417,2255.509,1035.729],
  [1777567,861830,914921,2141.562,1029.441],
  [1779989,862907,916412,2040.975,1028.635],
  [1686936,797687,888696,1934.561,1027.368],
  [1724237,840349,883436,1942.129,1011.106],
  [1857263,980659,876229,2115.759,999.9],
  [1896142,1022053,873750,2242.129,1008.203],
  [1763649,876750,886598,2134.802,1037.049],
  [1817742,905875,911602,2160.584,1040.557]
];
// PRD-5/6 annual initial registrations, PRD-1/3 December stocks.
// 3/5 of the group 50–54 is an interpolation, not a counted age.
export const fit = {
  initial: 1666770, resumed: 2865836, insufficient: 264607, exhausted: 240238, senior: 138787,
  seniorStock: 456041, subsidies52: 88478 * .6 + 184819 + 267015,
  gross30: 1008.421
};
// INE EFPA 205, table 66258. Thousands, both sexes, Spain. Each block
// of four is PP, PI, IP, II (current first) in ascending age order.
export const quarterly = {
  '2025T1': [191.8,164.2,121.6,2777.1,331.2,135.3,92.6,544.7,303.3,115.6,73.3,534.3,346.4,123.1,105.1,801.1,294.7,150.1,126.5,1911.1,11.3,8,15.8,9537.5],
  '2025T2': [180.5,222.1,95.9,2685.6,264,124.2,132,539.7,296.6,91.3,95.2,483.1,342.9,119.6,106.1,794,288.2,127.6,157.5,1909.2,11.1,7.4,13.8,9578.3],
  '2025T3': [162.6,244.1,130.3,2422.5,242.6,141,97.7,524.1,249.3,100.5,96.6,478.8,326.3,111.9,84,778.6,273.2,119.2,139.3,1934.7,8.6,9,14.7,9644.1],
  '2025T4': [151.6,148.1,169.7,2534.5,253,114.5,81.4,539.3,260.8,100.1,79.5,460,300.4,110.9,116.6,752.4,278.1,129.6,115.7,1883.9,10.7,10.9,19.2,9674.9],
  '2026T1': [176.8,186.6,95.8,2773.1,282.7,109,101.4,569.8,289.3,126.2,86.9,480.3,316,130,105.5,765.9,321.8,118.5,129.6,1915.9,14.3,8.7,13.7,9705],
  '2026T2': [169.4,227.4,115.7,2652.7,264.3,128.1,94.8,572.7,308,91.1,88.6,486.9,318.9,124.1,108.2,730.1,288.3,114.7,143.9,1879.2,18.3,8.2,15.2,9753.6],
  '2026T3': [141.8,259.4,136.5,2417.4,249.3,117.2,93.9,489.2,250.5,105.2,106.2,499.7,304.3,92.2,114.6,740.3,282,131.6,133,1873.3,21.9,9.6,12.7,9785.3]
};
const bands = [25,35,45,55,65,150];
const grouped = period => bands.map((upper,i) =>
  [upper,...[0,1,2,3].map(j=>period.reduce((n,q)=>n+quarterly[q][4*i+j],0))]);
const quarters = Object.keys(quarterly);
export const flows = grouped(quarters.filter(q=>q.startsWith('2025')));
export const reservedFlows = grouped(quarters.filter(q=>q.startsWith('2026')));

// PRD-5/6. Initial awards and resumptions are events, never individual odds.
// End-of-month PRD-E1 is a stock. The residual also contains adjustments.
export const movements = [
  {period:'2025-12', initial:126679,resumed:238911,opening:869009,closing:898213,
    exhausted:17361,short:20481,senior:10768},
  {period:'2026-10', initial:171596,resumed:227713,opening:876750,closing:905875,
    exhausted:20984,short:34097,senior:12709}
].map(x=>({...x,exitResidual:x.opening+x.initial+x.resumed-x.closing}));
