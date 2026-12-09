// ASC-10: la tarjeta de flujo de caja con dólares, fechas reales de cada tarjeta, GEM semanal en USD e ingresos extraordinarios.
// Contrato de UI esperado (el constructor lo cumple):
//  - `CashFlowCard` acepta la prop opcional `locale: 'es' | 'en'` (por defecto 'es'); el titular pinta `titular.texto` o `titular.texto_en`.
//  - data-testid nuevos: cash-flow-titular (con data-tipo), cash-flow-neto-pesos, cash-flow-tarjeta-<terminacion>,
//    y las filas de proyección existentes cash-flow-dia-<fecha> con el USD y los extraordinarios.
import { render, screen, within } from '@testing-library/react';
import { CashFlowCard } from './CashFlowCard';
import {
  CASH_FLOW_ALCANZA,
  CASH_FLOW_CONVERTIR_USD,
  CASH_FLOW_FALTANTE_ASC10,
  MARGEN_FORMULA,
  TITULAR_CONVERTIR_USD,
} from '../../../../tests/fixtures/cash-flow-asc10';

const text = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ');

describe('CashFlowCard: titular (ASC-10 CA1)', () => {
  it('ASC-10 CA1: faltan pesos pero alcanzan los dólares, el titular dice cuánto convertir, qué día y de cuántos USD (es)', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} />);
    const titular = screen.getByTestId('cash-flow-titular');
    expect(titular).toHaveAttribute('data-tipo', 'convertir_usd');
    expect(text(titular)).toContain(TITULAR_CONVERTIR_USD.texto);
    expect(text(titular)).toMatch(/500,00 USD/);
    expect(text(titular)).toMatch(/1\.000,00 USD/);
    expect(text(titular)).not.toMatch(/te faltan/i);
  });

  it('ASC-10 CA1: faltan pesos pero alcanzan los dólares, el titular dice cuánto convertir (en)', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} locale="en" />);
    const titular = screen.getByTestId('cash-flow-titular');
    expect(text(titular)).toContain(TITULAR_CONVERTIR_USD.texto_en);
    expect(text(titular)).toMatch(/500\.00 USD/);
    expect(text(titular)).toMatch(/1,000\.00 USD/);
    expect(text(titular)).not.toContain('Convierte');
    expect(text(titular)).not.toMatch(/te faltan/i);
  });

  it('ASC-10 CA1: sin alcanzar ni con dólares dice "Te faltan" con monto y día (es) y "Short" (en)', () => {
    const { unmount } = render(<CashFlowCard data={CASH_FLOW_FALTANTE_ASC10} />);
    const es = screen.getByTestId('cash-flow-titular');
    expect(es).toHaveAttribute('data-tipo', 'faltante');
    expect(text(es)).toContain('Te faltan $1.738.000 el 24 de diciembre');
    expect(text(es)).not.toMatch(/convierte/i);
    unmount();

    render(<CashFlowCard data={CASH_FLOW_FALTANTE_ASC10} locale="en" />);
    const en = screen.getByTestId('cash-flow-titular');
    expect(text(en)).toContain('Short COP 1,738,000 on December 24');
    expect(text(en)).not.toContain('Te faltan');
  });

  it('ASC-10 CA1: cuando alcanza, el titular lo dice y no menciona faltantes ni conversión', () => {
    render(<CashFlowCard data={CASH_FLOW_ALCANZA} />);
    const titular = screen.getByTestId('cash-flow-titular');
    expect(titular).toHaveAttribute('data-tipo', 'alcanza');
    expect(text(titular)).toContain('Te alcanza hasta fin de mes');
    expect(text(titular)).not.toMatch(/te faltan|convierte/i);
    expect(screen.queryByTestId('cash-flow-faltante')).toBeNull();
  });
});

describe('CashFlowCard: neto y margen libre (ASC-10 CA7)', () => {
  it('ASC-10 CA7: Neto es neto_total (4.776.000) y el neto solo en pesos va aparte (1.300.000)', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} />);
    const neto = screen.getByTestId('cash-flow-neto');
    expect(within(neto).getByText('Neto')).toBeInTheDocument();
    expect(text(neto)).toContain('$ 4.776.000');
    expect(text(neto)).not.toContain('1.300.000');
    const soloPesos = screen.getByTestId('cash-flow-neto-pesos');
    expect(within(soloPesos).getByText('Neto solo en pesos')).toBeInTheDocument();
    expect(text(soloPesos)).toContain('$ 1.300.000');
  });

  it('ASC-10 CA7: los rótulos de neto salen en inglés con locale="en"', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} locale="en" />);
    expect(within(screen.getByTestId('cash-flow-neto')).getByText('Net')).toBeInTheDocument();
    expect(within(screen.getByTestId('cash-flow-neto-pesos')).getByText('Net, pesos only')).toBeInTheDocument();
  });

  it('ASC-10 CA7: Margen libre muestra 11.061.600, la fórmula de la API y sus términos con dólares y USD esperado', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} />);
    const margen = screen.getByTestId('cash-flow-margen');
    expect(within(margen).getByText('Margen libre')).toBeInTheDocument();
    expect(text(margen)).toContain('$ 11.061.600');
    const formula = text(screen.getByTestId('cash-flow-margen-formula'));
    expect(formula).toContain(MARGEN_FORMULA);
    expect(formula).toMatch(/pesos disponibles.*\$ 2\.500\.000/i);
    expect(formula).toMatch(/dólares.*\$ 3\.476\.000/i);
    expect(formula).toMatch(/ingresos esperados.*\$ 3\.000\.000/i);
    expect(formula).toMatch(/USD esperados.*600,00 USD.*\$ 2\.085\.600/i);
    expect(formula).toMatch(/\+ Extraordinarios \$ 2\.000\.000/);
    expect(formula).not.toMatch(/incluye/i);
    expect(formula).toMatch(/obligaciones.*\$ 800\.000/i);
    expect(formula).toMatch(/tarjeta por pagar.*\$ 1\.200\.000/i);
  });

  it('ASC-10 CA7: los extraordinarios son un término aparte: ingresos esperados 3.000.000 (sin ellos) + extraordinarios 2.000.000 (es y en)', () => {
    const { unmount } = render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} />);
    const es = text(screen.getByTestId('cash-flow-margen-formula'));
    expect(es).toMatch(/Ingresos esperados \$ 3\.000\.000 \+ Extraordinarios \$ 2\.000\.000/);
    expect(es).not.toContain('$ 5.000.000');
    unmount();
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} locale="en" />);
    const en = text(screen.getByTestId('cash-flow-margen-formula'));
    expect(en).toMatch(/Expected income .*3,000,000.* \+ Extraordinary .*2,000,000/);
    expect(en).not.toMatch(/includes/i);
  });

  it('ASC-10 CA7: el margen libre en inglés rotula "Free margin"', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} locale="en" />);
    expect(within(screen.getByTestId('cash-flow-margen')).getByText('Free margin')).toBeInTheDocument();
  });
});

describe('CashFlowCard: fechas por tarjeta (ASC-10 CA2)', () => {
  it('ASC-10 CA2: cada tarjeta dice el día en que sueles pagar y hasta cuándo sin intereses (es)', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} />);
    const t7248 = text(screen.getByTestId('cash-flow-tarjeta-7248'));
    expect(t7248).toMatch(/Sueles pagar el 24/);
    expect(t7248).toMatch(/sin intereses hasta el 10 de enero/);
    const t1322 = text(screen.getByTestId('cash-flow-tarjeta-1322'));
    expect(t1322).toMatch(/Sueles pagar el 25/);
    expect(t1322).toMatch(/sin intereses hasta el 8 de enero/);
  });

  it('ASC-10 CA2: cada tarjeta dice el día en que sueles pagar y hasta cuándo sin intereses (en)', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} locale="en" />);
    const t7248 = text(screen.getByTestId('cash-flow-tarjeta-7248'));
    expect(t7248).toMatch(/You usually pay on the 24th/);
    expect(t7248).toMatch(/interest-free until January 10/);
    const t1322 = text(screen.getByTestId('cash-flow-tarjeta-1322'));
    expect(t1322).toMatch(/You usually pay on the 25th/);
    expect(t1322).toMatch(/interest-free until January 8/);
  });

  it('ASC-10 CA2: ningún texto de la tarjeta dice "débito automático" ni "próximo débito" (es y en)', () => {
    for (const locale of ['es', 'en'] as const) {
      const { container, unmount } = render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} locale={locale} />);
      expect(text(container)).not.toMatch(/d[eé]bito autom[aá]tico|pr[oó]ximo d[eé]bito|automatic debit|next debit/i);
      unmount();
    }
  });
});

describe('CashFlowCard: proyección con USD y extraordinarios (ASC-10 CA3, CA5)', () => {
  it('ASC-10 CA3: el jueves 17 de diciembre muestra 200,00 USD de GEM con su equivalente en COP, sin sumarlos a los pesos', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} />);
    const fila = text(screen.getByTestId('cash-flow-dia-2026-12-17'));
    expect(fila).toMatch(/200,00 USD/);
    expect(fila).toContain('$ 695.200');
    expect(fila).toContain('$ 1.700.000');
    expect(text(screen.getByTestId('cash-flow-dia-2026-12-24'))).toMatch(/200,00 USD/);
    expect(text(screen.getByTestId('cash-flow-dia-2026-12-31'))).toMatch(/200,00 USD/);
  });

  it('ASC-10 CA3: en inglés el jueves muestra 200.00 USD y un día sin pago en USD no muestra USD', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} locale="en" />);
    expect(text(screen.getByTestId('cash-flow-dia-2026-12-17'))).toMatch(/200\.00 USD/);
    expect(text(screen.getByTestId('cash-flow-dia-2026-12-22'))).not.toMatch(/USD/);
  });

  it('ASC-10 CA5: el ingreso extraordinario esperado aparece en su día con su monto (es y en)', () => {
    const { unmount } = render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} />);
    const es = text(screen.getByTestId('cash-flow-dia-2026-12-20'));
    expect(es).toMatch(/Extraordinario/);
    expect(es).toContain('$ 2.000.000');
    unmount();
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} locale="en" />);
    expect(text(screen.getByTestId('cash-flow-dia-2026-12-20'))).toMatch(/Extraordinary/);
  });

  it('ASC-10 CA4: la obligación pagada con tarjeta se rotula como de tarjeta y la tarjeta por pagar sube ese día', () => {
    render(<CashFlowCard data={CASH_FLOW_CONVERTIR_USD} />);
    const fila = text(screen.getByTestId('cash-flow-dia-2026-12-22'));
    expect(fila).toMatch(/con tarjeta.*\$ 800\.000/i);
    expect(fila).toMatch(/tarjeta por pagar.*\$ 2\.000\.000/i);
    expect(fila).toContain('$ 3.700.000');
  });
});
