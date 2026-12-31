import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { MARKET_RISK_DEFAULTS, marketRiskChoices, aggregateMarketRuns } from '../src/domain/market-risk.js';
import { marketRiskOutput } from '../src/views/market-risk-output.js';
import { parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { decodeScenarioHash } from '../src/shared/share-link.js';

// Exercise the real aggregations, files and reader, without running a Monte Carlo campaign.
const source = validateConfig({ ...DEFAULT_CONFIG, system: 'payg', retirementAge: 69 });
const choice = marketRiskChoices(source).find(c => c.key === 'progressive');
const params = { ...MARKET_RISK_DEFAULTS, paths: 20, seed: 387 };
const base = { firstProblemYear: null, failure: null, firstYear: 2069,
  fundPath: [11, 12], debtPath: [105, 110], debt2070: 110, fund2070: 12, firstPension2070: 2000, firstPensionPaid2070: 1886.52 };
const aggregate = (pension, debt) => aggregateMarketRuns(Array.from({ length: params.paths }, (_, i) =>
  i < pension + debt ? { ...base, firstProblemYear: 2070, failure: i < pension ? 'pension' : 'debt' } : base), base);

test('Riesgo cita el Progresivo calculado desde Reparto en los CSV y los tres sellos SVG, también al recuperar el resumen', async () => {
  const agg = aggregate(5, 5);
  const kept = structuredClone({ agg, base });
  for (const summary of [agg, kept.agg]) {
    const { csv, svg } = marketRiskOutput(choice, params, summary);
    const parsed = await parseImportedModelFile(new TextEncoder().encode(csv), 'riesgo.csv', source);
    assert.deepEqual(parsed.config, validateConfig(choice.config));
    assert.equal(parsed.config.retirementAge, 69);
    assert.equal(parsed.config.system, 'mixed');
    assert.match(csv, /^progressive;fondo_pct_pib;/m);
    assert.match(csv, /semilla 387/);
    assert.match(csv, /^progressive;primera_pension_2070;2070(;2000){5}$/m);
    assert.match(csv, /^progressive;primera_pension_cobrada_2070;2070(;1886\.52){5}$/m);
    const codes = svg.match(/#escenario=[\w-]+/g);
    assert.equal(codes.length, 3);
    for (const code of codes) assert.deepEqual(decodeScenarioHash(code, DEFAULT_CONFIG, validateConfig).config, parsed.config);
  }
  assert.equal(source.system, 'payg');
});

test('la referencia de Riesgo excluye solo desviaciones aleatorias y conserva la caída configurada', () => {
  for (const shock of [0, -.4]) {
    const current = { ...choice, config: { ...choice.config, marketShock: shock } };
    const { csv, breakdown, fund, debt, svg } = marketRiskOutput(current, params, aggregate(0, 0));
    for (const text of [breakdown.join(' '), csv, fund, debt, svg]) {
      assert.match(text, /excluye las desviaciones aleatorias/);
      assert.match(text, shock ? /caída fija de 40 puntos en 2035 según la exposición/ : /sin caída fija en 2035/);
      assert.doesNotMatch(text, /sin choques de mercado/);
    }
    assert.equal((svg.match(/>sin desviaciones aleatorias</g) ?? []).length, 2);
  }
});

test('Riesgo distingue los porcentajes de todas las trayectorias y los de las rupturas', () => {
  const agg = aggregate(5, 5);
  assert.deepEqual([agg.paths, agg.crisisCount, agg.pensionFailures, agg.debtFailures], [20, 10, 5, 5]);
  assert.equal(agg.pensionFailureShare, .25);
  assert.equal(agg.pensionShareOfCrises, .5);
  const { breakdown, csv, svg } = marketRiskOutput(choice, params, agg);
  for (const text of [breakdown.join('\n'), csv, svg]) {
    assert.match(text, /10 de 20 trayectorias \(50\s%\)/);
    assert.match(text, /Por pensión · 5 de 20 trayectorias \(25\s%\) · 5 de 10 rupturas \(50\s%\)/);
    assert.match(text, /Por deuda · 5 de 20 trayectorias \(25\s%\) · 5 de 10 rupturas \(50\s%\)/);
  }
});

test('Riesgo separa sorteos al límite de las pérdidas combinadas en pantalla, CSV y SVG', () => {
  const paths = Array.from({ length: 20 }, () => ({ 2069: -.5, 2070: -.25 }));
  const runs = Array(20).fill(base);
  for (const hits of [0, 1]) {
    runs[0] = { ...base, limitedYears: hits };
    const agg = aggregateMarketRuns(runs, base, { paths, sigma: .1 });
    assert.equal(agg.sample.atLimit, 20);
    assert.equal(agg.limitedPaths, hits);
    assert.equal(agg.limitedYears, hits);
    const { csv, breakdown, svg } = marketRiskOutput(choice, params, agg);
    for (const text of [breakdown.join(' '), csv, svg]) {
      assert.match(text, /20 de 40 desviaciones/);
      assert.match(text, hits ? /Aviso · Pérdida combinada limitada al 95 % en 1 de 20 trayectorias \(1 año afectado/ :
        /Ninguna trayectoria necesitó el límite de pérdida combinada del 95 %/);
    }
  }
});

test('Riesgo muestra cero rupturas y deja sin definir las proporciones condicionadas', () => {
  const agg = aggregate(0, 0);
  assert.equal(agg.crisisProbability, 0);
  assert.equal(agg.pensionShareOfCrises, null);
  assert.equal(agg.debtShareOfCrises, null);
  const { breakdown, csv, svg } = marketRiskOutput(choice, params, agg);
  for (const text of [breakdown.join('\n'), csv, svg]) {
    assert.match(text, /0 de 20 trayectorias \(0\s%\)/);
    assert.match(text, /Sin rupturas, .*no se puede calcular/);
    assert.doesNotMatch(text, /0 de 0|NaN|Infinity|undefined/);
  }
  const onlyDebt = aggregate(0, 20);
  assert.equal(onlyDebt.pensionShareOfCrises, 0);
  assert.equal(onlyDebt.debtShareOfCrises, 1);
});
