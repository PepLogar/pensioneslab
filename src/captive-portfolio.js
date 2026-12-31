import { chargedFee } from './shared/fund-rules.js';
// Nominal stocks before earnings. A captive portfolio can only own bonds the
// State owes. The exchange writes down those bonds once, never the excess cash.
// Fiscal accounts and the cohort engine use the same post-exchange split.
export function captiveAllocation(fund, debt, haircut = 0) {
  const exposed = Math.min(fund, debt);
  const bonds = exposed - exposed * haircut;
  const cash = fund - exposed;
  const share = bonds > 0 ? bonds / (bonds + cash) : 0;
  return { bonds, cash, share, debtAfter: debt - debt * haircut };
}

// The Treasury pays simple half coupons on the two ledgers. Split that exact
// nominal amount over the reserves still invested after the pension instalment.
// Inflation, management fees and market revaluations are separate from coupons.
// Annuity conversion uses the opening quote. Its next instalment follows the
// realised return, so fiscal receipts never depend on an as-yet unsettled rate.
export function captiveSettlement(positions, allocation, { extra, onBequest, sideFee, coupon, repression, price, inflation, fee, shock, deviation }) {
  const netCoupon = .5 * allocation.bonds * (coupon - repression);
  const reserves = positions.reduce((sum, p) => sum + p.reserve * p.size, 0);
  if (!reserves && netCoupon) throw new RangeError('Coupon without captive reserves');
  const credit = reserves ? netCoupon / price / reserves : 0;
  const halfRate = (exposure, cost = fee) => Math.sqrt(Math.max(.05, 1 / (1 + inflation) - chargedFee({ capitalizationStyle:'sovereign-captive', feeRate:cost })
    + allocation.share * (shock * exposure + deviation))) - 1 + credit;
  const base = [halfRate(.40), halfRate(.30)], other = [halfRate(.40, sideFee), halfRate(.30, sideFee)];
  let annualAdjustment = 0;
  let pooled = 0, credited = 0, investment = 0, bequests = 0, mortality = 0;
  let preservedPayments = 0, preservedNoClaim = 0, preservedBequests = 0;
  for (const { item, owner, size, survival, reserve, extraReserve = 0, side } of positions) {
    const [active, retired] = side ? other : base;
    const deaths = size * (1 - survival);
    const gain = reserve * (item.retired ? retired : active);
    credited += reserve * credit * size;
    investment += gain * size;
    if (!item.retired) {
      const extraGain = extraReserve * active;
      extra?.gain(extraGain * size);
      const split = extra?.distribute(gain, extraGain, survival, deaths);
      item.fundedAssets += split?.balance ?? gain;
      if (split) item.extraAssets += split.extra;
      item.preservedFundedAssets = item.fundedAssets;
      bequests += split?.bequests ?? gain * deaths;
      onBequest?.(owner ?? item, split?.bequests ?? gain * deaths);
      pooled += split?.pooled ?? 0;
      continue;
    }
    extra?.gain(gain * (item.extraFraction ?? 0) * size);
    const cap = item.preservedFundedAssets;
    const adjustment = cap * retired;
    if (adjustment > 0) {
      preservedPayments += adjustment * size;
      if (!item.hasWorked) preservedNoClaim += adjustment * size;
    } else {
      item.preservedFundedAssets += adjustment;
      preservedBequests += adjustment * deaths;
    }
    mortality += gain * deaths;
    if (survival > 0) item.fundedAssets += gain / survival;
    if (item.annuityHalfRate > -1) {
      const before = item.fundedAnnual;
      item.fundedAnnual *= (1 + retired) / (1 + item.annuityHalfRate);
      annualAdjustment += (item.fundedAnnual - before) * size * survival;
    }
  }
  return { annualAdjustment, pooled, couponNominal: credited * price, investment, bequests, mortality, preservedPayments, preservedNoClaim, preservedBequests };
}
