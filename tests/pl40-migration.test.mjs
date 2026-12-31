// PL-4.0 (Mesa 008, state 48): what was saved with Demarquía and what the console now measures.
// The rows of the conventional systems are proved identical to ade29ee in tests/pl40-identical-rows.test.mjs; the
// original of a stored state or library, kept aside with its notice, in tests/migration-copy-30f.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig, CALIBRATION_ID, STATE_VERSION } from '../src/shared/default-config.js';
import { configForStateVersion, carriesDemarquia, rawCarriesDemarquia, withoutDemarquia, DEMARQUIA_CONFIG_KEYS } from '../src/risk-state-migration.js';
import { decodeScenarioHash, SHARE_PARAM } from '../src/shared/share-link.js';
import { parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { actuarialRow, debtSafeguard, europeanReading, closingClauseReading, firstReplacementBelow, personAnchors, productivityReading, EU_NOT_ASSESSABLE } from '../src/domain/actuarial-board.js';
import { AUTOMATION_REGIMES } from '../src/progressive-transition.js';

const FIFTH = { ...DEFAULT_CONFIG, commonFund: 1, demarquiaRules: 2, canonFirstYear: 2027, canonReformYear: 2030, adminEfficiency: 0.3 };

test('state 48: no setting of Demarquía is left, and none of its regimes', () => {
  assert.ok(STATE_VERSION >= 48);
  for (const key of DEMARQUIA_CONFIG_KEYS) assert.ok(!Object.hasOwn(DEFAULT_CONFIG, key), key);
  assert.deepEqual([...AUTOMATION_REGIMES], ['status-quo-payroll', 'robot-tax-payg', 'capital-boom-dividend']);
  assert.throws(() => validateConfig({ ...DEFAULT_CONFIG, commonFund: 1 }), /commonFund/);
});

test('a configuration saved before 48 loses Demarquía: the fifth system is today\'s Reparto, its regime today\'s', () => {
  const moved = configForStateVersion({ ...FIFTH, automationRegime: 'demarquia-planetaria-au50', retirementAge: 67 }, 47);
  assert.equal(validateConfig(moved).system, 'payg');
  assert.equal(moved.automationRegime, 'status-quo-payroll');
  assert.equal(moved.retirementAge, 67, 'everything else stays');
  for (const key of DEMARQUIA_CONFIG_KEYS) assert.ok(!Object.hasOwn(moved, key), key);
  assert.deepEqual(withoutDemarquia({ ...DEFAULT_CONFIG }), { ...DEFAULT_CONFIG }, 'a configuration without it is not touched');
  assert.equal(configForStateVersion({ ...DEFAULT_CONFIG }, 48).system, 'payg');
});

test('what ran Demarquía is told apart from what only carried its defaults', () => {
  assert.equal(carriesDemarquia(FIFTH), true);
  assert.equal(carriesDemarquia({ ...DEFAULT_CONFIG, automationRegime: 'demarquia-funcionarios-primero' }), true);
  assert.equal(carriesDemarquia({ ...DEFAULT_CONFIG, housingUnitsM: 2.5 }), true, 'a lever that acted in any system');
  assert.equal(carriesDemarquia({ ...DEFAULT_CONFIG, commonFund: 0, housingUnitsM: 0, housingCostPerM2: 900 }), false, 'its defaults alone');
  assert.equal(rawCarriesDemarquia(JSON.stringify({ config: FIFTH }, null, 1)), true);
  assert.equal(rawCarriesDemarquia(JSON.stringify({ config: { ...DEFAULT_CONFIG, commonFund: 0, seedAccountEuros: 0 } })), false);
  assert.equal(rawCarriesDemarquia(JSON.stringify({ config: { ...DEFAULT_CONFIG, seedAccountEuros: 0.5 } })), true);
});

test('a link or a file of Demarquía is not opened as something else: it says to open it in Demarquía Lab', async () => {
  const hash = `#${SHARE_PARAM}=${Buffer.from(JSON.stringify({ commonFund: 1, demarquiaRules: 2, _version: 47, _calibration: CALIBRATION_ID })).toString('base64url')}`;
  const link = decodeScenarioHash(hash, DEFAULT_CONFIG, validateConfig);
  assert.match(link.rejected, /Demarquía Lab/);
  const file = JSON.stringify({ version: 47, calibration: CALIBRATION_ID, config: FIFTH, limits: null, selectedYear: 2050 });
  await assert.rejects(parseImportedModelFile(new TextEncoder().encode(file), 'escenario.json', DEFAULT_CONFIG), /Demarquía Lab/);
  // One that never ran it opens, older or not.
  const plain = JSON.stringify({ version: 47, calibration: CALIBRATION_ID, config: { ...DEFAULT_CONFIG, retirementAge: 67 }, selectedYear: 2050 });
  const opened = await parseImportedModelFile(new TextEncoder().encode(plain), 'escenario.json', DEFAULT_CONFIG);
  assert.equal(opened.config.retirementAge, 67);
});

test('the actuary\'s measures, by hand', () => {
  const row = { year: 2050, gdp: 1000, publicBenefits: 150, publicPensionContributions: 90, meiContributions: 4, pensionGapGDP: 2.5,
    publicPensionSpendingGDP: 15, debtGDP: 110, stateBalanceGDP: -4, replacementRate: 0.55, retirees: 10, workingPersons: 19,
    totalPublicSpending: 500, interest: 40, priceIndex: 1.5 };
  const previous = { ...row, year: 2049, debtGDP: 108, totalPublicSpending: 480, interest: 40, priceIndex: 1.47 };
  const b = actuarialRow(row, previous);
  assert.equal(b.contributionsGDP, 9);
  assert.equal(b.gapBeforeTransfersGDP, 6, 'pensions less contributions, before transfers');
  assert.equal(b.gapAfterTransfersGDP, 2.5, 'the engine\'s pensionGap, after transfers');
  assert.equal(b.meiGDP, 0.4);
  assert.equal(b.deficitGDP, 4);
  assert.equal(b.debtChange, 2);
  assert.equal(b.workersPerRetiree, 1.9, 'the count of the engine: workers per retiree');
  assert.ok(Number.isNaN(b.contributorsPerPensioner), 'without the anchors of 2026, no ratio of all classes');
  assert.ok(Math.abs(b.netPrimaryGrowth - ((460 * 1.5) / (440 * 1.47) - 1) * 100) < 1e-9, 'primary spending without interest, in current euros');
  // Regulation (EU) 2024/1263: above 90 % one point a year on average, between 60 % and 90 % half a point.
  assert.deepEqual([debtSafeguard(50), debtSafeguard(75), debtSafeguard(110)], [0, 0.5, 1]);
  const years = [2046, 2047, 2048, 2049, 2050].map((year, i) => ({ year, debtGDP: 100 - 1.2 * i, stateBalanceGDP: -2.5 }));
  const eu = europeanReading(years, 2050);
  assert.ok(Math.abs(eu.averageDecline - 1.2) < 1e-12);
  assert.deepEqual([eu.required, eu.status, eu.deficitAboveReference, eu.debtAboveReference], [1, 'no evaluable', false, true]);
  assert.equal(eu.reason, EU_NOT_ASSESSABLE);
  assert.ok(!('safeguardOk' in eu) && !('deficitOk' in eu), 'no «cumple» or «no cumple»');
  assert.equal(firstReplacementBelow([{ year: 2026, replacementRate: 0.6 }, { year: 2040, replacementRate: 0.45 }, { year: 2041, replacementRate: 0.39 }]), 2041);
  assert.deepEqual(closingClauseReading({ closingClause: { mode: 'off' } }), { on: false, text: 'apagada' });
  assert.equal(closingClauseReading({ closingClause: { mode: 'airef', evaluations: [{ year: 2031, exceeds: true }], ramps: [{ start: 2032 }] } }).text, 'recargo del MEI desde 2032');
});

// PL-4.0b (GPT's audit of PL-4.0, §2) · the three cases that failed.
test('PL-4.0b · a list of «Mis escenarios» of state 47 does not turn a scenario of Demarquía into Reparto', async () => {
  const { mergeLibraryFile, libraryFile } = await import('../src/shared/scenario-library.js');
  const file = { ...libraryFile([]), stateVersion: 47, scenarios: [
    { id: 'd', name: 'Mi Demarquía', createdAt: 1, config: FIFTH, selectedYear: 2050, stateVersion: 47 },
    { id: 'r', name: 'A los 67', createdAt: 2, config: { ...DEFAULT_CONFIG, retirementAge: 67 }, selectedYear: 2050, stateVersion: 47 }] };
  const merged = mergeLibraryFile([], file);
  assert.deepEqual([merged.added, merged.repeated, merged.skipped, merged.otherLab], [1, 0, 0, 1]);
  assert.deepEqual(merged.list.map(e => e.name), ['A los 67']);
});

test('PL-4.0b · a link of Demarquía keeps its scenario for Demarquía Lab; an unversioned conventional link opens again', async () => {
  const { siblingLabLink } = await import('../src/shared/share-link.js');
  const code = Buffer.from(JSON.stringify({ commonFund: 1, demarquiaRules: 2, _version: 47, _calibration: CALIBRATION_ID })).toString('base64url');
  const link = decodeScenarioHash(`#${SHARE_PARAM}=${code}`, DEFAULT_CONFIG, validateConfig);
  assert.equal(link.otherLab, true);
  assert.equal(siblingLabLink(`#${SHARE_PARAM}=${code}`), `../demarquialab/#${SHARE_PARAM}=${code}`);
  // GPT's link: {"retirementAge":67}, without version, from before the versions.
  const old = decodeScenarioHash('#escenario=eyJyZXRpcmVtZW50QWdlIjo2N30', DEFAULT_CONFIG, validateConfig);
  assert.ok(old && !old.rejected, 'it opens');
  assert.equal(old.config.retirementAge, 67);
  for (const key of DEMARQUIA_CONFIG_KEYS) assert.ok(!Object.hasOwn(old.config, key) && !Object.hasOwn(old.diff, key), key);
});

test('PL-4.0b · contributors per pensioner of every class, by person, anchored to the Ageing Report in 2026', async () => {
  const { AR2024_DEMOGRAPHY } = await import('../data/official-demography.js');
  const { simulate } = await import('../src/simulation.js');
  const ar = AR2024_DEMOGRAPHY.annual.find(r => r.year === 2026);
  const run = simulate(DEFAULT_CONFIG).years, opening = run.find(r => r.year === 2026), anchors = personAnchors(opening);
  const b26 = actuarialRow(opening, null, anchors);
  assert.ok(Math.abs(b26.pensioners - ar.publicPensionersPersons) < 1e-6 * ar.publicPensionersPersons);
  assert.ok(Math.abs(b26.contributors - ar.publicPensionContributorsPersons) < 1e-6 * ar.publicPensionContributorsPersons);
  assert.ok(Math.abs(b26.contributorsPerPensioner - ar.publicPensionContributorsPersons / ar.publicPensionersPersons) < 1e-9);
  assert.ok(b26.workersPerRetiree > b26.contributorsPerPensioner, 'more pensioners when all classes count');
  const b50 = actuarialRow(run.find(r => r.year === 2050), run.find(r => r.year === 2049), anchors);
  assert.ok(b50.contributorsPerPensioner > 1 && b50.contributorsPerPensioner < b26.contributorsPerPensioner);
  // Productivity per employed person and per full-time equivalent differ when the hours move (Laffer).
  const hours = simulate({ ...DEFAULT_CONFIG, lafferFullResponse: 1, contributionRate: 0.4 });
  const w = productivityReading(hours);
  assert.ok(Number.isFinite(w.perPerson) && Number.isFinite(w.growth) && Math.abs(w.perPerson - w.growth) > 0.001);
});
