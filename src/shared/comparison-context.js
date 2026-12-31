import { decodeScenarioHash, scenarioDiff } from './share-link.js';
import { DEFAULT_CONFIG, validateConfig } from './default-config.js';

// Use the tab's active scenario. Never write an incoming comparison into the store.
export function comparisonContext(config, hash = globalThis.location?.hash) {
  if (!hash?.startsWith('#escenario=')) return { preferences: {}, notice: '' };
  const shared = decodeScenarioHash(hash, DEFAULT_CONFIG, validateConfig, { fromFile: true });
  if (!shared?.preferences || Object.keys(scenarioDiff(config, shared.config)).length) {
    return { preferences: {}, notice: ' Se muestran las reglas de referencia. Vuelve a abrir la comparación desde la consola para actualizar las alternativas.' };
  }
  return { preferences: shared.preferences, notice: ' Alternativas de la consola al abrir esta pestaña.' };
}
