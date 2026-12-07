// ASC-6: reglas puras del formulario de traslado entre cuentas propias.
// Un traslado entre monedas guarda los dos montos reales; la tasa implícita sale de ahí.
import type { AccountCurrency, AccountTransferPayload } from '../types/finance.types';

export interface TransferSide {
  id: string;
  currency: AccountCurrency;
}

export const MAIN_CURRENCY: AccountCurrency = 'COP';

export const needsTwoAmounts = (from: TransferSide | null, to: TransferSide | null): boolean =>
  Boolean(from && to && from.currency !== to.currency);

/** Tasa implícita expresada en COP por unidad de la otra moneda, sin importar la dirección. */
export const impliedRate = (from: TransferSide, to: TransferSide, fromAmount: number, toAmount: number): number | null => {
  if (!(fromAmount > 0) || !(toAmount > 0) || from.currency === to.currency) return null;
  const rate = from.currency === MAIN_CURRENCY ? fromAmount / toAmount : toAmount / fromAmount;
  return Math.round(rate * 100) / 100;
};

/** Diferencia porcentual de la tasa implícita frente a la TRM (negativa = peor que la TRM al vender USD). */
export const rateDeltaPct = (implied: number | null, reference: number | null | undefined): number | null => {
  if (implied == null || !reference) return null;
  return Math.round(((implied - reference) / reference) * 10000) / 100;
};

export const buildTransferPayload = ({
  from, to, fromAmount, toAmount, date, description, clientKey,
}: {
  from: TransferSide;
  to: TransferSide;
  fromAmount: number;
  toAmount: number;
  date: string;
  description: string;
  clientKey: string;
}): AccountTransferPayload => {
  const payload: AccountTransferPayload = {
    from_account_id: Number(from.id),
    to_account_id: Number(to.id),
    from_amount: fromAmount,
    to_amount: needsTwoAmounts(from, to) ? toAmount : fromAmount,
    date,
    client_key: clientKey,
  };
  const trimmed = description.trim();
  if (trimmed) payload.description = trimmed;
  return payload;
};

/** Llave única por envío: crypto.randomUUID cuando existe; si no, un sustituto con tiempo + azar. */
export const newClientKey = (): string => {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return `ui:${c.randomUUID()}`;
  return `ui:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

export const formatRate = (rate: number): string =>
  new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(rate);
