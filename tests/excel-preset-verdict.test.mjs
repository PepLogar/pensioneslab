import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE, activeSystemKey } from '../src/shared/scenario-labels.js';
import { buildModelsXlsxBytes, extractZipTextEntries, buildZipArchive, parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { simulate } from '../src/simulation.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { sustainabilityLight } from '../src/domain/sustainability-light.js';
import { promisedPensionAnnual } from '../src/shared/payable-pension.js';

const parameters = 'xl/worksheets/sheet1.xml';
const base = validateConfig({ ...DEFAULT_CONFIG, ...FLAGSHIP_PROGRESSIVE, transitionMode: 'two-stage-relay', retirementAge: 69 });

async function readEdited(changes) {
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({ state: { config: base, selectedYear: 2043 } }));
  let xml = sheets.get(parameters);
  assert.match(xml, /elige reforma_1985 en preset_modelo/);
  assert.doesNotMatch(xml, /41 activa/);
  for (const [ref, value] of Object.entries(changes)) {
    const cell = new RegExp('(<c r="' + ref + '"[^>]*>(?:<v>|<is><t[^>]*>))[^<]*');
    assert.match(xml, cell);
    xml = xml.replace(cell, (_, start) => start + value);
  }
  sheets.set(parameters, xml);
  const bytes = buildZipArchive([...sheets].map(([name, data]) => ({ name, data })));
  return parseImportedModelFile(bytes, 'escenario.xlsx', DEFAULT_CONFIG);
}

test('Excel mantiene la apertura al editar 41/41 y aplica la plantilla de 1985 antes de los ajustes compatibles', async () => {
  const current = await readEdited({ C6: 41, C7: 41 });
  assert.equal(activeSystemKey(current.config), 'progressive');
  const retro = await readEdited({ C3: 'reforma_1985', C6: 44, C7: 38, C8: .33 });
  assert.equal(activeSystemKey(retro.config), 'retro1985');
  assert.equal(retro.edits, 4);
  assert.deepEqual(retro.notes, []);
  assert.equal(retro.config.transitionCutoffAge, 44);
  assert.equal(retro.config.transitionYears, 38);
  assert.equal(retro.config.transitionTargetFunded, .33);
  assert.equal(retro.config.retirementAge, 69);
  assert.equal(retro.selectedYear, 2043);
});

test('Excel avisa de plantilla desconocida y de cambios incompatibles sin descartar los compatibles', async () => {
  const unknown = await readEdited({ C3: 'reforma_1995', C7: 31 });
  assert.match(unknown.notes.join(' '), /desconocida.*reforma_1995/);
  assert.deepEqual(unknown.config, { ...base, transitionYears: 31 });
  const conflicts = await readEdited({ C3: 'reforma_1985', C4: 'payg', C5: 'none', C7: 39 });
  assert.equal(activeSystemKey(conflicts.config), 'retro1985');
  assert.equal(conflicts.config.transitionYears, 39);
  assert.equal(conflicts.notes.filter(n => n.includes('incompatible')).length, 2);
});

test('Excel conserva el régimen de auge del capital con las dos grafías y las copias anteriores', async () => {
  const config = { ...base, automationRegime: 'capital-boom-dividend' };
  const book = buildModelsXlsxBytes({ state: { config, selectedYear: 2043 } });
  const sheets = await extractZipTextEntries(book);
  const xml = sheets.get(parameters);
  const editable = xml.split('>escenario_completo<')[0];
  assert.match(editable, />capital-boom</);
  assert.doesNotMatch(editable, /capital-boom-dividend|paradigmDividendScale|dividendo ciudadano/i);
  const old = xml.replace('>capital-boom<', '>capital-boom-dividend<')
    .replace(/<row r="(\d+)"><c r="A\1"[^>]*><is><t [^>]+>retroOtherSpendingCut<\/t>.*?<\/row>/,
      '<row r="$1"><c r="A$1" t="inlineStr"><is><t>paradigmDividendScale</t></is></c><c r="C$1"><v>1</v></c></row>');
  assert.match(old, />paradigmDividendScale</);
  sheets.set(parameters, old);
  const legacy = buildZipArchive([...sheets].map(([name, data]) => ({ name, data })));
  for (const bytes of [book, legacy]) {
    const read = await parseImportedModelFile(bytes, 'prueba.xlsx', DEFAULT_CONFIG);
    assert.deepEqual(read.config, config);
    assert.equal(read.selectedYear, 2043);
    assert.equal(read.edits, 0);
    assert.deepEqual(read.notes, []);
  }
  for (const code of ['capital-boom', 'capital-boom-dividend']) {
    const csv = new TextEncoder().encode('automationRegime,' + code + '\nretirementAge,69');
    const read = await parseImportedModelFile(csv, 'regimen.csv', DEFAULT_CONFIG);
    assert.equal(read.config.automationRegime, config.automationRegime);
    assert.equal(read.config.retirementAge, 69);
  }
});

// Inspect the actual exported XML independently of the parameter importer.
const cell = (sheet, ref) => {
  const tag = sheet.match(new RegExp('<c r="' + ref + '"[^>]*?(?:/>|>.*?</c>)'))?.[0];
  assert.ok(tag, ref);
  return tag.replace(/<[^>]+>/g, '');
};

test('Excel separa el tipo de transición, los hitos financieros y el veredicto real de cada sistema', async () => {
  const entries = [
    { key: 'mixed', config: { system: 'mixed', transitionMode: 'none', retirementAge: 69,
      paymentAdjustments: [{ year: 2027, publicPensionCut: 0, otherSpendingCut: .10 }] } },
    { key: 'ndc', config: { system: 'ndc', automationRegime: 'capital-boom-dividend', aiAutomationShare: .2,
      lafferFullResponse: 1, lafferSelfFinancing: .6, pensionAdequacyFloor: .55,
      contributionRate: Number((DEFAULT_CONFIG.contributionRate + .05).toFixed(6)) } }
  ].map(item => {
    const config = validateConfig({ ...DEFAULT_CONFIG, ...item.config });
    return { key: item.key, label: item.key, config, result: simulate(config) };
  });
  const [mixed, ndc] = entries;
  const book = buildModelsXlsxBytes({ state: { config: ndc.config, selectedYear: 2070 }, systems: entries });
  const sheets = await extractZipTextEntries(book);
  const sheet = sheets.get('xl/worksheets/sheet3.xml');
  assert.doesNotMatch(sheet, /inviable|se rompen por el cambio/i);
  assert.equal(cell(sheet, 'C7'), 'Solo para comparar');
  assert.equal(cell(sheet, 'O7'), 'De golpe');
  for (const [entry, n] of [[ndc, 6], [mixed, 10]]) {
    const verdict = computeVerdict(entry.result);
    assert.equal(cell(sheet, 'A' + n), entry.key);
    assert.equal(cell(sheet, 'P' + n), sustainabilityLight(verdict, []).headline);
    assert.equal(cell(sheet, 'Q' + n), String(verdict.firstProblemYear ?? ''));
    assert.equal(cell(sheet, 'S' + n), String(verdict.pensionInsufficientYear ?? ''));
  }
  assert.equal(computeVerdict(mixed.result).failure, null);
  assert.equal(computeVerdict(ndc.result).failure, 'pension');
  assert.equal(cell(sheet, 'R6'), 'Pensión insuficiente');
  assert.equal(cell(sheet, 'R10'), '');
  const last = ndc.result.years.at(-1);
  assert.equal(Number(cell(sheet, 'T6')), last.averageEarningsAnnual);
  assert.equal(Number(cell(sheet, 'U6')), promisedPensionAnnual(last) / 12);
  assert.equal(Number(cell(sheet, 'V6')), last.averagePensionAnnual / 12);
  assert.ok(Math.abs(Number(cell(sheet, 'W6')) - last.averagePensionAnnual / last.averageEarningsAnnual * 100) < 1e-10);
  assert.equal(cell(sheet, 'S2'), 'Pension_Insuficiente_Anio');
  const annual = sheets.get('xl/worksheets/sheet4.xml');
  assert.match(annual, /pension_sobre_salario \[pct\]/);
  for (const xml of sheets.values()) {
    assert.doesNotMatch(xml, /dividendo_ciudadano|dividendo ciudadano|ingreso_jubilacion/i);
  }
  const headers = ['desplazados_sin_recolocar [personas]', 'demora_jubilacion_sin_empleo [personas]',
    'ayuda_desplazados_automatizacion [MEUR_2026]', 'ayuda_demora_jubilacion [MEUR_2026]'];
  for (const xml of [annual, sheets.get('xl/worksheets/sheet5.xml')]) {
    assert.match(xml, /Cotizantes por pensionista es una estimación/);
    // The four columns added in 4.2.7 keep their positions as new series follow.
    const refs = ['AV', 'AW', 'AX', 'AY'];
    assert.deepEqual(refs.map(col => cell(xml, col + '2')), headers);
    assert.deepEqual(refs.map(col => Number(cell(xml, col + '47'))), [
      last.displacedWorkers - (last.delayedOutOfWork ?? 0), last.delayedOutOfWork ?? 0,
      (last.displacementSupport - (last.delayedSupport ?? 0)) / 1e6, (last.delayedSupport ?? 0) / 1e6
    ]);
  }
  assert.match(annual, /Pensión insuficiente/);
});
