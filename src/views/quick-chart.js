// Chart, year label and the native range share one horizontal scale.
import { num } from '../shared/number-format.js';

export function drawQuickChart(chart, series, key, index, label) {
  const width = chart.clientWidth, height = chart.clientHeight;
  if (!width || !height) return;
  const figure = chart.closest('figure');
  const styles = getComputedStyle(figure);
  const left = parseFloat(styles.getPropertyValue('--left'));
  const right = width - parseFloat(styles.getPropertyValue('--right'));
  const rows = series[0].rows;
  const last = rows.length - 1;
  const all = series.flatMap(s => s.rows.map(row => row[key])).filter(Number.isFinite);
  const min = Math.min(...all), max = Math.max(0, ...all);
  const unit = key === 'pension' ? 250 : max > 350 ? 100 : max > 100 ? 50 : 20;
  const low = key === 'pension' && all.length ? Math.floor(min / unit) * unit : 0;
  const step = Math.max(unit, Math.ceil((max - low) / (2 * unit)) * unit);
  const x = n => left + (right - left) * n / last;
  const y = v => height - 46 - (v - low) / (step * 2) * (height - 83);
  const svg = (tag, attrs, text) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text != null) node.textContent = text;
    return node;
  };
  const marks = [];
  for (const v of [low, low + step, low + 2 * step]) {
    marks.push(svg('path', { d: `M${left} ${y(v)}H${right}`, stroke: 'var(--line)' }));
    marks.push(svg('text', { x: left - 6, y: y(v) + 4, 'text-anchor': 'end',
      fill: 'var(--quiet)', 'font-size': 12 }, num(v)));
  }
  marks.push(svg('path', { d: `M${x(index)} 26V${height + 14}`, stroke: 'var(--quiet)', 'stroke-dasharray': '3 4' }));
  const dots = [];
  series.forEach(({ rows }, j) => {
    const id = 'fiscal-' + j;
    const gradient = svg('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: left, x2: right, y1: 0, y2: 0 });
    const ink = row => 'var(--' + row.heat + ')';
    const stop = (n, row) => gradient.append(svg('stop', { offset: n / last, 'stop-color': ink(row) }));
    stop(0, rows[0]);
    for (let i = 1; i <= last; i++) {
      if (rows[i].heat === rows[i-1].heat) continue;
      stop(i - .5, rows[i-1]);
      stop(i - .5, rows[i]);
    }
    stop(last, rows[last]);
    const strip = height - 31 + 15 * j;
    const color = 'url(#' + id + ')';
    marks.push(gradient, svg('text', { x: left - 6, y: strip + 9, 'text-anchor': 'end',
      fill: 'var(--quiet)', 'font-size': 11 }, j ? 'Alt.' : 'Rep.'),
      svg('rect', { x: left, y: strip, width: right - left, height: 10, rx: 2, fill: color }));
    dots.push(svg('rect', { x: x(index) - 2, y: strip - 1, width: 4, height: 12, rx: 1,
      stroke: 'var(--paper)', fill: 'var(--ink)' }));
    let path = '', start = true;
    rows.forEach((row, i) => {
      const v = row[key];
      if (!Number.isFinite(v)) { start = true; return; }
      path += (start ? 'M' : 'L') + x(i).toFixed(2) + ' ' + y(v).toFixed(2);
      if (key === 'pension' && row.adequate === false) {
        marks.push(svg('path', { d: `M${x(i)} ${strip - 2}v-4`, stroke: 'var(--ink)', 'stroke-width': 2 }));
      }
      start = false;
    });
    marks.push(svg('path', { d: path, fill: 'none', stroke: color,
      'stroke-dasharray': j ? '6 5' : 'none', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    if (Number.isFinite(rows[index][key])) {
      const px = x(index), py = y(rows[index][key]);
      const shape = j ? { d: `M${px} ${py-6}l6 6-6 6-6-6z` } : { cx: px, cy: py, r: 5.5 };
      dots.push(svg(j ? 'path' : 'circle', { ...shape, fill: ink(rows[index]), stroke: 'var(--paper)', 'stroke-width': 1.8 }));
    }
  });
  chart.replaceChildren(...marks, ...dots);
  chart.setAttribute('aria-label', label);
  figure.style.setProperty('--pos', index / last * 100 + '%');
  figure.style.setProperty('--height', height + 'px');
  const stamp = figure.querySelector('output');
  stamp.value = rows[index].year;
  stamp.style.left = Math.min(width - stamp.offsetWidth / 2, x(index)) - left + 'px';
}
