import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AgentUIProvider } from '../../../contexts/AgentUIContext';
import { useAuthStore } from '../../../store/authStore';
import { api } from '../../../services/api';
import { ProfilePage } from './ProfilePage';

vi.mock('../../molecules/AgentEventRenderer', () => ({
  AgentEventRenderer: () => null,
}));

vi.mock('../../molecules/CompletenessIndicator', () => ({
  CompletenessIndicator: () => null,
}));

test('renders profile title', async () => {
  // Sin red real: las lecturas de la página se simulan y se espera a que terminen antes de cerrar la prueba.
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { data: { attributes: null } } } as never);
  useAuthStore.setState({
    user: { id: 1, email: 'a', name: 'Alice', superAdmin: false, permissions: [] },
    accessToken: 'x',
    isAuthenticated: true,
    isLoading: false,
  });

  const view = render(
    <MemoryRouter>
      <AgentUIProvider>
        <ProfilePage />
      </AgentUIProvider>
    </MemoryRouter>,
  );

  expect(view.getByRole('heading', { name: 'Tu cuenta' })).toBeInTheDocument();
  await waitFor(() => expect(get).toHaveBeenCalledWith('/api/v1/financial_context'));
  get.mockRestore();
});
