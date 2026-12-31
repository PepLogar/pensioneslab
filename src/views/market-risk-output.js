// The choice that generated the paths owns the citation, even when the console
// has another system or the summary comes from a previous visit.
import { marketRiskBreakdown, marketRiskToCSV } from '../domain/market-risk.js';
import { exportStamp, stampLine, stampCommentLines } from '../shared/citation.js';
import { activeSystemKey } from '../shared/scenario-labels.js';
import { num, share, scaledSetting, settingNumber } from '../shared/number-format.js';
import { MARKET_SHOCK_YEAR } from '../shared/market-shock.js';
import { fanSvg } from './fan-svg.js';

const esc = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function marketRiskOutput(choice, params, agg) {
  const stamp = exportStamp(choice.config, { budgetPlan: choice.budgetPlan, squeezePlan: choice.squeezePlan });
  const system = activeSystemKey(choice.config);
  const shock = choice.config.marketShock;
  const fixed = shock ? `caída fija de ${settingNumber(scaledSetting(-shock))} puntos en ${MARKET_SHOCK_YEAR} según la exposición de la cartera` : `sin caída fija en ${MARKET_SHOCK_YEAR}`;
  const reference = shock && (agg.exposure?.fixed === false || agg.sample === null)
    ? `La referencia excluye las desviaciones aleatorias. Caída fija configurada de ${settingNumber(scaledSetting(-shock))} puntos en ${MARKET_SHOCK_YEAR}, sin efecto por falta de exposición ese año.`
    : `La referencia excluye las desviaciones aleatorias. Referencia y trayectorias ${shock ? 'con ' : ''}${fixed}.`;
  const breakdown = [...marketRiskBreakdown(agg), reference];
  const caption = [stampLine(stamp),
    `${choice.label} · volatilidad ${share(params.sigma, 4)} · colas ${params.tails === 'fat' ? 'gruesas' : 'normales'} · memoria ${num(params.memory, 1)} · semilla ${params.seed}`,
    ...breakdown, ...(stamp.link ? [] : [stamp.scenario]), stamp.caveat];
  const common = { stamp: caption, desc: stamp.cite, axis: '% del PIB del mismo año' };
  const fund = fanSvg(agg.fundFan, agg.base.fundPath, { ...common, title: `Fondo de pensiones · ${choice.label}`, colour: '#009E73' });
  const debt = fanSvg(agg.debtFan, agg.base.debtPath, { ...common, title: `Deuda pública · ${choice.label}`, colour: '#D55E00' });
  const csv = [...stampCommentLines(stamp), '# Sistema calculado · ' + choice.label, '# ' + reference, marketRiskToCSV({ system, params, agg })].join('\n');

  // Both fans in one file, one above the other.
  const height = svg => Number(/height="(\d+)"/.exec(svg)[1]);
  const h = height(fund) + height(debt);
  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${h}" viewBox="0 0 960 ${h}">
<title>Riesgo de mercado · ${esc(choice.label)}</title><desc>${esc(stamp.cite)}</desc>
${fund.replace('<svg ', '<svg x="0" y="0" ')}
${debt.replace('<svg ', `<svg x="0" y="${height(fund)}" `)}
</svg>`;
  return { choice, agg, breakdown, fund, debt, svg, csv };
}
