// ASC-6: las cuentas en varias monedas viven en "Mi perfil" (ruta /profile), en móvil y en escritorio.
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { mockMedia } from '../../../../tests/helpers/media';
import { AgentUIProvider } from '../../../contexts/AgentUIContext';
import { useAuthStore } from '../../../store/authStore';

vi.mock('../../molecules/AgentEventRenderer', () => ({ AgentEventRenderer: () => null }));
vi.mock('../../molecules/CompletenessIndicator', () => ({ CompletenessIndicator: () => null }));
vi.mock('../../organisms/FinancialAccountsPanel', () => ({ FinancialAccountsPanel: () => <div data-testid="accounts-panel" /> }));

import { ProfilePage } from './ProfilePage';

const renderProfile = () => render(
  <MemoryRouter>
    <AgentUIProvider>
      <ProfilePage />
    </AgentUIProvider>
  </MemoryRouter>,
);

beforeEach(() => {
  useAuthStore.setState({
    user: { id: 1, email: 'a', name: 'Alice', superAdmin: false, permissions: [] },
    accessToken: 'x', isAuthenticated: true, isLoading: false,
  });
});

describe.each([['móvil', false], ['escritorio', true]])('Mi perfil en %s (ASC-6)', (_n, desktop) => {
  it('muestra la sección "Cuentas y monedas"', () => {
    mockMedia({ desktop });
    renderProfile();
    expect(screen.getByText('Cuentas y monedas')).toBeInTheDocument();
    expect(screen.getByTestId('accounts-panel')).toBeInTheDocument();
  });
});
