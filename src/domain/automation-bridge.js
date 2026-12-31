// Compare in the same order for every year. Interest is part of each
// difference. Accumulate nominal flows, then deflate at the comparison date.
export function debtSteps(result, path) {
  const { paths, controls, physical } = result;
  const same = p => p.indexed === path.indexed && p.contract === path.contract;
  const matched = controls.find(same);
  const control = controls.includes(path);
  const automated = control ? matched : paths.slice(1).find(p => same(p) && p.base === 'none');
  const sequence = [paths[0], matched, automated, path];
  return sequence.slice(1).map((current, k) => {
    const previous = sequence[k];
    let primary = 0, interest = 0, adjustment = 0;
    return current.years.map((r, i) => {
      const prior = previous.years[i], price = physical[i].price;
      if (i) {
        primary += (prior.primary - r.primary) * price;
        interest += (r.interest - prior.interest) * price;
        adjustment += (r.adjustment - prior.adjustment) * price;
      }
      return { debt: r.debt, delta: r.debt - prior.debt, cash: r.cash - prior.cash,
        primary: primary / price, interest: interest / price, adjustment: adjustment / price,
        stress: current.stress, pending: current.pending };
    });
  });
}
