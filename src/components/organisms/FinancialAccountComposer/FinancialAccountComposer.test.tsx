import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FinancialAccountComposer } from './FinancialAccountComposer';
import type { FinancialAccount } from '../../../types/finance.types';

const ARQ: FinancialAccount = { id: '2', attributes: { name: 'ARQ', currency: 'USD', kind: 'asset', institution: 'ARQ', is_default: false, archived: false, balance: 850, balance_cop: 2954600, exchange_rate: null } };

describe('FinancialAccountComposer (ASC-6)', () => {
  it('crea una cuenta en USD con su tipo y saldo inicial opcional', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    render(<FinancialAccountComposer onCreate={onCreate} onUpdate={vi.fn()} />);
    await userEvent.type(screen.getByLabelText(/Nombre/), 'ARQ');
    await userEvent.click(screen.getByRole('radio', { name: 'USD' }));
    await userEvent.type(screen.getByLabelText(/Saldo inicial/), '850');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ name: 'ARQ', currency: 'USD', kind: 'asset', initial_balance: 850 }));
  });

  it('por defecto la cuenta es en COP y de activo, sin saldo inicial', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    render(<FinancialAccountComposer onCreate={onCreate} onUpdate={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'COP' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Activo' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.type(screen.getByLabelText(/Nombre/), 'Efectivo');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const payload = onCreate.mock.calls[0][0];
    expect(payload).toMatchObject({ name: 'Efectivo', currency: 'COP', kind: 'asset' });
    expect(payload).not.toHaveProperty('initial_balance');
  });

  it('al editar muestra la moneda de la cuenta y guarda sin saldo inicial', async () => {
    const onUpdate = vi.fn().mockResolvedValue(undefined);
    render(<FinancialAccountComposer account={ARQ} onCreate={vi.fn()} onUpdate={onUpdate} />);
    expect(screen.getByRole('radio', { name: 'USD' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByLabelText(/Saldo inicial/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onUpdate).toHaveBeenCalledWith('2', expect.objectContaining({ name: 'ARQ', currency: 'USD', kind: 'asset' }));
  });

  it('exige el nombre', async () => {
    const onCreate = vi.fn();
    render(<FinancialAccountComposer onCreate={onCreate} onUpdate={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(onCreate).not.toHaveBeenCalled();
    expect(screen.getByText(/Escribe el nombre/)).toBeInTheDocument();
  });
});
