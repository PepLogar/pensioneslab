// 14/12/2026 · The console says what it shows, and the help says the same (docs/DECISIONES.md, «La consola se explica»).
// Three test readers took «Se rompe en 2049» for «pensions stop being paid», could not tell what a change had moved,
// left at «Edad de jubilación: 65» (since then «Retraso de la jubilación: 0») and found a help page that described an earlier console. These tests keep the
// wording and the help from drifting apart again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { computeVerdict } from '../src/domain/verdict.js';
import { sustainabilityLight } from '../src/domain/sustainability-light.js';
import { riskPathOf } from '../src/views/risk-strip.js';
import { breakStory, breakGloss, againstToday } from '../src/domain/break-story.js';
import { ROWS } from '../src/shared/console-rows.js';
import { searchCatalog } from '../src/shared/settings-catalog.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const consoleJs = read('src/pages/consola.js');
const consoleHtml = read('consola.html');
const help = read('ayuda.html');
const helpText = help.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const base = validateConfig(DEFAULT_CONFIG);
const lightOf = config => { const result = simulate(config), verdict = computeVerdict(result, { config }); return { result, verdict, light: sustainabilityLight(verdict, riskPathOf(verdict)) }; };

test('the headline says what breaks: the State\'s accounts, not the payment of pensions', () => {
  const { result, verdict, light } = lightOf(base);
  assert.equal(light.state, 'breaks');
  assert.match(breakGloss({ light, config: base }), /^las cuentas del Estado, no las pensiones: se siguen pagando/);
  // It says the same as «Cómo afecta», three paragraphs below.
  assert.match(breakStory({ verdict, light, result, config: base }).effect, /^Las cifras siguen pagando la pensión prometida\./);
  assert.match(breakGloss({ light: { state: 'breaks', failure: 'pension' }, config: { pensionAdequacyFloor: 0.7 } }), /suficiencia de las pensiones.*70 % del salario medio/);
  assert.match(breakGloss({ light: { state: 'holds' }, config: base }), /^ni los intereses.*ni la pensión media baja del 40 %/);
  assert.match(consoleJs, /breakGloss\(\{ light, config: state\.config, result \}\)/, 'the console puts it beside the headline');
});

test('a figure over the threshold is never written as the threshold itself', () => {
  const { result, verdict, light } = lightOf(base);
  const why = breakStory({ verdict, light, result, config: base }).why;
  assert.doesNotMatch(why, /se llevan 9 € de cada 100 € que entran, por encima de 9/);
  assert.match(why, /se llevan 9,\d+ € de cada 100 € que entran, por encima de 9/);
});

test('a change says what it moved against today\'s rules', () => {
  const breaks = year => ({ state: 'breaks', breakYear: year }), holds = { state: 'holds', breakYear: null };
  assert.equal(againstToday(breaks(2059), breaks(2049)), '10 años más tarde que con las reglas de hoy (2049)');
  assert.equal(againstToday(breaks(2048), breaks(2049)), '1 año antes que con las reglas de hoy (2049)');
  assert.equal(againstToday(breaks(2049), breaks(2049)), 'el mismo año que con las reglas de hoy');
  assert.equal(againstToday(holds, breaks(2049)), 'con las reglas de hoy no aguanta en 2049');
  assert.equal(againstToday(breaks(2040), holds), 'con las reglas de hoy aguanta hasta 2070');
  assert.equal(againstToday(null, holds), '');
  // The engine agrees: with the age at 67 «Reparto» breaks later than with today's rules, or holds.
  const later = lightOf(validateConfig({ ...DEFAULT_CONFIG, retirementAge: 67 })).light, today = lightOf(base).light;
  assert.match(againstToday(later, today), /más tarde que con las reglas de hoy \(\d{4}\)|con las reglas de hoy no aguanta en \d{4}/);
  // The console lists the changes by name and shows nothing when nothing has been changed.
  assert.match(consoleHtml, /data-cx-changes hidden/);
  assert.match(consoleJs, /Tus cambios \(\$\{list\.length\}\)/);
});

test('every setting\'s help has two storeys, and the whole text is still the sum', () => {
  for (const row of ROWS) {
    assert.ok(row.plain, `${row.entry.key}: a plain sentence`);
    assert.equal(row.hint, [row.plain, row.detail].filter(Boolean).join(' '), row.entry.key);
  }
  const age = ROWS.find(r => r.entry.key === 'retirementAge');
  // The box is the delay it applies, not an age: 0 at the start, and the scenario keeps the engine's reference age.
  assert.equal(age.entry.name, 'Retraso de la jubilación');
  assert.equal(age.control.read(validateConfig(DEFAULT_CONFIG)), 0);
  assert.deepEqual(age.control.write(2), { retirementAge: 67 });
  assert.deepEqual([age.control.min, age.control.max], [-5, 7]);
  assert.deepEqual([0, 1, 2, -1].map(age.control.format), ['sin retraso', '1 año', '2 años', '1 año antes']);
  assert.match(age.plain, /^Años que se retrasa la jubilación de todos desde 2027\. Con 0, el punto de partida/);
  assert.match(age.plain, /No es la edad legal/);
  assert.match(age.plain, /senda del Ageing Report/, 'never «65 keeps the 2026 ages» while the path is on (audit 1.85, 8 and 9)');
  assert.equal(age.unit, 'años sobre el punto de partida');
  assert.ok(searchCatalog('edad').some(item => item.key === 'retirementAge'), 'still found by «edad»');
  assert.match(consoleJs, /tipButton\(row\.plain, entry\.name, row\.detail\)/);
});

test('every figure of the result says what it is, and the help\'s glossary has it', () => {
  // The names of the summary under the verdict, as the console writes them.
  for (const name of ['Pensión', 'Tasa de sustitución', 'Deuda', 'Déficit', 'Brecha contributiva', 'Tus límites', 'Cuadro del actuario', 'Gasto en pensiones',
    'Cotizaciones', 'Cotizantes por pensionista', 'Salvaguarda de deuda UE', 'Gasto primario sin intereses', 'Cláusula de 2023 y MEI', 'Déficit por encima del 3 %', 'Productividad']) {
    assert.ok(consoleJs.includes(name), `console: ${name}`);
    assert.ok(helpText.toLowerCase().includes(name.toLowerCase()), `help: ${name}`);
  }
  // Those that are not everyday words have their own entry in the glossary.
  const glossary = /<section id="glosario"[\s\S]*?<\/section>/.exec(help)[0];
  for (const term of ['Tasa de sustitución', 'Brecha contributiva', 'Transferencias', 'Intereses por 100 € que entran', 'Cotizantes por pensionista', 'MEI', 'Cláusula de 2023',
    'Salvaguarda de deuda UE', 'Gasto primario sin intereses', 'Tus límites', 'Cuadro del actuario', 'AIReF', 'Ageing Report', 'OIT']) assert.match(glossary, new RegExp(`<dt>${term}`), `glossary: ${term}`);
  // In the console each figure carries its definition where it is read, not as a native title over the table only.
  assert.match(consoleJs, /tabindex="0" data-tip="\$\{esc\(hot \? `\$\{what\} Está en rojo: /);
  assert.match(consoleJs, /data-tip="\$\{esc\(c\.tip\)\}"/, 'the table header too');
  assert.doesNotMatch(consoleJs, /'Fuera de los límites'/);
  assert.ok(!helpText.includes('Fuera de los límites'));
});

test('the help names the charts and the tabs as the console shows them', () => {
  const series = /const SERIES = \[[\s\S]*?\];/.exec(consoleJs)[0];
  const titles = [...series.matchAll(/title: '([^',]+)/g)].map(m => m[1]);
  assert.equal(titles.length, 5);
  for (const title of titles) assert.ok(helpText.toLowerCase().includes(title.toLowerCase()), `help: chart «${title}»`);
  assert.ok(helpText.includes('Los gráficos , cinco') || helpText.includes('Los gráficos, cinco'), 'five charts');
  assert.ok(!helpText.includes('pensión frente al salario'), 'the earlier name of a chart');
  assert.ok(!helpText.includes('la deuda de 2050 y 2070'), 'the earlier summary of the verdict');
  // «Se rompe» is explained before anything else in its section, and where taxes and cuts go has its own.
  const verdict = /<section id="veredicto"[\s\S]*?<\/section>/.exec(help)[0];
  assert.match(verdict, /<p><b>«No aguanta» no quiere decir que se dejen de pagar las pensiones\.<\/b>/);
  assert.ok(help.indexOf('id="partes"') < help.indexOf('id="veredicto"') && help.indexOf('id="veredicto"') < help.indexOf('id="pasos"') && help.indexOf('id="pasos"') < help.indexOf('id="sistema"'));
  const taxes = /<section id="impuestos"[\s\S]*?<\/section>/.exec(help)[0];
  for (const tab of ['3 Los ingresos', 'Partidas del Estado', 'Ricos y empresas', 'Calendario']) assert.match(taxes, new RegExp(`<dt>${tab}</dt>`));
  // The console's own first lines: how it is used (once), and what each chapter is about.
  assert.match(consoleHtml, /data-cx-howto hidden>.*Cambia un ajuste.*aguanta o no aguanta.*«Reglas de hoy»/);
  assert.match(consoleJs, /CHAPTER_LEAD = Object\.fromEntries\(SETTINGS_CHAPTERS\.map\(c => \[c\.id, c\.question\]\)\)/);
});
