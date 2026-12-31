import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { activeSystemKey, comparisonConfigs, FLAGSHIP_PROGRESSIVE, FLAGSHIP_RETRO_1985, MIXED_GRADUAL } from '../src/shared/scenario-labels.js';
import { loadComparison } from '../src/shared/comparison-systems.js';
import { simulateAsync } from '../src/shared/sim-client.js';
import { longSeriesCSV } from '../src/domain/series-dictionary.js';
import { buildModelsXlsxBytes, extractZipTextEntries } from '../src/shared/excel-models-io.js';

const all = { includeRetro1985: true, includeMixedGradual: true };
const extra = { fundedExtraContribution: .03, capitalizationStyle: 'lifecycle-ap7' };

test('la fila activa conserva la cartera, el sistema y la transición sin sustituir las alternativas', () => {
  for (const patch of [
    {}, { system: 'ndc', transitionMode: 'cohort-ramp' }, { system: 'funded' }, { system: 'mixed' },
    FLAGSHIP_PROGRESSIVE, MIXED_GRADUAL, FLAGSHIP_RETRO_1985,
    { ...MIXED_GRADUAL, system: 'funded' }
  ]) {
    const config = validateConfig({ ...DEFAULT_CONFIG, ...patch, ...extra });
    const before = structuredClone(config);
    const entries = comparisonConfigs(config, all);
    assert.deepEqual(entries.map(e => e.key), ['payg', 'ndc', 'funded', 'mixed', 'progressive', 'mixedGradual', 'retro1985']);
    for (const entry of entries) {
      assert.equal(activeSystemKey(entry.config), entry.key);
      assert.equal(entry.system, entry.config.system);
      if (entry.key === activeSystemKey(config)) assert.deepEqual(entry.config, before);
      else if (!entry.progressive) {
        assert.equal(entry.config.transitionMode, 'none');
        assert.equal(entry.config.capitalizationStyle, 'balanced-standard');
      }
    }
    assert.deepEqual(config, before);
  }
});

test('Reparto con 3 puntos extra y AP7 coincide en la comparación, la gráfica y los datos exportados', async () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, ...extra });
  const own = await simulateAsync(config);
  const [entry] = await loadComparison(config, undefined, { ...all, keys: ['payg'] });
  const chart = comparisonConfigs(config, all).find(e => e.key === 'payg');
  const end = own.years.at(-1);
  assert.ok(end.fundedAssets > 0);
  assert.equal(own.config.capitalizationStyle, 'lifecycle-ap7');
  assert.equal(chart.config.capitalizationStyle, own.config.capitalizationStyle);
  assert.deepEqual(entry.result.years, own.years);
  const series = longSeriesCSV([entry]);
  assert.equal(series, longSeriesCSV([{ key: 'payg', result: own }]));
  const book = buildModelsXlsxBytes({ state: { config, selectedYear: end.year }, systems: [entry], activeResult: own });
  const xml = (await extractZipTextEntries(book)).get('xl/worksheets/sheet3.xml');
  const row = xml.match(/<row [^>]+>.*?<\/row>/gs).find(line => line.includes(`>${end.year}</v>`));
  assert.ok(row.includes('>payg<'));
  const cell = column => Number(row.match(new RegExp(`<c r="${column}\\d+"[^>]*><v>([^<]+)</v>`))[1]);
  assert.equal(cell('E'), Math.round(end.averagePensionAnnual / 12));
  assert.equal(cell('H'), Number(end.fundedAssetsGDP.toFixed(1)));
  assert.equal(cell('J'), Number(end.debtGDP.toFixed(1)));
});
