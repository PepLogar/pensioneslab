// The report is built from the requested settings and the measured year.
// A single end-to-end simulation covers the allocation. Exercise the other
// quote and transition rules directly without simulating unrelated scenarios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/simulation.js';
import { cohortTransitionWeights } from '../src/progressive-transition.js';
import { weightsFor } from '../src/config-core.js';
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { FLAGSHIP_PROGRESSIVE, FLAGSHIP_RETRO_1985, MIXED_GRADUAL } from '../src/shared/scenario-labels.js';
import { num, share, euros } from '../src/shared/number-format.js';
import { buildScenarioReport } from '../src/domain/scenario-report.js';
import { historicalFinancing } from '../src/domain/retrospective-notes.js';
import { marketAssumption, systemDescription, worldAssumptions } from '../src/domain/report-assumptions.js';

const config = patch => validateConfig({ ...DEFAULT_CONFIG, ...patch });
const plain = text => text.replace(/\s/g, ' ');

test('el objetivo y el reparto del año se distinguen, también al consultar la apertura', () => {
  const c = config({ ...FLAGSHIP_PROGRESSIVE, transitionTargetFunded: .20, transitionNdcShare: .30,
    transitionCutoffAge: 55, capitalizationStyle: 'dividend-endowment' });
  const result = simulate(c);
  const report = year => buildScenarioReport({ config: c, selectedYear: year }, result);
  const last = report(2070), row = result.years.at(-1), s = last.systemText;
  assert.match(s.entry, /55 años en 2026/);
  assert.match(plain(s.contribution), /objetivo.*20 %.*30 % corresponde a nocionales.*70 % a reparto/);
  assert.match(s.fund, /pasa a sus herederos/);
  assert.doesNotMatch(JSON.stringify(s), /fondo común|48 años|85\s%/i);
  assert.ok(row.effectiveFundedWeight < c.transitionTargetFunded);
  assert.ok(s.contribution.includes(`En 2070 se destina el ${share(row.effectiveFundedWeight, 2)} al fondo, el ${share(row.effectiveNdcWeight, 2)} a nocionales y el ${share(row.effectivePaygWeight, 2)} a reparto`));
  assert.match(plain(report(2026).systemText.contribution), /En 2026 se destina el 0 % al fondo, el 0 % a nocionales y el 100 % a reparto/);
  assert.ok(last.assumptions.some(a => a.text.includes(euros(row.averageEarningsAnnual ?? row.wage))));
});

test('la cartera distingue comisión cobrada, edades, rendimiento tras jubilarse y choque configurado', () => {
  const common = config(FLAGSHIP_PROGRESSIVE);
  const quote = (patch, row = { year: 2050 }) => plain(marketAssumption({ ...common, ...patch }, row));
  assert.match(quote({}), /comisión del 0,15 %.*elegiste 0,5 %.*4,1 % en activo.*3,85 % en la jubilación/);
  assert.match(systemDescription(common, null, true).fund, /supervivientes/);
  assert.match(quote({ feeRate: .001 }), /comisión del 0,1 %.*4,15 % en activo.*3,9 % en la jubilación/);
  // At 60, the equity share is 1 − 0.65 × 6/11. The 35 % minimum only applies from age 65.
  assert.match(quote({ capitalizationStyle: 'lifecycle-ap7' }), /0,12 %.*4,98 % en activo a los 40 años.*4,24 % a los 60.*3,48 % en la jubilación/);
  assert.match(quote({ capitalizationStyle: 'collective-cdc' }), /4,45 % en activo.*4,15 % en la jubilación/);
  assert.match(quote({ marketShock: -.4 }, { year: 2035 }), /−15,9 % en activo.*−6,15 % en la jubilación.*40 puntos/);
  assert.match(quote({ capitalizationStyle: 'balanced-standard' }, { year: 2050, futureScenario: { aiCapitalReturnBoost: .01 } }),
    /3,5 % en activo.*3,5 % en la jubilación/);
});

test('la cartera cautiva usa los bonos de ambos semestres y el rendimiento contabilizado', () => {
  const c = config({ ...FLAGSHIP_PROGRESSIVE, capitalizationStyle: 'sovereign-captive', realReturn: .06 });
  const text = plain(marketAssumption(c, { year: 2050, captiveBondShare: .9, captiveSecondHalfBondShare: .75, fundedInvestmentReturn: -12000000 }));
  assert.match(text, /comisión del 0,6 %.*90 % al inicio.*75 % a mitad.*−12 millones/);
  assert.doesNotMatch(text, /6 % real|bruta de partida/);
  assert.match(systemDescription(c, null, true).entry, /a partir del corte no se desvía/);
});

test('la retrospectiva usa la apertura de 1984, el mínimo nocional del relevo y su propio calendario', () => {
  const c = config({ ...FLAGSHIP_RETRO_1985, transitionNdcShare: .10, transitionYears: 20 });
  const s = systemDescription(c, null, true);
  assert.match(s.entry, /1985.*20 años.*41 años en 1984/);
  assert.match(plain(s.contribution), /65 %.*85 % corresponde a nocionales/);
  assert.doesNotMatch(JSON.stringify(worldAssumptions(c)), /AIReF/);
  const gradual = systemDescription(config({ ...MIXED_GRADUAL, transitionYears: 15 }), null, true);
  assert.match(gradual.entry, /15 años/);
  assert.doesNotMatch(gradual.entry, /corte/);
  assert.match(plain(gradual.contribution), /49,25 % corresponde a nocionales/);
});

test('el objetivo del 100 % distingue fondo, derechos públicos de otras generaciones y pensiones previas', () => {
  for (const system of ['mixed', 'funded']) {
    const c = config({ system, transitionMode: 'entrants-only', transitionTargetFunded: 1,
      transitionPublicPillar: 'ndc-bridge', transitionNdcShare: .85, transitionCutoffAge: 48 });
    const weights = birthYear => cohortTransitionWeights({ birthYear }, 2027, c, weightsFor(c));
    assert.equal(weights(2004).funded, 1);
    assert.equal(weights(1966).funded, 0);
    assert.equal(weights(1966).ndc, .85);
    assert.ok(Math.abs(weights(1966).payg - .15) < 1e-12);
    const card = systemDescription(c, { year: 2027, retirementContributions: 1, effectiveFundedWeight: .6,
      effectiveNdcWeight: .34, effectivePaygWeight: .06 }, true);
    assert.match(plain(card.contribution), /objetivo.*100 %.*48 años en 2026.*85 % corresponde a nocionales.*15 % a reparto.*2027.*60 % al fondo/);
    assert.match(card.pension, /reparto.*nocional.*renta vitalicia/);
    assert.match(card.today, /pensiones públicas en curso.*derechos previos a 2027/);
  }
  const direct = systemDescription(config({ system: 'funded', transitionMode: 'none' }), null, true);
  assert.doesNotMatch(direct.pension, /nocional|reparto/);
});

test('las cuotas adicionales y la entrada nocional no se confunden con la cuota ordinaria', () => {
  const c = config({ system: 'ndc', ndcPhaseIn: 1, ndcPastRights: 1, fundedExtraContribution: .02 });
  const card = systemDescription(c, null, true);
  assert.match(card.entry, /20 generaciones.*1971/);
  assert.match(plain(card.contribution), /0 % de la cuota ordinaria.*2 % del salario/);
  assert.match(card.today, /saldo nocional/);
  assert.equal(systemDescription(config({}), null, false).fund, null);
  const mixed = systemDescription(config({ system: 'mixed', mix: { payg: .6, ndc: .25, funded: .15 } }), null, true);
  assert.match(plain(mixed.contribution), /15 % de la cuota ordinaria.*29,41 % corresponde a nocionales/);
});

test('la referencia de productividad y los cambios salariales no sustituyen al salario efectivo', () => {
  const c = config({ productivityHistoric: 1, realWageGrowth: .01, productivityGrowth: .02 });
  const rows = worldAssumptions(c, { year: 2045, wage: 50000, averageEarningsAnnual: 42000 });
  assert.match(plain(rows.at(-1).text), /2031.*0,4 %.*1 % al salario real.*2 % a la productividad.*42\.000 €/);
  assert.doesNotMatch(rows.at(-1).text, /50\.000/);
});

test('un peso pequeño y su complemento se distinguen de los extremos reales', () => {
  const c = config({ system: 'mixed', transitionMode: 'none', mix: { payg: .99996, ndc: 0, funded: .00004 } });
  const result = simulate(c);
  const last = result.years.at(-1);
  assert.ok(last.fundedContributions > 0 && last.fundedAssets > 0);
  const s = plain(buildScenarioReport({ config: c, selectedYear: last.year }, result).systemText.contribution);
  assert.match(s, /En 2070 se destina el 0,004 % al fondo, el 0 % a nocionales y el 99,996 % a reparto/);
  const pub = config({ ...c, mix: { payg: .00004, ndc: .99996, funded: 0 } });
  assert.match(plain(systemDescription(pub, null, false).contribution), /99,996 % corresponde a nocionales y el 0,004 % a reparto/);
  assert.match(s, /0 % corresponde a nocionales y el 100 % a reparto/);
});

test('la financiación de 1985 distingue cupones, caja y deuda sin imponer una conclusión', () => {
  const c = config({ ...FLAGSHIP_RETRO_1985, capitalizationStyle: 'sovereign-captive', retroOtherSpendingCut: .5 });
  const result = simulate(c);
  const report = buildScenarioReport({ config: c, selectedYear: 2026 }, result);
  const notes = historicalFinancing(result);
  for (const note of notes) assert.ok(report.assumptions.some(a => a.text === note.text));
  const text = plain(notes.map(a => a.text).join(' '));
  for (const branch of [result, result.control1985]) {
    const row = branch.years[0];
    assert.equal(row.debtAdded, 0);
    assert.ok(row.cash > 0);
    assert.ok(text.includes(plain(num(row.cash / 1e6, 2)) + ' M€'));
  }
  assert.match(text, /cupones de la deuda del Tesoro/);
  assert.equal(text.match(/0 M€ de deuda adicional/g)?.length, 2);
  assert.doesNotMatch(text, /transición se paga con deuda|70 % de bolsa|dólares|Veredicto no disponible/);
  const missing = historicalFinancing({ ...result, historicalYears: [], control1985: { years: [] } });
  assert.match(missing.at(-1).text, /Veredicto no disponible/);
  assert.doesNotMatch(JSON.stringify(missing), /Aguanta|cupones|bolsa/);
});
