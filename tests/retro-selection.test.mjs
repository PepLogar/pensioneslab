import { readFileSync } from 'node:fs';
const fixture = ext => readFileSync(new URL('./fixtures/retro-ad2bbda.' + ext, import.meta.url));
const v50 = JSON.parse(fixture('json'));
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig, STATE_VERSION, CALIBRATION_ID } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { simulate } from '../src/simulation.js';
import { activeSystemKey, comparisonConfigs, FLAGSHIP_PROGRESSIVE, FLAGSHIP_RETRO_1985, selectSystemPatch } from '../src/shared/scenario-labels.js';
import { encodeScenarioHash, decodeScenarioHash } from '../src/shared/share-link.js';
import { libraryEntry } from '../src/shared/scenario-library.js';
import { canonicalConfig } from '../src/shared/sim-key.js';

const current = validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_PROGRESSIVE, transitionMode: 'two-stage-relay',
  transitionCutoffAge: 41, transitionYears: 41 });
const historical = validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_RETRO_1985, transitionYears: 38, transitionCutoffAge: 44 });
const decode = hash => decodeScenarioHash(hash, DEFAULT_CONFIG, validateConfig);

test('41/41 is a current transition and editing the two sliders does not undo an explicit 1985 opening', () => {
  assert.equal(activeSystemKey(current), 'progressive');
  assert.equal(Boolean(simulate(current).retro1985), false);
  assert.equal(activeSystemKey(historical), 'retro1985');
  const past = simulate(historical);
  assert.equal(past.retro1985, true);
  assert.equal(past.control1985.config.retro1985, 0);
  assert.notDeepEqual(canonicalConfig(current), canonicalConfig({ ...current, retro1985: 1 }));
  assert.throws(() => validateConfig({ ...current, retro1985: 2 }), /retro1985/);
  for (const config of [current, historical]) {
    const entries = comparisonConfigs(config, { includeMixedGradual: true, includeRetro1985: true });
    for (const { key, config: run } of entries) {
      assert.equal(activeSystemKey(run), key);
      if (key === activeSystemKey(config)) assert.deepEqual(run, config);
      const switched = validateConfig({ ...config, ...selectSystemPatch(key, config, FLAGSHIP_PROGRESSIVE) });
      assert.equal(activeSystemKey(switched), key);
    }
    assert.deepEqual(decode(encodeScenarioHash(config, DEFAULT_CONFIG)).config, config);
  }
});

test('state 49 preserves the previous 41/41 opening, names, limits, year and edited values only on migration', async t => {
  globalThis.window = { addEventListener() {} };
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  t.after(() => { delete globalThis.window; delete globalThis.localStorage; });
  const { parseStoredState } = await import('../src/shared/scenario-store.js');
  const legacy = { ...current, retirementAge: 69, realReturn: 0.037 };
  delete legacy.retro1985;
  const expected = { ...legacy, retro1985: 1 };
  const entry = { id: 's-1', name: 'Mi transición', selectedYear: 2053, limits: DEFAULT_LIMITS, config: legacy,
    compare: true, createdAt: 1234, stateVersion: 49 };
  const old = { version: 49, calibration: CALIBRATION_ID, selectedYear: 2042, limits: DEFAULT_LIMITS, expert: true,
    config: legacy, saved: [entry] };
  const opened = parseStoredState(JSON.stringify(old));
  assert.deepEqual(opened.config, expected);
  assert.equal(opened.selectedYear, 2042);
  assert.equal(opened.expert, true);
  assert.deepEqual(opened.saved[0].config, expected);
  assert.deepEqual(libraryEntry(entry), { ...entry, stateVersion: STATE_VERSION, config: expected });
  assert.deepEqual(libraryEntry({ ...entry, stateVersion: STATE_VERSION, config: current }).config, current);
  assert.deepEqual(parseStoredState(JSON.stringify(opened)), opened);
  const oldLink = '#escenario=' + Buffer.from(JSON.stringify({ ...FLAGSHIP_PROGRESSIVE, retro1985: undefined,
    transitionMode: legacy.transitionMode, transitionYears: 41, transitionCutoffAge: 41, _version: 49 })).toString('base64url');
  assert.equal(decode(oldLink).config.retro1985, 1);
  assert.equal(decode(oldLink).diff.retro1985, 1);
});

test('estado 50 conserva el recorte al migrar una vez. Un calendario actual o parcial no inventa historia', async t => {
  globalThis.window = { addEventListener() {} };
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  t.after(() => { delete globalThis.window; delete globalThis.localStorage; });
  const { parseStoredState } = await import('../src/shared/scenario-store.js');
  const { buildModelsXlsxBytes, parseImportedModelFile } = await import('../src/shared/excel-models-io.js');
  const paymentAdjustments = [{ year: 2027, publicPensionCut: 0, otherSpendingCut: .05 }];
  const config = { ...historical, paymentAdjustments };
  const legacy = v50.config;
  const expected = { ...config, retroOtherSpendingCut: .05 };
  const entry = { id: 's-1', name: 'Mi recorte', selectedYear: 2048, limits: DEFAULT_LIMITS,
    config: legacy, compare: true, createdAt: 1234, stateVersion: 50 };
  const old = { version: 50, calibration: CALIBRATION_ID, selectedYear: 2048, limits: DEFAULT_LIMITS,
    config: legacy, saved: [entry] };
  const migrated = parseStoredState(JSON.stringify(old));
  assert.deepEqual(migrated.config, expected);
  assert.deepEqual(migrated.saved[0].config, expected);
  assert.deepEqual(libraryEntry(entry).config, expected);
  assert.deepEqual(parseStoredState(JSON.stringify(migrated)), migrated);
  const oldLink = '#escenario=' + Buffer.from(JSON.stringify({ ...legacy, _version: 50 })).toString('base64url');
  assert.deepEqual(decode(oldLink).config, expected);
  const read = (file, base) => parseImportedModelFile(new TextEncoder().encode(JSON.stringify(file)), 'copia.json', base);
  assert.deepEqual((await read({ config: legacy }, DEFAULT_CONFIG)).config, expected);
  const partial = await read({ config: { paymentAdjustments } }, { ...historical, retroOtherSpendingCut: .03 });
  assert.equal(partial.config.retroOtherSpendingCut, .03);
  for (const source of [config, expected]) {
    assert.deepEqual(decode(encodeScenarioHash(source, DEFAULT_CONFIG)).config, source);
    const book = buildModelsXlsxBytes({ state: { config: source, selectedYear: 2048, limits: DEFAULT_LIMITS } });
    assert.deepEqual((await parseImportedModelFile(book, 'prueba.xlsx', DEFAULT_CONFIG)).config, source);
  }
  assert.notDeepEqual(canonicalConfig(config), canonicalConfig(expected));
  assert.throws(() => validateConfig({ ...config, retroOtherSpendingCut: 1.01 }), /retroOtherSpendingCut/);
});

test('una copia de la 4.2.15 fija su historia antes de aplicar los cambios del Excel o JSON', async () => {
  const { extractZipTextEntries, buildZipArchive, parseImportedModelFile } =
    await import('../src/shared/excel-models-io.js');
  const paymentAdjustments = [{ year: 2027, publicPensionCut: 0, otherSpendingCut: .05 }];
  const config = { ...historical, retroOtherSpendingCut: .05, paymentAdjustments };
  const state = { config, selectedYear: 2048, limits: DEFAULT_LIMITS };
  const sheets = await extractZipTextEntries(fixture('xlsx'));
  assert.doesNotMatch(sheets.get('xl/worksheets/sheet1.xml'), /retroOtherSpendingCut/);
  const book = () => buildZipArchive([...sheets].map(([name, data]) => ({ name, data })));
  const restored = await parseImportedModelFile(book(), 'anterior.xlsx', DEFAULT_CONFIG);
  assert.deepEqual(restored.config, config);
  assert.equal(restored.edits, 0);
  const second = 'xl/worksheets/sheet2.xml';
  const measures = sheets.get(second);
  sheets.set(second, measures.replace('<c r="C26"><v>0</v>', '<c r="C26"><v>6</v>'));
  const edited = await parseImportedModelFile(book(), '2050.xlsx', DEFAULT_CONFIG);
  assert.equal(edited.config.paymentAdjustments.at(-1).year, 2050);
  assert.equal(edited.config.retroOtherSpendingCut, .05);
  const json = v50;
  const read = data => parseImportedModelFile(new TextEncoder().encode(JSON.stringify(data)), 'anterior.json',
    { ...historical, retroOtherSpendingCut: .03 });
  assert.deepEqual((await read(json)).config, config);
  assert.equal((await read({ ...json, config: { paymentAdjustments } })).config.retroOtherSpendingCut, .03);
});
