// ASC-10: escenario compartido con las pruebas de la API (cash_flow_dollars_spec.rb). Hoy jueves 10 dic 2026, TRM 3.476.
//   pesos 2.500.000; USD 1.000 = 3.476.000; tarjeta por pagar 1.200.000 (7248 = 900.000, 1322 = 300.000);
//   neto_total = 2.500.000 + 3.476.000 - 1.200.000 = 4.776.000; neto_solo_pesos = 2.500.000 - 1.200.000 = 1.300.000.
//   GEM: 200 USD por jueves (17, 24 y 31 dic) = 695.200 COP cada uno; ingresos esperados en USD 600 = 2.085.600.
//   Extraordinario esperado: 2.000.000 el 20 dic. La API devuelve margen_libre.ingresos_esperados SIN los extraordinarios
//   (3.000.000) y los entrega aparte en margen_libre.ingresos_extraordinarios; el valor los suma como un término más.
//   Margen libre = 2.500.000 + 3.476.000 + 3.000.000 + 2.085.600 + 2.000.000 - 800.000 - 1.200.000 = 11.061.600.
// Los tipos de ASC-10 aún no existen: se castea con `as unknown as CashFlow` (el constructor puede quitar el cast).
import type { CashFlow } from '../../src/types/finance.types';

export const MARGEN_FORMULA = 'pesos + dólares a TRM + ingresos esperados (pesos y USD) - obligaciones pendientes - tarjeta por pagar';

const gemRow = (fecha: string) => ({
  fecha, ingresos: 0, ingresos_usd: 200, ingresos_usd_cop: 695200, ingresos_extraordinarios: 0,
  obligaciones: 0, obligaciones_tarjeta: 0, debito_tarjeta: 0, tarjeta_por_pagar: 1200000, saldo_cop: 1700000,
});

const margen = {
  valor: 11061600, formula: MARGEN_FORMULA,
  pesos_disponibles: 2500000, dolares_cop: 3476000,
  ingresos_esperados: 3000000, ingresos_esperados_usd: 600, ingresos_esperados_usd_cop: 2085600,
  ingresos_extraordinarios: 2000000, obligaciones_pendientes: 800000, debito_tarjeta: 1200000,
};

const base = {
  fecha: '2026-12-10',
  pesos_disponibles: 2500000,
  dolares: { monto_usd: 1000, equivalente_cop: 3476000, trm: 3476, fecha_trm: '2026-12-10' },
  tarjeta_por_pagar: {
    total: 1200000,
    proximo_pago_habitual: '2026-12-24',
    por_tarjeta: [
      {
        terminacion: '7248', nombre: 'LifeMiles gastos', saldo: 900000,
        dia_corte: 24, dia_limite_pago: 10, dia_habitual_pago: 24,
        proximo_pago_habitual: '2026-12-24', limite_sin_intereses: '2027-01-10', pago_esperado_corte: 900000,
      },
      {
        terminacion: '1322', nombre: 'Suscripciones', saldo: 300000,
        dia_corte: 25, dia_limite_pago: 8, dia_habitual_pago: 25,
        proximo_pago_habitual: '2026-12-25', limite_sin_intereses: '2027-01-08', pago_esperado_corte: 300000,
      },
    ],
  },
  neto_total: 4776000,
  neto_solo_pesos: 1300000,
  neto_hoy: 1300000,
  proyeccion: [
    gemRow('2026-12-17'),
    {
      fecha: '2026-12-20', ingresos: 0, ingresos_usd: 0, ingresos_usd_cop: 0, ingresos_extraordinarios: 2000000,
      obligaciones: 0, obligaciones_tarjeta: 0, debito_tarjeta: 0, tarjeta_por_pagar: 1200000, saldo_cop: 3700000,
    },
    {
      fecha: '2026-12-22', ingresos: 0, ingresos_usd: 0, ingresos_usd_cop: 0, ingresos_extraordinarios: 0,
      obligaciones: 0, obligaciones_tarjeta: 800000, debito_tarjeta: 0, tarjeta_por_pagar: 2000000, saldo_cop: 3700000,
    },
    gemRow('2026-12-24'),
    gemRow('2026-12-31'),
  ],
  proximo_ingreso: { fecha: '2026-12-28', fuente: 'Fuente sintética' },
  punto_mas_bajo: { fecha: '2026-12-17', saldo: 1700000 },
  faltante: null,
};

export const TITULAR_CONVERTIR_USD = {
  tipo: 'convertir_usd', faltante_cop: 1738000, fecha: '2026-12-24', usd_a_convertir: 500, usd_disponibles: 1000,
  texto: 'Convierte 500 USD (~$1.738.000 COP) el 24 de diciembre para cubrir lo que falta en pesos',
  texto_en: 'Convert 500 USD (~COP 1,738,000) on December 24 to cover the peso shortfall',
};

// Respuesta cruda de la API (data.attributes), para las pruebas del servicio.
export const CASH_FLOW_ASC10_RAW = {
  ...base,
  titular: TITULAR_CONVERTIR_USD,
  hasta_fin_de_mes: {
    fecha: '2026-12-31',
    proyeccion: base.proyeccion,
    punto_mas_bajo: base.punto_mas_bajo,
    faltante: null,
    margen_libre: margen,
  },
};

// Forma ya mapeada por financeService.fetchCashFlow: margen_libre numérico y los campos nuevos planos en hasta_fin_de_mes.
const mapped = {
  ...base,
  hasta_fin_de_mes: {
    fecha: '2026-12-31',
    ingresos: margen.ingresos_esperados,
    obligaciones: margen.obligaciones_pendientes,
    debito_tarjeta: margen.debito_tarjeta,
    margen_libre: margen.valor,
    formula: margen.formula,
    dolares_cop: margen.dolares_cop,
    ingresos_esperados_usd: margen.ingresos_esperados_usd,
    ingresos_esperados_usd_cop: margen.ingresos_esperados_usd_cop,
    ingresos_extraordinarios: margen.ingresos_extraordinarios,
    punto_mas_bajo: base.punto_mas_bajo,
    faltante: null,
  },
};

// Faltan pesos, alcanzan los dólares: titular "convertir_usd".
export const CASH_FLOW_CONVERTIR_USD = { ...mapped, titular: TITULAR_CONVERTIR_USD } as unknown as CashFlow;

// No alcanza ni con dólares (100 USD): titular "faltante".
export const CASH_FLOW_FALTANTE_ASC10 = {
  ...mapped,
  dolares: { monto_usd: 100, equivalente_cop: 347600, trm: 3476, fecha_trm: '2026-12-10' },
  titular: {
    tipo: 'faltante', faltante_cop: 1738000, fecha: '2026-12-24', usd_a_convertir: null, usd_disponibles: 100,
    texto: 'Te faltan $1.738.000 el 24 de diciembre',
    texto_en: 'Short COP 1,738,000 on December 24',
  },
} as unknown as CashFlow;

// Sin faltante: titular "alcanza".
export const CASH_FLOW_ALCANZA = {
  ...mapped,
  titular: {
    tipo: 'alcanza', faltante_cop: 0, fecha: null, usd_a_convertir: null, usd_disponibles: 1000,
    texto: 'Te alcanza hasta fin de mes', texto_en: 'You are covered through month end',
  },
} as unknown as CashFlow;
