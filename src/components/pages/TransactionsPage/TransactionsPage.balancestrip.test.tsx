// ASC-11: Transacciones monta la línea de saldos exactamente una vez, debajo del encabezado y antes de la fila de cifras.
// La lectura es GET /api/v1/cash_flow por financeService.fetchCashFlow (se simula ahí, sin fijar el nombre del hook).
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AgentUIProvider } from '../../../contexts/AgentUIContext';
import { useAuthStore } from '../../../store/authStore';
import { financeService } from '../../../services/financeService';
import { useEmailConnectionStore } from '../../../store/emailConnectionStore';
import { CASH_FLOW_OK } from '../../../../tests/fixtures/cash-flow';
import { SUMMARY_SINTETICO } from '../../../../tests/fixtures/balance-strip';
import { mockMedia } from '../../../../tests/helpers/media';
import { TransactionsPage } from './TransactionsPage';

vi.mock('../../../hooks/useTransactionsPage', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../../hooks/useTransactionsPage')>();
  return {
    ...original,
    useTransactionsPage: () => ({
      transactions: [], summary: SUMMARY_SINTETICO, categories: [], loading: false, loadingMore: false, submitting: false,
      error: null, filters: original.initialTransactionFilters,
      metrics: { count: 0, incomeTotal: 0, expenseTotal: 0, pendingCount: 0 },
      categoryLookup: {}, behaviorSummary: { totals: { discretionary: 0 } }, behaviorSignals: [], appliedChips: [],
      hasNextPage: false, period: { month: 12, year: 2026 }, setPeriod: vi.fn(), loadMore: vi.fn(), setError: vi.fn(),
      setFilters: vi.fn(), reload: vi.fn(), createTransaction: vi.fn(), updateTransaction: vi.fn(), deleteTransaction: vi.fn(),
    }),
  };
});

const FOLLOWING = Node.DOCUMENT_POSITION_FOLLOWING;

const renderTransactions = () => {
  useAuthStore.setState({
    user: { id: 1, email: 'a', name: 'Alice', superAdmin: false, permissions: [] },
    accessToken: 'x', isAuthenticated: true, isLoading: false,
  });
  return render(<MemoryRouter><AgentUIProvider><TransactionsPage /></AgentUIProvider></MemoryRouter>);
};

describe('ASC-11 CA6: TransactionsPage (escritorio)', () => {
  beforeEach(() => {
    mockMedia({ desktop: true });
    vi.spyOn(financeService, 'fetchIncomeSources').mockResolvedValue({ data: [] } as never);
    vi.spyOn(financeService, 'fetchRecurringObligations').mockResolvedValue({ data: [] } as never);
    vi.spyOn(financeService, 'getSinkingFunds').mockResolvedValue({ data: [] } as never);
    // La franja de estado del layout (useInstStatus) hace lecturas propias: se simulan para no abrir red real.
    vi.spyOn(financeService, 'fetchLatestNightAnalysis').mockResolvedValue(null as never);
    vi.spyOn(financeService, 'fetchPendingTransactions').mockResolvedValue({ data: [] } as never);
    useEmailConnectionStore.setState({ fetchStatus: vi.fn().mockResolvedValue(undefined) });
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('ASC-11 CA6: monta la línea de saldos exactamente una vez con los montos del cash_flow', async () => {
    const spy = vi.spyOn(financeService, 'fetchCashFlow').mockResolvedValue(CASH_FLOW_OK);
    renderTransactions();
    expect(await screen.findAllByText('Saldos')).toHaveLength(1);
    expect(screen.getAllByText('Pesos')).toHaveLength(1);
    expect(screen.getByText('$ 2.400.000')).toBeInTheDocument();
    expect(screen.getByText('Dólares')).toBeInTheDocument();
    expect(screen.getByText('850,00 USD')).toBeInTheDocument();
    expect(screen.getByText('≈ $ 2.954.600')).toBeInTheDocument();
    expect(screen.getByText('TRM 3.476,00 · 9 dic')).toBeInTheDocument();
    expect(spy).toHaveBeenCalled();
  });

  it('ASC-11 CA6: queda después del encabezado y antes de la fila de cifras (Ingresos)', async () => {
    vi.spyOn(financeService, 'fetchCashFlow').mockResolvedValue(CASH_FLOW_OK);
    renderTransactions();
    const strip = await screen.findByText('Saldos');
    const header = screen.getByText('+ Nueva transacción');
    const firstStat = screen.getAllByText('Ingresos')[0];
    expect(header.compareDocumentPosition(strip) & FOLLOWING).toBeTruthy();
    expect(strip.compareDocumentPosition(firstStat) & FOLLOWING).toBeTruthy();
    // La fila de cifras sigue completa.
    ['Gastos', 'Balance del mes', 'Disponible real'].forEach((label) => expect(screen.getAllByText(label).length).toBeGreaterThan(0));
  });

  it('ASC-11 CA4: si el cash_flow falla no se renderiza nada de la línea y la página sigue', async () => {
    const spy = vi.spyOn(financeService, 'fetchCashFlow').mockRejectedValue(new Error('network'));
    renderTransactions();
    await waitFor(() => expect(spy).toHaveBeenCalled());
    expect(screen.queryByText('Saldos')).toBeNull();
    expect(screen.getByText('+ Nueva transacción')).toBeInTheDocument();
  });
});
