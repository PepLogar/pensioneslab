import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { comparisonConfigs, rememberSystem, systemChoice, FLAGSHIP_PROGRESSIVE, MIXED_GRADUAL, FLAGSHIP_RETRO_1985 } from '../src/shared/scenario-labels.js';
import { settingsPatch } from '../src/shared/settings-panel.js';
import { PANEL, ROWS, EXTRA_CONTROLS, transitionTiming } from '../src/shared/console-rows.js';
import { systemDescription } from '../src/domain/report-assumptions.js';
import { cohortTransitionWeights } from '../src/progressive-transition.js';
import { weightsFor } from '../src/config-core.js';

const config = patch => validateConfig({ ...DEFAULT_CONFIG, ...patch });
const custom = config({ ...MIXED_GRADUAL, transitionTargetFunded: .57, mix: { payg: .402, ndc: .268, funded: .33 } });

// Exercise the console's real switch, history and replacement handlers without browser storage.
test('Usar recupera lo comparado y conserva los ajustes comunes. Restablecer, abrir y deshacer aíslan las preferencias', () => {
  const page = readFileSync(new URL('../src/pages/consola.js', import.meta.url), 'utf8');
  let current = custom;
  const state = () => ({ config: current });
  const api = runInNewContext(page.slice(page.indexOf('function apply(key,'), page.indexOf('function parse(input)')) +
    '\n({ apply, replaceWhole, undo: () => travel(past, future), redo: () => travel(future, past), prefs: () => systemPreferences })', {
    DEFAULT_CONFIG, PANEL, ROWS, settingsPatch, systemChoice, rememberSystem, errors: new Map(), past: [], future: [], systemPreferences: {},
    readCurrentState: state, getState: state, renderToolbar() {}, renderPanel() {}, configErrorText: assert.fail,
    updateScenario: edit => { current = config({ ...current, ...edit.config }); },
    replaceConfig: c => { current = config(c); }
  });
  const use = key => {
    const row = comparisonConfigs(current, { includeMixedGradual: true, includeRetro1985: true, preferences: api.prefs() })
      .find(row => row.key === key);
    api.apply('system', key);
    assert.deepEqual(current, config(row.config));
  };
  use('payg');
  use('mixedGradual');
  assert.deepEqual(current, custom);
  use('progressive');
  api.apply('transitionTargetFunded', 63);
  use('retro1985');
  api.apply('transitionTargetFunded', 72);
  use('ndc');
  api.apply('realReturn', 4);
  const updatedReturn = current.realReturn;
  assert.notEqual(updatedReturn, custom.realReturn);
  for (const [key, goal] of [['progressive', .63], ['retro1985', .72], ['mixedGradual', .57]]) {
    use(key);
    assert.equal(current.transitionTargetFunded, goal);
    assert.equal(current.realReturn, updatedReturn);
  }
  assert.deepEqual(current.mix, custom.mix);
  api.apply('system', 'mixedGradual', true);
  assert.deepEqual(current.mix, MIXED_GRADUAL.mix);
  assert.equal(current.transitionTargetFunded, .33);
  assert.equal(current.realReturn, updatedReturn);
  api.undo();
  assert.equal(current.transitionTargetFunded, .57);
  api.redo();
  assert.equal(current.transitionTargetFunded, .33);
  api.undo();
  use('payg');
  api.replaceWhole(DEFAULT_CONFIG);
  assert.equal(Object.keys(api.prefs()).length, 0);
  api.undo();
  assert.equal(api.prefs().mixedGradual.transitionTargetFunded, .57);
  api.redo();
  use('mixedGradual');
  assert.equal(current.transitionTargetFunded, .33);
});

test('la transición al 100 % importada tiene una preferencia independiente del progresivo', () => {
  const funded = config({ ...FLAGSHIP_PROGRESSIVE, system: 'funded', transitionTargetFunded: .27 });
  const prefs = rememberSystem({}, funded, 'payg');
  assert.equal(prefs.progressive, undefined);
  const from = config({ system: 'payg' });
  assert.deepEqual(config(settingsPatch('system', 'fundedTransition', from, prefs)), funded);
  assert.equal(settingsPatch('system', 'progressive', from, prefs).transitionTargetFunded, .5);
});

test('los intervalos coinciden con el validador y la duración muestra el año efectivo, también en 1985', () => {
  for (const [key, min, max] of [['transitionCutoffAge', 25, 65], ['transitionYears', 1, 44], ['transitionTargetFunded', 0, 100]]) {
    const control = EXTRA_CONTROLS[key];
    assert.deepEqual([control.min, control.max], [min, max]);
    for (const value of [min, max]) assert.equal(control.read(config(control.write(value))), value);
  }
  const weights = (c, year, age) => cohortTransitionWeights({ birthYear: 2026 - age }, year, c, weightsFor(c)).funded;
  for (const [transitionMode, end] of [['salary-cap-shield', 2044], ['baby-boom-shield', 2058], ['linear-ramp', 2050], ['two-stage-relay', 2050]]) {
    const c = config({ ...FLAGSHIP_PROGRESSIVE, transitionMode });
    assert.match(transitionTiming(c), new RegExp(String(end)));
    assert.match(systemDescription(c, null, true).entry, new RegExp(String(end)));
    assert.ok(weights(c, end - 1, 27) < c.transitionTargetFunded);
    assert.equal(weights(c, end, 27), c.transitionTargetFunded);
  }
  const ages = config({ ...FLAGSHIP_PROGRESSIVE, transitionMode: 'entrants-only' });
  assert.match(transitionTiming(ages), /Sin rampa temporal/);
  assert.deepEqual([27, 40, 44, 47, 48].map(age => weights(ages, 2027, age)), [.5, .5, .25, .0625, 0]);
  assert.match(transitionTiming(config(FLAGSHIP_PROGRESSIVE)), /Sin fecha fija/);
  assert.match(transitionTiming(config(FLAGSHIP_RETRO_1985)), /41 años desde 1985.*2025/);
});
