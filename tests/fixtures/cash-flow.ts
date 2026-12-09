// ASC-8: respuesta sintética de GET /api/v1/cash_flow (contrato fijado en el plan). Cifras inventadas, sin datos reales.
// Margen libre (hasta fin de mes) = ingresos esperados por llegar + pesos disponibles - obligaciones pendientes - débito de tarjeta
//   = 3.000.000 + 2.400.000 - 1.500.000 - 1.100.000 = 2.800.000
import type { CashFlow } from '../../src/types/finance.types';

export const CASH_FLOW_OK: CashFlow = {
  pesos_disponibles: 2400000,
  dolares: { monto_usd: 850, equivalente_cop: 2954600, trm: 3476, fecha_trm: '2026-12-09' },
  tarjeta_por_pagar: {
    total: 1100000,
    por_tarjeta: [
      { terminacion: '7248', nombre: 'LifeMiles gastos', saldo: 900000 },
      { terminacion: '1322', nombre: 'Suscripciones', saldo: 200000 },
    ],
    proximo_debito: '2026-12-26',
  },
  neto_hoy: 1300000,
  proyeccion: [
    { fecha: '2026-12-10', ingresos: 0, obligaciones: 200000, debito_tarjeta: 0, saldo_cop: 2200000 },
    { fecha: '2026-12-15', ingresos: 3000000, obligaciones: 0, debito_tarjeta: 0, saldo_cop: 5200000 },
    { fecha: '2026-12-26', ingresos: 0, obligaciones: 1300000, debito_tarjeta: 1100000, saldo_cop: 2800000 },
  ],
  proximo_ingreso: { fecha: '2026-12-15', fuente: 'Nómina' },
  punto_mas_bajo: { fecha: '2026-12-10', saldo: 2200000 },
  faltante: null,
  hasta_fin_de_mes: {
    fecha: '2026-12-31',
    ingresos: 3000000,
    obligaciones: 1500000,
    debito_tarjeta: 1100000,
    margen_libre: 2800000,
    punto_mas_bajo: { fecha: '2026-12-10', saldo: 2200000 },
    faltante: null,
  },
};

// Caso en negativo: antes del próximo ingreso el saldo en pesos baja de cero; faltan 350.000 el 18 de diciembre.
export const CASH_FLOW_NEGATIVO: CashFlow = {
  ...CASH_FLOW_OK,
  pesos_disponibles: 400000,
  neto_hoy: -700000,
  proyeccion: [
    { fecha: '2026-12-18', ingresos: 0, obligaciones: 750000, debito_tarjeta: 0, saldo_cop: -350000 },
    { fecha: '2026-12-26', ingresos: 3000000, obligaciones: 0, debito_tarjeta: 1100000, saldo_cop: 1550000 },
  ],
  proximo_ingreso: { fecha: '2026-12-26', fuente: 'Nómina' },
  punto_mas_bajo: { fecha: '2026-12-18', saldo: -350000 },
  faltante: { monto: 350000, fecha: '2026-12-18' },
  hasta_fin_de_mes: {
    ...CASH_FLOW_OK.hasta_fin_de_mes,
    margen_libre: 1000000,
    punto_mas_bajo: { fecha: '2026-12-18', saldo: -350000 },
    faltante: { monto: 350000, fecha: '2026-12-18' },
  },
};
