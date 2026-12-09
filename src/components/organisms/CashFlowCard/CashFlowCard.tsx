import type { CashFlow } from '../../../types/finance.types';
import { formatCurrencyFull } from '../../../utils/formatCurrency';
import styles from './CashFlowCard.module.css';

// ASC-8/ASC-10: flujo de caja siempre visible. Pesos disponibles y Neto van separados; Neto suma los
// dólares a la TRM y resta la tarjeta por pagar (el neto solo en pesos va aparte); Margen libre muestra
// su fórmula con cada término. Las fechas reales de cada tarjeta y los USD de GEM salen tal como llegan.

export type CashFlowLocale = 'es' | 'en';

export interface CashFlowCardProps {
  data: CashFlow;
  locale?: CashFlowLocale;
}

const TEXTS = {
  es: {
    aria: 'Flujo de caja',
    shortfall: (monto: string, fecha: string) => `Te faltan ${monto} el ${fecha}`,
    convertDetail: (convertir: string, disponibles: string) =>
      `Convertir ${convertir} de tus ${disponibles} disponibles`,
    pesos: 'Pesos disponibles',
    net: 'Neto',
    netHintTotal: 'Pesos + dólares a TRM − tarjeta por pagar',
    netHintPesos: 'Pesos disponibles menos la tarjeta por pagar',
    netPesos: 'Neto solo en pesos',
    cards: 'Tarjeta por pagar',
    usuallyPay: (day: number) => `Sueles pagar el ${day}`,
    interestFree: (fecha: string) => `sin intereses hasta el ${fecha}`,
    nextUsualPay: (fecha: string) => `Próximo pago habitual: ${fecha}`,
    dollars: 'Dólares',
    atTrm: 'a TRM',
    margin: 'Margen libre',
    mPesos: 'Pesos disponibles',
    mDollars: 'Dólares a TRM',
    mIncome: 'Ingresos esperados',
    mExtraordinary: 'Extraordinarios',
    mUsd: 'USD esperados',
    mObligations: 'Obligaciones pendientes',
    mCards: 'Tarjeta por pagar',
    mOldCards: 'Débito de la tarjeta',
    nextIncome: 'Próximo ingreso',
    lowest: 'Punto más bajo',
    dayUsd: 'Ingreso en USD',
    dayExtraordinary: 'Extraordinario',
    dayCardObligations: 'Obligaciones con tarjeta',
    dayCardOwed: 'Tarjeta por pagar',
    numberLocale: 'es-CO',
    dateLocale: 'es-CO',
  },
  en: {
    aria: 'Cash flow',
    shortfall: (monto: string, fecha: string) => `Short ${monto} on ${fecha}`,
    convertDetail: (convertir: string, disponibles: string) =>
      `Convert ${convertir} of your ${disponibles} available`,
    pesos: 'Available pesos',
    net: 'Net',
    netHintTotal: 'Pesos + dollars at TRM − credit card balance',
    netHintPesos: 'Available pesos minus the credit card balance',
    netPesos: 'Net, pesos only',
    cards: 'Credit card balance',
    usuallyPay: (day: number) => `You usually pay on the ${ordinal(day)}`,
    interestFree: (fecha: string) => `interest-free until ${fecha}`,
    nextUsualPay: (fecha: string) => `Next usual payment: ${fecha}`,
    dollars: 'Dollars',
    atTrm: 'at TRM',
    margin: 'Free margin',
    mPesos: 'Available pesos',
    mDollars: 'Dollars at TRM',
    mIncome: 'Expected income',
    mExtraordinary: 'Extraordinary',
    mUsd: 'Expected USD',
    mObligations: 'Pending obligations',
    mCards: 'Credit card balance',
    mOldCards: 'Card payment',
    nextIncome: 'Next income',
    lowest: 'Lowest point',
    dayUsd: 'USD income',
    dayExtraordinary: 'Extraordinary',
    dayCardObligations: 'Obligations on card',
    dayCardOwed: 'Credit card balance',
    numberLocale: 'en-US',
    dateLocale: 'en-US',
  },
} as const;

function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

const cop = (n: number) => formatCurrencyFull(n);

export const CashFlowCard = ({ data, locale = 'es' }: CashFlowCardProps) => {
  const t = TEXTS[locale];
  const { tarjeta_por_pagar: tarjeta, dolares, hasta_fin_de_mes: fin, faltante, titular } = data;

  const usd = (n: number) =>
    `${new Intl.NumberFormat(t.numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} USD`;

  // Cifras de la fórmula del margen: en inglés con separadores de miles en-US.
  const fcop = (n: number) =>
    locale === 'en' ? `$ ${new Intl.NumberFormat(t.numberLocale, { maximumFractionDigits: 0 }).format(n)}` : cop(n);

  const longDate = (iso: string | null | undefined): string => {
    const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return iso ?? '';
    return new Intl.DateTimeFormat(t.dateLocale, { day: 'numeric', month: 'long' })
      .format(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  };

  const neto = data.neto_total ?? data.neto_hoy;
  const nextUsual = tarjeta.proximo_pago_habitual ?? tarjeta.proximo_debito;
  const newFormula = fin.formula != null;

  return (
    <section className={styles.card} aria-label={t.aria}>
      {titular ? (
        <div
          className={titular.tipo === 'alcanza' ? styles.line : styles.shortfall}
          data-testid="cash-flow-titular"
          data-tipo={titular.tipo}
          role={titular.tipo === 'alcanza' ? undefined : 'alert'}
        >
          <p>{locale === 'en' ? titular.texto_en : titular.texto}</p>
          {titular.tipo === 'convertir_usd' && titular.usd_a_convertir != null ? (
            <span className={styles.hint}>
              {t.convertDetail(usd(titular.usd_a_convertir), usd(titular.usd_disponibles))}
            </span>
          ) : null}
        </div>
      ) : faltante ? (
        <p className={styles.shortfall} data-testid="cash-flow-faltante" role="alert">
          {t.shortfall(cop(faltante.monto), longDate(faltante.fecha))}
        </p>
      ) : null}

      <div className={styles.figures}>
        <div className={styles.figure} data-testid="cash-flow-pesos">
          <span className={styles.label}>{t.pesos}</span>
          <strong className={styles.value}>{cop(data.pesos_disponibles)}</strong>
        </div>
        <div className={styles.figure} data-testid="cash-flow-neto">
          <span className={styles.label}>{t.net}</span>
          <strong className={`${styles.value} ${neto < 0 ? styles.negative : ''}`}>{cop(neto)}</strong>
          <span className={styles.hint}>{data.neto_total != null ? t.netHintTotal : t.netHintPesos}</span>
        </div>
        {data.neto_solo_pesos != null ? (
          <div className={styles.figure} data-testid="cash-flow-neto-pesos">
            <span className={styles.label}>{t.netPesos}</span>
            <strong className={`${styles.value} ${data.neto_solo_pesos < 0 ? styles.negative : ''}`}>
              {cop(data.neto_solo_pesos)}
            </strong>
            <span className={styles.hint}>{t.netHintPesos}</span>
          </div>
        ) : null}
      </div>

      <div className={styles.figure} data-testid="cash-flow-tarjeta">
        <span className={styles.label}>{t.cards}</span>
        <strong className={styles.value}>{cop(tarjeta.total)}</strong>
        <ul className={styles.list}>
          {tarjeta.por_tarjeta.map((c) => {
            const usualDay = c.dia_habitual_pago ?? c.dia_debito;
            return (
              <li key={`${c.terminacion}-${c.nombre}`} data-testid={`cash-flow-tarjeta-${c.terminacion}`}>
                {c.nombre} · {c.terminacion}: {cop(c.saldo)}
                {usualDay != null || c.limite_sin_intereses ? (
                  <span className={styles.hint}>
                    {' '}
                    {[
                      usualDay != null ? t.usuallyPay(usualDay) : null,
                      c.limite_sin_intereses ? t.interestFree(longDate(c.limite_sin_intereses)) : null,
                    ].filter(Boolean).join(' · ')}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
        {nextUsual ? <span className={styles.hint}>{t.nextUsualPay(longDate(nextUsual))}</span> : null}
      </div>

      <div className={styles.figure} data-testid="cash-flow-dolares">
        <span className={styles.label}>{t.dollars}</span>
        <strong className={styles.value}>{usd(dolares.monto_usd)}</strong>
        <span className={styles.hint}>
          ≈ {cop(dolares.equivalente_cop)} {t.atTrm} {new Intl.NumberFormat(t.numberLocale).format(dolares.trm)}
        </span>
      </div>

      <div className={styles.figure} data-testid="cash-flow-margen">
        <span className={styles.label}>{t.margin}</span>
        <strong className={styles.value}>{cop(fin.margen_libre)}</strong>
        <span className={styles.hint} data-testid="cash-flow-margen-formula">
          {newFormula ? (
            <>
              {fin.formula}.{' '}
              {t.mPesos} {fcop(data.pesos_disponibles)} + {t.mDollars} {fcop(fin.dolares_cop ?? dolares.equivalente_cop)}
              {' '}+ {t.mIncome} {fcop(fin.ingresos)}
              {fin.ingresos_extraordinarios ? ` + ${t.mExtraordinary} ${fcop(fin.ingresos_extraordinarios)}` : ''}
              {' '}+ {t.mUsd} {usd(fin.ingresos_esperados_usd ?? 0)} ≈ {fcop(fin.ingresos_esperados_usd_cop ?? 0)}
              {' '}− {t.mObligations} {fcop(fin.obligaciones)} − {t.mCards} {fcop(fin.debito_tarjeta)}
            </>
          ) : (
            <>
              {t.mIncome} {cop(fin.ingresos)} + {t.mPesos} {cop(data.pesos_disponibles)}
              {' '}− {t.mObligations} {cop(fin.obligaciones)} − {t.mOldCards} {cop(fin.debito_tarjeta)}
            </>
          )}
        </span>
      </div>

      {data.proximo_ingreso ? (
        <p className={styles.line} data-testid="cash-flow-proximo-ingreso">
          {t.nextIncome}: {data.proximo_ingreso.fuente}, {longDate(data.proximo_ingreso.fecha)}
        </p>
      ) : null}
      {data.punto_mas_bajo ? (
        <p className={styles.line} data-testid="cash-flow-punto-bajo">
          {t.lowest}: {longDate(data.punto_mas_bajo.fecha)}, {cop(data.punto_mas_bajo.saldo)}
        </p>
      ) : null}

      <ul className={styles.days}>
        {data.proyeccion.map((d) => (
          <li key={d.fecha} data-testid={`cash-flow-dia-${d.fecha}`}>
            <span>{longDate(d.fecha)}</span>
            <span className={styles.hint}>
              {d.ingresos_usd ? ` ${t.dayUsd} ${usd(d.ingresos_usd)} ≈ ${cop(d.ingresos_usd_cop ?? 0)}` : ''}
              {d.ingresos_extraordinarios ? ` ${t.dayExtraordinary} ${cop(d.ingresos_extraordinarios)}` : ''}
              {d.obligaciones_tarjeta
                ? ` ${t.dayCardObligations} ${cop(d.obligaciones_tarjeta)} · ${t.dayCardOwed} ${cop(d.tarjeta_por_pagar ?? 0)}`
                : ''}
            </span>
            <span className={d.saldo_cop < 0 ? styles.negative : ''}>{cop(d.saldo_cop)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};
