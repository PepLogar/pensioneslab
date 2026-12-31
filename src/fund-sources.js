// Additional saving is a sub-ledger of the reported total, never an extra asset.
// The same contract and returns apply to both sources once an annuity starts.
export function extraStock(item) {
  if (item.side) return item.side.fundedAssets;
  return item.retired ? item.fundedAssets * (item.extraFraction ?? 0) : (item.extraAssets ?? 0);
}

export function extraLedger(common, extraCommon, opening) {
  let investment = 0, bequests = 0, pooled = 0, payments = 0;
  return {
    gain(value) { investment += value; },
    payment(value) { payments += value; },
    // Also used on the opening reserve's deferred coupon, after contributions and deaths.
    distribute(total, extra, survival, deaths) {
      const ordinary = total - extra;
      const collective = common === extraCommon ? (common ? total : 0) : common ? ordinary : extra;
      const individual = common === extraCommon ? (common ? 0 : total) : common ? extra : ordinary;
      if (extraCommon) pooled += extra * deaths;
      else bequests += extra * deaths;
      return {
        balance: individual + (survival > 0 ? collective / survival : 0),
        extra: extraCommon ? (survival > 0 ? extra / survival : 0) : extra,
        pooled: collective * deaths, bequests: individual * deaths
      };
    },
    close(cohorts, contributions, loss) {
      let active = 0, retired = 0;
      for (const item of cohorts) {
        const amount = extraStock(item) * item.size;
        if (item.retired) retired += amount;
        else active += amount;
      }
      return { extraFundedAssetsStart: opening, extraFundedAssets: active + retired, extraActiveAssets: active, extraRetiredAssets: retired,
        extraInvestmentReturn: investment, extraBenefits: payments, extraBequests: bequests, extraPooled: pooled,
        extraLoss: loss, extraBalanceResidual: active + retired - opening - contributions - investment + payments + bequests + loss };
    }
  };
}

// The additional annuity has its own contract and reserve. The shared
// captive settlement supplies the actual coupon after Treasury financing.
export function settleAdditional(s, rate, size, survival, positions, ledger) {
  const payment = Math.min(s.fundedAssets, .5 * s.fundedAnnual);
  const shortfall = (.5 * s.fundedAnnual - payment) * size;
  s.fundedAssets -= payment;
  ledger.payment(payment * size);
  const cap = s.preservedFundedAssets;
  const preservedReturn = positions ? 0 : cap * rate;
  const preserved = Math.max(0, preservedReturn) * size;
  s.preservedFundedAssets = cap + Math.min(0, preservedReturn);
  const gain = positions ? 0 : s.fundedAssets * rate;
  if (positions && (s.fundedAssets || cap)) positions.push({ item:s, size, survival, reserve:s.fundedAssets, side:true });
  ledger.gain(gain * size);
  s.fundedAssets += gain;
  const before = s.fundedAnnual;
  if (!positions && s.annuityHalfRate > -1) s.fundedAnnual *= (1 + rate) / (1 + s.annuityHalfRate);
  const adjustment = (s.fundedAnnual - before) * size * survival;
  const deaths = size * (1 - survival);
  const credits = s.fundedAssets * deaths;
  s.fundedAssets = survival > 0 ? s.fundedAssets / survival : 0;
  return { payment, shortfall, preserved, gain: gain * size, adjustment, credits, preservedBequests: s.preservedFundedAssets * deaths };
}
