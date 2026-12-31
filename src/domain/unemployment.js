// Optional experiment. One annual step, before retirement. Rates are shares
// of equivalent work, not a head count or an individual entitlement.
export const coverageDefaults = Object.freeze({
  coverage: 'flat', insuredShare: 80, benefitYears: 1, benefitRate: 60,
  subsidyShare: 50, subsidyYears: 2, subsidyMonthly: 500
});
export const coverageRanges = {
  insuredShare: [0,100], benefitYears: [0,44,1], benefitRate: [0,100],
  subsidyShare: [0,100], subsidyYears: [0,44,1], subsidyMonthly: [0,20000]
};

// Fixed types for the illustrative households. The same probabilities are
// applied to every new spell in the aggregate. Without insurance the subsidy
// can start immediately. A zero amount or duration disables that stage.
export function coverageTypes(s) {
  const insured = s.benefitYears && s.benefitRate ? s.insuredShare / 100 : 0;
  const eligible = s.subsidyYears && s.subsidyMonthly ? s.subsidyShare / 100 : 0;
  const types = [];
  for (const hasBenefit of [true,false]) for (const hasSubsidy of [true,false]) {
    const weight = (hasBenefit ? insured : 1-insured) * (hasSubsidy ? eligible : 1-eligible);
    if (weight > 0) types.push({ weight, benefit: hasBenefit ? s.benefitYears : 0,
      subsidy: hasSubsidy ? s.subsidyYears : 0 });
  }
  return types;
}

export const phaseAt = (type, elapsed) => elapsed < type.benefit ? 'contributory' :
  elapsed < type.benefit + type.subsidy ? 'subsidy' : 'uncovered';
export const phaseLabel = {
  senior:'Mayores de 52', short:'Cotización insuficiente', exhausted:'Tras agotar prestación',
  contributory: 'Prestación contributiva', subsidy: 'Subsidio', uncovered: 'Sin cobertura'
};

// The roster of displaced hours changes with commissioning and retirement of
// equipment. Restore the last vintage first, as in sectorAt.
export function resizeVintages(vintages, year, level) {
  const prior = vintages.reduce((total, v) => total + v.size, 0);
  let growth = level-prior;
  // Spanish coverage keeps the people whose posts were restored. Reuse
  // those posts before assigning new hours to fresh profiles.
  while (growth>1e-12 && vintages.restored?.length) {
    const pool=vintages.restored, previous=pool.at(-1), size=Math.min(growth,previous.size);
    const groups=size<previous.size-1e-12 ? structuredClone(previous.groups) : previous.groups;
    vintages.push({year,size,groups});
    growth-=size;
    previous.size-=size;
    if (previous.size<=1e-12) pool.pop();
  }
  if (growth>1e-12) vintages.push({year,size:growth});
  let restore = prior - level;
  while (restore > 0 && vintages.length) {
    const v = vintages.at(-1), part = Math.min(restore, v.size);
    if (v.groups && part>1e-12) {
      (vintages.restored??=[]).push({year:v.year,size:part,
        groups:part<v.size-1e-12 ? structuredClone(v.groups) : v.groups});
    }
    v.size -= part;
    restore -= part;
    if (v.size <= 0) vintages.pop();
  }
}

// Among the potentially re-employed members of a vintage, preserve occupied
// jobs first. End only the spells actually hired. When jobs vanish the newly
// displaced start at zero without restarting the clocks of the others.
function updateSpells(v, year, out) {
  const spells = v.spells ??= [];
  let change = out - spells.reduce((sum, p) => sum + p.share, 0);
  if (change > 0) spells.push({ since: year, share: change });
  while (change < 0 && spells.length) {
    const last = spells.at(-1), hired = Math.min(last.share, -change);
    last.share -= hired;
    change += hired;
    if (last.share <= 0) spells.pop();
  }
  return spells;
}

export function coverageTracker(s) {
  const manual = [], types = coverageTypes(s);
  return (year, queues, business, state, publicShare) => {
    const totals = { contributory: 0, subsidy: 0, uncovered: 0 };
    function count(size, since) {
      for (const type of types) totals[phaseAt(type, year - since)] += size * type.weight;
    }
    function sector(queue, part, weight) {
      const possible = v => year - v.year >= s.wait && year - v.year < s.wait + s.duration;
      const access = s.redeploy / 100;
      const pool = queue.reduce((n, v) => n + (possible(v) ? v.size * access : 0), 0);
      // A manual bridge with limited vacancies serves the same fraction
      // of each eligible office vintage. Only actual jobs end a spell.
      const fill = pool ? Math.min(1, part.hired / pool) : 0;
      for (const v of queue) {
        const size = v.size * weight;
        count(size * (1 - access), v.year);
        for (const spell of updateSpells(v, year, possible(v) ? 1 - fill : 1))
          count(size * access * spell.share, spell.since);
      }
    }
    sector(queues[0], business, 1 - publicShare);
    sector(queues[1], state, publicShare);
    if (s.schedule === 'stages') {
      // Manual work of origin is disjoint from the temporary office bridge.
      resizeVintages(manual, year, business.robots);
      for (const v of manual) count(v.size * (1 - publicShare), v.year);
    }
    const displaced = (business.level - business.hired) * (1 - publicShare) +
      (state.level - state.hired) * publicShare;
    if (Math.abs(totals.contributory + totals.subsidy + totals.uncovered - displaced) > 1e-10)
      throw new Error('No cuadra la cobertura del desempleo en ' + year);
    return { ...totals, benefitRate: s.benefitRate, subsidyMonthly: s.subsidyMonthly };
  };
}

export function annualPayment(phase, wage, policy) {
  return phase === 'contributory' ? wage * policy.benefitRate / 100 :
    phase === 'subsidy' ? 12 * policy.subsidyMonthly : 0;
}

export function coverageAccount(policy, eligibleWorkers, wage) {
  const contributory = eligibleWorkers * policy.contributory;
  const subsidy = eligibleWorkers * policy.subsidy;
  const uncovered = eligibleWorkers * policy.uncovered;
  const benefits = contributory * annualPayment('contributory', wage, policy);
  const subsidies = subsidy * annualPayment('subsidy', wage, policy);
  return { contributory, subsidy, uncovered, benefits, subsidies };
}
