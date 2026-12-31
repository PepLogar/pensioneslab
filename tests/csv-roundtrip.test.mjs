// A series CSV exported by the console can be imported back: its header carries the scenario's link
// (# Escenario: …#escenario=…), and a header without it is the scenario of today's rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { simulate } from '../src/simulation.js';
import { scenarioFile, seriesFileText } from '../src/shared/export-files.js';
import { CALENDAR } from '../src/domain/consola-measures.js';
import { encodeScenarioHash, linkTooLong } from '../src/shared/share-link.js';
import { exportStamp } from '../src/shared/citation.js';
import { parseImportedModelFile } from '../src/shared/excel-models-io.js';

const origin = 'http://127.0.0.1:5180';
const csvOf = config => seriesFileText([{ key: 'tu_escenario', result: simulate(config) }], config,
  exportStamp(config, { date: new Date('2026-11-22T12:00:00Z'), origin }));
const bytes = text => new TextEncoder().encode(text);

test('the series CSV of a changed scenario imports back with its settings', async () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, retirementAge: 67 });
  const imported = await parseImportedModelFile(bytes(csvOf(config)), 'series.csv', DEFAULT_CONFIG);
  assert.equal(imported.config.retirementAge, 67);
  assert.ok(imported.importedKeysCount >= 1);
});

test('the series CSV of today\'s rules imports back as today\'s rules', async () => {
  const changed = validateConfig({ ...DEFAULT_CONFIG, retirementAge: 70 });
  const imported = await parseImportedModelFile(bytes(csvOf(DEFAULT_CONFIG)), 'series.csv', changed);
  assert.equal(imported.config.retirementAge, DEFAULT_CONFIG.retirementAge);
});

test('a CSV with neither settings nor a scenario link is still refused', async () => {
  await assert.rejects(parseImportedModelFile(bytes('a;b\n1;2\n'), 'otro.csv', DEFAULT_CONFIG), /No se encontraron claves/);
});

test('un calendario largo conserva su código de archivo en CSV sin publicar un enlace inutilizable', async () => {
  const fiscalRescues = Array.from({ length: 44 }, (_, i) => ({ ...CALENDAR.fiscalRescues.blank, year: 2027 + i }));
  const config = validateConfig({ ...DEFAULT_CONFIG, fiscalRescues });
  const hash = encodeScenarioHash(config, DEFAULT_CONFIG);
  assert.ok(linkTooLong(hash));
  const stamp = exportStamp(config, { origin });
  assert.equal(stamp.link, null);
  assert.match(stamp.cite, /JSON/);
  assert.doesNotMatch(JSON.stringify(scenarioFile({ config }, stamp)), /#escenario=|en el enlace/);
  const csv = seriesFileText([], config, stamp);
  assert.ok(csv.includes('# Código de archivo: ' + hash));
  assert.doesNotMatch(csv, /consola\.html#escenario=/);
  assert.equal(csv.match(/#escenario=/g).length, 1);
  const legacy = csv.replace('# Código de archivo: ', '# Escenario: ' + origin + '/consola.html');
  for (const text of [csv, legacy]) {
    const restored = await parseImportedModelFile(bytes(text), 'series.csv', DEFAULT_CONFIG);
    assert.deepEqual(restored.config, config);
  }
});
