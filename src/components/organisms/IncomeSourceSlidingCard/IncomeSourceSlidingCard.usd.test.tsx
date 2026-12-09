// ASC-8 CA4: una fuente de ingreso en USD muestra su monto en USD con el equivalente en COP al lado.
// Contrato: attributes.currency = 'USD', expected_amount en USD y expected_amount_cop con el equivalente a la TRM.
import { render, screen } from '@testing-library/react';
import { IncomeSourceSlidingCard } from './IncomeSourceSlidingCard';
import type { IncomeSource } from '../../../types/finance.types';

const norm = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ');
const base = { name: 'Cliente exterior', expected_day_from: 5, expected_day_to: 8, is_variable: false, classification: 'base' as const, cadence: 'monthly' as const };

describe('IncomeSourceSlidingCard USD con equivalente (ASC-8)', () => {
  it('ASC-8 CA4: muestra "1.700,00 USD" y "≈ $ 5.909.200"', () => {
    const source = { id: '4', attributes: { ...base, expected_amount: 1700, currency: 'USD', expected_amount_cop: 5909200 } } as unknown as IncomeSource;
    render(<IncomeSourceSlidingCard source={source} onEdit={() => {}} onDelete={() => {}} />);
    expect(norm(screen.getByTestId('usd-amount'))).toBe('1.700,00 USD');
    expect(norm(screen.getByTestId('cop-equivalent'))).toBe('≈ $ 5.909.200');
  });

  it('ASC-8 CA4: una fuente en COP no muestra equivalente', () => {
    const source = { id: '5', attributes: { ...base, expected_amount: 3000000 } } as IncomeSource;
    render(<IncomeSourceSlidingCard source={source} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.queryByTestId('usd-amount')).toBeNull();
    expect(screen.queryByTestId('cop-equivalent')).toBeNull();
  });
});
