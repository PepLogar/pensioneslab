// A chart as a standalone SVG string: every style inline, so the exported file looks the same in a browser,
// Inkscape or Illustrator. Lines by system (colour) and variable (dash), axes with round ticks, a legend,
// and the stamp (version, methodology, data, date, scenario) at the foot. Pure: no DOM.
import { num as formatNum } from '../shared/number-format.js';

// Allocate from the selected systems and variables, never from their positions
// in the library. Keep the original Okabe–Ito colours and first ten dashes.
export const PALETTE = ['#000000', '#E69F00', '#56B4E9', '#009E73', '#D55E00', '#0072B2', '#CC79A7', '#8C6D1F', '#7F3C8D', '#11A579', '#E73F74', '#3969AC', '#80BA5A', '#A5AA99'];
export const DASHES = ['', '7 4', '2 3', '10 3 2 3', '4 4', '14 4', '2 3 2 7', '9 3 2 3 2 3', '4 2 9 2', '1 5'];

// Beyond the initial set choose darker colours around the colour wheel.
// All three components stay within 22..166. Hex also works in SVG 1.1.
function extraColour(i) {
  const phase = i * 2.39996323;
  return '#' + [0, 1, 2].map(n => Math.round(94 + 72 * Math.cos(phase + n * 2 * Math.PI / 3))
    .toString(16).padStart(2, '0')).join('');
}

// Three short strokes with a longer final gap. The 64 combinations fit a
// 26 px legend sample, covering even the largest group of annual amounts.
function extraDash(i) {
  return [1 + 2 * (i % 4), 1, 1 + 2 * (Math.floor(i / 4) % 4), 1, 1 + 2 * Math.floor(i / 16), 3].join(' ');
}

export function chartStyles(systems, variables) {
  const colours = new Map(systems.map((id, i) => [id, PALETTE[i] ?? extraColour(i - PALETTE.length)]));
  const dashes = new Map(variables.map((id, i) => [id, DASHES[i] ?? extraDash(i - DASHES.length)]));
  const count = systems.length * variables.length;
  const dense = count >= 16 || systems.length > PALETTE.length || variables.length > DASHES.length;
  const warning = dense ? count + ' series seleccionadas. Algunos colores o trazos pueden parecerse.' : '';
  return { colours, dashes, warning };
}

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// The real minus sign (−) and the comma, as everywhere (src/shared/number-format.js).
const fmt = (v, digits) => formatNum(v, digits, { fixed: true });

// Standalone SVG also renders outside the browser. Wrap at words, or inside
// very long names by Unicode code point. Give longer strings an explicit
// drawing width so a substitute font cannot overflow the next legend cell.
function textRows(text, width, size) {
  const max = Math.max(1, Math.floor(width / (size * .6)));
  const chars = Array.from(String(text ?? ''));
  const rows = [];
  while (chars.length > max) {
    const boundary = chars.lastIndexOf(' ', max);
    rows.push(chars.splice(0, boundary > 0 ? boundary : max).join(''));
    if (chars[0] === ' ') chars.shift();
  }
  rows.push(chars.join(''));
  return rows;
}

function caption(text, x, y, width, size, colour, bold = false) {
  const ems = Array.from(text).length * size;
  const fit = ems > width ? ` textLength="${Math.min(width, Math.ceil(ems * .55))}" lengthAdjust="spacingAndGlyphs"` : '';
  return `<text x="${x}" y="${y}" font-size="${size}"${bold ? ' font-weight="700"' : ''} fill="${colour}"${fit}>${esc(text)}</text>`;
}

/** Round ticks covering [lo, hi]: steps of 1, 2 or 5 times a power of ten. */
export function niceTicks(lo, hi, count = 6) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi < lo) throw new RangeError('Escala no válida.');
  count = Number.isFinite(count) ? Math.min(20, Math.max(1, Math.round(count))) : 6;
  // A relative span below 1e-9 cannot reliably yield distinct 12-significant-
  // digit ticks for a whole axis. Pad the domain only, never the observations.
  const scale = Math.max(Math.abs(lo), Math.abs(hi));
  if (hi - lo <= scale * 1e-9) {
    const pad = (scale || 1) / 2;
    lo -= pad;
    hi += pad;
  }
  // Also keep the precision within the range of decimal formatters.
  const raw = Math.max((hi - lo) / count, 1e-18);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map(m => m * power).find(s => s >= raw);
  const first = Math.floor(lo / step), last = Math.ceil(hi / step);
  // Multiplication can round a boundary one float inward after division.
  const start = Math.min(lo, first * step), end = Math.max(hi, last * step);
  if (!Number.isFinite(end - start) || !(end > start) || last - first > count + 2) {
    throw new RangeError('Rango de valores fuera de escala.');
  }
  // A floating-point v += step can leave v unchanged. This loop is bounded
  // even when a step is smaller than the spacing of adjacent numbers.
  const ticks = Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toPrecision(12)));
  return { ticks, step, lo: start, hi: end, digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) };
}

export const hasPoints = line => line.points.some(([, v]) => Number.isFinite(v));

/**
 * @param {{ lines: object[], axis: string, from?: number, to?: number }} data  from chartLines (src/domain/chart-data.js)
 * @param {{ title: string, systemOrder: string[], zero?: boolean, stamp: string[], desc?: string, width?: number, height?: number }} o
 *   `stamp`: lines printed at the foot; `desc`: the full citation, kept in the file (<desc>), with the scenario link
 */
export function chartSvg(data, { title, systemOrder = [], zero = true, stamp = [], desc = '', width = 960, height = 560,
  marks = [], legend = true, highlight = '' }) {
  const selected = new Set(data.lines.map(l => l.system));
  const systems = [...new Set([...systemOrder.filter(k => selected.has(k)), ...selected])];
  const variables = [...new Set(data.lines.map(l => l.variable))];
  const styles = chartStyles(systems, variables);
  const notices = [data.panels && data.axis, styles.warning].filter(Boolean);
  const panels = data.panels ?? [data];
  let total = 0;
  const body = panels.map((panel, i) => {
    const rendered = plot(panel, {
      title: i === 0 ? title : '', width, height, zero, marks, highlight, styles, showLegend: legend,
      from: data.from, to: data.to, stamp: i === panels.length - 1 ? [...notices, ...stamp] : []
    });
    const offset = total;
    total += rendered.height;
    return panels.length === 1 ? rendered.body : `<g transform="translate(0 ${offset})">${rendered.body}</g>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${total}" viewBox="0 0 ${width} ${total}" font-family="Segoe UI, Roboto, Helvetica, Arial, sans-serif">
<title>${esc(title)}</title>${desc ? `<desc>${esc(desc)}</desc>` : ''}
${body}
</svg>`;
}

function plot({ lines: selected, axis }, { title, zero, stamp, width, height, marks, showLegend, styles, from, to, highlight }) {
  const lines = selected.filter(hasPoints);
  const variables = [...new Set(selected.map(l => l.variable))];
  const missing = selected.length - lines.length;
  const noAwards = selected.filter(l => l.noAwards).length;
  const notices = [];
  if (missing) notices.push(`Series con datos (${lines.length} de ${selected.length}).`);
  if (noAwards) notices.push(`Sin altas de jubilación en el intervalo (${noAwards} ${noAwards === 1 ? 'serie' : 'series'}).`);
  // Do not fade the whole panel when the highlighted series has no points
  // here or belongs to a different period of an older chart.
  const chosen = l => highlight && JSON.stringify([l.system, l.variable]) === highlight;
  const activeHighlight = lines.some(chosen);
  const M = { left: 72, right: 24 };
  const W = width - M.left - M.right;
  const titles = title ? textRows(title, W, 17) : [];
  const axes = textRows([axis, ...notices].join(' '), W, 12);
  const axisTop = 44 + (titles.length - 1) * 21;
  M.top = axisTop + (axes.length - 1) * 16 + 14;
  const footnotes = stamp.flatMap(text => textRows(text, W, 9.5));

  // Measure each legend row by its tallest label. The graph grows downwards
  // after its plot reaches the minimum. The report uses a compact canvas.
  const columns = Math.min(3, Math.max(1, lines.length));
  const colW = W / columns, labelWidth = colW - 44;
  const entries = [];
  let legendHeight = 0;
  if (showLegend) {
    for (let i = 0; i < lines.length; i += columns) {
      let rowHeight = 18;
      lines.slice(i, i + columns).forEach((line, col) => {
        const label = variables.length > 1 ? `${line.systemLabel} · ${line.variableName}` : line.systemLabel;
        const rows = textRows(label, labelWidth, 11);
        entries.push({ line, rows, x: M.left + col * colW, offset: legendHeight });
        rowHeight = Math.max(rowHeight, 18 + (rows.length - 1) * 14);
      });
      legendHeight += rowHeight;
    }
  }
  const bottom = 52 + legendHeight + footnotes.length * 14;
  const minimum = Math.min(300, Math.max(80, height - 180));
  height = Math.max(height, M.top + minimum + bottom);
  const H = height - M.top - bottom;
  const all = selected.flatMap(l => l.points);
  const values = all.map(([, v]) => v).filter(Number.isFinite);
  const head = `<rect width="${width}" height="${height}" fill="#ffffff"/>
${titles.map((s, i) => caption(s, M.left, 24 + i * 21, W, 17, '#111', true)).join('\n')}
${axes.map((s, i) => caption(s, M.left, axisTop + i * 16, W, 12, '#555')).join('\n')}`;
  const empty = `<text x="${M.left}" y="${M.top + 40}" font-size="13" fill="#555">Sin datos para estos ajustes.</text>`;
  const legendTop = M.top + H + 36;
  const stampTop = legendTop + legendHeight + 6;
  const foot = footnotes.map((s, i) => caption(s, M.left, stampTop + i * 14, W, 9.5, '#666')).join('\n');
  const annual = Number.isInteger(from) && Number.isInteger(to);
  if (!annual && !all.length) return { height, body: head + empty + foot };
  const y0 = annual ? from : all.reduce((min, [yr]) => Math.min(min, yr), Infinity);
  const y1 = annual ? to : all.reduce((max, [yr]) => Math.max(max, yr), -Infinity);
  if (!Number.isSafeInteger(y0) || !Number.isSafeInteger(y1) || y1 < y0) throw new RangeError('Años no válidos.');
  const sx = yr => M.left + (y1 > y0 ? (yr - y0) / (y1 - y0) : 0.5) * W;
  // Reserve the first and last labels before fitting any intermediate ticks.
  const xStep = Math.max(y1 - y0 > 30 ? 10 : 5, Math.ceil((y1 - y0) / 20));
  const xTicks = [y0];
  for (let yr = Math.ceil(y0 / xStep) * xStep; yr < y1; yr += xStep) {
    if (sx(yr) - sx(xTicks.at(-1)) >= 36 && sx(y1) - sx(yr) >= 36) xTicks.push(yr);
  }
  if (y1 !== y0) xTicks.push(y1);
  const xAxis = xTicks.map(yr => `<line x1="${sx(yr).toFixed(1)}" x2="${sx(yr).toFixed(1)}" y1="${M.top + H}" y2="${M.top + H + 5}" stroke="#333"/>
<text x="${sx(yr).toFixed(1)}" y="${M.top + H + 18}" font-size="11" fill="#333" text-anchor="middle">${yr}</text>`).join('\n');
  const baseline = `<line x1="${M.left}" x2="${M.left + W}" y1="${M.top + H}" y2="${M.top + H}" stroke="#333"/>`;
  if (!values.length) return { height, body: head + empty + baseline + xAxis + foot };
  const anchor = zero ? 0 : values[0];
  const y = niceTicks(values.reduce((min, v) => Math.min(min, v), anchor),
    values.reduce((max, v) => Math.max(max, v), anchor));
  const sy = v => M.top + (1 - (v - y.lo) / (y.hi - y.lo)) * H;
  const grid = y.ticks.map(v => {
    const label = fmt(v, y.digits);
    const fit = label.length > 9 ? ' textLength="58" lengthAdjust="spacingAndGlyphs"' : '';
    return `<line x1="${M.left}" x2="${M.left + W}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}" stroke="${v === 0 ? '#888' : '#e3e3e3'}" stroke-width="1"/>
<text x="${M.left - 8}" y="${(sy(v) + 4).toFixed(1)}" font-size="11" fill="#333" text-anchor="end"${fit}>${label}</text>`;
  }).join('\n');
  const colour = l => styles.colours.get(l.system);
  const dash = l => styles.dashes.get(l.variable);
  // Paint the highlighted line last so coincident curves remain inspectable.
  const ordered = activeHighlight ? [...lines.filter(l => !chosen(l)), ...lines.filter(chosen)] : lines;
  const paths = ordered.map(l => {
    const label = esc(`${l.systemLabel} · ${l.variableName}`);
    let d = '', dots = '';
    for (const [i, [yr, v]] of l.points.entries()) {
      if (!Number.isFinite(v)) continue;
      // Annual series may also omit a year altogether. Never join across it.
      const adjacent = p => Number.isFinite(p?.[1]) && (!annual || Math.abs(yr - p[0]) === 1);
      const left = adjacent(l.points[i - 1]);
      const x = sx(yr).toFixed(1), yPos = sy(v).toFixed(1);
      d += `${left ? 'L' : 'M'}${x},${yPos}`;
      // A moveto on its own paints nothing. Draw even a lone, genuine zero.
      if (!left && !adjacent(l.points[i + 1])) {
        dots += `<circle cx="${x}" cy="${yPos}" r="3.5" fill="${colour(l)}" stroke="#fff"><title>${label} · ${yr} · ${fmt(v, Math.max(2, y.digits))}</title></circle>`;
      }
    }
    const drawing = d ? `<path d="${d}" fill="none" stroke="${colour(l)}" stroke-width="${chosen(l) ? 3.5 : 2}"${dash(l) ? ` stroke-dasharray="${dash(l)}"` : ''} stroke-linejoin="round"><title>${label}</title></path>${dots}` : '';
    return activeHighlight && !chosen(l) ? `<g opacity="0.15">${drawing}</g>` : drawing;
  }).join('\n');
  // A year to mark (the break year of a report): a dashed red line with its label (1.90).
  const markLines = marks.filter(m => m.year >= y0 && m.year <= y1).map(m => `<line x1="${sx(m.year).toFixed(1)}" x2="${sx(m.year).toFixed(1)}" y1="${M.top}" y2="${M.top + H}" stroke="#a5281d" stroke-width="1.2" stroke-dasharray="3 3"/>
<text x="${(sx(m.year) + (sx(m.year) > M.left + 0.75 * W ? -4 : 4)).toFixed(1)}" y="${M.top + 12}" font-size="11" fill="#a5281d"${sx(m.year) > M.left + 0.75 * W ? ' text-anchor="end"' : ''}>${esc(m.label)} en ${m.year}</text>`).join('\n');
  const legend = entries.map(({ line, rows, x, offset }) => {
    const y = legendTop + offset;
    const label = rows.map((s, i) => caption(s, x + 32, y + 4 + i * 14, labelWidth, 11, '#222')).join('\n');
    return `<line x1="${x}" x2="${x + 26}" y1="${y}" y2="${y}" stroke="${colour(line)}" stroke-width="2"${dash(line) ? ` stroke-dasharray="${dash(line)}"` : ''}/>
${label}`;
  }).join('\n');
  return { height, body: `${head}
<line x1="${M.left}" x2="${M.left}" y1="${M.top}" y2="${M.top + H}" stroke="#333"/>
${baseline}
${grid}
${xAxis}
${markLines ? `${markLines}\n` : ''}${paths}
${legend}
${foot}` };
}
