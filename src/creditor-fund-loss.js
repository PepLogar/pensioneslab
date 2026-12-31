import { valueCreditorExchange } from './creditor-valuation.js';

/** A hypothetical MARKET-VALUE exposure to a pro-rata slice of opening public
 * debt. An exchange changes that slice's value through principal, coupon and
 * maturity. Existing collective private annuities have no external guarantee:
 * their reserves and payment rates absorb the SAME proportional value change.
 * Mutates only fundedAssets and the fundedAnnual of already retired cohorts.
 * A signed loss can be negative (gain); it is not another public cash expense. */
export function applyCreditorFundLoss(cohorts, previous, policy) {
  const share = policy?.fundedSovereignShare, haircut = policy?.haircut;
  if (!Array.isArray(cohorts) || !Number.isFinite(share) || share < 0 || share > 1 ||
      !Number.isFinite(haircut) || haircut < 0 || haircut > 1 ||
      !Number.isFinite(previous?.debt) || previous.debt < 0 ||
      !Number.isFinite(previous?.priceIndex) || previous.priceIndex <= 0) {
    throw new RangeError('Invalid funded sovereign loss inputs');
  }
  let openingFundedAssetsReal = 0, activeAssets = 0, retiredAssets = 0, retiredAnnual = 0;
  for (const cohort of cohorts) {
    if (!Number.isFinite(cohort.size) || cohort.size < 0 ||
        !Number.isFinite(cohort.fundedAssets) || cohort.fundedAssets < 0 ||
        (cohort.retired && (!Number.isFinite(cohort.fundedAnnual) || cohort.fundedAnnual < 0))) {
      throw new RangeError('Invalid funded pension cohort');
    }
    const assets = cohort.fundedAssets * cohort.size;
    openingFundedAssetsReal += assets;
    if (cohort.retired) {
      retiredAssets += assets;
      retiredAnnual += cohort.fundedAnnual * cohort.size;
    } else activeAssets += assets;
  }
  const valuation = valueCreditorExchange(previous, policy);
  const price = previous.priceIndex;
  const requestedExposureNominal = openingFundedAssetsReal * share * price;
  // A captive fund (policy.faceValueOnly) holds the bonds at face value: its book value is their principal, so
  // the haircut takes exactly that share of it, whatever the discount rate (1.76; docs/REVISION-ADVERSARIAL-2026-11-25.md, 4).
  // Otherwise the exposure is a market-value slice converted to face through the old present value.
  const exposureMarketNominal = policy.faceValueOnly
    ? Math.min(requestedExposureNominal, valuation.originalPrincipalNominal)
    : Math.min(requestedExposureNominal, valuation.oldPresentValueNominal * (policy.available ?? 1));
  const ownershipShare = policy.faceValueOnly
    ? (valuation.originalPrincipalNominal > 0 ? exposureMarketNominal / valuation.originalPrincipalNominal : 0)
    : (valuation.oldPresentValueNominal > 0 ? exposureMarketNominal / valuation.oldPresentValueNominal : 0);
  const exposureNominal = valuation.originalPrincipalNominal * ownershipShare;
  const lossNominal = exposureNominal * haircut;
  const principalWrittenOffReal = lossNominal / price;
  // A captive fund keeps the exchanged bonds and earns their new coupons (src/progressive-transition.js, since 1.74):
  // the haircut takes only their face value, or the lower coupons would count twice (since 1.75; policy.faceValueOnly).
  const fundedEconomicLossNominal = policy.faceValueOnly ? lossNominal : valuation.economicLossNominal * ownershipShare;
  const fundedRestructuringLoss = fundedEconomicLossNominal / price;
  // Split the single loss on the same basis as the opening asset. The face
  // amount cancelled belongs to the debt reconciliation, not to this sum.
  // With no remaining principal the whole loss is due to the haircut.
  const fundedHaircutLoss = policy.faceValueOnly || haircut === 1
    ? fundedRestructuringLoss : exposureMarketNominal * haircut / price;
  const fundedTermsLoss = fundedRestructuringLoss - fundedHaircutLoss;
  const lossShare = openingFundedAssetsReal > 0 ? fundedRestructuringLoss / openingFundedAssetsReal : 0;
  // Keep the zero-exposure/equal-contract arithmetic literally unchanged.
  if (lossShare !== 0) {
    // A total write-off cannot leave negative reserves through round-off in
    // exposure / PV * PV. Economically lossShare is bounded above by one.
    const remainingShare = Math.max(0, 1 - lossShare);
    for (const cohort of cohorts) {
      cohort.fundedAssets *= remainingShare;
      if (!cohort.retired && cohort.extraAssets) cohort.extraAssets *= remainingShare;
      // The capital kept for the «preserve capital» reading loses the same share (since 1.72; review, 5).
      if (Number.isFinite(cohort.preservedFundedAssets)) cohort.preservedFundedAssets *= remainingShare;
      if (cohort.retired) cohort.fundedAnnual *= remainingShare;
    }
  }
  const totalHaircutNominal = previous.debt * price * haircut;
  return { fundedHaircutLoss, fundedTermsLoss, fundedRestructuringLoss, creditorFundLoss: {
    openingFundedAssetsReal, requestedShare: share,
    effectiveShare: openingFundedAssetsReal > 0 ? exposureMarketNominal / price / openingFundedAssetsReal : 0,
    exposureNominal, exposureMarketNominal, lossNominal, principalWrittenOffReal, totalHaircutNominal,
    remainingCreditorLossNominal: Math.max(0, totalHaircutNominal - lossNominal),
    activeLossReal: activeAssets * lossShare, retiredLossReal: retiredAssets * lossShare,
    privateAnnualReductionReal: retiredAnnual * lossShare,
    capped: requestedExposureNominal > (policy.faceValueOnly ? valuation.originalPrincipalNominal : valuation.oldPresentValueNominal * (policy.available ?? 1)),
    valuation: { ...valuation, ownershipShare, fundedEconomicLossNominal,
      remainingEconomicLossNominal: valuation.economicLossNominal - fundedEconomicLossNominal,
      fundedTermsLossNominal: fundedTermsLoss * price }
  } };
}

// Captive holdings settle first at par. The market portfolio can only
// exchange the remaining share of the same sovereign issue.
export function splitExchange(cohorts, previous, policy, mainCaptive, sideCaptive) {
  const side = cohorts.map(c => Object.assign(c.side ?? {}, { size: c.size, retired: c.retired,
    fundedAssets: c.side?.fundedAssets ?? 0, fundedAnnual: c.side?.fundedAnnual ?? 0 }));
  const face = { ...policy, fundedSovereignShare: 1, faceValueOnly: true };
  if (mainCaptive === sideCaptive)
    return applyCreditorFundLoss([...cohorts, ...side], previous, mainCaptive ? face : policy);
  const a = applyCreditorFundLoss(mainCaptive ? cohorts : side, previous, face);
  const b = applyCreditorFundLoss(mainCaptive ? side : cohorts, previous, {
    ...policy, available: Math.max(0, 1 - a.creditorFundLoss.valuation.ownershipShare)
  });
  const x = a.creditorFundLoss, y = b.creditorFundLoss;
  for (const k of ['fundedHaircutLoss','fundedTermsLoss','fundedRestructuringLoss']) a[k] += b[k];
  for (const k of ['openingFundedAssetsReal','exposureNominal','exposureMarketNominal','lossNominal',
    'principalWrittenOffReal','activeLossReal','retiredLossReal','privateAnnualReductionReal']) x[k] += y[k];
  x.requestedShare = x.openingFundedAssetsReal ? (x.openingFundedAssetsReal - y.openingFundedAssetsReal +
    y.openingFundedAssetsReal * y.requestedShare) / x.openingFundedAssetsReal : 0;
  x.effectiveShare = x.openingFundedAssetsReal ? x.exposureMarketNominal / previous.priceIndex / x.openingFundedAssetsReal : 0;
  x.capped ||= y.capped;
  x.remainingCreditorLossNominal = Math.max(0, x.totalHaircutNominal - x.lossNominal);
  for (const k of ['ownershipShare','fundedEconomicLossNominal','fundedTermsLossNominal']) x.valuation[k] += y.valuation[k];
  x.valuation.remainingEconomicLossNominal = x.valuation.economicLossNominal - x.valuation.fundedEconomicLossNominal;
  return a;
}
