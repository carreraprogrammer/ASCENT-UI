import { render, screen } from '@testing-library/react';
import { PESOS_SINTETICOS, SALDO_EUR, SALDO_USD } from '../../../../tests/fixtures/balance-strip';
import type { CashFlow } from '../../../types/finance.types';
import { BalanceStrip, cashFlowToBalances } from './BalanceStrip';

// ASC-11: línea de saldos. Los rótulos del diseño aprobado van en español (la app es es-CO); no hay variante en inglés.

describe('BalanceStrip', () => {
  it('ASC-11 CA1: muestra el monto en pesos y, por cada saldo extranjero, monto, código y equivalente', () => {
    render(<BalanceStrip pesos={PESOS_SINTETICOS} foreign={[SALDO_USD]} />);
    expect(screen.getByText('Saldos')).toBeInTheDocument();
    expect(screen.getByText('Pesos')).toBeInTheDocument();
    expect(screen.getByText('$ 1.234.567')).toBeInTheDocument();
    expect(screen.getByText('Dólares')).toBeInTheDocument();
    expect(screen.getByText('850,00 USD')).toBeInTheDocument();
    expect(screen.getByText('≈ $ 3.400.000')).toBeInTheDocument();
  });

  it('ASC-11 CA1: la tasa va con su fecha a la derecha ("TRM 4.000,00 · 8 dic")', () => {
    render(<BalanceStrip pesos={PESOS_SINTETICOS} foreign={[SALDO_USD]} />);
    expect(screen.getByText('TRM 4.000,00 · 8 dic')).toBeInTheDocument();
  });

  it('ASC-11 CA1: sin fecha de la tasa se omite la fecha y queda "TRM 4.000,00"', () => {
    render(<BalanceStrip pesos={PESOS_SINTETICOS} foreign={[{ ...SALDO_USD, rateDate: null }]} />);
    expect(screen.getByText('TRM 4.000,00')).toBeInTheDocument();
  });

  it('ASC-11 CA1: el orden es Saldos, Pesos, grupo extranjero y tasa', () => {
    render(<BalanceStrip pesos={PESOS_SINTETICOS} foreign={[SALDO_USD]} />);
    const order = ['Saldos', 'Pesos', 'Dólares', 'TRM 4.000,00 · 8 dic'].map((t) => screen.getByText(t));
    for (let i = 0; i < order.length - 1; i += 1) {
      expect(order[i].compareDocumentPosition(order[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('ASC-11 CA2: sin saldos extranjeros solo aparecen Saldos y Pesos, sin grupo extranjero ni tasa', () => {
    const { container } = render(<BalanceStrip pesos={PESOS_SINTETICOS} foreign={[]} />);
    expect(screen.getByText('Saldos')).toBeInTheDocument();
    expect(screen.getByText('Pesos')).toBeInTheDocument();
    expect(screen.getByText('$ 1.234.567')).toBeInTheDocument();
    expect(screen.queryByText('Dólares')).toBeNull();
    expect(container.textContent).not.toMatch(/USD|≈|TRM/u);
  });

  it('ASC-11 CA3: con dos monedas extranjeras muestra las dos, cada una con su rótulo, monto y equivalente', () => {
    render(<BalanceStrip pesos={PESOS_SINTETICOS} foreign={[SALDO_USD, SALDO_EUR]} />);
    expect(screen.getByText('Dólares')).toBeInTheDocument();
    expect(screen.getByText('850,00 USD')).toBeInTheDocument();
    expect(screen.getByText('≈ $ 3.400.000')).toBeInTheDocument();
    // Una moneda que no es USD se rotula con su código.
    expect(screen.getByText('EUR')).toBeInTheDocument();
    expect(screen.getByText('120,50 EUR')).toBeInTheDocument();
    expect(screen.getByText('≈ $ 518.150')).toBeInTheDocument();
  });

  it('ASC-11 CA3: la tasa de la derecha es la del primer saldo extranjero y aparece una sola vez', () => {
    render(<BalanceStrip pesos={PESOS_SINTETICOS} foreign={[SALDO_USD, SALDO_EUR]} />);
    expect(screen.getAllByText(/^TRM /u)).toHaveLength(1);
    expect(screen.getByText('TRM 4.000,00 · 8 dic')).toBeInTheDocument();
  });

  it('ASC-11 CA4: sin dato (pesos nulo) no renderiza nada', () => {
    const { container } = render(<BalanceStrip pesos={null} foreign={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('ASC-11 CA4: con pesos nulo tampoco renderiza los saldos extranjeros', () => {
    const { container } = render(<BalanceStrip pesos={null} foreign={[SALDO_USD]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('ASC-11 CA1: es texto, no un control: sin role ni onClick, sin botones ni enlaces', () => {
    const { container } = render(<BalanceStrip pesos={PESOS_SINTETICOS} foreign={[SALDO_USD]} />);
    expect(container.querySelector('[role]')).toBeNull();
    expect(container.querySelector('button, a, input, select, [tabindex]')).toBeNull();
  });

  it('ASC-11 CA2: una cuenta sin dólares (monto 0 y tasa nula en la API) no produce saldo extranjero', () => {
    const sinDolares = {
      pesos_disponibles: PESOS_SINTETICOS,
      dolares: { monto_usd: 0, equivalente_cop: null, trm: null, fecha_trm: null },
    } as unknown as CashFlow;
    expect(cashFlowToBalances(sinDolares)).toEqual({ pesos: PESOS_SINTETICOS, foreign: [] });
  });

  it('ASC-11 CA1: con dólares y tasa, la API se traduce a un saldo en USD', () => {
    const conDolares = {
      pesos_disponibles: PESOS_SINTETICOS,
      dolares: { monto_usd: 850, equivalente_cop: 3400000, trm: 4000, fecha_trm: '2026-12-08' },
    } as unknown as CashFlow;
    expect(cashFlowToBalances(conDolares).foreign).toEqual([SALDO_USD]);
  });
});
