import { CURRENT_SPAIN as PREVIOUS } from './current-spain-v8.js';

// 2.0.0 (Mesa 004 closure, Pep, 2/12/2026): the five systems open on 1 January 2026 with Eurostat's 2025 close of
// general government debt, 1,698,355 M€ (O). The base row is the 2026 snapshot, so its debt is that opening plus the
// 2026 deficit of these same accounts, counted once (R): 1,698,355 + 42,876 = 1,741,231 M€, the end of 2026 of
// Transición v1.5 too (1,741.2 mm€). Contrast only, never the opening: the BdE's 1,743,967 M€ observed on 31 July 2026
// (the opening up to v8, 1.113) and its 1,767,000 M€ of September 2026 (note of 17/11/2026, 100.3 % of GDP).
const million = 1e6;
const debtOpening2026 = 1698355 * million;
const deficit2026 = PREVIOUS.base.totalSpending - PREVIOUS.base.totalRevenue;
const debt = debtOpening2026 + deficit2026;
const debtContrast = Object.freeze({ bde20260731: PREVIOUS.observed.debt, bde202609: 1767000 * million });

export const CURRENT_SPAIN = Object.freeze({ ...PREVIOUS,
  id: 'es-current-2026-12-02-v9', previousCalibration: PREVIOUS.id,
  observed: Object.freeze({ ...PREVIOUS.observed, debt, debtPeriod: '2026-12-31', debtOpening2026, debtOpeningPeriod: '2025-12-31',
    deficit2026, debtContrast }),
  base: Object.freeze({ ...PREVIOUS.base, debt }),
  methods: Object.freeze({ ...PREVIOUS.methods,
    debt: 'Eurostat 2025 close of general government debt (1 January 2026, O) plus the 2026 deficit of these opening accounts, counted once (R). The BdE figures of 31 July and September 2026 are contrast only.' }),
  sources: Object.freeze({ ...PREVIOUS.sources,
    debt: 'https://ec.europa.eu/eurostat/databrowser/view/gov_10dd_edpt1/default/table',
    debtContrast: 'https://www.bde.es/webbde/es/estadis/infoest/a11b.pdf' })
});
