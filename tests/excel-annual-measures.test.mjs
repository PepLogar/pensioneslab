import test from 'node:test';
import assert from 'node:assert/strict';
import { CALENDAR } from '../src/domain/consola-measures.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { buildModelsXlsxBytes, parseImportedModelFile, extractZipTextEntries, buildZipArchive } from '../src/shared/excel-models-io.js';

// Exercise the real workbook, including the exact copy, with an independent
// edit to the annual sheet. No scenario or spreadsheet is written to disk.
const config = validateConfig({ ...DEFAULT_CONFIG,
  paymentAdjustments: [
    { year: 2030, publicPensionCut: .1, otherSpendingCut: .034567891 },
    { year: 2032, publicPensionCut: 0, otherSpendingCut: 0 }
  ],
  fiscalRescues: [{ year: 2030, vatGeneralRate: 0, vatReducedRate: .087, vatSuperReducedRate: .034,
    irpfExtraPoints: .02, irpfThreshold: 0 }],
  debtRestructurings: [{ year: 2030, haircut: .12345678, termYears: 20, nominalRate: .014567891,
    fundedSovereignShare: .35, creditorDiscountRate: .09 }]
});
const annual = 'xl/worksheets/sheet2.xml';
async function read(edit, base = config) {
  const sheets = await extractZipTextEntries(buildModelsXlsxBytes({ state: { config: base, selectedYear: 2043 } }));
  if (edit) {
    const xml = sheets.get(annual);
    const changed = edit(xml);
    assert.notEqual(changed, xml);
    sheets.set(annual, changed);
  }
  const bytes = buildZipArchive([...sheets].map(([name, data]) => ({ name, data })));
  return parseImportedModelFile(bytes, 'prueba.xlsx', DEFAULT_CONFIG);
}

// Rows 6 and 8 correspond to 2030 and 2032.
const cell = (ref, value) => xml => xml.replace(
  new RegExp('(<c r="' + ref + '"><v>)[^<]*(</v></c>)'), (_, start, end) => start + value + end);
const remove2032 = xml => xml.replace(/<row r="8">.*?<\/row>/, '');
// Empty header cells close with />. Removing K1 must leave row 2 intact.
const pre423 = xml => xml.replace(/<c r="[KL]\d+"[^>]*?(?:\/>|>.*?<\/c>)/g, '');

test('a missing, invalid or repeated year keeps the end of a cut and requires review', async () => {
  for (const edit of [remove2032, cell('A8', 2071), cell('A8', 2033), cell('A8', 2032.2), cell('A8', '')]) {
    const result = await read(edit);
    assert.deepEqual(result.config, config);
    assert.match(result.notes.join(' '), /2032.*conserva/);
  }
});

test('one edited cell never rounds a neighbouring cut, bond or tax, including zeros and older workbooks', async () => {
  for (const version of [xml => xml, pre423]) {
    const result = await read(xml => cell('H6', 30)(cell('E6', 3)(cell('B6', 9)(version(xml)))));
    assert.equal(result.edits, 3);
    assert.deepEqual(result.notes, []);
    assert.deepEqual(result.config, { ...config,
      paymentAdjustments: [{ ...config.paymentAdjustments[0], publicPensionCut: .09 }, config.paymentAdjustments[1]],
      fiscalRescues: [{ ...config.fiscalRescues[0], irpfExtraPoints: .03 }],
      debtRestructurings: [{ ...config.debtRestructurings[0], termYears: 30 }]
    });
  }
});

test('blank or malformed cells keep their exact values, while zero is a value on an active tax', async () => {
  for (const value of ['', 'error', -1]) {
    const result = await read(cell('E6', value));
    assert.deepEqual(result.config, config);
    assert.match(result.notes.join(' '), /2030.*IRPF/);
  }
  const zero = await read(cell('E6', 0));
  assert.deepEqual(zero.config.fiscalRescues, [{ ...config.fiscalRescues[0], irpfExtraPoints: 0 }]);
  const enabled = await read(xml => cell('K8', 1)(cell('E8', 3)(xml)));
  assert.equal(enabled.config.fiscalRescues[1].vatGeneralRate, 0);
  assert.equal(enabled.config.fiscalRescues[1].irpfThreshold, 0);
});

test('explicit flags can remove a dated measure without touching the other calendars', async () => {
  for (const [ref, key] of [['J8','paymentAdjustments'], ['K6','fiscalRescues'], ['L6','debtRestructurings']]) {
    const result = await read(cell(ref, 0));
    assert.deepEqual(result.config, { ...config, [key]: config[key].slice(0, -1) });
    assert.match(result.notes.join(' '), /elimina/);
    assert.equal(result.edits, 1);
  }
});

test('an unchanged high value in the full copy never triggers a spurious clamp, even beside an edit', async () => {
  const high = validateConfig({ ...config,
    paymentAdjustments: [{ ...config.paymentAdjustments[0], publicPensionCut: .75 }],
    fiscalRescues: [{ ...config.fiscalRescues[0], vatGeneralRate: .65 }]
  });
  const result = await read(null, high);
  assert.deepEqual(result.config, high);
  assert.deepEqual(result.notes, []);
  assert.equal(result.edits, 0);
  const edited = await read(cell('E6', 3), high);
  assert.deepEqual(edited.notes, []);
  assert.equal(edited.config.fiscalRescues[0].vatGeneralRate, .65);
});

test('una quita nueva en Excel usa el plazo y cupón de Calendario y admite un cero explícito', async () => {
  const debt = CALENDAR.debtRestructurings.blank;
  const control = { year: 2030, ...debt, haircut: .2 };
  for (const edit of [cell('G6', 20), xml => cell('G6', 20)(pre423(xml))]) {
    const imported = await read(edit, DEFAULT_CONFIG);
    assert.deepEqual(imported.config.debtRestructurings, [control]);
    assert.match(imported.notes.join(' '), /2030.*Calendario.*10 años.*2 %.*Medida_Deuda/);
  }
  const coupon = await read(xml => cell('G6', 20)(cell('H6', 15)(xml)), DEFAULT_CONFIG);
  assert.deepEqual(coupon.config.debtRestructurings, [{ ...control, termYears: 15 }]);
  assert.match(coupon.notes.join(' '), /cupón.*2 %/);
  const zero = await read(xml => cell('G6', 20)(cell('H6', 15)(cell('L6', 1)(xml))), DEFAULT_CONFIG);
  assert.deepEqual(zero.config.debtRestructurings, [{ ...control, termYears: 15, nominalRate: 0 }]);
  assert.deepEqual(zero.notes, []);
  const again = await read(cell('G6', 25), zero.config);
  assert.deepEqual(again.config.debtRestructurings, [{ ...control, termYears: 15, nominalRate: 0, haircut: .25 }]);
  assert.deepEqual(again.notes, []);
});

test('la hoja anual permite las mismas quitas, recortes e IVA que Calendario', async () => {
  const x = await read(xml => cell('B6', 89)(cell('C6', 100)(cell('D6', 75)(cell('G6', 90)(xml)))));
  assert.deepEqual(x.config.paymentAdjustments[0], { year: 2030, publicPensionCut: .89, otherSpendingCut: 1 });
  assert.equal(x.config.fiscalRescues[0].vatGeneralRate, .75);
  assert.deepEqual(x.config.debtRestructurings[0], { ...config.debtRestructurings[0], haircut: .9 });
  assert.deepEqual(x.notes, []);
  const capped = await read(xml => cell('G6', 101)(cell('H6', 51)(cell('I6', 31)(xml))));
  assert.deepEqual(capped.config.debtRestructurings[0], {
    ...config.debtRestructurings[0], haircut: 1, termYears: 50, nominalRate: .3
  });
  assert.equal(capped.notes.length, 3);
});
