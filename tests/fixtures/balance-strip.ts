// ASC-11: datos sintéticos de la línea de saldos. Cifras inventadas, sin personas ni cuentas reales.
//   USD 850 a TRM 4.000 = 850 * 4.000 = 3.400.000 COP  (el ejemplo del diseño: "850,00 USD" y "≈ $ 3.400.000").
//   EUR 120,5 a tasa 4.300 = 120,5 * 4.300 = 518.150 COP.
import type { SummaryResponse } from '../../src/types/finance.types';

export interface BalanceFixture {
  code: string; amount: number; equivalentMain: number; rate: number; rateDate: string | null;
}

export const PESOS_SINTETICOS = 1234567;

export const SALDO_USD: BalanceFixture = {
  code: 'USD', amount: 850, equivalentMain: 3400000, rate: 4000, rateDate: '2026-12-08',
};

export const SALDO_EUR: BalanceFixture = {
  code: 'EUR', amount: 120.5, equivalentMain: 518150, rate: 4300, rateDate: '2026-12-08',
};

// Resumen mínimo del mes para montar el Dashboard (sin runway: la línea de estado dice "Sin datos de flujo").
export const SUMMARY_SINTETICO = {
  period: { month: 12, year: 2026 },
  balance: {
    income_confirmed: 0, income_pending: 0, expense_confirmed: 0, expense_pending: 0, debt_payments_confirmed: 0,
    sinking_fund_contributions: 0, balance_confirmed: 0, balance_total: 0, carryover_from_previous_month: 0, net_balance: 0,
  },
  burn_rate: null, debts: null, financial_context: null, cash_flow_runway: null, savings_goals: [],
} as unknown as SummaryResponse;
