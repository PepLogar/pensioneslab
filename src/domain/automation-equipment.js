// A unit covers all reference hours of one sector. Price at order is fixed in
// euros of 2026. A prior installation can be idle and work again without a purchase.
export function fleet() {
  let assets = [], retired = 0;
  return (year, target, sectorOutput, volume, budgetPct, s, opening = null) => {
    const total = list => list.reduce((n, a) => n + a.units, 0);
    let expired = 0, obsolete = 0, writeOff = 0;
    for (const a of assets) {
      if (year >= a.install + s.life) {
        expired += a.units;
        a.units = 0;
      } else if (year === s.lossYear && year > a.install) {
        const lost = s.obsolete / 100;
        writeOff += a.cost * lost * (1 - (year - a.install) / s.life);
        obsolete += a.units * lost;
        a.cost *= 1 - lost;
        a.units *= 1 - lost;
      }
    }
    retired += expired + obsolete;
    assets = assets.filter(a => a.units > 0);
    // Look ahead only to known expiry at delivery. Pending orders are assets too.
    const arrival = year + s.lead;
    const advance = s.renewal === 'planned' && arrival <= 2070 ?
      total(assets.filter(a => a.install + s.life <= arrival)) : 0;
    const wanted = Math.max(0, target - (total(assets) - advance));
    const price = sectorOutput * s.machine / 100 * s.purchase / 100;
    const budget = year <= s.financeUntil ? sectorOutput * budgetPct / 100 : 0;
    const authorized = price > 0 ? Math.min(wanted, budget / price) : 0;
    const capitalLimit = opening === null || year > s.financeUntil ? 0 : s.externalCap * 1e6;
    const available = opening === null ? budget : Math.max(0, opening + capitalLimit);
    const order = price > 0 ? Math.min(authorized, available / price) : 0;
    const purchase = order * price;
    const external = opening === null ? 0 : Math.min(capitalLimit, Math.max(0, purchase - opening));
    // A negative balance is already ordered replacement, never an additional retirement.
    const renewal = Math.min(Math.max(0, retired + advance), order);
    retired -= renewal;
    if (order > 0) assets.push({ install: year + s.lead, units: order, cost: purchase });
    const working = assets.filter(a => a.install <= year);
    const installed = total(working);
    const used = Math.min(target, installed);
    const capacity = installed * sectorOutput * s.machine / 100;
    const pipeline = total(assets.filter(a => a.install > year));
    const gap = Math.max(0, target - used), delayed = Math.min(gap, pipeline);
    return { target, installed, used, idle: installed - used, demandIdle: used * (1 - volume),
      expired, obsolete, order, renewal, expansion: order - renewal,
      commissioned: total(working.filter(a => a.install === year)),
      pipeline, gap, delayed, unfunded: gap - delayed, wanted, authorized,
      budgetShort: wanted - authorized, cashShort: authorized - order,
      opening, external, price, advance,
      capacity, purchase, budget, maintenance: capacity * s.maintenance / 100, writeOff,
      depreciation: working.reduce((n, a) => n + a.cost / s.life, 0) };
  };
}

// A memorandum of the incremental private flows, never an extra return or
// a benefit. The portfolio return already booked is reconciled by difference.
export function splitCash(p, tax, s, arrears = 0) {
  const cash = p.net - tax;
  // The annual approximation already expenses its equivalent annual cost.
  // An installed asset consumes cash on order and income only as it ages.
  const accounting = s.equipment === 'stock' ?
    cash + (p.investment ?? 0) - (p.depreciation ?? 0) - (p.writeOff ?? 0) : cash;
  const distributed = Math.max(0, Math.min(cash - arrears, accounting)) * s.distribution / 100;
  const share = p.openFund > 0 ? s.ownership / 100 : 0;
  const fundCash = distributed * share;
  const loss = Math.min(0, accounting) * share;
  const recognisedLoss = Math.max(-p.openFund, loss);
  const attributable = fundCash + recognisedLoss;
  return { accounting, retainedIncome: accounting - distributed, retained: cash - distributed, distributed, fundCash, otherCash: distributed - fundCash,
    lossExposure: recognisedLoss, outsideReturn: p.investmentReturn - attributable,
    unabsorbedLoss: recognisedLoss - loss };
}

// Signed balance of the incremental project only. A negative closing balance
// is an explicit outstanding shortfall, never purchasing power.
export function settleOrder(e, p, tax, s) {
  const priorGap = Math.max(0, -e.opening - e.external);
  const split = splitCash(p, tax, s, priorGap);
  const operatingCash = p.net + e.purchase - tax;
  const closing = e.opening + e.external + split.retained;
  if (!Number.isFinite(closing) || e.purchase > Math.max(0, e.opening + e.external) + .01)
    throw new RangeError('El pago al proveedor supera los recursos disponibles en ' + p.year + '.');
  return { operatingCash, paidOut: split.distributed, closing, uncovered: Math.max(0, -closing) };
}

export function fleetTotals(installations) {
  return Object.fromEntries(['business','state'].map(key => {
    const years = installations.map(row => row[key]).filter(Boolean);
    const sum = name => years.reduce((n, r) => n + r[name], 0);
    return [key, { paid: sum('purchase'), service: sum('used'),
      interrupted: years.filter(r => r.target > 0 && r.used < 1e-10).length,
      missing: sum('gap'), orderedRenewal: sum('renewal'), pipeline: years.at(-1)?.pipeline ?? 0 }];
  }));
}
