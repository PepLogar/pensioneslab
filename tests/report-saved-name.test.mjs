// The report names only a saved snapshot that can be identified unambiguously.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, STATE_VERSION } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';

const entry = (id, name, selectedYear, limits = DEFAULT_LIMITS) => ({
  id, name, selectedYear, limits, config: DEFAULT_CONFIG, stateVersion: STATE_VERSION
});

let instance = 0;
async function openStore(entries) {
  const values = new Map();
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value))
  };
  globalThis.window = { addEventListener() {} };
  const store = await import(`../src/shared/scenario-store.js?report=${++instance}`);
  store.replaceSavedCustomScenarios(entries);
  return store;
}

test('Informe: opening a saved scenario identifies its year and limits, independent of library order', async () => {
  const store = await openStore([
    entry('a', 'Otro año', 2050),
    entry('b', 'Otra deuda', 2040, { ...DEFAULT_LIMITS, maxDebtGDP: 160 }),
    entry('c', 'Mi escenario', 2040)
  ]);
  store.loadCustomScenario('c');
  const snapshot = store.getState();
  assert.equal(store.findMatchingSavedScenario(snapshot.config)?.name, 'Mi escenario');
  store.loadCustomScenario('b');
  assert.equal(store.findMatchingSavedScenario()?.name, 'Otra deuda');
  store.loadCustomScenario('a');
  assert.equal(store.findMatchingSavedScenario()?.name, 'Otro año');
  // The simulation may finish after another scenario has been opened.
  assert.equal(store.findMatchingSavedScenario(snapshot.config, snapshot)?.name, 'Mi escenario');
});

test('Informe: an unsaved change or two identical snapshots leave the system title in place', async () => {
  const store = await openStore([entry('a', 'Original', 2040), entry('b', 'Copia', 2040)]);
  store.loadCustomScenario('a');
  assert.equal(store.findMatchingSavedScenario(), null);
  store.deleteCustomScenario('b');
  assert.equal(store.findMatchingSavedScenario()?.name, 'Original');
  for (const patch of [
    { selectedYear: 2041 },
    { limits: { minReplacementRate: 45 } },
    { limits: { maxPensionGapGDP: 6 } },
    { config: { retirementAge: 68 } }
  ]) {
    store.loadCustomScenario('a');
    store.updateScenario(patch);
    assert.equal(store.findMatchingSavedScenario(), null);
  }
});
