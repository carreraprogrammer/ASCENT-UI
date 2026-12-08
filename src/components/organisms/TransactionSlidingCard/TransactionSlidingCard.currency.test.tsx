// ASC-6: un movimiento en otra moneda muestra su monto original además del equivalente en COP.
import { render, screen } from '@testing-library/react';
import { TransactionSlidingCard } from './TransactionSlidingCard';
import { TX_78000 } from '../../../../tests/fixtures/transaction';
import type { Transaction } from '../../../types/finance.types';

const category = { categoryCode: 'income', categoryName: 'Ingreso' } as never;

describe('TransactionSlidingCard con moneda (ASC-6)', () => {
  it('muestra el monto original en USD', () => {
    const tx: Transaction = { ...TX_78000, attributes: { ...TX_78000.attributes, transaction_type: 'income', amount: 5909200, currency: 'USD', original_amount: 1700, exchange_rate: 3476 } };
    render(<TransactionSlidingCard transaction={tx} category={category} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.getByTestId('original-amount')).toHaveTextContent(/1\.700,00\s*USD/);
  });

  it('en COP no agrega nada', () => {
    render(<TransactionSlidingCard transaction={TX_78000} category={category} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.queryByTestId('original-amount')).toBeNull();
  });
});
