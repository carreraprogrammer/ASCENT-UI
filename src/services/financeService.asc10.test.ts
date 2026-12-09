// ASC-10: el servicio conserva los campos nuevos de GET /cash_flow y envía las fechas de la tarjeta por PATCH /financial_accounts/:id.
const { get, patch } = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock('./api', () => ({ api: { get, post: vi.fn(), patch, delete: vi.fn() } }));

import { financeService } from './financeService';
import { CASH_FLOW_ASC10_RAW, MARGEN_FORMULA } from '../../tests/fixtures/cash-flow-asc10';

beforeEach(() => { get.mockReset(); patch.mockReset(); });

describe('financeService: flujo de caja con dólares (ASC-10)', () => {
  it('ASC-10 CA7: fetchCashFlow trae neto_total, neto_solo_pesos y el titular tal como llegan', async () => {
    get.mockResolvedValue({ data: { data: { attributes: CASH_FLOW_ASC10_RAW } } });
    const res = await financeService.fetchCashFlow();
    expect(get).toHaveBeenCalledWith('/api/v1/cash_flow');
    expect(res).toMatchObject({ neto_total: 4776000, neto_solo_pesos: 1300000, neto_hoy: 1300000 });
    expect(res.titular).toMatchObject({
      tipo: 'convertir_usd', faltante_cop: 1738000, fecha: '2026-12-24', usd_a_convertir: 500, usd_disponibles: 1000,
      texto_en: 'Convert 500 USD (~COP 1,738,000) on December 24 to cover the peso shortfall',
    });
  });

  it('ASC-10 CA2: fetchCashFlow conserva las fechas de cada tarjeta', async () => {
    get.mockResolvedValue({ data: { data: { attributes: CASH_FLOW_ASC10_RAW } } });
    const res = await financeService.fetchCashFlow();
    expect(res.tarjeta_por_pagar.por_tarjeta[0]).toMatchObject({
      terminacion: '7248', dia_corte: 24, dia_limite_pago: 10, dia_habitual_pago: 24,
      proximo_pago_habitual: '2026-12-24', limite_sin_intereses: '2027-01-10', pago_esperado_corte: 900000,
    });
    expect(res.tarjeta_por_pagar.por_tarjeta[1]).toMatchObject({ terminacion: '1322', limite_sin_intereses: '2027-01-08' });
  });

  it('ASC-10 CA7: el margen libre aplanado trae valor, fórmula, dólares, USD esperado y extraordinarios', async () => {
    get.mockResolvedValue({ data: { data: { attributes: CASH_FLOW_ASC10_RAW } } });
    const res = await financeService.fetchCashFlow();
    expect(res.hasta_fin_de_mes).toMatchObject({
      margen_libre: 11061600,
      formula: MARGEN_FORMULA,
      dolares_cop: 3476000,
      ingresos_esperados_usd: 600,
      ingresos_esperados_usd_cop: 2085600,
      ingresos_extraordinarios: 2000000,
      ingresos: 3000000, // sin extraordinarios: van aparte en ingresos_extraordinarios
      obligaciones: 800000,
      debito_tarjeta: 1200000,
    });
  });

  it('ASC-10 CA3: la proyección conserva ingresos_usd, ingresos_usd_cop, extraordinarios y obligaciones_tarjeta', async () => {
    get.mockResolvedValue({ data: { data: { attributes: CASH_FLOW_ASC10_RAW } } });
    const res = await financeService.fetchCashFlow();
    const dia = (f: string) => res.proyeccion.find((d) => d.fecha === f);
    expect(dia('2026-12-17')).toMatchObject({ ingresos_usd: 200, ingresos_usd_cop: 695200 });
    expect(dia('2026-12-20')).toMatchObject({ ingresos_extraordinarios: 2000000 });
    expect(dia('2026-12-22')).toMatchObject({ obligaciones_tarjeta: 800000, tarjeta_por_pagar: 2000000 });
  });
});

describe('financeService: fechas de la tarjeta (ASC-10 CA6)', () => {
  it('ASC-10 CA6: fetchFinancialAccounts devuelve terminación, tres fechas y fechas_supuestas', async () => {
    get.mockResolvedValue({ data: {
      data: [{ id: '3', type: 'financial_accounts', attributes: {
        name: 'Suscripciones', currency: 'COP', kind: 'liability', is_default: false, archived: false, balance: 300000, balance_cop: 300000,
        exchange_rate: null, terminacion: '1322', dia_corte: 25, dia_limite_pago: 8, dia_habitual_pago: 25, fechas_supuestas: true,
      } }],
      meta: { main_currency: 'COP', total_cop: 0, note: null },
    } });
    const res = await financeService.fetchFinancialAccounts();
    expect(res.data[0].attributes).toMatchObject({
      terminacion: '1322', dia_corte: 25, dia_limite_pago: 8, dia_habitual_pago: 25, fechas_supuestas: true,
    });
  });

  it('ASC-10 CA6: updateFinancialAccount hace PATCH /api/v1/financial_accounts/:id con terminación y las tres fechas', async () => {
    patch.mockResolvedValue({ data: { data: { id: '3', attributes: { terminacion: '1323' } } } });
    await financeService.updateFinancialAccount('3', { terminacion: '1323', dia_corte: 26, dia_limite_pago: 9, dia_habitual_pago: 26 });
    expect(patch).toHaveBeenCalledWith('/api/v1/financial_accounts/3', {
      terminacion: '1323', dia_corte: 26, dia_limite_pago: 9, dia_habitual_pago: 26,
    });
  });

  it('ASC-10 CA4: la obligación recurrente se guarda con payment_method y payment_card_id', async () => {
    patch.mockResolvedValue({ data: { data: { id: '5', attributes: { payment_method: 'card', payment_card_id: 3, payment_method_needs_review: false } } } });
    const res = await financeService.updateRecurringObligation('5', { payment_method: 'card', payment_card_id: 3 });
    expect(patch).toHaveBeenCalledWith('/api/v1/recurring_obligations/5', { payment_method: 'card', payment_card_id: 3 });
    expect(res.attributes).toMatchObject({ payment_method: 'card', payment_card_id: 3, payment_method_needs_review: false });
  });
});
