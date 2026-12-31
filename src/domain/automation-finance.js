import { emptySpanish } from './spanish-tracker.js';
import { splitCash } from './automation-equipment.js';
import { openContracts, holderFlows, quoteFloor, settleFloor } from './automation-contracts.js';
import { machineCosts, privateResidual } from './automation-residual.js';
import { CURRENT_SPAIN } from '../../data/current-spain-v9.js';
import { createCurrentFiscalEngineV13 } from '../current-fiscal-v13.js';
import { issuanceMaturityWeights, ISSUANCE_LADDER_ID } from '../debt-issuance.js';
import { stressPremiumRate } from '../shared/stress-premium.js';
import { describeCashStress, interestPer100, debtYearsOfRevenue, grossNeedPer100 } from '../shared/cash-stress.js';

const fiscal = createCurrentFiscalEngineV13(CURRENT_SPAIN.base, {
  maturityWeightsForTerm: issuanceMaturityWeights, issuanceProfile: ISSUANCE_LADDER_ID
});
const compensation = r => r.revenueDrivers.compensationNominal / r.priceIndex;
const privatePay = r => compensation(r) - r.fiscalComposition.publicEmployeeCompensation;
const required = (gap, net) => net > 0 ? Math.max(0, gap) / net * 100 : null;

// Compare private residuals with the same year's unautomated economy. Displaced
// payroll is already in that change. Never add it back to machine output.
export function surplus(row, control, s, neutral = row) {
  const part = row.futureScenario.sectors;
  const share = part?.share ?? control.fiscalComposition.publicEmployeeCompensation / compensation(control);
  const business = part?.business, state = part?.state;
  const { machine, change } = part ? privateResidual(part, row.gdp, privatePay(row)) : { machine: 0, change: 0 };
  const corporate = row.fiscalComposition.corporateIncomeTax - control.fiscalComposition.corporateIncomeTax;
  // Only the new ledger reconciles signed tax changes, including tax relief.
  const alreadyTaxed = business?.equipment ? corporate : Math.min(Math.max(0, change), Math.max(0, corporate));
  const { operating, investment, capacity } = machineCosts(part, row.gdp, 'business', s);
  const admin = machineCosts(part, row.gdp, 'state');
  const residual = change - alreadyTaxed - operating - investment;
  const net = Math.abs(residual) < .01 ? 0 : residual;
  const gap = control.primaryBalance - row.primaryBalance;
  const employed = row.workingPersons / row.futureScenario.paidWorkShare;
  const publicJobs = employed * share * (state?.employed ?? 1);
  const reemployed = employed * row.futureScenario.redeployedShare;
  const bySector = key => part ? employed * (share * state[key] + (1 - share) * business[key]) : 0;
  return { year: row.year, allHours: row.futureScenario.automatedShare * 100,
    publicWeight: share, targetHours: 100 * ((1 - share) * (business?.target ?? 0) + share * (state?.target ?? 0)),
    privateSectorPct: (business?.level ?? 0) * 100, publicSectorPct: (state?.level ?? 0) * 100,
    depreciation: business?.equipment?.depreciation ?? 0, writeOff: business?.equipment?.writeOff ?? 0,
    openFund: 0, priorGap: Math.max(0, -(business?.equipment?.opening ?? 0) - (business?.equipment?.external ?? 0)),
    officeHours: (business?.ai ?? 0) * (1 - share) * 100, robotHours: (business?.robots ?? 0) * (1 - share) * 100,
    assistedHours: (business?.assisted ?? 0) * (1 - share) * 100, manualHours: (business?.manual ?? 0) * (1 - share) * 100,
    privateHours: (1 - share) * (business?.level ?? 0) * 100, publicHours: share * (state?.level ?? 0) * 100, publicJobs, privateJobs: employed * (1 - share) * (business?.employed ?? 1), reemployed,
    noPaidJob:employed*(share*(state?.unpaid??0)+(1-share)*(business?.unpaid??0)),
    waiting: bySector('waiting'), expired: bySector('expired'), displaced: row.displacedWorkers - (row.delayedOutOfWork ?? 0),
    publicPay: row.fiscalComposition.publicEmployeeCompensation, privatePay: privatePay(row),
    corporateTax: row.fiscalComposition.corporateIncomeTax,
    capacity, publicMachine: admin.output, publicCapacity: admin.capacity,
    publicOperating: admin.operating, publicInvestment: admin.investment, publicCost: admin.total,
    meiExtraPct: (row.closingClauseRate ?? 0) * 100, meiExtra: row.closingClauseContributions ?? 0,
    boostPct: (row.futureScenario.aiCapitalReturnBoost ?? 0) * 100,
    investmentReturn: row.fundedInvestmentReturn, neutralReturn: neutral.fundedInvestmentReturn,
    returnDelta: row.fundedInvestmentReturn - neutral.fundedInvestmentReturn,
    neutralFund: neutral.fundedAssets, neutralPension: neutral.averagePensionAnnual / 12,
    production: row.gdp, volume: row.gdp / control.gdp,
    pension: row.averagePensionAnnual / 12, fund: row.fundedAssets, payroll: row.wage * row.workers,
    unemployment: s.coverage === 'spain' ? row.unemployment ?? emptySpanish() : s.coverage === 'periods' ? row.unemployment ??
      { contributory: 0, subsidy: 0, uncovered: 0, benefits: 0, subsidies: 0 } : null,
    aid: row.displacementSupport - (row.delayedSupport ?? 0), price: row.priceIndex,
    revaluation: row.pensionNominalRevaluation ?? null, machine, operating, investment, change, corporate, alreadyTaxed, net, gap,
    restore: required(gap, net), balance: required(-row.primaryBalance, net),
    full: required(-row.stateBalance, net), basePrimary: row.primaryBalance };
}

function report(r, tax, s, indexed, inflation, contract, floor) {
  const { inherited: legacy = 0, fresh = 0, opening } = contract ?? {};
  const adjustment = legacy + fresh;
  const flow = holderFlows(opening?.debtVintageLedger ?? [], r.year, (r.debtBuybacks ?? 0) * r.priceIndex);
  const inherited = r.debtVintageLedger.reduce((sum, v) => sum + (v.issueYear < s.start ? v.principalNominal : 0), 0);
  const coupon = r.grossDebtIssuance > 0 ? r.targetNominalInterestRate : null;
  const linked = r.year >= s.start && indexed ? s.indexing / 100 : 0;
  const need = grossNeedPer100(r);
  // quoteFloor shifts the anchor for settlement. Undo that shift in
  // the breakdown so the floor never masquerades as a change in real rates.
  const risk = r.riskPremium;
  const pp = value => coupon == null ? null : value * 100;
  const beforeFloor = floor?.unfloored ?? coupon;
  const linkedAnchor = coupon == null ? null : beforeFloor - risk.termSpreadRate - risk.premiumRate;
  const anchor = linkedAnchor == null ? null : (1 + linkedAnchor) * (1 + linked * inflation) - 1;
  return { year: r.year, tax,
    pricingRatio: pp(risk?.openingDebtGDP), outside: coupon != null && Boolean(risk?.beyondCalibrationRange),
    capped: coupon != null && Boolean(risk?.capped), anchor: pp(anchor),
    indexDiscount: pp(linkedAnchor - anchor), tenor: pp(risk?.termSpreadRate),
    debtSpread: pp(risk ? risk.premiumRate - risk.stressPremiumRate : 0),
    extraSpread: pp(risk?.stressPremiumRate), floorLift: pp(coupon - beforeFloor), floorBinding: Boolean(floor && coupon != null),
    inheritedAdjustment: legacy / r.priceIndex, newAdjustment: fresh / r.priceIndex,
    holderLoss: flow.holderLoss / r.priceIndex, couponLost: flow.couponLost / r.priceIndex,
    principalLost: flow.principalLost / r.priceIndex, convertedPaid: flow.convertedPaid / r.priceIndex,
    expectedNominal: coupon === null ? null : ((1 + coupon) * (1 + linked * inflation) - 1) * 100,
    primary: r.primaryBalance, state: r.stateBalance, revenue: r.totalPublicRevenue,
    debt: r.debt, cash: r.cash, interest: r.interest, burden: interestPer100(r), years: debtYearsOfRevenue(r),
    inherited: inherited / r.priceIndex, nominal: r.debt * r.priceIndex, adjustment: adjustment / r.priceIndex,
    netCost: r.interest + adjustment / r.priceIndex,
    adjustedPer100: (r.interest + adjustment / r.priceIndex) / r.totalPublicRevenue * 100,
    needPer100: Number.isFinite(need) ? need : null,
    refinance: r.debtRefinanced, issue: r.grossDebtIssuance, due: r.debtMaturities, buyback: r.debtBuybacks,
    coupon: coupon === null ? null : coupon * 100,
    realRate: coupon === null ? null : ((1 + coupon) * (1 + linked * inflation) / (1 + inflation) - 1) * 100 };
}

// Replay the Treasury alone. Earmarking is immaterial to consolidated cash.
// No replayed pension transfers are fed back into benefits or household portfolios.
export function financePath(rows, physical, config, s, base, indexed, conversion = 0, legacy = s.legacy) {
  const floorRate = s.floorEnabled ? s.floor : null;
  const slope = config.riskModel === 'european-linear' ? s.riskSlope : 100;
  const pricing = slope === 100 ? config : { ...config, riskPremiumAt10pp: config.riskPremiumAt10pp * slope / 100 };
  const history = [], years = [];
  for (const [i, row] of rows.entries()) {
    const p = physical[i], previous = history.at(-1);
    const inflation = previous ? row.priceIndex / previous.priceIndex - 1 : 0;
    const tax = (base === 'net' ? Math.max(0, p.net) : base === 'gross' ? p.machine : 0) * (s.tax / 100);
    if (!previous || row.year < s.start || (base === 'none' && !indexed && !conversion && floorRate == null && slope === 100)) {
      history.push(row);
      years.push(report(row, 0, s, false, inflation));
      continue;
    }
    const link = indexed ? inflation * s.indexing / 100 : 0;
    const contract = openContracts(previous, row.year, s.start, conversion, inflation, link, legacy);
    const { opening } = contract;
    // Keep the original Fisher anchor including short-run conventions. Remove
    // expected indexation from the coupon once, before tenor and risk spreads.
    const realInterestRate = (1 + row.riskPremium.anchorNominalRate) / (1 + inflation) / (1 + link) - 1;
    const annual = { ...pricing, realInterestRate, inflationRate: inflation,
      stressPremiumNow: stressPremiumRate(previous, history.at(-2), config, history) };
    const ratio = opening.debt * opening.priceIndex / (row.gdp * opening.priceIndex * (1 + inflation));
    const floor = quoteFloor(ratio, annual, link, floorRate);
    if (floor) annual.realInterestRate = floor.realInterestRate;
    const f = fiscal.publicAccounts(row.gdp, row.publicBenefits, row.publicContributions, opening, annual,
      row.year, row.meiContributions, { generalTaxRevenueOverride: row.generalTaxRevenue + tax,
        otherPrimarySpendingOverride: row.otherPrimarySpending, stockFlowAdjustment: row.stockFlowAdjustment });
    settleFloor(f, row.year, floor);
    if (Math.abs(f.primaryBalance - row.primaryBalance - tax) > .01 ||
        Math.abs(f.totalPublicRevenue - row.totalPublicRevenue - tax) > .01)
      throw new Error(`No cuadra el ingreso adicional en ${row.year}.`);
    const r = { ...row, ...f, debtGDP: f.debt / row.gdp * 100, stateBalanceGDP: f.stateBalance / row.gdp * 100 };
    history.push(r);
    years.push(report(r, tax, s, indexed, inflation, contract, floor));
  }
  for (const [i, r] of years.entries()) {
    const prev = years[i - 1];
    r.debtYearsChange = prev ? r.years - prev.years : null;
    r.privateAfterTax = physical[i].net - r.tax;
    Object.assign(r, splitCash(physical[i], r.tax, s, physical[i].priorGap));
    r.privateGap = Math.max(0, -r.privateAfterTax);
    r.extraPrivateGap = r.privateGap - Math.max(0, -physical[i].net);
    // Diagnostic only. Return differences include past compounding. No
    // extra transfer between companies, the funds and the Treasury is booked.
    r.uncoveredReturn = Math.max(0, physical[i].returnDelta - Math.max(0, r.privateAfterTax));
    r.opposite = prev && (r.burden - prev.burden) * (r.years - prev.years) < 0 ?
      (r.burden > prev.burden ? 'interestUp' : 'debtUp') : null;
    r.holderCumulative = (prev?.holderCumulative ?? 0) + r.holderLoss;
  }
  const signals = pressureSignals(history, years);
  return { base, indexed, conversion, contract: conversion ? legacy : 'nominal-original', years, ...signals,
    firstOutside: years.find(r => r.outside)?.year ?? null,
    firstCapped: years.find(r => r.capped)?.year ?? null,
    firstPrivateGap: years.find(r => r.privateGap > 0)?.year ?? null };
}

// Keep the original three-year cash rule. A partial run at the right edge
// remains observable even though its continuation cannot be known.
export function pressureSignals(history, years) {
  const stress = describeCashStress(history);
  for (const [i, state] of stress.path.entries()) years[i].highRun = state.highRun;
  const last = stress.path.at(-1), run = last?.highRun ?? 0;
  const pending = stress.firstSustainedHighYear == null && run > 0 && run < stress.options.sustainYears ? last.year - run + 1 : null;
  const stable = years.length >= 4 && years.slice(-3).every(r => r.debtYearsChange <= 0);
  return { stress: stress.firstSustainedHighYear, pending, stable };
}
