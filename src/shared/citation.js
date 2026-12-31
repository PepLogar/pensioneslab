// Where and when an exported result comes from, and how to cite it (docs/REVISION-EXPERTO-2026-11-08.md,
// proposal 1): the app's version, the engine's methodology, the data, the date, the scenario's link and a
// sentence to cite. Every file the app exports carries it: Excel («Acerca_de»), CSV («#» lines that R,
// pandas and most tools skip), JSON («about»), PDF, images and the futures report.
import { scenarioId } from './scenario-labels.js';
import { SIMULATION_METHODOLOGY } from '../simulation-methodology.js';
import { CALIBRATION_ID, DEFAULT_CONFIG } from './default-config.js';
import { linkTooLong, sharedScenario } from './share-link.js';
import { APP_VERSION } from './app-version.js';
import { CREDITS, appFolder } from './credits.js';

/**
 * @param {object|null} config  the scenario exported, including today's rules; null for a generic page link
 * @returns {{ app, version, methodology, calibration, date, day, scenario, scenarioInline, link, cite, caveat }}
 *   `link` is null when the scenario needs a file. Only a CSV carries its complete file code.
 *   `scenarioInline` is `scenario` for the middle of a sentence: «España» keeps its capital
 */
export function exportStamp(config = null, { date = new Date(), origin = appFolder(), budgetPlan = null, squeezePlan = null, preferences = null } = {}) {
  const shared = config ? sharedScenario(config, DEFAULT_CONFIG, budgetPlan, squeezePlan, preferences) : null;
  const link = linkTooLong(shared?.hash) ? null : `${origin}/consola.html${shared?.hash ?? ''}`;
  const day = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  const scenario = !link ? 'Escenario propio (demasiado largo para un enlace, compártelo en JSON)'
    : shared?.custom ? 'Escenario propio (en el enlace)' : 'España, con las reglas de hoy (2026)';
  const stamp = {
    app: `Pensiones Lab ${APP_VERSION}`,
    version: APP_VERSION,
    ...(config ? { scenarioId:scenarioId(config) } : {}),
    methodology: SIMULATION_METHODOLOGY,
    calibration: CALIBRATION_ID,
    date: date.toISOString().slice(0, 10),
    day,
    scenario,
    scenarioInline: scenario.replace(/^Escenario propio/, 'escenario propio'),
    link,
    // The attribution CC BY 4.0 asks for: project, developer and licence (src/shared/credits.js, since 1.76).
    cite: `${CREDITS.identity}, versión ${APP_VERSION}; desarrollo: ${CREDITS.developer} (metodología ${SIMULATION_METHODOLOGY}; datos ${CALIBRATION_ID}). ${scenario}. Consultado el ${day}.${link ? ` ${link}.` : ''} Licencia ${CREDITS.contentLicence}.`,
    licence: `Textos, gráficos y resultados: ${CREDITS.contentLicence} (${CREDITS.contentLicenceHref}). Código: ${CREDITS.codeLicence}.`,
    caveat: 'Simulación con supuestos, no una previsión oficial ni asesoramiento financiero.'
  };
  // CSV can reopen a longer code from disk. Keep it out of JSON's «about» and the public citation.
  if (!link) Object.defineProperty(stamp, 'fileCode', { value: shared.hash });
  return stamp;
}

/** The stamp as «#» lines, before the header of a CSV file. */
export const stampCommentLines = stamp => [
  `# ${stamp.app} · metodología ${stamp.methodology} · datos ${stamp.calibration} · ${stamp.date}${stamp.scenarioId ? ' · '+stamp.scenarioId : ''}`,
  stamp.link ? `# Escenario: ${stamp.link}` : `# Código de archivo: ${stamp.fileCode}`,
  `# Cómo citar: ${stamp.cite}`,
  `# ${stamp.caveat}`
];

/** One line for an image or a printed page. */
export const stampLine = stamp => `${stamp.app} · metodología ${stamp.methodology} · datos ${stamp.calibration} · ${stamp.day}${stamp.scenarioId ? ' · '+stamp.scenarioId : ''}`;
