import { formatForeignAmount, formatTrm } from './formatCurrency';

// ASC-11: los formateadores que usaba CashFlowCard por dentro se extraen para reutilizarlos (es-CO).

describe('formateadores de moneda extranjera y TRM', () => {
  it('ASC-11 CA1: formatForeignAmount da dos decimales y el código ("850,00 USD")', () => {
    expect(formatForeignAmount(850, 'USD')).toBe('850,00 USD');
    expect(formatForeignAmount(120.5, 'EUR')).toBe('120,50 EUR');
    expect(formatForeignAmount(1234567.891, 'USD')).toBe('1.234.567,89 USD');
  });

  it('ASC-11 CA1: formatTrm da dos decimales con separadores es-CO ("4.000,00")', () => {
    expect(formatTrm(4000)).toBe('4.000,00');
    expect(formatTrm(3476.5)).toBe('3.476,50');
  });
});
