import test from 'node:test';
import assert from 'node:assert/strict';
import { automationAgendaHtml, editAutomationAgenda } from '../src/views/automation-agenda.js';
import { editableAutomationSchedule } from '../src/automation-schedule.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { describeScenarioStatus } from '../src/shared/scenario-labels.js';
import { settingWaits } from '../src/shared/setting-needs.js';
import { scenarioFile, seriesFileText } from '../src/shared/export-files.js';
import { encodeScenarioHash, decodeScenarioHash } from '../src/shared/share-link.js';
import { buildModelsXlsxBytes, extractZipTextEntries, parseImportedModelFile } from '../src/shared/excel-models-io.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';
import { simulate } from '../src/simulation.js';

const change = (config, change) => validateConfig({ ...config, ...editAutomationAgenda(config, change) });

test('los dos editores trabajan en puntos y porcentajes, conservan el borrador y rechazan filas incompatibles', () => {
  const opening = validateConfig({ ...DEFAULT_CONFIG, aiAutomationShare: 0.12, automationTargetYear: 2030 });
  assert.equal(editableAutomationSchedule(opening).continuous.ai.step, 0.03);
  const a = change(opening, { field: 'acceleration', track: 'ai', value: '50' });
  assert.equal(a.automationSchedule.continuous.ai.acceleration, 0.5);
  assert.match(automationAgendaHtml(a, 'automation', 2030), /data-track="admin" data-field="cap"/);
  assert.doesNotMatch(automationAgendaHtml(a, 'calendario', 2030), /data-point=/);
  const b = change(a, { field: 'mode', value: 'milestones' });
  assert.match(automationAgendaHtml(b, 'automation', 2030), /El Calendario fija los tres porcentajes/);
  assert.doesNotMatch(automationAgendaHtml(b, 'automation', 2030), /data-track=/);
  const c = change(b, { action: 'add' });
  assert.equal(c.automationSchedule.points.length, 2);
  assert.throws(() => change(c, { field: 'year', point: 1, value: '2030' }), /únicos/);
  assert.throws(() => change(c, { field: 'robots', point: 0, value: '89' }), /100 %/);
  assert.throws(() => change(c, { field: 'ai', point: 0, value: '' }), /número/);
  const d = change(c, { field: 'year', point: 1, value: '2028' });
  assert.deepEqual(d.automationSchedule.points.map(p => p.year), [2028, 2030]);
  const e = change(d, { field: 'interpolation', value: 'step' });
  const f = change(e, { field: 'mode', value: 'continuous' });
  assert.deepEqual(f.automationSchedule.continuous, a.automationSchedule.continuous);
  assert.deepEqual(f.automationSchedule.points, d.automationSchedule.points);
  assert.equal(opening.automationSchedule, null);
});

test('la agenda que mueve el informe y el CSV se recupera íntegra desde enlace, JSON y Excel', async () => {
  const plan = editableAutomationSchedule(DEFAULT_CONFIG);
  plan.mode = 'milestones'; plan.interpolation = 'step';
  plan.points = [{ year: 2032, ai: 0.07, robots: 0.03, admin: 0.2 }];
  const config = validateConfig({ ...DEFAULT_CONFIG, automationSchedule: plan });
  assert.equal(settingWaits('automationRedeployment', config), false);
  assert.equal(settingWaits('paradigmAdminScale', config), false);
  const state = { config, selectedYear: 2032 };
  const status = describeScenarioStatus(config, DEFAULT_CONFIG);
  assert.equal(status.isCustom, true);
  assert.match(status.customItems.find(i => i.id === 'ai').label, /por hitos/);
  const run = simulate(config);
  const report = buildScenarioReport(state, run);
  assert.equal(report.unchanged, false);
  assert.ok(report.changes.some(group => group.items.some(item => item.name === 'Senda de automatización' && /hitos/.test(item.value))));
  assert.match(report.assumptions.find(a => a.title === 'Automatización por hitos').text, /2032: 7 % \/ 3 % \/ 20 %/);
  const csv = seriesFileText([{ key: 'prueba', result: run }], config);
  for (const [id, value] of [['horas_ia_pct', 7], ['horas_robots_pct', 3], ['empleo_publico_automatizado_pct', 20]]) {
    const row = csv.split('\n').find(line => line.startsWith('2032;prueba;' + id + ';'));
    assert.ok(row, id);
    assert.ok(Math.abs(Number(row.split(';')[3]) - value) < 1e-8, row);
  }
  assert.deepEqual(decodeScenarioHash(encodeScenarioHash(config, DEFAULT_CONFIG), DEFAULT_CONFIG, validateConfig).config.automationSchedule, plan);
  const json = await parseImportedModelFile(new TextEncoder().encode(JSON.stringify(scenarioFile(state))), 'ejemplo.json');
  assert.deepEqual(json.config.automationSchedule, plan);
  const bytes = buildModelsXlsxBytes({ state, activeResult: run });
  const sheets = await extractZipTextEntries(bytes);
  const text = sheets.get('xl/worksheets/sheet1.xml');
  assert.match(text, /Automatización por hitos/);
  assert.match(text, /2032: 7 % \/ 3 % \/ 20 %/);
  assert.deepEqual((await parseImportedModelFile(bytes, 'ejemplo.xlsx')).config.automationSchedule, plan);
});
