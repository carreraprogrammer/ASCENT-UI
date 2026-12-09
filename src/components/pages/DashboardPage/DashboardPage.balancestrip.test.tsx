// ASC-11: el Dashboard monta la línea de saldos exactamente una vez (escritorio y móvil), pegada al estado.
// DashboardPage.cashflow.test.tsx sigue vigente: la tarjeta CashFlowCard no se monta.
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AgentUIProvider } from '../../../contexts/AgentUIContext';
import { useAuthStore } from '../../../store/authStore';
import { CASH_FLOW_OK } from '../../../../tests/fixtures/cash-flow';
import { SUMMARY_SINTETICO } from '../../../../tests/fixtures/balance-strip';
import { mockMedia } from '../../../../tests/helpers/media';
import { DashboardPage } from './DashboardPage';

vi.mock('../../molecules/AgentEventRenderer', () => ({ AgentEventRenderer: () => null }));
vi.mock('../../molecules/CompletenessIndicator', () => ({ CompletenessIndicator: () => null }));

const dashboardData = vi.hoisted(() => ({ cashFlow: null as unknown }));
vi.mock('../../../hooks/useDashboardData', () => ({
  useDashboardData: () => ({
    summary: null as unknown, debts: [], pending: [], obligations: [], loading: false, error: null,
    behaviorSummary: { totals: { discretionary: 0 } }, behaviorSignals: [], reload: vi.fn(),
    monthTransactions: [], categoryLookup: {}, completeness: null,
    ...dashboardData,
  }),
}));

const WIDGETS_KEY = 'ascent-dashboard-widgets-v2';
const STATUS_TEXT = 'Sin datos de flujo';
const FOLLOWING = Node.DOCUMENT_POSITION_FOLLOWING;

const setData = (cashFlow: unknown) => {
  Object.assign(dashboardData, { cashFlow, summary: SUMMARY_SINTETICO });
};

const renderDashboard = () => {
  useAuthStore.setState({
    user: { id: 1, email: 'a', name: 'Alice', superAdmin: false, permissions: [] },
    accessToken: 'x', isAuthenticated: true, isLoading: false,
  });
  return render(<MemoryRouter><AgentUIProvider><DashboardPage /></AgentUIProvider></MemoryRouter>);
};

describe.each([
  { name: 'escritorio', desktop: true, nextBlock: 'Ritmo diario' },
  { name: 'móvil', desktop: false, nextBlock: 'Tu ascenso' },
])('ASC-11 CA5: DashboardPage en $name', ({ desktop, nextBlock }) => {
  beforeEach(() => {
    localStorage.clear();
    mockMedia({ desktop });
    setData(CASH_FLOW_OK);
  });

  it('ASC-11 CA5: monta la línea de saldos exactamente una vez con los montos del cash_flow', () => {
    renderDashboard();
    expect(screen.getAllByText('Saldos')).toHaveLength(1);
    expect(screen.getAllByText('Pesos')).toHaveLength(1);
    expect(screen.getByText('$ 2.400.000')).toBeInTheDocument();
    expect(screen.getByText('Dólares')).toBeInTheDocument();
    expect(screen.getByText('850,00 USD')).toBeInTheDocument();
    expect(screen.getByText('≈ $ 2.954.600')).toBeInTheDocument();
    expect(screen.getByText('TRM 3.476,00 · 9 dic')).toBeInTheDocument();
  });

  it('ASC-11 CA5: la línea queda debajo del estado y antes del bloque siguiente', () => {
    renderDashboard();
    const strip = screen.getByText('Saldos');
    const status = screen.getByText(STATUS_TEXT);
    const next = screen.getAllByText(new RegExp(nextBlock, 'u'))[0];
    expect(status.compareDocumentPosition(strip) & FOLLOWING).toBeTruthy();
    expect(strip.compareDocumentPosition(next) & FOLLOWING).toBeTruthy();
  });

  it('ASC-11 CA5: sigue sin montar CashFlowCard', () => {
    renderDashboard();
    expect(screen.queryByTestId('cash-flow-pesos')).toBeNull();
    expect(screen.queryByTestId('cash-flow-neto')).toBeNull();
    expect(screen.queryByTestId('cash-flow-margen')).toBeNull();
  });

  it('ASC-11 CA4: sin dato de cash_flow (nulo) no aparece la línea y la página sigue mostrando el estado', () => {
    setData(null);
    renderDashboard();
    expect(screen.queryByText('Saldos')).toBeNull();
    expect(screen.getByText(STATUS_TEXT)).toBeInTheDocument();
  });

  it('ASC-11 CA5: si el usuario oculta el estado en Personalizar, la línea se oculta con él', () => {
    localStorage.setItem(WIDGETS_KEY, JSON.stringify(
      ['status', 'ascent', 'stats', 'obligations', 'categories', 'txns'].map((id) => ({ id, visible: id !== 'status' })),
    ));
    renderDashboard();
    expect(screen.queryByText(STATUS_TEXT)).toBeNull();
    expect(screen.queryByText('Saldos')).toBeNull();
  });
});
