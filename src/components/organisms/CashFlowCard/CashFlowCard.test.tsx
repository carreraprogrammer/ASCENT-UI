// ASC-8 CA4: la tarjeta de flujo de caja muestra las mismas cifras que GET /api/v1/cash_flow.
// Contrato de UI: componente `CashFlowCard` con prop `data` (CashFlow); cada cifra en su data-testid.
// Nota: la app solo tiene textos en español (no hay capa i18n), por eso no hay variante en inglés.
import { render, screen, within } from '@testing-library/react';
import { CashFlowCard } from './CashFlowCard';
import { CASH_FLOW_NEGATIVO, CASH_FLOW_OK } from '../../../../tests/fixtures/cash-flow';

const text = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ');

describe('CashFlowCard (ASC-8)', () => {
  it('ASC-8 CA4: muestra "Pesos disponibles" y "Neto" como cifras separadas', () => {
    render(<CashFlowCard data={CASH_FLOW_OK} />);
    const pesos = screen.getByTestId('cash-flow-pesos');
    expect(within(pesos).getByText('Pesos disponibles')).toBeInTheDocument();
    expect(text(pesos)).toContain('$ 2.400.000');
    const neto = screen.getByTestId('cash-flow-neto');
    expect(within(neto).getByText('Neto')).toBeInTheDocument();
    expect(text(neto)).toContain('$ 1.300.000');
    expect(screen.queryByText('Disponible real')).toBeNull();
  });

  it('ASC-8 CA4: la tarjeta por pagar muestra el total, cada tarjeta y la fecha del próximo débito', () => {
    render(<CashFlowCard data={CASH_FLOW_OK} />);
    const tc = screen.getByTestId('cash-flow-tarjeta');
    expect(within(tc).getByText('Tarjeta por pagar')).toBeInTheDocument();
    expect(text(tc)).toContain('$ 1.100.000');
    expect(text(tc)).toMatch(/7248.*\$ 900\.000/);
    expect(text(tc)).toMatch(/1322.*\$ 200\.000/);
    expect(text(tc)).toMatch(/26 de diciembre/);
  });

  it('ASC-8 CA4: los dólares se muestran en USD con el equivalente a la TRM y no entran en Pesos disponibles', () => {
    render(<CashFlowCard data={CASH_FLOW_OK} />);
    const usd = screen.getByTestId('cash-flow-dolares');
    expect(text(usd)).toMatch(/850,00 USD/);
    expect(text(usd)).toContain('$ 2.954.600');
    expect(text(usd)).toMatch(/3\.476/);
    expect(text(screen.getByTestId('cash-flow-pesos'))).not.toContain('2.954.600');
  });

  it('ASC-8 CA4: Margen libre muestra su fórmula en pantalla con cada término', () => {
    render(<CashFlowCard data={CASH_FLOW_OK} />);
    const margen = screen.getByTestId('cash-flow-margen');
    expect(within(margen).getByText('Margen libre')).toBeInTheDocument();
    expect(text(margen)).toContain('$ 2.800.000');
    const formula = text(screen.getByTestId('cash-flow-margen-formula'));
    expect(formula).toMatch(/ingresos esperados.*\$ 3\.000\.000/i);
    expect(formula).toMatch(/pesos disponibles.*\$ 2\.400\.000/i);
    expect(formula).toMatch(/obligaciones.*\$ 1\.500\.000/i);
    expect(formula).toMatch(/débito de la tarjeta.*\$ 1\.100\.000/i);
  });

  it('ASC-8 CA4: muestra el próximo ingreso y el punto más bajo antes de él', () => {
    render(<CashFlowCard data={CASH_FLOW_OK} />);
    expect(text(screen.getByTestId('cash-flow-proximo-ingreso'))).toMatch(/Nómina.*15 de diciembre/);
    expect(text(screen.getByTestId('cash-flow-punto-bajo'))).toMatch(/10 de diciembre.*\$ 2\.200\.000/);
  });

  it('ASC-8 CA4: la proyección lista cada día con su saldo en COP', () => {
    render(<CashFlowCard data={CASH_FLOW_OK} />);
    expect(text(screen.getByTestId('cash-flow-dia-2026-12-10'))).toContain('$ 2.200.000');
    expect(text(screen.getByTestId('cash-flow-dia-2026-12-15'))).toContain('$ 5.200.000');
    expect(text(screen.getByTestId('cash-flow-dia-2026-12-26'))).toContain('$ 2.800.000');
  });

  it('ASC-8 CA4: sin faltante no muestra el aviso de faltante', () => {
    render(<CashFlowCard data={CASH_FLOW_OK} />);
    expect(screen.queryByTestId('cash-flow-faltante')).toBeNull();
  });

  it('ASC-8 CA4: en negativo muestra cuánto falta y qué día', () => {
    render(<CashFlowCard data={CASH_FLOW_NEGATIVO} />);
    const f = screen.getByTestId('cash-flow-faltante');
    expect(text(f)).toMatch(/Te faltan \$ 350\.000 el 18 de diciembre/);
    expect(text(screen.getByTestId('cash-flow-neto'))).toContain('-$ 700.000');
  });
});
