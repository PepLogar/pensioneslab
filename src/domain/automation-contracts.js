import { issuanceMaturityWeights } from '../debt-issuance.js';
import { quoteTreasuryTermPricing } from '../treasury-term-pricing.js';

export const LEGACY_LABELS = {
  'nominal-original': 'Principal nominal · cupón original',
  'indexed-zero': 'Principal indexado · cupón cero',
  'nominal-zero': 'Principal nominal · cupón cero',
  'indexed-original': 'Principal indexado · tipo de cupón original'
};

export const selectedContract = s => s.conversion ? s.legacy : 'nominal-original';
export const matchesTerms = (path, s) => path.indexed === (s.issuance === 'indexed') &&
  path.contract === selectedContract(s);

// Mesa 029 hypothesis. Conversion at the opening of the start year, at par.
// Keep the original date, maturity and shadow coupon, even after pro-rata buybacks.
export function updateVintages(ledger, year, start, conversion, inflation, link, contract = 'indexed-zero') {
  const adjust = contract === 'nominal-zero' ? 0 : inflation;
  let inherited = 0, fresh = 0;
  const entries = [];
  for (const v of ledger) {
    if (v.issueYear >= start) {
      fresh += v.principalNominal * link;
      entries.push(link ? { ...v, principalNominal: v.principalNominal * (1 + link) } : v);
      continue;
    }
    const fraction = year === start ? conversion / 100 : v.converted ? 1 : 0;
    if (fraction < 1) entries.push(fraction === 0 ? v :
      { ...v, principalNominal: v.principalNominal * (1 - fraction) });
    if (fraction > 0) {
      const amount = v.principalNominal * fraction;
      inherited += amount * adjust;
      const originalRate = v.originalRate ?? v.nominalRate;
      entries.push({ ...v, converted: true, originalRate,
        factor: (v.factor ?? 1) * (1 + adjust),
        nominalRate: contract === 'indexed-original' ? originalRate : 0,
        principalNominal: amount * (1 + adjust) });
    }
  }
  return { entries, inherited, fresh };
}
const sum = entries => entries.reduce((a, v) => a + v.principalNominal, 0);

export function openContracts(previous, year, start, conversion, inflation, link, contract = 'indexed-zero') {
  if (!conversion && !link) return { opening: previous, inherited: 0, fresh: 0 };
  const update = ledger => updateVintages(ledger, year, start, conversion, inflation, link, contract);
  const { entries, inherited, fresh } = update(previous.debtVintageLedger);
  const base = update(previous.baseRateDebtVintageLedger);
  return { inherited, fresh, opening: { ...previous, debtVintageLedger: entries,
    debt: sum(entries) / previous.priceIndex, baseRateDebtVintageLedger: base.entries,
    baseRateDebt: sum(base.entries) / previous.priceIndex } };
}

// Informational only. Compare the same redeemed lots and the same redemption
// dates at the original terms, never the entire interest bill of two economies.
export function holderFlows(entries, year, buybackNominal) {
  const surviving = sum(entries.filter(v => v.maturityYear > year));
  const bought = surviving ? Math.min(1, buybackNominal / surviving) : 0;
  let couponLost = 0, principalLost = 0, convertedPaid = 0;
  for (const v of entries) {
    if (!v.converted) continue;
    const original = v.principalNominal / v.factor;
    const redeemed = v.maturityYear === year ? 1 : bought;
    convertedPaid += v.principalNominal * redeemed;
    principalLost += (original - v.principalNominal) * redeemed;
    couponLost += (original * v.originalRate - v.principalNominal * v.nominalRate) * (1 - .5 * redeemed);
  }
  return { convertedPaid, couponLost, principalLost, holderLoss: couponLost + principalLost };
}

// Floor each term's expected nominal return, including expected indexation.
// V13 settles mid-year financing at the weighted coupon. Its uniform anchor
// is shifted for settlement only; carry each actual coupon into the next year.
export function quoteFloor(openingGDP, annual, link, floor) {
  if (floor == null) return null;
  const quote = quoteTreasuryTermPricing(openingGDP, annual,
    { maturityWeights: issuanceMaturityWeights(annual.newDebtTermYears) });
  const minimum = (1 + floor / 100) / (1 + link) - 1;
  if (quote.tranches.every(t => t.nominalRate >= minimum)) return null;
  const coupons = new Map();
  let mean = 0;
  for (const t of quote.tranches) {
    const rate = Math.max(minimum, t.nominalRate);
    coupons.set(t.years, rate);
    mean += t.weight * rate;
  }
  const shift = mean - quote.nominalRate;
  const realInterestRate = annual.realInterestRate + (shift + Number.EPSILON) / (1 + annual.inflationRate);
  return { realInterestRate, coupons, mean, unfloored: quote.nominalRate };
}

export function settleFloor(f, year, floor) {
  if (!floor) return;
  const fix = (ledger, spread) => ledger.map(v => v.issueYear !== year ? v :
    { ...v, nominalRate: floor.coupons.get(v.maturityYear - year) - spread });
  f.debtVintageLedger = fix(f.debtVintageLedger, 0);
  f.baseRateDebtVintageLedger = fix(f.baseRateDebtVintageLedger, f.riskPremium.premiumRate);
  f.targetNominalInterestRate = floor.mean;
}
