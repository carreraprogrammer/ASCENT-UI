// ASC-8 CA4: en la lista de transacciones, un monto en USD se ve en USD con su equivalente en COP al lado.
import { render, screen } from '@testing-library/react';
import { TransactionSlidingCard } from './TransactionSlidingCard';
import { TX_78000 } from '../../../../tests/fixtures/transaction';
import type { Transaction } from '../../../types/finance.types';

const category = { categoryCode: 'income', categoryName: 'Ingreso' } as never;
const norm = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ');

describe('TransactionSlidingCard USD con equivalente (ASC-8)', () => {
  it('ASC-8 CA4: el monto principal es "1.700,00 USD" y el equivalente "$ 5.909.200" va al lado', () => {
    const tx: Transaction = { ...TX_78000, attributes: { ...TX_78000.attributes, transaction_type: 'income', amount: 5909200, currency: 'USD', original_amount: 1700, exchange_rate: 3476 } };
    render(<TransactionSlidingCard transaction={tx} category={category} onEdit={() => {}} onDelete={() => {}} />);
    expect(norm(screen.getByTestId('usd-amount'))).toBe('1.700,00 USD');
    expect(norm(screen.getByTestId('cop-equivalent'))).toBe('≈ $ 5.909.200');
  });

  it('ASC-8 CA4: en COP no hay equivalente', () => {
    render(<TransactionSlidingCard transaction={TX_78000} category={category} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.queryByTestId('usd-amount')).toBeNull();
    expect(screen.queryByTestId('cop-equivalent')).toBeNull();
  });
});
