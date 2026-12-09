import type { CashFlow } from '../../../types/finance.types';
import { formatCurrencyFull, formatForeignAmount, formatTrm } from '../../../utils/formatCurrency';
import styles from './BalanceStrip.module.css';

// ASC-11: línea de saldos. Es texto (sin role ni onClick). Sin dato (pesos nulo) no renderiza nada.

export interface ForeignBalance {
  code: string;
  amount: number;
  equivalentMain: number;
  rate: number;
  rateDate: string | null;
}

export interface BalanceStripProps {
  pesos: number | null;
  foreign: ForeignBalance[];
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// "2026-12-08" -> "8 dic", leído por partes del texto para no depender de la zona horaria.
const formatRateDate = (iso: string | null): string | null => {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month}` : null;
};

const currencyName = (code: string): string => (code === 'USD' ? 'Dólares' : code);

export const cashFlowToBalances = (cashFlow: CashFlow | null | undefined): BalanceStripProps => {
  if (!cashFlow) return { pesos: null, foreign: [] };
  const { dolares } = cashFlow;
  // Sin cuentas en dólares la API devuelve monto 0 y tasa nula: no hay saldo extranjero que mostrar.
  const hasUsd = dolares != null && dolares.trm != null && dolares.equivalente_cop != null;
  return {
    pesos: cashFlow.pesos_disponibles,
    foreign: hasUsd
      ? [{
        code: 'USD',
        amount: dolares.monto_usd,
        equivalentMain: dolares.equivalente_cop,
        rate: dolares.trm,
        rateDate: dolares.fecha_trm ?? null,
      }]
      : [],
  };
};

export const BalanceStrip = ({ pesos, foreign }: BalanceStripProps) => {
  if (pesos == null) return null;
  const first = foreign[0];
  const date = first ? formatRateDate(first.rateDate) : null;

  return (
    <div className={styles.strip}>
      <span className={styles.title}>Saldos</span>
      <span className={styles.group}>
        <span className={styles.label}>Pesos</span>
        <span className={styles.amount}>{formatCurrencyFull(pesos)}</span>
      </span>
      {foreign.map((b) => (
        <span key={b.code} className={styles.group}>
          <span className={styles.label}>{currencyName(b.code)}</span>
          <span className={styles.amount}>{formatForeignAmount(b.amount, b.code)}</span>
          <span className={styles.equivalent}>{`≈ ${formatCurrencyFull(b.equivalentMain)}`}</span>
        </span>
      ))}
      {first ? (
        <span className={styles.rate}>{`TRM ${formatTrm(first.rate)}${date ? ` · ${date}` : ''}`}</span>
      ) : null}
    </div>
  );
};
