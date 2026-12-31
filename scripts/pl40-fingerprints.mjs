// PL-4.0 (Mesa 008): the fingerprints of the conventional systems (tests/helpers/row-fingerprint.mjs).
// Taken once on the code of ade29ee, before the cut, with this same script and helper copied into a clean
// export of that commit:
//   git archive ade29ee | tar -x -C <dir>; copy this file and the helper there;
//   node scripts/pl40-fingerprints.mjs > tests/fixtures/pl40-fingerprints-ade29ee.json
// The test tests/pl40-identical-rows.test.mjs runs the same scenarios after the cut and compares.
import { DEFAULT_CONFIG, validateConfig } from '../src/shared/default-config.js';
import { comparisonConfigs } from '../src/shared/scenario-labels.js';
import { simulate } from '../src/simulation.js';
import { FINGERPRINT_SCENARIOS, CONVENTIONAL_KEYS, fingerprintResult } from '../tests/helpers/row-fingerprint.mjs';

export function fingerprintAll() {
  const out = {};
  for (const [name, patch] of Object.entries(FINGERPRINT_SCENARIOS)) {
    const config = validateConfig({ ...DEFAULT_CONFIG, ...patch });
    const entries = comparisonConfigs(config, { includeRetro1985: true, includeMixedGradual: true });
    out[name] = {};
    for (const key of CONVENTIONAL_KEYS) {
      const entry = entries.find(e => e.key === key);
      if (!entry) throw new Error(`No entry ${key} in ${name}`);
      out[name][key] = fingerprintResult(simulate(entry.config), `${name}/${key}`);
    }
  }
  return out;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/pl40-fingerprints.mjs')) {
  process.stdout.write(JSON.stringify({ commit: 'ade29ee', scenarios: fingerprintAll() }) + '\n');
}
