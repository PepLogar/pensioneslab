// Pension paid by the system, after calendar cuts, in real euros per month.
// A hypothetical rescue does not change the rate used by the alarm.
import { pensionToWage } from '../sustainability.js';
import { euros } from '../shared/number-format.js';

export function retirementIncome(row) {
  const pensionMonthly = Number.isFinite(row?.averagePensionAnnual) ? row.averagePensionAnnual / 12 : null;
  const ratio = pensionToWage(row);
  return { pensionMonthly, pensionPct: ratio === null ? null : ratio * 100 };
}

export function incomeBreakdown(row) {
  const { pensionMonthly } = retirementIncome(row);
  return pensionMonthly === null ? '—' : `Pensión ${euros(pensionMonthly)}/mes`;
}
