// PL-4.2.8 · Reconcile the actual long CSV. Amounts in the fund ledger are
// millions of 2026 euros except the engine's residual, in individual euros.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';
import { simulate } from '../src/simulation.js';
import { longSeriesCSV } from '../src/domain/series-dictionary.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';
import { buildModelsXlsxBytes, extractZipTextEntries } from '../src/shared/excel-models-io.js';
import { ledgerTolerance } from './helpers/ledger.mjs';

function series(result) {
  const csv = longSeriesCSV([{ key: 'escenario', result }]);
  const rows = new Map();
  for (const line of csv.split('\n').slice(1)) {
    const [year, , id, value, unit] = line.split(';');
    if (!rows.has(+year)) rows.set(+year, {});
    if (id === 'residuo_fondos') assert.equal(unit, 'EUR_2026');
    if (id === 'perdida_fondos_reestructuracion') assert.equal(unit, 'MEUR_2026');
    rows.get(+year)[id] = value === '' ? null : Number(value);
  }
  return rows;
}

// Compare the numeric cells written in the workbook with the actual long
// CSV, including a non-zero residual, the two parts of the loss and both nets.
async function checkWorkbook(result, rows, year) {
  const book = buildModelsXlsxBytes({ state: { config: result.config, selectedYear: year }, activeResult: result });
  const sheets = await extractZipTextEntries(book);
  const xml = sheets.get('xl/worksheets/sheet4.xml');
  const cells = n => [...xml.match(new RegExp('<row r="' + n + '"[^>]*>(.*?)</row>'))[1]
    .matchAll(/<c r="([A-Z]+)\d+"[^>]*?(?:\/>|>.*?<\/c>)/g)]
    .map(([tag, col]) => [col, tag.replace(/<[^>]+>/g, '')]);
  const ids = ['fondos_inicio', 'cotizaciones_a_fondos', 'cotizacion_adicional_a_fondos',
    'aportaciones_totales_a_fondos', 'rendimiento_fondos', 'jubilacion_capitalizada', 'herencias_fondos',
    'perdida_fondos_quita', 'perdida_fondos_condiciones', 'perdida_fondos_reestructuracion', 'fondos', 'residuo_fondos',
    'cotizaciones', 'cotizaciones_totales_con_adicional', 'salario_medio', 'salario_neto_medio', 'salario_neto_efectivo_anual',
    'recargo_irpf', 'irpf_marginal_bruto', 'irpf_marginal_neto', 'irpf_disponible', 'irpf_a_pensiones', 'ahorro_a_pensiones', 'asignacion_ordinaria',
    'impuestos_utilizados_pensiones', 'impuestos_sobrantes_pensiones'];
  const all = cells(2);
  const headers = ids.map(id => {
    const matches = all.filter(([, name]) => name.startsWith(id + ' ['));
    assert.equal(matches.length, 1, id);
    return matches[0];
  });
  const data = Object.fromEntries(cells(year - 2026 + 3));
  assert.equal(Number(data.A), year);
  const [allocatedCol] = cells(2).find(([, name]) => name === 'impuestos_a_pensiones [MEUR_2026]');
  assert.equal(Number(data[allocatedCol]), rows.get(year).impuestos_a_pensiones);
  assert.equal(headers.length, ids.length);
  for (const [i, id] of ids.entries()) {
    const [col, heading] = headers[i];
    const unit = id === 'residuo_fondos' || id.startsWith('salario_') ? 'EUR_2026' : 'MEUR_2026';
    assert.equal(heading, id + ' [' + unit + ']');
    assert.notEqual(data[col], '', id);
    assert.equal(Number(data[col]), rows.get(year)[id], id);
  }
}

function close(a, b) {
  assert.ok(Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= ledgerTolerance(a, b), `${a} vs ${b}`);
}

test('el CSV y el XLSX reconcilian el fondo con y sin quita, y descuentan una sola vez la pérdida total', async () => {
  const result = simulate(validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_PROGRESSIVE, debtRestructurings: [
    { year: 2045, haircut: .2, termYears: 20, nominalRate: .03, fundedSovereignShare: .15, creditorDiscountRate: .03 }
  ] }));
  const rows = series(result);
  await checkWorkbook(result, rows, 2045);
  assert.ok(rows.get(2045).perdida_fondos_quita > 0);
  assert.notEqual(rows.get(2045).perdida_fondos_condiciones, 0);
  for (const row of result.years) {
    const r = rows.get(row.year), previous = rows.get(row.year - 1);
    if (previous) close(r.fondos_inicio * 1e6, previous.fondos * 1e6);
    assert.equal(r.residuo_fondos, row.fundedBalanceResidual);
    close(r.perdida_fondos_reestructuracion * 1e6, row.fundedRestructuringLoss);
    close((r.perdida_fondos_quita + r.perdida_fondos_condiciones) * 1e6, row.fundedRestructuringLoss);
    const expected = r.fondos_inicio + r.aportaciones_totales_a_fondos + r.rendimiento_fondos
      - r.jubilacion_capitalizada - r.herencias_fondos - r.perdida_fondos_reestructuracion;
    close(r.fondos * 1e6, expected * 1e6);
  }
});

test('la cotización adicional queda fuera de la transición y el neto por persona refleja la jornada efectiva', async () => {
  const result = simulate(validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_PROGRESSIVE, fundedExtraContribution: .03,
    contributionRate: DEFAULT_CONFIG.contributionRate + .05, lafferFullResponse: 1, lafferSelfFinancing: .6 }));
  const rows = series(result);
  await checkWorkbook(result, rows, 2050);
  const p = result.years.find(r => r.year === 2050), r = rows.get(2050);
  assert.ok(r.cotizaciones_a_fondos > 0 && r.cotizacion_adicional_a_fondos > 0);
  close(r.cotizaciones * 1e6, p.publicContributions + p.fundedContributions);
  close(r.cotizaciones_totales_con_adicional * 1e6, p.totalContributions + p.fundedExtraContributions);
  close(r.aportaciones_totales_a_fondos * 1e6, p.fundedContributions + p.fundedExtraContributions);
  close(r.coste_transicion_pct_pib, r.cotizaciones_a_fondos * 1e6 / p.gdp * 100);
  assert.equal(r.salario_neto_medio, p.netLabourIncome);
  assert.ok(r.salario_neto_efectivo_anual < r.salario_neto_medio);
  close(r.salario_neto_efectivo_anual * p.workingPersons, (p.wage - p.employeeContribution - p.labourIncomeTax) * p.workers);
  close(r.salario_efectivo_anual * p.workingPersons, r.salario_medio * p.workers);
  assert.equal(r.pension_sobre_salario, p.averagePensionAnnual / r.salario_efectivo_anual * 100);
  assert.equal(rows.get(2026).salario_neto_efectivo_anual, rows.get(2026).salario_neto_medio);
});

test('informe, CSV y Excel separan asignación, uso y sobrante de impuestos con exceso y con falta', async () => {
  for (const pensionBudgetShare of [.20, .05]) {
    const config = validateConfig({ ...DEFAULT_CONFIG, pensionBudgetShare });
    const result = simulate(config);
    const rows = series(result), selectedYear = 2027;
    await checkWorkbook(result, rows, selectedYear);
    const point = result.years.find(r => r.year === selectedYear);
    const f = buildScenarioReport({ config, selectedYear }, result).funding.find(r => r.year === selectedYear);
    const r = rows.get(selectedYear);
    const amount = pct => pct / 100 * point.gdp;
    close(amount(f.taxAllocation), point.pensionTaxTransfer);
    close(r.impuestos_a_pensiones * 1e6, point.pensionTaxTransfer);
    close(amount(f.taxes), r.impuestos_utilizados_pensiones * 1e6);
    close(amount(f.taxesExcess), r.impuestos_sobrantes_pensiones * 1e6);
    close(amount(f.taxes + f.taxesExcess), point.pensionTaxTransfer);
    close(amount(f.contributions + f.taxes + f.missing), point.publicBenefits);
    close(r.falta_pensiones * 1e6, point.pensionGap);
    if (pensionBudgetShare === .20) {
      assert.ok(f.taxesExcess > 0 && f.missing === 0 && point.pensionGap < 0);
      close(amount(f.taxesExcess), -point.pensionGap);
    } else {
      assert.ok(f.taxesExcess === 0 && f.missing > 0 && point.pensionGap > 0);
      close(amount(f.missing), point.pensionGap);
    }
  }
});

test('se conservan los ceros medidos, los importes con signo y los huecos sin dato', () => {
  const row = { year: 2030, workers: 0, workingPersons: 0, netLabourIncome: 0,
    fundedAssetsStart: null, fundedAssets: 0, fundedContributions: 0, fundedExtraContributions: null,
    totalContributions: 1e9, fundedTermsLoss: -1e6, fundedHaircutLoss: null, fundedBalanceResidual: -.003 };
  const r = series({ years: [row] }).get(2030);
  assert.equal(r.fondos, 0);
  assert.equal(r.perdida_fondos_condiciones, -1);
  assert.equal(r.residuo_fondos, -.003);
  for (const key of ['fondos_inicio', 'cotizacion_adicional_a_fondos', 'aportaciones_totales_a_fondos',
    'cotizaciones_totales_con_adicional', 'perdida_fondos_quita', 'perdida_fondos_reestructuracion',
    'salario_neto_efectivo_anual', 'impuestos_a_pensiones', 'impuestos_utilizados_pensiones',
    'impuestos_sobrantes_pensiones']) assert.equal(r[key], null, key);
});
