// ASC-8 CA4: el servicio lee el flujo de caja de GET /api/v1/cash_flow.
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('./api', () => ({ api: { get, post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }));

import { financeService } from './financeService';
import { CASH_FLOW_OK } from '../../tests/fixtures/cash-flow';

describe('financeService flujo de caja (ASC-8)', () => {
  it('ASC-8 CA4: fetchCashFlow pide /api/v1/cash_flow y devuelve las cifras tal cual', async () => {
    get.mockResolvedValue({ data: CASH_FLOW_OK });
    const res = await financeService.fetchCashFlow();
    expect(get).toHaveBeenCalledWith('/api/v1/cash_flow');
    expect(res.pesos_disponibles).toBe(2400000);
    expect(res.hasta_fin_de_mes.margen_libre).toBe(2800000);
  });
});
