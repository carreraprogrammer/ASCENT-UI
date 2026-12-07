import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccountTransferComposer } from './AccountTransferComposer';
import type { FinancialAccount } from '../../../types/finance.types';

const acc = (id: string, name: string, currency: 'COP' | 'USD', extra: Partial<FinancialAccount['attributes']> = {}): FinancialAccount => ({
  id, attributes: { name, currency, kind: 'asset', institution: null, is_default: id === '1', archived: false, balance: 0, balance_cop: 0, exchange_rate: null, ...extra },
});
const PRINCIPAL = acc('1', 'Principal', 'COP');
const AHORROS = acc('3', 'Ahorros', 'COP');
const ARQ = acc('2', 'ARQ', 'USD', { exchange_rate: { currency: 'USD', rate: 3476, rate_date: '2026-12-07', source_date: '2026-12-05', fallback: true, source: 'trm' } });

const pick = async (label: RegExp, value: string) => userEvent.selectOptions(screen.getByLabelText(label), value);

describe('AccountTransferComposer (ASC-6)', () => {
  it('con la misma moneda pide un solo monto', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AccountTransferComposer accounts={[PRINCIPAL, AHORROS, ARQ]} onSubmit={onSubmit} />);
    await pick(/Desde/, '1');
    await pick(/Hacia/, '3');
    expect(screen.queryByLabelText(/Entra/)).toBeNull();
    await userEvent.type(screen.getByLabelText(/Monto/), '100000');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar traslado' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ from_account_id: 1, to_account_id: 3, from_amount: 100000, to_amount: 100000 }));
  });

  it('con monedas distintas pide los dos montos reales y muestra la tasa implícita frente a la TRM', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AccountTransferComposer accounts={[PRINCIPAL, ARQ]} onSubmit={onSubmit} />);
    await pick(/Desde/, '2');
    await pick(/Hacia/, '1');
    await userEvent.type(screen.getByLabelText(/Sale \(USD\)/), '1700');
    await userEvent.type(screen.getByLabelText(/Entra \(COP\)/), '5800000');
    expect(screen.getByTestId('implied-rate')).toHaveTextContent(/3\.411,76/);
    expect(screen.getByTestId('implied-rate')).toHaveTextContent(/TRM/);
    await userEvent.click(screen.getByRole('button', { name: 'Registrar traslado' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ from_account_id: 2, to_account_id: 1, from_amount: 1700, to_amount: 5800000 }));
  });

  it('reintentar el mismo envío reutiliza la llave de idempotencia', async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error('Red caída')).mockResolvedValueOnce(undefined);
    render(<AccountTransferComposer accounts={[PRINCIPAL, AHORROS]} onSubmit={onSubmit} />);
    await pick(/Desde/, '1');
    await pick(/Hacia/, '3');
    await userEvent.type(screen.getByLabelText(/Monto/), '5000');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar traslado' }));
    expect(await screen.findByText('Red caída')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Registrar traslado' }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onSubmit.mock.calls[0][0].client_key).toBeTruthy();
    expect(onSubmit.mock.calls[1][0].client_key).toBe(onSubmit.mock.calls[0][0].client_key);
  });

  it('no deja trasladar a la misma cuenta', async () => {
    const onSubmit = vi.fn();
    render(<AccountTransferComposer accounts={[PRINCIPAL, AHORROS]} onSubmit={onSubmit} />);
    await pick(/Desde/, '1');
    await pick(/Hacia/, '1');
    await userEvent.type(screen.getByLabelText(/Monto/), '5000');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar traslado' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/dos cuentas distintas/)).toBeInTheDocument();
  });
});
