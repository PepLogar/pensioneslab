import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { EXCEL_PARAMETER_SCHEMA, buildModelsXlsxBytes, extractZipTextEntries,
  buildZipArchive, parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { dictionaryFileText, seriesFileText } from '../src/shared/export-files.js';
import { settingsPatch } from '../src/shared/settings-panel.js';

const current = validateConfig({ ...DEFAULT_CONFIG, retirementAge: 67 });
const read = (file, name = 'ajustes.csv') => parseImportedModelFile(Buffer.from(file), name, current);

test('CSV y TSV leen la columna elegida sin partir decimales, etiquetas ni comillas escapadas', async () => {
  for (const [file, name] of [
    ['\uFEFFclave,valor\r\nretirementAge,69\r\ncontributionRate,"0,25"'],
    ['retirementAge;69\ncontributionRate;0,25'],
    ['clave\tvalor\nretirementAge\t69\ncontributionRate\t0,25', 'datos.tsv'],
    ['# Nota: ; y ,\nClave_Tecnica,Parametro,Valor_Activo\nretirementAge,"Edad, en ""años""",69\ncontributionRate,"Cuota\nanual","0,25"'],
    ['retirementAge;Edad;69\ncontributionRate;Tipo;0,25']
  ]) {
    const outcome = await read(file, name);
    assert.equal(outcome.config.retirementAge, 69);
    assert.equal(outcome.config.contributionRate, .25);
    assert.equal(outcome.importedKeysCount, 2);
    assert.deepEqual(outcome.notes, []);
  }
});

test('columnas ambiguas, comillas incompletas y claves repetidas no producen una importación parcial', async () => {
  await assert.rejects(read('retirementAge,69\ncontributionRate,0,25'), /columnas.*ambiguas/);
  await assert.rejects(read('contributionRate,0,25'), /columnas.*ambiguas/);
  await assert.rejects(read('clave;valor\nretirementAge;69\ncontributionRate,0.25'), /mezcla separadores/);
  await assert.rejects(read('retirementAge,69\ncontributionRate,"0,25'), /Comillas/);
  await assert.rejects(read('retirementAge,69\nretirementAge,70'), /repetida/);
});

test('el CSV de series y el diccionario con sello siguen abriendo el enlace del escenario', async () => {
  const config = validateConfig({ ...DEFAULT_CONFIG, retirementAge: 69 });
  for (const file of [dictionaryFileText(config), seriesFileText([], config)]) {
    assert.deepEqual((await read(file)).config, config);
  }
});

const origin = validateConfig({ ...DEFAULT_CONFIG, retirementAge: 65 });
const workbook = buildModelsXlsxBytes({ state: { config: origin, selectedYear: 2043 } });
const target = 'C' + (EXCEL_PARAMETER_SCHEMA.findIndex(s => s.key === 'retirementAge') + 3);

async function edit(sheet, cell, xml, source = workbook) {
  const files = await extractZipTextEntries(source);
  const tab = 'xl/worksheets/sheet' + sheet + '.xml';
  const re = new RegExp('(<c r="' + cell + '"[^>]*>).*?(</c>)');
  assert.match(files.get(tab), re);
  files.set(tab, files.get(tab).replace(re, '$1' + xml + '$2'));
  return buildZipArchive([...files].map(([name, data]) => ({ name, data })));
}

test('Excel pide pegar valores en parámetros y calendario aunque haya caché o fórmula compartida', async () => {
  for (const [sheet, ref, xml] of [
    [1, target, '<f>65+4</f>'], [1, target, '<f>65+4</f><v>65</v>'],
    [1, target, '<f>65+4</f><v>69</v>'], [2, 'B3', '<f>5*2</f>'],
    [2, 'L3', '<f t="shared" si="0"/><v>0</v>']
  ]) {
    await assert.rejects(read(await edit(sheet, ref, xml), 'editado.xlsx'),
      new RegExp('fórmula en la hoja ' + sheet + ', celda ' + ref + '.*Pegado especial.*Valores'));
  }
  const literal = await read(await edit(1, target, '<v>69</v>'), 'editado.xlsx');
  assert.equal(literal.config.retirementAge, 69);
  assert.equal(literal.edits, 1);
  assert.equal(literal.selectedYear, 2043);
  const comparison = await read(await edit(3, 'A1', '<f>1+1</f>'), 'editado.xlsx');
  assert.deepEqual(comparison.config, origin);
});

async function changeParameters(state, modify) {
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({ state }));
  const key = 'xl/worksheets/sheet1.xml';
  const original = sheets.get(key);
  const changed = modify(original);
  assert.notEqual(changed, original);
  sheets.set(key, changed);
  return buildZipArchive([...sheets].map(([name, data]) => ({ name, data })));
}

test('la hoja 1 rechaza claves repetidas aunque una fila esconda la edición anterior o sea la copia interna', async () => {
  for (const key of ['retirementAge', 'escenario_completo']) {
    const bytes = await changeParameters({ config: origin, selectedYear: 2043 }, xml => {
      const first = xml.replace(new RegExp('(<c r="' + target + '"[^>]*><v>)65<'), (_, start) => start + '69<');
      assert.notEqual(first, xml);
      const duplicate = '<row r="80"><c r="A80" t="inlineStr"><is><t>' + key + '</t></is></c><c r="C80"><v>65</v></c></row>';
      return first.replace('</sheetData>', duplicate + '</sheetData>');
    });
    await assert.rejects(read(bytes, 'doble.xlsx'), new RegExp(key + '.*repetida.*hoja 1'));
  }
});

test('la copia de Excel exige revisión ante límites parciales o ausentes y conserva los valores del lector', async () => {
  const state = { config: origin, selectedYear: 2050,
    limits: { maxDebtGDP: 180, maxPensionGapGDP: 5.5, minReplacementRate: 45 } };
  const local = { maxDebtGDP: 155, maxPensionGapGDP: 4.5, minReplacementRate: 39.97 };
  const parse = file => parseImportedModelFile(file, 'limites.xlsx', current, local);
  const partial = await changeParameters(state, xml => xml.replace(',&quot;minReplacementRate&quot;:45', ''));
  const opened = await parse(partial);
  assert.match(opened.notes.join(' '), /Faltan límites/);
  assert.deepEqual(opened.limits, { ...state.limits, minReplacementRate: 39.97 });
  const old = await parse(workbook);
  assert.equal(old.limits, null);
  assert.match(old.notice, /no incluye límites/);
  const missingYear = await changeParameters(state, xml => xml.replace('&quot;selectedYear&quot;:2050,', ''));
  const clock = await parse(missingYear);
  assert.equal(clock.selectedYear, 2050);
  assert.match(clock.notes.join(' '), /Falta el año/);
  const invalid = await changeParameters(state, xml => xml.replace(/&quot;limits&quot;:\{[^}]+\}/, '&quot;limits&quot;:[]'));
  await assert.rejects(parse(invalid), /copia completa.*dañada/);
});

const precise = validateConfig({ ...origin, vatSurcharge: .07125, irpfSurcharge: .0000004,
  realInterestRate: .01345538, fiscalRescues: [{ year: 2027, vatGeneralRate: .21, vatReducedRate: .1,
    vatSuperReducedRate: .04, irpfExtraPoints: .035525, irpfThreshold: 150000, irpfPensionShare: .4 }] });
const preciseBook = buildModelsXlsxBytes({ state: { config: precise, selectedYear: 2043 } });
const parameterRef = key => 'C' + (EXCEL_PARAMETER_SCHEMA.findIndex(s => s.key === key) + 3);

test('Excel rechaza fórmulas en todas las entradas anuales, incluida M con y sin resultado en caché', async () => {
  for (const column of 'ABCDEFGHIJKLM') {
    const ref = column + '3';
    const file = await edit(2, ref, '<f>20+20</f><v>100</v>', preciseBook);
    await assert.rejects(read(file, 'medidas.xlsx'), new RegExp('fórmula en la hoja 2, celda ' + ref + '\\.'));
  }
  await assert.rejects(read(await edit(2, 'M3', '<f>20+20</f>', preciseBook), 'medidas.xlsx'), /fórmula en la hoja 2, celda M3\./);
});

test('Excel exporta la precisión de las entradas y reconoce una edición explícita a cero', async () => {
  const sheets = await extractZipTextEntries(preciseBook);
  const params = sheets.get('xl/worksheets/sheet1.xml');
  for (const key of ['vatSurcharge', 'irpfSurcharge', 'realInterestRate', 'contributionRate']) {
    assert.ok(params.includes('r="' + parameterRef(key) + '" s="3"><v>' + precise[key] + '</v>'), key);
  }
  assert.ok(sheets.get('xl/worksheets/sheet2.xml').includes('r="E3"><v>3.5525</v>'));
  const intact = await read(preciseBook, 'preciso.xlsx');
  assert.equal(intact.edits, 0);
  assert.deepEqual(intact.config, precise);
  const zero = await read(await edit(1, parameterRef('irpfSurcharge'), '<v>0</v>', preciseBook), 'cero.xlsx');
  assert.equal(zero.edits, 1);
  assert.equal(zero.config.irpfSurcharge, 0);
  assert.deepEqual(zero.config, settingsPatch('irpfSurcharge', 0, precise));
  const calendar = await read(await edit(2, 'E3', '<v>3.55</v>', preciseBook), 'medidas.xlsx');
  assert.equal(calendar.edits, 1);
  assert.equal(calendar.config.fiscalRescues[0].irpfExtraPoints, 3.55 / 100);
});

test('el Excel anterior a 4.2.12 respeta la copia exacta bajo los redondeos y admite cambios', async () => {
  const sheets = await extractZipTextEntries(preciseBook);
  const params = 'xl/worksheets/sheet1.xml', measures = 'xl/worksheets/sheet2.xml';
  let xml = sheets.get(params).replace('&quot;rawInputs&quot;:true,', '');
  for (const [key, digits] of Object.entries({ irpfSurcharge: 4, vatSurcharge: 4, realInterestRate: 6,
    contributionRate: 6, taxRevenueGDP: 6, pensionBudgetShare: 6 })) {
    const prefix = 'r="' + parameterRef(key) + '" s="3"><v>';
    xml = xml.replace(prefix + precise[key] + '<', prefix + Number(precise[key].toFixed(digits)) + '<');
  }
  sheets.set(params, xml);
  sheets.set(measures, sheets.get(measures).replace('r="E3"><v>3.5525<', 'r="E3"><v>3.55<'));
  const old = buildZipArchive([...sheets].map(([name, data]) => ({ name, data })));
  const intact = await read(old, 'anterior.xlsx');
  assert.equal(intact.edits, 0);
  assert.deepEqual(intact.config, precise);
  const changed = await read(await edit(1, parameterRef('vatSurcharge'), '<v>0</v>', old), 'anterior.xlsx');
  assert.equal(changed.edits, 1);
  assert.equal(changed.config.vatSurcharge, 0);
  assert.deepEqual(changed.config, settingsPatch('vatSurcharge', 0, precise));
});
