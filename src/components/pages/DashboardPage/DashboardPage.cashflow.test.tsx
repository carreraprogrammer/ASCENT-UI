// ASC-8 CA4: el panel muestra la tarjeta de flujo de caja con las mismas cifras que el endpoint.
// Contrato: useDashboardData devuelve `cashFlow` (respuesta de GET /api/v1/cash_flow).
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

describe('DashboardPage flujo de caja (ASC-8)', () => {
  it('ASC-8 CA4: el panel muestra la tarjeta de flujo de caja con las cifras del endpoint', () => {
    useAuthStore.setState({
      user: { id: 1, email: 'a', name: 'Alice', superAdmin: false, permissions: [] },
      accessToken: 'x', isAuthenticated: true, isLoading: false,
    });
    render(<MemoryRouter><AgentUIProvider><DashboardPage /></AgentUIProvider></MemoryRouter>);
    const t = (id: string) => (screen.getByTestId(id).textContent ?? '').replace(/\s+/g, ' ');
    expect(t('cash-flow-pesos')).toContain('$ 2.400.000');
    expect(t('cash-flow-neto')).toContain('$ 1.300.000');
    expect(t('cash-flow-tarjeta')).toContain('$ 1.100.000');
    expect(t('cash-flow-dolares')).toMatch(/850,00 USD/);
    expect(t('cash-flow-margen')).toContain('$ 2.800.000');
  });
});
