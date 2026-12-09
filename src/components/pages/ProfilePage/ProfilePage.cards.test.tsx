// ASC-10 CA6: "Mi perfil → Cuentas y monedas" muestra y edita la terminación y las tres fechas de cada tarjeta.
// Contrato de UI esperado: en la fila de la tarjeta (financial-account-<id>) los datos van en
//   data-testid account-terminacion, account-dia-corte, account-dia-limite-pago, account-dia-habitual-pago, account-fechas-supuestas;
// el editor ("Editar cuenta") de una tarjeta trae los campos con etiquetas "Terminación", "Día de corte", "Día límite de pago",
// "Día en que sueles pagar" y "Guardar cambios" llama financeService.updateFinancialAccount(id, { terminacion, dia_corte, ... })
// (que hace PATCH /api/v1/financial_accounts/:id). La app no tiene capa i18n: los textos de este panel son solo en español.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { mockMedia } from '../../../../tests/helpers/media';
import { AgentUIProvider } from '../../../contexts/AgentUIContext';
import { useAuthStore } from '../../../store/authStore';

const { fetchFinancialAccounts, updateFinancialAccount } = vi.hoisted(() => ({
  fetchFinancialAccounts: vi.fn(),
  updateFinancialAccount: vi.fn(),
}));
vi.mock('../../../services/financeService', () => ({
  financeService: {
    fetchFinancialAccounts, updateFinancialAccount,
    createFinancialAccount: vi.fn(), recordInitialBalance: vi.fn(), createAccountTransfer: vi.fn(),
  },
}));
vi.mock('../../molecules/AgentEventRenderer', () => ({ AgentEventRenderer: () => null }));
vi.mock('../../molecules/CompletenessIndicator', () => ({ CompletenessIndicator: () => null }));
// La hoja IonModal no recibe eventos en jsdom: el modal se sustituye por un diálogo simple (el editor de producción sigue siendo CrudModal).
vi.mock('../../molecules/CrudModal', () => ({
  CrudModal: ({ isOpen, title, children }: { isOpen: boolean; title: string; children: React.ReactNode }) =>
    isOpen ? <div role="dialog" aria-label={title}>{children}</div> : null,
}));

import { ProfilePage } from './ProfilePage';

const card = (id: string, name: string, extra: Record<string, unknown>) => ({
  id,
  attributes: {
    name, currency: 'COP', kind: 'liability', institution: null, is_default: false, archived: false,
    balance: 300000, balance_cop: 300000, exchange_rate: null, ...extra,
  },
});

const RESPONSE = {
  data: [
    { id: '1', attributes: { name: 'Principal', currency: 'COP', kind: 'asset', institution: null, is_default: true, archived: false, balance: 2500000, balance_cop: 2500000, exchange_rate: null,
      terminacion: null, dia_corte: null, dia_limite_pago: null, dia_habitual_pago: null, fechas_supuestas: false } },
    card('3', 'LifeMiles gastos', { terminacion: '7248', dia_corte: 24, dia_limite_pago: 10, dia_habitual_pago: 24, fechas_supuestas: false }),
    card('4', 'Suscripciones', { terminacion: '1322', dia_corte: 25, dia_limite_pago: 8, dia_habitual_pago: 25, fechas_supuestas: true }),
  ],
  meta: { main_currency: 'COP', total_cop: 1900000, note: null },
};

const renderProfile = () => render(
  <MemoryRouter>
    <AgentUIProvider>
      <ProfilePage />
    </AgentUIProvider>
  </MemoryRouter>,
);

beforeEach(() => {
  mockMedia({ desktop: false });
  fetchFinancialAccounts.mockReset().mockResolvedValue(RESPONSE);
  updateFinancialAccount.mockReset().mockResolvedValue({});
  useAuthStore.setState({
    user: { id: 1, email: 'a', name: 'Alice', superAdmin: false, permissions: [] },
    accessToken: 'x', isAuthenticated: true, isLoading: false,
  });
});

describe('Mi perfil: Cuentas y monedas, fechas de la tarjeta (ASC-10 CA6)', () => {
  it('ASC-10 CA6: cada tarjeta muestra su terminación, día de corte, día límite de pago y día en que suele pagar', async () => {
    renderProfile();
    const row = await screen.findByTestId('financial-account-3');
    expect(within(row).getByTestId('account-terminacion')).toHaveTextContent('7248');
    expect(within(row).getByTestId('account-dia-corte')).toHaveTextContent(/corte.*24/i);
    expect(within(row).getByTestId('account-dia-limite-pago')).toHaveTextContent(/l[ií]mite de pago.*10/i);
    expect(within(row).getByTestId('account-dia-habitual-pago')).toHaveTextContent(/sueles pagar.*24/i);
    const row1322 = screen.getByTestId('financial-account-4');
    expect(within(row1322).getByTestId('account-terminacion')).toHaveTextContent('1322');
    expect(within(row1322).getByTestId('account-dia-limite-pago')).toHaveTextContent(/8/);
  });

  it('ASC-10 CA6: marca como supuestas las fechas sin verificar (1322) y no las de la 7248', async () => {
    renderProfile();
    const row1322 = await screen.findByTestId('financial-account-4');
    expect(within(row1322).getByTestId('account-fechas-supuestas')).toHaveTextContent(/supuest/i);
    expect(within(screen.getByTestId('financial-account-3')).queryByTestId('account-fechas-supuestas')).toBeNull();
  });

  it('ASC-10 CA6: una cuenta que no es tarjeta no muestra fechas de tarjeta', async () => {
    renderProfile();
    const principal = await screen.findByTestId('financial-account-1');
    expect(within(principal).queryByTestId('account-terminacion')).toBeNull();
    expect(within(principal).queryByTestId('account-dia-corte')).toBeNull();
  });

  it('ASC-10 CA6: editar la tarjeta precarga las cuatro cifras y guarda los cambios con updateFinancialAccount (PATCH)', async () => {
    renderProfile();
    await userEvent.click(await screen.findByTestId('financial-account-3'));
    const editor = within(await screen.findByRole('dialog', { name: 'Editar cuenta' }));
    expect(editor.getByLabelText(/Terminación/)).toHaveValue('7248');
    expect(editor.getByLabelText(/Día de corte/)).toHaveValue(24);
    expect(editor.getByLabelText(/Día límite de pago/)).toHaveValue(10);
    expect(editor.getByLabelText(/Día en que sueles pagar/)).toHaveValue(24);

    const corte = editor.getByLabelText(/Día de corte/);
    await userEvent.clear(corte);
    await userEvent.type(corte, '23');
    const limite = editor.getByLabelText(/Día límite de pago/);
    await userEvent.clear(limite);
    await userEvent.type(limite, '9');
    const habitual = editor.getByLabelText(/Día en que sueles pagar/);
    await userEvent.clear(habitual);
    await userEvent.type(habitual, '25');
    const terminacion = editor.getByLabelText(/Terminación/);
    await userEvent.clear(terminacion);
    await userEvent.type(terminacion, '7249');
    await userEvent.click(editor.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(updateFinancialAccount).toHaveBeenCalledTimes(1));
    expect(updateFinancialAccount).toHaveBeenCalledWith('3', expect.objectContaining({
      terminacion: '7249', dia_corte: 23, dia_limite_pago: 9, dia_habitual_pago: 25,
    }));
  });

  it('ASC-10 CA6: el editor de una cuenta que no es tarjeta no pide fechas de tarjeta', async () => {
    renderProfile();
    await userEvent.click(await screen.findByTestId('financial-account-1'));
    const editor = within(await screen.findByRole('dialog', { name: 'Editar cuenta' }));
    expect(editor.getByLabelText(/Nombre/)).toBeInTheDocument();
    expect(editor.queryByLabelText(/Día de corte/)).toBeNull();
    expect(editor.queryByLabelText(/Día límite de pago/)).toBeNull();
    expect(editor.queryByLabelText(/Día en que sueles pagar/)).toBeNull();
  });
});
