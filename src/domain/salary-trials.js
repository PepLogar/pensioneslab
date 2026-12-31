import { FLAGSHIP_PROGRESSIVE } from '../shared/scenario-labels.js';
import { validateConfig } from '../shared/default-config.js';
import { computeVerdict } from './verdict.js';
import { describeSustainability } from '../sustainability.js';
import { SERIES_VARIABLES } from './series-dictionary.js';

export function salaryTrial(config) {
  // A non-mixed scenario lends its economic assumptions to the progressive template.
  const source = config.system === 'mixed' || config.system === 'funded' ? config : { ...FLAGSHIP_PROGRESSIVE, ...config, transitionPublicPillar:FLAGSHIP_PROGRESSIVE.transitionPublicPillar, transitionNdcShare:FLAGSHIP_PROGRESSIVE.transitionNdcShare, transitionTargetFunded:FLAGSHIP_PROGRESSIVE.transitionTargetFunded };
  return validateConfig({ ...source, system:'mixed', transitionMode:'salary-bands',
    transitionTargetFunded: config.system === 'funded' ? 1 : source.transitionTargetFunded });
}
export function contrastCases(c) {
  // Keep the same transition context, MEI policy, starting date and extra saving in all four runs.
  const payg = { transitionPublicPillar:'payg-bridge', salaryRights:1 };
  return [
    ['A · Reparto público', { ...c, ...payg, transitionTargetFunded:0 }],
    ['B · Reforma pública sola', { ...c, transitionTargetFunded:0 }],
    ['C · Fondo con reparto', { ...c, ...payg }],
    ['D · Reforma completa', c]
  ].map(([label, config]) => ({ label, config:validateConfig(config) }));
}
export function axis(min, max, step, includeEnd=false) {
  if (![min,max,step].every(Number.isFinite) || step <= 0 || max < min || (max-min)/step >= 200)
    throw new Error('Revisa los extremos y el paso. Se admiten hasta 200 niveles por eje.');
  const values=Array.from({length:1+Math.floor((max-min)/step + 1e-9)}, (_,i)=>Number((min+i*step).toFixed(8)));
  if(includeEnd && values.at(-1)<max) values.push(max);
  if(values.length>200) throw new RangeError('Máximo de 200 niveles.');
  return values;
}
export const reasons=['—','Deuda','Brecha','Deuda y brecha','Suficiencia','Deuda y suficiencia','Brecha y suficiencia','Los tres límites'];
export const metrics = {
  above:'Salario superior al suelo · % RG', cap:'Base máxima · €/año', overCap:'Salario sobre el tope · €/persona RG', excluded:'Exceso excluido por el tope · €/persona RG', lastGroup:'Último centil bajo el tope',
  legacy:'Derechos anteriores · €/mes', payg:'Reparto nuevo · €/mes', ndc:'Nocionales · €/mes',
  ordinaryRent:'Renta ordinaria · €/mes', extraRent:'Renta del ahorro adicional · €/mes',
  excludingExtra:'Pensión menos renta adicional · €/mes', adjustment:'Otros ajustes públicos · €/mes',
  ordinaryAssets:'Fondo ordinario · M€', extraAssets:'Fondo adicional · M€', active:'Reserva de activos · M€',
  extraFlow:'Ahorro adicional · M€/año', extraCost:'Ahorro adicional acumulado · M€',
  ordinaryGain:'Retorno ordinario acumulado · M€', extraGain:'Retorno adicional acumulado · M€',
  inheritance:'Herencias totales · M€/año', extraInheritance:'Herencias adicionales · M€/año',
  pooled:'Redistribución interna total · M€/año', extraPool:'Redistribución adicional · M€/año',
  loss:'Pérdida por canje total · M€', extraLoss:'Pérdida adicional por canje · M€',
  structural:'Brecha estructural · M€/año', riskYear:'Tensión persistente · año', lowYear:'Pensión insuficiente · año',
  personal:'Primer incumplimiento personal · año', reason:'Motivo del primer incumplimiento personal',
  duration:'Años fuera de mis límites', recovery:'Primera vuelta a mis límites · año',
  lower:'Cobertura mínima de altas · %', upper:'Cobertura máxima de altas · %',
  receivingMin:'Cobertura mínima de cobro · %', receivingMax:'Cobertura máxima de cobro · %',
  capitalMin:'Capital mínimo medio por alta con saldo · €', capitalMax:'Capital máximo medio por alta con saldo · €',
  annuityMin:'Renta inicial media mínima · €/año', annuityMax:'Renta inicial media máxima · €/año',
  top10:'Aportaciones del decil superior · %', top20:'Aportaciones del 20 % superior · %', top50:'Aportaciones de la mitad superior · %',
  floor:'Suelo efectivo · €/año',
  pension:'Pensión media · €/mes', public:'Parte pública · €/mes', private:'Renta privada · €/mes',
  ratio:'Pensión / salario efectivo · %', share:'Cuota al fondo · %', flow:'Cuota desviada · M€/año',
  cost:'Cuota desviada acumulada · M€', assets:'Fondo total · M€', reserves:'Reserva de jubilados · M€',
  paid:'Rentas del fondo · M€/año', primary:'Saldo primario · M€', debt:'Deuda con prima · % PIB',
  base:'Deuda a tipo base · % PIB', interest:'Intereses · M€/año', burden:'Intereses por 100 € ingresados',
  years:'Deuda · años de ingresos', breach:'Primer problema estructural hasta 2070', eligible:'Base cotizable superior al suelo · % RG',
  coverage:'Altas con capital · %'
};
const replacement = SERIES_VARIABLES.find(v=>v.id === 'pension_sobre_salario');
export function compactTrial(run, limits, history=false) {
  const verdict=computeVerdict(run,{limits}), breach=verdict.firstProblemYear;
  const years=describeSustainability(run,limits).years.slice(1);
  const outside=p=>Object.values(p.breaches).some(Boolean);
  const bad=years.filter(outside), b=bad[0]?.breaches;
  const reason=b ? Number(b.debt)+2*Number(b.pensionGap)+4*Number(b.adequacy) : null;
  const recovery=bad.length ? years.find(p=>p.year>bad[0].year && !outside(p))?.year??null : null;
  let extraCost=0, ordinaryGain=0, extraGain=0;
  let cost = 0;
  const rows = {};
  for (const p of [...(run.historicalYears ?? []).filter(y=>y.year >= (history?1984:1985) && y.year < 2026), ...run.years]) {
    extraCost+=(p.fundedExtraContributions??0)/1e6;
    extraGain+=(p.extraInvestmentReturn??0)/1e6;
    ordinaryGain+=((p.fundedInvestmentReturn??0)-(p.extraInvestmentReturn??0))/1e6;
    if(p.year>=1985)cost += p.fundedContributions / 1e6;
    if (p.year < 2026 && !history) continue;
    const pension = p.averagePensionAnnual / 12;
    const privatePart = p.retirees ? (p.fundedBenefits - (p.fundedBenefitsNoClaim ?? 0)) / p.retirees / 12 : 0;
    const per = v => p.retirees ? (v??0)/p.retirees/12 : 0;
    const extraRent=per((p.extraBenefits??0)-(p.extraNoClaim??0));
    const legacy=per(p.legacyBenefits), payg=per(p.paygBenefits), ndc=per(p.ndcBenefits);
    const top=n=>p.fundedContributions>0 && p.salaryBands?.deciles ?
      100*p.salaryBands.deciles.slice(-n).reduce((sum,d)=>sum+d.weight,0) : null;
    const pct=(n,total)=>n!=null && total>0 ? 100*n/total : null;
    rows[p.year] = {
      above:p.salaryBands ? 100*p.salaryBands.wageAbove:null, cap:p.salaryBands?.ceiling??null,
      overCap:p.salaryBands?.overCapReal??null, excluded:p.salaryBands?.excludedReal??null,lastGroup:p.salaryBands?.lastEligible??null,
      retirees:p.retirees, gapRatio:p.pensionGapGDP, floorRate:verdict.pensionFloor, contributions:(p.retirementContributions??0)/1e6,gdpReal:p.gdp/1e6, earnings:p.averageEarningsAnnual??p.wage, revenue:p.totalPublicRevenue/1e6, publicPaid:p.publicRetirementBenefits/1e6, benefits:p.retirementBenefits/1e6,
      inflation:(p.inflationDebtAdjustment??0)/1e6, writeOff:(p.debtWrittenOff??0)/1e6,
      stock:(p.stockFlowAdjustment??0)/1e6, baseDebt:p.baseRateDebt/1e6, baseInterest:p.baseRateInterest/1e6,
      debtReal:p.debt/1e6, cash:p.cash/1e6,
      legacy,payg,ndc,extraRent,ordinaryRent:privatePart-extraRent,excludingExtra:pension-extraRent,
      adjustment:pension-privatePart-legacy-payg-ndc,extraCost,ordinaryGain,extraGain,
      ordinaryAssets:(p.fundedAssets-(p.extraFundedAssets??0))/1e6, extraAssets:(p.extraFundedAssets??0)/1e6,
      active:(p.fundedAssets-p.retiredFundedAssets)/1e6, extraFlow:(p.fundedExtraContributions??0)/1e6,
      inheritance:(p.fundedBequests??0)/1e6,extraInheritance:(p.extraBequests??0)/1e6,
      pooled:(p.fundedPooledBalances??0)/1e6,extraPool:(p.extraPooled??0)/1e6,
      loss:(p.fundedRestructuringLoss??0)/1e6,extraLoss:(p.extraLoss??0)/1e6,structural:p.structuralPensionGap/1e6,
      riskYear:verdict.sustainedHighRiskYear,lowYear:verdict.pensionInsufficientYear,
      personal:bad[0]?.year??null, reason, duration:bad.length,recovery,
      lower:pct(p.awardMin,p.newRetirementAwards), upper:pct(p.awardMax,p.newRetirementAwards),
      receivingMin:pct(p.recipientMin,p.retirees),receivingMax:pct(p.recipientMax,p.retirees),
      capitalMin:p.capitalMin??null,capitalMax:p.capitalMax??null,annuityMin:p.annuityMin??null,annuityMax:p.annuityMax??null,
      top10:top(1),top20:top(2),top50:top(5),floor:p.salaryBands?.floorReal??null,
      pension, public:pension-privatePart, private:privatePart, ratio:replacement.get(p),
      share:100*p.effectiveFundedWeight, flow:p.fundedContributions/1e6, cost,
      assets:p.fundedAssets/1e6, reserves:p.retiredFundedAssets/1e6, paid:p.fundedBenefits/1e6,
      primary:p.primaryBalance/1e6, debt:p.debtGDP, base:p.baseRateDebtGDP, interest:p.interest/1e6,
      burden:p.totalPublicRevenue > 0 ? 100*p.interest/p.totalPublicRevenue : null,
      years:p.totalPublicRevenue > 0 ? p.debt/p.totalPublicRevenue : null, breach,
      eligible:p.salaryBands ? 100*p.salaryBands.workersAbove : null,
      coverage:p.fundedAwardCoverage == null ? null : 100*p.fundedAwardCoverage
    };
  }
  return rows;
}
