import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { INITIAL, SYSTEMS, quickPair, quickHash, readQuickHash, quickSeries } from '../src/domain/quick-view.js';
import { comparisonFile } from '../src/shared/export-files.js';
import { importModel } from '../src/shared/import-review.js';
import { activeSystemKey } from '../src/shared/scenario-labels.js';
import { simulate } from '../src/simulation.js';
import { canonicalConfig } from '../src/shared/sim-key.js';

const proposal = { ...INITIAL, system: 'ndc', metric: 'deuda', year: 2061,
  retirementAge: 2, contributionRate: 1, productivityGrowth: -0.5 };

test('only the versioned quick-view controls travel, never arbitrary settings', () => {
  const link = quickHash({ ...proposal, config: { secret: 'private' } });
  assert.equal(link.includes('private'), false);
  assert.deepEqual(readQuickHash(link), proposal);
  for (const invalid of [link + '&anio=2060', link + '&escenario=x', link.replace('2061', '2071'),
    link.replace('ndc', 'retro1985'), link.replace('actuarial-', 'old-'), link.replace('cuota=1', 'cuota=9'),
    link.replace('retraso=2', 'retraso='), '#escenario=ABC']) assert.equal(readQuickHash(invalid), null);
  assert.deepEqual(readQuickHash(''), INITIAL);
});

test('both systems use the same measures as the desktop console', () => {
  for (const system of Object.keys(SYSTEMS)) {
    const pair = quickPair({ ...proposal, system });
    assert.deepEqual(pair.map(activeSystemKey), ['payg', system]);
    for (const c of pair) {
      assert.equal(c.retirementAge, DEFAULT_CONFIG.retirementAge + 2);
      assert.equal(c.contributionRate, DEFAULT_CONFIG.contributionRate + 0.01);
      assert.equal(c.productivityGrowth, -0.005);
      assert.equal(c.realWageGrowth, -0.005);
    }
  }
});

test('default mobile comparison matches the existing annual engine reference, including fund and public debt', () => {
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/engine-reference-4.2.60.json', import.meta.url)));
  const configs = quickPair(INITIAL);
  for (const config of configs) {
    const actual = quickSeries(simulate(canonicalConfig(config))).rows;
    const saved = fixture.systems[activeSystemKey(config)].years;
    assert.equal(actual.length, saved.length);
    actual.forEach((v, i) => {
      assert.equal(v.year, saved[i].year);
      assert.equal(Number((v.pension * 12).toPrecision(10)), saved[i].averagePensionAnnual);
      assert.equal(Number(v.deuda.toPrecision(10)), saved[i].debtGDP);
      assert.equal(Number(v.fondo.toPrecision(10)), saved[i].fundedAssetsGDP);
    });
  }
});

test('desktop handoff requires review and leaves the open scenario in place on cancellation', async () => {
  const before = { config: validateConfig(DEFAULT_CONFIG), limits: DEFAULT_LIMITS, selectedYear: 2030, preferences: {} };
  const [, config] = quickPair(proposal);
  const bytes = new TextEncoder().encode(JSON.stringify(comparisonFile({ config, selectedYear: proposal.year, limits: DEFAULT_LIMITS })));
  for (const accept of [false, true]) {
    let calls = 0, replacement;
    await importModel(bytes, 'vista-rapida.json', {
      requireReview: true, readCurrentState: () => before, sameConfig: isDeepStrictEqual,
      confirmImport: async () => { calls++; return accept; },
      replaceWhole: (config, options) => { replacement = { config, options }; }
    });
    assert.equal(calls, 1);
    if (!accept) assert.equal(replacement, undefined);
    else {
      assert.deepEqual(replacement.config, validateConfig(config));
      assert.equal(replacement.options.selectedYear, proposal.year);
    }
  }
});
