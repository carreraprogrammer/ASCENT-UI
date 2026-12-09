import type { CashFlow } from '../../../types/finance.types';
import { formatCurrencyFull } from '../../../utils/formatCurrency';
import styles from './CashFlowCard.module.css';

// ASC-8: flujo de caja siempre visible. Pesos disponibles y Neto van separados; los dólares
// no entran en pesos disponibles ni en el margen; Margen libre muestra su fórmula.

export interface CashFlowCardProps {
  data: CashFlow;
}

const cop = (n: number) => formatCurrencyFull(n);

const usd = (n: number) =>
  `${new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} USD`;

const longDate = (iso: string | null | undefined): string => {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso ?? '';
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long' })
    .format(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
};

export const CashFlowCard = ({ data }: CashFlowCardProps) => {
  const { tarjeta_por_pagar: tarjeta, dolares, hasta_fin_de_mes: fin, faltante } = data;

  return (
    <section className={styles.card} aria-label="Flujo de caja">
      {faltante ? (
        <p className={styles.shortfall} data-testid="cash-flow-faltante" role="alert">
          Te faltan {cop(faltante.monto)} el {longDate(faltante.fecha)}
        </p>
      ) : null}

      <div className={styles.figures}>
        <div className={styles.figure} data-testid="cash-flow-pesos">
          <span className={styles.label}>Pesos disponibles</span>
          <strong className={styles.value}>{cop(data.pesos_disponibles)}</strong>
        </div>
        <div className={styles.figure} data-testid="cash-flow-neto">
          <span className={styles.label}>Neto</span>
          <strong className={`${styles.value} ${data.neto_hoy < 0 ? styles.negative : ''}`}>{cop(data.neto_hoy)}</strong>
          <span className={styles.hint}>Pesos disponibles menos la tarjeta por pagar</span>
        </div>
      </div>

      <div className={styles.figure} data-testid="cash-flow-tarjeta">
        <span className={styles.label}>Tarjeta por pagar</span>
        <strong className={styles.value}>{cop(tarjeta.total)}</strong>
        <ul className={styles.list}>
          {tarjeta.por_tarjeta.map((t) => (
            <li key={`${t.terminacion}-${t.nombre}`}>
              {t.nombre} · {t.terminacion}: {cop(t.saldo)}
            </li>
          ))}
        </ul>
        {tarjeta.proximo_debito ? (
          <span className={styles.hint}>Próximo débito: {longDate(tarjeta.proximo_debito)}</span>
        ) : null}
      </div>

      <div className={styles.figure} data-testid="cash-flow-dolares">
        <span className={styles.label}>Dólares</span>
        <strong className={styles.value}>{usd(dolares.monto_usd)}</strong>
        <span className={styles.hint}>
          ≈ {cop(dolares.equivalente_cop)} a TRM {new Intl.NumberFormat('es-CO').format(dolares.trm)}
        </span>
      </div>

      <div className={styles.figure} data-testid="cash-flow-margen">
        <span className={styles.label}>Margen libre</span>
        <strong className={styles.value}>{cop(fin.margen_libre)}</strong>
        <span className={styles.hint} data-testid="cash-flow-margen-formula">
          Ingresos esperados {cop(fin.ingresos)} + Pesos disponibles {cop(data.pesos_disponibles)}
          {' '}− Obligaciones pendientes {cop(fin.obligaciones)} − Débito de la tarjeta {cop(fin.debito_tarjeta)}
        </span>
      </div>

      {data.proximo_ingreso ? (
        <p className={styles.line} data-testid="cash-flow-proximo-ingreso">
          Próximo ingreso: {data.proximo_ingreso.fuente}, {longDate(data.proximo_ingreso.fecha)}
        </p>
      ) : null}
      {data.punto_mas_bajo ? (
        <p className={styles.line} data-testid="cash-flow-punto-bajo">
          Punto más bajo: {longDate(data.punto_mas_bajo.fecha)}, {cop(data.punto_mas_bajo.saldo)}
        </p>
      ) : null}

      <ul className={styles.days}>
        {data.proyeccion.map((d) => (
          <li key={d.fecha} data-testid={`cash-flow-dia-${d.fecha}`}>
            <span>{longDate(d.fecha)}</span>
            <span className={d.saldo_cop < 0 ? styles.negative : ''}>{cop(d.saldo_cop)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};
