import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockMedia } from '../../../../tests/helpers/media';

const { fetchFinancialAccounts, createFinancialAccount, recordInitialBalance, createAccountTransfer, updateFinancialAccount } = vi.hoisted(() => ({
  fetchFinancialAccounts: vi.fn(),
  createFinancialAccount: vi.fn(),
  recordInitialBalance: vi.fn(),
  createAccountTransfer: vi.fn(),
  updateFinancialAccount: vi.fn(),
}));
vi.mock('../../../services/financeService', () => ({
  financeService: { fetchFinancialAccounts, createFinancialAccount, recordInitialBalance, createAccountTransfer, updateFinancialAccount },
}));

import { FinancialAccountsPanel } from './FinancialAccountsPanel';

const RESPONSE = {
  data: [
    { id: '1', attributes: { name: 'Principal', currency: 'COP', kind: 'asset', institution: null, is_default: true, archived: false, balance: 1200000, balance_cop: 1200000, exchange_rate: null } },
    { id: '2', attributes: { name: 'ARQ', currency: 'USD', kind: 'asset', institution: 'ARQ', is_default: false, archived: false, balance: 850, balance_cop: 2954600,
      exchange_rate: { currency: 'USD', rate: 3476, rate_date: '2026-12-07', source_date: '2026-12-05', fallback: true, source: 'trm' } } },
  ],
  meta: { main_currency: 'COP', total_cop: 4154600, note: 'Incluye 850,00 USD a TRM de hoy (3.476,00)' },
};

beforeEach(() => {
  mockMedia({ desktop: false });
  fetchFinancialAccounts.mockReset().mockResolvedValue(RESPONSE);
  createAccountTransfer.mockReset().mockResolvedValue({});
});

describe('FinancialAccountsPanel (ASC-6)', () => {
  it('muestra cada saldo en su moneda, el equivalente en COP y el total con la nota de la TRM', async () => {
    render(<FinancialAccountsPanel />);
    const arq = await screen.findByTestId('financial-account-2');
    expect(within(arq).getByText('ARQ')).toBeInTheDocument();
    expect(within(arq).getByTestId('account-balance')).toHaveTextContent(/US\$|USD/);
    expect(within(arq).getByTestId('account-balance-cop')).toHaveTextContent(/2\.954\.600/);
    expect(within(arq).getByText(/último día hábil/)).toBeInTheDocument();
    const principal = screen.getByTestId('financial-account-1');
    expect(within(principal).queryByTestId('account-balance-cop')).toBeNull();
    expect(screen.getByTestId('accounts-total')).toHaveTextContent(/4\.154\.600/);
    expect(screen.getByText('Incluye 850,00 USD a TRM de hoy (3.476,00)')).toBeInTheDocument();
  });

  it('ofrece crear cuenta y trasladar', async () => {
    render(<FinancialAccountsPanel />);
    await screen.findByTestId('financial-account-2');
    expect(screen.getByRole('button', { name: 'Nueva cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trasladar' })).toBeInTheDocument();
  });

  it('no deja editar la Principal mientras llega sin id (aún no hay cuentas creadas)', async () => {
    fetchFinancialAccounts.mockResolvedValue({
      data: [{ id: '', attributes: { ...RESPONSE.data[0].attributes } }],
      meta: { main_currency: 'COP', total_cop: 1200000, note: null },
    });
    render(<FinancialAccountsPanel />);
    const principal = await screen.findByTestId('financial-account-principal');
    expect(principal).toBeDisabled();
  });
});
