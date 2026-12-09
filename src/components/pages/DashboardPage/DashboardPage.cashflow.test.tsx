// El panel no monta la tarjeta de flujo de caja: se retiró del dashboard porque alteraba su diseño.
// El dato sigue disponible por GET /api/v1/cash_flow y por el cromo; el componente CashFlowCard se conserva.
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AgentUIProvider } from '../../../contexts/AgentUIContext';
import { useAuthStore } from '../../../store/authStore';
import { CASH_FLOW_OK } from '../../../../tests/fixtures/cash-flow';
import { DashboardPage } from './DashboardPage';

vi.mock('../../molecules/AgentEventRenderer', () => ({ AgentEventRenderer: () => null }));
vi.mock('../../molecules/CompletenessIndicator', () => ({ CompletenessIndicator: () => null }));
vi.mock('../../../hooks/useDashboardData', () => ({
  useDashboardData: () => ({
    summary: null, debts: [], pending: [], obligations: [], loading: false, error: null,
    behaviorSummary: { totals: { discretionary: 0 } }, behaviorSignals: [], reload: vi.fn(),
    cashFlow: CASH_FLOW_OK,
  }),
}));

describe('DashboardPage sin tarjeta de flujo de caja', () => {
  it('no muestra la tarjeta de flujo de caja aunque el endpoint devuelva datos', () => {
    useAuthStore.setState({
      user: { id: 1, email: 'a', name: 'Alice', superAdmin: false, permissions: [] },
      accessToken: 'x', isAuthenticated: true, isLoading: false,
    });
    render(<MemoryRouter><AgentUIProvider><DashboardPage /></AgentUIProvider></MemoryRouter>);
    expect(screen.queryByTestId('cash-flow-pesos')).toBeNull();
    expect(screen.queryByTestId('cash-flow-neto')).toBeNull();
    expect(screen.queryByTestId('cash-flow-margen')).toBeNull();
  });
});
