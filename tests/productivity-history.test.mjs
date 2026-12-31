// «Productividad y salarios como en España desde 1995»: an option in 1.97, the default since 1.98 (the author,
// 28/11/2026: there is no credible sign of the change the Ageing Report needs). On, from 2028 neither the real wage
// nor output per worker grows faster than 0.4 % a year; off, the Ageing Report path, exactly as up to 1.97.
// Saved scenarios move to it (state 38); the profiles of other institutions keep the Ageing Report path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { simulationKey } from '../src/shared/sim-key.js';
import { cappedIndex, HISTORIC_GROWTH, HISTORIC_FROM } from '../src/shared/productivity-history.js';
import { SETTINGS_CATALOG, settingHelp } from '../src/shared/settings-catalog.js';
import { ASSUMPTIONS } from '../src/domain/assumptions-catalog.js';
import { configForStateVersion } from '../src/risk-state-migration.js';
import { STATE_VERSION } from '../src/shared/storage-ids.js';
import { REFERENCE_PROFILES } from '../src/domain/reference-profiles.js';

// 3.0-a (Mesa 007, decision 1A): off by default, the common world of the five systems; on, Spain's stagnation.
const base = validateConfig(DEFAULT_CONFIG);
const on = simulate(validateConfig({ ...base, productivityHistoric: 1 })), off = simulate(base);
const growth = (run, key, year) => run.years.find(r => r.year === year)[key] / run.years.find(r => r.year === year - 1)[key] - 1;

test('off by default since 3.0-a, always in the cache key and the echo; saved scenarios keep their own, profiles keep their path', () => {
  assert.equal(base.productivityHistoric, 0);
  assert.equal(on.config.productivityHistoric, 1);
  assert.equal(off.config.productivityHistoric, 0);
  assert.notEqual(simulationKey(base), simulationKey({ ...base, productivityHistoric: 1 }));
  assert.ok(STATE_VERSION >= 48); // 44 in 3.0-a (the common starting world); 45 in 3.0-c (the automation rule); 46 in 3.0-d; 47 in 3.0-f; 48 in PL-4.0
  assert.equal(configForStateVersion({ ...base, productivityHistoric: 1 }, 43).productivityHistoric, 1, 'a scenario saved before 44 keeps its world (3.0-a1)');
  assert.equal(configForStateVersion({ ...base, productivityHistoric: 1 }, 44).productivityHistoric, 1, 'from 44 a 1 is a choice');
  for (const profile of REFERENCE_PROFILES) assert.equal(profile.patch.productivityHistoric, 0, profile.id);
});

test('with the stagnation on: from 2031 the real wage grows at most 0.4 % a year; up to 2027 nothing changes', () => {
  for (const year of [2026, 2027]) {
    assert.equal(on.years.find(r => r.year === year).wage, off.years.find(r => r.year === year).wage, `${year}`);
  }
  for (let year = 2031; year <= 2070; year++) assert.ok(growth(on, 'wage', year) <= HISTORIC_GROWTH + 1e-9, `${year}: ${growth(on, 'wage', year)}`);
  assert.ok(growth(off, 'wage', 2045) > 0.015, 'the Ageing Report path is well above it in the 2040s');
  // Pensions hold better against wages, and the system breaks earlier: fewer contributions, more weight in GDP.
  const at = (run, year) => run.years.find(r => r.year === year);
  assert.ok(at(on, 2070).replacementRate > at(off, 2070).replacementRate);
  assert.ok(at(on, 2050).publicPensionSpendingGDP > at(off, 2050).publicPensionSpendingGDP);
  assert.ok(at(on, 2070).debtGDP > at(off, 2070).debtGDP);
});

test('the ceiling keeps the years before 2028 and lower years as they are', () => {
  const index = new Map([[2026, 1], [2027, 1.01], [2028, 1.03], [2029, 1.031], [2030, 1.05]]);
  const capped = cappedIndex(index);
  assert.equal(capped.get(2027), 1.01);
  assert.ok(Math.abs(capped.get(2028) - 1.01 * (1 + HISTORIC_GROWTH)) < 1e-12);
  assert.ok(Math.abs(capped.get(2029) / capped.get(2028) - 1.031 / 1.03) < 1e-12, 'a year below the ceiling keeps its growth');
  assert.equal(HISTORIC_FROM, 2028);
});

test('it is explained where it is changed and in «Metodología», with its source', () => {
  const entry = SETTINGS_CATALOG.find(e => e.key === 'productivityHistoric');
  assert.equal(entry.level, 'basic');
  assert.match(settingHelp('productivityHistoric'), /0,4 % al año/);
  const assumption = ASSUMPTIONS.find(a => a.id === 'productividad-salarios');
  assert.match(assumption.value, /0,8 % al año/);
  assert.match(assumption.source, /Doménech/);
  assert.deepEqual(assumption.at, ['productivityGrowth', 'productivityHistoric']);
});
