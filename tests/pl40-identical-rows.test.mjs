// The original ade29ee fingerprint documents the PL-4.0 cut. Compare today's
// conventional engine to the pre-trial baseline on bb3d0d4, with the same projection.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fingerprintAll } from '../scripts/pl40-fingerprints.mjs';
import { SIMULATION_METHODOLOGY } from '../src/simulation-methodology.js';
import { hash, canonical } from './helpers/row-fingerprint.mjs';

// The one field that changes on purpose: the label of the methodology, which keeps caches from serving rows of before.
const RELABELLED = 'methodologyVersion';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/rows-bb3d0d4.json', import.meta.url), 'utf8'));

test('PL-4.5: the conventional systems keep every row of bb3d0d4, digit by digit', { timeout: 900000 }, () => {
  const now = fingerprintAll();
  const problems = [];
  for (const [scenario, systems] of Object.entries(fixture.scenarios)) {
    for (const [system, before] of Object.entries(systems)) {
      const after = now[scenario]?.[system];
      if (!after) { problems.push(`${scenario}/${system}: missing`); continue; }
      if (after.years !== before.years) problems.push(`${scenario}/${system}: ${after.years} years, expected ${before.years}`);
      for (const part of ['rows', 'top', 'config']) {
        for (const [key, value] of Object.entries(before[part])) {
          if (part === 'top' && key === RELABELLED) {
            if (after.top[key] !== hash(canonical(SIMULATION_METHODOLOGY))) problems.push(`${scenario}/${system}: the label is not ${SIMULATION_METHODOLOGY}`);
            continue;
          }
          if (!Object.hasOwn(after[part], key)) problems.push(`${scenario}/${system}: ${part}.${key} disappeared`);
          else if (after[part][key] !== value) problems.push(`${scenario}/${system}: ${part}.${key} changed`);
        }
        for (const key of Object.keys(after[part])) if (!Object.hasOwn(before[part], key)) problems.push(`${scenario}/${system}: new ${part}.${key}`);
      }
    }
  }
  assert.deepEqual(problems, []);
});
