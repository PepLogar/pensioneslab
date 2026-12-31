import { newDefaults, fundDefaults } from './fund-rules.js';
// A stamped JSON file, whether opened alone, from a library or embedded in
// Excel, is a snapshot only if it includes the settings for its state version.
import { DEFAULT_CONFIG, STATE_VERSION } from './default-config.js';
import { OLDER_STATE_VERSIONS } from '../risk-state-migration.js';

export const readableStateVersion = version => [...OLDER_STATE_VERSIONS, STATE_VERSION].includes(version);

// PL 4.0–4.2 (48–55) added the fields below. Older copies predate today's catalogue.
const legacySettings = ['system', 'mix', 'contributionRate', 'retirementAge', 'replacementRate', 'realWageGrowth', 'realReturn', 'feeRate'];
export function hasFullConfig(config, version) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) return false;
  const keys = version < 48 ? legacySettings : Object.keys(DEFAULT_CONFIG);
  return keys.every(key => (version < 55 && Object.hasOwn(newDefaults, key))
    || (version < 54 && Object.hasOwn(fundDefaults, key))
    || (version < 53 && (key === 'independentAnnuity' || key === 'annuityRate'))
    || (key === 'spendingAdaptation' && version < 52)
    || (key === 'retroOtherSpendingCut' && version < 51)
    || (key === 'retro1985' && version < 50)
    || (key === 'automationSchedule' && version < 49) || Object.hasOwn(config, key));
}
