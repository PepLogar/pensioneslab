// Real XLSX and import review, all in memory. Different writers can use
// different prefixes (or none) on each part of the same workbook.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { DEFAULT_LIMITS } from '../src/sustainability.js';
import { buildModelsXlsxBytes, extractZipTextEntries, buildZipArchive } from '../src/shared/excel-models-io.js';
import { importModel } from '../src/shared/import-review.js';

const opened = { config: validateConfig(DEFAULT_CONFIG), limits: DEFAULT_LIMITS, selectedYear: 2026 };
const saved = { ...opened, config: validateConfig({ ...DEFAULT_CONFIG, retirementAge: 67 }), selectedYear: 2050 };
const files = await extractZipTextEntries(buildModelsXlsxBytes({ state: saved }));
const params = 'xl/worksheets/sheet1.xml', measures = 'xl/worksheets/sheet2.xml';
const index = 'xl/workbook.xml', rels = 'xl/_rels/workbook.xml.rels';
const edited = files.get(measures)
  .replace('<c r="B3"><v>0</v>', '<c r="B3"><v>10</v>')
  .replace('<c r="J3"><v>0</v>', '<c r="J3"><v>1</v>');
function prefix(xml, name) {
  return xml.replace('xmlns="', 'xmlns:' + name + '="').replace(/<(\/?)([a-zA-Z]\w*)\b/g, '<$1' + name + ':$2');
}
function read(parts, changes = [], reviews = []) {
  const book = buildZipArchive([...parts].map(([name, data]) => ({ name, data })));
  return importModel(book, 'prueba.xlsx', {
    readCurrentState: () => opened, sameConfig: isDeepStrictEqual,
    confirmImport: proposal => { reviews.push(proposal); return true; },
    replaceWhole: (config, options) => changes.push({ config, ...options })
  });
}

test('la hoja 2 con prefijo XML conserva la medida en la revisión y al aplicar el Excel', async () => {
  for (const xml of [edited, prefix(edited, 'x')]) {
    const changes = [], reviews = [];
    await read(new Map(files).set(measures, xml), changes, reviews);
    assert.deepEqual(reviews[0].notes, []);
    assert.ok(reviews[0].changes.some(([label, , to]) => label.includes('2027') && to === '10 %'));
    assert.deepEqual(changes, [{ ...saved, config: { ...saved.config,
      paymentAdjustments: [{ year: 2027, publicPensionCut: .1, otherSpendingCut: 0 }] } }]);
  }
});

test('Excel resuelve relaciones, textos compartidos y celdas con prefijos distintos', async () => {
  const parts = new Map(files);
  const target = 'xl/worksheets/anuales.xml';
  parts.delete(measures);
  parts.set(index, prefix(files.get(index).replace('xmlns:r=', 'xmlns:link=').replaceAll('r:id=', 'link:id='), 'book'));
  parts.set(rels, prefix(files.get(rels).replace('worksheets/sheet2.xml', 'worksheets/anuales.xml'), 'pkg'));
  parts.set(params, prefix(files.get(params), 'sheet'));
  parts.set(target, prefix(edited.replace('<c r="B3"><v>10</v>', '<c r="B3" t="s"><v>0</v>'), 'a'));
  parts.set('xl/sharedStrings.xml', '<s:sst xmlns:s="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<s:si><s:r><s:t>1</s:t></s:r><s:r><s:t>0</s:t></s:r></s:si></s:sst>');
  const changes = [];
  await read(parts, changes);
  assert.equal(changes[0].config.paymentAdjustments[0].publicPensionCut, .1);
  assert.equal(changes[0].config.retirementAge, 67);
  assert.equal(changes[0].selectedYear, 2050);
});

test('una fórmula con prefijo en M bloquea el Excel con y sin resultado en caché', async () => {
  for (const value of ['<f>20+20</f>', '<f t="shared" si="0"/><v>100</v>']) {
    const xml = prefix(edited.replace('<c r="M3"/>', '<c r="M3">' + value + '</c>'), 'excel');
    const changes = [];
    await assert.rejects(read(new Map(files).set(measures, xml), changes), /fórmula en la hoja 2, celda M3/);
    assert.deepEqual(changes, []);
  }
});

test('una hoja declarada pero ilegible impide aplicar incluso la edad y el año de la copia interna', async () => {
  for (const xml of [null, '', '<worksheet><sheetData/></worksheet>', edited.replace('</worksheet>', ''),
    edited.replace('</row>', '</c>'), edited.replace('<c r="B3"><v>10</v>', '<c r="B3" t="s"><v>10</v>')]) {
    const parts = new Map(files), changes = [], reviews = [];
    if (xml == null) parts.delete(measures); else parts.set(measures, xml);
    await assert.rejects(read(parts, changes, reviews), /hoja 2 de medidas/);
    assert.deepEqual(reviews, []);
    assert.deepEqual(changes, []);
  }
});

test('un libro antiguo sin hoja anual ni índice sigue importando los parámetros por posición', async () => {
  const changes = [];
  await read(new Map([[params, files.get(params)]]), changes);
  assert.deepEqual(changes, [saved]);
});

test('dos referencias a una celda o una fila incongruente detienen ambas hojas antes de revisar', async () => {
  const first = files.get(params);
  const cases = [
    [params, first.replace('<c r="C3"', '<c r="C3"/><c r="C3"'), /hoja 1.*C3.*repetida/],
    [params, first.replace('<c r="C3"', '<c r="C4"'), /hoja 1.*C4.*fila 3/],
    [measures, edited.replace('<c r="C3"', '<c r="B3"><v>0</v></c><c r="C3"'), /hoja 2.*B3.*repetida/],
    [measures, edited.replace('<c r="C3"', '<c r="b03"/><c r="C3"'), /hoja 2.*b03.*repetida/],
    [measures, edited.replace('<c r="B3"', '<c r="B4"'), /hoja 2.*B4.*fila 3/],
    [measures, edited.replace('</sheetData>', '<row r="3"><c r="B3"><v>0</v></c></row></sheetData>'), /hoja 2.*B3.*repetida/]
  ];
  for (const [sheet, xml, message] of cases) {
    const reviews = [], changes = [];
    await assert.rejects(read(new Map(files).set(sheet, xml), changes, reviews), message);
    assert.deepEqual(changes, []);
    assert.deepEqual(reviews, []);
  }
});

test('las celdas sin referencia siguen su columna y las filas sin número admiten huecos declarados', async () => {
  const implicit = xml => xml.replace(/ r="[A-Z]*\d+"/g, '');
  for (const xml of [implicit(edited), edited.replace('<c r="B3"', '<c')
    .replace('<row r="4">', '<row>').replace('<row r="6">', '<row>').replace(/<row r="5">.*?<\/row>/, '')]) {
    const changes = [], reviews = [];
    const book = new Map(files).set(params, implicit(files.get(params))).set(measures, xml);
    await read(book, changes, reviews);
    assert.deepEqual(changes, [{ ...saved, config: { ...saved.config,
      paymentAdjustments: [{ year: 2027, publicPensionCut: .1, otherSpendingCut: 0 }] } }]);
    assert.deepEqual(reviews[0].notes, []);
  }
});
