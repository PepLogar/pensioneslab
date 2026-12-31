import fs from 'node:fs';
import crypto from 'node:crypto';
const dir='docs/evidence/research-eu-risk/';
const csv=fs.readFileSync(dir+'ecb-irs-2026-09.csv','utf8');
const debt=JSON.parse(fs.readFileSync(dir+'eurostat-gov-10q-ggdebt-2026-q2.json','utf8'));
const entries=csv.trim().split(/\r?\n/).slice(1).map(line=>line.split(','));
const germany=+entries.find(row=>row[2]==='DE')[11];
const rows=entries.map(row=>({country:row[2],debtGDP:debt.value[debt.dimension.geo.category.index[row[2]==='GR'?'EL':row[2]]],yieldPercent:+row[11],spreadBasisPoints:(+row[11]-germany)*100}));
function ols(sample) {
 const n=sample.length;
 const mx=sample.reduce((s,r)=>s+r.debtGDP,0)/n, my=sample.reduce((s,r)=>s+r.spreadBasisPoints,0)/n;
 const sxx=sample.reduce((s,r)=>s+(r.debtGDP-mx)**2,0), sxy=sample.reduce((s,r)=>s+(r.debtGDP-mx)*(r.spreadBasisPoints-my),0), syy=sample.reduce((s,r)=>s+(r.spreadBasisPoints-my)**2,0);
 const slope=sxy/sxx, intercept=my-slope*mx;
 const sse=sample.reduce((s,r)=>s+(r.spreadBasisPoints-intercept-slope*r.debtGDP)**2,0);
 return {n,slopeBasisPointsPerDebtGDPPoint:slope,interceptBasisPoints:intercept,rSquared:1-sse/syy,slopeStandardError:Math.sqrt((sse/(n-2))/sxx),rootMeanSquareResidual:Math.sqrt(sse/n),fitted:sample.map(r=>({country:r.country,predicted:intercept+slope*r.debtGDP,residual:r.spreadBasisPoints-intercept-slope*r.debtGDP}))};
}
const nonBenchmark=rows.filter(r=>r.country!=='DE');
const out={retrievedAt:"2026-10-23T15:41:48.960Z",asOfClientDate:'2026-10-23',sources:{yields:{url:'https://data-api.ecb.europa.eu/service/data/IRS/M.DE+FR+ES+IT+PT+GR+BE+AT+NL+FI.L.L40.CI.0000.EUR.N.Z?startPeriod=2026-09&endPeriod=2026-09&format=csvdata',file:'ecb-irs-2026-09.csv',period:'2026-09',definition:'Monthly average harmonised long-term (approximately ten years) sovereign secondary-market yield, percent per annum',sha256:crypto.createHash('sha256').update(csv).digest('hex')},debt:{url:'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10q_ggdebt?lang=EN&freq=Q&unit=PC_GDP&sector=S13&na_item=GD&time=2026-Q2',file:'eurostat-gov-10q-ggdebt-2026-q2.json',release:'2026-10-21',period:'2026-Q2',definition:'Consolidated general government gross Maastricht debt, percentage of trailing-four-quarter GDP, provisional',sha256:crypto.createHash('sha256').update(fs.readFileSync(dir+'eurostat-gov-10q-ggdebt-2026-q2.json')).digest('hex')}},rows,olsExcludingBenchmark:ols(nonBenchmark),olsIncludingBenchmark:ols(rows),leaveOneCountryOutNonBenchmark:nonBenchmark.map(r=>({excluded:r.country,...ols(nonBenchmark.filter(x=>x.country!==r.country))})),notes:['One cross section is descriptive and does not identify causal debt sensitivity. Country-specific fiscal dynamics, growth, institutions, liquidity and risk sentiment are omitted.','Germany supplies the common benchmark; prefer excluding its mechanically zero spread when fitting country spreads.','No future debt regime beyond 140.8 percent GDP is observed in this sample. Such extrapolation must be explicitly labelled a model assumption.','France September average spread is 96.7 basis points, not the October22 daily quote previously discussed. Do not combine the two as if same observation.']};
fs.writeFileSync(dir+'eu-risk-sample-2026-09.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({rows,olsExcludingBenchmark:out.olsExcludingBenchmark,olsIncludingBenchmark:out.olsIncludingBenchmark,leaveOneOut:out.leaveOneCountryOutNonBenchmark.map(r=>({excluded:r.excluded,slope:r.slopeBasisPointsPerDebtGDPPoint}))},null,2));
