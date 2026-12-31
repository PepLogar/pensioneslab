import { pairedStress } from '../domain/automation-stress.js';
import { prepareTrial, compareTrial } from '../domain/automation-lab.js';
import { thresholdSearch, rateSearch } from '../domain/automation-thresholds.js';

const progress = message => self.postMessage({ progress: message });
let cache;
self.onmessage = ({ data: { config, settings, year, rateYear, selectedYear, stress } }) => {
  try {
    const { tax, indexing, conversion, legacy, issuance, floor, floorEnabled, riskSlope, ...physical } = settings;
    const key = JSON.stringify([config, physical, settings.financing === 'cash' ? tax : null]);
    if (key !== cache?.key) {
      cache = null;
      cache = { key, runs: prepareTrial(config, settings, progress) };
    }
    if (stress) {
      self.postMessage({ stress: pairedStress(config, settings, cache.runs, progress) });
    } else if (rateYear != null) {
      self.postMessage({ rates: cache.rates(rateYear) });
    } else if (year != null) {
      const searchKey = JSON.stringify([tax, indexing, conversion, legacy, issuance, floor, floorEnabled, riskSlope]);
      if (searchKey !== cache.searchKey) {
        cache.search = thresholdSearch(cache.runs, settings, progress);
        cache.searchKey = searchKey;
      }
      self.postMessage({ year, thresholds: cache.search(year) });
    } else {
      progress('Comparando las emisiones y los impuestos…');
      const result = compareTrial(cache.runs, settings);
      progress('Recalculando la deuda con distintos porcentajes de captación…');
      cache.rates = rateSearch(cache.runs, result);
      result.rates = cache.rates(selectedYear);
      self.postMessage({ result });
    }
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
