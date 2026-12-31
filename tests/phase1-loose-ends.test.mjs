// Two loose ends of the outside review (1.100): «Reglas de hoy» puts «Guardados» back on «Elegir…», and «Riesgo» gives a
// system without a fund at once, without running every market path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const text = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('«Reglas de hoy» leaves nothing saved selected', () => {
  assert.match(text('src/pages/consola.js'), /replaceWhole\(DEFAULT_CONFIG\); \$\('\[data-cx-saved\]'\)\.value = ''; renderSavedButtons\(\);/);
});

test('«Riesgo» runs the market paths only for a system with a fund', () => {
  const page = text('src/pages/riesgo.js');
  assert.match(page, /marketExposure\(plain, choice\.config\)/);
  assert.match(page, /exposed \? returnPaths\(p\) : null/);
  assert.match(page, /: Array\(p.paths\).fill\(base\)/);
});
