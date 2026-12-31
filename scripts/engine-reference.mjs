// 2.0.0 · Regenerates the engine's reference fixtures on purpose (AGENTS.md: a change of the engine changes them and
// says why in docs/DECISIONES.md): tests/fixtures/engine-reference-<version>.json (the four main systems with the
// starting configuration, ten significant digits) and tests/fixtures/engine-identity-hashes.json.
//   node scripts/engine-reference.mjs "<por qué cambia>"
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { simulate } from '../src/simulation.js';
import { DEFAULT_CONFIG } from '../src/shared/default-config.js';
import { comparisonConfigs, FLAGSHIP_PROGRESSIVE } from '../src/shared/scenario-labels.js';
import { SIMULATION_METHODOLOGY } from '../src/simulation-methodology.js';
import { APP_VERSION } from '../src/shared/app-version.js';

const why = process.argv[2];
if (!why) throw new Error('Di por qué cambia la referencia');
const fixtures = new URL('../tests/fixtures/', import.meta.url);
const refFile = new URL(`engine-reference-${APP_VERSION}.json`, fixtures);
const old = JSON.parse(readFileSync(refFile, 'utf8'));
const PICK = {
  debtGDP: r => r.debtGDP, pensionGapGDP: r => r.pensionGapGDP, averagePensionAnnual: r => r.averagePensionAnnual,
  replacementRate: r => r.replacementRate, fundedAssetsGDP: r => r.fundedAssetsGDP, publicPensionSpendingGDP: r => r.publicPensionSpendingGDP,
  interestGDP: r => r.interest / r.gdp * 100
};
const round = v => Number.isFinite(v) ? Number(v.toPrecision(10)) : null;
const entries = comparisonConfigs(DEFAULT_CONFIG, { includeRetro1985: false, includeMixedGradual: true });
const systems = {};
for (const key of Object.keys(old.systems)) {
  const entry = entries.find(e => e.key === key);
  const years = simulate(entry.config).years.filter(y => y.year >= 2026 && y.year <= 2070)
    .map(row => Object.fromEntries([['year', row.year], ...old.fields.map(f => [f, round(PICK[f](row))])]));
  systems[key] = { ...old.systems[key], years };
}
writeFileSync(refFile, JSON.stringify({ ...old, about: `${why} Antes: ${old.about}`, methodology: SIMULATION_METHODOLOGY, systems }) + '\n');
const configs = {
  payg: { ...DEFAULT_CONFIG, narrativeMilestones: 1 },
  progressive: { ...DEFAULT_CONFIG, ...FLAGSHIP_PROGRESSIVE, narrativeMilestones: 1 },
  measures: { ...DEFAULT_CONFIG, narrativeMilestones: 1,
    paymentAdjustments: [{ year: 2030, publicPensionCut: 0.05, otherSpendingCut: 0.03 }],
    fiscalRescues: [{ year: 2035, vatGeneralRate: 0.25, vatReducedRate: 0.1, vatSuperReducedRate: 0.04, irpfExtraPoints: 0.03, irpfThreshold: 30000 }],
    debtRestructurings: [{ year: 2045, haircut: 0.2, termYears: 20, nominalRate: 0.03, fundedSovereignShare: 0.15, creditorDiscountRate: 0.03 }] }
};
const hashes = Object.fromEntries(Object.entries(configs).map(([k, c]) => [k, createHash('sha256').update(JSON.stringify(simulate(c))).digest('hex')]));
writeFileSync(new URL('engine-identity-hashes.json', fixtures), JSON.stringify({ methodologyVersion: SIMULATION_METHODOLOGY, hashes }, null, 2) + '\n');
console.log('referencia', APP_VERSION, SIMULATION_METHODOLOGY, Object.keys(systems).join(', '));
