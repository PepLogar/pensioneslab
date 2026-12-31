import { newDefaults, fundRanges } from './fund-rules.js';
import { automationAssumptions } from '../domain/automation-description.js';
// Native Excel (.xlsx) and CSV/JSON Export & Import for Pensiones Lab models.
// Zero external dependencies: builds OpenXML .xlsx workbooks (ZIP + XML with styles)
// and reads back edited .xlsx files saved by Microsoft Excel / LibreOffice / Google Sheets
// (supporting both STORED method 0 and DEFLATE method 8 via DecompressionStream).

import { settingName } from './settings-catalog.js';
import { DEFAULT_CONFIG, BASE_YEAR, END_YEAR, CALIBRATION_ID, STATE_VERSION, validateConfig, READABLE_CALIBRATIONS } from './default-config.js';
import {
  FLAGSHIP_PROGRESSIVE,
  FLAGSHIP_RETRO_1985,
  MIXED_GRADUAL,
  SYSTEM_INFO,
  activeSystemKey,
  isFundedTransition, rememberSystem, systemChoice,
  scenarioSystemName, alternativeLabel
} from './scenario-labels.js';
import { computeVerdict } from '../domain/verdict.js';
import { sustainabilityLight } from '../domain/sustainability-light.js';
import { CAPITALIZATION_STYLES } from '../progressive-transition.js';
import { hasFullConfig, readableStateVersion } from './scenario-file-schema.js';
import { configForStateVersion, linkSettingsForStateVersion, carriesDemarquia } from '../risk-state-migration.js';
import { workingPersonsOf } from './working-persons.js';
import { checkedSqueezePlan, squeezeAfterEdit, pendingIrpfThreshold } from './squeeze-plan.js';
import { budgetAfterEdit, checkedBudgetPlan, routeCalendar, routesByYear } from './budget-plan.js';
import { exportStamp } from './citation.js';
import { checkedAlternatives, decodeScenarioHash } from './share-link.js';
import { DEFAULT_LIMITS, validateLimits } from '../sustainability.js';
import { SERIES_VARIABLES, SERIES_UNITS, seriesContext } from '../domain/series-dictionary.js';
import { CALENDAR, departmentsPatch } from '../domain/consola-measures.js';
import { checkScenarioStamp } from './scenario-library.js';

// Keep the public shape of the older sheet helper. The source of all these
// defaults is the same Calendario that creates the corresponding console row.
const taxRow = CALENDAR.fiscalRescues.blank;
const debtRow = CALENDAR.debtRestructurings.blank;
export const RESCUE_ROW_DEFAULTS = Object.freeze({
  vatGeneralRate: taxRow.vatGeneralRate, vatReducedRate: taxRow.vatReducedRate,
  vatSuperReducedRate: taxRow.vatSuperReducedRate, irpfThreshold: taxRow.irpfThreshold
});

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8');

const xmlEscape = val => String(val ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

// --- CRC-32 for ZIP archive ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Packs an array of `{ name, data: Uint8Array | string }` into a valid ZIP archive (Uint8Array).
 */
export function buildZipArchive(files) {
  const entries = files.map(f => {
    const nameBytes = utf8Encoder.encode(f.name);
    const dataBytes = typeof f.data === 'string' ? utf8Encoder.encode(f.data) : f.data;
    const crc = crc32(dataBytes);
    return { nameBytes, dataBytes, crc, offset: 0 };
  });

  let offset = 0;
  for (const e of entries) {
    e.offset = offset;
    offset += 30 + e.nameBytes.length + e.dataBytes.length;
  }
  const cdStart = offset;
  let cdSize = 0;
  for (const e of entries) {
    cdSize += 46 + e.nameBytes.length;
  }
  const totalSize = cdStart + cdSize + 22;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  let pos = 0;
  for (const e of entries) {
    view.setUint32(pos, 0x04034b50, true); // Local file header signature
    view.setUint16(pos + 4, 20, true);     // Version needed to extract (2.0)
    view.setUint16(pos + 6, 0x0800, true); // UTF-8 flag
    view.setUint16(pos + 8, 0, true);      // Compression method: 0 (STORED)
    view.setUint16(pos + 10, 0, true);     // Mod time
    view.setUint16(pos + 12, 0x5421, true);// Mod date
    view.setUint32(pos + 14, e.crc, true);
    view.setUint32(pos + 18, e.dataBytes.length, true);
    view.setUint32(pos + 22, e.dataBytes.length, true);
    view.setUint16(pos + 26, e.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true);
    pos += 30;
    out.set(e.nameBytes, pos);
    pos += e.nameBytes.length;
    out.set(e.dataBytes, pos);
    pos += e.dataBytes.length;
  }

  for (const e of entries) {
    view.setUint32(pos, 0x02014b50, true); // Central directory signature
    view.setUint16(pos + 4, 20, true);     // Version made by
    view.setUint16(pos + 6, 20, true);     // Version needed
    view.setUint16(pos + 8, 0x0800, true); // UTF-8 flag
    view.setUint16(pos + 10, 0, true);     // Compression method: 0 (STORED)
    view.setUint16(pos + 12, 0, true);
    view.setUint16(pos + 14, 0x5421, true);
    view.setUint32(pos + 16, e.crc, true);
    view.setUint32(pos + 20, e.dataBytes.length, true);
    view.setUint32(pos + 24, e.dataBytes.length, true);
    view.setUint16(pos + 28, e.nameBytes.length, true);
    view.setUint16(pos + 30, 0, true);
    view.setUint16(pos + 32, 0, true);
    view.setUint16(pos + 34, 0, true);
    view.setUint16(pos + 36, 0, true);
    view.setUint32(pos + 38, 0, true);
    view.setUint32(pos + 42, e.offset, true);
    pos += 46;
    out.set(e.nameBytes, pos);
    pos += e.nameBytes.length;
  }

  // End of central directory record (EOCD)
  view.setUint32(pos, 0x06054b50, true);
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, entries.length, true);
  view.setUint16(pos + 10, entries.length, true);
  view.setUint32(pos + 12, cdSize, true);
  view.setUint32(pos + 16, cdStart, true);
  view.setUint16(pos + 20, 0, true);

  return out;
}

async function inflateRawBytes(compressedBytes) {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(compressedBytes);
  writer.close();
  const res = new Response(ds.readable);
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Extracts text files from a `.xlsx` ZIP Uint8Array (supports STORED=0 and DEFLATE=8).
 */
// An import is a small book: a larger file, or one that unzips to much more, is refused
// (AUDITORIA-2026-10-31-TECNICA.md, point 93).
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
export const MAX_UNZIPPED_BYTES = 64 * 1024 * 1024;

export async function extractZipTextEntries(zipBytes) {
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  let eocdPos = -1;
  for (let i = zipBytes.length - 22; i >= Math.max(0, zipBytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos < 0) throw new Error('Archivo ZIP/.xlsx no válido (no se encontró directorio central).');

  const totalEntries = view.getUint16(eocdPos + 8, true);
  let cdPos = view.getUint32(eocdPos + 16, true);
  const files = new Map();
  let unzipped = 0;

  for (let i = 0; i < totalEntries; i++) {
    if (view.getUint32(cdPos, true) !== 0x02014b50) break;
    const method = view.getUint16(cdPos + 10, true);
    const compSize = view.getUint32(cdPos + 20, true);
    const rawSize = view.getUint32(cdPos + 24, true);
    const nameLen = view.getUint16(cdPos + 28, true);
    const extraLen = view.getUint16(cdPos + 30, true);
    const commentLen = view.getUint16(cdPos + 32, true);
    const localOffset = view.getUint32(cdPos + 42, true);
    const name = utf8Decoder.decode(zipBytes.subarray(cdPos + 46, cdPos + 46 + nameLen));
    cdPos += 46 + nameLen + extraLen + commentLen;

    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = zipBytes.subarray(dataStart, dataStart + compSize);

    if (name.endsWith('.xml') || name.endsWith('.rels')) {
      unzipped += rawSize;
      if (unzipped > MAX_UNZIPPED_BYTES) throw new Error('El .xlsx descomprimido pasa de 64 MB: no se abre.');
      const uncompressed = method === 0
        ? rawSlice
        : method === 8
          ? await inflateRawBytes(rawSlice)
          : null;
      if (uncompressed) {
        files.set(name, utf8Decoder.decode(uncompressed));
      }
    }
  }
  return files;
}

/**
 * The files of the parameter and measure sheets, found by their names (a reader may reorder the
 * sheets in Excel); a book that does not name them is read by position (8/11/2026).
 */
export function sheetFilesByName(entries) {
  const out = {};
  const workbook = entries.get('xl/workbook.xml');
  const rels = entries.get('xl/_rels/workbook.xml.rels');
  if (!workbook) return out;
  const targets = new Map();
  if (rels) for (const { node } of xlsxElements(rels, 'Relationships', 'las relaciones entre hojas')) {
    if (node.name !== 'Relationship') continue;
    const { Id: id, Target: target } = node.attrs;
    if (id && target) targets.set(id, target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, ''));
  }
  for (const { node, parent } of xlsxElements(workbook, 'workbook', 'el índice de hojas')) {
    if (node.name !== 'sheet' || parent?.name !== 'sheets') continue;
    const { name } = node.attrs;
    const rid = Object.keys(node.attrs).find(key => key.endsWith(':id'));
    const file = targets.get(node.attrs[rid]);
    if (/^1_Parametros/.test(name)) out.params = file ?? 'xl/worksheets/sheet1.xml';
    if (/^2_Medidas/.test(name)) out.measures = file ?? 'xl/worksheets/sheet2.xml';
  }
  return out;
}

function colIndexToLetter(colIdx) {
  let n = colIdx + 1;
  let str = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    str = String.fromCharCode(65 + rem) + str;
    n = Math.floor((n - 1) / 26);
  }
  return str;
}

function colLettersToIndex(letters) {
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function buildWorksheetXml(rows, { colWidths = [], freezeTopRows = 1 } = {}) {
  const colsXml = colWidths.length
    ? `<cols>${colWidths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
    : '';
  const sheetViewsXml = freezeTopRows > 0
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeTopRows}" topLeftCell="A${freezeTopRows + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';

  const rowsXml = rows.map((row, rIdx) => {
    const rowNum = rIdx + 1;
    const cells = Array.isArray(row) ? row : (row.cells ?? []);
    const rowStyle = row?.style ?? null;
    const heightAttr = row?.height ? ` ht="${row.height}" customHeight="1"` : '';
    const cellsXml = cells.map((cell, cIdx) => {
      const ref = `${colIndexToLetter(cIdx)}${rowNum}`;
      const isObj = cell !== null && typeof cell === 'object';
      const val = isObj ? cell.v : cell;
      const styleIdx = isObj && Number.isInteger(cell.s) ? cell.s : (rowStyle ?? 0);
      const sAttr = styleIdx > 0 ? ` s="${styleIdx}"` : '';
      if (val === null || val === undefined || val === '') {
        return `<c r="${ref}"${sAttr}/>`;
      }
      // I12 (GPT's final audit of 3.0-e): the number as it is, the shortest text that reads back the same; the
      // rounding of a cell is its format's, on screen.
      if (typeof val === 'number' && Number.isFinite(val)) {
        return `<c r="${ref}"${sAttr}><v>${String(val)}</v></c>`;
      }
      return `<c r="${ref}" t="inlineStr"${sAttr}><is><t xml:space="preserve">${xmlEscape(val)}</t></is></c>`;
    }).join('');
    return `<row r="${rowNum}"${heightAttr}>${cellsXml}</row>`;
  }).join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${sheetViewsXml}
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="#,##0"/>
    <numFmt numFmtId="165" formatCode="0.00"/>
  </numFmts>
  <fonts count="4">
    <font><sz val="10.5"/><color rgb="FF102820"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="12"/><color rgb="FF0E5A46"/><name val="Calibri"/></font>
    <font><b/><sz val="10.5"/><color rgb="FF102820"/><name val="Calibri"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF137866"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE8F6F1"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF8E6"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD0E0D7"/></left>
      <right style="thin"><color rgb="FFD0E0D7"/></right>
      <top style="thin"><color rgb="FFD0E0D7"/></top>
      <bottom style="thin"><color rgb="FFD0E0D7"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="6">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1"/>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1"/>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

// --- Parameter Schema for Round-Trip Excel Export & Import ---
// The editable sheet uses a shorter name. The complete JSON copy keeps the
// historical identifier so older versions can still read the scenario.
const sheetRegime = value => value === 'capital-boom-dividend' ? 'capital-boom' : value;
const configRegime = value => value === 'capital-boom' ? 'capital-boom-dividend' : value;

export const EXCEL_PARAMETER_SCHEMA = Object.freeze([
  {
    key: 'preset_modelo',
    label: 'Modelo base (plantilla rápida)',
    unit: 'texto',
    range: 'reparto_actual | cuentas_nocionales | mixto_progresivo_2027 | mixto_gradual | reforma_1985 | capitalizacion_de_golpe | mixto_de_golpe | personalizado',
    desc: 'Se carga primero la plantilla elegida y después los cambios compatibles de la columna C. Para abrir el contrafactual elige reforma_1985.',
    // A funded transition shares a chart slot with the progressive mix,
    // but applying that preset would replace the reader's pension system.
    get: cfg => isFundedTransition(cfg) ? 'personalizado' : ({
      payg: 'reparto_actual',
      ndc: 'cuentas_nocionales',
      progressive: 'mixto_progresivo_2027',
      mixedGradual: 'mixto_gradual',
      retro1985: 'reforma_1985',
      funded: 'capitalizacion_de_golpe',
      mixed: 'mixto_de_golpe'
    })[activeSystemKey(cfg)] ?? 'reparto_actual',
    base: 'reparto_actual'
  },
  {
    key: 'system',
    label: 'Sistema base de pensiones',
    unit: 'código',
    range: 'payg | ndc | funded | mixed',
    desc: 'payg = Reparto; ndc = Cuentas nocionales; funded = Capitalización; mixed = Mixto',
    get: cfg => cfg.system,
    base: DEFAULT_CONFIG.system,
    type: 'enum',
    allowed: ['payg', 'ndc', 'funded', 'mixed']
  },
  {
    key: 'transitionMode',
    label: 'Modo de transición al ahorro propio',
    unit: 'código',
    range: 'none | pension-runoff | two-stage-relay | cohort-ramp | salary-cap-shield | baby-boom-shield | entrants-only | new-entrants | salary-bands | linear-ramp',
    desc: 'salary-bands aplica el objetivo al exceso sobre el salario protegido. none = de golpe. pension-runoff sigue las bajas de pensionistas iniciales. two-stage-relay combina dos etapas. cohort-ramp y baby-boom-shield combinan edad y tiempo. new-entrants solo incluye altas posteriores a la reforma. entrants-only usa la edad, incluidos trabajadores actuales. salary-cap-shield acelera la rampa sin umbral salarial. linear-ramp solo usa el tiempo.',
    get: cfg => cfg.transitionMode,
    base: DEFAULT_CONFIG.transitionMode,
    type: 'enum',
    allowed: ['none', 'pension-runoff', 'two-stage-relay', 'cohort-ramp', 'salary-cap-shield', 'baby-boom-shield', 'entrants-only', 'new-entrants', 'salary-bands', 'linear-ramp']
  },
  {
    key: 'transitionCutoffAge',
    label: 'Edad de corte de la transición',
    unit: 'años',
    range: '25 a 65 (entero)',
    desc: 'Edad al cierre de 2026 o de 1984 en la retrospectiva. Desde el corte la participación es reducida o nula. La rampa lineal y new-entrants ignoran la edad.',
    get: cfg => cfg.transitionCutoffAge,
    base: DEFAULT_CONFIG.transitionCutoffAge,
    type: 'int',
    min: 25,
    max: 65
  },
  {
    key: 'transitionYears',
    label: 'Años de referencia de la transición',
    unit: 'años',
    range: '1 a 44 (entero)',
    desc: 'No intervienen en pension-runoff, entrants-only ni new-entrants. Con 24 años, salary-cap-shield tarda 18 y baby-boom-shield tarda 32. Para simular desde 1985 elige reforma_1985 en preset_modelo.',
    get: cfg => cfg.transitionYears,
    base: DEFAULT_CONFIG.transitionYears,
    type: 'int',
    min: 1,
    max: 44
  },
  {
    key: 'transitionTargetFunded',
    label: 'Meta de cuota destinada al fondo (0 a 1)',
    unit: 'tanto por 1',
    range: '0.00 a 1.00 (ej. 0.60 = 60%)',
    desc: 'Fracción de la cuota ordinaria de jubilación para quien participa plenamente. En la capitalización con transición la meta efectiva es el 100 %.',
    get: cfg => cfg.transitionTargetFunded, legacyDigits: 4,
    base: DEFAULT_CONFIG.transitionTargetFunded,
    type: 'float',
    min: 0,
    max: 1
  },
  {
    key: 'transitionNdcShare',
    label: 'Peso de Cuentas Nocionales en el pilar público puente (0 a 1)',
    unit: 'tanto por 1',
    range: '0.00 a 1.00 (ej. 0.85 = 85%)',
    desc: 'Parte del pilar público que funciona con fórmula actuarial nocional durante la transición.',
    get: cfg => cfg.transitionNdcShare ?? 0.85, legacyDigits: 4,
    base: DEFAULT_CONFIG.transitionNdcShare ?? 0.85,
    type: 'float',
    min: 0,
    max: 1
  },
  {
    key: 'transitionRelaySchedule',
    label: 'Calendario del doble relevo',
    unit: 'código',
    range: 'announced | legacy-extended',
    desc: 'announced = la meta se alcanza en los años de rampa indicados (desde 1.21); legacy-extended = regla anterior, 16 años más la rampa menos 8, conservada para escenarios guardados antes de 1.21.',
    get: cfg => cfg.transitionRelaySchedule,
    base: DEFAULT_CONFIG.transitionRelaySchedule,
    type: 'enum',
    allowed: ['announced', 'legacy-extended']
  },
  {
    key: 'capitalizationStyle',
    label: 'Modalidad de cartera de inversión del fondo',
    unit: 'código',
    // The engine's own list (src/progressive-transition.js), so a style it has cannot be refused nor one it lacks
    // accepted (docs/REVISION-ADVERSARIAL-2026-11-24.md, 2).
    range: CAPITALIZATION_STYLES.join(' | '),
    desc: 'Estilo de inversión del fondo capitalizado (lifecycle-ap7 = estilo Suecia AP7; collective-cdc = colectivo de aportación definida; common-fund y dividend-endowment comparten estrategia global, sovereign-captive = deuda pública cautiva). La herencia y el ritmo de los mayores solo dependen de la cartera con la regla anterior.',
    get: cfg => cfg.capitalizationStyle,
    base: DEFAULT_CONFIG.capitalizationStyle,
    type: 'enum',
    allowed: [...CAPITALIZATION_STYLES]
  },
  {
    key: 'closingClause',
    label: 'Cláusula de cierre de 2023',
    unit: 'código',
    range: 'airef | strict | off | off-strict',
    desc: 'Freno de la reforma de 2023: si el gasto neto en pensiones supera el 13,3 % del PIB, sube el MEI. airef = como la evalúa la AIReF; strict = sin las transferencias del Estado; off = apagada. off-strict = apagada con lectura estricta guardada. Solo la lleva el reparto actual, salvo la fila siguiente.',
    get: cfg => cfg.closingClause,
    base: DEFAULT_CONFIG.closingClause,
    type: 'enum',
    allowed: ['airef', 'strict', 'off', 'off-strict']
  },
  {
    key: 'closingClauseAnySystem',
    label: 'Cláusula de cierre también en otros sistemas',
    unit: '0 o 1',
    range: '0 o 1 (entero)',
    desc: '1 = se aplica también con cuentas nocionales, capitalización o mixto, que sustituyen la ley actual y por defecto no la llevan.',
    get: cfg => cfg.closingClauseAnySystem,
    base: DEFAULT_CONFIG.closingClauseAnySystem,
    type: 'int',
    min: 0,
    max: 1
  },
  {
    key: 'retirementAge',
    label: 'Edad de jubilación de referencia',
    unit: 'años',
    range: '50 a 100 (entero)',
    desc: '65 conserva la edad de retiro de partida (2026); subirla o bajarla desplaza las nuevas jubilaciones desde 2027.',
    get: cfg => cfg.retirementAge,
    base: DEFAULT_CONFIG.retirementAge,
    type: 'int',
    // The engine's and the Laboratory's range (src/config-core.js), so an edited row is not clamped.
    min: 50,
    max: 100
  },
  {
    key: 'retirementAgeStepYears',
    label: 'La edad sube: de golpe o por tramos',
    unit: 'años por cada año de subida',
    range: '0 a 6 (entero)',
    desc: '0 = la edad nueva vale para todos desde 2027, de golpe. Con 4, un año más cada cuatro: quien cumple 65 entre 2027 y 2030 se jubila un año más tarde; entre 2031 y 2034, dos; y así hasta la edad elegida. Solo actúa si la edad sube.',
    get: cfg => cfg.retirementAgeStepYears ?? DEFAULT_CONFIG.retirementAgeStepYears,
    base: DEFAULT_CONFIG.retirementAgeStepYears,
    type: 'int',
    min: 0,
    max: 6
  },
  {
    key: 'replacementRate',
    label: 'Tasa de reemplazo de referencia del reparto (0.20 a 1.00)',
    unit: 'tanto por 1',
    range: '0.20 a 1.00 (ej. 0.77 = 77%)',
    desc: '0.77 conserva la senda de referencia de nuevas altas de jubilación respecto al salario medio.',
    get: cfg => cfg.replacementRate, legacyDigits: 4,
    base: DEFAULT_CONFIG.replacementRate,
    type: 'float',
    min: 0.2,
    max: 1
  },
  {
    key: 'contributionRate',
    label: 'Tipo efectivo de cotización a pensiones (0 a 0.50)',
    unit: 'tanto por 1',
    range: '0.00 a 0.50',
    desc: 'Proporción de la masa salarial destinada a financiar pensiones ordinarias.',
    get: cfg => cfg.contributionRate, legacyDigits: 6,
    base: DEFAULT_CONFIG.contributionRate,
    type: 'float',
    min: 0,
    max: 0.5
  },
  {
    key: 'taxRevenueGDP',
    label: 'Nivel de otros ingresos públicos sobre PIB (0.05 a 0.60)',
    unit: 'tanto por 1',
    range: '0.05 a 0.60',
    desc: 'Nivel de ingresos no contributivos del Estado respecto al PIB de partida.',
    get: cfg => cfg.taxRevenueGDP, legacyDigits: 6,
    base: DEFAULT_CONFIG.taxRevenueGDP,
    type: 'float',
    min: 0.05,
    max: 0.6
  },
  {
    key: 'pensionBudgetShare',
    label: 'Parte de otros ingresos asignada a pensiones (0 a 1)',
    unit: 'tanto por 1',
    range: '0.00 a 1.00',
    desc: 'Porcentaje de los ingresos generales asignado a cubrir el déficit contributivo de pensiones.',
    get: cfg => cfg.pensionBudgetShare, legacyDigits: 6,
    base: DEFAULT_CONFIG.pensionBudgetShare,
    type: 'float',
    min: 0,
    max: 1
  },
  {
    key: 'realReturn',
    label: 'Rentabilidad real anual del fondo antes de comisiones',
    unit: 'tanto por 1',
    range: '-0.05 a 0.08 (ej. 0.03 = 3% real)',
    desc: 'Rentabilidad real anual bruta de las inversiones del fondo de capitalización.',
    get: cfg => cfg.realReturn, legacyDigits: 4,
    base: DEFAULT_CONFIG.realReturn,
    type: 'float',
    min: -0.05,
    max: 0.08
  },
  {
    key: 'feeRate',
    label: 'Comisión anual de gestión del fondo',
    unit: 'tanto por 1',
    range: '0.00 a 0.02 (ej. 0.005 = 0.5%)',
    desc: 'Comisión anual descontada de la rentabilidad del fondo privado.',
    get: cfg => cfg.feeRate, legacyDigits: 4,
    base: DEFAULT_CONFIG.feeRate,
    type: 'float',
    min: 0,
    max: 0.02
  },
  {
    key: 'realWageGrowth',
    label: 'Desviación anual del crecimiento salarial real',
    unit: 'tanto por 1',
    range: '-0.02 a 0.015 (0 = senda base)',
    desc: 'Cambio anual adicional sobre la senda base de crecimiento del salario real. Más de 1,5 puntos por encima de la productividad lleva la remuneración por encima de la renta del PIB, y el simulador lo rechaza.',
    get: cfg => cfg.realWageGrowth, legacyDigits: 4,
    base: DEFAULT_CONFIG.realWageGrowth,
    type: 'float',
    min: -0.02,
    max: 0.015
  },
  {
    key: 'productivityGrowth',
    label: 'Desviación anual de la productividad',
    unit: 'tanto por 1',
    range: '-0.02 a 0.04 (0 = senda base)',
    desc: 'Cambio anual adicional sobre la productividad por trabajador.',
    get: cfg => cfg.productivityGrowth, legacyDigits: 4,
    base: DEFAULT_CONFIG.productivityGrowth,
    type: 'float',
    min: -0.02,
    max: 0.04
  },
  {
    key: 'entrantGrowth',
    label: 'Desviación anual de nuevas incorporaciones laborales',
    unit: 'tanto por 1',
    range: '-0.02 a 0.02 (0 = senda base)',
    desc: 'Variación anual de las entradas al mercado laboral desde 2027.',
    get: cfg => cfg.entrantGrowth, legacyDigits: 4,
    base: DEFAULT_CONFIG.entrantGrowth,
    type: 'float',
    min: -0.02,
    max: 0.02
  },
  {
    key: 'longevityGain',
    label: 'Mejora adicional de supervivencia',
    unit: 'años/año',
    range: '0.00 a 0.80',
    desc: '0 mantiene las tablas de mortalidad EUROPOP2025; valores positivos alargan la esperanza de vida.',
    get: cfg => cfg.longevityGain, legacyDigits: 4,
    base: DEFAULT_CONFIG.longevityGain,
    type: 'float',
    min: 0,
    max: 0.80
  },
  {
    key: 'inflationRate',
    label: 'Inflación anual prevista desde 2027',
    unit: 'tanto por 1',
    range: '0.00 a 0.10 (ej. 0.02 = 2%)',
    desc: 'Tasa de inflación anual para las cuentas nominales y revalorización IPC.',
    get: cfg => cfg.inflationRate, legacyDigits: 4,
    base: DEFAULT_CONFIG.inflationRate,
    type: 'float',
    min: 0,
    max: 0.1
  },
  {
    key: 'realInterestRate',
    label: 'Tipo de interés real base de la deuda pública (ancla 7,85 años)',
    unit: 'tanto por 1',
    range: '-0.02 a 0.06',
    desc: 'Tipo real de referencia antes de sumar recargos por plazo y prima de riesgo soberana.',
    get: cfg => cfg.realInterestRate, legacyDigits: 6,
    base: DEFAULT_CONFIG.realInterestRate,
    type: 'float',
    min: -0.02,
    max: 0.06
  },
  {
    key: 'riskModel',
    label: 'Modelo de prima de riesgo soberana',
    unit: 'código',
    range: 'linear | quadratic | off',
    desc: 'linear = recargo lineal; quadratic = aceleración cuadrática no lineal (FMI/BCE); off = sin prima adicional.',
    get: cfg => cfg.riskModel,
    base: DEFAULT_CONFIG.riskModel,
    type: 'enum',
    allowed: ['linear', 'quadratic', 'off']
  },
  {
    key: 'riskDebtThreshold',
    label: 'Umbral de Deuda/PIB donde arranca la prima de riesgo',
    unit: 'tanto por 1',
    range: '0.60 a 2.00 (ej. 0.90 = 90 % del PIB)',
    desc: 'Por encima de este nivel de deuda sobre PIB, el mercado exige recargo adicional de interés.',
    get: cfg => cfg.riskDebtThreshold, legacyDigits: 4,
    base: DEFAULT_CONFIG.riskDebtThreshold,
    type: 'float',
    min: 0.6,
    max: 2
  },
  {
    key: 'irpfSurcharge',
    label: 'Recargo adicional de IRPF (0 a 1)',
    unit: 'tanto por 1',
    range: '0.00 a 1.00 (ej. 0.10 = +10% recaudación IRPF)',
    desc: 'Esfuerzo tributario adicional sobre la recaudación de IRPF.',
    get: cfg => cfg.irpfSurcharge ?? 0, legacyDigits: 4,
    base: DEFAULT_CONFIG.irpfSurcharge ?? 0,
    type: 'float',
    min: 0,
    max: 1
  },
  {
    key: 'vatSurcharge',
    label: 'Recargo adicional de IVA (0 a 1)',
    unit: 'tanto por 1',
    range: '0.00 a 1.00 (ej. 0.10 = +10% recaudación IVA)',
    desc: 'Esfuerzo tributario adicional sobre la recaudación de IVA.',
    get: cfg => cfg.vatSurcharge ?? 0, legacyDigits: 4,
    base: DEFAULT_CONFIG.vatSurcharge ?? 0,
    type: 'float',
    min: 0,
    max: 1
  },
  {
    key: 'otherTaxSurcharge',
    label: 'Recargo adicional en otros tributos (0 a 1)',
    unit: 'tanto por 1',
    range: '0.00 a 1.00',
    desc: 'Esfuerzo tributario adicional sobre otros impuestos.',
    get: cfg => cfg.otherTaxSurcharge ?? 0, legacyDigits: 4,
    base: DEFAULT_CONFIG.otherTaxSurcharge ?? 0,
    type: 'float',
    min: 0,
    max: 1
  },
  {
    key: 'lafferFullResponse',
    label: 'Respuesta completa de Laffer',
    unit: '0 o 1',
    range: '0 o 1 (entero)',
    desc: '1 = subir los impuestos al trabajo baja las horas y, con ellas, la masa salarial, las cotizaciones, los derechos y el PIB (por defecto desde la 1.54); 0 = solo se pierde recaudación, como en la 1.53.',
    get: cfg => cfg.lafferFullResponse ?? DEFAULT_CONFIG.lafferFullResponse,
    base: DEFAULT_CONFIG.lafferFullResponse,
    type: 'int',
    min: 0,
    max: 1
  },
  {
    key: 'lafferVatResponse',
    label: 'El IVA también baja las horas',
    unit: '0 o 1',
    range: '0 o 1 (entero)',
    desc: '1 = con la respuesta completa, el recargo del IVA entra en la cuña del trabajo, como en Trabandt y Uhlig; su recaudación no se recorta (por defecto desde la 1.56). 0 = el IVA no cambia las horas, como hasta la 1.55.',
    get: cfg => cfg.lafferVatResponse ?? DEFAULT_CONFIG.lafferVatResponse,
    base: DEFAULT_CONFIG.lafferVatResponse,
    type: 'int',
    min: 0,
    max: 1
  },
  {
    key: 'retirementDelayEmployment',
    label: 'Quién sigue trabajando al retrasar la jubilación',
    unit: 'parte de 1',
    range: '0,4 a 1',
    desc: 'Parte de quienes se habrían jubilado que sigue empleada en los años de retraso. El resto no trabaja ni cobra pensión hasta la edad nueva, y recibe un subsidio del 40 % del salario. Hasta la 1.58 era 1. Supuesto del proyecto, no una medida.',
    get: cfg => cfg.retirementDelayEmployment ?? DEFAULT_CONFIG.retirementDelayEmployment,
    base: DEFAULT_CONFIG.retirementDelayEmployment,
    type: 'float',
    min: 0.4,
    max: 1
  },
  {
    key: 'publicCapitalElasticity',
    label: 'Lo que cuesta a largo plazo recortar inversión pública',
    unit: 'elasticidad',
    range: '0 a 0,2',
    desc: 'Elasticidad del PIB al capital público a largo plazo. Un recorte de otro gasto baja la inversión en la misma proporción, y el capital público, los salarios y el PIB bajan poco a poco. 0,122 según Bom y Ligthart (2014); 0,170 en infraestructura básica. Con 0, un recorte no cuesta nada a largo plazo, como hasta la 1.59.',
    get: cfg => cfg.publicCapitalElasticity ?? DEFAULT_CONFIG.publicCapitalElasticity,
    base: DEFAULT_CONFIG.publicCapitalElasticity,
    type: 'float',
    min: 0,
    max: 0.2
  },
  {
    key: 'cutInvestmentShare',
    label: 'Parte del recorte que cae sobre la inversión',
    unit: 'proporción',
    range: '0 a 3',
    desc: 'Cuánto cae la inversión pública en un recorte de otro gasto, comparada con el conjunto de ese gasto. 1 = en la misma proporción; 0 = no se toca, y el mismo dinero sale del resto; 3 = tres veces el recorte. En 2009–2014 fue unas 2,3 veces (Eurostat). Supuesto del simulador.',
    get: cfg => cfg.cutInvestmentShare ?? DEFAULT_CONFIG.cutInvestmentShare,
    base: DEFAULT_CONFIG.cutInvestmentShare,
    type: 'float',
    min: 0,
    max: 3
  },
  {
    key: 'automationRegime',
    label: 'Régimen ante la IA y Automatización',
    unit: 'código',
    range: 'status-quo-payroll | robot-tax-payg | capital-boom',
    desc: 'Define cómo se gravan o reparten las ganancias de productividad de la IA y los robots.',
    get: cfg => sheetRegime(cfg.automationRegime ?? 'status-quo-payroll'),
    base: sheetRegime(DEFAULT_CONFIG.automationRegime ?? 'status-quo-payroll'),
    type: 'enum',
    allowed: ['status-quo-payroll', 'robot-tax-payg', 'capital-boom']
  },
  {
    key: 'automationSchedule',
    label: 'Senda de IA, robots y Administración',
    unit: 'JSON',
    range: 'continuo o por hitos',
    desc: 'Conserva las tres trayectorias, los hitos y el modo activo. Con null se aplica la rampa lineal de las tres proporciones y el año meta.',
    get: cfg => JSON.stringify(cfg.automationSchedule ?? null),
    base: 'null',
    type: 'schedule'
  },
  {
    key: 'aiAutomationShare',
    label: 'Proporción de horas automatizadas por IA (0 a 0.70)',
    unit: 'tanto por 1',
    range: '0.00 a 0.70',
    desc: 'Porcentaje de horas de trabajo cognitivo automatizadas por IA en el año meta.',
    get: cfg => cfg.aiAutomationShare ?? 0, legacyDigits: 4,
    base: DEFAULT_CONFIG.aiAutomationShare ?? 0,
    type: 'float',
    // The engine's range (src/config-current-v10.js), as the worlds of «Otro tablero» use it.
    min: 0,
    max: 0.7
  },
  {
    key: 'robotAutomationShare',
    label: 'Proporción de horas automatizadas por Robots (0 a 0.45)',
    unit: 'tanto por 1',
    range: '0.00 a 0.45',
    desc: 'Porcentaje de horas de trabajo físico automatizadas por robótica en el año meta.',
    get: cfg => cfg.robotAutomationShare ?? 0, legacyDigits: 4,
    base: DEFAULT_CONFIG.robotAutomationShare ?? 0,
    type: 'float',
    min: 0,
    max: 0.45
  },
  {
    key: 'publicAdminAutomationShare',
    label: 'Proporción de Administración Pública automatizada (0 a 1)',
    unit: 'tanto por 1',
    range: '0.00 a 1.00',
    desc: 'Porcentaje de plazas administrativas automatizadas con IA soberana.',
    get: cfg => cfg.publicAdminAutomationShare ?? 0, legacyDigits: 4,
    base: DEFAULT_CONFIG.publicAdminAutomationShare ?? 0,
    type: 'float',
    min: 0,
    max: 1
  },
  {
    key: 'paradigmRevenueScale',
    label: 'Supuesto del régimen de automatización: recaudación nueva sobre la producción automatizada (0 a 1,5)',
    unit: 'tanto por 1',
    range: '0.00 a 1.50 (1 = el régimen tal como está diseñado)',
    desc: 'Qué parte de este supuesto favorable se da por cumplida. 0 lo elimina; 1 reproduce el diseño del régimen.',
    get: cfg => cfg.paradigmRevenueScale ?? 1, legacyDigits: 4,
    base: DEFAULT_CONFIG.paradigmRevenueScale ?? 1,
    type: 'float',
    min: 0,
    max: 1.5
  },
  {
    key: 'paradigmSupportScale',
    label: 'Supuesto del régimen de automatización: parte del subsidio a desplazados que no paga el Estado (0 a 1,5)',
    unit: 'tanto por 1',
    range: '0.00 a 1.50 (1 = el régimen tal como está diseñado)',
    desc: 'Qué parte de este supuesto favorable se da por cumplida. 0 lo elimina; 1 reproduce el diseño del régimen.',
    get: cfg => cfg.paradigmSupportScale ?? 1, legacyDigits: 4,
    base: DEFAULT_CONFIG.paradigmSupportScale ?? 1,
    type: 'float',
    min: 0,
    max: 1.5
  },
  {
    key: 'paradigmReturnScale',
    label: 'Supuesto del régimen de automatización: rentabilidad extra del capital por la IA (0 a 1,5)',
    unit: 'tanto por 1',
    range: '0.00 a 1.50 (1 = el régimen tal como está diseñado)',
    desc: 'Qué parte de este supuesto favorable se da por cumplida. 0 lo elimina; 1 reproduce el diseño del régimen.',
    get: cfg => cfg.paradigmReturnScale ?? 1, legacyDigits: 4,
    base: DEFAULT_CONFIG.paradigmReturnScale ?? 1,
    type: 'float',
    min: 0,
    max: 1.5
  },
  {
    key: 'paradigmOutputScale',
    label: 'Supuesto del régimen de automatización: producción extra frente a la economía de nóminas (0 a 1,5)',
    unit: 'tanto por 1',
    range: '0.00 a 1.50 (1 = el régimen tal como está diseñado)',
    desc: 'Qué parte de este supuesto favorable se da por cumplida. 0 lo elimina; 1 reproduce el diseño del régimen.',
    get: cfg => cfg.paradigmOutputScale ?? 1, legacyDigits: 4,
    base: DEFAULT_CONFIG.paradigmOutputScale ?? 1,
    type: 'float',
    min: 0,
    max: 1.5
  },
  {
    key: 'paradigmAdminScale',
    label: 'Supuesto del régimen de automatización: ahorro por automatizar la Administración (0 a 1,5)',
    unit: 'tanto por 1',
    range: '0.00 a 1.50 (1 = el régimen tal como está diseñado)',
    desc: 'Qué parte de este supuesto favorable se da por cumplida. 0 lo elimina; 1 reproduce el diseño del régimen.',
    get: cfg => cfg.paradigmAdminScale ?? 1, legacyDigits: 4,
    base: DEFAULT_CONFIG.paradigmAdminScale ?? 1,
    type: 'float',
    min: 0,
    max: 1.5
  },
  // Use the former clock heading for this input. The year and full copy stay on their original rows.
  {
    key: 'retroOtherSpendingCut',
    label: 'Recorte histórico de otros gastos (0 a 1)',
    unit: 'tanto por 1',
    range: '0 a 1',
    desc: 'Solo en el experimento de 1985 y su control. Se aplica al gasto recortable de 1985 a 2025. Para 2027 en adelante usa la hoja 2.',
    get: cfg => cfg.retroOtherSpendingCut ?? 0,
    base: DEFAULT_CONFIG.retroOtherSpendingCut,
    type: 'float',
    min: 0,
    max: 1
  },
  {
    key: 'selectedYear',
    label: 'Año seleccionado en el reloj del simulador',
    unit: 'año',
    range: '2026 a 2070',
    desc: 'Año activo al abrir el escenario importado.',
    get: (_cfg, state) => state?.selectedYear ?? 2050,
    base: 2026,
    type: 'selectedYear',
    min: 2026,
    max: 2070
  },
  {
    key: 'spendingAdaptation', label: 'Adaptación del gasto público a la productividad (0 a 1)',
    unit: 'tanto por 1', range: '0 a 1',
    desc: 'Fracción de la desviación de productividad aplicada a la base del gasto. 1 mantiene la regla anterior. 0 conserva la senda de referencia.',
    get: cfg => cfg.spendingAdaptation ?? 1, base: 1, type: 'float', min: 0, max: 1
  },
  {
    key: 'independentAnnuity', label: 'Usar una tasa técnica independiente', unit: '0 o 1', range: '0 | 1',
    desc: '0 vincula el cálculo inicial a la cartera. 1 emplea la tasa técnica elegida, sin garantizar la rentabilidad.',
    get: cfg => cfg.independentAnnuity ?? 0, base: 0, type: 'int', min: 0, max: 1
  },
  {
    key: 'annuityRate', label: 'Tasa técnica real anual al contratar la renta', unit: 'tanto por 1', range: '0 a 0,06',
    desc: 'Solo en modo independiente. Para un 2 % escribe 0,02. Las prestaciones posteriores responden al rendimiento efectivo.',
    get: cfg => cfg.annuityRate ?? DEFAULT_CONFIG.annuityRate, base: DEFAULT_CONFIG.annuityRate, type: 'float', min: 0, max: .06
  },
  {
    key: 'fundedExtraContribution', label: 'Ahorro adicional al fondo', unit: 'tanto por 1', range: '0 a 0,1',
    desc: 'Ahorro adicional sobre el salario. No reduce la cuota ordinaria pública. Para el 2 % escribe 0,02.',
    get: cfg => cfg.fundedExtraContribution ?? 0, base: 0, type: 'float', min: 0, max: .1
  },
  ...[
    ['salaryRights', 'Derechos públicos del tramo protegido', '0 conserva el puente público, 1 reparto, 2 nocionales, 3 mezcla específica. Solo sobre la base protegida del Régimen General de las generaciones incluidas.'],
    ['protectedNdc', 'Parte nocional del tramo protegido', 'Fracción nocional con mezcla específica. El resto genera derechos de reparto.'],
    ['salaryHours', 'Jornada usada para el salario protegido', '0 jornada completa anterior, 1 ingresos efectivos, 2 suelo proporcional. Solo varía con la reducción de horas por trabajador, no con el número de empleos.'],
    ['extraPortfolio', 'Inversión del ahorro adicional', '0 sigue al principal, 1 equilibrada, 2 global, 3 ciclo de vida, 4 deuda cautiva, 5 personalizada sin prima de cartera. Los riesgos de mercado usan el mismo choque anual.'],
    ['extraReturn', 'Rentabilidad real de partida del ahorro adicional', 'Antes de comisión y de las primas de cartera. La deuda cautiva liquida cupones.'],
    ['extraFee', 'Comisión anual del ahorro adicional', 'Sujeta a los límites de la cartera elegida.'],
    ['fundedOwnership', 'Fondo principal antes de la jubilación', '0 sigue la cartera, 1 transmite a herederos y 2 redistribuye entre supervivientes. El ahorro adicional puede invertir por separado.'],
    ['seniorMode', 'Participación desde la edad de corte', '0 sigue la cartera, 1 la anula, 2 la reduce según la edad y 3 aplica tu porcentaje.'],
    ['seniorShare', 'Porcentaje del ritmo pleno desde el corte', 'Se aplica a la rampa y se interpola durante los ocho años anteriores al corte.'],
    ['protectedSalary', 'Salario anual protegido en el Régimen General', 'Euros de 2026. Se protege hasta este importe de la base topada. Solo el exceso puede ir al fondo. Los demás regímenes mantienen la cuota pública.'],
    ['salaryIndexed', 'Actualizar el salario protegido con el salario medio', 'Apagado, mantiene el poder adquisitivo. Encendido, sigue los salarios.'],
    ['salaryNewOnly', 'Aplicar el tramo solo a nuevas incorporaciones', 'Apagado, afecta a todos. Encendido, solo a quienes entran después de la apertura.'],
    ['salaryGradual', 'Introducir el tramo de forma gradual', 'Apagado, se aplica de inmediato. Encendido, avanza linealmente durante los años de referencia.'],
    ['fundedExtraOwnership', 'Ahorro adicional antes de la jubilación', '0 sigue el fondo principal, 1 se transmite a los herederos y 2 se redistribuye entre supervivientes. La renta tras la jubilación sigue siendo vitalicia.'],
  ].map(([key, label, desc]) => {
    const [min, max, integer] = fundRanges[key];
    return { key, label, desc, unit: key === 'protectedSalary' ? '€ de 2026' : integer ? 'opción' : 'tanto por 1',
      range: min + ' a ' + max, min, max, type: integer ? 'int' : 'float',
      get: cfg => cfg[key] ?? DEFAULT_CONFIG[key], base: DEFAULT_CONFIG[key] };
  })
]);

// One name for each setting, the catalogue's (docs/PROPUESTA-ORDEN-AJUSTES-2026-11-10.md, batch 3): the same as in
// «Ajustes» and the Laboratorio. The range the sheet adds, «(0 a 1)», stays: it tells what to type, and the Resumen
// reads it to write a share as a percentage. Importing goes by the key of each row, never by its name.
for (const item of EXCEL_PARAMETER_SCHEMA) {
  const name = settingName(item.key);
  if (name) item.label = `${name}${/\s\(\d[\d.,]* a [^)]*\)$/.exec(item.label)?.[0] ?? ''}`;
}

function evaluateResultMilestones(result, fallbackConfig) {
  const sysCfg = result?.config ?? fallbackConfig;
  // Milestones and the risk of each year come from the single app-wide verdict
  // so Excel matches every page. Rescue, haircut and default are assumptions.
  const v = computeVerdict(result, { config: sysCfg });
  const riskByYear = new Map((v?.journey?.stations ?? []).map(st => [st.year, st.risk]));
  const headline = sustainabilityLight(v, [])?.headline ?? 'Sin datos';
  const cause = v?.failure === 'debt' ? 'Financiación pública'
    : v?.failure === 'pension' ? 'Pensión insuficiente' : '';
  return { headline, cause, breakYear: v?.firstProblemYear ?? null,
    highYr: v?.sustainedHighRiskYear ?? null, bailoutYr: v?.bailoutYear ?? null, restructYr: v?.restructuringYear ?? null,
    defaultYr: v?.defaultYear ?? null, rescueApplied: v?.rescuedYear ?? null, pensionYr: v?.pensionInsufficientYear ?? null, riskByYear };
}

// Columns added on 8/11/2026 (docs/REVISION-EXPERTO-2026-11-08.md, proposal 3): the State's accounts year by
// year, named as in the dictionary of the long CSV, with their unit.
const FISCAL_SERIES_IDS = ['ingresos_publicos', 'irpf', 'iva_y_productos', 'sociedades', 'otros_impuestos', 'cotizaciones_pensiones_publicas',
  'mei', 'impuestos_a_pensiones', 'intereses', 'gasto_pensiones_publicas_pct_pib', 'saldo_publico_pct_pib', 'indice_precios'];
// PL-4.0: after them, the actuary's measures as the dictionary has them, and the public finances against revenue (the
// verdict reads the interest per 100 €).
const ACTUARY_SERIES_IDS = ['cotizaciones_pensiones_pct_pib', 'brecha_antes_transferencias_pct_pib', 'falta_pensiones_pct_pib', 'mei_pct_pib',
  'deuda_pct_pib', 'deuda_anios_ingresos', 'intereses_por_100_ingresos', 'gasto_por_100_ingresos', 'necesidad_bruta_por_100_ingresos',
  'cotizantes_todas_clases', 'cotizantes_por_pensionista'];
const AUTOMATION_SERIES_IDS = ['horas_ia_pct', 'horas_robots_pct', 'empleo_publico_automatizado_pct'];
const PENSION_SERIES = ['salario_efectivo_anual', 'pension_prometida_mensual', 'pension_media_mensual',
  'pension_sobre_salario'].map(id => SERIES_VARIABLES.find(item => item.id === id));
const DISPLACEMENT_SERIES = ['desplazados_sin_recolocar', 'demora_jubilacion_sin_empleo',
  'ayuda_desplazados_automatizacion', 'ayuda_demora_jubilacion'].map(id => SERIES_VARIABLES.find(item => item.id === id));
// Keep the existing columns in place. The effective gross wage is already in PENSION_SERIES.
const LEDGER_SERIES = ['fondos_inicio', 'cotizaciones_a_fondos', 'cotizacion_adicional_a_fondos',
  'aportaciones_totales_a_fondos', 'rendimiento_fondos', 'jubilacion_capitalizada', 'herencias_fondos',
  'perdida_fondos_quita', 'perdida_fondos_condiciones', 'perdida_fondos_reestructuracion', 'fondos', 'residuo_fondos',
  'cotizaciones', 'cotizaciones_totales_con_adicional', 'salario_medio', 'salario_neto_medio', 'salario_neto_efectivo_anual',
  'recargo_irpf', 'irpf_marginal_bruto', 'irpf_marginal_neto', 'irpf_disponible', 'irpf_a_pensiones', 'ahorro_a_pensiones', 'asignacion_ordinaria',
  'impuestos_utilizados_pensiones', 'impuestos_sobrantes_pensiones',
  'capital_alta', 'renta_alta', 'tasa_tecnica_alta', 'reservas_jubilados',
  'ajuste_rentas', 'base_gasto_referencia', 'base_gasto_aplicada', 'adaptacion_gasto_primario',
  'adaptacion_otras_pensiones', 'adaptacion_total', 'intereses_acumulados', 'intereses_nominales_acumulados',
  'altas_con_capital', 'cobertura_altas', 'capital_alta_participante', 'renta_alta_participante',
  'perceptores_fondo', 'cobertura_jubilados', 'suelo_salarial', 'base_elegible_rg',
  'peso_rg', 'personas_sobre_suelo', 'saldo_adicional', 'reserva_adicional',
  'rentas_adicionales', 'rendimiento_adicional', 'herencias_adicionales', 'redistribucion_adicional',
  'perdida_adicional', 'residuo_adicional', 'cuota_efectiva_fondo', 'redistribucion_fondos',
  'altas_ordinarias_capital', 'altas_extra_capital', 'perceptores_ordinarios', 'perceptores_extra']
  .map(id => SERIES_VARIABLES.find(item => item.id === id));
const SHEET_SERIES = [...FISCAL_SERIES_IDS, ...ACTUARY_SERIES_IDS, ...AUTOMATION_SERIES_IDS]
  .map(id => SERIES_VARIABLES.find(item => item.id === id)).concat(PENSION_SERIES, DISPLACEMENT_SERIES, LEDGER_SERIES);
const seriesHeading = item => `${item.id} [${SERIES_UNITS[item.unit].code}]`;
// The dictionary's value, raw (I12: rounding is the screen's); empty where the engine leaves it empty. `context` is
// the run's (seriesContext).
const seriesCell = (item, point, context) => {
  let value;
  try { value = item.get(point, context); } catch { return ''; }
  return Number.isFinite(value) ? value : '';
};
// One width per column of the series sheets, the dictionary's series last.
const SERIES_SHEET_WIDTHS = [8, 20, 14, 14, 20, 18, 18, 18, 20, 16, 20, 18, 22, 24, 16, 20, 20, 22, 18, ...SHEET_SERIES.map(() => 22)];

function annualPoints(result) {
  const hist = (result?.retro1985 && Array.isArray(result?.historicalYears))
    ? result.historicalYears.filter(p => p.year >= 1985 && p.year < BASE_YEAR)
    : [];
  return [...hist, ...(result?.years ?? [])];
}

// No award has no average. A genuine award with no money saved is a zero.
// Keep these observations separate so the old annual columns stay in place.
const awardMean = (count, value) => count > 0 && Number.isFinite(value) ? value : '';
const backpack = p => awardMean(p.newRetirementAwards, p.newAwardFundedCapitalPerRetiree);

function awardRows(entries) {
  const rows = [
    { style: 2, height: 22, cells: ['CAPITAL AL JUBILARSE · Euros de 2026 por alta contributiva. Medias en blanco cuando no hay altas.'] },
    { style: 1, height: 22, cells: ['Modelo', 'Año', 'Altas totales', 'Mochila media (€)', 'Solo rendimiento (€/año)',
      'Altas del subgrupo', 'Mochila del subgrupo (€)', 'Solo rendimiento del subgrupo (€/año)'] }
  ];
  for (const { label, result } of entries) {
    for (const p of annualPoints(result)) {
      const n = p.newRetirementAwards, group = p.careerRetirementAwards;
      rows.push([label, p.year, n ?? '', backpack(p), awardMean(n, p.newAwardInterestOnlyAnnual),
        group ?? '', awardMean(group, p.careerAwardFundedCapitalPerRetiree), awardMean(group, p.careerAwardInterestOnlyAnnual)]);
    }
  }
  return rows;
}

function buildAnnualSeriesRows(title, result, fallbackConfig) {
  const allPts = annualPoints(result);
  const { highYr, bailoutYr, restructYr, defaultYr, riskByYear, headline, cause } = evaluateResultMilestones(result, fallbackConfig);
  const context = seriesContext(result);

  const rows = [
    {
      style: 2,
      height: 24,
      cells: [
        `SERIE ANUAL COMPLETA · ${title}`,
        `Recorrido: ${allPts[0]?.year ?? 2026}–${allPts.at(-1)?.year ?? 2070}`,
        highYr ? `Riesgo alto sostenido: ${highYr}` : 'Sin riesgo alto sostenido',
        bailoutYr ? `Rescate (supuesto): ${bailoutYr}` : 'Sin rescate',
        restructYr ? `Quita (supuesto): ${restructYr}` : 'Sin quita',
        defaultYr ? `Impago (supuesto): ${defaultYr}` : 'Sin impago',
        'Importes en euros de 2026. El índice de precios los pasa a euros de cada año. Consulta las columnas con [unidad] en «Diccionario».',
        headline, cause, 'Estado_Anual describe la financiación pública. El veredicto también considera la suficiencia de la pensión.',
        'Cotizantes por pensionista es una estimación para todas las clases de pensión. Ocupados por jubilado compara las personas que trabajan con las jubiladas.'
      ]
    },
    {
      style: 1,
      height: 22,
      cells: [
        'Anio',
        'Tramo',
        'Ocupados',
        'Jubilados',
        'Ocupados_por_Jubilado',
        'Pension_Mensual_EUR',
        'Tasa_Reemplazo_Pct',
        'Mochila_Jubilado_EUR',
        'Fondo_Capitalizado_Pct_PIB',
        'Fondo_Miles_MEUR',
        'Brecha_Pensiones_Pct_PIB',
        'Deuda_Bruta_Pct_PIB',
        'necesidades_brutas_financiacion_pct_pib [pct_PIB]',
        'Intereses_Sobre_Ingresos_Pct',
        'Deuda_Por_Ocupado_EUR',
        'Capital_Fondo_Por_Ocupado_EUR',
        'Estado_Anual',
        ...SHEET_SERIES.map(seriesHeading)
      ]
    }
  ];

  for (let i = 0; i < allPts.length; i++) {
    const pt = allPts[i];
    const risk = riskByYear.get(pt.year) ?? null;
    // Persons who work, not full-time equivalents (1.56). PL-4.0c: called «ocupados», since the contributors of every
    // class (Ageing Report 2024) are more; they go in the series «cotizantes_por_pensionista».
    const workers = Math.max(1, workingPersonsOf(pt) ?? 1);
    const retirees = Math.max(1, pt.retirees ?? 1);
    const status = defaultYr && pt.year >= defaultYr
      ? `IMPAGO, SUPUESTO (${defaultYr})`
      : restructYr && pt.year >= restructYr
        ? `QUITA, SUPUESTO (${restructYr})`
        : bailoutYr && pt.year >= bailoutYr
          ? `RESCATE, SUPUESTO (${bailoutYr})`
          : highYr && pt.year >= highYr
            ? `RIESGO ALTO SOSTENIDO (${highYr})`
            : 'SIN RIESGO ALTO SOSTENIDO';

    rows.push([
      pt.year,
      // The 1985 counterfactual is simulated before 2026 too, not observed history (1.82).
      pt.year < BASE_YEAR ? 'Contrafactual simulado 1985-2025' : 'Proyección 2026-2070',
      Math.round(workers),
      Math.round(retirees),
      Number((workers / retirees).toFixed(2)),
      Math.round((pt.averagePensionAnnual ?? 0) / 12),
      Number(((pt.replacementRate ?? 0) * 100).toFixed(2)),
      backpack(pt),
      Number((pt.fundedAssetsGDP ?? 0).toFixed(2)),
      Number(((pt.fundedAssets ?? 0) / 1e9).toFixed(2)),
      Number((pt.pensionGapGDP ?? 0).toFixed(2)),
      Number((pt.debtGDP ?? 0).toFixed(2)),
      // PL-4.0b · The S0 index (withdrawn by the Commission in the DSM 2025) stays an internal signal of the engine: no
      // column of its own in the workbook.
      // I12: the two columns that are series of the dictionary or of yardstick 1 go raw, as the dictionary's.
      risk?.vars?.grossFinancingNeeds == null ? '' : risk.vars.grossFinancingNeeds,
      pt.totalPublicRevenue > 0 ? (pt.interest ?? 0) / pt.totalPublicRevenue * 100 : '',
      Math.round((pt.debt ?? 0) / workers),
      Math.round((pt.fundedAssets ?? 0) / workers),
      status,
      ...SHEET_SERIES.map(item => seriesCell(item, pt, context))
    ]);
  }
  return rows;
}

/**
 * Builds the complete multi-sheet `.xlsx` file as a Uint8Array.
 */
// --- The whole scenario in the workbook (A03, docs/CAMBIOS.md) ---
// Sheet 1 ends with one row that carries the full configuration and the year as JSON, so a
// copy no longer depends on the scenario open in the browser that imports it.
const FULL_SCENARIO_KEY = 'escenario_completo';
const FULL_SCENARIO_FORMAT = 1;
const EXCEL_CELL_LIMIT = 32767;

function fullScenarioCell(config, selectedYear, limits, budgetPlan, squeezePlan, preferences) {
  const text = JSON.stringify({ format: FULL_SCENARIO_FORMAT, rawInputs: true, calibration: CALIBRATION_ID, stateVersion: STATE_VERSION,
    selectedYear: Number.isInteger(selectedYear) ? selectedYear : null, ...(limits ? { limits } : {}), ...(budgetPlan ? { budgetPlan } : {}),
    ...(isFundedTransition(config) ? { fundedTransitionPreset: true } : {}),
    ...(squeezePlan?.pausedIrpfPensionShare ? { blankPausedIrpf: true } : {}),
    ...(pendingIrpfThreshold(squeezePlan) != null ? { blankIrpfThreshold: true } : {}),
    ...(preferences && Object.keys(preferences).length ? { preferences } : {}),
    ...(squeezePlan ? { squeezePlan } : {}), config });
  return text.length <= EXCEL_CELL_LIMIT ? text : null;
}

/** The scenario of a full-copy cell, or null when it is missing, damaged or of another base or version. */
function readFullScenarioCell(raw, currentLimits, notes) {
  try {
    const data = JSON.parse(String(raw));
    if (data?.format !== FULL_SCENARIO_FORMAT || !READABLE_CALIBRATIONS.includes(data.calibration) || !readableStateVersion(data.stateVersion)) return null;
    if (carriesDemarquia(data.config)) return { demarquia: true };
    if (!hasFullConfig(data.config, data.stateVersion)) return null;
    const year = Number.isInteger(data.selectedYear) && data.selectedYear >= BASE_YEAR && data.selectedYear <= END_YEAR ? data.selectedYear : null;
    if (year === null) notes.push('Falta el año de la copia interna o es inválido. Se usará el reloj de la hoja si es válido.');
    const supplied = data.limits;
    if (supplied != null && (typeof supplied !== 'object' || Array.isArray(supplied))) return null;
    if (supplied != null && Object.keys(DEFAULT_LIMITS).some(key => !Object.hasOwn(supplied, key))) {
      notes.push('Faltan límites en la copia interna. Se conservan los del escenario abierto para los valores ausentes.');
    }
    const limits = supplied == null ? null : validateLimits({ ...currentLimits, ...supplied });
    const config = validateConfig(configForStateVersion(data.config, data.stateVersion));
    return { config, preferences: data.preferences && checkedAlternatives(data.preferences, config, validateConfig, data.stateVersion),
      rawInputs: data.rawInputs === true, blankPausedIrpf: data.blankPausedIrpf === true,
      legacyFundedPreset: isFundedTransition(config) && data.fundedTransitionPreset !== true,
      blankIrpfThreshold: data.blankIrpfThreshold === true,
      selectedYear: year, limits, budgetPlan: checkedBudgetPlan(config, data.budgetPlan),
      squeezePlan: checkedSqueezePlan(config, data.squeezePlan) };
  } catch { return null; }
}

// Sheet 2. B–J keep their historical positions. The flags in K and L let a
// reader distinguish a tax at zero from no tax measure, and remove a measure
// explicitly without deleting the year shared with the two other calendars.
// Only the column positions and names belong to the workbook. Use the same
// scales, bounds and initial contracts as a new measure in Calendario.
function measureGroup(key, label, flag, columns) {
  const { blank, fields } = CALENDAR[key];
  return { key, label, flag, defaults: blank, fields: columns.map(([col, field, name]) => {
    const { max, unit, scale } = fields.find(f => f.key === field);
    return { col, key: field, name, cap: max, unit, scale };
  }) };
}
const MEASURE_GROUPS = [
  measureGroup('paymentAdjustments', 'recortes', 9, [
    [1, 'publicPensionCut', 'recorte de pensiones'], [2, 'otherSpendingCut', 'recorte de otros gastos']
  ]),
  measureGroup('fiscalRescues', 'impuestos', 10, [
    [3, 'vatGeneralRate', 'IVA general del rescate'], [4, 'irpfExtraPoints', 'puntos extra de IRPF del rescate'],
    [5, 'irpfThreshold', 'umbral del IRPF del rescate'], [12, 'irpfPensionShare', 'IRPF disponible a pensiones']
  ]),
  measureGroup('debtRestructurings', 'reestructuración de deuda', 11, [
    [6, 'haircut', 'quita'], [7, 'termYears', 'plazo del bono reestructurado'], [8, 'nominalRate', 'cupón del bono reestructurado']
  ])
];

// Accept only literal input in the year, the activation flags and every field of the calendar.
const MEASURE_INPUT_COLUMNS = new Set([0, ...MEASURE_GROUPS.flatMap(({ fields, flag }) => [flag, ...fields.map(f => f.col)])]);

/** Reconstruct the old display only when comparing a pre-4.2.12 book with its exact snapshot. */
function measureRows(config, legacy = false, { blankPausedIrpf, blankIrpfThreshold } = {}) {
  const percent = value => legacy ? Number((value * 100).toFixed(2)) : value * 100;
  const payMap = new Map((config.paymentAdjustments ?? []).map(p => [p.year, p]));
  const rescMap = new Map((config.fiscalRescues ?? []).map(r => [r.year, r]));
  const restMap = new Map((config.debtRestructurings ?? []).map(d => [d.year, d]));
  const rows = [];
  for (let yr = BASE_YEAR + 1; yr <= END_YEAR; yr++) {
    const p = payMap.get(yr);
    const r = rescMap.get(yr);
    const d = restMap.get(yr);
    const threshold = r?.irpfThreshold ?? RESCUE_ROW_DEFAULTS.irpfThreshold;
    rows.push([
      yr,
      percent(p?.publicPensionCut ?? 0),
      percent(p?.otherSpendingCut ?? 0),
      r ? percent(r.vatGeneralRate ?? RESCUE_ROW_DEFAULTS.vatGeneralRate) : 0,
      r ? percent(r.irpfExtraPoints ?? 0) : 0,
      // A blank F3 leaves the saved bracket intact. A typed zero is deliberate.
      r ? (legacy ? Math.round(threshold) : threshold) : yr === 2027 && blankIrpfThreshold ? '' : 0,
      d ? percent(d.haircut ?? 0) : 0,
      d ? (d.termYears ?? debtRow.termYears) : 0,
      d ? percent(d.nominalRate ?? debtRow.nominalRate) : 0,
      // Payment cuts are levels that last until the next one: a year that sets them back
      // to 0 is a measure, unlike a year without one, and only this mark tells them apart.
      p ? 1 : 0, r ? 1 : 0, d ? 1 : 0,
      // In an older workbook M3 could already contain a placeholder zero.
      // New workbooks leave it blank during a pause, so an entered 0 is explicit.
      r?.irpfPensionShare == null || (yr === 2027 && blankPausedIrpf) ? '' : r.irpfPensionShare * 100
    ]);
  }
  return rows;
}

// Excel may save only 15 significant digits. Zero is always a deliberate edit of a nonzero raw cell.
function sameCell(raw, written, legacy = false) {
  if (typeof written === 'number') {
    const n = parseFlexNumber(raw);
    return Number.isFinite(n) && (n === written || (legacy && n === Number(written.toFixed(6)))
      || Math.abs(n - written) <= 1e-14 * Math.abs(written));
  }
  return String(raw ?? '').trim() === String(written ?? '').trim();
}

export function buildModelsXlsxBytes({ state, systems = [], activeResult = null, preferences = null }) {
  const config = state?.config ?? DEFAULT_CONFIG;
  const activeName = alternativeLabel(config);

  // --- SHEET 1: 1_Parametros_Escenario ---
  const sheet1Rows = [
    {
      style: 2,
      height: 24,
      cells: [
        'PENSIONES LAB · PARÁMETROS DEL ESCENARIO (EDITABLE PARA IMPORTAR)',
        `Escenario activo: ${activeName}`,
        'Edita la columna C (Valor_Activo). Usa valores sin fórmulas en las hojas 1 y 2, guarda el Excel (.xlsx) y pulsa «Importar» en la consola.',
        '', '', '', ''
      ]
    },
    {
      style: 1,
      height: 22,
      cells: [
        'Clave_Tecnica',
        'Parametro',
        'Valor_Activo',
        'Valor_Espana_Hoy_2026',
        'Unidad',
        'Valores_Permitidos_o_Rango',
        'Explicacion'
      ]
    },
    ...EXCEL_PARAMETER_SCHEMA.filter(item => !config.automationSchedule || !['aiAutomationShare', 'robotAutomationShare', 'publicAdminAutomationShare'].includes(item.key)).map((item, idx) => ({
      style: idx === 0 ? 3 : 0,
      cells: [
        item.key,
        item.key === 'transitionTargetFunded' && isFundedTransition(config)
          ? 'Meta guardada para el mixto (0 a 1). Objetivo actual del 100 %' : item.label,
        { v: item.get(config, state), s: 3 },
        item.base,
        item.unit,
        item.range,
        item.desc
      ]
    }))
  ];


  if (config.automationSchedule) {
    for (const { title, text } of automationAssumptions(config)) {
      sheet1Rows.push({ cells: ['', title, text, '', '', '', 'Se edita en Automatización e IA o en Calendario. La copia íntegra conserva ambos modos.'] });
    }
  }
  // The whole scenario, versioned (A03): the cells above show only part of it, rounded.
  const full = fullScenarioCell(config, state?.selectedYear, state?.limits, state?.budgetPlan, state?.squeezePlan, preferences)
    ?? fullScenarioCell(config, state?.selectedYear, state?.limits, state?.budgetPlan, state?.squeezePlan);
  if (full) sheet1Rows.push({ cells: [FULL_SCENARIO_KEY, 'Copia íntegra del escenario (no editar)', full, '', 'JSON',
    `formato ${FULL_SCENARIO_FORMAT} · estado ${STATE_VERSION} · ${CALIBRATION_ID}`,
    'Lleva todos los ajustes, también los que no tienen celda, sin redondear. Al importar se parte de ella; las celdas de arriba y las filas de la hoja 2 que cambies mandan sobre ella.'] });

  // --- SHEET 2: 2_Medidas_Anuales_2027_2070 ---
  const sheet2Rows = [
    {
      style: 2,
      height: 24,
      cells: [
        'MEDIDAS POR AÑO (2027–2070) · RECORTES, RESCATES Y QUITAS (EDITABLE PARA IMPORTAR)',
        `Usa las marcas Medida_ de cada grupo. 1 activa la medida y admite ceros. Cambiar 1 a 0 la elimina. Para retirar un recorte desde este año pon Medida_Pagos a 1 y los recortes a 0. En altas sin marca, los ceros de plantilla de IVA y umbral del IRPF toman los valores de partida. En una nueva quita, si falta el plazo se usan ${debtRow.termYears} años. Sin marca, un cupón 0 toma el ${debtRow.nominalRate * 100} % inicial. Para fijar el 0 % pon Medida_Deuda a 1. En _Pct, 0,5 significa 0,5 %. En M elige cuánto IRPF marginal neto disponible va a pensiones. Si está en pausa, puedes cambiar el umbral en F3 y el destino en M3 sin reactivar el impuesto. En F3, 0 aplica el recargo desde el primer euro. En M3, 0 cancela el destino. Al reactivar en E3, deja F3 y M3 vacías para recuperar el umbral y el destino guardados o escribe tus valores, incluido 0. En una copia antigua, el blanco conserva la regla anterior y 0 activa el cálculo anual sin traspaso adicional. No borres filas.`,
        '', '', '', '', '', '', '', '', '', ''
      ]
    },
    {
      style: 1,
      height: 22,
      cells: [
        'Anio',
        'Recorte_Pension_Publica_Pct',
        'Recorte_Otros_Gastos_Pct',
        'Rescate_IVA_General_Pct',
        'Rescate_IRPF_Puntos_Extra_Pct',
        'Rescate_IRPF_Umbral_EUR',
        'Quita_Deuda_Pct',
        'Plazo_Bono_Reestructurado_Anios',
        'Cupon_Bono_Reestructurado_Pct',
        'Medida_Pagos',
        'Medida_Impuestos',
        'Medida_Deuda',
        'IRPF_Disponible_A_Pensiones_Pct'
      ]
    }
  ];

  sheet2Rows.push(...measureRows(config, false, {
    blankPausedIrpf: Boolean(full && state?.squeezePlan?.pausedIrpfPensionShare),
    blankIrpfThreshold: Boolean(full && pendingIrpfThreshold(state?.squeezePlan) != null)
  }));

  // --- SHEET 3: 3_Comparativa_Modelos ---
  const sheet3Rows = [
    {
      style: 2,
      height: 24,
      cells: [
        'COMPARATIVA CARA A CARA DE LOS MODELOS EN AÑOS CLAVE (2026, 2035, 2050, 2070)',
        '«Solo para comparar» indica la disponibilidad en la consola. El veredicto se calcula para todo el recorrido con los ajustes de cada sistema.',
        '', '', '', '', '', '', '', '', '', '', '', '', ''
      ]
    },
    {
      style: 1,
      height: 22,
      cells: [
        'Clave_Modelo',
        'Modelo',
        'Categoria',
        'Anio',
        'Pension_Mensual_EUR',
        'Tasa_Reemplazo_Pct',
        'Mochila_Jubilado_EUR',
        'Fondo_Pct_PIB',
        'Brecha_Pensiones_Pct_PIB',
        'Deuda_Bruta_Pct_PIB',
        'necesidades_brutas_financiacion_pct_pib [pct_PIB]',
        'Riesgo_Alto_Sostenido_Anio',
        'Rescate_Supuesto_Anio',
        'Impago_Supuesto_Anio',
        'Tipo_Transicion',
        'Veredicto_2026_2070',
        'Primera_Ruptura_Anio',
        'Causa_Primera_Ruptura',
        'Pension_Insuficiente_Anio',
        ...PENSION_SERIES.map(seriesHeading)
      ]
    }
  ];

  const orderedKeys = ['payg', 'ndc', 'progressive', 'mixedGradual', 'retro1985', 'funded', 'mixed'];
  const keyYears = [2026, 2035, 2050, 2070];
  for (const key of orderedKeys) {
    const entry = systems.find(s => s.key === key);
    if (!entry?.result?.years) continue;
    const { highYr, bailoutYr, defaultYr, riskByYear, headline, cause, breakYear, pensionYr } =
      evaluateResultMilestones(entry.result, entry.config ?? config);
    const context = seriesContext(entry.result);
    const immediate = key === 'funded' || key === 'mixed';
    const cat = immediate ? 'Solo para comparar' : 'Principal';
    const transition = immediate ? 'De golpe' : key === 'retro1985' ? 'Contrafactual desde 1985'
      : key === 'progressive' || key === 'mixedGradual' ? 'Gradual' : 'Sin transición al fondo';
    for (const yr of keyYears) {
      const pt = entry.result.years.find(row => row.year === yr);
      if (!pt) continue;
      const risk = riskByYear.get(yr) ?? null;
      sheet3Rows.push([
        key,
        entry.label,
        cat,
        yr,
        Math.round((pt.averagePensionAnnual ?? 0) / 12),
        Number(((pt.replacementRate ?? 0) * 100).toFixed(1)),
        backpack(pt),
        Number((pt.fundedAssetsGDP ?? 0).toFixed(1)),
        Number((pt.pensionGapGDP ?? 0).toFixed(2)),
        Number((pt.debtGDP ?? 0).toFixed(1)),
        risk?.vars?.grossFinancingNeeds == null ? '' : risk.vars.grossFinancingNeeds,
        highYr ?? 'Sin riesgo alto sostenido',
        bailoutYr ?? 'Sin rescate',
        defaultYr ?? 'Sin impago',
        transition, headline, breakYear, cause, pensionYr,
        ...PENSION_SERIES.map(item => seriesCell(item, pt, context))
      ]);
    }
  }

  // --- SHEET 4..9: Annual trajectories ---
  const primaryResult = activeResult
    || systems.find(s => s.key === activeSystemKey(config))?.result
    || systems[0]?.result;

  const sheets = [
    {
      name: '1_Parametros_Escenario',
      xml: buildWorksheetXml(sheet1Rows, { colWidths: [28, 44, 24, 22, 14, 38, 68], freezeTopRows: 2 })
    },
    {
      name: '2_Medidas_Anuales_2027_2070',
      xml: buildWorksheetXml(sheet2Rows, { colWidths: [10, 26, 24, 28, 20, 20, 18, 18, 22, 16, 20, 17, 36], freezeTopRows: 2 })
    },
    {
      name: '3_Comparativa_Modelos',
      xml: buildWorksheetXml(sheet3Rows, { colWidths: [16, 32, 22, 8, 18, 18, 20, 15, 20, 18, 22, 26, 22, 22,
          28, 36, 24, 36, 26, ...PENSION_SERIES.map(() => 36)], freezeTopRows: 2 })
    }
  ];

  if (primaryResult) {
    sheets.push({
      name: '4_Serie_Escenario_Activo',
      xml: buildWorksheetXml(buildAnnualSeriesRows(`Escenario Activo (${activeName})`, primaryResult, config), {
        colWidths: SERIES_SHEET_WIDTHS,
        freezeTopRows: 2
      })
    });
  }

  // Tab ids stay as they were; the titles use the systems' names, with no numbering.
  // Mixto con ahorro propio has a tab only when its entry was loaded (while it is the scenario).
  const coreTabs = [
    { key: 'payg', tab: '5_V1_Reparto_Actual', title: `${SYSTEM_INFO.payg.plain} (hoy)` },
    { key: 'ndc', tab: '6_V2_Cuentas_Nocionales', title: SYSTEM_INFO.ndc.plain },
    { key: 'progressive', tab: '7_V3_Mixto_Progresivo', title: null },
    { key: 'mixedGradual', tab: '7b_Mixto_Gradual', title: null },
    { key: 'retro1985', tab: '8_V4_Reforma_1985', title: null }
  ];
  for (const ct of coreTabs) {
    const sys = systems.find(s => s.key === ct.key);
    if (sys?.result) {
      const title = ct.title ?? `${alternativeLabel(sys.config ?? sys.result.config ?? config)} (${ct.key === 'retro1985' ? '1985-2070' : '2027'})`;
      sheets.push({
        name: ct.tab,
        xml: buildWorksheetXml(buildAnnualSeriesRows(title, sys.result, sys.config), {
          colWidths: SERIES_SHEET_WIDTHS,
          freezeTopRows: 2
        })
      });
    }
  }

  // Keep the active run when the caller provides only its result.
  const awards = systems.filter(s => s.result?.years);
  if (activeResult?.years && !awards.some(s => s.key === activeSystemKey(config))) {
    awards.unshift({ label: activeName, result: activeResult });
  }
  if (awards.length) {
    sheets.push({
      name: '9_Altas_y_mochilas',
      xml: buildWorksheetXml(awardRows(awards), { colWidths: [46, 10, 22, 24, 30, 25, 30, 43], freezeTopRows: 2 })
    });
  }

  // The variables of the long CSV (Exportar › Series anuales) and of the columns with [unidad] above.
  sheets.push({
    name: 'Diccionario',
    xml: buildWorksheetXml([
      { style: 2, height: 22, cells: ['DICCIONARIO DE VARIABLES', 'Las del CSV largo de series (Exportar › Series anuales) y las columnas con [unidad] de las series de este libro'] },
      { style: 1, height: 22, cells: ['Variable', 'Grupo', 'Nombre', 'Unidad', 'Significa', 'Definición'] },
      ...SERIES_VARIABLES.map(item => [item.id, item.group, item.name, SERIES_UNITS[item.unit].code, SERIES_UNITS[item.unit].text, item.definition])
    ], { colWidths: [34, 16, 44, 16, 36, 100], freezeTopRows: 2 })
  });

  // Where and when this book comes from, and how to cite it (docs/REVISION-EXPERTO-2026-11-08.md).
  // Last, so a book keeps its parameters and measures as sheets 1 and 2 for older readers.
  const stamp = exportStamp(config, { budgetPlan: state?.budgetPlan, squeezePlan: state?.squeezePlan, preferences });
  sheets.push({
    name: 'Acerca_de',
    xml: buildWorksheetXml([
      { style: 1, height: 22, cells: ['Campo', 'Valor'] },
      ['Aplicación', stamp.app],
      ['Identificador del escenario', stamp.scenarioId],
      ['Metodología del motor', stamp.methodology],
      ['Datos (calibración)', stamp.calibration],
      ['Fecha de la descarga', stamp.date],
      ['Escenario', stamp.scenario],
      ['Enlace al escenario', stamp.link ?? 'Demasiado largo para un enlace. Comparte el JSON de comparación para conservar las alternativas.'],
      ...(stamp.link ? [] : [['Código completo de comparación', stamp.fileCode]]),
      ['Cómo citar', stamp.cite],
      ['Aviso', stamp.caveat],
      ...(awards.length ? [
        ['Mochila_Jubilado_EUR', 'Capital medio de todas las altas contributivas del año, incluidas las de saldo cero. «9_Altas_y_mochilas» detalla los recuentos y las medias.'],
        ['Subgrupo de altas', 'Cohortes con entrada joven total o parcial, o sin ese dato, que se jubilan como máximo dos años antes de la edad de referencia de su generación o más tarde.'],
        ['Solo rendimiento', 'Estimación anual sobre el capital al alta con el tipo neto de jubilación de la cartera, con mínimo cero. Es una alternativa ilustrativa a la renta vitalicia.']
      ] : []),
      ['Hojas', 'Edita la hoja 1 (parámetros) o la 2 (medidas por año) y vuelve a importar el libro. Las demás son resultados; «Diccionario» explica las variables y sus unidades.']
    ], { colWidths: [24, 140], freezeTopRows: 1 })
  });

  return packageSheets(sheets);
}

export function experimentBook(tables) {
  return packageSheets(Object.entries(tables).map(([name,rows])=>({
    name,xml:buildWorksheetXml(rows,{colWidths:rows[0].map(()=>24)})
  })));
}

export function mergeTables(...groups) {
  const result=Object.create(null);
  for(const group of groups)for(const [name,rows] of Object.entries(group)){
    if(Object.hasOwn(result,name))throw Error('Hoja duplicada en el informe · '+name);
    result[name]=rows;
  }
  return result;
}

function packageSheets(sheets) {
  const seen=new Set();
  for(const {name} of sheets){
    const key=name.trim().toLowerCase();
    if(seen.has(key))throw Error('Hoja duplicada en el informe · '+name);
    seen.add(key);
  }
  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n  ')}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${sheets.map((s, i) => `<sheet name="${xmlEscape(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('\n    ')}
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n  ')}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const zipInputs = [
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: rootRelsXml },
    { name: 'xl/workbook.xml', data: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', data: workbookRelsXml },
    { name: 'xl/styles.xml', data: STYLES_XML },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: s.xml }))
  ];

  return buildZipArchive(zipInputs);
}

// --- XML Worksheet & SharedStrings Parser for Importing .xlsx ---
function decodeXmlEntities(str) {
  return String(str ?? '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

// Read the OOXML parts in the same way in the browser and in Node. Element
// prefixes are writer-specific. Match the exact opening/closing names, then
// use their local names. Keep only the open elements, never the whole tree.
function* xlsxElements(xml, root, source) {
  const invalid = () => new Error('No se puede leer ' + source + ' del Excel. Revisa el archivo antes de importar.');
  const stack = [];
  const tags = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w.:-]+)((?:[^<>"']|"[^"]*"|'[^']*')*)>/g;
  let start = 0, seen = false;
  for (const match of xml.matchAll(tags)) {
    const [tag, cdata, closing, qualified, rawAttrs] = match;
    const value = xml.slice(start, match.index);
    start = match.index + tag.length;
    if (value.includes('<') || (!stack.length && value.trim())) throw invalid();
    const current = stack.at(-1);
    if (current?.name === 't' || current?.name === 'v') current.text += decodeXmlEntities(value) + (cdata ?? '');
    if (!qualified) continue; // comment, processing instruction or CDATA
    if (!closing) {
      const name = qualified.split(':').at(-1);
      if (!current && (seen || name !== root)) throw invalid();
      seen = true;
      const attrs = Object.create(null);
      const rest = rawAttrs.replace(/\s+([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, (_, key, a, b) => {
        if (Object.hasOwn(attrs, key)) throw invalid();
        attrs[key] = decodeXmlEntities(a ?? b);
        return '';
      }).trim();
      if (rest && rest !== '/') throw invalid();
      stack.push({ qualified, name, attrs, text: '' });
      if (!rest) continue;
    }
    const node = stack.pop();
    if (node?.qualified !== qualified || (closing && rawAttrs.trim())) throw invalid();
    const parent = stack.at(-1);
    // Rich text may split a single string across several runs.
    if (parent && ['t', 'r', 'v', 'is'].includes(node.name)) parent.text += node.text;
    yield { node, parent };
  }
  if (!seen || stack.length || xml.slice(start).trim()) throw invalid();
}

function parseSharedStringsXml(xml) {
  const strings = [];
  if (xml == null) return strings;
  for (const { node, parent } of xlsxElements(xml, 'sst', 'la tabla de textos compartidos')) {
    if (node.name === 'si' && parent?.name === 'sst') strings.push(node.text);
  }
  return strings;
}

function parseWorksheetXmlToGrid(xml, sharedStrings, sheet) {
  const rows = [], seenRows = new Set();
  const source = sheet === 2 ? 'la hoja 2 de medidas' : 'la hoja 1 de parámetros';
  let nextRow = 1;
  // Both r attributes are optional. A sparse row may declare its number
  // on the first cell. Never use a conflicting or repeated address.
  function rowNumber(row, ref) {
    const value = row.attrs.r ?? row.inferred ?? ref?.[2] ?? nextRow;
    if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 1048576) {
      throw new Error(`Fila incorrecta en ${source} (${ref?.[0] ?? value}).`);
    }
    if (ref) row.inferred = Number(value);
    return Number(value);
  }
  for (const { node, parent } of xlsxElements(xml, 'worksheet', source)) {
    if (node.name === 'f' && parent?.name === 'c') parent.formula = true;
    if (node.name === 'row' && parent?.name === 'sheetData') {
      const index = rowNumber(node);
      if (seenRows.has(index)) throw new Error(`Fila ${index} repetida en ${source}.`);
      seenRows.add(index);
      nextRow = index + 1;
      if (node.legacyFormula && node.cells?.length === 2) throw node.legacyFormula;
      rows.push(node.cells ?? []);
    }
    if (node.name !== 'c' || parent?.name !== 'row') continue;
    const rowCells = parent.cells ??= [];
    const ref = node.attrs.r;
    const refMatch = /^([A-Z]{1,3})(\d+)$/i.exec(ref);
    if (ref != null && !refMatch) throw new Error(`Referencia de celda inválida en ${source} (${ref}).`);
    const index = rowNumber(parent, refMatch);
    const colIdx = refMatch ? colLettersToIndex(refMatch[1].toUpperCase()) : parent.nextColumn ?? 0;
    const cell = ref || colIndexToLetter(colIdx) + index;
    if (colIdx >= 16384) throw new Error(`Columna fuera de rango en ${source}, celda ${cell}.`);
    if (refMatch && Number(refMatch[2]) !== index) {
      throw new Error(`En ${source}, la celda ${cell} no corresponde a la fila ${index}.`);
    }
    if (seenRows.has(index) || Object.hasOwn(rowCells, colIdx)) {
      throw new Error(`En ${source}, la celda ${cell} o su fila están repetidas.`);
    }
    parent.nextColumn = colIdx + 1;
    // A cached value can be missing or stale, even on a shared formula.
    const input = sheet === 1 ? colIdx === 0 || colIdx === 2 : MEASURE_INPUT_COLUMNS.has(colIdx);
    if ((input || colIdx === 1) && node.formula) {
      const error = new Error('Hay una fórmula en la hoja ' + sheet + ', celda ' + cell + '. Recalcula la hoja, copia las entradas y usa «Pegado especial → Valores» antes de importar.');
      if (input) throw error;
      parent.legacyFormula = error;
    }
    const type = node.attrs.t;
    const raw = node.text.trim();
    if (type === 's') {
      const index = Number(raw);
      if (!/^\d+$/.test(raw) || !Object.hasOwn(sharedStrings, index)) {
        throw new Error('Falta el texto compartido de ' + source + ', celda ' + cell + '.');
      }
      rowCells[colIdx] = sharedStrings[index];
    } else if (type === 'inlineStr') rowCells[colIdx] = node.text;
    else if (type === 'str') rowCells[colIdx] = raw;
    else if (type === 'b') rowCells[colIdx] = raw === '1' || raw.toLowerCase() === 'true';
    else rowCells[colIdx] = raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : raw;
  }
  if (sheet === 2 && !rows.some(row => {
    const year = parseFlexNumber(row[0]);
    return Number.isInteger(year) && year > BASE_YEAR && year <= END_YEAR
      && row.some((value, col) => col !== 0 && MEASURE_INPUT_COLUMNS.has(col) && !blankCell(value));
  })) throw new Error('No se puede leer la hoja 2 de medidas. Falta un calendario con años y valores reconocibles.');
  return rows;
}

function parseFlexNumber(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const cleaned = String(raw ?? '').trim().replace(/\s+/g, '').replace(',', '.');
  const num = Number(cleaned);
  return cleaned !== '' && Number.isFinite(num) ? num : NaN;
}

// Read the first unquoted delimiter. Commas in a decimal, a quoted label
// or a JSON schedule must not create spurious columns. Stamps are kept in
// the original text for the series-link fallback, not parsed as data.
function parseCsvToGrid(text) {
  const rows = [];
  let row = [], field = '', sep = null, quoted = false, closed = false;
  const finishField = () => {
    row.push(field.trim());
    field = '';
    closed = false;
  };
  const error = 'Comillas incorrectas en el CSV o TSV. Encierra cada valor entre comillas dobles y duplica las comillas interiores.';
  const source = text.replace(/\r\n?/g, '\n') + '\n';
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (source[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; closed = true; }
      continue;
    }
    if (ch === '#' && !row.length && !closed && !field.trim()) {
      i = source.indexOf('\n', i);
      field = '';
      continue;
    }
    if (!sep && [',', ';', '\t'].includes(ch)) sep = ch;
    if (ch === '\n') {
      finishField();
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else if (ch === sep) finishField();
    else if (closed) {
      if (!/\s/.test(ch)) throw new Error(error);
    } else if (ch === '"' && !field.trim()) {
      quoted = true;
      field = '';
    } else field += ch;
  }
  if (quoted) throw new Error(error);

  // The two-column form and a table with Valor_Activo in C are distinct
  // layouts. Never take just the longer rows and ignore the shorter ones.
  const keys = new Set([FULL_SCENARIO_KEY, ...EXCEL_PARAMETER_SCHEMA.map(item => item.key)]);
  let width = null;
  const seen = new Set();
  for (const cells of rows) {
    const key = cells[0];
    const header = /^(?:clave(?:_tecnica)?|key)$/i.test(key);
    if (!header && !keys.has(key)) {
      if (keys.has(key.split(/[,;\t]/, 1)[0].trim())) throw new Error('El CSV o TSV mezcla separadores. Usa el mismo en todas las filas.');
      continue;
    }
    width ??= cells.length;
    if (cells.length !== width || width < 2 ||
        (sep === ',' && width === 3 && !header && !blankCell(cells[1]) && Number.isFinite(parseFlexNumber(cells[1])))) {
      throw new Error('Las columnas del CSV o TSV son ambiguas. Usa dos columnas (clave y valor) o el valor activo en la tercera. Con coma decimal, escribe "0,25" o separa las columnas con punto y coma.');
    }
    if (header) continue;
    if (seen.has(key)) throw new Error('La clave «' + key + '» está repetida en el CSV o TSV. Deja una sola fila por ajuste.');
    seen.add(key);
  }
  return width === 2 ? rows.map(([key, value]) => [key, '', value]) : rows;
}

const blankCell = raw => raw == null || String(raw).trim() === '';

// Build the year's index before touching any measure. A missing, invalid or
// duplicated year must not silently shorten the calendar (especially a return to 0).
function annualRowsByYear(rows, notes) {
  const valid = new Map();
  for (const row of rows) {
    if (!Array.isArray(row) || row.every(blankCell)) continue;
    const label = String(row[0] ?? '').trim();
    if (/^(?:MEDIDAS POR AÑO\b|Anio$|Año$)/i.test(label)) continue;
    const year = parseFlexNumber(label);
    if (!Number.isInteger(year) || year <= BASE_YEAR || year > END_YEAR) {
      notes.push(`Medidas · año ${label ? '«' + label + '»' : 'vacío'} fuera de ${BASE_YEAR + 1}–${END_YEAR}. Se omite la fila.`);
    } else if (valid.has(year)) {
      if (valid.get(year)) notes.push(`${year} · año repetido. Se ignoran sus filas y se mantienen las medidas de origen.`);
      valid.set(year, null);
    } else valid.set(year, row);
  }
  return valid;
}

function readMeasure(group, year, row, original, exported, notes, edits, full) {
  const { fields, label, flag, defaults } = group;
  const mark = blankCell(row[flag]) ? null : parseFlexNumber(row[flag]);
  if (mark !== null && mark !== 0 && mark !== 1) {
    notes.push(`${year} · marca de ${label} inválida. Usa 0 o 1. Se conserva la situación anterior.`);
    return original;
  }
  if (original && exported && mark === 0) {
    notes.push(`${year} · se elimina la medida de ${label} al cambiar su marca de 1 a 0.`);
    return null;
  }

  // Without a full copy the all-zero rows of an old template are not
  // instructions to erase the open scenario. A new measure can also start
  // with no flag when either of its first two cells is positive (old books).
  const hasValue = fields.slice(0, 2).some(({ col }) => parseFlexNumber(row[col]) > 0);
  const active = mark === 1 || hasValue || Boolean(original && exported);
  const measure = { year, ...(original ?? defaults) };
  // Only the workbook's own 2027 plan can supply the missing bracket or
  // accept an edit to a paused destination without activating a tax row.
  const sourcePlan = year === 2027 && group.key === 'fiscalRescues' && !original ? full?.squeezePlan : null;
  const pending = pendingIrpfThreshold(sourcePlan);
  if (pending != null) measure.irpfThreshold = pending;
  const assumed = new Set(!original && active ? fields.filter(f => defaults[f.key] > 0) : []);
  for (const field of fields) {
    const { col, key, name, cap, unit, scale } = field;
    const raw = row[col];
    // Older books have no M column. An empty destination preserves the stored rule.
    if (key === 'irpfPensionShare' && row.length <= col) continue;
    if (original && exported && sameCell(raw, exported[col])) continue;
    if (blankCell(raw)) {
      if (original && exported) notes.push(`${year} · ${name} en blanco. Se conserva el valor de origen.`);
      continue;
    }
    const value = parseFlexNumber(raw);
    if (!Number.isFinite(value) || value < 0 || (key === 'termYears' && value > 0 && !Number.isInteger(value))) {
      notes.push(`${year} · ${name} inválido. Se ignora esa celda.`);
      continue;
    }
    // Older books wrote a padding zero in F3. Only a cell exported blank
    // distinguishes a typed zero from that padding.
    const typedThreshold = key === 'irpfThreshold' && pending != null && full.blankIrpfThreshold;
    if (!active) {
      if (pending != null && (key === 'irpfPensionShare' || (key === 'irpfThreshold' && (value > 0 || typedThreshold)))) {
        if (value > cap) notes.push(`${year} · ${name}: ${value} ${unit} queda en ${cap} ${unit}`);
        edits[key === 'irpfThreshold' ? 'pausedThreshold' : 'pausedShare'] = Math.min(value, cap) / scale;
      } else if (value > 0) notes.push(`${year} · ${name} sin una medida de ${label} activa. Se ignora esa celda.`);
      continue;
    }
    // In a new unmarked row the template's zero is padding. Marking the
    // group explicitly keeps a deliberate zero, including a zero coupon.
    if (!original && mark !== 1 && value === 0 && defaults[key] > 0 && !typedThreshold) continue;
    if (key === 'termYears' && value === 0) {
      if (original) notes.push(`${year} · el plazo no puede ser cero. Se conserva el plazo de origen.`);
      continue;
    }
    if (value > cap) notes.push(`${year} · ${name}: ${value} ${unit} queda en ${cap} ${unit}`);
    const n = Math.min(value, cap);
    if (year === 2027 && key === 'irpfPensionShare') edits.destination = true;
    measure[key] = n / scale;
    assumed.delete(field);
  }
  if (assumed.size) {
    const values = [...assumed].map(f => `${f.name} ${(measure[f.key] * f.scale).toLocaleString('es-ES')} ${f.unit}`);
    const zero = mark !== 1 && [...assumed].some(f => f.key === 'nominalRate')
      ? ' Para fijar un cupón del 0 %, escribe 0 y pon Medida_Deuda a 1.' : '';
    notes.push(`${year} · Valores de Calendario aplicados a ${label} · ${values.join(', ')}.${zero}`);
  }
  if (group.key === 'paymentAdjustments' && !measure.otherSpendingCut) delete measure.routeSavings;
  return active ? measure : original;
}

function applyAnnualMeasures(rows, next, full, notes) {
  const indexed = annualRowsByYear(rows, notes);
  const written = full ? new Map(measureRows(next, !full.rawInputs, full).map(row => [row[0], row])) : null;
  const edits = { count: 0, destination: false };
  for (const group of MEASURE_GROUPS) {
    const calendar = new Map((next[group.key] ?? []).map(item => [item.year, item]));
    for (const year of calendar.keys()) {
      if (!indexed.has(year)) notes.push(`${year} · falta la fila. Se conserva la medida de ${group.label} de origen.`);
    }
    for (const [year, row] of indexed) {
      if (!row) continue;
      const original = calendar.get(year);
      const change = readMeasure(group, year, row, original, written?.get(year), notes, edits, full);
      if (change === original) continue;
      if (change && original && Object.keys(change).every(k => change[k] === original[k])) continue;
      if (full) edits.count++;
      if (change) calendar.set(year, change);
      else calendar.delete(year);
    }
    next[group.key] = [...calendar.values()].sort((a, b) => a.year - b.year);
  }
  return edits;
}

// Start from the chosen template, keeping all settings outside its scope.
// Compare cells against the original export, not against the new template.
const staticPreset = system => ({ system, retro1985: 0, transitionMode: 'none', capitalizationStyle: 'balanced-standard' });
const PRESET_PATCHES = new Map([
  ['reparto_actual', staticPreset('payg')], ['cuentas_nocionales', staticPreset('ndc')],
  ['capitalizacion_de_golpe', staticPreset('funded')], ['mixto_de_golpe', staticPreset('mixed')],
  ['mixto_progresivo_2027', FLAGSHIP_PROGRESSIVE], ['mixto_gradual', MIXED_GRADUAL],
  ['reforma_1985', FLAGSHIP_RETRO_1985]
]);

function applyImportedGrids(paramRows, annualMeasureRows, currentConfig, currentLimits, currentBudgetPlan, currentSqueezePlan) {
  // What the import changed on the way in, said to the reader (8/11/2026): a value out of range or not allowed.
  const notes = [];
  const noteClamp = (spec, n) => {
    const clamped = Math.max(spec.min, Math.min(spec.max, n));
    if (clamped !== n) notes.push(`${spec.label}: ${n} queda en ${clamped}, el límite permitido`);
    return clamped;
  };
  // A03: with the file's own full copy, start from it, not from the scenario open here.
  const fullRow = paramRows.find(row => Array.isArray(row) && String(row[0] ?? '').trim() === FULL_SCENARIO_KEY);
  const full = fullRow ? readFullScenarioCell(fullRow[2], currentLimits, notes) : null;
  // Never construct a hybrid from a failed full copy and the reader's open scenario.
  if (fullRow && !full) throw new Error('La copia completa del archivo es de otra versión o calibración, o está dañada. El escenario abierto sigue intacto.');
  // PL-4.0: a file of Demarquía is not opened as something else; the file itself keeps it whole.
  if (full?.demarquia) throw new Error('es de un escenario con Demarquía, que ya no forma parte de Pensiones Lab. No se importa: ábrelo en Demarquía Lab. El fichero sigue intacto.');
  const base = full?.config ?? currentConfig;
  const baseState = { config: base, selectedYear: full?.selectedYear ?? null };
  const next = { ...base };
  let selectedYear = full?.selectedYear ?? null;
  let manual = false;
  let edits = 0;
  const schemaMap = new Map(EXCEL_PARAMETER_SCHEMA.map(item => [item.key, item]));
  const rawKv = new Map();

  for (const row of paramRows) {
    if (!Array.isArray(row) || row.length < 3) continue;
    const key = String(row[0] ?? '').trim();
    const rawVal = row[2]; // Col C = Valor_Activo
    if (!schemaMap.has(key) || rawVal === undefined || rawVal === null || String(rawVal).trim() === '') continue;
    rawKv.set(key, rawVal);
  }

  // Legacy two-column workbooks only. A blank C must not turn a label in B into a value.
  if (rawKv.size === 0) {
    for (const row of paramRows) {
      if (!Array.isArray(row) || row.length !== 2) continue;
      const key = String(row[0] ?? '').trim();
      const rawVal = row[1];
      if (!schemaMap.has(key) || rawVal === undefined || rawVal === null || String(rawVal).trim() === '') continue;
      rawKv.set(key, rawVal);
    }
  }

  const requested = String(rawKv.get('preset_modelo') ?? '').trim().toLowerCase();
  // Before 4.2.18 a funded transition was exported with the mixed preset.
  // An unchanged label in an older book must never be treated as an edit.
  const writtenPreset = full?.legacyFundedPreset ? 'mixto_progresivo_2027' : EXCEL_PARAMETER_SCHEMA[0].get(base);
  const switchPreset = requested && requested !== 'personalizado' && requested !== writtenPreset;
  const preset = switchPreset ? PRESET_PATCHES.get(requested) : null;
  if (preset) {
    Object.assign(next, preset);
    if (preset.mix) next.mix = { ...preset.mix };
  } else if (switchPreset) {
    notes.push(`Plantilla desconocida «${requested}». Se conserva el modelo de partida y se revisan las demás celdas.`);
  }

  for (const [key, rawVal] of rawKv.entries()) {
    const spec = schemaMap.get(key);
    if (!spec) continue;
    // A cell that still holds what the export wrote leaves the full copy's exact value.
    const sheetValue = key === 'automationRegime' ? sheetRegime(String(rawVal).trim()) : rawVal;
    if (full && !(spec.type === 'selectedYear' && full.selectedYear === null)) {
      const value = key === 'preset_modelo' ? writtenPreset : spec.get(base, baseState);
      const written = !full.rawInputs && spec.legacyDigits ? Number(value.toFixed(spec.legacyDigits)) : value;
      if (sameCell(sheetValue, written, !full.rawInputs)) continue;
    }
    if (full) edits++;
    if (key === 'preset_modelo') continue;
    if (spec.type === 'selectedYear') {
      const yr = Math.round(parseFlexNumber(rawVal));
      if (Number.isInteger(yr) && yr >= BASE_YEAR && yr <= END_YEAR) selectedYear = yr;
      else notes.push(`${spec.label}: «${rawVal}» no es un año entre ${BASE_YEAR} y ${END_YEAR}, se deja como estaba`);
      continue;
    }
    if (spec.type === 'schedule') {
      try { next[key] = JSON.parse(String(rawVal)); }
      catch { throw new Error('La senda de automatización de la hoja debe contener JSON válido.'); }
      continue;
    }
    if (spec.type === 'enum') {
      const strVal = String(sheetValue).trim();
      if (!spec.allowed.includes(strVal)) {
        notes.push(`${spec.label} · «${rawVal}» no es un valor permitido. Se mantiene «${spec.get(next)}».`);
      } else if (preset && ((key === 'system' && strVal !== preset.system)
          || (key === 'transitionMode' && strVal !== preset.transitionMode
            && (preset.transitionMode === 'none' || activeSystemKey({ ...next, transitionMode: strVal }) !== activeSystemKey(preset))))) {
        notes.push(`${spec.label} · «${strVal}» es incompatible con la plantilla ${requested}. Se conserva «${preset[key]}». Para editar libremente elige personalizado.`);
      } else next[key] = key === 'automationRegime' ? configRegime(strVal) : strVal;
      continue;
    }
    if (spec.type === 'int') {
      const n = Math.round(parseFlexNumber(rawVal));
      if (Number.isInteger(n)) next[key] = noteClamp(spec, n);
      else notes.push(`${spec.label}: «${rawVal}» no es un número, se deja como estaba`);
      continue;
    }
    if (spec.type === 'float') {
      const n = parseFlexNumber(rawVal);
      if (Number.isFinite(n)) {
        next[key] = noteClamp(spec, n);
        if (key === 'pensionBudgetShare') manual = true;
      } else notes.push(`${spec.label}: «${rawVal}» no es un número, se deja como estaba`);
    }
  }

  // A missing sheet with a full copy must preserve the calendar and warn too.
  const annual = full || annualMeasureRows.length ? applyAnnualMeasures(annualMeasureRows, next, full, notes) : null;
  const prior = full ? full.squeezePlan : currentSqueezePlan;
  let retained = prior;
  if (annual?.pausedThreshold != null && annual.pausedThreshold !== prior?.irpfThreshold) {
    retained = { ...retained, irpfThreshold: annual.pausedThreshold };
  }
  if (annual?.pausedShare > 0 && annual.pausedShare !== prior?.pausedIrpfPensionShare) {
    retained = { ...retained, pausedIrpfPensionShare: annual.pausedShare };
  } else retained = planForDestination(retained, annual?.destination || annual?.pausedShare === 0);
  // F3 and M3 jointly edit one pending measure without creating a tax row.
  if (annual) edits += annual.count || Number(retained !== prior);
  const checked = resumeIrpf(validateConfig(next), retained, notes);
  // A workbook starts from its own snapshot, even if it has no budget plan.
  // CSV and older sheets edit the open scenario. Only an edited share is manual.
  const { config: validated, budgetPlan } = full && !edits ? full
    : budgetAfterEdit(base, checked, full ? full.budgetPlan : currentBudgetPlan, manual);
  // Common cells apply to every alternative. Only a change of identity displaces a recipe.
  const preferences = full?.preferences && rememberSystem(full.preferences, full.config, systemChoice(validated), null);
  return {
    ...(preferences ? { preferences } : {}),
    ...squeezeFields(validated, retained, null, base),
    ...(budgetPlan ? { budgetPlan } : {}),
    config: validated,
    selectedYear,
    limits: full?.limits ?? null,
    modelName: scenarioSystemName(validated),
    importedKeysCount: rawKv.size,
    notes,
    // complete: the file's full copy was the base; edits: cells and measure groups changed on it.
    complete: Boolean(full),
    edits,
    notice: !full ? 'El archivo no lleva copia completa del escenario. Se han leído solo sus celdas, y lo que no tiene celda se toma del escenario abierto.'
      : full.limits ? null : 'La copia interna no incluye límites. Se conservan los del escenario abierto.'
  };
}

// An explicit breakdown must agree with the effective values. A retained one
// (a patch or an edited workbook) survives only while its outputs still match.
function squeezeFields(config, prior, file, previousConfig = config) {
  const squeezePlan = file && Object.hasOwn(file, 'squeezePlan')
    ? checkedSqueezePlan(config, file.squeezePlan) : squeezeAfterEdit(config, prior, previousConfig);
  return squeezePlan ? { squeezePlan } : {};
}

// A destination chosen in the file, including zero, takes precedence over
// the pause. The other tax controls are checked independently after the edit.
function planForDestination(plan, explicit) {
  if (!explicit || !plan?.pausedIrpfPensionShare) return plan;
  const { pausedIrpfPensionShare, ...rest } = plan;
  return rest.irpfThreshold != null ? rest : null;
}

function patchPlan(file, values, prior) {
  if (Object.hasOwn(file, 'squeezePlan')) return null;
  const row = Array.isArray(values.fiscalRescues) && values.fiscalRescues.find(r => r?.year === 2027);
  return planForDestination(prior, row && Object.hasOwn(row, 'irpfPensionShare'));
}

// Only after validation, and only on a partial edit. The workbook's own
// snapshot is the source of a pause, never another scenario open in the tab.
function resumeIrpf(config, plan, notes) {
  const share = plan?.pausedIrpfPensionShare;
  if (!share || !config.fiscalRescues.some(r => r.year === 2027 && r.irpfExtraPoints > 0)) return config;
  notes.push(`2027 · Se reactiva el IRPF con el destino en pausa del ${(share * 100).toLocaleString('es-ES', { maximumSignificantDigits: 12 })} % para pensiones.`);
  return { ...config, fiscalRescues: config.fiscalRescues.map(r => r.year === 2027 ? { ...r, irpfPensionShare: share } : r) };
}

// A partial JSON can explicitly request an annual transfer. Reuse Partidas'
// toggle so the calendar, the permanent share and the saved plan agree.
function applyJsonPatch(base, plan, values, notes, squeezePlan, file) {
  let config = resumeIrpf(validateConfig({ ...base, ...values }), squeezePlan, notes);
  const manual = Object.hasOwn(values, 'pensionBudgetShare');
  const transfer = values.paymentAdjustments?.some(row => row.routeSavings);
  if (transfer && manual) {
    notes.push('El archivo pide pasar el ahorro a pensiones y también fija un porcentaje manual. Se usará el porcentaje manual y se desactivará el traspaso anual.');
    config = { ...config, paymentAdjustments: routeCalendar(config.paymentAdjustments, false) };
  }
  if (transfer && !manual && values.paymentAdjustments.some(row => row.routeSavings && !row.otherSpendingCut)) {
    throw new Error('Solo se puede transferir el ahorro de un año con recorte de otros gastos.');
  }
  // Stamped and loose patches have the same contract. A supplied plan (even
  // null) replaces the old one. Both readers validate it against the result.
  const supplied = Object.hasOwn(file, 'budgetPlan');
  const edited = budgetAfterEdit(base, config, supplied ? null : plan, manual);
  if (supplied) return { config: edited.config, budgetPlan: file.budgetPlan };
  // A remaining marked row never changes a per-year rule into a common one.
  if (!transfer || manual || routesByYear(base, plan)) return edited;
  const { paymentAdjustments, pensionBudgetShare, budgetPlan } =
    departmentsPatch(edited.config, null, null, true, edited.budgetPlan);
  const mixed = values.paymentAdjustments.some(row => !row.routeSavings && row.otherSpendingCut);
  if (mixed) notes.push('Se conserva el destino de cada recorte por año. La casilla de Partidas permite elegir un destino común.');
  return { config: { ...edited.config, paymentAdjustments: mixed ? config.paymentAdjustments : paymentAdjustments, pensionBudgetShare },
    budgetPlan: mixed ? { ...budgetPlan, perYear: true, route: false } : budgetPlan };
}

// A loose file can list every input without being a backup. Its exact fiscal
// calendar and assigned share take precedence over a local budget breakdown.
// Do not treat an unchanged percentage in that list as a new manual decision.
function retainedBudgetPlan(config, prior, notes) {
  try { return checkedBudgetPlan(config, prior); }
  catch {
    // A different aggregate cut can invalidate only the departmental split.
    if (prior?.cuts) {
      const { cuts, unassignedCut, ...remaining } = prior;
      try {
        const kept = checkedBudgetPlan(config, remaining);
        notes.push('El reparto del recorte por partidas ya no coincide con el total del archivo. Se descarta el desglose y se conserva el destino del ahorro.');
        return kept;
      } catch { /* The assignment itself also changed. */ }
    }
    notes.push('El plan de Partidas del Estado es incompatible con los ajustes del archivo. Se descarta el plan anterior y se respetan el porcentaje y el calendario del archivo.');
    return null;
  }
}

// Stamped backups expect both fields. A loose patch only replaces what it declares.
function jsonContext(parsed, currentLimits, notes, stamped) {
  const selectedYear = Number.isInteger(parsed?.selectedYear) && parsed.selectedYear >= BASE_YEAR && parsed.selectedYear <= END_YEAR ? parsed.selectedYear : null;
  if (parsed.selectedYear != null && selectedYear === null) notes.push('Año fuera del intervalo permitido. Se conserva el año consultado.');
  if (parsed.selectedYear == null && (stamped || Object.hasOwn(parsed, 'selectedYear'))) notes.push('Falta el año de la copia. Se conserva el año consultado.');
  const hasLimits = parsed.limits != null;
  if (!hasLimits && (stamped || Object.hasOwn(parsed, 'limits'))) notes.push('Faltan los límites de la copia. Se conservan los del escenario abierto.');
  if (hasLimits && (typeof parsed.limits !== 'object' || Array.isArray(parsed.limits))) throw new Error('Los límites del archivo no son válidos.');
  const partialLimits = hasLimits && Object.keys(DEFAULT_LIMITS).some(key => !Object.hasOwn(parsed.limits, key));
  if (partialLimits) notes.push('Faltan límites en la copia. Se conservan los que no figuran en ella.');
  const limits = hasLimits ? validateLimits({ ...currentLimits, ...parsed.limits }) : null;
  return { selectedYear, limits };
}

/** A complete snapshot restores its own assignment. A patch uses the same budget rule as a console edit. */
export async function parseImportedModelFile(uint8OrBuffer, filename = '', currentConfig = DEFAULT_CONFIG, currentLimits = DEFAULT_LIMITS, currentBudgetPlan = null, currentSqueezePlan = null) {
  const bytes = uint8OrBuffer instanceof Uint8Array
    ? uint8OrBuffer
    : new Uint8Array(uint8OrBuffer);
  const lower = String(filename).toLowerCase();

  // Check if ZIP (.xlsx) by magic header PK\x03\x04
  const isZip = bytes.length >= 4 &&
    bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;

  if (isZip || lower.endsWith('.xlsx')) {
    const entries = await extractZipTextEntries(bytes);
    const sharedStrings = parseSharedStringsXml(entries.get('xl/sharedStrings.xml'));
    const named = sheetFilesByName(entries);
    const sheet1Xml = entries.get(named.params ?? 'xl/worksheets/sheet1.xml');
    if (!sheet1Xml) {
      throw new Error('El archivo .xlsx no contiene la hoja 1 de parámetros (xl/worksheets/sheet1.xml).');
    }
    const sheet1Grid = parseWorksheetXmlToGrid(sheet1Xml, sharedStrings, 1);
    // Check both the full copy and editable keys before selecting a first or last
    // value. Even an unedited duplicate can otherwise mask the changed cell.
    const known = new Set([FULL_SCENARIO_KEY, ...EXCEL_PARAMETER_SCHEMA.map(item => item.key)]);
    const seen = new Set();
    for (const row of sheet1Grid) {
      const key = String(row[0] ?? '').trim();
      if (!known.has(key)) continue;
      if (seen.has(key)) throw new Error('La clave «' + key + '» está repetida en la hoja 1. Deja una sola fila por ajuste.');
      seen.add(key);
    }
    const sheet2Xml = entries.get(named.measures ?? 'xl/worksheets/sheet2.xml');
    if (named.measures && sheet2Xml == null) throw new Error('Falta la hoja 2 de medidas indicada en el índice del Excel.');
    const sheet2Grid = sheet2Xml != null ? parseWorksheetXmlToGrid(sheet2Xml, sharedStrings, 2) : [];
    const result = applyImportedGrids(sheet1Grid, sheet2Grid, currentConfig, currentLimits, currentBudgetPlan, currentSqueezePlan);
    if (result.importedKeysCount === 0) {
      throw new Error('No se encontraron parámetros reconocidos en la Hoja 1 del archivo Excel (.xlsx).');
    }
    return result;
  }

  const text = utf8Decoder.decode(bytes).trim();
  if (lower.endsWith('.json') || text.startsWith('{')) {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('El escenario JSON no es un objeto válido.');
    // Validate the version and calibration before interpreting a complete copy or a patch.
    if (['kind', 'version', 'calibration', 'stateVersion'].some(k => Object.hasOwn(parsed, k))) {
      const comparison = parsed.kind === 'pensiones-lab-comparacion';
      checkScenarioStamp(comparison ? { ...parsed, kind: 'pensiones-lab-escenario' } : parsed);
      if (!parsed.config || typeof parsed.config !== 'object' || Array.isArray(parsed.config) || !Object.keys(parsed.config).length) throw new Error('no trae la configuración del escenario.');
      // PL-4.0: a file of Demarquía is not opened as something else; the file itself keeps it whole.
      if (carriesDemarquia(parsed.config)) throw new Error('es de un escenario con Demarquía, que ya no forma parte de Pensiones Lab. No se importa: ábrelo en Demarquía Lab. El fichero sigue intacto.');
      const full = hasFullConfig(parsed.config, parsed.version);
      if (!full && parsed.version < 48) {
        throw new Error('La copia antigua está incompleta. Recupera el JSON original o importa los ajustes sueltos en un archivo sin versión.');
      }
      // A partial copy supplies only its own values. Migrating a full set of defaults
      // here would silently change the system, the legacy calendar and the user's measures.
      const values = configForStateVersion(parsed.config, parsed.version, { snapshot: full });
      const notes = [];
      const prior = full ? null : patchPlan(parsed, values, currentSqueezePlan);
      const { config: validated, budgetPlan } = full
        ? { config: validateConfig(values), budgetPlan: parsed.budgetPlan }
        : applyJsonPatch(currentConfig, currentBudgetPlan, values, notes, prior, parsed);
      if (parsed.version < 48) notes.push('Esta copia es anterior a la versión 4.0. Revisa los ajustes que recupera la migración antes de sustituir tu escenario.');
      const { selectedYear, limits } = jsonContext(parsed, currentLimits, notes, true);
      let preferences;
      if (comparison) {
        if (!full || !selectedYear || !limits || notes.length || parsed.version < 54)
          throw new Error('La comparación está incompleta. Revisa los ajustes, el año y los límites.');
        try { preferences = checkedAlternatives(parsed.preferences, validated, validateConfig, parsed.version); }
        catch { throw new Error('Las alternativas de la comparación no son válidas.'); }
      }
      return { config: validated, selectedYear, limits, modelName: scenarioSystemName(validated),
        ...(comparison ? { preferences } : {}),
        ...(budgetPlan != null ? { budgetPlan: checkedBudgetPlan(validated, budgetPlan) } : {}),
        ...squeezeFields(validated, prior, parsed, currentConfig),
        importedKeysCount: Object.keys(parsed.config).length, complete: full, edits: 0, notes,
        notice: full ? null : 'Este JSON lleva versión pero está incompleto. Solo se aplicarán los ajustes incluidos. Los demás conservarán el valor del escenario abierto.' };
    }
    const notes = [];
    const { selectedYear, limits } = jsonContext(parsed, currentLimits, notes, false);
    const cfgInput = Object.hasOwn(parsed, 'config') ? parsed.config
      : Object.fromEntries(Object.entries(parsed).filter(([key]) => !['limits', 'selectedYear', 'budgetPlan', 'squeezePlan'].includes(key)));
    if (!cfgInput || typeof cfgInput !== 'object' || Array.isArray(cfgInput)) throw new Error('La configuración del escenario no es válida.');
    // Unstamped full exports can predate the historical field or spending response.
    const previousVersion = !Object.hasOwn(cfgInput, 'retroOtherSpendingCut') ? 50
      : !Object.hasOwn(cfgInput, 'spendingAdaptation') ? 51
      : !Object.hasOwn(cfgInput, 'independentAnnuity') && !Object.hasOwn(cfgInput, 'annuityRate') ? 52 : hasFullConfig(cfgInput, 54) ? 54 : 53;
    const previousSnapshot = !Object.keys(previousVersion === 54 ? newDefaults : fundRanges).some(k => Object.hasOwn(cfgInput, k)) && hasFullConfig(cfgInput, previousVersion);
    const full = previousSnapshot || hasFullConfig(cfgInput, STATE_VERSION);
    const prior = full ? currentSqueezePlan : patchPlan(parsed, cfgInput, currentSqueezePlan);
    const { config: validated, budgetPlan: editedPlan } = full
      ? { config: validateConfig(previousSnapshot ? configForStateVersion(cfgInput, previousVersion) : cfgInput), budgetPlan: parsed.budgetPlan }
      : applyJsonPatch(currentConfig, currentBudgetPlan, cfgInput, notes, prior, parsed);
    const budgetPlan = full && !Object.hasOwn(parsed, 'budgetPlan')
      ? retainedBudgetPlan(validated, currentBudgetPlan, notes) : checkedBudgetPlan(validated, editedPlan);
    const { squeezePlan } = squeezeFields(validated, prior, parsed, currentConfig);
    if (!Object.hasOwn(parsed, 'squeezePlan') && currentSqueezePlan) {
      if (currentSqueezePlan.mode && !squeezePlan?.mode) notes.push('Los impuestos del archivo son incompatibles con el desglose de «Ricos y empresas». Se descarta ese desglose.');
      if (currentSqueezePlan.pausedIrpfPensionShare && !squeezePlan?.pausedIrpfPensionShare
          && (full || !prior?.pausedIrpfPensionShare)) notes.push('El IRPF del archivo sustituye el destino que estaba en pausa.');
    }
    return {
      config: validated, notes,
      ...(budgetPlan ? { budgetPlan } : {}),
      selectedYear, limits,
      modelName: scenarioSystemName(validated),
      ...(squeezePlan ? { squeezePlan } : {}),
      importedKeysCount: Object.keys(cfgInput).length,
      complete: false,
      edits: 0,
      notice: 'Es un archivo de cambios sueltos. Se conservan los ajustes omitidos del escenario abierto que sean compatibles con el archivo.'
    };
  }

  // Otherwise parse as CSV/TSV
  const csvGrid = parseCsvToGrid(text);
  const result = applyImportedGrids(csvGrid, [], currentConfig, currentLimits, currentBudgetPlan, currentSqueezePlan);
  if (result.importedKeysCount === 0) {
    // A CSV carries #escenario= in a link or, for a long scenario, as a file code without a URL.
    const linked = decodeScenarioHash(text, DEFAULT_CONFIG, validateConfig, { fromFile: true });
    if (linked?.rejected) throw new Error(linked.rejected);
    if (linked?.config) return { ...(linked.preferences ? { preferences: linked.preferences } : {}), config: linked.config, ...squeezeFields(linked.config, linked.squeezePlan), budgetPlan: linked.budgetPlan ?? null, selectedYear: null, modelName: scenarioSystemName(linked.config), importedKeysCount: Object.keys(linked.diff).length, complete: false, edits: 0 };
    // Its header without #escenario= is the scenario of today's rules (the console was index.html until 1.78).
    if (/^# Escenario: (?!.*#escenario=)\S*(?:index|consola)\.html\s*$/m.test(text)) {
      // 3.0-a1: exported before the 3.0 (its first line says the version), the start was Spain's stagnation, and stays so.
      const major = Number(/^# Pensiones Lab (\d+)\./m.exec(text)?.[1]);
      if (major < 3) {
        const config = validateConfig({ ...DEFAULT_CONFIG, ...linkSettingsForStateVersion({}, 43) });
        return { config, selectedYear: null, modelName: scenarioSystemName(config), importedKeysCount: 0, complete: true, edits: 0,
          notice: 'Este archivo es anterior a la versión 3.0. Conserva el mundo con que se exportó: el estancamiento español.' };
      }
      return { config: validateConfig({ ...DEFAULT_CONFIG }), selectedYear: null, modelName: scenarioSystemName(DEFAULT_CONFIG), importedKeysCount: 0, complete: true, edits: 0 };
    }
    throw new Error('No se encontraron claves de parámetros válidas en el archivo CSV.');
  }
  return result;
}

export function triggerBlobDownload(bytes, filename, mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// The site's Excel buttons (toast, export and import of the open scenario) were left out: the console
// calls buildModelsXlsxBytes and parseImportedModelFile itself (src/pages/consola.js, docs/DECISIONES.md).
