// ASC-8 CA4: la API real responde en JSON:API con margen_libre como objeto; el servicio lo aplana a la forma de la UI.
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('./api', () => ({ api: { get, post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }));

import { financeService } from './financeService';

describe('financeService flujo de caja, respuesta JSON:API (ASC-8)', () => {
  it('desenvuelve data.attributes y mapea hasta_fin_de_mes.margen_libre', async () => {
    get.mockResolvedValue({
      data: {
        data: {
          attributes: {
            fecha: '2026-12-09',
            pesos_disponibles: 2400000,
            dolares: { monto_usd: 850, equivalente_cop: 2954600, trm: 3476, fecha_trm: '2026-12-09' },
            tarjeta_por_pagar: { total: 1100000, proximo_debito: '2026-12-26', por_tarjeta: [] },
            neto_hoy: 1300000,
            proyeccion: [],
            proximo_ingreso: { fecha: '2026-12-15', fuente: 'Nómina' },
            punto_mas_bajo: { fecha: '2026-12-10', saldo: 2200000 },
            faltante: null,
            hasta_fin_de_mes: {
              proyeccion: [],
              punto_mas_bajo: { fecha: '2026-12-10', saldo: 2200000 },
              faltante: null,
              margen_libre: {
                valor: 2800000,
                formula: 'x',
                ingresos_esperados: 3000000,
                pesos_disponibles: 2400000,
                obligaciones_pendientes: 1500000,
                debito_tarjeta: 1100000,
              },
            },
          },
        },
      },
    });
    const res = await financeService.fetchCashFlow();
    expect(res.pesos_disponibles).toBe(2400000);
    expect(res.hasta_fin_de_mes).toMatchObject({
      margen_libre: 2800000,
      ingresos: 3000000,
      obligaciones: 1500000,
      debito_tarjeta: 1100000,
      faltante: null,
    });
  });
});
