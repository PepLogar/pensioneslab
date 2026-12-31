import { trialDefaults } from '../domain/automation-work.js';
import { quickStageResult } from '../domain/automation-lab.js';
import { quickSeries } from '../domain/quick-view.js';

self.onmessage = ({ data: { config, trial } }) => {
  try {
    const settings = { ...trialDefaults(config), ...trial };
    self.postMessage({ result: quickSeries(quickStageResult(config, settings)) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
