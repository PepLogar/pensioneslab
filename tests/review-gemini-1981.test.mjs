// Fixes from an outside review of the published console (28/11/2026, 1.98.1): the view tabs were hidden under the
// table, «Guardados» showed a profile as if it were open, raw six-decimal values, labels cut in «Hoy», long messages
// cut in the status, and «Gráficos» waited for every run before drawing anything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG } from '../src/shared/default-config.js';
import { PANEL } from '../src/shared/console-rows.js';

const text = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the result column stretches only the table: no fixed list of grid rows that a new block can shift', () => {
  const css = text('src/consola.css');
  assert.match(css, /\.cx-road\{display:flex;flex-direction:column/);
  assert.doesNotMatch(css, /\.cx-road\{[^}]*grid-template-rows/);
  assert.match(css, /\.cx-road>\.cx-scroll\{flex:1 1 0\}/);
});

test('«Guardados» starts on a neutral choice, and opening needs one', () => {
  const page = text('src/pages/consola.js');
  assert.match(page, /<option value=""\$\{was \? '' : ' selected'\}>Elegir…<\/option>/);
  assert.doesNotMatch(page, /select\.value = \(list\[0\] \?\? REFERENCE_PROFILES\[0\]\)\.id/);
});

test('starting values read with two decimals, and setting them back restores today\'s exact value', () => {
  for (const key of ['pensionBudgetShare', 'taxRevenueGDP']) {
    const control = PANEL.get(key);
    const shown = control.read(DEFAULT_CONFIG);
    assert.ok(Math.abs(shown * 100 - Math.round(shown * 100)) < 1e-9, `${key}: ${shown}`);
    assert.equal(control.write(shown)[key], DEFAULT_CONFIG[key], `${key}: back to today`);
  }
});

test('«Hoy» wraps long labels; a long status gets its own line; «Gráficos» draws the open scenario first', () => {
  assert.match(text('src/consola.css'), /\.cx-today\{[^}]*white-space:normal/);
  assert.match(text('src/consola.css'), /\.cx-status\.is-long\{flex:1 0 100%/);
  assert.match(text('src/pages/consola.js'), /classList\.toggle\('is-long', text\.length > 120\)/);
  assert.match(text('src/pages/graficos.js'), /Calculando los demás sistemas…/);
});
